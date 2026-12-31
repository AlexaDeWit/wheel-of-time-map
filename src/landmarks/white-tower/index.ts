// Tar Valon, with the White Tower at its middle: the island, the river round it, the Shining Walls, both
// harbours, the six bridges with their towns, and the Ogier Grove.
// From the books: the island, about eight miles by three. The Tower, bone white, 600 ft tall, 300 wide at the
// foot and 200 at its flat top, with two wings. Walls of 50 ft with 64 towers of 100. Harbours at both tips.
// Bridges in one arch without piers. Towers joined by high bridges. Buildings shaped like waves, shells and
// cliffs. A walled grove in the south-east.
// Ours: the street plan, which building stands where, and where exactly each bridge crosses.
import { CylinderGeometry, IcosahedronGeometry, Matrix4, SphereGeometry, Vector3 } from 'three';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import { at, bar, block, cone, drum, flat, Kit, mix, noise, patch, random, smooth, turned, type PlacedLandmark } from '../kit';

const LONG = 4 * MILE, WIDE = 1.3 * MILE, LAKE = 5.4 * MILE;
/** Half the island's width at a distance south of the middle: a willow leaf. */
const leaf = (z: number) => (Math.abs(z) >= LONG ? 0 : WIDE * (1 - (z / LONG) ** 2) ** 0.8);
/** Half the width of river and island together. */
const bank = (z: number) => 0.32 * MILE + 1.95 * MILE * Math.max(0, 1 - (z / LAKE) ** 2) ** 1.3;
/** The bridges, clockwise from the north-east: Luagde, Daghain, Osenrein, Alindaer, Darein, Jualdhe. */
const BRIDGES = [[1, -2.45], [1, 0], [1, 2.45], [-1, 2.45], [-1, 0], [-1, -2.45]].map(([side, z]) => {
  const from = z * MILE, to = from * 1.22;
  return { side, from: new Vector3(side * (leaf(from) - 200), 0, from), to: new Vector3(side * (bank(to) + 500), 0, to) };
});
const GROVE = { x: 0.55 * MILE, z: 1.5 * MILE, rx: 0.42 * MILE, rz: 0.9 * MILE };
const inGrove = (x: number, z: number, grow = 1) => ((x - GROVE.x) / (GROVE.rx * grow)) ** 2 + ((z - GROVE.z) / (GROVE.rz * grow)) ** 2 < 1;
const GROUNDS = 2_300, AVENUE = 130;

/** Main streets: one down the island, one from the Tower to each bridge, and two rounds. */
function onStreet(x: number, z: number): boolean {
  if (Math.abs(x) < AVENUE) return true;
  for (const { from } of BRIDGES) {
    const l = Math.hypot(from.x, from.z), t = (x * from.x + z * from.z) / l;
    if (t > 0 && Math.abs(x * from.z - z * from.x) / l < AVENUE * 0.8) return true;
  }
  const r = Math.hypot(x / 0.62, z);
  return Math.abs(r - 7_600) < 110 || Math.abs(r - 13_800) < 110;
}
const wallLine = (n: number) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (i / n) * 2 * Math.PI, z = -LONG * 0.992 * Math.cos(a);
  return new Vector3(Math.sign(Math.sin(a) || 1) * Math.max(0, leaf(z) - 160), 0, z);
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
  const round = Array.from({ length: 41 }, (_, i) => new Vector3(GROUNDS * 0.62 * Math.cos(i * Math.PI / 20), 14, GROUNDS * Math.sin(i * Math.PI / 20)));
  kit.add('whitestone', bar(round, 14, 30));
}

function sixBridges(kit: Kit, n: number, ribs: number) {
  for (const { from, to } of BRIDGES) {
    const deck = (t: number) => from.clone().lerp(to, t).setY(52 + 290 * Math.sin(Math.PI * t));
    const across = new Vector3(0, 1, 0).cross(to.clone().sub(from)).normalize();
    const line = (f: (t: number) => Vector3) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    kit.add('whitestone', bar(line(deck), 90, 14));
    if (!ribs) continue;
    for (const s of [-1, 1]) {
      const low = (t: number) => from.clone().lerp(to, mix(0.02, 0.98, t)).setY(6 + 290 * Math.sin(Math.PI * t) ** 0.85).addScaledVector(across, s * 40);
      kit.add('whitestone', bar(line(low), 10, 14));
      for (let i = 1; i < ribs; i++) { // the lace
        const t = i / ribs, u = Math.min(0.99, Math.max(0.01, t + (i % 2 ? 0.6 : -0.6) / ribs));
        kit.add('whitestone', bar([low(t), deck(u).addScaledVector(across, s * 42)], 7, 7));
      }
    }
    for (const end of [from, to]) for (const s of [-1, 1]) kit.add('whitestone', drum(38, 32, 150, 8), at(end.x + across.x * s * 85, -20, end.z + across.z * s * 85));
  }
}

