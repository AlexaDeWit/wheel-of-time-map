// That the paving and the things on a town's streets lie where they should: on the streets, clear of houses and of each other.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { hillsOf, riseFt } from '../../core/hills';
import { COURSES, Way } from '../../core/ways';
import { THINGS, type Thing } from '../../kits/streets/things';
import { runs } from './paint';
import { boxes, keepers, laySteps, thingsIn } from './laying';
import { madeOf, stonesIn } from './paved';
import { planTown, type Setting } from './plan';
import { Walkable, walkOf } from './spot';
import { atStall, onBench, type Walker } from '../townsfolk/rounds';

const all = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const place = (o: Partial<Place>) => ({ id: 'somewhere', name: 'Somewhere', type: 'town', region: null, pos: [0, 0], importance: 3, status: 'inhabited', culture: 'andoran', ...o }) as Place;
const open: Setting = { roads: [0, 2.5], blocked: (x, z) => x < -700 && z > 400 };
const made = (p: Place) => { const town = planTown(p, open), houses = new Walkable(walkOf(town)); return { town, houses, laying: all(laySteps(p, town, (x, z, r) => houses.solid(x, z, r)))! }; };
const ALL = { x0: -5000, z0: -5000, x1: 5000, z1: 5000 };

describe.each([['baerlon', 'town', 'andoran'], ['falme', 'town', 'toman-head'], ['darein', 'village', 'tar-valon'], ['fal-dara', 'fortress', 'shienaran']])('the streets of %s', (id, type, culture) => {
  const p = place({ id, type: type as Place['type'], culture }), { town, houses, laying } = made(p);
  it('have the stones that are known of their people, as paint and never as parts', () => {
    expect(town.streets.some((s) => s.way === Way.Paved)).toBe(true);
    for (const s of town.streets) { const stones = stonesIn(p, s); expect(s.way === Way.Paved, `${s.width}`).toBe(!!stones); if (stones) expect(COURSES[(s.stone! >> 6) & 15]).toBe(stones.kind); }
    expect(all(thingsIn(laying, ALL)).filter((q) => COURSES.some((c) => q.shape.includes(`:${c}-`))).map((q) => q.shape)).toEqual([]);
  });
  it('have things along them, clear of houses, and room in the middle', () => {
    expect(laying.things.length).toBeGreaterThan(30);
    for (const t of laying.things) {
      const { deep } = THINGS[t.name] as Thing;
      expect(houses.solid(t.x, t.z, deep / 2), t.name).toBe(false);
      for (const s of laying.stretches) expect(s.way.off(t.x, t.z), `${t.name} on a street of ${s.width}`).toBeGreaterThan(s.width / 2 - Math.max(deep / 2 + 0.6, s.width * 0.2));
    }
    const parts = all(thingsIn(laying, ALL));
    expect(parts.length).toBeGreaterThan(laying.things.length);
    expect(parts.every((q) => q.root && [q.x, q.z, q.up].every(Number.isFinite))).toBe(true);
    const walk = new Walkable(walkOf({ ...town, solid: [...town.solid ?? [], ...boxes(laying)] }));
    // All of them are solid but a graveyard, which is open inside its fence.
    expect(laying.things.every((t) => walk.solid(t.x, t.z) !== !!(THINGS[t.name] as Thing).gate)).toBe(true);
    expect(walk.spot(0, 0)).not.toBeNull();
    // Whoever sells and sits there is clear of the houses, and looks at the street.
    const { stalls, benches } = keepers(laying), folk: Walker[] = [];
    for (let i = 0; i < stalls.length; i += 5) folk.push(...atStall(stalls[i], stalls[i + 1], stalls[i + 2], stalls[i + 4], i, (x, z, r) => walk.solid(x, z, r)));
    for (let i = 0; i < benches.length; i += 4) folk.push(...onBench(benches[i], benches[i + 1], benches[i + 2], i));
    expect(folk.length).toBeGreaterThan(5);
    for (const { loop: { at }, does } of folk) expect(houses.solid(at[0], at[1], 0.2), does).toBe(false);
  });
});

