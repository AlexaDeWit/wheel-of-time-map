// The banners of Bandar Eban: one on a mast over the roof, and a matching one down the front, with letters and a picture.
// The books give the custom and never a picture, so those are ours.
import type { Form, Forms } from '../format';
import type { Model, V } from '../model';

type P = [number, number];
type Piece = [tone: number, points: P[]];
const disc = (x: number, y: number, r: number, n = 10, squash = 1): P[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 6.28319), y + r * squash * Math.sin((i / n) * 6.28319)]);
const bar = ([ax, ay]: P, [bx, by]: P, w: number, e = w): P[] => { const n = Math.hypot(bx - ax, by - ay), u = -(by - ay) / n / 2, v = (bx - ax) / n / 2; return [[ax - u * w, ay - v * w], [bx - u * e, by - v * e], [bx + u * e, by + v * e], [ax + u * w, ay + v * w]]; };
/** A picture sewn on, 4 feet by 4, y = 0 at its foot. Cloth: it has no thickness. */
const sewn = (...pieces: Piece[]): Form => {
  const draw = (M: Model) => pieces.forEach(([tone, points], k) => M.at(tone).lined((m) => { for (let i = 1; i < points.length - 1; i++) m.tri([...points[0], 0.02 + k * 0.012], [...points[i], 0.02 + k * 0.012], [...points[i + 1], 0.02 + k * 0.012]); }));
  return { size: [4, 4, 0.3], stretch: 2.4, keep: 0.5, fine: draw, plain: pieces.length < 12 ? draw : (m) => pieces.slice(0, 6).forEach(([t, q]) => m.at(t).plate(q, 0.02, 0.02)) };
};
/** A cloth in folds, seen from both sides: y down from `top`. */
function cloth(m: Model, cols: number, rows: number, at: (u: number, v: number) => V, tone: (u: number, v: number) => number, back = true) {
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = at(i / cols, j / rows), b = at((i + 1) / cols, j / rows), c = at((i + 1) / cols, (j + 1) / rows), d = at(i / cols, (j + 1) / rows); m.at(tone((i + 0.5) / cols, (j + 0.5) / rows)).quad(a, b, c, d); if (back) m.quad(b, a, d, c); }
}
const fold = (u: number, v: number) => 0.3 + 0.13 * Math.sin(u * 9 + v * 2) * (1 - v * 0.6);
/** A flag in the wind, split at its end. */
export const streams = (u: number, v: number): V => { const notch = 2.4 * Math.max(0, u - 0.7) / 0.3 * (1 - Math.abs(v - 0.5) * 2); return [-7 + 14 * u - notch, 0.6 + 6 * v - 1.3 * u * u + 0.25 * Math.sin(u * 8), 0.75 * Math.sin(u * 8.5) * u]; };
/** Strokes of no alphabet in particular, one letter under the other. */
const letters = (n: number, from: number, step: number, w: number): Piece[] => Array.from({ length: n }, (_, i) => {
  const y = from - i * step, h = step * 0.72, k = (i * 7 + 2) % 5, t = w * 0.26, l = -w / 2, r = w / 2, up: Piece = [1, bar([l, y], [l, y + h], t)];
  const more: Piece[][] = [[[1, bar([l, y + h], [r, y + h * 0.5], t)], [1, bar([r, y + h * 0.5], [l, y], t)]], [[1, bar([r, y], [r, y + h], t)], [1, bar([l, y + h], [r, y], t)]], [[1, bar([l, y + h * 0.9], [r, y + h * 0.9], t)], [1, bar([l, y + h * 0.45], [r * 0.6, y + h * 0.45], t)]], [[1, bar([l, y + t / 2], [r, y + t / 2], t)], [1, bar([r, y], [r, y + h * 0.5], t)]], [[1, bar([l, y + h * 0.5], [r, y + h], t)], [1, bar([l, y + h * 0.5], [r, y], t)]]];
  return [up, ...more[k]];
}).flat();

