import { expect, it } from 'vitest';
import { FEET_PER_MILE, type World } from '../contracts';
import { hillsIn, hillsNear, hillsOf, raisedFt, riseFt } from './hills';
import { tileSize } from './tiles';

const world = { places: [{ id: 'caemlyn', pos: [-238, -739], elevFt: 600 }, { id: 'baerlon', pos: [0, 0], elevFt: 10 }], meta: { xMin: -16950, xMax: 4950 } } as unknown as World;
it('raises Caemlyn in steps to its middle, and gives the land back farther out', () => {
  const hills = hillsIn(world), at = (ft: number) => raisedFt(hills, -238 + ft / FEET_PER_MILE, -739, 640);
  expect(hills).toHaveLength(3); // once each way round the globe too
  expect(at(0)).toBeCloseTo(600 + riseFt(hillsOf('caemlyn'), 0, 0));
  expect(at(0) - at(8200)).toBeGreaterThan(120);
  expect(at(60_000)).toBe(640);
  for (let ft = 0; ft < 30_000; ft += 50) expect(Math.abs(at(ft + 50) - at(ft)), `at ${ft}`).toBeLessThan(50 * 0.16); // no street steeper than horses climb
});
it('hands each tile the hills that reach it', () => {
  const s = tileSize(12), on = { z: 12, tx: Math.floor(-238 / s), ty: Math.floor(-739 / s) };
  expect(hillsNear(hillsIn(world), on)).toHaveLength(1);
  expect(hillsNear(hillsIn(world), { ...on, tx: on.tx + Math.ceil(40 / s) })).toHaveLength(0);
});