describe('the markets of Abila and Tear', () => {
  const at = (o: Partial<Place>) => { const p = place(o), town = planTown(p, { roads: [0, 1.57, 3.14, -1.57], blocked: () => false }); return { town, laying: all(laySteps(p, town, () => false))! }; };
  const tear = at({ id: 'tear-city', type: 'city', culture: 'tairen' }), abila = at({ id: 'abila', culture: 'altaran' });
  it('have stalls that face a planned square, and none that stand in each other', () => {
    for (const { laying: { squares, things } } of [abila, tear]) {
      const stalls = squares.map((q) => things.filter((t) => Math.hypot(t.x - q.x, t.z - q.z) < Math.min(q.w, q.d) / 2));
      expect(stalls.flat().length).toBeGreaterThan(20);
      squares.forEach((q, i) => { if (!q.ring) for (const t of stalls[i]) expect((q.x - t.x) * -Math.sin(t.turn) + (q.z - t.z) * Math.cos(t.turn), `${t.name} ${t.x} ${t.z}`).toBeGreaterThan(0); });
      const near = [...things].sort((a, b) => a.x - b.x);
      near.forEach((a, i) => { for (let j = i + 1; j < near.length && near[j].x - a.x < 3; j++) expect(Math.hypot(near[j].x - a.x, near[j].z - a.z), `${a.name} ${near[j].name}`).toBeGreaterThan(Math.min((THINGS[a.name] as Thing).deep, (THINGS[near[j].name] as Thing).deep) * 0.5); });
    }
  });
  it('leave a great square alone that nobody sells in, and show the pattern in its paving', () => {
    const p = place({ id: 'tar-valon', type: 'city', culture: 'tar-valon' }), town = planTown(p, { roads: [0, 2.5], blocked: () => false }), laying = all(laySteps(p, { ...town, streets: [] }, () => false))!, bare = laying.squares.filter((q) => q.bare !== undefined);
    expect(bare.length).toBe(5);
    expect(laying.things.filter((t) => bare.some((q) => Math.abs(q.x - t.x) < q.w / 2 && Math.abs(q.z - t.z) < q.d / 2))).toEqual([]);
    expect(town.lanes.filter((l) => l.over && l.stone !== undefined && l.stone >> 10 < 25).length).toBeGreaterThan(8);
  });
  it('have great blocks on the avenues of Tar Valon, and stones on both sides up to the houses', () => {
    const { town } = at({ id: 'tar-valon', type: 'city', culture: 'tar-valon' }), avenues = town.lanes.filter((l) => l.worn && l.width > 90);
    expect(avenues.length).toBeGreaterThan(8);
    expect(avenues.filter((l) => l.way !== Way.Paved || l.stone === undefined)).toEqual([]);
    for (const l of avenues) expect(runs(town, l.pts).length, String(l.pts)).toBe(1); // one that starts out in the river is never painted
  });
  it('stand on stones inside the walls of Tear, with mud outside', () => {
    const paved = tear.town.streets.filter((s) => s.way === Way.Paved), dirt = tear.town.streets.filter((s) => s.way === Way.Dirt), out = (s: { pts: readonly (readonly [number, number])[] }) => Math.hypot(...s.pts[s.pts.length >> 1]);
    expect(Math.min(paved.length, dirt.length)).toBeGreaterThan(5);
    expect(Math.max(...paved.map(out))).toBeLessThan(tear.town.radius * 0.75);
  });
});

describe('courts and squares round a great building', () => {
  const PLACES = JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as Place[];
  it.each(['caemlyn', 'far-madding', 'star-juggler-village'])('lie on the land of %s and not in the air over its hill', (id) => {
    const { parts, details, lanes } = planTown(PLACES.find((p) => p.id === id)!, { roads: [0, 1.57, 3.14, -1.57], blocked: () => false }), land = (x: number, z: number) => riseFt(hillsOf(id), x, z), adrift: string[] = [];
    for (const p of [...parts, ...details]) {
      if (!p.root || p.h > 1.5 || p.up > 1 || p.w * p.d < 600) continue;
      const c = Math.cos(p.turn), s = Math.sin(p.turn);
      for (const [u, v] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { const off = land(p.x + u * p.w * c - v * p.d * s, p.z + u * p.w * s + v * p.d * c) - land(p.root.x, p.root.z); if (Math.abs(off) > 1.5) adrift.push(`${p.shape} ${p.x | 0} ${p.z | 0} ${off.toFixed(1)}`); }
    }
    expect(adrift).toEqual([]);
    expect(lanes.some((l) => l.lonely && l.over && l.way === Way.Paved && l.stone !== undefined)).toBe(true);
  });
});

describe('what a street is made of', () => {
  const street = (width: number) => ({ pts: [[0, 0], [50, 0], [100, 0]] as [number, number][], width, canal: false }), way = (o: Partial<Place>, width: number, inner = false) => madeOf(place(o), [street(width)], () => inner)[0].way;
  it('follows the books where they tell', () => {
    expect([way({ id: 'baerlon' }, 30), way({ id: 'baerlon' }, 14)]).toEqual([Way.Paved, Way.Dirt]);
    expect([way({ id: 'jurador', culture: 'altaran' }, 30), way({ id: 'jurador', culture: 'altaran' }, 14)]).toEqual([Way.Paved, Way.Paved]);
    expect(way({ id: 'maerone', culture: 'cairhienin', type: 'village' }, 30)).toBe(Way.Dirt);
    expect(way({ id: 'bandar-eban', culture: 'domani', type: 'city' }, 46)).toBe(Way.Dirt);
    expect([way({ id: 'lugard', culture: 'murandian', type: 'city' }, 46), way({ id: 'lugard', culture: 'murandian', type: 'city' }, 46, true)]).toEqual([Way.Dirt, Way.Paved]);
  });
  it('is dirt in a village, and is left as the plan has it', () => {
    expect(way({ type: 'village' }, 30)).toBe(Way.Dirt);
    expect(madeOf(place({}), [{ ...street(40), way: Way.Dirt }])[0].way).toBe(Way.Dirt);
    expect(stonesIn(place({}), { ...street(40), way: Way.Dirt })).toBeNull();
    expect(stonesIn(place({ status: 'destroyed' }), street(40))).toBeNull();
  });
});
