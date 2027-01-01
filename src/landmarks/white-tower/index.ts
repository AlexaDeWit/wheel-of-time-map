// Tar Valon, with the White Tower at its middle: the island, the river round it, the Shining Walls, both
// harbours, the six bridges with their towns, and the Ogier Grove. plan.ts holds where things lie.
// From the books: a thick bone-white shaft of almost a hundred spans (a span is six feet, though the 1997 guide
// says 500 ft), 300 ft across at the foot. Walls of silver-streaked white stone with towers all along them, and
// the tallest towers at the six bridge gates. Bridges of stone lace that leap to the far bank without a pier,
// over fifty paces up. Lesser towers, some spiral, some fluted, joined by bridges in the air. Buildings shaped
// like waves, fish and birds. From readers' atlases: 64 wall towers, and the heights of wall and towers.
// The bridges are longer here, up to 1.6 miles against the novels' "nearly a mile", because the guide's plan
// draws the river that wide.
// Ours: the streets between the avenues, which building stands where, and the look of each one.
import { CylinderGeometry, IcosahedronGeometry, Matrix4, SphereGeometry, Vector3 } from 'three';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import {
  BRIDGES, east, farEast, farWest, groveAt, GROUNDS, HARBOURS, inGrounds, inGrove, LAKE_NORTH, LAKE_SOUTH, NORTH, onStreet, SOUTH, west,
} from './plan';
import { at, bar, block, cone, drum, flat, Kit, mix, noise, patch, random, smooth, turned, type PlacedLandmark } from '../kit';

const flatAt = ([x, z]: readonly number[]) => new Vector3(x * MILE, 0, z * MILE);
/** A point on a closed outline made of an eastern and a western curve. Turn 0 is the north end. */
function rim(e: (z: number) => number, w: (z: number) => number, z0: number, z1: number, turn: number): [number, number] {
  const a = turn * 2 * Math.PI, s = Math.sin(a), z = mix(z0, z1, (1 - Math.cos(a)) / 2), mid = (e(z) + w(z)) / 2;
  return [mix(mid, s >= 0 ? e(z) : w(z), Math.min(1, Math.abs(s) * 6)), z];
}
const shore = (turn: number) => rim(east, west, NORTH, SOUTH, turn);
/** Miles in from the nearer shore. */
const inland = (x: number, z: number) => (z < NORTH || z > SOUTH ? -1 : Math.min(east(z) - x, x - west(z)));

const wallLine = (n: number) => Array.from({ length: n + 1 }, (_, i) => {
  const [x, z] = shore(i / n), mid = (east(z) + west(z)) / 2;
  return new Vector3((x - Math.sign(x - mid) * 0.025) * MILE, 0, z * 0.997 * MILE);
});
function evenly(line: Vector3[], count: number): Vector3[] {
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + line[i].distanceTo(line[i - 1]));
  return Array.from({ length: count }, (_, k) => {
    const d = ((k + 0.5) / count) * run[run.length - 1], i = Math.max(1, run.findIndex((r) => r >= d));
    return line[i - 1].clone().lerp(line[i], (d - run[i - 1]) / (run[i] - run[i - 1]));
  });
}
/** A house's walls: a block with neither floor nor top, since neither is ever seen. */
const shell = () => flat(new CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0));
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

