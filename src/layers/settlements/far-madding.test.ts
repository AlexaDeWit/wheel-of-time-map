import { beforeAll, expect, it } from 'vitest';
import given from '../../../world/skeleton/places.json';
import cities from '../../../world/cities.json';
import type { Place } from '../../contracts';
import { hillsOf, riseFt } from '../../core/hills';
import { bridgesOfIsle, wallOf } from '../../core/isles';
import { inRing } from './grown';
import { WIDE } from './far-madding';
import { planTown, type Town } from './plan';
import { radiusFt } from './size';

// The lake as the town's survey sees it: the island, and the end of the spit that the northern road comes in on.
const place = (given as unknown as Place[]).find((p) => p.id === 'far-madding')!, R = radiusFt(place), { gates } = wallOf('far-madding')!;
const blocked = (x: number, z: number) => Math.hypot(x / 1.05, z) > 9100 && !(z < -12_720 && Math.abs(x) < 1250);
let town: Town;
beforeAll(() => { town = planTown(place, { roads: gates, blocked }); }, 60_000);
const named = (id: string) => town.named!.filter((p) => p.id === id);
const inCity = () => town.homes.filter((h) => Math.hypot(h.x, h.z) < R * 1.1), village = () => town.homes.filter((h) => Math.hypot(h.x, h.z) > R * 1.1);

it('has Savion Amhara three quarters of a mile from the Tear Gate, with her left hand towards it', () => {
  const [savion] = named('savion-amhara-statue'), gate = named('far-madding-gate').find((g) => g.x > 1000)!;
  expect(Math.hypot(gate.x - savion.x, gate.z - savion.z)).toBeGreaterThan(4300); expect(Math.hypot(gate.x - savion.x, gate.z - savion.z)).toBeLessThan(4700);
  const hand = Math.atan2(2.2, 2.3) + savion.turn; // from her shoulder to her finger in the model: see civic-parts.ts
  expect(Math.cos(hand - Math.atan2(gate.z - savion.z, gate.x - savion.x))).toBeGreaterThan(0.998);
});
it('has three markets for strangers, each on the straight street in from a gate', () => {
  const [plaza, ...markets] = town.markets!;
  expect(inRing(plaza.ring, 0, 0)).toBe(true); expect(markets).toHaveLength(3);
  for (const [i, g] of gates.entries()) {
    const at = [0.46, 0.52, 0.6].some((r) => inRing(markets[i].ring, r * R * Math.cos(g), r * R * Math.sin(g)));
    expect(at, `market ${i}`).toBe(true);
    const own = town.streets.filter((s) => s.width === WIDE && s.pts.every(([x, z]) => Math.abs(x * Math.sin(g) - z * Math.cos(g)) < 1 && x * Math.cos(g) + z * Math.sin(g) > 0));
    expect(own.some((s) => s.open) && own.some((s) => !s.open), `both halves of street ${i}`).toBe(true);
  }
  for (const [i, id] of ['einion-avharin-statue', 'savion-amhara-statue'].entries()) { const [{ x, z }] = named(id); expect(inRing(markets[i].ring, x, z), id).toBe(true); }
});
it('has a row of trees down the middle of its great streets and no garden', () => {
  const trees = town.parts.filter((p) => p.shape.startsWith('tree-'));
  expect(trees.length).toBeGreaterThan(150);
  for (const t of trees) expect(Math.min(...gates.map((g) => Math.abs(t.x * Math.sin(g) - t.z * Math.cos(g))))).toBeLessThan(1);
  expect(town.beds).toBe(false); expect(town.alleys).toBe(true);
});
it('is as crowded as its people say', () => {
  const houses = inCity().reduce((n, h) => n + h.count, 0), people = cities['far-madding'].people / houses;
  expect(people).toBeGreaterThan(2.8); expect(people).toBeLessThan(5);
  // Out to the wall on every side, and not only in the middle.
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; expect(inCity().filter((h) => Math.hypot(h.x - 7000 * Math.cos(a), h.z - 7000 * Math.sin(a)) < 700).length, `${k}`).toBeGreaterThan(80); }
});
it('has palaces large and small in a row on the Heights, over the bluff', () => {
  const hills = hillsOf('far-madding'), row = ['barsalla-palace', 'great-palace-far-madding', 'small-palace-far-madding'].flatMap(named);
  expect(row).toHaveLength(7);
  for (const p of row) {
    expect(riseFt(hills, p.x, p.z), p.id).toBeGreaterThan(48);
    const back = Math.hypot(p.x, p.z) + p.d / 2; expect(back).toBeLessThan(8610);
    expect(riseFt(hills, (p.x * 8700) / Math.hypot(p.x, p.z), (p.z * 8700) / Math.hypot(p.x, p.z)), 'below the bluff').toBe(0);
  }
  expect(inCity().filter((h) => h.x > 8590 && Math.abs(h.z) < 1500)).toEqual([]);
});
it('has a village at the end of the Caemlyn bridge, on the other side of the road from the fort', () => {
  const end = bridgesOfIsle('far-madding')[0], from = end.z - end.longFt / 2;
  expect(village().length).toBeGreaterThan(40);
  for (const h of village()) { expect(h.x).toBeGreaterThan(40); expect(h.z).toBeLessThan(from); expect(blocked(h.x, h.z)).toBe(false); expect(h.house).toBe('far-madding-village-house'); }
});
