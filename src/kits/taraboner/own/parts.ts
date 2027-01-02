// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { ownParts as ebou } from '../../altaran/own/parts';

export const ownParts: Forms = {
  'cloth-lines': ebou['cloth-lines'], shade: ebou.shade,
  /** A round oven of clay with its mouth to the street, and a shelf before it. */
  oven: {
    size: [8, 8.4, 9], stretch: 1.3,
    fine: (m) => {
      m.at(0.95).lathe([[3.9, 0], [3.9, 2.6], [3.6, 2.9], [3.3, 4.7], [2.4, 6], [1, 6.7], [0.8, 8.2], [0, 8.2]], 18, [0.9, 1, 1.05, 1, 1.02, 0.95, 0.9, 0.7]);
      m.at(0.95).box(-2.2, 0, 2.6, 2.2, 2.6, 4.6).at(0.14).box(-1.3, 2.7, 3, 1.3, 4.3, 3.62).at(1.1).box(-1.8, 4.3, 2.4, 1.8, 4.8, 3.9);
    },
    plain: (m) => m.at(0.97).lathe([[3.9, 0], [3.6, 2.9], [2.5, 6], [0.9, 6.7], [0, 8.2]], 7).box(-2.2, 0, 2.6, 2.2, 2.6, 4.6).at(0.2).box(-1.3, 2.7, 3, 1.3, 4.3, 3.62),
  },
  /** Three vats let into the ground, full of colour. */
  vats: {
    size: [15, 2.4, 6], stretch: 1.4,
    fine: (m) => { for (const x of [-4.9, 0, 4.9]) m.lathe([[2.5, 0], [2.5, 2.2], [2.2, 2.4], [2, 2.2], [1.95, 1.6], [0, 1.6]], 14, [0.6, 0.7, 0.75, 0.6, 1.1, 1.2], x, 0); },
    plain: (m) => { for (const x of [-4.9, 0, 4.9]) m.lathe([[2.5, 0], [2.4, 2.3], [0, 1.9]], 6, [0.65, 0.7, 1.1], x, 0); },
  },
};
