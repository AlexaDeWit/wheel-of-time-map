import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Line, Place, World, XY } from '../../contracts';
import type { Pose } from '../../flight/rig';
import { inRing } from '../ui/feature';
import { mayRead, NOVELS } from '../ui/reading';
import { along, loadBook, peopleIn, roadOf, strays, traced, travellers, type Book } from './books';
import { headingAt, Ride, secondsFor, type Land } from './ride';
import { Ways } from './ways';

const read = <T,>(name: string) => JSON.parse(readFileSync(`world/skeleton/${name}.json`, 'utf8')) as T;
const meta = read<World['meta']>('meta'), lap = meta.xMax - meta.xMin;
const rings = Object.values(read<{ rings: Record<string, XY[][]> }>('coasts').rings).flat();
const rivers = read<{ features: { id: string; kind: string; path?: number[][]; points?: number[][] }[] }>('geometry').features.filter((f) => f.kind === 'river');
const line = (id: string, type: Line['type'], points: readonly (readonly number[])[]): Line => ({ id, name: id, type, importance: 1, confidence: 'high', points: points.map((p) => [p[0], p[1], 0, 0]) });
const world = {
  meta, regions: [], places: read<Place[]>('places'),
  lines: [...read<Line[]>('lines'), ...rings.map((r, i) => line(`coast-${i}`, 'coast', r)), ...rivers.map((r) => line(r.id, 'river', (r.path ?? r.points)!))],
} as unknown as World;
const ways = new Ways(world.lines, lap);
const LAST = NOVELS.at(-1)!;
const long = (w: readonly XY[]) => w.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - w[i][0], p[1] - w[i][1]), 0);

let books: Book[] = [];
beforeAll(async () => { books = await Promise.all(traced.map(loadBook)); });

describe('the record', () => {
  it('finds every traced book', () => { expect(strays).toEqual([]); expect(traced.length).toBeGreaterThanOrEqual(6); expect(books.map((b) => b.book)).toEqual(traced); });
  it('reads who travels', () => {
    expect(peopleIn(['Nynaeve, from Baerlon', 'Rhuarc and his Aiel', 'his drivers', 'Faile, Bain and Chiad from the Aybara farm on', 'Maidens and Red Shields', 'Zarine, from Remen on', 'Harine din Togara', 'Valan Luca\u2019s show', 'eight more Aes Sedai']))
      .toEqual(['Nynaeve', 'Rhuarc', 'Faile', 'Bain', 'Chiad', 'Harine din Togara']);
  });
  it('offers the people one would look for', () => {
    expect(travellers(books[0]).map((t) => t.name).sort()).toEqual(['Egwene', 'Elyas', 'Lan', 'Loial', 'Mat', 'Moiraine', 'Nynaeve', 'Perrin', 'Rand', 'Thom']);
    for (const b of books) if (b.book !== 'NS') expect(travellers(b).slice(0, 12).map((t) => t.name), b.title).toContain('Rand'); // New Spring is before Rand's time
    const eight = travellers(books.find((b) => b.book === 'TPoD')!).map((t) => t.name);
    expect(eight).toContain('Hopwil');
    for (const n of ['Eben Hopwil', 'Tear', 'Cairhien']) expect(eight).not.toContain(n);
    const three = travellers(books[2]).map((t) => t.name);
    expect(three).toContain('Faile');
    expect(three).not.toContain('Zarine');
  });
});

describe('spoilers', () => {
  it('shows nothing until one says what one has read, and nothing from later books', () => {
    expect(roadOf(books[0], 'Rand', null, world, ways).stops).toEqual([]);
    expect(roadOf(books[1], 'Rand', 'EotW', world, ways).stops).toEqual([]);
    expect(mayRead('TSR', 'TSR')).toBe(true);
    expect(mayRead('unheard-of', LAST)).toBe(false);
  });
  it('leaves out a stop that a later book explains', () => {
    const has = (upTo: string) => roadOf(books[0], 'Rand', upTo, world, ways).stops.some((s) => s.title.includes('Ghenjei'));
    expect([has('EotW'), has('TDR'), has('TSR')]).toEqual([false, false, true]);
  });
});

