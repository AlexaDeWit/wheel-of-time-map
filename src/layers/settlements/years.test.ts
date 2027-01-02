// That the houses of a row differ as houses of one town do: in height, stone and roof, and never in something the town doesn't build with.
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { closeUp } from './close';
import { houseOf, keep } from './dress';
import { planTown, type Home, type Part, type Town } from './plan';
import { seeded } from './random';
import { grownHouse, mended } from './years';
import type { Placed } from '../../kits/format';

const dry = { roads: [0.3, 2, 4], blocked: () => false };
const made = (id: string, type: string, culture: string) => planTown({ id, name: id, type, culture, region: null, pos: [0, 0], importance: 2, status: 'inhabited' } as unknown as Place, dry);
const near = (town: Town, h: Home): Part[] => { const steps = closeUp(town, [h], () => false, { x0: h.x - 1, x1: h.x + 1, z0: h.z - 1, z1: h.z + 1 }); for (;;) { const s = steps.next(); if (s.done) return s.value; } };

it('gives what was rebuilt the brightness of its own stone or tiles', () => {
  const town = made('baerlon', 'town', 'andoran'), by = new Map<string, number[]>();
  for (const h of town.homes.filter((x) => x.count > 2 && x.dress).slice(0, 150)) for (const p of near(town, h)) if (p.seen === 0 && p.from && /^roof|^stone.19/.test(p.mat) && p.far?.mat === h.roof) { const k = `${p.mat} ${p.mat === h.roof ? 'old' : 'new'}`; by.set(k, [...by.get(k) ?? [], p.shade]); }
  const middle = (k: string) => by.get(k)!.sort((a, b) => a - b)[by.get(k)!.length >> 1], kinds = [...by.keys()].filter((k) => k.endsWith('new'));
  expect(kinds.length).toBe(2);
  for (const k of kinds) expect(middle(k) / middle(k.replace('new', 'old')), k).toBeCloseTo(1, 0.7);
});
it('mends any bay of a roof, in brighter tiles or darker ones', () => {
  const bays = [-10, 0, 10].map((x) => ({ x, as: 'roof', mat: 'roof', shape: 'andor:tiles' }) as unknown as Placed), seen = new Set<string>();
  let n = 0;
  for (let k = 0; k < 2000; k++) { const m = mended(bays, 'roof', k / 2000, k % 4); if (m) { n++; seen.add(`${m.at} ${m.shade > 1}`); } }
  expect(seen.size).toBe(6); expect(n / 2000).toBeGreaterThan(0.18); expect(n / 2000).toBeLessThan(0.3);
});

describe.each([['caemlyn', 'city', 'andoran'], ['chachin', 'city', 'kandori'], ['some-murandy', 'town', 'murandian']])('the rows of %s', (id, type, culture) => {
  const town = made(id, type, culture), rows = town.homes.filter((h) => h.count > 1 && h.dress).slice(0, 1500);
  const all = () => { const rng = seeded(5); return rows.flatMap((h) => Array.from({ length: h.count }, (_, i) => ({ h, i, ...grownHouse(h, i, rng) }))); }, houses = all(), share = (f: (g: (typeof houses)[number]) => boolean) => houses.filter(f).length / houses.length;
  it('have houses raised by a storey, lower ones and rebuilt ones, and most are as they were', () => {
    expect(share((g) => g.storeys > g.h.storeys)).toBeGreaterThan(0.01); expect(share((g) => g.storeys < g.h.storeys)).toBeGreaterThan(0.05);
    expect(share((g) => g.body !== g.h.body || g.roof !== g.h.roof)).toBeGreaterThan(0.1); expect(share((g) => g.body === g.h.body && g.roof === g.h.roof)).toBeGreaterThan(0.5);
  });
  it('keep to the storeys and the materials of their kind, and to the same ones each time', () => {
    for (const { h, i, storeys, body, roof, house, upper } of houses) {
      const first = houseOf(h.dress!, h.house!);
      expect(storeys).toBeGreaterThanOrEqual(first.storeys[0]); expect(storeys).toBeLessThanOrEqual(first.storeys[1]);
      expect(keep(first.bodies, h.dress!.bodies)).toContain(body); expect(keep(first.roofs, h.dress!.roofs)).toContain(roof);
      expect(house!.bodies).toContain(body); expect(house!.roofs).toContain(roof);
      if (!i) expect([body, roof]).toEqual([h.body, h.roof]);
      if (upper) { expect(house!.bodies).toContain(upper.mat); expect(upper.mat).not.toBe(body); expect(storeys).toBeGreaterThan(1); }
    }
    expect(all()).toEqual(houses);
  });
  it('have roofs that were mended in one place, here and there', () => {
    let patched = 0, roofs = 0;
    for (const h of rows.slice(0, 40)) {
      const by = new Map<object, number[]>();
      for (const p of near(town, h)) if (p.root && p.far?.mat === h.roof && p.seen === 0 && !p.shape.endsWith('gable-wall') && p.shape !== 'body' && p.shape !== 'block') by.set(p.root, [...by.get(p.root) ?? [], p.shade]);
      for (const shades of by.values()) { roofs++; const usual = shades.filter((s) => Math.abs(s - shades[0]) < 1e-9).length; if (usual < shades.length) patched++; }
    }
    expect(roofs).toBeGreaterThan(60); expect(patched / roofs).toBeGreaterThan(0.05); expect(patched / roofs).toBeLessThan(0.6);
  });
});
it('draws upper storeys in lighter stuff, out to the same far house', () => {
  const town = made('caemlyn', 'city', 'andoran'), rows = town.homes.filter((h) => h.count > 2 && h.dress && !h.was && !h.trade).slice(0, 120);
  let split = 0;
  for (const h of rows) {
    const by = new Map<object, Part[]>();
    for (const p of near(town, h)) if (p.root && p.seen === 0 && p.far?.mat === h.body && p.far.shade === h.shade) by.set(p.root, [...by.get(p.root) ?? [], p]);
    for (const walls of by.values()) {
      if (walls.length === 2) split++;
      // Together they are the terrace's wall from afar, with no gap and nothing twice.
      const [low, high] = walls.sort((a, b) => a.up - b.up);
      expect(low.far!.up).toBe(0); if (high) { expect(high.far!.up).toBeCloseTo(low.far!.h); expect(high.up).toBeCloseTo(low.h); expect(high.mat).not.toBe(low.mat); }
      expect(walls.reduce((n, p) => n + p.far!.h, 0)).toBeCloseTo(h.h);
    }
  }
  expect(split).toBeGreaterThan(20);
});
it('leaves a gap in some long rows, and the rows beside it where they were', () => {
  const homes = made('lugard', 'city', 'murandian').homes, ends = homes.filter((h) => h.count > 0);
  const gaps = ends.slice(0, -1).map((a, k) => [a, ends[k + 1]] as const).filter(([a, b]) => { const long = Math.hypot(b.x - a.x, b.z - a.z), one = a.w / a.count; return a.turn === b.turn && a.house === b.house && Math.abs(one - b.w / b.count) < 1e-6 && Math.abs(long - (a.w + b.w) / 2 - one) < 1e-6; });
  for (const [a, b] of gaps) expect([b.body, b.roof, b.h, b.rise]).toEqual([a.body, a.roof, a.h, a.rise]);
  expect(gaps.length).toBeGreaterThan(30);
});
