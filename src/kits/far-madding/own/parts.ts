// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';

export const ownParts: Forms = {
  /** The mouth of a covered alley that goes under a house to the court behind, with a grille standing open in it. */
  'alley-mouth': {
    size: [7, 9, 1.2], stretch: [1.3, 1.25, 1.3],
    fine: (m) => {
      const half = 2.3, spring = 5.6, arc = (r: number, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [r * Math.cos((Math.PI * i) / n), spring + r * Math.sin((Math.PI * i) / n)]);
      m.at(0.16).plate([[-half, 0], [half, 0], ...arc(half, 10)], 0.1, 0.05);
      for (const s of [-1, 1]) { for (let k = 0; k < 4; k++) m.at(1 + 0.07 * (k % 2)).box(s > 0 ? half : -3.4 + 0.15 * (k % 2), k * 1.4, 0, s > 0 ? 3.4 - 0.15 * (k % 2) : -half, k * 1.4 + 1.34, 0.9); }
      const a = arc(half, 9), c = arc(3.3, 9);
      for (let i = 0; i < 9; i++) { m.at(1 + 0.08 * (i % 2)).quad([a[i][0], a[i][1], 0.9], [c[i][0], c[i][1], 0.9], [c[i + 1][0], c[i + 1][1], 0.9], [a[i + 1][0], a[i + 1][1], 0.9]).at(0.7).quad([a[i + 1][0], a[i + 1][1], 0.9], [a[i + 1][0], a[i + 1][1], 0], [a[i][0], a[i][1], 0], [a[i][0], a[i][1], 0.9]).at(1.1).quad([c[i][0], c[i][1], 0.9], [c[i][0], c[i][1], 0], [c[i + 1][0], c[i + 1][1], 0], [c[i + 1][0], c[i + 1][1], 0.9]); }
    },
    plain: (m) => {
      m.at(0.16).plate([[-2.3, 0], [2.3, 0], [2.3, 5.6], [1.6, 7.2], [0, 7.9], [-1.6, 7.2], [-2.3, 5.6]], 0.1, 0.05);
      for (const s of [-1, 1]) m.at(1.03).box(s > 0 ? 2.3 : -3.4, 0, 0, s > 0 ? 3.4 : -2.3, 5.6, 0.9);
      const a = [[2.3, 5.6], [1.6, 7.2], [0, 7.9], [-1.6, 7.2], [-2.3, 5.6]], c = [[3.3, 5.6], [2.4, 7.9], [0, 8.9], [-2.4, 7.9], [-3.3, 5.6]];
      for (let i = 0; i < 4; i++) m.at(1.04).quad([a[i][0], a[i][1], 0.9], [c[i][0], c[i][1], 0.9], [c[i + 1][0], c[i + 1][1], 0.9], [a[i + 1][0], a[i + 1][1], 0.9]).quad([c[i][0], c[i][1], 0.9], [c[i][0], c[i][1], 0], [c[i + 1][0], c[i + 1][1], 0], [c[i + 1][0], c[i + 1][1], 0.9]);
    },
  },
};
