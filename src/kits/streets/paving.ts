// Paving as real stones, each standing in the ground by itself. There is no slab under them: the land's own road shows in
// the joints, and where a stone is missing. So nothing lies in the plane of the ground, and nothing can flicker against it.
//
// A bed is a piece of paving, `w` across the street and `d` along it. The stones at its sides stick out in one course and
// draw back in the next, by the same amount in every piece of its kind. So neighbours lock together like the teeth of a
// zip, any piece fits beside any other, and it still fits after half a turn. lay.ts puts them down along a street.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

/** `whole`; `worn` by feet and wheels, a stone sunk here and there; `broken`, with holes and stones knocked out of place. */
export type State = 'whole' | 'worn' | 'broken';
interface Kind {
  /** What it is, for people who read the code. */
  about: string;
  w: number; d: number;
  /** Courses along the street, an even number, and about how many stones in each. */
  rows: number; per: number;
  /** How high the stones stand above the earth between them, and how wide that gap is. */
  rise: number; joint: number;
  /** Rounded by a river, or cut. */
  round?: true;
  /** How unlike each other they are, 0 to 1: in width, height and edges. */
  rough: number;
  /** Each course swings back and forth by so many feet. Such a bed can't be turned round. */
  swing?: number;
  /** How far the end of a course stands out from the side of the bed, as a share of one stone: TOOTH if not given. */
  teeth?: number;
}
export const KINDS = {
  cobble: { about: 'River stones as big as a fist or two, set close in rough rows', w: 8, d: 6, rows: 10, per: 12, rise: 0.24, joint: 0.02, round: true, rough: 0.8 },
  pebble: { about: 'Small rounded stones, for paths on foot', w: 6, d: 4, rows: 10, per: 13, rise: 0.16, joint: 0.02, round: true, rough: 0.7 },
  fist: { about: 'Roughly squared blocks the size of two fists', w: 8, d: 6, rows: 10, per: 11, rise: 0.24, joint: 0.09, rough: 0.75 },
  sett: { about: 'Granite cut to one size and laid in straight courses', w: 8, d: 6, rows: 12, per: 10, rise: 0.17, joint: 0.06, rough: 0.2 },
  fan: { about: 'Small cut stones whose courses run in waves', w: 8, d: 6, rows: 12, per: 11, rise: 0.17, joint: 0.06, rough: 0.2, swing: 0.9 },
  brick: { about: 'Hard bricks on edge', w: 8, d: 5, rows: 14, per: 10, rise: 0.14, joint: 0.045, rough: 0.12 },
  flag: { about: 'Flagstones a stride long, no two alike', w: 10, d: 8, rows: 4, per: 4, rise: 0.16, joint: 0.11, rough: 0.55 },
  block: { about: 'Great blocks that hardly leave a joint', w: 12, d: 12, rows: 4, per: 3, rise: 0.2, joint: 0.09, rough: 0.12 },
  broad: { about: 'The broad slabs of the great roads of the past', w: 15, d: 12, rows: 2, per: 3, rise: 0.3, joint: 0.16, rough: 0.3 },
} satisfies Record<string, Kind>;
export type Paving = keyof typeof KINDS;

/** How deep stones go into the earth, so that their feet are hidden on a slope. */
const DEEP = 0.5;
/** What makes beds lock together. */
const TOOTH = 0.22;

