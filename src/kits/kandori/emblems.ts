// What Kandor's signs show. One part for each material, 2.6 wide and 2.2 high, as in andor/emblems.ts. The drawings are ours.
import type { Form, Forms } from '../format';
import { bar, cut, disc, type P, type Piece } from '../andor/emblems';

const box = (x0: number, y0: number, x1: number, y1: number): P[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const star = (x: number, y: number, r: number, n: number, inner = 0.42, from = Math.PI / 2): P[] => Array.from({ length: n * 2 }, (_, i) => { const a = from + (i / n) * Math.PI, q = i % 2 ? r * inner : r; return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
/** A plate that is not in sight of its middle from every corner is cut into wedges here. */
const wedges = (tone: number, points: P[], [x, y]: P, out = 0.1): Piece[] => points.map((p, i): Piece => [tone * (i % 2 ? 0.93 : 1.05), [[x, y], p, points[(i + 1) % points.length]], out]);
/** The same drawing larger: for a banner. */
const big = (k: number, h: number, ...pieces: Piece[]): Form => ({ ...cut(...pieces.map(([t, points, out = 0.1]): Piece => [t, points.map(([x, y]): P => [x * k, y * k]), out * 2])), size: [2.6 * k, h * k, 0.3], stretch: 2 });

/** A stag's head seen from the front, with its antlers. */
const STAG: Piece[] = [
  [1.05, [[-0.2, 0.05], [0.2, 0.05], [0.34, 0.75], [0.3, 1.12], [-0.3, 1.12], [-0.34, 0.75]], 0.16], [0.8, [[-0.16, 0], [0.16, 0], [0.13, 0.22], [-0.13, 0.22]], 0.19],
  ...[-1, 1].flatMap((s): Piece[] => {
    const q = (a: P, b: P, w: number, e: number): Piece => [0.95, s > 0 ? bar([a[0], a[1]], [b[0], b[1]], w, e) : bar([-b[0], b[1]], [-a[0], a[1]], e, w), 0.12];
    return [q([0.26, 0.95], [0.78, 1.08], 0.24, 0.08), q([0.14, 1.08], [0.62, 1.5], 0.15, 0.13), q([0.62, 1.46], [0.95, 2.05], 0.13, 0.1), q([0.95, 2], [0.72, 2.75], 0.11, 0.06), q([0.42, 1.34], [0.3, 1.95], 0.1, 0.05), q([0.76, 1.72], [0.5, 2.3], 0.1, 0.05), q([0.9, 1.95], [1.26, 2.45], 0.1, 0.05), q([0.66, 1.52], [1.2, 1.62], 0.1, 0.05)];
  }),
];
const petals = (x: number, y: number, r: number, n: number, q: number, tone: number, out: number, turn = 0): Piece[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return [tone * (i % 2 ? 0.94 : 1.06), disc(x + r * Math.cos(a), y + r * Math.sin(a), q, 7), out]; });

export const emblems: Forms = {
  stag: big(1.9, 2.8, ...STAG),
  // The Gates of Heaven: two golden gates that stand open on a blue sky.
  'heaven-sky': cut([1, [[-0.72, 0.1], [0.72, 0.1], [0.72, 1.35], [0.5, 1.85], [0, 2.05], [-0.5, 1.85], [-0.72, 1.35]], 0.06]),
  'heaven-sun': cut(...wedges(1.1, star(0, 1.15, 0.44, 8, 0.5), [0, 1.15], 0.1)),
  'heaven-gates': cut(...[-1, 1].flatMap((s): Piece[] => {
    const w = (a: P, b: P, c: P, d: P): P[] => (s > 0 ? [a, b, c, d] : [d, c, b, a].map(([x, y]): P => [-x, y]));
    return [[1, bar([s * 0.74, 0.05], [s * 0.74, 1.75], 0.12), 0.14], [1, bar([s * 1.22, 0], [s * 1.22, 1.45], 0.1), 0.18], [1, w([0.74, 1.62], [1.22, 1.35], [1.22, 1.48], [0.74, 1.76]), 0.16], [1, w([0.74, 0.1], [1.22, 0.02], [1.22, 0.14], [0.74, 0.22]), 0.16], [1, w([0.74, 0.8], [1.22, 0.68], [1.22, 0.78], [0.74, 0.9]), 0.16], ...[0.9, 1.06].map((x): Piece => [1.15, bar([s * x, 0.14], [s * x, 1.6], 0.05), 0.14])];
  })),
  // The Blue Rose.
  'rose-blue': cut(...petals(0, 1.4, 0.42, 5, 0.34, 0.9, 0.1, 0.3), ...petals(0, 1.4, 0.24, 4, 0.25, 1.15, 0.14), [1.45, disc(0, 1.4, 0.14, 6), 0.18]),
  'rose-stem': cut([0.9, bar([0.02, 1], [-0.08, 0.05], 0.1), 0.08], [1.1, [[-0.05, 0.42], [0.35, 0.38], [0.72, 0.68], [0.32, 0.72]], 0.1], [1, [[-0.05, 0.3], [-0.3, 0.62], [-0.72, 0.6], [-0.42, 0.28]], 0.1]),
  // The Evening Star.
  'star-white': cut(...wedges(1.05, star(0.25, 1.45, 0.66, 4, 0.24), [0.25, 1.45], 0.13), ...wedges(0.95, star(0.25, 1.45, 0.34, 4, 0.34, Math.PI / 4), [0.25, 1.45], 0.1)),
  'star-hill': cut([1, [[-1.2, 0.05], [1.2, 0.05], [1.2, 0.42], [0.55, 0.62], [-0.2, 0.95], [-0.75, 0.7], [-1.2, 0.5]], 0.09]),
  // The White Tower, as its innkeeper had it painted: the houses at its foot are no higher than its doorstep.
  'tower-tall': cut([1, [[-0.3, 0.1], [0.3, 0.1], [0.2, 1.95], [-0.2, 1.95]], 0.13], [1.1, box(-0.27, 1.92, 0.27, 2.14), 0.16], [0.9, bar([-0.62, 0.1], [-0.58, 0.62], 0.16, 0.12), 0.1], [0.9, bar([0.62, 0.1], [0.58, 0.55], 0.16, 0.12), 0.1]),
  'tower-town': cut(...[-1.1, -0.85, -0.42, 0.42, 0.82, 1.08].map((x, i): Piece => [0.9 + 0.1 * (i % 3), [[x - 0.11, 0.05], [x + 0.11, 0.05], [x + 0.11, 0.17], [x, 0.28], [x - 0.11, 0.17]], 0.17]), [0.6, bar([0, 0.1], [0, 0.26], 0.1), 0.17]),
  // The Blind Pig wears this over its eyes.
  blindfold: cut([1, [[0.52, 1.12], [1.06, 1.06], [1.08, 1.24], [0.54, 1.32]], 0.2], [0.85, bar([0.56, 1.25], [0.2, 1.45], 0.1, 0.16), 0.19], [0.85, bar([0.56, 1.2], [0.22, 1.22], 0.1, 0.15), 0.18]),
  // The Ruffled Goose: every feather on end.
  ruffles: cut(...[[-1.05, 1], [-0.85, 1.28], [-0.55, 1.38], [-0.2, 1.4], [0.12, 1.32], [-1.1, 0.68], [-0.7, 0.35], [-0.2, 0.28]].map(([x, y], i): Piece => { const a = Math.atan2(y - 0.8, x + 0.3); return [i % 2 ? 0.8 : 1.05, bar([-0.3 + 0.35 * Math.cos(a), 0.8 + 0.2 * Math.sin(a)], [x + 0.12 * Math.cos(a), y + 0.12 * Math.sin(a)], 0.24, 0.05), 0.12]; })),
  // The Silver Penny.
  penny: cut([0.95, disc(0, 1.1, 0.92, 14), 0.1], [1.2, disc(0, 1.1, 0.74, 14), 0.13]),
  'penny-face': cut([1, [[-0.18, 0.55], [0.22, 0.55], [0.16, 0.85], [0.38, 1.02], [0.34, 1.25], [0.22, 1.5], [-0.14, 1.6], [-0.36, 1.35], [-0.3, 1]], 0.17]),
  // Trades of Canluum: clocks and cut stones.
  'clock-face': cut([0.8, disc(0, 1.1, 0.98, 14), 0.08], [1.08, disc(0, 1.1, 0.82, 14), 0.12]),
  'clock-hands': cut([1, bar([0, 1.05], [0.02, 1.75], 0.13, 0.05), 0.17], [1, bar([0, 1.1], [-0.42, 0.92], 0.15, 0.06), 0.17], ...Array.from({ length: 12 }, (_, i): Piece => { const c = Math.cos((i / 12) * 6.2832), s = Math.sin((i / 12) * 6.2832); return [1, bar([0.62 * c, 1.1 + 0.62 * s], [0.77 * c, 1.1 + 0.77 * s], i % 3 ? 0.06 : 0.12), 0.15]; })),
  gem: cut([0.75, [[-0.85, 1.3], [0, 0.15], [-0.35, 1.3]]], [1.05, [[-0.35, 1.3], [0, 0.15], [0.35, 1.3]], 0.13], [0.88, [[0.35, 1.3], [0, 0.15], [0.85, 1.3]]], [1.2, [[-0.85, 1.3], [-0.35, 1.3], [-0.5, 1.8]]], [1.45, [[-0.35, 1.3], [0.35, 1.3], [0.5, 1.8], [-0.5, 1.8]], 0.13], [1.1, [[0.35, 1.3], [0.85, 1.3], [0.5, 1.8]]]),
};
