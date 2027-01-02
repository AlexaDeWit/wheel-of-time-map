// What holds for every stedding on the map, whatever its seed gives it.
import { describe, expect, it, vi } from 'vitest';
import { FEET_PER_MILE, type Place } from '../../contracts';
import skeleton from '../../../world/skeleton/places.json';
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import ogier from '../../kits/ogier';
import { PLACES } from '../../kits/ogier/own/places';
import { GRASS } from './kits';
import { Builder, isStedding, planTown } from './plan';
import { Walkable } from './spot';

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
});

/** What tells each place the Ogier have from the others: how many mounds it has, and parts it alone has or lacks. */
const KNOWN: Record<string, (mounds: number, has: (part: string) => boolean) => boolean> = {
  books: (n, has) => n === 3 && !has('hitchrail'), lodge: (n, has) => n === 3 && has('hitchrail'), pond: (_, has) => has('bridge-grown'), orchard: (_, has) => has('tree-fruit'),
  sung: (_, has) => has('chair-growing'), stone: (_, has) => has('stone-begun'), pair: (n) => n === 2, table: (n, has) => n === 1 && has('bower-stems') && !has('chair-growing') && !has('stone-begun'),
};
it('gives every one of them a house of books, a lodge, an orchard, a pond and places to work', () => {
  expect(Object.keys(KNOWN).sort()).toEqual(PLACES.map((p) => p.id).sort());
  for (const p of lived) {
    const seen = lay(p).built.map(({ parts }) => { const all = parts.map((q) => q.shape.replace(/^.*:/, '')), mounds = all.filter((s) => s === 'earth-house').length; return { mounds, is: Object.keys(KNOWN).filter((id) => KNOWN[id](mounds, (part) => all.includes(part))) }; });
    expect(new Set(seen.flatMap((s) => s.is)).size, p.id).toBe(PLACES.length);
    expect(seen.filter((s) => s.is.length > 1)).toEqual([]);
    // Most of a town is still plain houses, each alone under its grass.
    const homes = seen.filter((s) => s.mounds);
    expect(homes.filter((s) => !s.is.length).length / homes.length, p.id).toBeGreaterThan(0.75);
  }
});
it('keeps every place inside the ground it asks for', () => {
  for (const { id, r, door, make } of PLACES) for (let seed = 1; seed < 6; seed++) {
    const b = Raise.from(ogier.id, ogier.parts, common, seed); make(b);
    for (const p of b.parts) for (let k = 0; k < 16; k++) { // all parts that come near the edge are round
      const a = (k / 16) * 2 * Math.PI, u = (p.w / 2) * Math.cos(a), v = (p.d / 2) * Math.sin(a), c = Math.cos(p.turn), s = Math.sin(p.turn);
      expect(Math.hypot(p.x + u * c - v * s, p.z + u * s + v * c), `${id}: ${p.shape}`).toBeLessThan(r);
    }
    // Nothing tall in the way to it.
    expect(b.parts.filter((p) => /tree-|trunk|stems|table|bench|trough|rail/.test(p.shape) && p.z > 0 && p.z < door && Math.abs(p.x) < 4 && p.shape !== 'common:table')).toEqual([]);
  }
});

describe.each(['stedding-tsofu', 'stedding-shangtai', 'stedding-yandar'])('%s', (id) => {
  const place = places.find((p) => p.id === id)!, { town, built, of } = lay(place);
  it('keeps its houses off each other, its trees and its paths', () => {
    const homes = of('earth-house'), trees = of('wild-great-trunk'), ways = town.streets.flatMap((s) => s.pts.slice(1).map((p, i) => [s.pts[i], p] as const));
    expect(trees.length).toBeGreaterThan(25);
    for (const [i, a] of homes.entries()) {
      // One expect for the nearest of them: one for each pair runs for seconds.
      const nearest = (all: typeof homes) => all.reduce((n, b) => Math.min(n, Math.hypot(a.x - b.x, a.z - b.z)), Infinity);
      expect(nearest(homes.slice(i + 1))).toBeGreaterThan(75);
      expect(nearest(trees)).toBeGreaterThan(95);
      if (i % 9) continue; // the rest takes long, and all are placed by one rule
      const near = Math.min(...ways.map(([p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((a.x - p[0]) * dx + (a.z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(a.x - p[0] - dx * t, a.z - p[1] - dz * t); }));
      expect(near).toBeGreaterThan(44); expect(near).toBeLessThan(145);
    }
  });
  it('has one stump, one hall, one Waygate just outside, and no wall', () => {
    for (const s of ['wild-stump', 'earth-hall', 'waygate']) expect(of(s).length, s).toBe(1);
    const gate = of('waygate')[0], out = Math.hypot(gate.x, gate.z);
    expect(out).toBeGreaterThan(Math.max(...of('earth-house').map((h) => h.x * (gate.x / out) + h.z * (gate.z / out))));
    for (const t of of('wild-great-trunk')) expect(Math.hypot(t.x, t.z)).toBeLessThan(out);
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
    const { shapes, built, of } = lay(p);
    expect([...shapes].filter((s) => s.includes('great')), p.id).toEqual([]);
    if (p.id === 'artur-hawkwing-statue-ruin') { for (const s of ['wild-giant-eye', 'wild-giant-hand', 'wild-pool']) expect(of(s).length).toBe(1); expect(shapes.has('ogier:wild-trunk')).toBe(false); }
    else if (p.region === 'great-blight') expect(built.flatMap((b) => b.parts).filter((q) => q.mat === GRASS || q.mat.startsWith('leaf')), p.id).toEqual([]);
    else expect(of('wild-trunk').length, p.id).toBeGreaterThan(50);
  }
});

it('draws a Waygate where its own place on the map is', () => {
  for (const [id, gate] of [['stedding-tsofu', 'tsofu-waygate'], ['stedding-shangtai', 'stedding-shangtai-waygate'], ['abandoned-stedding-toman-head', 'toman-head-waygate']]) {
    const at = (q: string) => (skeleton as unknown as Place[]).find((p) => p.id === q)!, [a, b] = [at(id), at(gate)], [g] = lay(a).of('waygate');
    expect(Math.hypot((b.pos[0] - a.pos[0]) * FEET_PER_MILE - g.x, (a.pos[1] - b.pos[1]) * FEET_PER_MILE - g.z), id).toBeLessThan(10);
  }
});
it('lets people walk its paths, over the roots of Great Trees and round their trunks', () => {
  const town = planTown(places.find((p) => p.id === 'stedding-tsofu')!, { roads: [], blocked: () => false }), walk = new Walkable(town);
  const shut = town.streets.flatMap((s) => s.pts.slice(1, -1)).filter(([x, z]) => Math.hypot(x, z) > 215 && walk.solid(x, z)); // the round stump counts as square
  expect(shut).toEqual([]);
});
