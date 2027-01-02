import { expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { closeUp, floorOf } from './close';
import { allKits } from '../../kits/found';
import { raiseBuilding } from '../../kits/plots';
import { dressOf, standing } from './dress';
import { kits, type Culture } from './kits';
import { planTown } from './plan';

const place = (culture: string, type: string, id = `${culture}-${type}`): Place => ({
  id, name: id, aliases: [], type, region: null, pos: [0, 0], posErr: 0, elevFt: 0, area: 'a', importance: 4,
  status: 'inhabited', culture, look: '', terrain: '', confidence: 'medium', stated: true, src: [], fills: [],
});
const lay = (p: Place) => planTown(p, { roads: [0, 2.5], blocked: () => false });
/** Some of a town's houses as they stand near by. */
function near(town: ReturnType<typeof lay>) {
  const steps = closeUp(town, town.homes.filter((_, i) => i % Math.ceil(town.homes.length / 50) === 0), floorOf([]), { x0: -1e5, z0: -1e5, x1: 1e5, z1: 1e5 }, []);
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
it.each([['baerlon', 'town'], ['caemlyn', 'city']])('leaves the Dragon’s Fang off the doors, as it is there for only a while: %s', (id, type) => {
  expect(near(lay(place('andoran', type, id))).filter((p) => p.shape === 'common:dragons-fang')).toEqual([]);
}, 30_000);
it('leaves it off the inn too, though the inn’s own recipe has it', () => {
  const inn = allKits.flatMap((kit) => kit.buildings.filter((b) => b.id === 'winespring-inn').map((b) => raiseBuilding(kit, b)))[0], marked = (parts: { shape: string }[]) => parts.some((p) => p.shape === 'common:dragons-fang');
  expect(marked(inn)).toBe(true);
  expect(marked(standing('winespring-inn'))).toBe(false);
});
