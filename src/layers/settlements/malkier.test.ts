import { expect, it } from 'vitest';
import geometryJson from '../../../world/skeleton/geometry.json';
import placesJson from '../../../world/skeleton/places.json';
import regionsJson from '../../../world/skeleton/regions.json';
import type { Place } from '../../contracts';
import { ISLAND, TOWERS } from './malkier';
import { planTown, type P2, type Setting } from './plan';
import { radiusFt } from './size';
import { within } from './site';

const place = (placesJson as unknown as Place[]).find((p) => p.id === 'seven-towers')!;
const regions = JSON.stringify(regionsJson).includes('"lake"') ? regionsJson : geometryJson;
type Region = { type: string; rings: P2[][] };
const lakes = (Object.values(regions).flat(1) as Region[]).filter((r) => r?.type === 'lake').flatMap((r) => r.rings)
  .map((ring) => ring.map(([x, y]): P2 => [(x - place.pos[0]) * 6000, (place.pos[1] - y) * 6000])).filter((r) => r.some(([x, z]) => Math.hypot(x, z) < 12000));
const wet = (x: number, z: number) => lakes.some((l) => within(l, x, z));
const set: Setting = { roads: [], blocked: wet }, t = planTown(place, set);

it('the seven towers stand broken on dry ground, each on a hill of its own stone, with lakes round them', () => {
  expect(lakes.length).toBeGreaterThan(18);
  expect(TOWERS.length).toBe(7);
  for (const { at: [x, z], hill } of TOWERS) {
    for (let a = 0; a < 6.3; a += 0.2) expect(wet(x + hill * 0.5 * Math.cos(a), z + hill * 0.5 * Math.sin(a))).toBe(false);
    const near = (s: string) => t.parts.filter((p) => p.shape.endsWith(s) && Math.hypot(p.x - x, p.z - z) < 30).length;
    expect(near('terrace-scree')).toBe(1); expect(near('terrace-stump')).toBe(1);
  }
  expect(wet(...ISLAND)).toBe(true);
});
it('of the houses only walls are left, none of them in a lake, and the same each time', () => {
  const walls = t.parts.filter((p) => p.shape.includes('husk'));
  expect(walls.length).toBeGreaterThan(900);
  expect(t.parts.length).toBeLessThan(16000);
  for (const p of walls) { expect(wet(p.x, p.z)).toBe(false); expect(Math.hypot(p.x, p.z)).toBeLessThan(radiusFt(place) * 1.1); }
  expect(JSON.stringify(planTown(place, set).parts)).toBe(JSON.stringify(t.parts));
});
