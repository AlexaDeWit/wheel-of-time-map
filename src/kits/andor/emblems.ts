// What Andor's signs show, cut from thin board: up to 2.6 wide and 2.2 high, y = 0 at the foot of the board.
// Each holds the shapes of one material, so a picture is two to four of them. The drawings are ours.
import type { Form, Forms } from '../format';
import type { Model } from '../model';

export type P = [number, number];
export type Piece = [tone: number, points: P[], out?: number];
export const disc = (x: number, y: number, r: number, n = 8, squash = 1): P[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * squash * Math.sin((i / n) * 2 * Math.PI)]);
/** A stroke from a to b. */
export const bar = ([ax, ay]: P, [bx, by]: P, w: number, e = w): P[] => { const n = Math.hypot(bx - ax, by - ay), u = -(by - ay) / n / 2, v = (bx - ax) / n / 2; return [[ax - u * w, ay - v * w], [bx - u * e, by - v * e], [bx + u * e, by + v * e], [ax + u * w, ay + v * w]]; };
export const cut = (...pieces: Piece[]): Form => ({
  size: [2.6, 2.2, 0.2], stretch: 1.2,
  fine: (m: Model) => { for (const [tone, points, out = 0.1] of pieces) m.at(tone).plate(points, 0, out); },
  plain: (m: Model) => { for (const [tone, points, out = 0.1] of pieces) { m.at(tone); for (let i = 1; i < points.length - 1; i++) m.tri([...points[0], out], [...points[i], out], [...points[i + 1], out]); } },
});
export const spokes = (x: number, y: number, r: number, n: number, w: number): Piece[] => Array.from({ length: n }, (_, i) => [1, bar([x, y], [x + r * Math.cos((i / n) * 6.2832 + 0.2), y + r * Math.sin((i / n) * 6.2832 + 0.2)], w)]);
export const rim = (x: number, y: number, r: number, w: number, n = 12): Piece[] => Array.from({ length: n }, (_, i) => { const p = (k: number, q: number): P => [x + q * Math.cos((k / n) * 6.2832), y + q * Math.sin((k / n) * 6.2832)]; return [0.95 + 0.1 * (i % 2), [p(i, r - w), p(i, r), p(i + 1, r), p(i + 1, r - w)]]; });
/** Letters of no alphabet in particular. */
const words = (rows: [y: number, from: number, to: number][], high: number): Piece[] => rows.flatMap(([y, from, to], j) => { const n = Math.round((to - from) / (high * 0.75)), one = (to - from) / n; return Array.from({ length: n }, (_, i): Piece[] => {
  const x = from + (i + 0.5) * one, k = (i * 7 + j * 3) % 5, w = one * 0.3, t = high * 0.17, up: Piece = [1, bar([x - w, y], [x - w, y + high], t)];
  return k === 0 ? [up, [1, bar([x - w, y + high], [x + w, y + high * 0.45], t)], [1, bar([x + w, y + high * 0.45], [x - w, y], t)]] : k === 1 ? [[1, bar([x - w, y], [x, y + high], t)], [1, bar([x, y + high], [x + w, y], t)]]
    : k === 2 ? [up, [1, bar([x + w, y], [x + w, y + high], t)], [1, bar([x - w, y + high / 2], [x + w, y + high / 2], t)]] : k === 3 ? [[1, disc(x, y + high / 2, high * 0.42, 7)]] : [up, [1, bar([x - w, y + t / 2], [x + w, y + t / 2], t)]];
}).flat(); });
export const crown = (x: number, y: number, w: number, tone = 1.1): Piece[] => [[tone, [[x - w, y], [x + w, y], [x + w, y + w * 0.5], [x - w, y + w * 0.5]]], ...[-0.72, 0, 0.72].map((k): Piece => [tone * 1.1, [[x + (k - 0.28) * w, y + w * 0.45], [x + (k + 0.28) * w, y + w * 0.45], [x + k * w * 1.1, y + w * 1.15]]])];

