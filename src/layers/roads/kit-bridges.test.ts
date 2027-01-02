import { expect, it } from 'vitest';
import type { Line, Place, World, XY } from '../../contracts';
import { bridgesOfIsle, isleBridges, isleOf } from '../../core/isles';
import { Course } from '../water/course';
import { liftAt, WORKS } from '../settlements/works';
import { crossings } from './crossings';
import { kitBridges } from './kit-bridges';

const LAP = 21900, flat = { elevFt: () => 0 };
const course = (type: Line['type'], width: number, ...at: [number, number, number?][]) => new Course({ id: type, name: type, type, importance: 1, confidence: 'high', points: at.map(([x, y, h = 0]) => [x, y, h, width]) }, LAP, flat);
const town = (id: string, pos: XY) => ({ id, pos }) as Place;
const world = (places: Place[], harbours: World['harbours'], regions: unknown[] = []) => ({ world: { places, harbours, regions, meta: { xMin: -10950, xMax: 10950 } } as unknown as World });

it('carries a road over a river on the kits’ own planks, which are as high above the water as they are built', () => {
  const road = course('road', 0.01, [-5, 0], [5, 0]), river = course('river', 0.0155, [0.1, 5, 40], [0.1, -5, 40]), met = crossings([road], [river], LAP);
  const all = kitBridges(world([town('carysford', [0, 0])], [{ place: 'carysford', docks: 'wood', piers: [], ships: [], works: [['carysford-bridge', 600, 0, -Math.PI / 2]] }]), met), { over = 0, back, front } = WORKS['carysford-bridge'];
  expect(all.carries(met[0])).toBe(true);
  expect(all.deckFt([0.1, 0])).toBeCloseTo(river.waterFt(met[0].downstream) + over);
  expect(all.deckFt([0.1, 0.01])).toBeNull();
  const [[from, to], ...more] = all.over(road);
  expect(more).toEqual([]);
  expect((to - from) * 6000).toBeGreaterThan(front - back - 1);
  expect((to - from) * 6000).toBeLessThan(front - back + 70);
});

it('takes the height of a bridge to an island from the lake, and leaves the road on either side as it is', () => {
  const home = town('far-madding', [-148, -1160]), { outer } = isleBridges({ places: [home] })[0], road = course('road', 0.01, [...home.pos], [...outer], [outer[0], outer[1] + 20]);
  const all = kitBridges(world([home], [{ place: 'far-madding', docks: 'stone', piers: [], ships: [], works: bridgesOfIsle('far-madding').map((b) => [b.id, b.x, b.z, b.out - Math.PI / 2]) }], [{ id: isleOf('far-madding')!.lake, levelsFt: [880] }]), []);
  expect(all.deckFt([outer[0], outer[1] - 0.1])).toBe(891);
  expect(all.over(road)).toHaveLength(1);
  expect(all.deckFt([outer[0], outer[1] + 0.1])).toBeNull();
});

it('slopes down to the land at the ends of a roadway, and its building stands on the water under it', () => {
  const works: NonNullable<World['harbours']>[number]['works'] = [['carysford-bridge', 0, 0, -Math.PI / 2]], river = course('river', 0.0155, [0, 5, 40], [0, -5, 40]), road = course('road', 0.01, [-5, 0], [5, 0]), met = crossings([road], [river], LAP);
  const all = kitBridges(world([town('carysford', [0, 0])], [{ place: 'carysford', docks: 'wood', piers: [], ships: [], works }]), met), at = (ft: number) => all.deckFt([ft / 6000, 0])! - river.waterFt(met[0].downstream);
  expect(at(80)).toBeCloseTo(WORKS['carysford-bridge'].over!);
  for (const end of [-1, 1]) { expect(at(end * 120)).toBeLessThan(at(end * 100)); expect(at(end * 148)).toBeLessThan(0); }
  expect(at(0) - liftAt(works, 0, 0)).toBeCloseTo(0);
  expect(liftAt(works, 50, 0)).toBe(0);
});
