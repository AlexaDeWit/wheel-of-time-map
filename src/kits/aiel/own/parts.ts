// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { stores } from '../../borderland/stores';

export const ownParts: Forms = {
  anvil: stores.anvil,
  /** A bed of coals in a ring of stones, with a hood of clay over the back. */
  'coal-hearth': {
    size: [5.2, 5.6, 5.2], stretch: 1.3,
    fine: (m) => {
      m.at(0.95).lathe([[2.5, 0], [2.6, 1.8], [2.2, 2.1], [2, 1.8]], 11, [0.85, 1.05, 1, 0.5]).at(0.3).lathe([[2, 1.8], [1.1, 2.15], [0, 2.3]], 9, [0.9, 1.3, 1.5]);
      const ring = Array.from({ length: 7 }, (_, i): [number, number] => { const a = Math.PI + (i / 6) * Math.PI; return [Math.cos(a), Math.sin(a)]; });
      for (let i = 0; i < 6; i++) for (const [r0, y0, r1, y1, k] of [[2.3, 2, 2.1, 3.6, 1], [2.1, 3.6, 1, 4.8, 1.06], [1, 4.8, 0.8, 5.6, 1.1]] as const) { const [a, c] = [ring[i], ring[i + 1]], p = (q: [number, number], r: number, y: number): [number, number, number] => [q[0] * r, y, q[1] * r]; m.at(k * (0.95 + 0.06 * (i % 2))).quad(p(a, r0, y0), p(a, r1, y1), p(c, r1, y1), p(c, r0, y0)).at(0.5 * k).quad(p(c, r0, y0), p(c, r1, y1), p(a, r1, y1), p(a, r0, y0)); }
    },
    plain: (m) => {
      m.at(0.95).lathe([[2.5, 0], [2.6, 1.8], [2, 2], [0, 2.2]], 9, [0.85, 1.05, 0.5, 0.45]);
      const ring = [Math.PI, Math.PI * 1.33, Math.PI * 1.67, Math.PI * 2].map((a): [number, number] => [Math.cos(a), Math.sin(a)]);
      for (let i = 0; i < 3; i++) for (const [r0, y0, r1, y1] of [[2.3, 2, 2.1, 3.6], [2.1, 3.6, 1, 4.8], [1, 4.8, 0.8, 5.6]] as const) { const [a, c] = [ring[i], ring[i + 1]], p = (q: [number, number], r: number, y: number): [number, number, number] => [q[0] * r, y, q[1] * r]; m.at(1).quad(p(a, r0, y0), p(a, r1, y1), p(c, r1, y1), p(c, r0, y0)).at(0.5).quad(p(c, r0, y0), p(c, r1, y1), p(a, r1, y1), p(a, r0, y0)); }
    },
  },
};
