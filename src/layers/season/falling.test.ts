import { expect, it } from 'vitest';
import { roundCamera, shower } from './falling';

it('starts with a shower, and lets up now and then without a jump', () => {
  expect(shower(0)).toBe(1);
  const all = Array.from({ length: 6000 }, (_, i) => shower(i / 10));
  expect(Math.min(...all)).toBe(0);
  expect(all.filter((v) => v > 0.5).length / all.length).toBeGreaterThan(0.6);
  for (let i = 1; i < all.length; i++) expect(Math.abs(all[i] - all[i - 1])).toBeLessThan(0.01);
});
it('is not seen from above the clouds, nor at speed', () => {
  expect(roundCamera(0.01, 30)).toBe(1);
  expect(roundCamera(2, 30)).toBe(0);
  expect(roundCamera(0.01, 2000)).toBe(0);
});