describe('roads', () => {
  it('leads everyone somewhere, over the ground only where they crossed it', () => {
    for (const b of books) for (const { name } of travellers(b)) {
      const { stops } = roadOf(b, name, LAST, world, ways);
      expect(stops.length, `${b.title}: ${name}`).toBeGreaterThan(1);
      stops.forEach((s, i) => {
        const at = `${b.title}: ${name}, ${s.title}`;
        expect(s.pos.every(Number.isFinite), at).toBe(true);
        if (['gateway', 'ways', 'portal-stone', 'power', 'dream'].includes(s.record.by ?? '')) expect(s.way, at).toBeNull();
        if (!s.way) return;
        const a = stops[i - 1].pos, straight = Math.hypot(s.way[0][0] - s.way.at(-1)![0], s.way[0][1] - s.way.at(-1)![1]);
        expect(s.way[0], at).toEqual(a);
        if (!['ship', 'riverboat'].includes(s.record.by ?? '')) expect(long(s.way), at).toBeLessThan(straight * 1.41 + 1);
      });
    }
  });
  it('leaves out the stretches someone missed, and keeps a stop they only joined for', () => {
    const titles = (b: number, who: string) => roadOf(books[b], who, LAST, world, ways).stops.map((s) => s.title);
    expect(titles(0, 'Thom').at(-1)).toBe('Whitebridge');
    expect(titles(0, 'Nynaeve')[0]).toBe('Baerlon');
    expect(titles(2, 'Faile')[0]).toBe('Remen');
    expect(titles(4, 'Mat')).toContain('Caemlyn');
  });
  it('tells only what that person was there for', () => {
    const mat = roadOf(books[1], 'Mat', LAST, world, ways).stops, perrin = roadOf(books[1], 'Perrin', LAST, world, ways).stops;
    expect(mat.every((s) => !s.record.who || s.record.who.join().includes('Mat'))).toBe(true);
    expect(perrin.length).toBeGreaterThan(mat.length);
  });
  it('finds a region, and crosses no ground in a dream', () => {
    const some = world.regions.find((r) => !world.places.some((p) => p.id === r.id) && !world.lines.some((l) => l.id === r.id))!;
    const src = [{ book: 'AMoL', ch: 1 }], stops = [{ at: 'caemlyn' }, { near: [some.id], by: 'dream' as const }].map((s) => ({ ...s, what: '', basis: 'book' as const, src }));
    const { stops: [, wood] } = roadOf({ book: 'AMoL', title: '', spoils: 'AMoL', journeys: [{ id: 'x', name: 'x', book: 'AMoL', order: 1, who: ['Perrin'], stops }] }, 'Perrin', LAST, world, ways);
    expect(wood).toMatchObject({ title: `In or near ${some.name}`, sure: false, way: null, pos: some.labelAt });
  });
  it('keeps ships at sea', () => {
    const all = books.flatMap((b) => travellers(b).filter(({ name }) => b.journeys.some((j) => peopleIn(j.who).includes(name) && j.stops.some((s) => s.by === 'ship')))
      .flatMap(({ name }) => roadOf(b, name, LAST, world, ways).stops.filter((s) => s.way && s.record.by === 'ship')));
    const ships = [...new Map(all.map((s) => [s.record, s])).values()], near = rings.filter((ring) => ring.some((p) => p[0] > -2500 && p[0] < 500 && p[1] < 100 && p[1] > -2500)), water = world.lines.filter((l) => l.type === 'river').flatMap((l) => l.points.slice(1).flatMap((q, i) => [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t) => l.points[i].map((v, k) => v + (q[k] - v) * t))));
    expect(ships.length).toBeGreaterThan(2);
    for (const s of ships) {
      const miles = long(s.way!), n = Math.ceil(miles / 8);
      const ashore: boolean[] = [];
      for (let i = 0; i <= n; i++) {
        const p = along(s.way!, i / n);
        ashore.push(near.some((r) => inRing(p[0], p[1], r, lap)) && !water.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 25)); // neither at sea nor on a river
      }
      // The ends are the way between a place and its shore. That is longest from Tremalking, whose place is the middle of the island.
      const out = ashore.indexOf(false), back = ashore.lastIndexOf(false), at = `${s.journey.name}, to ${s.title}: miles over land of ${miles.toFixed(0)}`, each = miles / n;
      expect(out, at).toBeGreaterThanOrEqual(0);
      expect(Math.max(out, n - back) * each, `${at}, at an end`).toBeLessThan(70);
      expect(ashore.slice(out, back).filter(Boolean).length * each, `${at}, on the way`).toBeLessThan(30);
    }
  });
});

describe('a ride', () => {
  const land: Land = { ground: (p) => 0.3 + 0.2 * Math.sin(p[0] / 9), move: (p, e, n) => [p[0] + e, p[1] + n], delta: (a, b) => b - a };
  const bend = { length: 120, place: (s: number) => (s < 60 ? { x: s, y: 0 } : { x: 60, y: s - 60 }) }; // a sharp corner
  const start: Pose = { p: [-4, 1], y: 3, heading: 20, pitch: -40 };
  const fly = (ride: (dt: number) => Pose | null, dt = 1 / 60) => { const all: Pose[] = []; for (let p = ride(dt); p; p = ride(dt)) all.push(p); return all; };
  it('moves smoothly, from where the camera was to above the next stop', () => {
    const r = new Ride(land, start), all = fly(r.along(bend, [1.5, 3])), end = all.at(-1)!;
    expect(all.length / 60).toBeCloseTo(secondsFor(120), 0);
    expect(Math.hypot(all[0].p[0] - start.p[0], all[0].p[1] - start.p[1])).toBeLessThan(0.05);
    expect(end.y).toBeCloseTo(3 + land.ground([60, 60]), 0);
    const off = [60 - end.p[0], 60 - end.p[1]];
    expect(Math.hypot(...off)).toBeCloseTo(3 / Math.tan((33 * Math.PI) / 180), 0);
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]], turn = Math.abs(((b.heading - a.heading + 540) % 360) - 180);
      expect(turn).toBeLessThan(1.2);
      expect(Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) * 60).toBeLessThan(b.y * 2.2);
    }
  });
  it('goes on from where one stopped', () => {
    const shares: number[] = [];
    new Ride(land, start).along(bend, [1, 1], 0.4, (s) => shares.push(s))(1 / 60);
    expect(shares[0]).toBeGreaterThan(0.4);
    expect(shares[0]).toBeLessThan(0.41);
  });
  it('turns to the way on while it rests', () => {
    const r = new Ride(land, start), all = fly(r.rest([0, 0], 2, 8, headingAt(bend, 0, 3, land)));
    expect(all.at(-1)!.heading).toBeCloseTo(90, -1);
  });
});
