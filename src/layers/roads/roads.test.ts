import { expect, it } from 'vitest';
import type { Line, Place, World } from '../../contracts';
import { Course } from '../water/course';
import { crossings } from './crossings';
import { planned } from './sheets';

const LAP = 21900, ground = { elevFt: () => 0 };
const course = (type: Line['type'], width: number, ...at: [number, number][]) =>
  new Course({ id: type, name: type, type, importance: 1, confidence: 'high', points: at.map(([x, y]) => [x, y, 0, width]) }, LAP, ground);

it('finds where a road meets a river, and how much water it crosses', () => {
  const road = course('road', 0.01, [0, 0], [40, 0]);
  const [c, ...more] = crossings([road], [course('river', 0.1, [10.2, 20], [10.2, -20]), course('river', 1, [0, 5], [40, 5])], LAP);
  expect(more).toEqual([]);
  expect([c.x, c.y, c.dx]).toEqual([expect.closeTo(10.2), expect.closeTo(0), expect.closeTo(1)]);
  expect(c.span).toBeCloseTo(0.1);
  expect(c.along).toBeCloseTo(10.2);
});

it('puts the gap at the crossing on a bend too', () => {
  const road = course('road', 0.01, [0, 0], [10, 0], [12, 9], [30, 9]);
  const [c] = crossings([road], [course('river', 0.1, [0, 5], [40, 5])], LAP), at = road.place(c.along);
  expect(Math.hypot(at.x - c.x, at.y - c.y)).toBeLessThan(0.02);
});

it('finds one across the seam', () => {
  const road = course('road', 0.01, [10940, 3], [-10940, 3]), river = course('river', 0.1, [-10945.3, 10], [-10945.3, -10]);
  const met = crossings([road], [river], LAP);
  expect(met).toHaveLength(1);
  expect(met[0].along).toBeCloseTo(14.7);
});

it('leaves the road undrawn over the water', () => {
  const road = course('road', 0.01, [0, 0], [40, 0]);
  road.gaps.push([19, 21]);
  const ends: number[] = [];
  road.walk({ pos: [20, 0], height: 1 }, 0.02, 1e5, (n) => ends.push(n.x));
  expect(ends.filter((x) => x > 19.1 && x < 20.9)).toEqual([]);
  expect(ends.at(-1)).toBeCloseTo(40);
});

it('ends at a city with a street plan, and runs on past a place that stands alone', () => {
  const at = (id: string, type: string) => ({ id, name: id, type, pos: [0, 0], importance: 1, region: 'cairhien', culture: 'cairhienin' }) as unknown as Place;
  const world = { meta: {}, places: [at('cairhien-city', 'city'), at('dumais-wells', 'battlefield')] } as unknown as World;
  expect(planned(world)).toHaveLength(1);
});
