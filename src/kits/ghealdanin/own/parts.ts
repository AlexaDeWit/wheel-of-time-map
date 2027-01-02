// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';

export const ownParts: Forms = {
  /** Fleeces pressed into sacks and piled, two high. */
  'wool-sacks': {
    size: [11, 6.2, 4.6], stretch: 1.35,
    fine: (m) => {
      for (const [x, y, k] of [[-3.6, 0, 0], [0, 0, 1], [3.6, 0, 2], [-1.8, 2.35, 1], [1.8, 2.35, 0]] as const) {
        const ring = (r: number, z: number): [number, number, number][] => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [x + 1.75 * r * Math.cos(a), y + 1.55 + 1.5 * r * Math.sin(a), z]; });
        const rows = [ring(0.25, 2.3), ring(0.85, 1.9), ring(1, 0.8), ring(0.94, 0), ring(1, -0.8), ring(0.85, -1.9), ring(0.25, -2.3)];
        rows.slice(1).forEach((b, j) => { const a = rows[j]; m.at(0.9 + 0.08 * ((j + k) % 3)); for (let i = 0; i < 8; i++) m.quad(a[i], b[i], b[(i + 1) % 8], a[(i + 1) % 8]); });
        m.at(0.7).plate(rows[0].map(([u, v]) => [u, v] as [number, number]), 2.3, 0.02);
      }
    },
    plain: (m) => { for (const [x, y] of [[-3.6, 0], [0, 0], [3.6, 0], [-1.8, 3], [1.8, 3]]) m.at(0.94).box(x - 1.55, y + 0.15, -2, x + 1.55, y + 3, 2); },
  },
};