interface Stone { /** Seen from above, anticlockwise from the near left. */ at: [number, number][]; high: number[]; tone: number }
/** The stones of a bed. `salt` makes each bed its own. */
export function stones({ w, d, rows, per, rise, joint, rough, swing = 0, teeth = TOOTH }: Kind, salt: number, state: State): Stone[] {
  const out: Stone[] = [], deep = d / rows, size = w / per, wear = state === 'whole' ? 0.35 : state === 'worn' ? 1 : 1.7;
  const few = rows * per < 24, holes = state === 'broken' ? (few ? 1 : 2) : 0, hole = Array.from({ length: holes }, (_, k) => ({ x: (chance(salt + k, 201) - 0.5) * w * 0.7, z: (chance(salt + k, 202) - 0.5) * d * 0.7, r: (0.17 + 0.13 * chance(salt + k, 203)) * Math.min(w, d) }));
  // Where courses meet. They waver together, and are straight at the sides of the bed, where the next one goes on.
  const line = (j: number, x: number) => -d / 2 + j * deep + (swing ? swing * Math.cos((x / w) * 2 * Math.PI) : 0) + (j > 0 && j < rows && !swing ? rough * 0.13 * deep * Math.sin((x / w) * 2 * Math.PI * (1 + (j % 3))) : 0);
  for (let j = 0; j < rows; j++) {
    const from = -w / 2 + (j % 2 ? 1 : -1) * teeth * size, n = Math.max(1, per + (rough > 0.4 && j % 3 === 1 ? 1 : 0) - (rough > 0.4 && j % 4 === 2 ? 1 : 0));
    const wide = Array.from({ length: n }, (_, i) => 1 + rough * 0.75 * (chance(i + salt * 17, j + 60) - 0.5)), all = wide.reduce((a, b) => a + b, 0);
    for (let i = 0, x = from; i < n; i++) {
      const x0 = x, x1 = (x += (wide[i] / all) * w), cx = (x0 + x1) / 2, cz = (line(j, cx) + line(j + 1, cx)) / 2, c = (k: number) => chance(i * 7 + k + salt * 31, j * 3 + 100);
      const gone = hole.some((h) => Math.hypot(cx - h.x, cz - h.z) < h.r * (0.8 + 0.4 * c(0))) || (state === 'broken' && c(1) < 0.07) || (state === 'worn' && !few && c(1) < 0.012);
      if (gone) continue;
      const near = hole.some((h) => Math.hypot(cx - h.x, cz - h.z) < h.r * 1.7), loose = near ? 1 : 0, half = joint / 2, skew = (k: number) => (c(k) - 0.5) * rough * 0.06 * Math.min(size, deep);
      const lie = rise * (1 - (state === 'whole' ? 0 : 0.18) - rough * 0.3 * c(2) - (c(3) < 0.1 * wear ? 0.35 : 0)), tip = (k: number) => lie * (1 + (few ? 0.5 : 0.25) * wear * (c(k) - 0.5) * (near ? 1.6 : 1));
      const turn = loose * 0.3 * (c(8) - 0.5), pts = [[x0 + half, line(j + 1, x0) - half], [x1 - half, line(j + 1, x1) - half], [x1 - half, line(j, x1) + half], [x0 + half, line(j, x0) + half]].map(([px, pz], k): [number, number] => {
        const e = 1 - loose * 0.12, dx = (px - cx) * e, dz = (pz - cz) * e;
        return [cx + dx * Math.cos(turn) - dz * Math.sin(turn) + skew(10 + k) * (k === 0 || k === 3 ? 1 : -1) * Math.sign(skew(10 + k) || 1), cz + dx * Math.sin(turn) + dz * Math.cos(turn)];
      });
      out.push({ at: pts, high: [4, 5, 6, 7].map(tip).map((h) => Math.max(0.06, h)), tone: 1 + (0.09 + 0.16 * rough) * (c(9) - 0.5) * 2 });
    }
  }
  return out;
}
/** A cut stone: sides, an edge that feet have rounded, and a top, which great ones have hollowed by use. */
function cut(m: Model, { at, high, tone }: Stone, edge: number, hollow: number) {
  const cx = at.reduce((s, p) => s + p[0], 0) / 4, cz = at.reduce((s, p) => s + p[1], 0) / 4, drop = edge * 0.6;
  const inset = ([x, z]: [number, number]): [number, number] => [x - Math.sign(x - cx) * Math.min(edge, Math.abs(x - cx) * 0.5), z - Math.sign(z - cz) * Math.min(edge, Math.abs(z - cz) * 0.5)];
  const foot = at.map(([x, z]): V => [x, -DEEP, z]), lip = at.map(([x, z], k): V => [x, high[k] - drop, z]), top = at.map((p, k): V => { const [x, z] = inset(p); return [x, high[k], z]; });
  for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; m.at(tone * 0.7).quad(foot[k], foot[l], lip[l], lip[k]).at(tone * 0.9).quad(lip[k], lip[l], top[l], top[k]); }
  m.at(tone * 1.05);
  if (!hollow) { m.quad(top[0], top[1], top[2], top[3]); return; }
  const mid: V = [cx, high.reduce((a, b) => a + b, 0) / 4 - hollow, cz];
  for (let k = 0; k < 4; k++) m.at(tone * (1.02 + 0.03 * (k % 2))).tri(mid, top[k], top[(k + 1) % 4]);
}
/** A river stone: what shows of it is a low dome. */
function dome(m: Model, { at, high, tone }: Stone, salt: number) {
  const cx = at.reduce((s, p) => s + p[0], 0) / 4, cz = at.reduce((s, p) => s + p[1], 0) / 4, rx = (Math.abs(at[1][0] - at[0][0]) + Math.abs(at[2][0] - at[3][0])) / 4, rz = (Math.abs(at[0][1] - at[3][1]) + Math.abs(at[1][1] - at[2][1])) / 4, h = high.reduce((a, b) => a + b, 0) / 4, lean = salt * 1.05;
  const ring = (r: number, y: number) => Array.from({ length: 6 }, (_, i): V => { const a = lean + (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), full = r * Math.min(1.18, 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.8); return [cx + Math.max(-1.1, Math.min(1.1, c * full)) * rx, y, cz - Math.max(-1.1, Math.min(1.1, s * full)) * rz]; });
  const low = ring(1.16, -0.1), high2 = ring(0.8, h * 0.78), mid: V = [cx, h, cz];
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; m.at(tone * 0.84).quad(low[i], low[j], high2[j], high2[i]).at(tone * 1.08).tri(mid, high2[i], high2[j]); }
}
function fine(m: Model, kind: Kind, salt: number, state: State) {
  const edge = Math.min(0.09, (0.11 * kind.d) / kind.rows) * (kind.rough > 0.4 ? 1.3 : 1) * (state === 'whole' ? 1 : 1.3);
  stones(kind, salt, state).forEach((s, i) => (kind.round ? dome(m, s, chance(i, salt)) : cut(m, s, edge, kind.rows * kind.per < 24 && state !== 'whole' ? 0.035 : 0)));
}
/** The same bed with each run of stones as one bar. */
function plain(m: Model, kind: Kind, salt: number, state: State) {
  const all = stones(kind, salt, state), deep = kind.d / kind.rows, waves = kind.swing ? 3 : 1;
  const runs = new Map<number, Stone[]>();
  let row = 0, last = -Infinity;
  for (const s of all) { if (s.at[0][0] < last) row++; last = s.at[0][0]; (runs.get(row) ?? runs.set(row, []).get(row)!).push(s); }
  for (const list of runs.values()) {
    const bars: Stone[][] = [[list[0]]];
    for (const s of list.slice(1)) { const b = bars[bars.length - 1], gap = s.at[0][0] - b[b.length - 1].at[1][0]; if (gap > (kind.w / kind.per) * 0.9 && bars.length < 2) bars.push([s]); else b.push(s); }
    const steps = bars.length > 1 ? 1 : waves;
    for (const b of bars) for (let k = 0; k < steps; k++) {
      const part = b.slice(Math.floor((k * b.length) / steps), Math.floor(((k + 1) * b.length) / steps));
      if (!part.length) continue;
      const a = part[0], z = part[part.length - 1], next = b[Math.floor(((k + 1) * b.length) / steps)], [x1, n1, f1] = next ? [next.at[0][0], next.at[0][1], next.at[3][1]] : [z.at[1][0], z.at[1][1], z.at[2][1]];
      const h = part.reduce((s, q) => s + q.high.reduce((u, v) => u + v, 0) / 4, 0) / part.length * (kind.round ? 0.86 : 0.97), t = part.reduce((s, q) => s + q.tone, 0) / part.length, e = deep * 0.06;
      const [x0, n0, f0] = [a.at[0][0], a.at[0][1], a.at[3][1]];
      m.at(t * 0.97).quad([x0, h, n0 - e], [x1, h, n1 - e], [x1, h, f1 + e], [x0, h, f0 + e]).at(t * 0.74).quad([x0, -0.12, n0], [x1, -0.12, n1], [x1, h, n1 - e], [x0, h, n0 - e]).quad([x1, -0.12, f1], [x0, -0.12, f0], [x0, h, f0 + e], [x1, h, f1 + e]);
    }
  }
}
/** What a street stretches them by, to fit its width and its length. */
const STRETCH = [1.35, 1, 1.45] as const;
const bed = (kind: Kind, salt: number, state: State): Form => ({ size: [kind.w, kind.rise, kind.d], stretch: STRETCH, fine: (m) => fine(m, kind, salt, state), plain: (m) => plain(m, kind, salt, state) });
/** One course with straight sides, for bends, where each lane has its own number of them. */
const course = (kind: Kind, salt: number): Form => bed({ ...kind, rows: 1, d: kind.d / kind.rows, swing: undefined, teeth: 0 }, salt, 'whole');

