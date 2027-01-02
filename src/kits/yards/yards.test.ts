import { describe, expect, it } from 'vitest';
import { allKits } from '../all';
import { common } from '../common';
import { Raise, type Placed } from '../format';
import { alone, plotFor, raiseHouse } from '../plots';
import { behind, type Yard } from './behind';
import { parts } from './parts';
import { waysOf } from './who';
import { wing } from './wing';

const YARD = 40;
/** The farthest that a part without a turn of its own, or with a quarter turn, reaches to each side. */
const reach = (p: Placed) => { const c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)); return [(p.w * c + p.d * s) / 2, (p.w * s + p.d * c) / 2]; };
const grownBy = (kit: (typeof allKits)[number]) => kit.houses.flatMap((house) => [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => {
  const plot = plotFor(house, seed, alone(house) ? 'alone' : (['alone', 'left', 'middle', 'right'] as const)[seed % 4]), own = raiseHouse(kit, house, plot, seed);
  return { house: house.id, plot, own, seed, ...wing(kit, own, plot, YARD, seed) };
}));

describe('a wing', () => {
  it.each(allKits.filter((k) => k.houses.length).map((k) => [k.id, k] as const))('of %s stays behind its house, under its ridge and clear of the back door', (_, kit) => {
    const all = grownBy(kit), got = all.filter((g) => g.parts.length);
    for (const { house, plot, own, parts: added, seed } of got) {
      const walls = added.find((p) => p.shape === 'body' || p.shape === 'block')!, [rx, rz] = reach(walls);
      expect(Math.abs(walls.x) + rx, house).toBeLessThanOrEqual(plot.w / 2);
      expect(walls.z - rz, house).toBeGreaterThan(-plot.deep / 2 - YARD * 0.6);
      expect(Math.max(...added.map((p) => p.up + p.h)), house).toBeLessThanOrEqual(plot.h + plot.rise + 1.2);
      for (const d of own) if (/door/.test(d.shape) && Math.cos(d.turn) < -0.99 && d.up < 4 && d.z < -plot.deep / 2 + 0.5) expect(Math.abs(d.x - walls.x), `${house}, ${seed}`).toBeGreaterThan(rx + d.w / 2);
      expect(wing(kit, own, plot, YARD, seed).parts).toEqual(added);
    }
  });
  it('grows on most peoples\' houses, and not on all of them alike', () => {
    const shares = allKits.filter((k) => k.houses.length).map((k) => [k.id, grownBy(k).filter((g) => g.parts.length).length / (k.houses.length * 8)] as const);
    expect(shares.filter(([, s]) => s < 0.25).map(([id]) => id)).toEqual([]);
  });
});

describe('a yard', () => {
  const yard = (more: Partial<Yard>): Yard => ({ w: 30, deep: 40, ways: waysOf('andor'), grows: 'grass', body: 'stone', roof: 'roof', sides: { left: true, right: true, back: true }, taken: [], ...more });
  const fill = (y: Yard, seed: number) => { const b = Raise.from('yards', parts, common, seed); return { tree: behind(b, y), parts: b.parts }; };
  it('holds nothing that hangs over its fence or into the house', () => {
    for (const grows of ['grass', 'beds', 'earth'] as const) for (const [w, deep] of [[20, 14], [26, 30], [34, 60]]) for (let seed = 0; seed < 40; seed++) for (const p of fill(yard({ grows, w, deep }), seed).parts) if (p.foot) {
      const [rx, rz] = reach(p);
      expect(Math.abs(p.x) + rx, p.shape).toBeLessThanOrEqual(w / 2 + 0.01);
      expect(p.z - rz, p.shape).toBeGreaterThanOrEqual(-deep - 0.01); expect(p.z + rz, p.shape).toBeLessThanOrEqual(0.6);
    }
  });
  it('differs from the next one, and leaves free what a wing takes', () => {
    const kinds = new Set(Array.from({ length: 30 }, (_, s) => [...new Set(fill(yard({}), s).parts.filter((p) => p.foot).map((p) => p.shape))].sort().join()));
    expect(kinds.size).toBeGreaterThan(20);
    const taken = [{ x0: -15, x1: 15, z0: -40, z1: 0 }];
    for (let s = 0; s < 20; s++) expect(fill(yard({ taken }), s).parts.filter((p) => p.foot)).toEqual([]);
  });
  it('keeps pigs out of the best streets', () => { expect(waysOf('andor', 'inner').keeps.pigs).toBe(0); expect(waysOf('andor').keeps.pigs).toBeGreaterThan(0); });
});
