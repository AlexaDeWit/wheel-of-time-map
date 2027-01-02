import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import { at } from '../../story/when';
import { bareFt } from './lived';
import { LONE } from './lone-places';
import { planTown, type Setting } from './plan';
import { isDrawn, isTown, radiusFt } from './size';

const places = placesJson as unknown as Place[], open: Setting = { roads: [], blocked: () => false };
const plan = (id: string, set = open) => planTown(places.find((p) => p.id === id)!, set);

it.each(Object.keys(LONE))('%s stands on the map, where its building says that it belongs', (id) => {
  const place = places.find((p) => p.id === id)!;
  expect(place).toBeDefined();
  expect(isTown(place) && isDrawn(place)).toBe(true);
  for (const [b] of LONE[id].stands) if (b !== 'waygate') expect(allKits.flatMap((k) => k.buildings).find((x) => x.id === b)?.place).toBe(id);
  if (id === 'river-kings') return;
  const t = plan(id);
  expect(t.parts.length).toBeGreaterThan(3);
  for (const p of [...t.parts, ...t.details]) expect(Math.hypot(p.x, p.z), p.shape).toBeLessThan(radiusFt(place) * 1.35);
  expect(JSON.stringify(plan(id).parts)).toBe(JSON.stringify(t.parts));
});
it('a house on a road turns its front to it, whichever side the road passes', () => {
  for (const id of Object.keys(LONE).filter((k) => LONE[k].road)) for (const side of [-1, 1]) {
    const road = LONE[id].road!, arms = [{ heading: 0, pts: [[0, side * 300], [2000, side * 300]] as [number, number][] }, { heading: Math.PI, pts: [[0, side * 300], [-2000, side * 300]] as [number, number][] }];
    const t = plan(id, { ...open, roads: [0, Math.PI], arms }), { z, r } = t.clear![0], doors = t.parts.concat(t.details as never).filter((p) => /door|entry|sign/.test(p.shape));
    expect(z).toBeCloseTo(side * (300 - road));
    expect(r).toBeLessThan(road + 120);
    expect(doors.length).toBeGreaterThan(0);
    for (const p of t.parts) expect(side * p.z, p.shape).toBeLessThan(300 - 10); // nothing on the road
  }
});
it('a home keeps its yard in the ground, and woods and fields come as near as its own clearing', () => {
  const t = plan('tellaens-manor');
  expect(t.lanes.length).toBeGreaterThan(1);
  expect(t.parts.some((p) => p.shape.endsWith('yard') || p.shape === 'strip')).toBe(false);
  expect(bareFt('tellaens-manor') + radiusFt(places.find((p) => p.id === 'tellaens-manor')!)).toBe(LONE['tellaens-manor'].open! + 100);
});
it('what stands by itself changes with the story too', () => {
  const roses = (now: number) => { const t = plan('blight-border-towers', { ...open, now: now as never }); return t.parts.filter((p) => p.shape.endsWith('creeper')).length; };
  expect([roses(at('EotW', 48)), roses(at('EotW', 53))]).toEqual([0, 3]);
  expect(plan('blight-border-towers').parts.filter((p) => p.shape.endsWith('drum-top')).length).toBe(5);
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
