import { afterEach, expect, it } from 'vitest';
import { bound, fromThere } from './bound';

afterEach(() => { bound.to = null; });
it('measures from the end of a trip, the short way round the world', () => {
  expect(fromThere([0, 0], 0, 22_000)).toBe(Infinity);
  bound.to = { pos: [10_990, 0], up: 5 };
  expect(fromThere([-10_998, 0], 0, 22_000)).toBeCloseTo(13, 9);
  expect(fromThere([10_990, 3], 1, 22_000)).toBe(5);
});