/** Each kind of paving: two whole beds, two worn, one broken, and courses for bends. */
export const paving: Forms = Object.fromEntries((Object.entries(KINDS) as [Paving, Kind][]).flatMap(([name, kind], i) => [
  [`${name}-a`, bed(kind, i * 5 + 1, 'whole')], [`${name}-b`, bed(kind, i * 5 + 2, 'whole')],
  [`${name}-worn`, bed(kind, i * 5 + 3, 'worn')], [`${name}-worn-b`, bed(kind, i * 5 + 4, 'worn')], [`${name}-broken`, bed(kind, i * 5 + 5, 'broken')],
  [`${name}-course`, course(kind, i * 5 + 6)], [`${name}-course-b`, course({ ...kind, per: kind.per + 1 }, i * 5 + 7)],
]));

/** A stone in a kerb or a gutter: length along z. */
const kerbstone = (m: Model, x0: number, x1: number, z0: number, z1: number, h: number, tone: number, edge: number) => cut(m, { at: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], high: [h, h, h, h], tone }, edge, 0);
export const edges: Forms = {
  /** Two kerbstones, end to end along the street. */
  kerb: {
    size: [0.9, 0.55, 6], stretch: [1.4, 1.5, 3.2],
    fine: (m) => { kerbstone(m, -0.45, 0.45, 0.13, 2.98, 0.55, 1.03, 0.12); kerbstone(m, -0.45, 0.45, -2.98, 0.08, 0.52, 0.96, 0.12); },
    plain: (m) => m.at(0.97).box(-0.44, -DEEP, -2.98, 0.44, 0.53, 2.98, 'b'),
  },
  /** A shallow drain of long stones, hollow in the middle, that lies between two beds. */
  drain: {
    size: [1.8, 0.2, 6], stretch: [1.3, 1, 3.2],
    fine: (m) => {
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const z0 = -3 + i * 1.5 + 0.03, z1 = z0 + 1.44, out = 0.86, h = 0.18, lo = 0.09, t = 0.92 + 0.14 * chance(i, s + 5);
        const at: [number, number][] = s > 0 ? [[0.02, z1], [out, z1], [out, z0], [0.02, z0]] : [[-out, z1], [-0.02, z1], [-0.02, z0], [-out, z0]];
        cut(m, { at, high: s > 0 ? [lo, h, h, lo] : [h, lo, lo, h], tone: t }, 0.05, 0);
      }
    },
    plain: (m) => { for (const s of [-1, 1]) { const q: V[] = s > 0 ? [[0, 0.09, 3], [0.86, 0.18, 3], [0.86, 0.18, -3], [0, 0.09, -3]] : [[-0.86, 0.18, 3], [0, 0.09, 3], [0, 0.09, -3], [-0.86, 0.18, -3]]; m.at(0.98).quad(q[0], q[1], q[2], q[3]); } },
  },
  /** A post of stone that keeps wheels off a corner or a walk. */
  bollard: {
    size: [1.5, 3.3, 1.5], stretch: 1.35,
    fine: (m) => m.at(1).lathe([[0.7, -0.6], [0.66, 0.5], [0.52, 0.65], [0.46, 2.4], [0.58, 2.5], [0.55, 2.8], [0.3, 3.2], [0, 3.3]], 12, [0.85, 1.1, 0.95, 1.1, 1, 1.08, 1.12]),
    plain: (m) => m.at(0.98).lathe([[0.7, -0.6], [0.5, 2.5], [0.55, 2.8], [0, 3.3]], 6),
  },
  /** Grass and weeds that have come up in the joints, over one bed. */
  weeds: {
    size: [10, 0.9, 8], stretch: 1.6, plain: 'bare', keep: 0.5,
    fine: (m) => {
      for (let i = 0; i < 46; i++) {
        const x = (chance(i, 301) - 0.5) * 9.6, z = (chance(i, 302) - 0.5) * 7.6, h = 0.35 + 0.5 * chance(i, 303) ** 2;
        for (let k = 0; k < 6; k++) { const a = k * 1.05 + chance(i, k + 310), c = Math.cos(a), s = Math.sin(a), out = h * (0.45 + 0.4 * chance(k, i + 320)), w = 0.055; m.at(0.85 + 0.35 * chance(i, k + 330)).tri([x - s * w, -0.05, z + c * w], [x + s * w, -0.05, z - c * w], [x + c * out, h, z + s * out]).tri([x + s * w, -0.05, z - c * w], [x - s * w, -0.05, z + c * w], [x + c * out, h, z + s * out]); }
      }
    },
  },
  /** All that shows of a road that was paved long ago: edges and corners that still work their way up out of packed earth. */
  relic: {
    size: [16, 0.5, 14], stretch: 1.35, plain: 'bare', keep: 0.9,
    fine: (m) => {
      for (let i = 0; i < 13; i++) {
        const x = (chance(i, 401) - 0.5) * 13.5, z = (chance(i, 402) - 0.5) * 11.5, a = chance(i, 403) * 0.5 - 0.25, w = 0.5 + 0.8 * chance(i, 404), d = 0.5 + 0.9 * chance(i, 405), c = Math.cos(a), s = Math.sin(a), up = 0.12 + 0.34 * chance(i, 406), high = [0, 1, 2, 3].map((k) => (k === i % 4 ? up : k === (i + 1) % 4 ? up * 0.45 : -0.16));
        const at = ([[-w, d], [w, d], [w, -d], [-w, -d]] as const).map(([u, v]): [number, number] => [x + u * c - v * s, z + u * s + v * c]);
        cut(m, { at, high, tone: 0.94 + 0.2 * chance(i, 407) }, 0.07, 0);
      }
    },
  },
};
