import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import { LONE } from './lone-places';
import { planTown, type Setting } from './plan';
import { isDrawn, isTown, radiusFt } from './size';

const places = placesJson as unknown as Place[], open: Setting = { roads: [], blocked: () => false };
const plan = (id: string, set = open) => planTown(places.find((p) => p.id === id)!, set);

it.each(Object.keys(LONE))('%s stands on the map, where its building says that it belongs', (id) => {
  const place = places.find((p) => p.id === id)!;
  expect(place).toBeDefined();
  expect(isTown(place) && isDrawn(place)).toBe(true);
  for (const [b] of LONE[id].stands) if (b !== 'waygate' && !id.startsWith('malkier-borderfort-')) expect(allKits.flatMap((k) => k.buildings).find((x) => x.id === b)?.place).toBe(id);
  if (id === 'river-kings') return;
  const t = plan(id);
  expect(t.parts.length).toBeGreaterThan(3);
  for (const p of [...t.parts, ...t.details]) expect(Math.hypot(p.x, p.z), p.shape).toBeLessThan(radiusFt(place) * 1.35);
  expect(JSON.stringify(plan(id).parts)).toBe(JSON.stringify(t.parts));
});
it('the kings stand on both banks of a winding river for half a mile, and none in the water', () => {
  const mid = (z: number) => 260 * Math.sin(z / 900), wet = (x: number, z: number) => Math.abs(x - mid(z)) < 190;
  const robes = plan('river-kings', { roads: [], blocked: wet }).parts.filter((p) => p.shape.includes('wild-robe'));
  expect(robes.length).toBeGreaterThan(60);
  for (const p of robes) { expect(wet(p.x, p.z)).toBe(false); expect(Math.abs(p.x - mid(p.z))).toBeLessThan(330); }
  const z = robes.map((p) => p.z); expect(Math.max(...z) - Math.min(...z)).toBeGreaterThan(2400);
});
it('Shadar Logoth is a whole city behind a wall, and keeps the squares and palaces of the books', () => {
  const t = plan('shadar-logoth'), has = (x: string) => t.parts.some((p) => p.shape.endsWith(x));
  expect(t.parts.length).toBeGreaterThan(6000);
  expect(has('waygate') && has('tower-shaft')).toBe(true);
  // It opens by day, before Mashadar wakes.
  expect([...t.parts, ...t.details].some((p) => /mashadar|fog/.test(p.shape))).toBe(false);
});
