// Tar Valon, with the White Tower at its middle: the island, the river round it, the Shining Walls, both
// harbours, the six bridges, and the Ogier Grove. plan.ts holds where things lie.
// From the books: a thick bone-white shaft of almost a hundred spans (a span is six feet, though the 1997 guide
// says 500 ft), 300 ft across at the foot. Walls of silver-streaked white stone with towers all along them, and
// the tallest towers at the six bridge gates. Bridges of stone lace that leap to the far bank without a pier,
// over fifty paces up. Lesser towers, some spiral, some fluted, joined by bridges in the air. Buildings shaped
// like waves, fish and birds. From readers' atlases: 64 wall towers, and the heights of wall and towers.
// Near by, the wall, the bridges, their gates and the harbours are the city's own kit: settlements/shining-walls.ts.
// The bridges are longer here, up to 1.6 miles against the novels' "nearly a mile", because the guide's plan
// draws the river that wide.
// Ours: the streets between the avenues, which building stands where, and the look of each one.
import { IcosahedronGeometry, Matrix4, SphereGeometry, Vector3 } from 'three/webgpu';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import {
  east, farEast, farWest, groveAt, GROUNDS, HARBOURS, LAKE_NORTH, LAKE_SOUTH, NORTH, QUAY_FT, rim, SHELLS, shore, shoreTurns, SOUTH, SPANS, TOWERS, wallRuns, west,
} from './plan';
import { at, bar, block, drum, Kit, mix, noise, patch, random, smooth, turned, type PlacedLandmark } from '../kit';

const flatAt = ([x, z]: readonly number[]) => new Vector3(x * MILE, 0, z * MILE);
const atMouth = (z: number) => z < (LAKE_NORTH + 0.02) * MILE || z > (LAKE_SOUTH - 0.02) * MILE;
/** Miles in from the nearer shore. */
const inland = (x: number, z: number) => (z < NORTH || z > SOUTH ? -1 : Math.min(east(z) - x, x - west(z)));

const raise = (line: Vector3[], y: number) => line.map((p) => p.clone().setY(y));

function theTower(kit: Kit, sides: number, near: boolean) {
  const profile: [number, number][] = [[178, 0], [178, 14], [150, 18]];
  for (let i = 1; i <= 8; i++) profile.push([100 + 50 * (1 - i / 8) ** 1.6, 18 + 552 * (i / 8)]);
  profile.push([112, 576], [112, 594], [106, 600], [104, 590], [0, 590]);
  kit.add('whitestone', turned(profile, sides));
  for (const s of [-1, 1]) {
    kit.add('whitestone', block(330, 150, 150, 0.97), at(s * 270, 0, 0));
    kit.add('whitestone', block(150, 175, 330, 0.95), at(s * 470, 0, 0));
    kit.add('whitestone', turned([[70, 0], [62, 215], [70, 222], [66, 236], [40, 262], [0, 274]], Math.max(8, sides / 2)), at(s * 470, 0, 0));
    if (near) for (const e of [-1, 1]) kit.add('whitestone', turned([[40, 0], [35, 185], [41, 190], [0, 222]], 10), at(s * 470, 0, e * 165));
  }
  if (!near) return;
  kit.add('whitestone', block(420, 110, 260, 0.96), at(0, 0, 900)); // the Library
  kit.add('whitestone', turned([[120, 110], [118, 130], [90, 165], [45, 186], [0, 192]], 20), at(0, 0, 900));
  for (const [x, z, w, d] of [[-900, -500, 420, 90], [900, -500, 420, 90], [-1_050, 520, 90, 420], [1_050, 520, 90, 420], [0, -1_100, 640, 90]]) kit.add('whitestone', block(w, 55, d, 0.95), at(x, 0, z));
  const g = GROUNDS.half * MILE, cz = GROUNDS.z * MILE;
  kit.add('whitestone', bar([[-g, -g], [g, -g], [g, g], [-g, g], [-g, -g]].map(([x, z]) => new Vector3(x, 14, z + cz)), 14, 30));
}