const whiteTower: PlacedLandmark = {
  id: 'white-tower', placeId: 'white-tower', sizeFt: 8.8 * MILE, levelOverFt: 5.6 * MILE,
  build(level, style, rich = false) {
    const kit = new Kit(), rnd = random(4_242), near = level === 0;
    theTower(kit, [rich ? 48 : 22, 12, 8][level], near);

    // The island on its quays, inside the Shining Walls.
    const line = wallLine([96, 48, 24][level]), wall = level < 2 ? 50 : 70;
    kit.add('whitestone', bar(raise(line, wall / 2 - 10), level < 2 ? 40 : 90, wall + 20));
    if (level < 2) for (const p of evenly(line, 64)) kit.add('whitestone', drum(46, 40, 100, rich ? 10 : 5), at(p.x, 0, p.z));
    for (const s of level < 2 ? [-1, 1] : []) { // Northharbor and Southharbor, closed by a chain between two towers
      const r = s < 0 ? 2_300 : 1_900, arm = (e: number) => Array.from({ length: 13 }, (_, i) => {
        const a = mix(0.13, 2.45, i / 12);
        return new Vector3(e * r * Math.sin(a), 14, s * (LONG + 500 + r * Math.cos(a)));
      });
      for (const e of [-1, 1]) {
        const points = arm(e);
        kit.add('whitestone', bar(points, 44, 72));
        kit.add('whitestone', drum(60, 50, 120, 10), at(points[0].x, 0, points[0].z));
      }
    }
    sixBridges(kit, [rich ? 36 : 14, 8, 5][level], [rich ? 44 : 10, 0, 0][level]);

    // Tall towers in clusters, joined high up. Some buildings are shells and waves.
    const tall: Vector3[] = [], homes = [[0, -1.0], [-0.55, -0.5], [0.6, -0.55], [-0.6, 0.55], [0, 1.2], [-0.35, -2.1], [0.3, -2.3], [-0.35, 2.2], [0.25, 3.0]];
    for (const [cx, cz] of homes) for (let i = 0; i < [rich ? 7 : 4, 3, 1][level]; i++) {
      const x = cx * MILE + (rnd() - 0.5) * 2_000, z = cz * MILE + (rnd() - 0.5) * 2_400, h = mix(190, 430, rnd() * rnd() + 0.15) * (1 - 0.3 * Math.abs(z) / LONG);
      if (Math.abs(x) > leaf(z) - 350 || Math.hypot(x / 0.62, z) < GROUNDS + 150 || inGrove(x, z) || onStreet(x, z)) continue;
      const w = mix(32, 58, rnd());
      kit.add('whitestone', turned([[w * 1.25, 0], [w * 0.86, h * 0.5], [w * 0.75, h], [w * 1.05, h + 8], [w * 0.9, h + 24], [w * 0.4, h + 52], [0, h + 86]], near ? (rich ? 14 : 7) : 5), at(x, 0, z));
      tall.push(new Vector3(x, h, z));
    }
    if (near) {
      for (let i = 0; i < tall.length; i++) for (let j = i + 1; j < tall.length; j++) {
        const a = tall[i], b = tall[j], d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d > 1_250) continue;
        const y = Math.min(a.y, b.y) * 0.82;
        kit.add('whitestone', bar(Array.from({ length: 7 }, (_, k) => a.clone().lerp(b, k / 6).setY(y + 26 * Math.sin(Math.PI * k / 6))), 12, 7));
      }
      const half = new SphereGeometry(1, rich ? 12 : 6, rich ? 5 : 3, 0, Math.PI, 0, Math.PI / 2);
      for (let i = 0; i < (rich ? 34 : 12); i++) {
        const z = mix(-0.85, 0.85, rnd()) * LONG, x = mix(-0.8, 0.8, rnd()) * leaf(z);
        if (Math.hypot(x / 0.62, z) < GROUNDS + 250 || inGrove(x, z, 1.1) || onStreet(x, z)) continue;
        const turn = rnd() * 7;
        for (let k = 0; k < 4; k++) { // four shells, or four breaking waves, one behind the other
          const size = mix(125, 60, k / 3), off = (k - 1.5) * 62;
          const m = i % 2 ? at(0, 0, off, 0, size, size * 1.35, size * 0.9) : at(off, 0, 0, 0, size * 0.9, size * 0.95, 130);
          kit.add('whitestone', half, new Matrix4().multiplyMatrices(at(x, 0, z, turn), m));
        }
      }
    }

    // Houses: rows that follow the shore and open round the main streets, taller towards the middle. Then the bridge towns.
    const walls: Matrix4[] = [], halls: Matrix4[] = [], step = [rich ? 250 : 740, 1_120, 2_600][level];
    const house = (x: number, z: number, turn: number, w: number, h: number, d: number) => 
      (level < 2 && Math.abs(x) < leaf(z) && rnd() < 0.3 ? halls : walls).push(at(x, -4, z, turn, w, h, d)); // white stone or tiled
    for (let gz = -LONG; gz < LONG; gz += step) for (let gx = -WIDE; gx < WIDE; gx += step) {
      const wide = leaf(gz) - 240 - step / 2, side = Math.sign(gx), inland = Math.abs(gx) - step / 4;
      if (inland > wide) continue;
      const x = side * (wide - inland) + (rnd() - 0.5) * step * 0.12, z = gz + (rnd() - 0.5) * step * 0.12, r = Math.hypot(x / 0.62, z);
      if (r < GROUNDS + step * 0.5 || inGrove(x, z, 1.04) || (level < 2 && onStreet(x, z))) continue;
      const h = mix(34, 92, rnd() * rnd()) * mix(1.25, 0.75, Math.min(1, r / LONG)) + (rnd() < 0.05 ? 60 : 0);
      house(x, z, -side * Math.atan((leaf(gz + 50) - leaf(gz - 50)) / 100) * (Math.abs(x) / leaf(gz)), step * mix(0.58, 0.88, rnd()), h, step * mix(0.58, 0.88, rnd()));
    }
    if (level < 2) for (const { side, to } of BRIDGES) for (let i = 0; i < [rich ? 200 : 32, 12][level]; i++) {
      const r = 2_700 * Math.sqrt(rnd()), a = rnd() * 2 * Math.PI, x = to.x + side * (1_900 + r * Math.cos(a)), z = to.z + r * Math.sin(a);
      if (Math.abs(x) < bank(z) + 250 || Math.abs(z - to.z) < 70) continue;
      const w = near ? (rich ? 1 : 2.2) : 3.4;
      house(x, z, rnd() * 0.5, w * mix(45, 80, rnd()), mix(20, 34, rnd()), w * mix(55, 95, rnd()));
    }
    kit.crowd('whitestone', block(1, 1, 1, 0.9), halls);
    kit.crowd('wall', shell(), walls);
    kit.crowd('roof', cone(0.76, 0.42, 4).rotateY(Math.PI / 4).translate(0, 0.98, 0), walls);

    // The Grove's Great Trees, and trees in the Tower grounds.
    const trees: Matrix4[] = [];
    for (let i = 0; i < [rich ? 1_500 : 130, 50, 16][level]; i++) {
      const a = rnd() * 2 * Math.PI, d = Math.sqrt(rnd()), wide = mix(110, 210, rnd()) * (near && rich ? 0.75 : 1.2);
      const x = GROVE.x + GROVE.rx * d * Math.cos(a), z = GROVE.z + GROVE.rz * d * Math.sin(a);
      if (Math.abs(x) < leaf(z) - 260) trees.push(at(x, 120, z, a, wide, mix(130, 210, rnd()), wide));
    }
    if (near) for (let i = 0; i < (rich ? 110 : 30); i++) {
      const a = rnd() * 2 * Math.PI, d = mix(0.55, 0.93, rnd()), x = GROUNDS * 0.62 * d * Math.cos(a), z = GROUNDS * d * Math.sin(a);
      if (Math.abs(x) > 80 && Math.abs(z) > 330 && Math.hypot(x, z - 900) > 330) trees.push(at(x, 26, z, a, 34, 34, 34));
    }
    kit.crowd('leaf', new IcosahedronGeometry(1, 0), trees);

    const out = kit.build(style);
    if (level === 2) return out;
    // The island, the two arms of the Erinin and the far banks. The banks run down into the land around.
    const segments = [96, 60][level], RINGS = 9;
    out.add(patch(style, {
      rings: RINGS, segments,
      point(ring, turn) {
        const a = turn * 2 * Math.PI, s = Math.sin(a), flank = Math.min(1, Math.abs(s) * 5) * Math.sign(s);
        const zi = -LONG * Math.cos(a), zb = -LAKE * Math.cos(a), shore = [flank * bank(zb), zb];
        if (ring < 3) return [GROUNDS * 0.62 * s * [0, 1, 1.03][ring], -GROUNDS * Math.cos(a) * [0, 1, 1.03][ring]];
        if (ring === 3) return [Math.sign(s) * leaf(zi), zi];
        if (ring === 4) return [Math.sign(s) * (leaf(zi) + 12) * Math.min(1, Math.abs(s) * 9), zi * 1.004];
        const out = [0, 16, 900, 4_000, 9_000][ring - 5], l = Math.hypot(...shore) || 1;
        return [shore[0] + (shore[0] / l) * out, shore[1] + (shore[1] / l) * out];
      },
      height(x, z, ground, ring) {
        if (ring < 4) return ground.levelFt;
        if (ring < 6) return ground.levelFt - 22;
        if (ring === RINGS) return ground.at(x, z) - 150;
        const land = ground.at(x, z), t = [0, 0.7][ring - 7] ?? 0;
        return ring === 6 ? ground.levelFt - 8 : mix(ground.levelFt - 4, land + 10, smooth(0, 1, t));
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
