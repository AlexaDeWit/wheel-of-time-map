// Roughly which day it is at every chapter, for the timeline. Pure.
// The books count days, and hardly ever name one. So a few dates here are theirs, a few come from the chronologies that
// readers have worked out, and all the others are our estimates. Each says which. Between two of them the chapters are
// spread evenly. What is told side by side can be weeks apart, so never work out a journey's length from this.
// The New Era's years are laid over our own calendar: the first day of 1000 NE is a first of January.
import { ALL, bookAt, chapterAt, CHAPTERS, type Told, type When } from './when';

/** Who says so: the book itself, readers' chronologies, or nobody but us. */
export type Word = 'book' | 'readers' | 'estimate';
/** Days since the first of January, 1000 NE. */
export type Day = number;
export const dayIn = (year: number, month: number, day: number): Day => (Date.UTC(1000 + year, month - 1, day) - Date.UTC(2000, 0, 1)) / 864e5;

const E = 'estimate', R = 'readers', B = 'book';
type Pin = [ch: number, year: number, month: number, day: number, word: Word];
const PINS: Record<Told, Pin[]> = {
  // Bel Tine is the spring feast. The flight lasts about two months, and spring comes at the end of it.
  EotW: [[0, 998, 3, 20, E], [1, 998, 3, 20, E], [5, 998, 3, 20.8, E], [10, 998, 3, 22, E], [20, 998, 4, 1, E], [40, 998, 5, 5, E], [53, 998, 5, 25, E]],
  // The worlds of the Portal Stone swallow four months between chapters 36 and 37.
  TGH: [[0, 998, 5, 26, E], [12, 998, 6, 8, E], [36, 998, 6, 28, E], [37, 998, 10, 28, B], [41, 998, 10, 31, E], [44, 998, 11, 2, E], [50, 998, 11, 9, E]],
  TDR: [[0, 999, 2, 8, E], [7, 999, 2, 22, E], [49, 999, 5, 14, E], [56, 999, 5, 20, R]],
  TSR: [[1, 999, 5, 22, E], [24, 999, 6, 1, E], [43, 999, 6, 9, R], [53, 999, 6, 14, E], [58, 999, 6, 25, E]],
  // Siuan's road to Lugard and Salidar takes 31 to 36 days, by the book.
  TFoH: [[0, 999, 7, 2, E], [1, 999, 7, 4, E], [11, 999, 7, 22, E], [26, 999, 8, 6, E], [33, 999, 8, 28, E], [47, 999, 9, 3, E], [56, 999, 9, 20, E]],
  // "Less than a month" before the Feast of Lights in chapter 38, and the feast itself in 53 and 54: the last day of the year.
  LoC: [[0, 999, 9, 28, E], [22, 999, 10, 28, E], [38, 999, 12, 3, E], [49, 999, 12, 9, E], [50, 999, 12, 19, E], [53, 999, 12, 31, B], [54, 999, 12, 31.4, B], [56, 999, 12, 31.9, E]],
  // High Chasaline in the first chapter, Swovan Night in the 21st, the Festival of Birds in the 29th.
  ACoS: [[0, 1000, 1, 1.5, E], [1, 1000, 1, 2, B], [21, 1000, 1, 3, B], [29, 1000, 1, 11, B], [41, 1000, 1, 12, E]],
  // The morning after that festival in chapter 1, and the Feast of Abram in chapter 17.
  TPoD: [[0, 1000, 1, 12, E], [1, 1000, 1, 12.2, B], [17, 1000, 1, 26, B], [24, 1000, 2, 4, E], [31, 1000, 2, 14, E]],
  WH: [[0, 1000, 2, 14, E], [35, 1000, 3, 5, E]],
  // Much of it is told over the same days as the end of the book before.
  CoT: [[0, 1000, 3, 5, E], [31, 1000, 3, 20, E]],
  KoD: [[0, 1000, 3, 21, E], [30, 1000, 4, 14, E], [38, 1000, 4, 24, E]],
  TGS: [[0, 1000, 4, 26, E], [45, 1000, 6, 1, R], [51, 1000, 6, 3, E]],
  ToM: [[0, 1000, 6, 3, E], [58, 1000, 6, 29, E]],
  AMoL: [[0, 1000, 6, 30, E], [23, 1000, 7, 11, R], [50, 1000, 7, 22, E]],
};
const pinned = (book: Told) => PINS[book].map(([ch, y, m, d, word]) => ({ ch, day: dayIn(y, m, Math.floor(d)) + (d % 1), word }));

function reckon(when: When): Day {
  const pins = pinned(bookAt(when)), ch = chapterAt(when), next = pins.findIndex((p) => p.ch >= ch);
  if (next <= 0) return pins[next < 0 ? pins.length - 1 : 0].day;
  const a = pins[next - 1], b = pins[next];
  return a.day + ((ch - a.ch) / (b.ch - a.ch)) * (b.day - a.day);
}
const DAYS = new Map(ALL.map((w) => [w, reckon(w)]));
export const dayOf = (when: When): Day => DAYS.get(when) ?? reckon(when);
/** Who says what day it is at a date. */
export const wordOn = (when: When): Word => pinned(bookAt(when)).find((p) => p.ch === chapterAt(when))?.word ?? 'estimate';
export const FIRST_DAY = dayOf(ALL[0]), LAST_DAY = dayOf(ALL[ALL.length - 1]);
/** The date up to `limit` whose day is nearest. */
export function nearest(day: Day, limit: When): When {
  let best = ALL[0], off = Infinity;
  for (const w of ALL) { if (w > limit) break; const d = Math.abs(dayOf(w) - day); if (d < off) { off = d; best = w; } }
  return best;
}

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
/** When each season begins, from the first day of the story to the last. The year is that of its first day. */
export const SEASONS: readonly { day: Day; name: Season; year: number }[] = [998, 999, 1000].flatMap((year) =>
  ([[3, 20, 'Spring'], [6, 21, 'Summer'], [9, 22, 'Autumn'], [12, 21, 'Winter']] as const).map(([m, d, name]) => ({ day: dayIn(year, m, d), name, year })));
/** "Late spring, 998 NE": as near as anybody can say it. */
export function seasonAt(day: Day): string {
  const s = SEASONS.filter((x) => x.day <= day + 0.01).at(-1) ?? SEASONS[0], part = (day - s.day) / 92;
  return `${part < 1 / 3 ? 'Early ' : part < 2 / 3 ? 'Mid-' : 'Late '}${s.name.toLowerCase()}, ${new Date(Date.UTC(2000, 0, 1) + day * 864e5).getUTCFullYear() - 1000} NE`;
}
/** The chapters whose day a book tells, for the docs and for anyone who checks them. */
export const TOLD_DAYS: readonly When[] = ALL.filter((w) => wordOn(w) === 'book' && chapterAt(w) <= CHAPTERS[bookAt(w)]);
