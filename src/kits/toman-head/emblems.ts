// What the signs of Toman Head and the plain show, and the cloth over the High Lord's house. The drawings are ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

type P = [number, number];
type Piece = [tone: number, points: P[], out?: number];
const TAU = Math.PI * 2;
const disc = (x: number, y: number, r: number, n = 8, squash = 1): P[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU), y + r * squash * Math.sin((i / n) * TAU)]);
/** A stroke from a to b, `w` wide at first and `e` at its end. */
const bar = ([ax, ay]: P, [bx, by]: P, w: number, e = w): P[] => { const n = Math.hypot(bx - ax, by - ay), u = -(by - ay) / n / 2, v = (bx - ax) / n / 2; return [[ax - u * w, ay - v * w], [bx - u * e, by - v * e], [bx + u * e, by + v * e], [ax + u * w, ay + v * w]]; };
/** Cut from thin board, for a sign: up to 2.6 wide and 2.2 high. */
const cut = (...pieces: Piece[]): Form => ({
  size: [2.6, 2.2, 0.2], stretch: 1.2,
  fine: (m) => { for (const [tone, points, out = 0.1] of pieces) m.at(tone).plate(points, 0, out); },
  plain: (m) => { for (const [tone, points, out = 0.1] of pieces) { m.at(tone); for (let i = 1; i < points.length - 1; i++) m.tri([...points[0], out], [...points[i], out], [...points[i + 1], out]); } },
});
const star = (x: number, y: number, r: number): Piece[] => Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + TAU / 4, p = (t: number, q: number): P => [x + q * Math.cos(t), y + q * Math.sin(t)]; return [1 + 0.1 * (i % 2), [[x, y], p(a - TAU / 10, r * 0.42), p(a, r), p(a + TAU / 10, r * 0.42)]] as Piece; });
/** Five petals, each with a fold of shade at its root. */
const blossom = (x: number, y: number, r: number, turn: number): Piece[] => Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU + turn; return [0.95 + 0.14 * chance(i, x + 9), disc(x + r * 0.56 * Math.cos(a), y + r * 0.56 * Math.sin(a), r * 0.43, 6), 0.14] as Piece; });
/** An upright letter of no alphabet: posts and a slanting stroke. */
const letter = (x: number, k: number): Piece[] => [[0.9 + 0.2 * chance(k, 5), bar([x, 0.1], [x, 0.62], 0.08), 0.06], [1, k % 3 ? bar([x, 0.6], [x + 0.24, 0.12], 0.08) : bar([x, 0.36], [x + 0.24, 0.6], 0.08), 0.06], ...(k % 2 ? [[0.85, bar([x + 0.24, 0.1], [x + 0.24, 0.6], 0.07), 0.06] as Piece] : [])];

/** How far a flag has blown to either side, so far from its pole. */
const blow = (x: number) => 0.3 * Math.sin(x * 0.6);
const LONG = 11, HIGH = 7.6, EDGE = 0.7;
/** The same picture on both faces of the flag. */
function sewn(m: Model, pieces: readonly Piece[], lift: number) {
  for (const [tone, pts] of pieces) for (const s of [1, -1]) {
    const at = (p: P): V => [p[0], p[1], blow(p[0]) + s * lift];
    m.at(tone); for (let i = 1; i < pts.length - 1; i++) if (s > 0) m.tri(at(pts[0]), at(pts[i]), at(pts[i + 1])); else m.tri(at(pts[0]), at(pts[i + 1]), at(pts[i]));
  }
}
const strips = (n: number, y0: number, y1: number, x0 = 0, x1 = LONG): Piece[] => Array.from({ length: n }, (_, i) => { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; return [1 + 0.1 * Math.cos(a * 0.6), [[a, y0], [b, y0], [b, y1], [a, y1]]]; });
const hem = (n: number): Piece[] => [...strips(n, 0, EDGE), ...strips(n, HIGH - EDGE, HIGH), ...strips(1, EDGE, HIGH - EDGE, 0, EDGE), ...strips(1, EDGE, HIGH - EDGE, LONG - EDGE, LONG)];
/** A hawk with its wings up, and lightning in its claws. */
function hawk(rich: boolean): Piece[] {
  const X = LONG / 2, out: Piece[] = [[1, [[X - 0.45, 2.9], [X, 2.3], [X + 0.45, 2.9], [X + 0.4, 4.4], [X - 0.4, 4.4]]], [1.08, disc(X, 4.75, 0.42, 7)], [0.9, [[X + 0.3, 4.95], [X + 0.3, 4.55], [X + 0.85, 4.6]]], [0.9, [[X - 0.7, 1.35], [X + 0.7, 1.35], [X + 0.2, 2.6], [X - 0.2, 2.6]]]];
  const n = rich ? 6 : 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) { const t = i / (n - 1), tip: P = [X + s * (4.3 - 1.9 * t), 6.3 - 3.1 * t], root: P = [X + s * 0.3, 4.3 - 1.1 * t]; out.push([0.92 + 0.14 * (i % 2), s > 0 ? bar(root, tip, rich ? 0.5 : 1.2, rich ? 0.42 : 0.8) : bar(tip, root, rich ? 0.42 : 0.8, rich ? 0.5 : 1.2)]); }
  }
  for (const k of rich ? [-1, 0, 1] : [0]) { // bolts, held crosswise
    const y = 1.75 + k * 0.28, q: P[] = [[X - 2.6, y - 0.5 + k * 0.3], [X - 1.1, y + 0.2], [X - 0.8, y - 0.25], [X + 0.9, y + 0.25], [X + 1.1, y - 0.2], [X + 2.6, y + 0.5 - k * 0.3]];
    for (let i = 1; i < q.length; i++) out.push([1.15, bar(q[i - 1], q[i], 0.17)]);
  }
  return out;
}

