import { expect, test } from 'vitest';
import { MOMENTS } from '../../people/rig';
import { BONES } from '../../people/human';
import { BLOW, BLOWS, rowOf, sinceMet } from './duel';
import { bones, model } from './figures';

test('each blow ends where the next begins', () => {
  const { table } = bones(), size = BONES * 12, at = (row: number, moment: number) => table.subarray((row * MOMENTS + moment) * size, (row * MOMENTS + moment + 1) * size);
  expect(table.length).toBe(2 * BLOWS * MOMENTS * size);
  expect(table.every(Number.isFinite)).toBe(true);
  for (const of of [0, BLOWS]) for (let i = 0; i < BLOWS; i++) { const a = at(of + i, MOMENTS - 1), b = at(of + ((i + 1) % BLOWS), 0); for (let k = 0; k < size; k++) expect(Math.abs(a[k] - b[k])).toBeLessThan(0.02); }
});
test('the card is never asked for what lies past the last moment', () => {
  for (let t = 0; t < BLOWS * BLOW * 2; t += 0.07) for (const who of ['sword', 'staff'] as const) { const { move, beat } = rowOf(who, t, MOMENTS); expect(beat * MOMENTS).toBeLessThanOrEqual(MOMENTS - 1); expect(move >= BLOWS).toBe(who === 'staff'); }
  expect(sinceMet(2 * BLOW)).toBeCloseTo(0);
  expect(sinceMet(2.5 * BLOW)).toBeCloseTo(BLOW / 2);
});
test('they have no eyes', () => {
  for (const who of ['sword', 'staff'] as const) { const { levels } = model(who); expect(levels[0].index.length).toBeGreaterThan(levels[2].index.length); expect(levels[0].pos.every(Number.isFinite)).toBe(true); }
});
