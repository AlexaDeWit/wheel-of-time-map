import { describe, expect, it } from 'vitest';
import { allKits } from '../all';
import { common } from '../common';
import { Raise, type Placed } from '../format';
import { alone, plotFor, raiseHouse } from '../plots';
import { behind, type Yard } from './behind';
import { LIFT, onPosts } from './hall';
import { parts } from './parts';
import { atTheDoor, TRADES } from './work';
import { waysOf } from './who';
import { cornered } from './corner';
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
    // A Shienaran house has its eaves down to a man's shoulder all round, and hardly a wall to build against.
    expect(shares.filter(([id, s]) => s < 0.25 && id !== 'shienar').map(([id]) => id)).toEqual([]);
  });
});

describe('a corner house', () => {
  it.each(allKits.filter((k) => k.houses.length).map((k) => [k.id, k] as const))('of %s has on its side what its front has, each on the wall and clear of the next', (_, kit) => {
    for (const house of kit.houses) for (const seed of [1, 2, 3, 4]) for (const side of ['left', 'right'] as const) {
      const plot = plotFor(house, seed, side), own = raiseHouse(kit, house, plot, seed), all = cornered(own, plot, side, seed), added = all.filter((p) => !own.includes(p)), had = new Set(own.map((p) => p.shape));
      expect(cornered(own, plot, side, seed)).toEqual(all);
      for (const p of added) {
        expect(had.has(p.shape)).toBe(true);
        expect(Math.abs(p.z) + p.w / 2, `${house.id} ${p.shape}`).toBeLessThanOrEqual(plot.deep / 2 + 0.3);
        expect((side === 'left' ? -1 : 1) * p.x - plot.w / 2, `${house.id} ${p.shape}`).toBeGreaterThan(-1.4);
        expect(p.up, `${house.id} ${p.shape}`).toBeGreaterThanOrEqual(-0.01);
        expect(p.up + p.h / 2, `${house.id} ${p.shape}`).toBeLessThan(plot.h);
      }
      expect(all.length, house.id).toBeLessThanOrEqual(Math.max(110, own.length));
      // Nothing of the house swallows what was added, and a door has what goes round it in front.
      const out = (p: Placed) => (side === 'left' ? -1 : 1) * p.x - plot.w / 2, stays = all.filter((p) => !p.as && !added.includes(p) && p.up + p.h / 2 < plot.h - 1);
      for (const p of added) if (/window|casement|sash|door$/.test(p.shape)) for (const q of stays) {
        const [rx, rz] = reach(q), low = Math.max(p.up, q.up), top = Math.min(p.up + p.h, q.up + q.h);
        expect(top - low > 0.5 && Math.abs(p.z - q.z) < p.w / 2 + rz - 0.5 && out(q) + rx > out(p) + p.d / 2 + 0.3 && out(q) - rx < out(p) + 4, `${house.id}, ${seed}: ${p.shape} in ${q.shape}`).toBe(false);
      }
      const doors = (l: readonly Placed[]) => l.filter((p) => /:[a-z-]*door$/.test(p.shape)).length, frames = (l: readonly Placed[]) => l.filter((p) => /doorway/.test(p.shape)).length;
      if (doors(added) && frames(own) && !(doors(own) > frames(own))) expect(frames(added), house.id).toBe(doors(added));
      const lights = added.filter((p) => /window|casement|sash/.test(p.shape));
      for (const [i, p] of lights.entries()) for (const q of lights.slice(i + 1)) if (p.shape === q.shape) expect(Math.abs(p.z - q.z) < (p.w + q.w) / 2 - 0.1 && p.up < q.up + q.h - 0.1 && p.up + p.h > q.up + 0.1, `${house.id}, ${p.shape}`).toBe(false);
    }
  });
  it('is no longer blank in Caemlyn', () => {
    const kit = allKits.find((k) => k.id === 'andor')!, house = kit.houses.find((h) => h.id === 'caemlyn-house')!, plot = plotFor(house, 3, 'left'), own = raiseHouse(kit, house, plot, 3), lit = (l: readonly Placed[]) => l.filter((p) => /casement/.test(p.shape) && p.x < -plot.w / 2 + 1 && Math.abs(Math.sin(p.turn)) > 0.99).length;
    expect(lit(own)).toBe(0);
    expect(lit(cornered(own, plot, 'left', 3))).toBeGreaterThan(plot.storeys);
  });
});

