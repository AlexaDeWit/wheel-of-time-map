import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import { at } from '../../story/when';
import { dugAt } from './dig';
import { bareFt } from './lived';
import { LONE } from './lone-places';
import { isSignalTower, TOWERS, towerPlaces } from './signal-places';
import { planTown, type Setting } from './plan';
import { isDrawn, isTown, radiusFt } from './size';

const places = placesJson as unknown as Place[], open: Setting = { roads: [], blocked: () => false };
const plan = (id: string, set = open) => planTown(places.find((p) => p.id === id)!, set);

/** Camps that are not there yet when the story opens. */
const CAMPED = { 'show-sienda': at('TFoH', 13), 'show-samara': at('TFoH', 37), 'show-ebou-dar': at('WH', 15), 'show-jurador': at('CoT', 29), 'show-runnien-crossing': at('KoD', 8), 'show-maderin': at('KoD', 11), 'salidar-camp': at('LoC', 8), 'rebel-snow-camp': at('TPoD', 19), 'rebel-lake': at('TPoD', 17), 'rebel-siege-camp': at('TGS', 8), 'mist-camp': at('TDR', 1), 'bethal-camp': at('TPoD', 8), 'abila-camp': at('WH', 2), 'brytan-camp': at('CoT', 5), 'jehannah-road-camp': at('TGS', 17), 'sword-arm-camp': at('ToM', 2), 'malden-camp': at('CoT', 8) } as Record<string, number>, stood = (id: string) => plan(id, id in CAMPED ? { ...open, now: CAMPED[id] } : open);
it.each(Object.keys(LONE).filter((id) => !isSignalTower(id)))('%s stands on the map, where its building says that it belongs', (id) => {
  const place = places.find((p) => p.id === id)!;
  expect(place).toBeDefined();
  expect(isTown(place) && isDrawn(place)).toBe(true);
  for (const [b] of LONE[id].stands) if (b !== 'waygate' && !id.startsWith('malkier-borderfort-')) expect(allKits.flatMap((k) => k.buildings).find((x) => x.id === b)?.place).toBe(id);
  if (id === 'river-kings') return;
  const t = stood(id);
  expect(t.parts.length + t.details.length).toBeGreaterThan(3);
  for (const p of [...t.parts, ...t.details]) expect(Math.hypot(p.x, p.z), p.shape).toBeLessThan(radiusFt(place) * 1.35);
  expect(JSON.stringify(stood(id).parts)).toBe(JSON.stringify(t.parts));
});
it('raises a signal tower of each land, which looks along its line, and leaves it black once it has fallen', () => {
  const all = towerPlaces(() => 900);
  for (const land of ['saldaea', 'kandor', 'arafel', 'shienar'] as const) {
    const tower = TOWERS.find((t) => t.land === land && t.falls < Infinity)!, place = all.find((p) => p.id === tower.id)!;
    expect(isTown(place) && isDrawn(place)).toBe(true);
    const whole = planTown(place, { ...open, now: tower.falls - 1 }), fallen = planTown(place, { ...open, now: tower.falls }), shapes = (t: typeof whole) => [...t.parts, ...t.details].map((p) => p.shape.replace(/.*:/, ''));
    expect(shapes(whole)).toEqual(expect.arrayContaining(['mirror', 'mirror-frame', 'tower-stair', 'barn-door']));
    for (const gone of ['mirror', 'mirror-frame', 'tower-stair', 'flag-cloth']) expect(shapes(fallen)).not.toContain(gone);
    expect(Math.max(...[...fallen.parts, ...fallen.details].map((p) => p.up + p.h))).toBeGreaterThan(50);
    for (const t of [whole, fallen]) for (const p of [...t.parts, ...t.details]) expect(Math.hypot(p.x, p.z), p.shape).toBeLessThan(150);
  }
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

it('the giant of Tremonsien lies on the floor of his pit, with the ball he has at the time', () => {
  const ball = (now?: number) => plan('tremonsien-statue', { ...open, now }).parts.filter((p) => p.shape.endsWith('wild-ball'));
  const t = plan('tremonsien-statue'), { radius, deep } = LONE['tremonsien-statue'].dig!;
  expect(t.pits).toEqual([{ a: [-1, 0], b: [1, 0], half: radius }]);
  for (const p of t.parts) { expect(p.up).toBeGreaterThanOrEqual(-deep * 1.2); expect(p.shape.startsWith('tree-')).toBe(false); }
  expect(Math.hypot(...t.stand!)).toBeGreaterThan(radius);
  const [[calm], [shining]] = [ball(), ball(at('WH', 35))];
  expect(calm.up).toBeLessThan(-deep * 0.8);
  expect(shining.shade).toBeGreaterThan(3);
  expect([at('TSR', 58), at('TFoH', 1), at('CoT', 1)].map((w) => ball(w).length)).toEqual([1, 1, 1]);
  expect(ball(at('TGS', 50))).toEqual([]);
});
it('the hand on Tremalking is there until word comes that it has melted, and then there is a hollow', () => {
  const before = plan('tremalking', { ...open, now: at('KoD', 21) }), after = plan('tremalking', { ...open, now: at('KoD', 22) });
  expect(before.pits).toEqual([]); expect(before.parts.some((p) => p.shape.endsWith('great-hand'))).toBe(true);
  expect(after.pits!.length).toBe(1); expect(after.parts.some((p) => p.shape.startsWith('power:'))).toBe(false);
});
it('Egwene’s crystal comes when its day does', () => {
  const has = (now: number) => plan('field-of-merrilor', { ...open, now }).parts.some((p) => p.shape.endsWith('crystal-column'));
  expect([has(at('AMoL', 36)), has(at('AMoL', 37))]).toEqual([false, true]);
});
it('a pit is deep in the middle and shallow at its edge, also over the seam of the map', () => {
  const down = dugAt({ radius: 1500, deep: 300 }, [100, 0], 200);
  expect(down([100, 0])).toBe(300); expect(down([-100, 0])).toBe(300); expect(down([99, 0])).toBe(0);
  let was = 300; for (let x = 0; x < 0.26; x += 0.01) { const d = down([100 + x, 0]); expect(d).toBeLessThanOrEqual(was); was = d; }
});
