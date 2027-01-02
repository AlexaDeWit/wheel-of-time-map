import { expect, it } from 'vitest';
import { bridgesOn, HIGH, levels } from './causeways';

it('breaks a causeway with bridges that stand apart, and away from its ends', () => {
  const all = bridgesOn('causeway-of-northern-star', 800);
  expect(all.length).toBeGreaterThan(25);
  expect(all[0]).toBeGreaterThan(4);
  expect(all.at(-1)!).toBeLessThan(796);
  all.slice(1).forEach((b, i) => expect(b - all[i]).toBeGreaterThan(10));
});
it('keeps the road above the ground, and brings it down to the land at both ends', () => {
  const ground = [10, 10, 10, 12, 30, 12, 10, 10, 10, 10, 10, 10, 10], ft = levels(ground, 0, 10);
  expect(ft).toHaveLength(11);
  expect(ft[0]).toBe(10);
  expect(ft[10]).toBe(10);
  ft.forEach((y, i) => expect(y).toBeGreaterThanOrEqual(ground[i + 1]));
  expect(ft[5] - ground[6]).toBeGreaterThanOrEqual(HIGH);
  // A mile of it ends where the next begins.
  expect(levels(ground.slice(0, 8), 0, 10).at(-1)).toBe(levels(ground.slice(5), 5, 10)[0]);
});
