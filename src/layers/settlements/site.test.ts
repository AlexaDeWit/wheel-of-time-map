import { describe, expect, it } from 'vitest';
import { Biome, type Ctx, type Line, type Terrain } from '../../contracts';
import stands from '../../../tools/bake/stands.json';
import { settingOf, shoresMoved, shoresOf, survey as looking } from './site';

const ctx = (lines: Partial<Line>[]) => ({ world: { lines, meta: { xMin: -11000, xMax: 11000 } }, terrain: { elevFt: () => 100, cover: () => null } }) as unknown as Ctx;
const survey = (...a: Parameters<typeof looking>) => { for (const g = looking(...a); ;) { const s = g.next(); if (s.done) return { shift: s.value.shift, set: settingOf(s.value.site) }; } };
describe('where a town stands', () => {
  it.each(stands)('is where the bake puts it: $what', ({ radiusFt, rivers, moved }) => { // test_bake.py has the other half
    const lines = rivers.map((r, i) => ({ id: `r${i}`, type: 'river', points: r.map(([x, y, width]) => [x, y, 100, width]) })) as unknown as Partial<Line>[];
    const { shift } = survey(ctx(lines), [0, 0], radiusFt, [], false);
    expect(shift[0] / 6000).toBeCloseTo(moved[0], 2);
    expect(-shift[1] / 6000).toBeCloseTo(moved[1], 2);
  });
  it('moves a great city off its river, to the side it is on', () => {
    const river = { type: 'river', points: [[-1.2, 9, 0, 0.3], [-1.2, 0, 0, 0.3], [-1.0, -9, 0, 0.3]] } as unknown as Partial<Line>;
    const { shift, set } = survey(ctx([river]), [0, 0], 12_500, [], false);
    expect(shift[0]).toBeGreaterThan(3000);
    expect(shift[0]).toBeLessThan(7000);
    for (let z = -8000; z <= 8000; z += 500) expect(set.blocked(-7000, z)).toBe(false);
    expect(survey(ctx([river]), [0, 0], 5600, [], false).shift).toEqual([0, 0]);
  });
});
const run = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
it('notices when part of a town was taken for sea before the coast was known', () => {
  let coarse = true;
  const terrain = { elevFt: () => 10, cover: ([x]: [number, number]) => ({ biome: coarse && x > 0.35 ? Biome.Ocean : Biome.Grassland, trees: 0, shore: 0 }) };
  const shores = shoresOf(run(looking({ world: { lines: [], meta: { xMin: -100, xMax: 100 } }, terrain } as unknown as Ctx, [0, 0], 3000, [], true)).site, 3000);
  expect(shoresMoved(terrain as unknown as Terrain, [0, 0], shores)).toBe(0);
  coarse = false;
  expect(shoresMoved(terrain as unknown as Terrain, [0, 0], shores)).toBeGreaterThan(0.06);
});
