import { expect, it } from 'vitest';
import { changedSpots } from './footprint';

const spot = (x: number, y: number, r: number) => ({ x, y, r });
it('tells which clearings are new or gone', () => {
  const old = [spot(0.1, 1, 2), spot(0.1, 2, 2), spot(3, 3, 1)];
  expect(changedSpots(old, [])).toEqual(old);
  expect(changedSpots(old.map((s) => ({ ...s })), old)).toEqual([]);
  expect(changedSpots([spot(0.1, 1, 2), spot(0.1, 2, 3)], old)).toEqual([spot(0.1, 2, 3), spot(0.1, 2, 2), spot(3, 3, 1)]);
  expect(changedSpots([], old)).toEqual(old);
});
