// What Saldaea's signs and banners show. One part for each material, as in andor/emblems.ts. The drawings are ours.
import type { Form, Forms } from '../format';
import { bar, cut, disc, type P, type Piece } from '../andor/emblems';

const big = (k: number, w: number, h: number, ...pieces: Piece[]): Form => ({ ...cut(...pieces.map(([t, points, out = 0.1]): Piece => [t, points.map(([x, y]): P => [x * k, y * k]), out * 2])), size: [w * k, h * k, 0.3], stretch: 2 });
/** One fish, swimming to the left, its middle at (x, y). */
const fish = (x: number, y: number): Piece[] => [
  [1, [[-1.05, 0], [-0.7, -0.2], [-0.1, -0.3], [0.5, -0.14], [0.72, 0], [0.5, 0.14], [-0.1, 0.3], [-0.7, 0.2]].map(([u, v]): P => [x + u, y + v]), 0.12],
  [1.15, [[0.62, 0], [1.1, -0.34], [0.95, 0], [1.1, 0.34]].map(([u, v]): P => [x + u, y + v]), 0.1],
  [0.85, [[-0.25, 0.26], [0.3, 0.2], [0.15, 0.46]].map(([u, v]): P => [x + u, y + v]), 0.09], [0.3, disc(x - 0.78, y + 0.05, 0.06, 6), 0.16],
  ...[-0.35, -0.05, 0.25].map((u): Piece => [0.72, bar([x + u, y - 0.17], [x + u + 0.06, y + 0.17], 0.05), 0.15]),
];
export const emblems: Forms = {
  /** The Silver Fish of Saldaea: three, one above the other. */
  fishes: big(2, 2.3, 2.9, ...[0.45, 1.4, 2.35].flatMap((y) => fish(0, y))),
  // The Queen's Lance: a lance leaning across the board, the royal colours at its head, and a crown.
  lance: cut([1, bar([-0.85, 0.05], [0.72, 1.72], 0.11), 0.13], [1.2, bar([-0.62, 0.18], [-0.42, 0.4], 0.26, 0.16), 0.16]),
  'lance-head': cut([1.1, [[0.6, 1.72], [0.78, 1.55], [1.05, 2.14]], 0.16], ...[[-0.72, 1.3], [-0.38, 1.3], [-0.04, 1.3]].map(([x, y]): Piece => [1.2, [[x - 0.16, y], [x + 0.16, y], [x, y + 0.5]], 0.13]), [1, [[-0.9, 1.05], [0.14, 1.05], [0.14, 1.32], [-0.9, 1.32]], 0.15]),
  'lance-pennant': cut([1, [[0.52, 1.42], [0.34, 1.2], [1.25, 0.62], [0.95, 1.02], [1.3, 1.12]], 0.1]),
};
