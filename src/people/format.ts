// The format of a people's dress: looks, each a body, its clothes, and what the dyes may be. docs/FIGURES.md explains how to use it.
import type { Say } from '../kits/format';
import type { Dye, Slot } from './dyes';
import type { Build } from './body';
import type { MoveName } from './moves';
import type { Tailor } from './tailor';

/** One kind of person: everybody who wears it has the same cut, in dyes, height and girth of their own. */
export interface Look {
  id: string; name: string;
  build: Build;
  /** Feet, from short to tall. */
  tall: readonly [number, number];
  /** Feet that they stand above the ground, on clogs. */
  lift?: number;
  /** How common it is in a street of this people. 1 if not given, and 0 for those who don't walk the streets. */
  weight?: number;
  /** The least place that they are met in: a town or only a city. Anywhere if not given. */
  where?: 'town' | 'city';
  /** Too richly dressed, or too heavily armed, to fetch water or scrub linen. */
  fine?: true;
  /** What they do. The first is how they stand for a picture. */
  moves: readonly MoveName[];
  /** What each slot may be dyed. Named twice, a dye is twice as common. `skin` and `hair` come from the people if not given. */
  dyes: Partial<Record<Slot, readonly Dye[]>>;
  wear(t: Tailor): void;
  says: readonly Say[];
}
export interface Folk {
  id: string; name: string;
  /** Its record in research/peoples. */
  people: string;
  /** What the books say of their faces and height, and what this map adds. */
  says: readonly Say[];
  skin: readonly Dye[]; hair: readonly Dye[];
  looks: readonly Look[];
}
export const book = (what: string, ...src: string[]): Say => ({ what, basis: 'book', src: cite(src) });
export const inferred = (what: string, why: string, ...src: string[]): Say => ({ what, basis: 'inferred', src: cite(src), why });
export const guess = (what: string, why: string): Say => ({ what, basis: 'guess', why });
/** "TDR 48" or "LoC pro" to a source. */
const cite = (list: readonly string[]) => list.map((s) => { const [b, c] = s.split(' '); return { book: b, ...(c && { ch: c === 'pro' ? 'prologue' : Number(c) }) }; }) as NonNullable<Say['src']>;
