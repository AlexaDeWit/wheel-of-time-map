// Shayol Ghul, and Thakan'dar at its foot: a valley that is always full of fog.
// From the books: the mountain stands at the west end of the valley, which runs east and west, and the way in is a narrow
// pass at the east end (AMoL 24, the Companion). Slopes like a serrated knife, rent by gashes that spit steam. Fog fills the valley as
// liquid fills a cup, and hearths like open wounds redden it from below. Near the foot of the slope stands a great forge of
// rough stone with a gray roof and light in its cramped windows, and past it runs one black and deadly stream. We let it sink away before the pass. Its smoke climbs straight
// to the clouds, which roil round the peak like a sea turned over and hide it (LoC prologue, ToM and AMoL). Bare rock, with no plant or lichen.
// A narrow, stony path climbs in bends to a cave, and the cave leads down to the Pit of Doom (LoC prologue, AMoL 23 to 25). The violet
// barrier before the cave stands only in the wolf dream, so it isn't here. Ours: every height, length and width, the bends, and where the hearths lie.
//
// The sums are in shape.ts and hollow.ts. This file draws the whole mountain. What is drawn only from closer by are its parts: the slope
// and the pass (ground.ts), the cave (pit.ts), what people have left there (valley.ts), and steam and the last day's sky (sky.ts).
import { BufferAttribute, BufferGeometry, Group, Mesh } from 'three/webgpu';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import { stateOf } from '../../story/changes';
import { at, cone, groundData, Kit, noise, patch, riding, smooth, type Ground, type Part, type PlacedLandmark } from '../kit';
import { grounds, pathShapes } from './ground';
import { hollowAt } from './hollow';
import { insides, mouthShape } from './pit';
import { bend, FOOT, FORGE, half, MID, mouth, REACH, risesFt, stream, wholeFt } from './shape';
import { columns, lid, skies, TIP } from './sky';
import { living } from './valley';

const EAST = Math.PI / 2;
const HEARTHS = Array.from({ length: 30 }, (_, i): [number, number] => { const x = 5.3 + 6.9 * ((i * 0.618) % 1); return [x, bend(x) + (noise(i * 3.3, 8) * 2 - 1) * (half(x) - 0.4) * 0.95]; });

/** How far the fog reaches from the middle of the valley, in miles. */
function brim(a: number): number {
  for (let d = 0.3; d < 7; d += 0.1) {
    const x = MID + d * Math.cos(a), z = bend(MID) + d * Math.sin(a);
    if (x < 4.05 || x > 13 || Math.abs(z - bend(x)) > half(x) + 0.75) return d;
  }
  return 7;
}
/** How high the fog lies over the land around. Towards the mountain it is lower, so that the flat place before the cave looks out over it. */
const fogFt = (x: number, z: number, thin: boolean) => (thin ? 430 + 190 * noise(x * 0.9 + 50, z * 0.9 + 50) + 420 * smooth(6, 9, x) : 560 + 300 * noise(x * 0.9 + 50, z * 0.9 + 50) + 620 * smooth(5, 8, x)) + 110 * (noise(x * 3, z * 3 + 9) - 0.5);

