import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { closeUp, floorOf } from './close';
import { at } from '../../story/when';
import { kitOf } from '../../kits/found';
import { dressOf, lookOf, standing } from './dress';
import { kits, type Culture } from './kits';
import { planTown } from './plan';

const place = (culture: string, type: string, id = `${culture}-${type}`): Place => ({
  id, name: id, aliases: [], type, region: null, pos: [0, 0], posErr: 0, elevFt: 0, area: 'a', importance: 4,
  status: 'inhabited', culture, look: '', terrain: '', confidence: 'medium', stated: true, src: [], fills: [],
});
const lay = (p: Place, now?: number) => planTown(p, { roads: [0, 2.5], blocked: () => false, now });
/** Some of a town's houses as they stand near by. */
function near(town: ReturnType<typeof lay>, some = 50) {
  const steps = closeUp(town, town.homes.filter((_, i) => i % Math.ceil(town.homes.length / some) === 0), floorOf([]), { x0: -1e5, z0: -1e5, x1: 1e5, z1: 1e5 });
  for (;;) { const s = steps.next(); if (s.done) return s.value.filter((p) => p.root); }
}
const PEOPLES = (Object.keys(kits) as Culture[]).filter((c) => dressOf(place(c, 'village')));

it('has houses for most peoples of the Westlands', () => expect(PEOPLES.length).toBeGreaterThan(17));
it.each(PEOPLES.flatMap((c) => ['city', 'town', 'village'].map((t) => [c, t])))('raises sound houses for %s, %s', (culture, type) => {
  const town = lay(place(culture, type)), parts = near(town);
  expect(town.homes.every((h) => h.dress)).toBe(true);
  expect(parts.length).toBeGreaterThan(200);
  const broken = parts.filter((p) => ![p.x, p.z, p.w, p.h, p.d, p.up, p.shade].every(Number.isFinite) || Math.min(p.w, p.h, p.d) <= 0);
  expect(broken.map((p) => p.shape)).toEqual([]);
});
it('takes the materials the books give one town', () => {
  const bodies = new Set(lay(place('andoran', 'town', 'whitebridge')).homes.map((h) => h.body));
  expect(bodies.size).toBeGreaterThan(0);
  expect(bodies).not.toContain('whitestone');
});
it.each([['baerlon', 'town', at('EotW', 13)], ['caemlyn', 'city', at('EotW', 39)]] as const)('scrawls the Dragon’s Fang on a few doors, while the books tell of it: %s', (id, type, when) => {
  const marks = (now?: number) => {
    const town = lay(place('andoran', type, id), now), parts = near(town, 600);
    return { n: parts.filter((p) => p.shape === 'common:dragons-fang').length, houses: parts.filter((p) => p.shape === 'body').length };
  };
  const during = marks(when);
  expect(marks().n).toBe(0);
  expect(during.n).toBeGreaterThan(0);
  expect(during.n).toBeLessThan(during.houses / 8);
}, 60_000);
it('opens with a clean door at the inn, which is marked the morning after Winternight', () => {
  const marked = (now?: number) => standing('winespring-inn', now).some((p) => p.shape === 'common:dragons-fang');
  expect([undefined, at('EotW', 7), at('EotW', 20)].map(marked)).toEqual([false, true, false]);
});
it('burns half of Emond’s Field and moves nothing else', () => {
  const homes = (now?: number) => lay(place('two-rivers', 'village', 'emonds-field'), now).homes, before = homes(), after = homes(at('EotW', 7)), lost = after.filter((h) => h.was).length;
  expect(after.map((h) => [h.x, h.z])).toEqual(before.map((h) => [h.x, h.z]));
  expect(before.some((h) => h.was)).toBe(false);
  expect(lost / after.length).toBeGreaterThan(0.3);
  expect(lost / after.length).toBeLessThan(0.7);
  const parts = near(lay(place('two-rivers', 'village', 'emonds-field'), at('EotW', 7)), 600);
  expect(parts.every((p) => [p.x, p.z, p.w, p.h, p.d, p.up, p.shade].every(Number.isFinite))).toBe(true);
});
it.each(PEOPLES)('the plain houses among those of %s are of the same stuff', (people) => {
  const d = dressOf(place(people, 'town'))!, { body, roof, pitch } = lookOf(d), own = kitOf(d.kit)!.houses;
  for (const m of body!) expect(own.some((h) => h.bodies.includes(m)), m).toBe(true);
  for (const m of roof!) expect(own.some((h) => h.roofs.includes(m)), m).toBe(true);
  if (pitch) { expect(pitch).toBeGreaterThanOrEqual(Math.min(...own.map((h) => (h.pitch ?? [0.72])[0]))); expect(pitch).toBeLessThanOrEqual(Math.max(...own.map((h) => (h.pitch ?? [0, 0.88])[1]))); }
});
it('leaves no smith at work in a town that has emptied, and no hall on posts where the fire has been', () => {
  const town = (when: Parameters<typeof at>) => lay(place('saldaean', 'city', 'maradon'), at(...when)), emptied = town(['ToM', 20]), whole = lay(place('saldaean', 'city', 'maradon'));
  expect(whole.homes.some((h) => h.trade)).toBe(true);
  for (const t of [emptied, town(['ToM', 57])]) if (t.empty) expect(t.homes.some((h) => h.trade)).toBe(false);
  expect(town(['ToM', 57]).empty).toBe(true);
  expect(town(['ToM', 57]).homes.some((h) => h.was && h.hall)).toBe(false);
});
