// What Saldaea's signs and banners show. One part for each material, as in andor/emblems.ts. The drawings are ours.
import type { Forms } from '../format';
import { bar, cut, type Piece } from '../andor/emblems';

export const emblems: Forms = {
  // The Queen's Lance: a lance leaning across the board, the royal colours at its head, and a crown.
  lance: cut([1, bar([-0.85, 0.05], [0.72, 1.72], 0.11), 0.13], [1.2, bar([-0.62, 0.18], [-0.42, 0.4], 0.26, 0.16), 0.16]),
  'lance-head': cut([1.1, [[0.6, 1.72], [0.78, 1.55], [1.05, 2.14]], 0.16], ...[[-0.72, 1.3], [-0.38, 1.3], [-0.04, 1.3]].map(([x, y]): Piece => [1.2, [[x - 0.16, y], [x + 0.16, y], [x, y + 0.5]], 0.13]), [1, [[-0.9, 1.05], [0.14, 1.05], [0.14, 1.32], [-0.9, 1.32]], 0.15]),
  'lance-pennant': cut([1, [[0.52, 1.42], [0.34, 1.2], [1.25, 0.62], [0.95, 1.02], [1.3, 1.12]], 0.1]),
};
