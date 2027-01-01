// The heart of Stedding Tsofu: the stump, the hall of the Elders, houses under the grass, and the wood over all of it.
import type { Building, Raise } from '../format';
import { SAYS, ferns, greatTree, hall, house, path, src, tree } from './build';
import { STEPS, stump } from './alone';
import { LANE, SUNG, TROD } from './stuffs';
import { STUMP_R } from './trees';

const T35 = src('TGH', 35), T36 = src('TGH', 36);
type P = readonly [number, number];
/** x and z of the Great Trees, and how big. The first has the hall at its foot. */
const GREAT: readonly (readonly [number, number, number])[] = [[30, -640, 1.06], [-420, -420, 0.96], [455, -330, 1], [-640, -40, 1.05], [630, 90, 0.93], [-400, 330, 0.9], [330, 440, 1.02], [-60, 640, 1.08], [-700, 560, 1], [700, 620, 0.96], [-740, -690, 1.02], [720, -700, 1.06]];
const HALL: P = [20, -425], HALF = 850;
const near = (p: P, a: P, b: P) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return { far: Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t), at: [a[0] + dx * t, a[1] + dz * t] as P }; };

/** From each flight of steps a path winds out between the trees. */
function ways(b: Raise): P[][] {
  const out = STEPS.map((a): P[] => {
    const pts: P[] = [[-Math.sin(a) * (STUMP_R + 14), Math.cos(a) * (STUMP_R + 14)]];
    let dir = a;
    while (pts.length < 30) {
      const [x, z] = pts[pts.length - 1];
      let best = dir, score = -Infinity;
      for (let t = -0.5; t <= 0.5; t += 0.1) { // round the trunks, and not too straight
        const u = x - Math.sin(dir + t) * 42, v = z + Math.cos(dir + t) * 42, room = Math.min(...GREAT.map(([p, q, s]) => Math.hypot(p - u, q - v) - 70 * s), Math.hypot(u - HALL[0], v - HALL[1]) - 165);
        const s = Math.min(room, 70) / 20 - Math.abs(dir + t - a) * 1.2 - Math.abs(t) + b.rng() * 0.7;
        if (s > score) { score = s; best = dir + t; }
      }
      dir = best;
      const p: P = [x - Math.sin(dir) * 42, z + Math.cos(dir) * 42];
      if (Math.max(Math.abs(p[0]), Math.abs(p[1])) > HALF - 20) break;
      pts.push(p);
    }
    return pts;
  });
  return [...out, [[-Math.sin(2.7) * (STUMP_R + 14), Math.cos(2.7) * (STUMP_R + 14)], [-30, -215], [6, -258], [20, -284]]];
}

