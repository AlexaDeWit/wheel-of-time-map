import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { hillsOf, riseFt } from '../../core/hills';
import { LEFT, WAGONS } from '../../kits/war/scenes';
import { START, at, type When } from '../../story/when';
import { CAMP, EAST, TORN, WEST } from './fields-of-battle';
import { LONE } from './lone-places';
import { off, planTown } from './plan';

const wells = (placesJson as unknown as Place[]).find((p) => p.id === 'dumais-wells')!, on = (now: When) => { const t = planTown(wells, { roads: [], blocked: () => false, now }), all = [...t.parts, ...t.details]; return { t, of: (part: string) => all.filter((p) => p.shape.endsWith(`:${part}`)) }; };

it('is a copse with three wells, and nothing more, until the battle', () => {
  for (const now of [START, at('LoC', 54)]) { const { t, of } = on(now); expect(of('well-coping')).toHaveLength(3); expect(t.parts.every((p) => p.shape.startsWith('tree-') || p.shape.endsWith('well-coping'))).toBe(true); expect(t.lanes).toEqual([]); }
});
it('has burning wagons and torn earth in the battle, and no graves yet', () => {
  const { of } = on(at('LoC', 55));
  expect(of('wagon')).toHaveLength(WAGONS);
  expect(of('wagon-hoops')).toHaveLength(WAGONS - 1);
  expect(of('wagon-tilt').length + of('wagon-rags').length).toBe(WAGONS - 1);
  expect(of('flames').length).toBeGreaterThan(20);
  expect(of('earth-bank').length).toBeGreaterThan(70);
  expect(of('earth-grave').length + of('earth-shaft').length).toBe(0);
});
it('has the camp, the banner, the birds and the graves on the day after, and only the graves once everyone has gone', () => {
  const day = on(at('ACoS', 1)), later = on(at('ACoS', 3));
  for (const { of } of [day, later]) { expect(of('earth-shaft').length).toBeGreaterThan(950); expect(of('flames')).toHaveLength(0); expect(of('earth-grave').filter((p) => Math.hypot(p.x - EAST[0], p.z - EAST[1]) < 120)).toHaveLength(19); }
  const up = day.of('wagon').filter((p) => Math.hypot(p.x - CAMP[0], p.z - CAMP[1]) < 100);
  expect(up).toHaveLength(LEFT);
  expect(day.of('beast-raven-peck').length).toBeGreaterThan(50);
  expect(day.of('banner-light-red')).toHaveLength(1);
  expect(later.of('wagon').every((p) => Math.hypot(p.x, p.z) < 250)).toBe(true);
  expect(later.of('beast-raven-peck').length).toBeGreaterThan(50);
  expect(later.of('banner-light-red')).toHaveLength(0);
});
it('keeps the camp less than a mile south of the wells, on its hill, with the graves on theirs', () => {
  const [e, s] = LONE['dumais-wells'].from!, high = ([x, z]: readonly [number, number]) => riseFt(hillsOf('dumais-wells'), x + e, z + s);
  expect(Math.hypot(...CAMP)).toBeLessThan(6000);
  expect(high([0, 0])).toBe(0); expect(high([0, TORN])).toBe(0);
  expect(high(CAMP)).toBeGreaterThan(65); expect(high(EAST)).toBeGreaterThan(40); for (const w of WEST) expect(high(w)).toBeGreaterThan(45);
  for (const g of on(at('ACoS', 1)).of('earth-shaft')) expect(high([g.x, g.z])).toBeGreaterThan(high([g.x + 200, g.z]) + 5); // they look down the slope to the sunrise
});
it('leaves the road clear of torn earth', () => {
  const pts: [number, number][] = [[-2000, 200], [0, 640], [2000, 2700]], lay = (arms: { heading: number; pts: [number, number][] }[]) => planTown(wells, { roads: [], arms, blocked: () => false, now: at('LoC', 55) }).parts.filter((p) => p.shape.endsWith(':earth-bank')), near = (p: { x: number; z: number }) => Math.min(off(p.x, p.z, pts[0], pts[1]), off(p.x, p.z, pts[1], pts[2]));
  expect(Math.min(...lay([]).map(near))).toBeLessThan(38);
  expect(Math.min(...lay([{ heading: 0, pts }]).map(near))).toBeGreaterThanOrEqual(38);
});
