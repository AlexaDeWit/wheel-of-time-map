// What the villages of Almoth Plain build with. Only the white plaster over stone is from the books.
import type { Forms } from '../format';
import { chance } from '../model';
import { emblems } from '../toman-head/emblems';
import { parts as head } from '../toman-head/parts';
import { parts as andor } from '../andor/parts';
import { parts as west } from '../two-rivers/parts';

const pick = (from: Forms, ...names: string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));
export const parts: Forms = {
  ...pick(west, 'thatch', 'thatch-end', 'door', 'barn-door', 'window', 'window-small', 'footing', 'chimney'), ...pick(andor, 'haystack'), ...pick(head, 'garden-wall'), ...pick(emblems, 'tree-crown', 'tree-trunk', 'tree-grass'),
  /** Where plaster has come off and the stone shows. It lies on the wall. */
  'bare-stone': {
    size: [6, 4.4, 0.3], stretch: 1.7, plain: 'bare', keep: 2.4,
    fine: (m) => { for (let j = 0; j < 6; j++) { const y = 0.1 + j * 0.72, half = 2.9 * Math.sin(((j + 0.9) / 7) * Math.PI) ** 0.7, n = Math.max(2, Math.round(half * 1.7)); for (let i = 0; i < n; i++) { const w = (2 * half) / n, x = -half + (i + 0.5) * w + 0.3 * (chance(j, 2) - 0.5); m.at(0.9 + 0.22 * chance(i, j)).stone(x, y + 0.34, w * 0.5, 0.37, 0.12 + 0.1 * chance(i, j + 9), 6, chance(i, j) * 0.6); } } },
  },
  /** A sloping foot of plastered stone that props a wall. */
  prop: { size: [3.4, 7, 3], stretch: 1.4, fine: (m) => { m.at(0.97).quad([-1.7, -1, 3], [1.7, -1, 3], [1.3, 7, 0], [-1.3, 7, 0]).tri([1.7, -1, 3], [1.7, -1, 0], [1.3, 7, 0]).tri([-1.7, -1, 0], [-1.7, -1, 3], [-1.3, 7, 0]); }, plain: (m) => { m.at(0.97).quad([-1.7, -1, 3], [1.7, -1, 3], [1.3, 7, 0], [-1.3, 7, 0]).tri([1.7, -1, 3], [1.7, -1, 0], [1.3, 7, 0]).tri([-1.7, -1, 0], [-1.7, -1, 3], [-1.3, 7, 0]); } },
};
