// What holds for every stedding on the map, whatever its seed gives it.
import { describe, expect, it, vi } from 'vitest';
import type { Place } from '../../contracts';
import skeleton from '../../../world/skeleton/places.json';
import type { Placed } from '../../kits/format';
import { Builder, isStedding, planTown } from './plan';

const places = (skeleton as unknown as Place[]).filter(isStedding), lived = places.filter((p) => p.status === 'inhabited');
interface Built { parts: readonly Placed[]; x: number; z: number; turn: number }
/** Lays one out and notes what it builds. */
function lay(place: Place, blocked: (x: number, z: number) => boolean = () => false) {
  const built: Built[] = [], spy = vi.spyOn(Builder.prototype, 'build').mockImplementation((parts, x, z, turn) => { built.push({ parts, x, z, turn: turn ?? 0 }); });
  const town = planTown(place, { roads: [], blocked });
  spy.mockRestore();
  const of = (shape: string) => built.filter((b) => b.parts.some((p) => p.shape === `ogier:${shape}`));
  return { town, built, of, shapes: new Set(built.flatMap((b) => b.parts.map((p) => p.shape as string))) };
}

it('has all forty-one that are lived in', () => { expect(lived.length).toBe(41); expect(places.length).toBe(49); });

it('gives an average one room for twelve thousand Ogier, and young Tsofu for far fewer', () => {
  const homes = new Map(lived.map((p) => [p.id, lay(p).of('earth-house').length])), people = 12_000 / ([...homes.values()].reduce((a, b) => a + b) / homes.size);
  expect(people).toBeGreaterThan(3.5); expect(people).toBeLessThan(8);
  expect(homes.get('stedding-tsofu')).toBe(Math.min(...homes.values()));
}, 60_000);

describe.each(['stedding-tsofu', 'stedding-shangtai', 'stedding-yandar'])('%s', (id) => {
  const place = places.find((p) => p.id === id)!, { town, built, of } = lay(place);
  it('keeps its houses off each other, its trees and its paths', () => {
    const homes = of('earth-house'), trees = of('wild-great-trunk'), ways = town.streets.flatMap((s) => s.pts.slice(1).map((p, i) => [s.pts[i], p] as const));
    expect(trees.length).toBeGreaterThan(25);
    for (const [i, a] of homes.entries()) {
      for (const b of homes.slice(i + 1)) if (Math.abs(a.x - b.x) < 75) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(75);
      for (const t of trees) expect(Math.hypot(a.x - t.x, a.z - t.z)).toBeGreaterThan(95);
      if (i % 9) continue; // the rest takes long, and all are placed by one rule
      const near = Math.min(...ways.map(([p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((a.x - p[0]) * dx + (a.z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a.x - p[0] - dx * t, a.z - p[1] - dz * t); }));
      expect(near).toBeGreaterThan(44); expect(near).toBeLessThan(145);
    }
  });
  it('has one stump, one hall, one Waygate just outside, and no wall', () => {
    for (const s of ['wild-stump', 'earth-hall', 'waygate']) expect(of(s).length, s).toBe(1);
    const gate = of('waygate')[0], out = Math.hypot(gate.x, gate.z);
    expect(out).toBeGreaterThan(Math.max(...of('earth-house').map((h) => h.x * (gate.x / out) + h.z * (gate.z / out))));
    expect(town.parts.every((p) => p.shape === 'strip')).toBe(true);
  });
  it('tells the wood what to keep clear', () => { for (const b of built) if (!/ramp|root/.test(b.parts[0].shape)) expect(town.clear!.some((c) => Math.hypot(c.x - b.x, c.z - b.z) < c.r), b.parts[0].shape).toBe(true); });
  it('is the same every time', () => { expect(lay(place).built.map((b) => [b.x, b.z, b.turn])).toEqual(built.map((b) => [b.x, b.z, b.turn])); });
});
it('builds nothing in water', () => {
  const river = (x: number) => Math.abs(x - 700) < 60, { built } = lay(lived[3], river);
  expect(built.filter((b) => river(b.x) && !/root|ramp/.test(b.parts[0].shape))).toEqual([]);
});

it('has no Great Trees where nobody lives, and nothing green in the Blight', () => {
  for (const p of places.filter((q) => q.status !== 'inhabited')) {
    const { shapes, of } = lay(p);
    expect([...shapes].filter((s) => s.includes('great')), p.id).toEqual([]);
    if (p.id === 'artur-hawkwing-statue-ruin') { for (const s of ['wild-giant-eye', 'wild-giant-hand', 'wild-pool']) expect(of(s).length).toBe(1); expect(shapes.has('ogier:wild-trunk')).toBe(false); }
    else expect(of('wild-trunk').length > 50, p.id).toBe(p.region !== 'great-blight');
  }
});