export const emblems: Forms = {
  // The Three Plum Blossoms, over what the board said before.
  'paint-patch': cut([0.94, [[-1.25, 0.55], [0.2, 0.42], [1.22, 0.6], [1.25, 2.15], [-1.25, 2.18]], 0.03], [1.08, [[-1.1, 1.5], [0.3, 1.35], [1.1, 1.62], [0.2, 1.9]], 0.05]),
  'old-letters': cut(...[0, 1, 2, 3, 4, 5].flatMap((k) => letter(-1.12 + k * 0.38, k))),
  'plum-twig': cut([1, bar([-1.15, 0.72], [-0.35, 1.15], 0.13, 0.1), 0.08], [1, bar([-0.35, 1.15], [0.55, 1.2], 0.1, 0.07), 0.08], [1, bar([0.55, 1.2], [1.1, 1.75], 0.07, 0.04), 0.08], [1, bar([-0.35, 1.15], [0, 1.9], 0.08, 0.04), 0.08], [0.8, bar([0.15, 1.18], [0.45, 0.75], 0.06, 0.03), 0.08]),
  blossoms: cut(...blossom(-0.62, 1.55, 0.44, 0.3), ...blossom(0.3, 1.72, 0.4, 0.9), ...blossom(0.72, 0.98, 0.42, 0.1)),
  // The empty village: a woman juggling stars.
  'juggler-gown': cut([1, [[-0.62, 0.05], [0.62, 0.05], [0.26, 0.8], [0.27, 1.12], [-0.27, 1.12], [-0.26, 0.8]]], [0.8, [[-0.15, 0.05], [0.12, 0.05], [0.05, 0.78]], 0.13], [1.1, bar([-0.24, 1.05], [-0.72, 0.9], 0.17, 0.14), 0.13], [1.1, bar([0.24, 1.05], [0.72, 0.9], 0.17, 0.14), 0.13]),
  'juggler-hands': cut([1, bar([-0.7, 0.9], [-0.92, 1.28], 0.11), 0.13], [1, bar([0.7, 0.9], [0.92, 1.28], 0.11), 0.13], [1.05, disc(0, 1.32, 0.17, 8, 1.15), 0.13]),
  'juggler-hair': cut([1, [[-0.2, 1.1], [-0.12, 1.32], [0, 1.46], [0.12, 1.32], [0.2, 1.1], [0.27, 1.4], [0, 1.62], [-0.27, 1.4]], 0.1]),
  'juggler-stars': cut(...star(-1, 1.56, 0.25), ...star(-0.56, 1.92, 0.25), ...star(0, 1.96, 0.22), ...star(0.56, 1.92, 0.25), ...star(1, 1.56, 0.25)),
  // Almoth Plain: one tree on open ground.
  'tree-crown': cut([0.9, disc(0, 1.4, 0.72, 9, 0.85)], [1.1, disc(-0.25, 1.58, 0.42, 7), 0.13], [1, disc(0.38, 1.42, 0.36, 7), 0.14]),
  'tree-trunk': cut([1, [[-0.16, 0.3], [0.16, 0.3], [0.09, 1], [-0.09, 1]]]),
  'tree-grass': cut([0.95, [[-1.25, 0.08], [1.25, 0.08], [1.25, 0.34], [-1.25, 0.34]], 0.12], ...Array.from({ length: 9 }, (_, i): Piece => [1.1, [[-1.15 + i * 0.27, 0.32], [-0.98 + i * 0.27, 0.32], [-1.02 + i * 0.27, 0.52]], 0.12])),

  /** A flag from a pole at x = 0, blown out along +x: the cloth, its hem, and the hawk of the Seanchan. Put all three in one place. */
  'flag-cloth': { size: [LONG, HIGH, 0.7], stretch: 1.4, keep: 2, fine: (m) => sewn(m, strips(12, 0.1, HIGH - 0.1), 0), plain: (m) => sewn(m, strips(4, 0.1, HIGH - 0.1), 0) },
  'flag-hem': { size: [LONG, HIGH, 0.7], stretch: 1.4, keep: 2, fine: (m) => sewn(m, hem(12), 0.08), plain: (m) => sewn(m, hem(4), 0.08) },
  'flag-hawk': { size: [LONG, HIGH, 0.7], stretch: 1.4, keep: 2, fine: (m) => sewn(m, hawk(true), 0.14), plain: (m) => sewn(m, hawk(false), 0.14) },
};