/** The stream, as a strip that lies on the floor. Its heights are from the land around. */
function streamShape(): BufferGeometry {
  const pos: number[] = [], index: number[] = [], n = 150, x0 = 4.34, x1 = 11;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, z = stream(x), w = ((7 + 20 * smooth(5, 7, x) + 14 * noise(i * 0.9, 2) * smooth(4.6, 6, x)) * smooth(0, 6, n - i)) / MILE;
    for (const s of [-1, 1]) pos.push(x * MILE, Math.max(risesFt(x, z), risesFt(x, z + s * w)) + 9, (z + s * w) * MILE);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry().setIndex(index).setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

const MOUTH_AT = [mouth().x * MILE, mouth().z * MILE] as const;
const pit: Part = {
  id: 'pit-of-doom', at: MOUTH_AT, sizeFt: 0.9 * MILE, dated: ['pit-of-doom'],
  *build(level, style, rich = false, now) {
    const out = new Group(), is = stateOf('pit-of-doom', now);
    if (level) return out;
    const shut = is === 'sealed', kit = new Kit(), high = FOOT + mouth().ft + 5;
    for (const shape of mouthShape(shut)) kit.add('stone', shape);
    const inside = yield* kit.build({ ...style, material: () => style.material('stone', { tint: style.biomeColor[Biome.BlastedLands] }) });
    if (!shut) inside.add(...(yield* insides(style, rich, is !== 'nothing')).children);
    riding(inside, () => high);
    if (shut) return out.add(inside);
    groundData(inside).cave = (x, z, ft) => { const c = hollowAt(-x, z, ft - high, is !== 'nothing'); return c && { ...c, floorFt: c.floorFt + high, roofFt: c.roofFt + high }; };
    return out.add(inside);
  },
};

const shayolGhul: PlacedLandmark = {
  id: 'shayol-ghul', placeId: 'shayol-ghul', sizeFt: 2 * REACH, isGround: true,
  dated: ['shayol-sky', 'thakandar-war', 'thakandar-forge'],
  parts: [...grounds, pit, ...living, ...skies],
  ways: { reach: 5.5, shapes: pathShapes },
  *build(level, style, rich = false, now) {
    const [rings, segments] = ([rich ? [170, 240] : [60, 110], [44, 90], [18, 48]] as const)[level], fog = [28, 14, 8][level];
    const sky = stateOf('shayol-sky', now), war = stateOf('thakandar-war', now), worked = stateOf('thakandar-forge', now) !== 'fallen', thin = war !== 'as-drawn', misty = !thin || war === 'held' || war === 'pressed';
    const tip = sky === 'beam' || sky === 'clear' ? TIP : Infinity, ft = (x: number, z: number) => Math.min(wholeFt(x / MILE, z / MILE), tip + 160 * noise(x / 400, z / 400));
    const onSlope = (x: number, z: number) => (g: Ground) => Math.max(FOOT + ft(x, z), g.at(x, z));
    const out = new Group().add(
      yield* patch(style, {
        rings, segments,
        point(ring, turn) {
          // Closer together towards the valley and its pass.
          const r = REACH * (ring / rings) ** 1.2, u = turn * 2 * Math.PI, a = u - 0.6 * Math.sin(u - EAST);
          return [r * Math.sin(a), -r * Math.cos(a)];
        },
        height(x, z, ground, ring) {
          const land = ground.at(x, z), h = FOOT + ft(x, z);
          return ring < rings && h > land + 40 ? h : land - 200;
        },
        cover(x, z, h, slope) {
          if (war === 'bloom' && slope < 0.4 && h < FOOT + 1_500 && Math.abs(z / MILE - bend(x / MILE)) < half(x / MILE) + 0.5) return { a: Biome.Grassland };
          const pale = smooth(0.55, 0.75, noise((x / MILE) * 0.9, (z / MILE) * 3)) * smooth(0.9, 0.3, slope);
          return { a: Biome.BlastedLands, b: Biome.Rock, mix: 0.3 * pale };
        },
      }),
    );
    if (misty) out.add(yield* patch(style, { // the fog, filling the valley to the brim
      doubleSided: true, layers: [Biome.Ice, Biome.Rock],
      rings: fog, segments: fog * 5,
      point(ring, turn) {
        const a = turn * 2 * Math.PI, d = (ring / fog) * brim(a);
        return [(MID + d * Math.cos(a)) * MILE, (bend(MID) + d * Math.sin(a)) * MILE];
      },
      height(x, z, _ground, ring) {
        return FOOT + fogFt(x / MILE, z / MILE, thin) - (ring === fog ? 900 : 0);
      },
      cover(x, z) { // red where a hearth burns beneath
        let red = 0;
        if (worked) for (const [hx, hz] of [...HEARTHS, [FORGE[0] / MILE, FORGE[1] / MILE]]) red = Math.max(red, smooth(0.45, 0.05, Math.hypot(x / MILE - hx, z / MILE - hz)));
        return { layer: Math.min(1, red * (0.55 + 0.9 * noise((x / MILE) * 5, (z / MILE) * 5))) };
      },
    }));
    const clouds = lid(style, sky);
    if (clouds) out.add(clouds);
    if (worked) out.add(riding(columns(style, 'sail', style.blight.black, [{ x: FORGE[0] + 2, z: FORGE[1] - 6, y0: risesFt(FORGE[0] / MILE, FORGE[1] / MILE) + 74, y1: 23_200, rows: [90, 40, 12][level], sides: [12, 8, 5][level], wide: (v) => 5.5 + 64 * smooth(0, 0.05, v) + 190 * v }], 34), () => FOOT));
    if (level < 2) {
      const kit = new Kit(), floor = (x: number, z: number, y = 0) => at(x * MILE, risesFt(x, z) + y, z * MILE);
      if (worked) for (const [i, [x, z]] of HEARTHS.entries()) for (let k = 0; k < 3; k++) kit.add('glow', cone(9 + 5 * k, 30 + 14 * ((i + k) % 3), 5), floor(x + (k - 1) * 0.003, z + (((i * k) % 3) - 1) * 0.003, -2));
      const placed = yield* kit.build(style);
      placed.add(new Mesh(streamShape(), style.material('road', { tint: style.blight.black })));
      out.add(riding(placed, () => FOOT));
    }
    return out;
  },
};
export default shayolGhul;
