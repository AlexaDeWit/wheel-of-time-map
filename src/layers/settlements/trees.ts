// Trees in towns and on farms: the same kinds as in the woods (src/trees), named as shapes. Pure, as plans are drawn in a worker.
import { sizeOf, SPECIES, type Species } from '../../trees/species';

/** One part is a whole tree: its height, and as wide as its kind is. Its material is 'tree', as each kind has its own colours. */
export type TreeShape = `tree-${Species}`;
export const treeOf = (shape: string): Species | null => (shape.startsWith('tree-') ? (shape.slice(5) as Species) : null);
/** The trunk's share of the width, for who walks into it. */
export const BOLE = 0.1;
/** What a tree is there for: one of the land's own, one for its fruit, or one by water. */
export type Sort = 'wild' | 'fruit' | 'water';
/** Where nobody has looked what grows there. */
const COMMON: readonly Species[] = ['oak', 'leatherleaf', 'ash', 'pine'];
/** Trees that nobody plants in a garden or along a street. */
const UNKEPT: ReadonlySet<Species> = new Set<Species>(['scrub', 'jungle']);

/** The kind for a place, from an even number, 0 to 1. `near` lists what grows there, each as often as it does. */
export function kindFor(sort: Sort, near: readonly Species[] = COMMON, r: number): Species {
  const ill = near.length > 0 && near.every((s) => s === 'blighted');
  if (ill) return 'blighted';
  if (sort === 'water') return 'willow';
  if (sort === 'fruit') return near.includes('olive') && r < 0.6 ? 'olive' : 'fruit';
  const kept = near.filter((s) => !UNKEPT.has(s)), from = kept.length ? kept : near.length ? near : COMMON;
  return from[Math.min(from.length - 1, Math.floor(r * from.length))];
}
/** Width and height in feet of a tree with so much room, at its true size or younger. */
export function grownTo(kind: Species, room: number, r: number): [w: number, h: number] {
  const [w, h] = sizeOf(kind), share = Math.min(1, room / w) * (0.85 + 0.3 * r);
  return [w * share, h * share];
}
/** How many numbers of SPECIES a town is told. */
export const SAMPLES = 24;
export const named = (kinds: Uint8Array): Species[] => Array.from(kinds, (k) => SPECIES[k]);