export const LION: Piece[] = [[1, [[-0.5, 0.55], [0.05, 0.5], [0.35, 1.2], [0.15, 1.55], [-0.2, 1.35]]], [1.05, disc(0.3, 1.68, 0.32, 9), 0.12], [0.85, disc(0.42, 1.68, 0.17, 7), 0.15], [1, bar([0.25, 1.3], [0.85, 1.5], 0.2, 0.13)], [1, bar([0.25, 1.1], [0.85, 1], 0.2, 0.13)], [1, bar([-0.35, 0.65], [-0.15, 0.08], 0.28, 0.16)], [1, bar([0, 0.65], [0.5, 0.2], 0.26, 0.15)], [1, bar([-0.45, 0.6], [-0.95, 0.9], 0.11)], [1, bar([-0.95, 0.9], [-0.8, 1.5], 0.11)], [1.1, disc(-0.78, 1.58, 0.14, 6)]];
/** The White Lion at `k` times the size of a sign's. */
export function lion(m: Model, k: number, flat = false) {
  for (const [tone, points, out = 0.1] of LION) {
    const at = points.map(([x, y]): P => [x * k, y * k]), z = out * 2.5;
    if (flat) for (let i = 1; i < at.length - 1; i++) m.at(tone).tri([...at[0], z], [...at[i], z], [...at[i + 1], z]); else m.at(tone).plate(at, 0, z);
  }
}

