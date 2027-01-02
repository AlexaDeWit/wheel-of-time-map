import { expect, it } from 'vitest';
import places from '../../world/skeleton/places.json';
import { dayIn, dayOf, FIRST_DAY, LAST_DAY, nearest, seasonAt, wordOn } from './calendar';
import { MOMENTS, momentsUpTo } from './moments';
import { ALL, at, bookAt, endOf, START } from './when';

it('never lets a day pass before the one that is told ahead of it', () => {
  ALL.forEach((w, i) => { if (i) expect(dayOf(w), `${bookAt(w)} ${w % 1000}`).toBeGreaterThanOrEqual(dayOf(ALL[i - 1])); });
});
it('keeps the days that the books give', () => {
  expect(Math.floor(dayOf(at('LoC', 53)))).toBe(dayIn(999, 12, 31)); // the Feast of Lights, on the last day of the year
  expect(dayOf(at('ACoS', 21)) - dayOf(at('ACoS', 1))).toBe(1); // High Chasaline, and Swovan Night the day after
  expect(Math.floor(dayOf(at('TPoD', 1))) - dayOf(at('ACoS', 29))).toBe(1); // the morning after the Festival of Birds
  expect(dayOf(at('TGH', 37)) - dayOf(at('TGH', 36))).toBeGreaterThan(115); // four months
  expect([wordOn(at('TPoD', 17)), wordOn(at('TGS', 45)), wordOn(at('TSR', 30))]).toEqual(['book', 'readers', 'estimate']);
});
it('names the season', () => {
  expect(seasonAt(FIRST_DAY)).toBe('Early spring, 998 NE');
  expect(seasonAt(dayOf(at('LoC', 53)))).toBe('Early winter, 999 NE');
  expect(seasonAt(dayOf(at('ACoS', 1)))).toBe('Early winter, 1000 NE');
  expect(seasonAt(LAST_DAY)).toBe('Mid-summer, 1000 NE');
});
it('finds the date for a day, and never one that is still shut', () => {
  expect(nearest(dayOf(at('TSR', 24)), endOf('AMoL'))).toBe(at('TSR', 24));
  expect(nearest(LAST_DAY, endOf('TGH'))).toBe(endOf('TGH'));
  expect(nearest(LAST_DAY, START)).toBe(START);
});
it('puts every great moment at a place on the map, in order, and keeps those of shut books back', () => {
  const ids = new Set((places as { id: string }[]).map((p) => p.id));
  for (const m of MOMENTS) expect(ids.has(m.place), m.place).toBe(true);
  MOMENTS.forEach((m, i) => { if (i) expect(m.when).toBeGreaterThan(MOMENTS[i - 1].when); });
  expect(momentsUpTo(START)).toEqual([]);
  expect(momentsUpTo(endOf('EotW')).every((m) => bookAt(m.when) === 'EotW')).toBe(true);
});
