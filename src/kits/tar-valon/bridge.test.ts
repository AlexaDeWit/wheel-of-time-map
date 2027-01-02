import { expect, it } from 'vitest';
import { common } from '../common';
import { Raise } from '../format';
import { bridgeSpan } from './bridge';
import { BAY, BAYS, baysFor, half } from './bridge-parts';
import kit from './index';

const raise = (bays: readonly number[], far: boolean) => { const b = Raise.from(kit.id, kit.parts, common, 1); bridgeSpan(b, bays, { far }); return b.parts.filter((p) => p.shape.includes('terrace-')); };
const ends = (parts: ReturnType<typeof raise>) => [Math.min(...parts.map((p) => p.x - p.w / 2)), Math.max(...parts.map((p) => p.x + p.w / 2))];

it('is nearly a mile long and rises more than fifty paces, as in the books', () => {
  const { long, high } = half(BAYS);
  expect(2 * long).toBeGreaterThan(5400); expect(2 * long).toBeLessThan(6000); expect(high).toBeGreaterThan(150);
});
// The six on the map, from landmarks/white-tower/plan.ts, run from 7,900 to 9,900 feet.
it.each([4000, 5700, 7944, 8859, 9870])('spans %i feet, and its far form covers the same ground', (feet) => {
  const bays = baysFor(feet), near = raise(bays, false), far = raise(bays, true);
  expect(Math.abs(2 * half(bays).long - feet)).toBeLessThanOrEqual(BAY);
  ends(near).forEach((x, i) => { expect(Math.abs(x)).toBeCloseTo(half(bays).long); expect(ends(far)[i]).toBeCloseTo(x); });
  expect(far.length).toBe(2);
  expect(Math.max(...far.map((p) => p.up + p.h))).toBeCloseTo(half(bays).high);
});
