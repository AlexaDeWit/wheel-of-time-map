import { expect, it } from 'vitest';
import { fromBelow, lightningAt } from './thunder';

const strikes = (thunder: number, rain: number) => {
  const all: { t: number; sort: string }[] = [];
  let before = 0;
  for (let t = 0; t < 7000; t += 1 / 30) { const { light, sort } = lightningAt(t, thunder, rain); expect(light).toBeLessThanOrEqual(1); if (light && !before) all.push({ t, sort }); before = light; }
  return all;
};
it('never flickers: whatever the weather, flashes are seconds apart', () => {
  const all = strikes(1, 1);
  expect(all.length).toBeGreaterThan(600);
  for (let i = 1; i < all.length; i++) expect(all[i].t - all[i - 1].t).toBeGreaterThan(3);
});
it('keeps to the clouds when no rain falls, and never comes in fair weather', () => {
  const share = (all: { sort: string }[]) => all.filter((s) => s.sort === 'down').length / all.length;
  expect(share(strikes(1, 0))).toBeLessThan(0.12);
  expect(share(strikes(1, 1))).toBeGreaterThan(0.45);
  expect(strikes(0, 1)).toEqual([]);
  expect(strikes(0.25, 0).length).toBeLessThan(strikes(0.75, 0).length);
});
it('is not seen from above the clouds', () => { expect(fromBelow(0.2)).toBe(1); expect(fromBelow(6)).toBe(0); });
