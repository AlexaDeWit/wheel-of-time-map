import { expect, it } from 'vitest';
import { FEET_PER_MILE, type World, type XY } from '../contracts';
import { roomOf } from './clear';

const line = (type: string, points: number[][]) => ({ id: type, type, points });
const world = {
  meta: { xMin: -100, xMax: 100, yMin: -50, yMax: 50 },
  lines: [line('road', [[0, 0, 0, 0.01], [30, 0, 0, 0.01]]), line('river', [[5, -20, 0, 0.02], [5, 20, 0, 0.02]]), line('border', [[0, 10, 0, 1], [30, 10, 0, 1]])],
  clearings: [[60, -40, 0.01]],
  regions: [{ id: 'lake', type: 'lake', rings: [[[98, 30], [103, 30], [103, 34], [98, 34]]] }, { id: 'wood', type: 'nation', rings: [[[10, 10], [20, 10], [20, 20]]] }],
} as unknown as World;
const room = roomOf(world), at = (...p: [number, number]) => ({ ...room(p as XY, { road: 0, water: 0, middle: 0 }) });

it('tells how far a plant is from the edge of a road, a river or a lake', () => {
  const ft = 1 / FEET_PER_MILE;
  expect(at(17.3, 0).road).toBeCloseTo(-0.005 * FEET_PER_MILE, 3);
  expect(at(17.3, 0.005 + 10 * ft).road).toBeCloseTo(10, 3);
  expect(at(5 - 0.01 - 6 * ft, 13).water).toBeCloseTo(6, 3);
  expect(at(5, 13).water).toBeLessThan(0);
  expect(at(60, -30)).toEqual(at(15, 10)); // open country, and a border on the map that is nothing on the ground
  expect(at(15, 10).road).toBeGreaterThan(50);
});
it('knows a lake that crosses the edge of the map, from both sides', () => {
  for (const x of [99, 101, -99, 99.99, -99.99]) expect(at(x, 32).water, `${x}`).toBeLessThan(-50);
  expect(at(-96.9, 32).water).toBeGreaterThan(50); expect(at(97.9, 32).water).toBeGreaterThan(50);
  expect(at(100, 34 + 9 / FEET_PER_MILE).water).toBeCloseTo(9, 2);
});
it('knows the fields where wagons turn round', () => {
  expect(at(60, -40.009).middle).toBe(0); expect(at(60, -40.011).middle).toBeGreaterThan(50);
});
