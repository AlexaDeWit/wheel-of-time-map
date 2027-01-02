// Who is in the streets of each land. A land used to have one child and one old person, and so only boys or only girls.
import { describe, expect, it } from 'vitest';
import { meets, mixes, type Size } from '../layers/townsfolk/who';
import { allFolk } from './folk';
import type { Look } from './format';
import type { Tailor } from './tailor';

const woman = ({ build }: Look) => build.woman ?? build.frame === 'woman', count = (looks: readonly Look[]) => looks.reduce((n, l) => n + (l.weight ?? 1), 0);
// The household of one great building is in no street.
describe.each(allFolk.filter((f) => f.looks.some((l) => l.weight !== 0)).map((f) => [f.id, f] as const))('%s', (_, folk) => {
  it.each(['village', 'town', 'city'] as const)('has boys and girls, old men and old women, and as many women as men in a %s', (size: Size) => {
    const out = folk.looks.filter((l) => meets(l, size)), young = out.filter((l) => l.build.frame === 'child'), grown = out.filter((l) => l.build.frame !== 'child'), old = out.filter((l) => l.build.frame === 'elder');
    const girls = young.filter(woman), boys = young.filter((l) => !woman(l));
    expect(count(boys), 'boys').toBeGreaterThan(0);
    expect(count(girls), 'as many girls as boys').toBeCloseTo(count(boys), 5);
    expect(count(old.filter(woman)), 'as many old women as old men').toBeCloseTo(count(old) / 2, 5);
    expect(count(young) / count(out), 'the share of children').toBeGreaterThan(0.07);
    expect(count(young) / count(out), 'the share of children').toBeLessThan(0.25);
    // From two in five to three in five: most soldiers and porters here are men, and some lands have more women in the streets.
    const share = count(grown.filter(woman)) / count(grown);
    expect(share, 'the share of women').toBeGreaterThan(0.4);
    expect(share, 'the share of women').toBeLessThan(0.6);
  });
  it('lets boys and girls play at the same things', () => {
    const plays = (girls: boolean) => [...new Set(folk.looks.filter((l) => l.build.frame === 'child' && l.weight !== 0 && woman(l) === girls).flatMap((l) => l.moves))].sort();
    expect(plays(true)).toEqual(plays(false));
  });
  it('lets no child squat in a skirt', () => {
    for (const look of folk.looks) if (look.build.frame === 'child' && look.moves.includes('squat')) {
      const worn: string[] = [], tailor: Tailor = new Proxy({} as Tailor, { get: (_t, name) => () => { worn.push(String(name)); return tailor; } });
      look.wear(tailor);
      expect(worn.filter((w) => w === 'dress' || w === 'skirt'), look.id).toEqual([]);
    }
  });
});

describe('those who hold a town or camp', () => {
  it.each(mixes().map((m) => [m.folk, Object.keys(m.looks).join(' '), m] as const))('of %s: %s', (_, _names, { folk, looks }) => {
    const all = allFolk.find((f) => f.id === folk)!.looks, of = Object.entries(looks).map(([id, weight]) => { const look = all.find((l) => l.id === id); expect(look, `${folk} has no ${id}`).toBeDefined(); return { ...look!, weight }; });
    for (const frame of ['child', 'elder']) { const some = of.filter((l) => l.build.frame === frame); expect(count(some.filter(woman)), `as many of each sex: ${frame}`).toBeCloseTo(count(some) / 2, 5); }
  });
});