describe('a market hall', () => {
  it.each(allKits.filter((k) => k.houses.length).map((k) => [k.id, k] as const))('of %s has its room over the posts, with light in it, and leaves the shop and the door behind', (_, kit) => {
    for (const house of kit.houses) for (const seed of [1, 2, 3]) {
      const plot = { ...plotFor(house, seed), storeys: 1, h: 10.5 }, all = onPosts(parts, raiseHouse(kit, house, plot, seed), plot, seed), room = all.filter((p) => !p.shape.startsWith('yards:'));
      for (const p of room) if (p.up >= LIFT && p.up < LIFT + 7 && !p.as) { const [rx, rz] = reach(p); expect(Math.abs(p.x) + rx, `${house.id} ${p.shape}`).toBeLessThan(plot.w / 2 + 1.7); expect(Math.abs(p.z) + rz, `${house.id} ${p.shape}`).toBeLessThan(plot.deep / 2 + 1.7); }
      expect(all.filter((p) => !(Math.min(p.w, p.h, p.d) > 0)), house.id).toEqual([]);
      expect(all.filter((p) => /door|shop|portal|post$|table|steps/.test(p.shape)).map((p) => p.shape), house.id).toEqual([]);
    }
  });
});

describe('a guild hall', () => {
  it.each(allKits.filter((k) => k.houses.length).map((k) => [k.id, k] as const))('of %s has a bell and a sign, and its boards hide no window or balcony', (_, kit) => {
    for (const house of kit.houses) for (const seed of [1, 2]) {
      const plot = plotFor(house, seed), own = raiseHouse(kit, house, plot, seed), added = atTheDoor(parts, own, plot, 'guild', seed), boards = added.filter((p) => p.shape === 'common:box' && p.d < 0.3);
      expect(added.some((p) => /:bell$/.test(p.shape)), house.id).toBe(true);
      expect(boards.length).toBeLessThanOrEqual(5);
      if (!own.some((p) => /:sign$/.test(p.shape))) expect(added.some((p) => /yards:sign-/.test(p.shape)), `${house.id} has no sign`).toBe(true);
      const lights = own.filter((p) => !p.as && p.z > plot.deep / 2 - 0.5 && Math.abs(Math.cos(p.turn)) > 0.9 && /window|casement|sash|slit|lattice|mullion|surround|balcon|gallery/.test(p.shape));
      for (const b of boards) for (const l of lights) expect(Math.abs(b.x - l.x) < (b.w + l.w) / 2 - 0.1 && b.up < l.up + l.h && b.up + b.h > l.up, `${house.id}, ${l.shape}`).toBe(false);
    }
  });
});

describe('a yard', () => {
  it('has room round what the house keeps behind it', () => {
    const hits: string[] = [];
    for (const kit of allKits) for (const { house, plot, own, seed, taken, parts: added } of grownBy(kit)) {
      const b = Raise.from('yards', parts, common, seed);
      behind(b, { ...yard({}), w: plot.w, deep: YARD, taken });
      const walls = added.find((p) => p.shape === 'body' || p.shape === 'block'), boxes = [...b.parts.filter((p) => p.foot), ...(walls ? [walls].map((p) => ({ ...p, z: p.z + plot.deep / 2 })) : [])];
      for (const p of own) {
        const [rx, rz] = reach(p), z = p.z + plot.deep / 2;
        if (p.as || p.up > 6 || z - rz > -2 || Math.abs(p.x) > plot.w / 2) continue;
        for (const q of boxes) { const [qx, qz] = reach(q); if (q.up < 6 && Math.abs(p.x - q.x) < rx + qx - 0.6 && q.z - qz < z + rz - 0.6 && q.z + qz > z - rz + 0.6 && q.z - qz < -2) hits.push(`${kit.id} ${house} ${p.shape} ${q.shape}`); }
      }
    }
    expect([...new Set(hits)]).toEqual([]);
  });
  const yard = (more: Partial<Yard>): Yard => ({ w: 30, deep: 40, ways: waysOf('andor'), grows: 'grass', body: 'stone', roof: 'roof', sides: { left: true, right: true, back: true }, taken: [], ...more });
  const fill = (y: Yard, seed: number) => { const b = Raise.from('yards', parts, common, seed); return { tree: behind(b, y), parts: b.parts }; };
  it('holds nothing that hangs over its fence or into the house', () => {
    for (const grows of ['grass', 'beds', 'earth'] as const) for (const [w, deep] of [[20, 14], [26, 30], [34, 60]]) for (let seed = 0; seed < 40; seed++) for (const p of fill(yard({ grows, w, deep }), seed).parts) if (p.foot) {
      const [rx, rz] = reach(p);
      expect(Math.abs(p.x) + rx, p.shape).toBeLessThanOrEqual(w / 2 + 0.01);
      expect(p.z - rz, p.shape).toBeGreaterThanOrEqual(-deep - 0.01); expect(p.z + rz, p.shape).toBeLessThanOrEqual(0.6);
    }
  });
  it.each(TRADES)('has room for the work of a %s', (trade) => {
    for (const [w, deep] of [[21, 24], [28, 34], [36, 60]]) for (let seed = 0; seed < 40; seed++) for (const p of fill(yard({ trade, grows: 'earth', w, deep }), seed).parts) if (p.foot) {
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