export const emblems: Forms = {
  // The Queen's Blessing: a man on his knees, a queen whose hand is on his head.
  'queen-gown': cut([1, [[0.05, 0.05], [1.2, 0.05], [0.88, 0.95], [0.84, 1.5], [0.4, 1.5], [0.36, 0.95]]], [0.8, [[0.5, 0.05], [0.72, 0.05], [0.64, 1.1]], 0.13], [1.12, bar([0.5, 1.4], [-0.3, 1.16], 0.24, 0.16), 0.15]),
  'queen-hair': cut([0.85, [[0.34, 1.15], [0.92, 1.15], [0.9, 1.8], [0.63, 1.98], [0.36, 1.8]], 0.08], ...crown(0.62, 1.88, 0.25, 1.35)),
  'two-faces': cut([1, disc(0.6, 1.7, 0.17, 8, 1.2), 0.14], [1, disc(-0.52, 0.98, 0.16, 8), 0.12], [1, disc(-0.36, 1.14, 0.09, 6), 0.16]),
  kneeler: cut([1, [[-1.15, 0.05], [-0.15, 0.05], [-0.18, 0.24], [-0.42, 0.4], [-0.45, 0.85], [-0.82, 0.88], [-0.98, 0.45]]], [1.3, bar([-0.7, 0.72], [-0.2, 0.55], 0.15), 0.13], [0.75, [[-0.72, 0.98], [-0.58, 0.94], [-0.42, 1.14], [-0.6, 1.17]], 0.14]),
  // A crown woven from roses.
  'rose-stems': cut([1, [[-1.05, 0.3], [1.05, 0.3], [1.1, 0.72], [-1.1, 0.72]]], ...[-0.95, -0.48, 0, 0.48, 0.95].map((x): Piece => [1.1, bar([x * 0.9, 0.7], [x * 1.08, 1.5 - Math.abs(x) * 0.25], 0.13)]), ...[-0.72, -0.24, 0.24, 0.72].map((x): Piece => [0.85, [[x, 0.72], [x + 0.17, 0.98], [x, 1.2], [x - 0.17, 0.98]]])),
  roses: cut(...[-0.95, -0.48, 0, 0.48, 0.95].flatMap((x): Piece[] => { const y = 1.55 - Math.abs(x) * 0.25, r = x ? 0.24 : 0.3; return [[0.8, disc(x * 1.05, y, r, 7), 0.13], [1.15, disc(x * 1.05, y, r * 0.6, 5), 0.16]]; }), ...[-0.7, 0, 0.7].map((x): Piece => [1, disc(x, 0.51, 0.13, 6), 0.13])),
  // Culain's Hound.
  hound: cut([1, [[-0.9, 0.95], [0.35, 0.85], [0.6, 1.15], [0.5, 1.45], [-0.75, 1.3]]], [1.05, [[0.28, 1.05], [0.62, 1.2], [0.72, 1.75], [0.42, 1.72]]], [1.1, [[0.4, 1.58], [0.8, 1.55], [1.2, 1.62], [1.18, 1.78], [0.82, 1.95], [0.45, 1.9]], 0.13], [0.7, [[0.42, 1.9], [0.62, 1.86], [0.38, 1.5]], 0.15],
    [0.95, bar([-0.8, 1.1], [-0.95, 0.08], 0.26, 0.13)], [0.8, bar([-0.55, 1], [-0.6, 0.08], 0.22, 0.12)], [0.95, bar([0.4, 1.1], [0.42, 0.08], 0.22, 0.12)], [0.8, bar([0.18, 1], [0.1, 0.08], 0.2, 0.12)], [1, bar([-0.85, 1.22], [-1.22, 1.75], 0.13, 0.05)]),
  // A soldier of the Queen's Guard.
  'guard-coat': cut([1, [[-0.5, 0.55], [0.5, 0.55], [0.42, 1.45], [-0.42, 1.45]]], [0.85, bar([-0.24, 0.6], [-0.26, 0.05], 0.3, 0.26)], [0.85, bar([0.24, 0.6], [0.26, 0.05], 0.3, 0.26)], [0.9, bar([0.38, 1.35], [0.85, 1.05], 0.22)], [0.9, bar([-0.4, 1.35], [-0.6, 0.8], 0.22)]),
  'guard-mail': cut([1, [[-0.25, 1.72], [0.25, 1.72], [0.2, 1.98], [0, 2.1], [-0.2, 1.98]], 0.14], [0.8, bar([0.88, 0.05], [0.88, 1.85], 0.07)], [1.2, [[0.78, 1.8], [0.98, 1.8], [0.88, 2.15]]], [1, bar([-0.34, 1.42], [0.34, 1.42], 0.14), 0.14]),
  face: cut([1, disc(0, 1.63, 0.17, 8, 1.1), 0.12]),
  // The Wayfarers' Rest: a man who walks with a bundle on his back, and the same man asleep.
  walker: cut([1, [[-0.28, 0.85], [0.18, 0.8], [0.3, 1.5], [-0.08, 1.55]]], [0.85, bar([0, 0.95], [0.5, 0.08], 0.28, 0.18)], [0.75, bar([-0.1, 0.95], [-0.55, 0.12], 0.28, 0.18)], [1.1, bar([0.15, 1.35], [0.6, 0.98], 0.17)], [0.6, [[0, 1.84], [0.5, 1.8], [0.3, 2.08], [0.08, 2.08]], 0.14], [0.8, bar([0.68, 0.05], [0.62, 1.4], 0.07)]),
  'walker-pack': cut([1, disc(-0.48, 1.3, 0.37, 8)], [0.8, bar([-0.8, 1.3], [-0.16, 1.32], 0.07), 0.13], [1.2, disc(0.24, 1.7, 0.16, 7), 0.12]),
  sleeper: cut([1, [[-0.5, 0.45], [1.15, 0.45], [1.15, 0.72], [0.5, 1], [-0.35, 1.02]]], [0.8, bar([-1.2, 0.05], [-1.2, 1.4], 0.12)], [0.8, bar([1.22, 0.05], [1.22, 0.95], 0.12)], [0.8, bar([-1.2, 0.35], [1.22, 0.35], 0.16)]),
  pillow: cut([1, [[-1.1, 0.5], [-0.45, 0.5], [-0.42, 0.85], [-1.1, 0.92]]], [0.9, disc(-0.68, 1, 0.19, 7), 0.13]),
  // A carter who dances with his whip in the air, and much else that wears a hat.
  carter: cut([1, [[-0.3, 0.8], [0.25, 0.8], [0.32, 1.4], [-0.3, 1.4]]], [0.85, bar([0.05, 0.9], [0.55, 0.5], 0.25, 0.18)], [0.85, bar([0.55, 0.55], [0.35, 0.1], 0.18)], [0.85, bar([-0.12, 0.9], [-0.4, 0.06], 0.25, 0.16)], [1.1, bar([0.2, 1.35], [0.75, 1.65], 0.16)], [1.1, bar([-0.25, 1.35], [-0.7, 1.05], 0.16)], [0.7, [[-0.42, 1.76], [0.42, 1.8], [0.18, 1.9], [0.16, 2.08], [-0.16, 2.06], [-0.18, 1.88]], 0.14]),
  whip: cut([1, bar([0.74, 1.55], [0.86, 2.05], 0.07)], [0.9, bar([0.86, 2.05], [0.2, 2.16], 0.05)], [0.9, bar([0.2, 2.16], [-0.75, 1.98], 0.05)], [0.9, bar([-0.75, 1.98], [-1.1, 1.6], 0.05)]),
  // Lettering carved and gilded: two lines, and one for a shop.
  letters: { ...cut(...words([[1.25, -1.1, 1.1], [0.72, -0.85, 0.85], [0.2, -1.05, 1.05]], 0.34)), plain: (m) => { for (const [y, x] of [[1.3, 1.1], [0.77, 0.85], [0.25, 1.05]]) m.at(0.9).quad([-x, y, 0.09], [x, y, 0.09], [x, y + 0.24, 0.09], [-x, y + 0.24, 0.09]); } },
  // The Two Apples.
  apple: cut([1, disc(-0.58, 0.78, 0.52, 10)], [1.3, disc(-0.75, 0.98, 0.13, 6), 0.13]),
  core: cut([1, [[0.5, 0.82], [0.28, 0.36], [0.92, 0.36], [0.7, 0.82], [0.9, 1.2], [0.3, 1.2]]]),
  stalks: cut([0.8, bar([-0.56, 1.25], [-0.45, 1.68], 0.08)], [0.8, bar([0.6, 1.18], [0.72, 1.6], 0.08)], [1.2, [[-0.45, 1.5], [-0.1, 1.55], [0.05, 1.8], [-0.28, 1.78]]]),
  // A wagon wheel.
  wheel: cut(...rim(0, 1.05, 0.95, 0.17), ...spokes(0, 1.05, 0.82, 8, 0.1), [0.8, disc(0, 1.05, 0.2), 0.14]),
  // The Happy Throng: faces that grin too widely, in odd hats.
  grins: cut([1, disc(-0.78, 0.95, 0.42, 9, 1.15)], [1, disc(0.1, 0.72, 0.45, 9, 1.1), 0.13], [1, disc(0.88, 1, 0.38, 9, 1.2)]),
  'grin-lines': cut(...([[-0.78, 0.95, 0.42], [0.1, 0.72, 0.45], [0.88, 1, 0.38]] as const).flatMap(([x, y, r]): Piece[] => [[1, [[x - r * 0.8, y - r * 0.05], [x - r * 0.45, y - r * 0.65], [x, y - r * 0.8], [x + r * 0.45, y - r * 0.65], [x + r * 0.8, y - r * 0.05], [x, y - r * 0.4]], 0.16], [1, disc(x - r * 0.35, y + r * 0.35, r * 0.13, 5), 0.16], [1, disc(x + r * 0.35, y + r * 0.35, r * 0.13, 5), 0.16]])),
  hats: cut([1, [[-1.2, 1.28], [-0.35, 1.28], [-0.55, 1.45], [-1.1, 2.05], [-1, 1.45]], 0.15], [1.15, [[-0.5, 1.12], [0.7, 1.12], [0.4, 1.28], [0.4, 1.75], [-0.2, 1.75], [-0.2, 1.28]], 0.17], [0.85, [[0.5, 1.36], [1.25, 1.36], [1.2, 1.6], [0.88, 1.98], [0.55, 1.6]], 0.15]),
  // A goose that wears a crown.
  goose: cut([1, [[-1.1, 0.95], [-0.7, 0.45], [0.2, 0.42], [0.62, 0.8], [0.3, 1.12], [-0.5, 1.1]]], [0.85, [[-0.85, 0.92], [-0.3, 0.6], [0.2, 0.75], [-0.1, 0.98]], 0.13], [1, [[0.3, 0.7], [0.62, 0.8], [0.66, 1.5], [0.46, 1.5]]], [1.05, disc(0.62, 1.58, 0.17, 8), 0.12]),
  'goose-gold': cut([0.8, [[0.75, 1.5], [1.1, 1.52], [0.76, 1.68]]], [0.8, bar([-0.3, 0.45], [-0.3, 0.08], 0.09)], [0.8, bar([0.05, 0.45], [0.05, 0.08], 0.09)], ...crown(0.58, 1.74, 0.2, 1.2)),
  // A stall under a striped cloth.
  'stall-sign': cut([1, bar([-1, 0.05], [-1, 1.5], 0.12)], [1, bar([1, 0.05], [1, 1.5], 0.12)], [1, [[-1.15, 0.6], [1.15, 0.6], [1.15, 0.78], [-1.15, 0.78]]], ...[-0.65, -0.15, 0.35, 0.75].map((x, i): Piece => [1.3 - 0.2 * (i % 2), disc(x, 0.95, 0.2, 7)])),
  stripes: cut(...[0, 1, 2, 3, 4].map((i): Piece => [i % 2 ? 0.55 : 1, [[-1.25 + i * 0.5, 1.4], [-0.75 + i * 0.5, 1.4], [-0.6 + i * 0.4, 2], [-1 + i * 0.4, 2]], 0.13])),
  // The heart in a golden hand from Lady Shiaine's doors.
  hand: cut([1, [[-0.5, 0.2], [0.45, 0.2], [0.6, 1.1], [-0.55, 1.1]]], ...[-0.42, -0.14, 0.14, 0.42].map((x): Piece => [1.05, bar([x, 1.05], [x * 1.15, 1.85 - Math.abs(x) * 0.5], 0.24, 0.18)]), [0.95, bar([0.5, 0.55], [1, 1.05], 0.26, 0.18)]),
  heart: cut([1, [[0, 0.35], [0.3, 0.72], [0.18, 0.92], [0, 0.8], [-0.18, 0.92], [-0.3, 0.72]], 0.15]),
};