function sixBridges(kit: Kit, n: number, ribs: number) {
  for (const { gate, end } of BRIDGES) {
    const from = flatAt(gate), to = flatAt(end);
    const deck = (t: number) => from.clone().lerp(to, t).setY(40 + 165 * Math.sin(Math.PI * t));
    const across = new Vector3(0, 1, 0).cross(to.clone().sub(from)).normalize();
    const line = (f: (t: number) => Vector3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    kit.add('whitestone', bar(line(deck), 90, 14));
    if (!ribs) continue;
    for (const s of [-1, 1]) {
      const low = (t: number) => from.clone().lerp(to, mix(0.02, 0.98, t)).setY(4 + 155 * Math.sin(Math.PI * t) ** 0.85).addScaledVector(across, s * 40);
      kit.add('whitestone', bar(line(low), 10, 14));
      for (let i = 1; i < ribs; i++) { // the lace
        const t = i / ribs, u = Math.min(0.99, Math.max(0.01, t + (i % 2 ? 0.6 : -0.6) / ribs));
        kit.add('whitestone', bar([low(t), deck(u).addScaledVector(across, s * 42)], 7, 7));
      }
    }
    for (const s of [-1, 1]) kit.add('whitestone', drum(62, 54, 165, 8), at(from.x + across.x * s * 110, -10, from.z + across.z * s * 110)); // the gate
  }
}

const whiteTower: PlacedLandmark = {
  id: 'white-tower', placeId: 'white-tower', sizeFt: 14 * MILE, levelOverFt: 6.5 * MILE,
  build(level, style, rich = false) {
    const kit = new Kit(), rnd = random(4_242), near = level === 0;
    theTower(kit, [rich ? 48 : 22, 12, 8][level], near);

    // The island on its quays, inside the Shining Walls.
    const line = wallLine([96, 48, 24][level]), wall = level < 2 ? 50 : 70;
    kit.add('whitestone', bar(raise(line, wall / 2 - 10), level < 2 ? 40 : 90, wall + 20));
    if (level < 2) for (const p of evenly(line, 64)) kit.add('whitestone', drum(46, 40, 100, rich ? 10 : 5), at(p.x, 0, p.z));
    for (const h of level < 2 ? HARBOURS : []) for (const e of [-1, 1]) { // rings, open to the river
      const points = Array.from({ length: 15 }, (_, i) => {
        const a = mix(0.13, Math.PI, i / 14);
        return new Vector3((h.x + e * h.r * Math.sin(a)) * MILE, 14, (h.z + h.out * h.r * Math.cos(a)) * MILE);
      });
      kit.add('whitestone', bar(points, 44, 72));
      kit.add('whitestone', drum(60, 50, 120, 10), at(points[0].x, 0, points[0].z));
    }
    sixBridges(kit, [rich ? 36 : 14, 8, 5][level], [rich ? 44 : 10, 0, 0][level]);

    // Tall towers in clusters, joined high up. Some buildings are shells and waves.
    const tall: Vector3[] = [], homes = [[0.15, -1.1], [-0.7, -0.6], [0.75, -0.5], [-0.7, 0.5], [0.5, 0.75], [-0.4, -2.1], [0.25, -2.5], [-0.3, 2.1], [0.6, 2.4], [-0.1, -3.6]];
    for (const [cx, cz] of homes) for (let i = 0; i < [rich ? 7 : 4, 3, 1][level]; i++) {
      const X = cx + (rnd() - 0.5) * 0.34, Z = cz + (rnd() - 0.5) * 0.4, x = X * MILE, z = Z * MILE, h = mix(190, 430, rnd() * rnd() + 0.15) * (1 - 0.06 * Math.abs(Z));
      if (inland(X, Z) < 0.07 || inGrounds(X, Z, 0.03) || inGrove(X, Z) || onStreet(X, Z, 0.022)) continue;
      const w = mix(32, 58, rnd());
      kit.add('whitestone', turned([[w * 1.25, 0], [w * 0.86, h * 0.5], [w * 0.75, h], [w * 1.05, h + 8], [w * 0.9, h + 24], [w * 0.4, h + 52], [0, h + 86]], near ? (rich ? 14 : 7) : 5), at(x, 0, z));
      if (rich && near && i % 3 === 0) kit.add('whitestone', bar(Array.from({ length: 33 }, (_, k) => { // a spiral stair outside
        const t = k / 32, a = t * 5 * Math.PI, reach = w * mix(1.22, 0.82, t) + 5;
        return new Vector3(x + reach * Math.cos(a), 10 + t * h * 0.96, z + reach * Math.sin(a));
      }), 11, 11));
      tall.push(new Vector3(x, h, z));
    }
    if (near) {
      for (let i = 0; i < tall.length; i++) for (let j = i + 1; j < tall.length; j++) {
        const a = tall[i], b = tall[j], d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d > 1_250) continue;
        const y = Math.min(a.y, b.y) * 0.82;
        kit.add('whitestone', bar(Array.from({ length: 7 }, (_, k) => a.clone().lerp(b, k / 6).setY(y + 26 * Math.sin(Math.PI * k / 6))), 12, 7));
      }
      const shellShape = new SphereGeometry(1, rich ? 14 : 6, rich ? 5 : 3, 0, 2 * Math.PI, 0, Math.PI / 2);
      for (let i = 0; i < (rich ? 34 : 12); i++) {
        const Z = mix(NORTH + 0.5, SOUTH - 0.4, rnd()), X = mix(west(Z), east(Z), mix(0.12, 0.88, rnd())), x = X * MILE, z = Z * MILE;
        if (inGrounds(X, Z, 0.05) || inGrove(X, Z, 1.1) || onStreet(X, Z, 0.04)) continue;
        const turn = rnd() * 7;
        for (let k = 0; k < 4; k++) { // four shells, or four breaking waves, one behind the other
          const size = mix(125, 60, k / 3), off = (k - 1.5) * 62;
          const m = i % 2 ? at(0, 0, off, 0, size, size * 1.35, size * 0.9) : at(off, 0, 0, 0, size * 0.9, size * 0.95, 130);
          kit.add('whitestone', shellShape, new Matrix4().multiplyMatrices(at(x, 0, z, turn), m));
        }
      }
    }

    // Houses: rows that follow the shore and open round the main streets, taller towards the middle. Then the bridge towns.
    const walls: Matrix4[] = [], halls: Matrix4[] = [], step = [rich ? 250 : 740, 1_120, 2_600][level];
    const house = (x: number, z: number, turn: number, w: number, h: number, d: number) => 
      (level < 2 && inland(x / MILE, z / MILE) > 0 && rnd() < 0.3 ? halls : walls).push(at(x, -4, z, turn, w, h, d)); // white stone or tiled
    const s = step / MILE;
    for (let gz = NORTH + 0.1; gz < SOUTH - 0.05; gz += s) for (const [edge, side] of [[east, 1], [west, -1]] as const) {
      const half = (east(gz) - west(gz)) / 2, slope = Math.atan((edge(gz + 0.02) - edge(gz - 0.02)) / 0.04);
      for (let d = 0.045 + s / 2; d < half; d += s) {
        const X = edge(gz) - side * (d + (rnd() - 0.5) * s * 0.12), Z = gz + (rnd() - 0.5) * s * 0.12;
        if (inGrounds(X, Z, s * 0.4) || inGrove(X, Z, 1.04) || (level < 2 && onStreet(X, Z, 0.018 + s * 0.3))) continue;
        const h = mix(34, 92, rnd() * rnd()) * mix(1.25, 0.8, Math.min(1, Math.hypot(X, Z) / 4)) + (rnd() < 0.05 ? 60 : 0);
        house(X * MILE, Z * MILE, slope * (1 - d / half), step * mix(0.58, 0.88, rnd()), h, step * mix(0.58, 0.88, rnd()));
      }
    }
    if (level < 2) for (const { gate, end } of BRIDGES) for (let i = 0; i < [rich ? 200 : 32, 12][level]; i++) {
      const out = Math.sign(end[0]), r = 0.42 * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI, X = end[0] + out * 0.3 + r * Math.cos(a), Z = end[1] + r * Math.sin(a);
      const way = (end[1] - gate[1]) / (end[0] - gate[0]);
      if ((out > 0 ? X - farEast(Z) : farWest(Z) - X) < 0.05 || Math.abs(Z - end[1] - (X - end[0]) * way) < 0.018) continue;
      const w = near ? (rich ? 1 : 2.2) : 3.4;
      house(X * MILE, Z * MILE, Math.atan(-way), w * mix(45, 80, rnd()), mix(20, 34, rnd()), w * mix(55, 95, rnd()));
    }
    kit.crowd('whitestone', block(1, 1, 1, 0.9), halls);
    kit.crowd('wall', shell(), walls);
    kit.crowd('roof', cone(0.76, 0.42, 4).rotateY(Math.PI / 4).translate(0, 0.98, 0), walls);

    // The Grove's Great Trees, and trees in the Tower grounds.
    const trees: Matrix4[] = [];
    for (let i = 0; i < [rich ? 1_500 : 130, 50, 16][level]; i++) {
      const a = rnd() * 2 * Math.PI, d = Math.sqrt(rnd()), wide = mix(110, 210, rnd()) * (near && rich ? 0.75 : 1.2);
      const [x, z] = groveAt(a, d);
      if (inland(x, z) > 0.05) trees.push(at(x * MILE, 120, z * MILE, a, wide, mix(130, 210, rnd()), wide));
    }
    if (near) for (let i = 0; i < (rich ? 110 : 30); i++) {
      const x = mix(-0.92, 0.92, rnd()) * GROUNDS.half * MILE, z = (GROUNDS.z + mix(-0.92, 0.92, rnd()) * GROUNDS.half) * MILE;
      if (Math.abs(x) > 80 && (Math.abs(x) > 700 || (Math.abs(z) > 330 && Math.hypot(x, z - 900) > 330))) trees.push(at(x, 26, z, i, 34, 34, 34));
    }
    kit.crowd('leaf', new IcosahedronGeometry(1, 0), trees);

    const out = kit.build(style);
    if (level === 2) return out;
    // The island, the two arms of the Erinin and the far banks. The banks run down into the land around.
    const segments = [96, 60][level], RINGS = 9;
    out.add(patch(style, {
      rings: RINGS, segments,
      point(ring, turn) {
        if (ring < 3) { // the Tower's lawns
          const a = turn * 2 * Math.PI, x = Math.sin(a), z = -Math.cos(a), k = (GROUNDS.half * MILE * [0, 1, 1.02][ring]) / Math.max(Math.abs(x), Math.abs(z));
          return [GROUNDS.x + x * k, GROUNDS.z * MILE + z * k];
        }
        const [ix, iz] = shore(turn);
        if (ring < 5) { // the quay, and the water just off it
          const grow = ring === 3 ? 1 : 1.0015;
          return [ix * MILE * grow, iz * MILE * grow];
        }
        const [bx, bz] = rim(farEast, farWest, LAKE_NORTH, LAKE_SOUTH, turn), l = Math.hypot(bx, bz), out = [0, 16, 900, 4_000, 9_000][ring - 5];
        return [bx * MILE + (bx / l) * out, bz * MILE + (bz / l) * out];
      },
      height(x, z, ground, ring) {
        if (ring < 4) return ground.levelFt;
        if (ring < 6) return ground.levelFt - 22;
        if (ring === RINGS) return ground.at(x, z) - 150;
        const land = ground.at(x, z), Z = z / MILE;
        if (Z < LAKE_NORTH + 0.02 || Z > LAKE_SOUTH - 0.02) return land - 150; // no bank where the river runs in and out
        const t = [0, 0.7][ring - 7] ?? 0;
        return ring === 6 ? ground.levelFt - 16 : mix(ground.levelFt - 16, land + 4, smooth(0, 1, t));
      },
      cover(x, z, _h, _slope, ring) {
        if (ring < 2) return { a: Biome.Grassland };
        if (ring < 4) return { a: Biome.City };
        if (ring < 6) return { a: Biome.Lake };
        return { a: Biome.Farmland, trees: 0.25 * smooth(0.55, 0.7, noise(x / 3_000, z / 3_000)) };
      },
    }));
    return out;
  },
};
export default whiteTower;
