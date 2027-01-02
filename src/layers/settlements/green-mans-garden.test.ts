import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { at, START } from '../../story/when';
import { planTown } from './plan';

const place = (placesJson as unknown as Place[]).find((p) => p.id === 'eye-of-the-world')!;
const on = (now: number) => { const t = planTown(place, { roads: [], now, blocked: () => false }), all = [...t.parts, ...t.details]; return { ...t, count: (x: string) => all.filter((p) => p.shape.endsWith(x)).length }; };

it('has the Green Man in it until his oak takes his place', () => {
  const before = on(START), oak = on(at('EotW', 51)), bare = on(at('EotW', 53)), lost = on(at('TGH', 1));
  expect([before, oak, bare, lost].map((t) => t.count('keeper-body'))).toEqual([1, 0, 0, 0]);
  expect([before, oak, bare, lost].map((t) => t.count('tree-ancient-oak'))).toEqual([0, 1, 1, 1]);
  expect([before, oak, bare, lost].map((t) => t.count('fire-pit'))).toEqual([0, 1, 1, 1]);
  for (const t of [before, oak, bare, lost]) { expect(t.count('eye-arch')).toBe(1); expect(t.count('cliff-sheer')).toBe(11); }
});
it('is in flower at first, and under its own leaves by the last morning', () => {
  const before = on(START), bare = on(at('EotW', 53)), lost = on(at('TGH', 1));
  expect(before.count(':crown-bloom')).toBeGreaterThan(20); expect(before.count('leaf-drift')).toBe(0);
  expect(bare.count(':crown-bloom')).toBe(0); expect(bare.count('leaf-drift')).toBeGreaterThan(60);
  expect(bare.count('meadow-stars')).toBeLessThan(before.count('meadow-stars') / 3);
  expect(lost.count('leaf-drift') + lost.count('bush')).toBe(0); expect(lost.count('meadow-stars')).toBeGreaterThan(8);
});
