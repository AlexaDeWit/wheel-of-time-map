// That paving has no seams and no stone lies over another, on any street. And that every people has its own streets.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allKits } from '../all';
import { common } from '../common';
import { Raise, type Quarter } from '../format';
import { field, Line, pave, type Laid, type P2, type Stones } from './lay';
import { KINDS, stones, type Paving, type State } from './paving';
import { stonesOf, WAYS, type People } from './people';
import { parts } from './parts';
import { street } from './street';
import { THINGS } from './things';

const raise = (seed = 5) => Raise.from('streets', parts, common, seed);
/** How deep two convex pieces reach into each other, in feet: the least of their overlaps along any of their sides. */
const into = (a: Laid, b: Laid): number => {
  let least = Infinity;
  for (const p of [a, b]) for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i], [u, v] = p[(i + 1) % p.length], n = Math.hypot(u - x, v - z), nx = (v - z) / n, nz = -(u - x) / n, on = (q: Laid) => q.map(([s, t]) => s * nx + t * nz), [s, t] = [on(a), on(b)];
    least = Math.min(least, Math.min(Math.max(...s), Math.max(...t)) - Math.max(Math.min(...s), Math.min(...t)));
  }
  return least;
};
const worst = (laid: readonly Laid[]) => {
  const round = laid.map((l) => ({ l, x: (l[0][0] + l[2][0]) / 2, z: (l[0][1] + l[2][1]) / 2, r: Math.hypot(l[2][0] - l[0][0], l[2][1] - l[0][1]) / 2 })).sort((a, b) => a.x - b.x), far = 2 * Math.max(...round.map((q) => q.r));
  let most = 0;
  for (let i = 0; i < round.length; i++) for (let j = i + 1; j < round.length && round[j].x - round[i].x < far; j++) { const [a, b] = [round[i], round[j]]; if (Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r) most = Math.max(most, into(a.l, b.l)); }
  return most;
};
const LINES: Record<string, readonly P2[]> = { straight: [[0, 0], [170, 30]], bent: [[0, 0], [90, 10], [140, 90], [260, 100]], corner: [[0, 0], [100, 0], [100, 110]] };
const of = (kind: Paving, more: Partial<Stones> = {}): Stones => ({ kind, mat: 'stone', ...more });

describe.each(Object.keys(KINDS) as Paving[])('%s', (kind) => {
  const k = KINDS[kind];
  it('has teeth at its sides that lock into any other bed of its kind, turned or not', () => {
    // Where a course starts at the left is where it ends at the right, and after half a turn as well.
    const ends = (salt: number, state: State) => { const rows = new Map<number, [number, number]>(), deep = k.d / k.rows; for (const s of stones(k, salt, state)) { const z = (s.at[0][1] + s.at[2][1]) / 2 - ('swing' in k ? k.swing * Math.cos((((s.at[0][0] + s.at[1][0]) / 2) / k.w) * 2 * Math.PI) : 0), j = Math.round((z + k.d / 2) / deep - 0.5), r = rows.get(j) ?? [Infinity, -Infinity]; rows.set(j, [Math.min(r[0], s.at[0][0], s.at[3][0]), Math.max(r[1], s.at[1][0], s.at[2][0])]); } return rows; };
    const [a, b] = [ends(1, 'whole'), ends(2, 'whole')];
    expect(a.size).toBe(k.rows);
    for (const [j, [, right]] of a) {
      const gap = (left: number) => left + k.w - right; // what lies between this course and the next bed's
      expect(gap(b.get(j)![0])).toBeGreaterThan(0); expect(gap(b.get(j)![0])).toBeLessThan(k.joint * 2.5 + 0.08);
      if (!('swing' in k)) { const turned = -b.get(k.rows - 1 - j)![1]; expect(gap(turned)).toBeGreaterThan(0); expect(gap(turned)).toBeLessThan(k.joint * 2.5 + 0.08); }
    }
  });
  it.each(Object.entries(LINES))('lies %s without a piece over another or outside the street', (_, line) => {
    for (const width of [14, 23, 48]) for (const more of [{}, { kerb: true as const }, { drain: true as const }, { open: 6, kerb: true as const }]) {
      if (k.w > width && more.open) continue;
      const laid = pave(raise(), line, width, of(kind, more));
      expect(laid.length).toBeGreaterThan(0);
      expect(worst(laid), `${width} ${JSON.stringify(more)}`).toBeLessThan('round' in k ? 0.2 : 0.06);
      const way = new Line(line, width); // no corner of a piece further from the middle than half the width
      const line1 = Array.from({ length: Math.floor(way.length) + 1 }, (_, s) => way.at(s));
      let out = 0;
      for (const p of laid.flat()) { let d = Infinity; for (const q of line1) d = Math.min(d, Math.hypot(q.x - p[0], q.z - p[1])); out = Math.max(out, d); }
      expect(out).toBeLessThan(width / 2 + 0.1);
    }
  }, 20_000);
  it('covers a square without a gap', () => {
    const laid = field(raise(), 0, 0, 60, 45, of(kind)), area = laid.reduce((s, p) => s + Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) * Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), 0);
    expect(worst(laid)).toBeLessThan(0.001); expect(area).toBeCloseTo(60 * ('swing' in k ? 43 : 45), 3); // waves reach a foot over both ends
  });
  it('has its foot under the ground and its top above it, so that nothing lies in the plane of the ground', () => {
    for (const state of ['whole', 'worn', 'broken'] as const) for (const s of stones(k, 3, state)) for (const h of s.high) expect(h).toBeGreaterThan(0.05);
  });
});