export const tsofu: Building = {
  id: 'stedding-tsofu-town', name: 'Stedding Tsofu', place: 'stedding-tsofu', ground: [HALF * 2 + 260, HALF * 2 + 260], sign: null,
  says: [
    { what: 'Grassy, flowering mounds lie scattered among the trees, and are houses. Several Great Trees grow right in the town, with a great deal of room between them.', basis: 'book', src: T35 },
    { what: 'Paths cross the great roots on ramps of earth. But for the paths, only the open space around the stump tells town from forest.', basis: 'book', src: T35 },
    { what: 'In the middle stands the stump of a Great Tree, nearly a hundred paces across, polished like a floor, with steps up to it.', basis: 'book', src: T35 },
    { what: 'The largest mound, the hall of the Elders, is a hill almost at the foot of a Great Tree.', basis: 'book', src: T36 },
    SAYS.tree, SAYS.tall, SAYS.roots, SAYS.wood, SAYS.frames, SAYS.steps,
    { what: 'No wall, no gate and no street. Where the mounds end, the town ends.', basis: 'inferred', src: [...T35, ...T36], why: 'Visitors notice that they have left only because there are no more mounds.' },
    { what: 'Where each house, path and tree stands, and how many there are. This is the middle of the town, not all of it.', basis: 'guess', why: 'No plan or number is given.' },
    SAYS.glass, SAYS.door, SAYS.bank, SAYS.size,
  ],
  build(b) {
    const lanes = ways(b), legs = lanes.flatMap((l) => l.slice(1).map((p, i) => [l[i], p] as const)), taken: [number, number, number][] = GREAT.map(([x, z, s]) => [x, z, 62 * s]);
    const way = (p: P) => { let best = near(p, ...legs[0]); for (const [a, c] of legs) { const n = near(p, a, c); if (n.far < best.far) best = n; } return best; }, free = (x: number, z: number, r: number) => taken.every(([u, v, s]) => Math.hypot(u - x, v - z) > s + r);
    stump(b); b.put('yard', LANE, 0, 0.01, 0, { shade: TROD, size: [392, undefined, 392], seen: 0 }); taken.push([0, 0, 215]);
    hall(b.from(HALL[0], 0, HALL[1])); taken.push([HALL[0], HALL[1], 140]);
    for (const [x, z, s] of GREAT) greatTree(b, x, z, s);
    // Earth goes over the roots wherever a path meets one.
    const roots = b.parts.filter((p) => p.shape.endsWith(':wild-great-root')).map((p) => { const s = Math.sin(p.turn), c = Math.cos(p.turn), at = (t: number): P => [p.x - s * t * p.d, p.z + c * t * p.d]; return [at(-0.5), at(0.28)] as const; });
    for (const l of lanes) path(b, l);
    for (const [a, c] of legs) for (const [p, q] of roots) {
      const dx = c[0] - a[0], dz = c[1] - a[1], ex = q[0] - p[0], ez = q[1] - p[1], d = dx * ez - dz * ex, t = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / d, u = ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / d;
      if (Math.abs(d) > 1 && t > 0 && t < 1 && u > 0 && u < 1) b.put('ramp', LANE, a[0] + dx * t, 0, a[1] + dz * t, { size: [14, 6.4 - 3 * u, 38], turn: Math.atan2(-dx, dz), seen: 0, shade: TROD });
    }
    // Houses: each looks at the path that passes it.
    let many = 0;
    for (let i = 0; i < 2400 && many < 44; i++) {
      const x = b.between(-HALF + 70, HALF - 70), z = b.between(-HALF + 70, HALF - 70), w = b.between(0.82, 1.12), to = way([x, z]);
      if (to.far < 52 * w + 8 || to.far > 125 || !free(x, z, 53 * w)) continue;
      const turn = Math.atan2(-(to.at[0] - x), to.at[1] - z), at = b.from(x, 0, z, turn);
      house(at, { wide: w, high: b.between(0.9, 1.1), windows: b.pick([[-2.5, -1.4, -0.62, 0.62, 1.5], [-1.5, -0.62, 0.62, 1.4, 2.5], [-2.2, -0.62, 0.62, 2.3], [-1.3, 0.62, 1.3]]), chimneys: b.pick([[[-0.24, -0.3]], [[0.3, -0.2]], [[-0.3, 0], [0.28, -0.35]]]) });
      if (to.far > 60 * w + 8) path(at, [[0, 46 * w], [0, to.far]], 7);
      if (b.rng() < 0.6) at.put('bench-sung', SUNG, b.pick([-1, 1]) * 20 * w, 0, 48 * w, { shade: 1.2, turn: b.between(-0.3, 0.3) });
      if (b.rng() < 0.35) { at.put('bucket', SUNG, 15 * w, 0, 50 * w); at.from(13 * w, 0, 45.5 * w, 0.2).put('tools', SUNG, 0, 0, 0, { shade: 1.1 }); }
      taken.push([x, z, 50 * w]); many++;
    }
    // The wood between them, thinner where people live.
    for (let i = 0, n = 0; i < 9000 && n < 600; i++) {
      const x = b.between(-HALF + 4, HALF - 4), z = b.between(-HALF + 4, HALF - 4), high = b.between(58, 102);
      if (taken.some(([u, v, s]) => (u - x) ** 2 + (v - z) ** 2 < (s < 10 ? 31 : s + 9) ** 2) || way([x, z]).far < 13) continue;
      tree(b, x, z, high); taken.push([x, z, 6]); n++;
      if (n % 3 === 0) ferns(b, x, z, 2);
    }
  },
};
