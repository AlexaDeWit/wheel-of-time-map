import { describe, expect, it } from 'vitest';
import { FEET_PER_MILE, type Region, type World } from '../contracts';
import { HERBS } from '../trees/herbs';
import { bend, isLane, LANE, plotAt, plotsOf } from './plots';
import { fieldsOf, squaresNear, standingIn, tuftAt, type Standing } from './standing';

const regions = [{ id: 'two-rivers', rings: [[[-200, -200], [200, -200], [200, 200], [-200, 200]]] }] as unknown as Region[];
const world = { meta: { xMin: -1000, xMax: 1000, yMin: -500, yMax: 500 }, regions } as unknown as World, f = fieldsOf(world);
const mile = plotsOf(3, 5), all = (worked: (p: (typeof mile)[number]) => boolean = () => true) => mile.map((p) => ({ p, low: standingIn(f, p, 3, 5, worked, false), tall: standingIn(f, p, 3, 5, worked, true) }));
const kindsOf = (p: (typeof mile)[number]) => [p.west, p.east, p.south, p.north].filter((by) => f.edge(p.seed, by, 3, 5) !== 'none').length;
/** Feet from a place to the sides of its field. */
function toSide({ x, y }: { x: number; y: number }) { const { plot: p, u, v } = plotAt(x, y); return { p, far: Math.min(u - p.x0, p.x0 + p.w - u, v - p.y0, p.y0 + p.h - v) * FEET_PER_MILE }; }
const lines = (s: Standing[]) => s.filter((t) => ['hedge', 'wall', 'rail'].includes(t.kind));

describe('what stands in the fields', () => {
  it('runs along the lines between them, in pieces that meet', () => {
    let n = 0, met = 0;
    for (const { low } of all()) {
      const pieces = lines(low);
      for (const [k, s] of pieces.entries()) {
        n++;
        expect(toSide(s).far).toBeLessThan(LANE + 1);
        expect(s.size).toBeGreaterThan(0.8); expect(s.size).toBeLessThan(1.25);
        const q = pieces[k + 1], end = [s.x + (Math.cos(s.turn) * s.size * 6) / FEET_PER_MILE, s.y + (Math.sin(s.turn) * s.size * 6) / FEET_PER_MILE];
        if (q) met += +(Math.hypot(end[0] - (q.x - (Math.cos(q.turn) * q.size * 6) / FEET_PER_MILE), end[1] - (q.y - (Math.sin(q.turn) * q.size * 6) / FEET_PER_MILE)) * FEET_PER_MILE < 0.5);
      }
    }
    expect(n).toBeGreaterThan(5000); expect(met / n).toBeGreaterThan(0.95);
  });
  it('has no line twice, and none round land that nobody works', () => {
    const seen = new Set<string>(), everything = all().flatMap(({ low }) => lines(low));
    for (const s of everything) seen.add(`${Math.round(s.x * 3000)}/${Math.round(s.y * 3000)}`);
    expect(seen.size / everything.length).toBeGreaterThan(0.95);
    expect(all(() => false).flatMap((a) => [...a.low, ...a.tall])).toEqual([]);
    // One worked field alone still has all the lines round it, whichever field looks after them.
    const one = mile.find((p) => [p.west, p.east, p.south, p.north].every((by) => !isLane(by)))!, round = all((p) => p === one).flatMap(({ low }) => lines(low));
    expect(round.some((s) => s.kind === 'rail') || kindsOf(one) === 0).toBe(true); // its gate, unless it has no line to put one in
    for (const s of round) { const [u, v] = bend(s.x, s.y), q = one; expect(u).toBeGreaterThan(3 + q.x0 - 0.002); expect(u).toBeLessThan(3 + q.x0 + q.w + 0.002); expect(v).toBeGreaterThan(5 + q.y0 - 0.002); expect(v).toBeLessThan(5 + q.y0 + q.h + 0.002); }
    const kinds = kindsOf(one);
    expect(round.length).toBeGreaterThan(kinds * 12);
  });
  it('puts beasts, haycocks and fruit trees in the fields meant for them, clear of the edge', () => {
    const count: Record<string, number> = {};
    for (const { p, low, tall } of all()) for (const s of [...low, ...tall]) {
      count[s.kind] = (count[s.kind] ?? 0) + 1;
      const want = { sheep: 'pasture', cow: 'pasture', goat: 'pasture', horse: 'pasture', haycock: 'hay', fruit: 'orchard', olive: 'olives' }[s.kind as string];
      if (want) { expect(f.crop(p, 3, 5)).toBe(want); expect(toSide(s).far).toBeGreaterThan(8); expect(toSide(s).p.node).toBe(p.node); }
    }
    expect(count.sheep).toBeGreaterThan(20); expect(count.haycock).toBeGreaterThan(20); expect(count.goat).toBeUndefined();
  });
  it('does not change with what is asked first, or with the fields next to it', () => {
    const p = mile.find((q) => f.crop(q, 3, 5) === 'pasture' && standingIn(f, q, 3, 5, () => true, false).some((s) => s.kind === 'sheep'))!, sheep = (w: (q: typeof p) => boolean) => standingIn(f, p, 3, 5, w, false).filter((s) => s.kind === 'sheep');
    expect(sheep((q) => q === p)).toEqual(sheep(() => true));
  });
  it('gives every crop its herb, in rows that stay in their field, off the lanes', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 9000; k++) {
      const x = 3 + ((k * 0.754877) % 3), y = 5 + ((k * 0.569840) % 3), r = (k * 0.618034) % 1, t = tuftAt(f, x, y, r, (k * 0.381) % 1);
      if (!t) continue;
      expect(HERBS).toContain(t.herb); seen.add(t.herb);
      if (t.rows) { expect(Math.hypot(t.x - x, t.y - y) * FEET_PER_MILE).toBeLessThan(9); expect(toSide(t).p.node).toBe(toSide({ x, y }).p.node); } else expect([t.x, t.y]).toEqual([x, y]);
      const { p, far } = toSide(t); if (![p.west, p.east, p.south, p.north].every((by) => !isLane(by)) && far < LANE - 5) expect([p.west, p.east, p.south, p.north].some((by) => !isLane(by))).toBe(true);
    }
    for (const h of ['corn', 'tabac', 'grass']) expect(seen).toContain(h);
  });
  it('finds every square mile within reach', () => {
    const near = squaresNear(10.3, 4.6, 0.8).map(String);
    for (let a = 0; a < 40; a++) { const [u, v] = bend(10.3 + 0.8 * Math.cos(a), 4.6 + 0.8 * Math.sin(a)); expect(near).toContain(`${Math.floor(u)},${Math.floor(v)}`); }
  });
});