it('covers a bent street all but for its joints', () => {
  const line = LINES.bent, way = new Line(line, 24), laid = pave(raise(), way, 24, of('cobble', { kerb: true }));
  const area = laid.reduce((s, p) => s + Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) * Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), 0);
  expect(area / (way.length * (24 - 3 - 1.9))).toBeGreaterThan(0.97);
});

const PEOPLES = Object.keys(WAYS) as People[], QUARTERS: Quarter[] = ['village', 'outer', 'city', 'inner'];
describe.each(PEOPLES)('streets of the %s', (people) => {
  it('say where each thing comes from', () => {
    expect(allKits.some((k) => k.people === people || k.id === people), people).toBe(true);
    for (const s of WAYS[people].says) { if (s.basis === 'book') expect(s.src?.length, s.what).toBeGreaterThan(0); else expect(s.why, s.what).toBeTruthy(); }
    for (const n of [...WAYS[people].trade, ...WAYS[people].home]) expect(Object.keys(THINGS)).toContain(n);
  });
  it('stand in any quarter, the same each time, with nothing in the middle of the way', () => {
    for (const quarter of QUARTERS) for (const life of ['trade', 'home'] as const) {
      const make = () => { const b = raise(9); street(b, { people, quarter, line: LINES.bent, width: 40, life }); return b.parts; }, all = make(), way = new Line(LINES.bent, 40);
      expect(make()).toEqual(all);
      if (!stonesOf(people, quarter)) expect(all.some((p) => Object.keys(KINDS).some((k) => p.shape.startsWith(`streets:${k}-`)))).toBe(false);
      for (const p of all) if (p.foot) { let d = Infinity; for (let s = 0; s < way.length; s += 1) { const q = way.at(s); d = Math.min(d, Math.hypot(q.x - p.foot.x, q.z - p.foot.z)); } expect(d).toBeGreaterThan(9); }
    }
  });
});

it('gives its samples names that no building of the map has', () => {
  const ids = allKits.flatMap((k) => k.buildings.map((b) => b.id)), ours = allKits.find((k) => k.id === 'streets')!.buildings.map((b) => b.id);
  for (const id of ours) { expect(id.startsWith('street-')).toBe(true); expect(ids.filter((i) => i === id)).toHaveLength(1); expect(existsSync(`research/structures/${id}.json`)).toBe(false); }
});
