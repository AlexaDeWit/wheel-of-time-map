import { expect, it } from 'vitest';
import { ALL, at, endOf, TOLD } from '../../story/when';
import { LONG, offer, valueOf, whenAt } from './line';

it('gives every chapter a spot inside its own book', () => {
  for (const w of ALL) expect(whenAt(valueOf(w))).toBe(w);
  expect(valueOf(at('CoT', 3))).toBeGreaterThan(9 * LONG);
  expect(valueOf(at('CoT', 'epilogue'))).toBeLessThan(10 * LONG);
});
it('ends where the last open book does', () => {
  TOLD.forEach((b, i) => expect(whenAt((i + 1) * LONG - 0.01)).toBe(endOf(b)));
  expect(whenAt(TOLD.length * LONG)).toBe(endOf('AMoL'));
});
it('offers what fits the book that was pressed', () => {
  const then = (book: (typeof TOLD)[number], open: number) => offer(book, open, 'X').then;
  expect(then('EotW', 0)).toBe(1); // opens it
  expect(then('EotW', 1)).toBe(0); // closes it
  expect(then('CoT', 13)).toBe(10); // closes those after it
  expect([offer('EotW', 14, 'X').says, offer('ToM', 14, 'X').says, offer('KoD', 13, 'X').says]).toEqual(['X is open, and so are the thirteen books after it.', 'X is open, and so is the book after it.', 'X is open, and so are the two books after it.']);
  expect(then('AMoL', 13)).toBe(14);
  expect(then('TSR', 1)).toBe(4); // opens all up to it
});
