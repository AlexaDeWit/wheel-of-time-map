// Shayol Ghul, and Thakan'dar at its foot: a valley that is always full of fog.
// From the books: the mountain stands at the west end of the valley, which runs east and west, and the way in is a narrow
// pass at the east end (AMoL 24, the Companion). Slopes like a serrated knife, rent by gashes that spit steam. Fog fills the valley as
// liquid fills a cup, and hearths like open wounds redden it from below. Near the foot of the slope stands a great forge of
// rough stone with a gray roof and light in its cramped windows, and past it runs one black and deadly stream. We let it sink away before the pass. Smoke climbs from the mountain
// to the clouds, which roil round the peak like a sea turned over (LoC prologue, ToM and AMoL). Bare rock, with no plant or lichen.
// The striped sky is seen only from inside the Pit of Doom, so it isn't here. Ours: every height, length and width, the bends, where
// the hearths lie, and a lid of cloud low enough for the peak to show, which the books say is hidden.
import { BufferAttribute, BufferGeometry, Group, Mesh } from 'three/webgpu';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import { at, bank, billowRing, block, cone, footFt, Kit, noise, patch, ridges, riding, smokeVent, smooth, type Ground, type PlacedLandmark } from '../kit';

const SUMMIT_FT = 26_000, REACH = 18 * MILE, MID = 8, EAST = Math.PI / 2;
/** The valley in miles from the peak, x to the east. Its floor bends a little and pinches together at the pass. */
const bend = (x: number) => 0.55 * Math.sin(x * 0.5 + 1) * smooth(4, 7, x);
const half = (x: number) => 0.5 + 1.9 * smooth(13, 9, x) * (0.8 + 0.4 * noise(x * 0.7, 3)) + 2.5 * smooth(14.6, 17, x);
/** Feet of the valley's floor over the land around: it climbs to the pass and goes down again behind it. */
const floorFt = (x: number, z: number) => 330 + 900 * smooth(11, 13.4, x) * smooth(17, 14.4, x) + 90 * noise(x * 2.1, z * 2.1);
/** Where the stream runs, as z, and the forge beside it. */
const stream = (x: number) => bend(x) + 0.5 * Math.sin(x * 1.3) * smooth(3, 5, x) - 0.35;
const FORGE = [5.5, stream(5.5) + 0.03] as const;
const HEARTHS = Array.from({ length: 30 }, (_, i): [number, number] => { const x = 5 + 7.2 * ((i * 0.618) % 1); return [x, bend(x) + (noise(i * 3.3, 8) * 2 - 1) * (half(x) - 0.4) * 0.95]; });
const GASH = [0.5 * MILE, -0.25 * MILE] as const, STEAM = [2.3 * MILE, 1.5 * MILE] as const;

/** Feet over the land around, at a point in miles. */
function risesFt(X: number, Z: number): number {
  const r = Math.hypot(X, Z), a = Math.atan2(Z, X), east = smooth(1.1, 0.35, Math.abs(a)), wide = 9 - 3.9 * east;
  const cone = Math.max(0, 1 - r / wide) ** 1.8;
  // Knife edges run down from the summit, and deep gashes between them.
  const teeth = Math.abs(((a * 5.5) / Math.PI + 0.5 * noise(X * 0.8, Z * 0.8) + 8) % 1 - 0.5) * 2;
  const peak = cone + ((ridges(X * 0.7 + 3, Z * 0.7, 5) - 0.6) * 0.34 + (teeth - 0.55) * 0.13) * smooth(0, 0.3, cone) * (1 - 0.7 * smooth(0.7, 1, cone));
  const off = Math.abs(Z - bend(X)) - half(X), along = smooth(2.5, 5, X) * smooth(17.8, 15, X), north = Z < bend(X) ? 1.25 : 1;
  const wall = along * smooth(0, 1.7, off) * smooth(6.5, 1.9, off) * (2_500 + 7_000 * ridges(X * 0.55 + 7, Z * 0.55 + 20, 5)) * north;
  const floor = along * smooth(0.5, -0.1, off) * floorFt(X, Z);
  return Math.max(SUMMIT_FT * peak, wall, floor) - 300 * (1 - along);
}
const shapeFt = (x: number, z: number, foot: number) => foot + risesFt(x / MILE, z / MILE);

/** How far the fog reaches from the middle of the valley, in miles. */
function brim(a: number): number {
  for (let d = 0.3; d < 7; d += 0.1) {
    const x = MID + d * Math.cos(a), z = bend(MID) + d * Math.sin(a);
    if (x < 3.9 || x > 13 || Math.abs(z - bend(x)) > half(x) + 0.75) return d;
  }
  return 7;
}

