// What the signs of Tar Valon show: up to 2.6 wide and 2.2 high, y = 0 at the foot of the board. The drawings are ours.
import type { Forms } from '../format';
import { bar, cut, disc, type P, type Piece } from '../andor/emblems';

/** Strokes that read as a line of words from the street. */
const line = (y: number, from: number, to: number, high: number): Piece[] => { const n = Math.round((to - from) / 0.17); return Array.from({ length: n }, (_, i): Piece[] => { const x = from + ((i + 0.5) * (to - from)) / n; return i % 5 === 3 ? [] : i % 3 ? [[1, bar([x, y], [x, y + high], 0.06)]] : [[1, disc(x, y + high / 2, high * 0.42, 6)]]; }).flat(); };
const braid = (from: P, to: P, n: number, r: number): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = (i + 0.5) / n; return [i % 2 ? 0.8 : 1.15, disc(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, r, 6), 0.13]; });
const leaf = (x: number, y: number, a: number, l = 0.34): Piece => { const c = Math.cos(a), s = Math.sin(a); return [1, [[x, y], [x + l * 0.5 * c + l * 0.24 * s, y + l * 0.5 * s - l * 0.24 * c], [x + l * c, y + l * s], [x + l * 0.5 * c - l * 0.24 * s, y + l * 0.5 * s + l * 0.24 * c]], 0.13]; };
/** One rope of a splice: strands that lean, along a line that swings. */
const rope = (phase: number): Piece[] => Array.from({ length: 13 }, (_, i): Piece[] => {
  const x = -1.2 + i * 0.2, open = Math.min(1, Math.abs(x) / 0.9), y = (v: number) => 1.15 + phase * (0.16 + 0.42 * open * open) * Math.cos(v * 3.6) + phase * 0.3 * open * open;
  return (i % 2 === 0) === phase > 0 || Math.abs(x) > 0.5 ? [[0.85 + 0.25 * (i % 2), bar([x - 0.13, y(x - 0.1) - 0.05], [x + 0.13, y(x + 0.1) + 0.05], 0.27), 0.1 + 0.03 * (i % 2)]] : [];
}).flat();

export const emblems: Forms = {
  // The Woman of Tanchico: many braids, and what may be an olive branch. The name stands below in words.
  'tanchico-gown': cut([1, [[-0.75, 0.62], [0.35, 0.62], [0.2, 1.2], [0.12, 1.42], [-0.5, 1.42], [-0.6, 1.2]]], [1.12, bar([0.05, 1.32], [0.5, 1.05], 0.18, 0.14), 0.13]),
  'tanchico-face': cut([1, disc(-0.19, 1.74, 0.2, 9, 1.2), 0.15], [1, bar([0.45, 1.06], [0.62, 1.16], 0.13), 0.15]),
  'tanchico-braids': cut([0.9, disc(-0.19, 1.84, 0.3, 9, 0.85), 0.11], ...[-0.56, -0.45, 0.07, 0.18].flatMap((x, i) => braid([x * 0.85 - 0.02, 1.72], [x * 1.35 + (x > 0 ? -0.06 : 0.06), 0.95 + 0.08 * (i % 2)], 5, 0.095))),
  'olive-branch': cut([0.7, bar([0.55, 0.95], [1.05, 1.98], 0.06)], leaf(0.68, 1.2, 0.2), leaf(0.66, 1.25, 2.2), leaf(0.8, 1.45, 0.45), leaf(0.78, 1.5, 2.35), leaf(0.92, 1.7, 0.7), leaf(0.9, 1.75, 2.2), [1.5, disc(1.02, 1.42, 0.08, 6), 0.16], [1.5, disc(0.62, 1.66, 0.08, 6), 0.16]),
  'inn-words': cut(...line(0.32, -1.1, 1.1, 0.2), ...line(0.04, -0.8, 0.8, 0.2)),
  // Two ropes worked into one.
  'splice-a': cut(...rope(1)), 'splice-b': cut(...rope(-1)),
  // A fish that leaps against the stream.
  'leaping-fish': cut([1, [[-0.72, 0.62], [-0.2, 0.72], [0.45, 1.22], [0.85, 1.85], [0.3, 1.78], [-0.3, 1.4]]], [0.75, [[-0.62, 0.72], [-1.15, 0.62], [-0.95, 0.3], [-0.55, 0.12], [-0.5, 0.6]]], [0.8, [[-0.15, 1.5], [0.25, 1.75], [-0.05, 2], [-0.3, 1.75]], 0.12], [0.8, [[0.1, 0.95], [0.3, 1.08], [0.42, 0.72]], 0.12], [0.3, disc(0.62, 1.67, 0.06, 6), 0.14]),
  stream: cut(...[0, 1, 2].flatMap((j): Piece[] => Array.from({ length: 5 }, (_, i): Piece => [1 - 0.12 * j, bar([-1.25 + i * 0.5 + j * 0.06, 0.16 + 0.17 * j + (i % 2 ? 0.07 : 0)], [-0.78 + i * 0.5 + j * 0.06, 0.16 + 0.17 * j + (i % 2 ? 0 : 0.07)], 0.09)]))),
  /** An ear of wheat, for the granary. */
  wheat: cut([0.8, bar([0, 0.05], [0, 1.2], 0.09)], ...[0, 1, 2, 3, 4].flatMap((i): Piece[] => [leaf(0, 0.75 + i * 0.24, 1, 0.42), leaf(0, 0.75 + i * 0.24, 2.14, 0.42)]), leaf(0, 1.8, 1.57, 0.38)),
};