const flag: Form = {
  size: [14, 7, 1.6], stretch: 1.9,
  fine: (m) => { cloth(m, 14, 6, streams, (u, v) => (v < 0.17 || v > 0.83 ? 1.28 : 0.94) + 0.08 * Math.cos(u * 8.5)); },
  plain: (m) => { const q: V[] = [[-7, 0.6, 0], [0, 0.4, -0.5], [7, -0.3, 0.4], [7, 5.2, 0.4], [0, 6.2, -0.5], [-7, 6.6, 0]]; m.at(1.04).quad(q[0], q[1], q[4], q[5]).quad(q[1], q[0], q[5], q[4]).tri(q[1], [4.6, 2.6, 0.3], q[4]).tri([4.6, 2.6, 0.3], q[1], q[4]).tri(q[1], q[2], [4.6, 2.6, 0.3]).tri(q[2], q[1], [4.6, 2.6, 0.3]).tri(q[3], q[4], [4.6, 2.6, 0.3]).tri(q[4], q[3], [4.6, 2.6, 0.3]); },
};

export const banners: Forms = {
  /** Hung down a wall from a pole on two hooks: 5 feet by 15, the lower end cut to two points. */
  hanging: {
    size: [6, 16, 0.9], stretch: [1.8, 2.5, 1.4], keep: 0.5,
    fine: (m) => { cloth(m, 8, 12, (u, v) => [-2.5 + 5 * u, 1.6 - 1.5 * Math.abs(u - 0.5) * 2 * (1 - v) + 13.7 * v, fold(u, v)], (u, v) => (u < 0.13 || u > 0.87 || v > 0.92 ? 1.28 : 0.96 + 0.06 * Math.cos(u * 9 + v * 2))); m.at(0.5).beam([-3, 15.4, 0.35], [3, 15.4, 0.35], 0.26); for (const x of [-2.6, 2.6]) m.beam([x, 15.4, -2.3], [x, 15.4, 0.35], 0.16); for (const x of [-3, 3]) m.at(1.3).lathe([[0, 15.1], [0.3, 15.4], [0, 15.7]], 6, undefined, x, 0.35); },
    plain: (m) => { m.at(1.1).quad([2.5, 0.1, 0.3], [0, 1.6, 0.3], [0, 15.3, 0.3], [2.5, 15.3, 0.3]).quad([0, 1.6, 0.3], [-2.5, 0.1, 0.3], [-2.5, 15.3, 0.3], [0, 15.3, 0.3]).at(1.24); m.quad([-2.5, 0.1, 0.3], [-1.9, 0.5, 0.3], [-1.9, 15.3, 0.3], [-2.5, 15.3, 0.3]).quad([1.9, 0.5, 0.3], [2.5, 0.1, 0.3], [2.5, 15.3, 0.3], [1.9, 15.3, 0.3]).at(0.97).quad([-1.9, 0.5, 0.3], [0, 1.6, 0.3], [0, 15.3, 0.3], [-1.9, 15.3, 0.3]).quad([0, 1.6, 0.3], [1.9, 0.5, 0.3], [1.9, 15.3, 0.3], [0, 15.3, 0.3]).at(0.5).beam([-3, 15.4, 0.35], [3, 15.4, 0.35], 0.26).beam([0, 15.4, -2.3], [0, 15.4, 0.35], 0.16, 5, false); },
  },
  /** The name on it, in the same place. */
  lettering: { size: [6, 16, 0.9], stretch: [1.8, 2.5, 1.4], plain: 'bare', keep: 1, fine: (m) => { for (const [tone, q] of letters(5, 8.3, 1.5, 1.7)) { m.at(tone); for (let i = 1; i < q.length - 1; i++) m.tri([...q[0], 0.44], [...q[i], 0.44], [...q[i + 1], 0.44]); } } },
  /** A long flag in the wind, on a mast at its left. */
  flag,
  /** The same under bars. A ruin drops loose flags by name, and would leave the bars to fly alone. */
  'flag-field': flag,
  /** Dark bars along both edges of such a flag, in another cloth. */
  'flag-bars': {
    size: [14, 7, 1.6], stretch: 1.9, keep: 1.6, plain: 'bare',
    fine: (m) => { for (const [v0, v1] of [[0, 0.24], [0.76, 1]]) for (const o of [0.07, -0.07]) cloth(m, 14, 1, (u, t) => { const [x, y, z] = streams(u, v0 + (v1 - v0) * t); return [x, y, z + o]; }, (u) => 1 + 0.1 * Math.cos(u * 8.5)); },
  },
  mast: { size: [0.8, 24, 0.8], stretch: [2, 1.9, 2], fine: (m) => m.lathe([[0.3, -1], [0.17, 23], [0.36, 23.3], [0.36, 23.6], [0, 24]], 7, [0.95, 1.3, 1.4, 1.4]), plain: (m) => m.at(0.98).lathe([[0.3, -1], [0.17, 23.3], [0, 24]], 4) },

  'mark-ship': sewn([0.9, [[-1.6, 1], [1.7, 1], [1.2, 0.2], [-1.1, 0.2]]], [0.9, bar([0, 1], [0, 3.9], 0.14)], [1.1, [[0.1, 1.3], [1.5, 1.35], [0.9, 2.4], [0.1, 3.6]]], [1.1, [[-0.1, 1.3], [-0.1, 3.3], [-1.3, 1.4]]], [0.9, [[0, 3.55], [0, 3.95], [-0.8, 3.75]]]),
  'mark-candles': sewn(...[-1.15, 0, 1.15].flatMap((x, i): Piece[] => { const h = [2.1, 2.7, 1.8][i]; return [[1, [[x - 0.3, 0.5], [x + 0.3, 0.5], [x + 0.3, h], [x - 0.3, h]]], [1.3, [[x, h + 0.1], [x + 0.26, h + 0.5], [x, h + 1.15], [x - 0.26, h + 0.5]]]]; }), [0.85, [[-1.8, 0.15], [1.8, 0.15], [1.6, 0.5], [-1.6, 0.5]]]),
  'mark-fish': sewn([1, [[-1.1, 2], [-0.3, 1.25], [0.9, 1.25], [1.8, 2], [0.9, 2.75], [-0.3, 2.75]]], [1, [[-0.95, 2], [-1.9, 2.9], [-1.6, 2], [-1.9, 1.1]]], [0.6, disc(1.2, 2.15, 0.14, 6)], [0.75, bar([0.65, 1.4], [0.65, 2.6], 0.1)]),
  'mark-carpet': sewn([1, [[-1.5, 0.4], [1.5, 0.4], [1.5, 3.6], [-1.5, 3.6]]], [0.55, [[-1.2, 0.7], [1.2, 0.7], [1.2, 3.3], [-1.2, 3.3]]], [1.1, [[0, 0.8], [1.05, 2], [0, 3.2], [-1.05, 2]]], [0.55, [[0, 1.4], [0.55, 2], [0, 2.6], [-0.55, 2]]]),
  'mark-goblet': sewn([1, [[-0.95, 3.5], [-0.75, 2.2], [-0.25, 1.7], [0.25, 1.7], [0.75, 2.2], [0.95, 3.5]]], [1, [[-0.14, 0.7], [0.14, 0.7], [0.14, 1.8], [-0.14, 1.8]]], [1, [[-0.85, 0.4], [0.85, 0.4], [0.2, 0.8], [-0.2, 0.8]]], [0.7, bar([0.5, 2.5], [0.62, 3.3], 0.13)]),
  'mark-gull': sewn([1, [[-0.1, 1.7], [0.35, 1.9], [-0.9, 3.1], [-1.9, 3.3], [-1, 2.5]]], [1, [[-0.1, 1.7], [0.3, 1.5], [1.9, 2.7], [1.1, 2.75], [0.2, 2.2]]], [1.1, [[-0.9, 0.9], [0.1, 1.3], [0.9, 2], [0.3, 2.2], [-0.4, 1.8]]], [1.1, disc(0.95, 2, 0.24, 7)]),
  'mark-star': sewn(...Array.from({ length: 7 }, (_, i): Piece => { const a = (i / 7) * 6.28319 + 1.5708, q = (t: number, r: number): P => [r * Math.cos(t), 2 + r * Math.sin(t)]; return [i % 2 ? 1 : 0.9, [q(a, 0.1), q(a - 0.25, 0.95), q(a, 1.8), q(a + 0.25, 0.95)]]; })),
  /** Three stripes over a flag-field, so that it has seven: the field's four and these. */
  'flag-stripes': {
    size: [14, 7, 1.6], stretch: 1.9, keep: 2,
    fine: (m) => { for (const k of [1, 3, 5]) for (const s of [0.07, -0.07]) for (let i = 0; i < 12; i++) { const p = (u: number, v: number): V => { const [x, y, z] = streams(u * 0.93, v); return [x, y, z + s]; }, a = p(i / 12, k / 7), c = p((i + 1) / 12, k / 7), d = p((i + 1) / 12, (k + 1) / 7), e = p(i / 12, (k + 1) / 7); m.at(1); if (s > 0) m.quad(a, c, d, e); else m.quad(c, a, e, d); } },
    plain: (m) => { for (const k of [1, 3, 5]) for (const s of [0.1, -0.1]) for (let i = 0; i < 2; i++) { const p = (u: number, v: number): V => { const [x, y, z] = streams(u * 0.93, v); return [x, y, z + s]; }, a = p(i / 2, k / 7), c = p((i + 1) / 2, k / 7), d = p((i + 1) / 2, (k + 1) / 7), e = p(i / 2, (k + 1) / 7); m.at(1); if (s > 0) m.quad(a, c, d, e); else m.quad(c, a, e, d); } },
  },
  /** A hand that holds a sword by its blade, the point down. */
  'mark-sword': sewn([1, bar([0, 0.1], [0, 3], 0.12, 0.42)], [0.8, bar([-0.75, 3.05], [0.75, 3.05], 0.24)], [0.85, bar([0, 3.1], [0, 3.75], 0.2)], [1, disc(0, 3.85, 0.2, 7)], [0.92, bar([1.95, 1.05], [0.5, 1.55], 0.95, 0.8)], ...[0, 1, 2, 3].map((i): Piece => [i % 2 ? 1.12 : 1.02, bar([0.62, 1.95 - i * 0.27], [-0.52 + i * 0.05, 1.93 - i * 0.27], 0.25)]), [1.18, bar([0.75, 1.75], [0.15, 2.3], 0.3, 0.2)]),
  /** An open book. */
  'mark-book': sewn([1, [[0, 0.9], [1.9, 1.3], [1.9, 3.2], [0, 2.8]]], [1.08, [[0, 0.9], [0, 2.8], [-1.9, 3.2], [-1.9, 1.3]]], [0.6, bar([0, 0.85], [0, 2.85], 0.12)], ...[0, 1, 2, 3].flatMap((i): Piece[] => [[0.55, bar([0.35, 1.45 + i * 0.36], [1.6, 1.7 + i * 0.36], 0.1)], [0.55, bar([-1.6, 1.7 + i * 0.36], [-0.35, 1.45 + i * 0.36], 0.1)]])),
  /** A narrow cloth that ends in a point, hung from a short rod. */
  pennant: { size: [3, 7, 0.5], stretch: 1.9, keep: 0.5, fine: (m) => { for (const s of [1, -1]) for (let j = 0; j < 7; j++) { const p = (v: number, e: number): V => [e * 1.4 * (1 - v), 6.8 - 6.7 * v, 0.25 + 0.14 * Math.sin(v * 7) + s * 0.01], a = p(j / 7, -1), b = p(j / 7, 1), c = p((j + 1) / 7, 1), d = p((j + 1) / 7, -1); m.at(j === 1 ? 1.25 : 0.98); if (s > 0) m.quad(c, b, a, d); else m.quad(b, c, d, a); } m.at(0.5).beam([-1.5, 6.85, 0.2], [1.5, 6.85, 0.2], 0.12); }, plain: (m) => m.at(1.02).tri([0, 0.1, 0.25], [1.4, 6.8, 0.25], [-1.4, 6.8, 0.25]).tri([0, 0.1, 0.25], [-1.4, 6.8, 0.25], [1.4, 6.8, 0.25]) },
};