/** The stream, as a strip that lies on the floor. Its heights are from the land around. */
function streamShape(): BufferGeometry {
  const pos: number[] = [], index: number[] = [], n = 70, x0 = 4.3, x1 = 11;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, z = stream(x), w = ((26 + 22 * noise(i * 0.9, 2)) * smooth(0, 6, n - i)) / MILE;
    for (const s of [-1, 1]) pos.push(x * MILE, risesFt(x, z + s * w) + 7, (z + s * w) * MILE);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry().setIndex(index).setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

const shayolGhul: PlacedLandmark = {
  id: 'shayol-ghul', placeId: 'shayol-ghul', sizeFt: 2 * REACH, isGround: true,
  *build(level, style, rich = false) {
    const [rings, segments] = ([rich ? [170, 240] : [60, 110], [44, 90], [18, 48]] as const)[level], fog = [28, 14, 8][level];
    const onSlope = (x: number, z: number) => (g: Ground) => Math.max(shapeFt(x, z, footFt(g, REACH)), g.at(x, z));
    let foot = 0;
    const out = new Group().add(
      yield* patch(style, {
        rings, segments,
        point(ring, turn) {
          // Closer together towards the valley and its pass.
          const r = REACH * (ring / rings) ** 1.2, u = turn * 2 * Math.PI, a = u - 0.6 * Math.sin(u - EAST);
          return [r * Math.sin(a), -r * Math.cos(a)];
        },
        height(x, z, ground, ring) {
          if (ring === 0) foot = footFt(ground, REACH);
          const land = ground.at(x, z), h = shapeFt(x, z, foot);
          return ring < rings && h > land + 40 ? h : land - 200;
        },
        cover(x, z, _h, slope) {
          const pale = smooth(0.55, 0.75, noise((x / MILE) * 0.9, (z / MILE) * 3)) * smooth(0.9, 0.3, slope);
          return { a: Biome.BlastedLands, b: Biome.Rock, mix: 0.3 * pale };
        },
      }),
      yield* patch(style, { // the fog, filling the valley to the brim
        doubleSided: true, layers: [Biome.Ice, Biome.Rock],
        rings: fog, segments: fog * 5,
        point(ring, turn) {
          const a = turn * 2 * Math.PI, d = (ring / fog) * brim(a);
          return [(MID + d * Math.cos(a)) * MILE, (bend(MID) + d * Math.sin(a)) * MILE];
        },
        height(x, z, ground, ring) {
          if (ring === 0) foot = footFt(ground, REACH);
          const X = x / MILE, Z = z / MILE;
          return foot + 1_250 + 500 * noise(X * 0.9 + 50, Z * 0.9 + 50) + 160 * noise(X * 3, Z * 3 + 9) - (ring === fog ? 900 : 0);
        },
        cover(x, z) { // red where a hearth burns beneath
          let red = 0;
          for (const [hx, hz] of HEARTHS) red = Math.max(red, smooth(0.45, 0.05, Math.hypot(x / MILE - hx, z / MILE - hz)));
          return { layer: Math.min(1, red * (0.55 + 0.9 * noise((x / MILE) * 5, (z / MILE) * 5))) };
        },
      }),
      bank(style, [...billowRing(16, 1.5, 22_500, 0.8, 2, 0.4), ...billowRing(26, 2.8, 22_500, 0.95, 3), ...billowRing(38, 4.4, 22_500, 1.05, 4, -0.2)], 0.012, true),
    );
    if (level < 2) {
      const kit = new Kit(), floor = (x: number, z: number, y = 0) => at(x * MILE, risesFt(x, z) + y, z * MILE);
      for (const [i, [x, z]] of HEARTHS.entries()) for (let k = 0; k < 3; k++) kit.add('glow', cone(9 + 5 * k, 30 + 14 * ((i + k) % 3), 5), floor(x + (k - 1) * 0.003, z + (((i * k) % 3) - 1) * 0.003, -2));
      const [fx, fz] = FORGE, wide = 170, deep = 80, tall = 46;
      kit.add('stone', block(wide, tall + 20, deep, 0.97), floor(fx, fz, -20)).add('stone', block(wide + 14, 34, deep + 14, 0.25), floor(fx, fz, tall));
      kit.add('stone', block(26, 120, 26, 0.7), floor(fx - 0.011, fz, 0)).add('stone', block(18, 105, 18, 0.7), floor(fx + 0.009, fz, 0));
      for (const side of [-1, 1]) for (let k = -3; k <= 3; k++) kit.add('glow', block(5, 9, 2), at(fx * MILE + k * 22, risesFt(fx, fz) + 22, fz * MILE + side * (deep / 2 + 0.6)));
      const placed = yield* kit.build(style), tan = style.material('stone');
      for (const m of placed.children as Mesh[]) if (m.material === tan) m.material = style.material('stone', { tint: style.blight.stone });
      placed.add(new Mesh(streamShape(), style.material('road', { tint: style.blight.black })));
      out.add(riding(placed, (g) => footFt(g, REACH)));
    }
    return out.add(smokeVent(...GASH, 900, onSlope(...GASH)), smokeVent(...STEAM, 260, onSlope(...STEAM)));
  },
};
export default shayolGhul;