/** The bridges and their gates from far off: a pale ribbon from bank to bank, as high as the kit's. */
function sixBridges(kit: Kit, n: number) {
  for (const { foot, end, long, dir } of SPANS) {
    const from = flatAt(foot), to = flatAt(end), high = 160 + (long - 5_700) * 0.015;
    kit.add('whitestone', bar(Array.from({ length: n + 1 }, (_, i) => from.clone().lerp(to, i / n).setY(high * (1 - (1 - (2 * i) / n) ** 2) - 13)), 68, 36));
    for (const s of [-1, 1]) kit.add('whitestone', drum(56, 52, 232, 6), at(from.x - dir[1] * s * 101, -QUAY_FT, from.z + dir[0] * s * 101));
  }
}

const whiteTower: PlacedLandmark = {
  id: 'white-tower', placeId: 'white-tower', sizeFt: 14 * MILE,
  *build(level, style, rich = false) {
    const kit = new Kit(), rnd = random(4_242), near = level === 0;
    theTower(kit, [rich ? 48 : 22, 12, 8][level], near);
    yield;

    // The Shining Walls. Near by, all of this is the city's own kit, laid in settlements/shining-walls.ts. What is left here
    // stands inside its wall, so that the city is never without one.
    for (const run of wallRuns()) {
      const line = run.filter((_, i) => i === 0 || i === run.length - 1 || i % [6, 12, 40][level] === 0).map(flatAt);
      kit.add('whitestone', near ? bar(raise(line, 72), 34, 176) : bar(raise(line, 74), level === 1 ? 44 : 80, 192));
    }
    if (!near) for (const h of HARBOURS) {
      const n = level === 1 ? 40 : 16;
      kit.add('whitestone', bar(Array.from({ length: n + 1 }, (_, i) => { // rings, open to the river
        const a = mix(0.06, 2 * Math.PI - 0.06, i / n);
        return new Vector3((h.x + h.r * Math.sin(a)) * MILE, 74, (h.z + h.out * h.r * Math.cos(a)) * MILE);
      }), level === 1 ? 44 : 80, 192));
    }
    if (!near) sixBridges(kit, level === 1 ? 12 : 6);
    yield;

    // Tall towers in clusters, joined high up. Some buildings are shells and waves.
    const tall: Vector3[] = [];
    for (const { x: X, z: Z, w, h, i } of TOWERS) {
      yield;
      if (i >= [7, 3, 1][level]) continue;
      const x = X * MILE, z = Z * MILE;
      kit.add('whitestone', turned([[w * 1.25, 0], [w * 0.86, h * 0.5], [w * 0.75, h], [w * 1.05, h + 8], [w * 0.9, h + 24], [w * 0.4, h + 52], [0, h + 86]], near ? (rich ? 14 : 6) : 5), at(x, 0, z));
      if (rich && near && i % 3 === 0) kit.add('whitestone', bar(Array.from({ length: 33 }, (_, k) => { // a spiral stair outside
        const t = k / 32, a = t * 5 * Math.PI, reach = w * mix(1.22, 0.82, t) + 5;
        return new Vector3(x + reach * Math.cos(a), 10 + t * h * 0.96, z + reach * Math.sin(a));
      }), 11, 11));
      tall.push(new Vector3(x, h, z));
    }
    if (near) {
      for (let i = 0; i < tall.length; i++, yield) for (let j = i + 1; j < tall.length; j++) {
        const a = tall[i], b = tall[j], d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d > 1_250) continue;
        const y = Math.min(a.y, b.y) * 0.82;
        kit.add('whitestone', bar(Array.from({ length: 7 }, (_, k) => a.clone().lerp(b, k / 6).setY(y + 26 * Math.sin(Math.PI * k / 6))), 12, 7));
      }
      const shellShape = new SphereGeometry(1, rich ? 14 : 6, rich ? 5 : 2, 0, 2 * Math.PI, 0, Math.PI / 2);
      for (const [i, { x: X, z: Z, turn }] of SHELLS.entries()) {
        const x = X * MILE, z = Z * MILE;
        for (let k = 0; k < 4; k++) { // four shells, or four breaking waves, one behind the other
          const size = mix(125, 60, k / 3), off = (k - 1.5) * 62;
          const m = i % 2 ? at(0, 0, off, 0, size, size * 1.35, size * 0.9) : at(off, 0, 0, 0, size * 0.9, size * 0.95, 130);
          kit.add('whitestone', shellShape, new Matrix4().multiplyMatrices(at(x, 0, z, turn), m));
        }
      }
    }

    // The Grove's Great Trees, and trees in the Tower grounds.
    yield;
    const trees: Matrix4[] = [];
    for (let i = 0; i < [rich ? 1_500 : 108, 50, 16][level]; i++) {
      const a = rnd() * 2 * Math.PI, d = Math.sqrt(rnd()), wide = mix(110, 210, rnd()) * (near && rich ? 0.75 : 1.2);
      const [x, z] = groveAt(a, d);
      if (inland(x, z) > 0.05) trees.push(at(x * MILE, 120, z * MILE, a, wide, mix(130, 210, rnd()), wide));
    }
    if (near) for (let i = 0; i < (rich ? 110 : 30); i++) {
      const x = mix(-0.92, 0.92, rnd()) * GROUNDS.half * MILE, z = (GROUNDS.z + mix(-0.92, 0.92, rnd()) * GROUNDS.half) * MILE;
      if (Math.abs(x) > 80 && (Math.abs(x) > 700 || (Math.abs(z) > 330 && Math.hypot(x, z - 900) > 330))) trees.push(at(x, 26, z, i, 34, 34, 34));
    }
    kit.crowd('leaf', new IcosahedronGeometry(1, 0), trees);

    const out = yield* kit.build(style);
    if (level === 2) return out;
    // The island, the two arms of the Erinin and the far banks. The banks follow pad.ts down to the land around.
    const segments = [240, 84][level], BANK = [0, 16, 900, 4_000, 5_500, 7_000, 8_500, 10_500], RINGS = 4 + BANK.length, turns = shoreTurns(segments);
    out.add(yield* patch(style, {
      rings: RINGS, segments,
      point(ring, turn) {
        if (ring < 3) { // the Tower's lawns
          const a = turn * 2 * Math.PI, x = Math.sin(a), z = -Math.cos(a), k = (GROUNDS.half * MILE * [0, 1, 1.02][ring]) / Math.max(Math.abs(x), Math.abs(z));
          return [GROUNDS.x + x * k, GROUNDS.z * MILE + z * k];
        }
        turn = turns[Math.round(turn * segments)];
        if (ring < 5) { // under the wall, the street's height and the water's
          const [ix, iz] = shore(turn, ring === 4);
          return [ix * MILE, iz * MILE];
        }
        const on = (t: number) => rim(farEast, farWest, LAKE_NORTH, LAKE_SOUTH, t), [bx, bz] = on(turn), out = ring === 7 && atMouth(bz * MILE) ? 320 : BANK[ring - 5];
        const [x0, z0] = on(turn - 0.01), [x1, z1] = on(turn + 0.01), l = Math.hypot(x1 - x0, z1 - z0); // straight out from the shore
        return [bx * MILE + ((z1 - z0) / l) * out, bz * MILE - ((x1 - x0) / l) * out];
      },
      height(x, z, ground, ring) {
        if (ring < 4) return ground.levelFt;
        if (ring < 6) return ground.levelFt - QUAY_FT;
        // Where the river runs in and out its water reaches a little further, under the river's own.
        if (ring < 8 && atMouth(z)) return Math.max(ground.at(x, z) - 8, ground.levelFt - QUAY_FT);
        return ground.at(x, z) - (ring === 6 ? 8 : ring === RINGS ? 20 : 1);
      },
      cover(x, z, _h, _slope, ring) {
        if (ring < 2) return { a: Biome.Grassland };
        if (ring < 4) return { a: Biome.City };
        if (ring < 6 || (ring < 8 && atMouth(z))) return { a: Biome.Lake };
        return { a: Biome.Farmland, trees: 0.25 * smooth(0.55, 0.7, noise(x / 3_000, z / 3_000)) };
      },
    }));
    return out;
  },
};
export default whiteTower;
