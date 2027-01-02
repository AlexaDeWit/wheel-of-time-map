import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import places from '../../../world/skeleton/places.json';
import { at, type When } from '../../story/when';
import { standing } from './dress';
import { planTown } from './plan';

const lay = (id: string, now: When) => planTown(places.find((p) => p.id === id) as unknown as Place, { roads: [0.3, 2, 4], blocked: () => false, now });
const wall = (id: string, now: When) => lay(id, now).parts.filter((p) => /^(curtain|rampart)$/.test(p.shape) && p.up === 0), long = (parts: ReturnType<typeof wall>) => parts.reduce((s, p) => s + p.w, 0);

it.each([['maradon', at('ToM', 24), at('ToM', 28), 130], ['caemlyn', at('ToM', 'epilogue'), at('AMoL', 1), 60]] as const)('opens one hole in the wall of %s, and nothing else about it', (id, before, after, feet) => {
  const whole = wall(id, before), blown = wall(id, after);
  expect(long(whole) - long(blown)).toBeCloseTo(feet, 0);
  expect(blown.length - whole.length).toBe(3);
  expect(lay(id, after).parts.filter((p) => p.shape === 'common:rubble').length).toBeGreaterThan(10);
});
it('spreads huts round Samara once the Prophet is there, and moves no house in the town', () => {
  const before = lay('samara', at('TFoH', 30)).homes, after = lay('samara', at('TFoH', 33)).homes, huts = after.filter((h) => h.house === 'samara-hut');
  expect(huts.length).toBeGreaterThan(300);
  expect(after.slice(0, before.length)).toEqual(before);
  for (const side of [0, 1, 2, 3]) expect(huts.filter((h) => Math.floor(((Math.atan2(h.z, h.x) + Math.PI) / Math.PI) * 1.999) === side).length).toBeGreaterThan(30);
});
it('changes the banner over the Fortress of the Light when the Seanchan take it', () => {
  const flags = (now?: When) => [...new Set(standing('fortress-of-the-light', now).flatMap((p) => /banner-(?:hung-)?(children|seanchan)/.exec(p.shape)?.[1] ?? []))];
  expect(flags()).toEqual(['children']);
  expect(flags(at('ACoS', 26))).not.toContain('children');
});
