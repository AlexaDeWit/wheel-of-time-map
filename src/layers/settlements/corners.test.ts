// That the houses marked as corners stand at one, with nothing between their side and the street.
import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { Taken, toRing } from './grown';
import { off, planTown } from './plan';

const place = (id: string, type: Place['type'], culture: string) => ({ id, name: id, type, culture, region: null, pos: [0, 0], importance: 2, status: 'inhabited' }) as unknown as Place;
it.each([['baerlon', 'town', 'andoran'], ['lugard', 'city', 'murandian'], ['samara', 'town', 'ghealdanin']] as const)('finds the corner houses of %s', (id, type, culture) => {
  const town = planTown(place(id, type, culture), { roads: [0.3, 2, 4], blocked: () => false }), all = town.homes.filter((h) => h.corner), taken = new Taken();
  expect(all.length / town.homes.length).toBeGreaterThan(0.1);
  expect(all.length / town.homes.length).toBeLessThan(0.6);
  const ground = (h: (typeof all)[number]) => { const v = (h.d - h.deep) / 2; return { x: h.x - v * Math.sin(h.turn), z: h.z + v * Math.cos(h.turn), turn: h.turn, w: h.w, d: h.deep }; };
  for (const h of town.homes) { const g = ground(h); taken.take(Taken.box({ ...g, w: g.w - 2, d: g.d - 2 })); }
  const shut: string[] = [];
  for (const h of all.slice(0, 400)) for (const [bit, side] of [[1, -1], [2, 1]] as const) if (h.corner! & bit) {
    const g = ground(h), at = (by: number) => ({ x: g.x + side * (h.w / 2 + by) * Math.cos(h.turn), z: g.z + side * (h.w / 2 + by) * Math.sin(h.turn) }), p = at(0);
    const way = Math.min(...town.streets.flatMap((s) => s.pts.slice(1).map((b, i) => off(p.x, p.z, s.pts[i], b) - s.width / 2)), ...(town.markets ?? []).map((m) => toRing(m.ring, p.x, p.z)));
    expect(way, `${h.x | 0} ${h.z | 0}`).toBeLessThan(20);
    if (!taken.free(Taken.box({ ...at(4), turn: h.turn, w: 3, d: 6 }))) shut.push(`${h.x | 0} ${h.z | 0}`);
  }
  expect(shut.length / Math.min(400, all.length), shut.slice(0, 5).join(', ')).toBeLessThan(0.02);
});
it('leaves the sides of Far Madding bare, for its alleys run between walls without windows (WH 22, 33)', () => {
  expect(planTown(place('far-madding', 'city', 'far-madding'), { roads: [0.3, 2, 4], blocked: () => false }).homes.filter((h) => h.corner)).toEqual([]);
});
