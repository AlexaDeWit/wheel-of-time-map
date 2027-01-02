// The map's date. It is counted as the novels tell it: a book and a chapter. Pure, so that the workers can use it too.
// The books rarely give a calendar day, and what they tell side by side they tell one after the other. So two places can
// be some days apart at one date of the map. New Spring, which goes back twenty years, has no date here.
import type { Basis, Source } from '../contracts';

/** The novels whose time the map can show, in order. */
export const TOLD = ['EotW', 'TGH', 'TDR', 'TSR', 'TFoH', 'LoC', 'ACoS', 'TPoD', 'WH', 'CoT', 'KoD', 'TGS', 'ToM', 'AMoL'] as const;
export type Told = (typeof TOLD)[number];
/** How many chapters each has. A prologue is chapter 0, and an epilogue comes after the last. Not every book has both. */
export const CHAPTERS: Record<Told, number> = { EotW: 53, TGH: 50, TDR: 56, TSR: 58, TFoH: 56, LoC: 55, ACoS: 41, TPoD: 31, WH: 35, CoT: 30, KoD: 37, TGS: 50, ToM: 57, AMoL: 49 };
const PLAIN: readonly string[] = ['TSR'], EPILOGUE: readonly string[] = ['LoC', 'CoT', 'KoD', 'TGS', 'ToM', 'AMoL'];
const BOOK = 1000, firstOf = (b: Told) => (PLAIN.includes(b) ? 1 : 0), lastOf = (b: Told) => CHAPTERS[b] + (EPILOGUE.includes(b) ? 1 : 0);
/** A date: larger is later. */
export type When = number;
export const isTold = (book: string): book is Told => (TOLD as readonly string[]).includes(book);

/** Null for a book without a date, and for what is no chapter, such as a glossary. */
export function dateOf(book: string, ch: Source['ch']): When | null {
  if (!isTold(book)) return null;
  const n = typeof ch === 'number' ? ch : ch === 'prologue' ? 0 : ch === 'epilogue' ? CHAPTERS[book] + 1 : NaN;
  return n >= firstOf(book) && n <= lastOf(book) ? TOLD.indexOf(book) * BOOK + n : null;
}
export function at(book: Told, ch: number | 'prologue' | 'epilogue'): When { return dateOf(book, ch)!; }
export const bookAt = (when: When): Told => TOLD[Math.min(TOLD.length - 1, Math.max(0, Math.floor(when / BOOK)))];
export const chapterAt = (when: When) => Math.floor(when % BOOK);
/** The last date of a book. */
export const endOf = (book: Told): When => TOLD.indexOf(book) * BOOK + lastOf(book);

/** The map opens here: Rand and Tam take the cart to Emond's Field, the day before Bel Tine. */
export const START = at('EotW', 1);
/** All dates in one row without gaps between the books, for a slider. */
export const ALL: readonly When[] = TOLD.flatMap((b, i) => Array.from({ length: lastOf(b) - firstOf(b) + 1 }, (_, n) => i * BOOK + firstOf(b) + n)).filter((w) => w >= START);

/** How a thing stands for a time. `as-drawn` is its ordinary look. */
export type State = 'as-drawn' | 'gone' | 'burnt' | (string & {});
export interface Turn {
  from: When; is: State;
  /** One sentence for readers, in our own words. Without it the change is not told of, such as a guess at when a mark was washed off. */
  what?: string;
  basis: Basis; src: Source[];
  /** What is inferred or guessed about it. */
  why?: string;
  /** The place where this is seen, if it isn't the subject's own. */
  place?: string;
}
