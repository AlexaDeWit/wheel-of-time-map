import { expect, it } from 'vitest';
import { dayOf, nearest } from '../../story/calendar';
import { ALL, at, endOf, START, TOLD } from '../../story/when';
import { books, dayAt, names, reach, threads, xOf } from './loom';

const WIDE = { gap: 20, push: 130, tail: 56, weight: 3 }, MIDDLE = { gap: 22, push: 60, tail: 64, weight: 2 }, PHONE = { gap: 18, push: 90, tail: 32, weight: 1 };
it('gives every open chapter a thread, and a shut one none', () => {
  const count = (limit: number) => threads(limit, 1000, 30).join('').split('M').length - 1;
  expect(count(endOf('AMoL'))).toBe(ALL.length);
  expect(count(endOf('EotW'))).toBe(53);
  expect(count(START)).toBe(1);
});
it('goes from a day to its spot and back', () => {
  const when = at('TSR', 24), x = xOf(dayOf(when), 1000);
  expect(nearest(dayAt(x, 1000), endOf('AMoL'))).toBe(when);
  expect(reach(START, 1000)).toBeGreaterThan(0);
  expect(reach(endOf('AMoL'), 1000)).toBe(1000);
});
it('numbers the open books alone', () => {
  expect(books(START, 1000)).toEqual([]);
  expect(books(endOf('TDR'), 1000).map((b) => b.number)).toEqual([1, 2, 3]);
});
it('keeps names apart, near their day and inside the band, whatever is open', () => {
  for (const [width, room] of [[1000, WIDE], [470, MIDDLE], [350, PHONE]] as const) for (const book of TOLD) {
    const list = names(endOf(book), width, room);
    expect(list.length, book).toBeGreaterThan(0);
    list.forEach((n, i) => {
      expect(n.moment.when).toBeLessThanOrEqual(endOf(book));
      expect(n.at).toBeGreaterThanOrEqual(0);
      expect(n.at).toBeLessThanOrEqual(width - room.tail + 0.1);
      expect(Math.abs(n.at - n.x)).toBeLessThanOrEqual(room.push + 0.2);
      if (i) expect(n.at - list[i - 1].at).toBeGreaterThanOrEqual(room.gap - 0.2);
    });
  }
  expect(names(START, 1000, WIDE)).toEqual([]);
});
