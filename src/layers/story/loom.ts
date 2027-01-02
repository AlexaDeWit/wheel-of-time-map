// Where everything lies on the timeline: one thread for each chapter at its day, and the names of the great moments above
// them, pushed apart where the days crowd. Pure.
import { dayOf, FIRST_DAY, LAST_DAY, SEASONS, type Day } from '../../story/calendar';
import { momentsUpTo, type Moment } from '../../story/moments';
import { ALL, bookAt, START, TOLD, type When } from '../../story/when';

/** How much room the names have, in pixels. */
export interface Room {
  /** From one name to the next. */
  gap: number;
  /** How far a name may stand from its day. */
  push: number;
  /** What the last name needs beyond its foot, as they lean to the right. */
  tail: number;
  /** Names of more weight than this stay away. */
  weight: number;
}
const LEAST = 8; // of the band, so that the first morning can be seen
const r = (v: number) => Math.round(v * 10) / 10;

/** Where a day lies on a band of this width. */
export const xOf = (day: Day, width: number) => ((day - FIRST_DAY) / (LAST_DAY - FIRST_DAY)) * width;
export const dayAt = (x: number, width: number): Day => FIRST_DAY + (x / width) * (LAST_DAY - FIRST_DAY);
/** How far the open books reach. The gate stands here. */
export const reach = (limit: When, width: number) => Math.max(LEAST, xOf(dayOf(limit), width));

/** Two paths, for every other book, so that one can tell where one ends. */
export function threads(limit: When, width: number, height: number): [string, string] {
  const open = ALL.filter((w) => w <= limit);
  return [0, 1].map((odd) => open.filter((w) => TOLD.indexOf(bookAt(w)) % 2 === odd).map((w) => `M${r(xOf(dayOf(w), width))} 0V${height}`).join('')) as [string, string];
}
export function books(limit: When, width: number) {
  if (limit === START) return [];
  const firsts = TOLD.slice(0, TOLD.indexOf(bookAt(limit)) + 1).map((b) => xOf(dayOf(ALL.find((w) => bookAt(w) === b)!), width));
  return firsts.map((x, i) => ({ number: i + 1, x: r(x), wide: r((firsts[i + 1] ?? reach(limit, width)) - x) }));
}
export const seasons = (width: number) => SEASONS.filter((s) => s.day < LAST_DAY - 2).map((s, i, all) => ({ ...s, x: r(xOf(Math.max(s.day, FIRST_DAY), width)), wide: r(xOf(all[i + 1]?.day ?? LAST_DAY, width) - xOf(s.day, width)) }));

export interface Name { moment: Moment; /** Its day. */ x: number; /** Where its name stands. */ at: number }
/** The names that fit, the weightiest first, none of them on another or too far from its day. */
export function names(limit: When, width: number, { gap, push, tail, weight }: Room): Name[] {
  const right = width - tail, x = (m: Moment) => xOf(m.day, width);
  const spread = (list: Moment[]): Name[] | null => {
    const at = list.map(x);
    for (let k = 0; k < 80; k++) for (let i = 1; i < at.length; i++) { const miss = gap - (at[i] - at[i - 1]); if (miss > 0) { at[i] += miss / 2; at[i - 1] -= miss / 2; } }
    for (let i = 0, left = 0; i < at.length; i++) { at[i] = Math.max(at[i], left); left = at[i] + gap; }
    for (let i = at.length - 1, edge = right; i >= 0; i--) { at[i] = Math.min(at[i], edge); edge = at[i] - gap; }
    return at.some((a, i) => a < -0.01 || Math.abs(a - x(list[i])) > push) ? null : list.map((moment, i) => ({ moment, x: r(x(moment)), at: r(at[i]) }));
  };
  const wanted = momentsUpTo(limit).filter((m) => m.weight <= weight).sort((a, b) => a.weight - b.weight || a.when - b.when);
  let shown: Moment[] = [], best: Name[] = [];
  for (const m of wanted) {
    const more = [...shown, m].sort((a, b) => a.when - b.when), fits = spread(more);
    if (fits) { shown = more; best = fits; }
  }
  return best;
}
