// That the stones and the things on a town's streets lie where they should: on the streets, clear of houses and of each other.
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { Way } from '../../core/ways';
import { THINGS, type Thing } from '../../kits/streets/things';
import { boxes, keepers, laySteps, paves, reached, stonesOfDistrict, thingsIn } from './laying';
import { madeOf, stonesIn } from './paved';
import { planTown, type Part, type Setting } from './plan';
import { Walkable, walkOf } from './spot';
import { atStall, onBench, type Walker } from '../townsfolk/rounds';

const all = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const place = (o: Partial<Place>) => ({ id: 'somewhere', name: 'Somewhere', type: 'town', region: null, pos: [0, 0], importance: 3, status: 'inhabited', culture: 'andoran', ...o }) as Place;
const open: Setting = { roads: [0, 2.5], blocked: (x, z) => x < -700 && z > 400 };
const made = (p: Place) => { const town = planTown(p, open), houses = new Walkable(walkOf(town)); return { town, houses, laying: all(laySteps(p, town, (x, z, r) => houses.solid(x, z, r)))! }; };
const ALL = { x0: -5000, z0: -5000, x1: 5000, z1: 5000 };
const key = (p: Part) => `${p.shape} ${p.x.toFixed(3)} ${p.z.toFixed(3)}`;

describe.each([['baerlon', 'town', 'andoran'], ['falme', 'town', 'toman-head'], ['darein', 'village', 'tar-valon'], ['fal-dara', 'fortress', 'shienaran']])('the streets of %s', (id, type, culture) => {
  const p = place({ id, type: type as Place['type'], culture }), { town, houses, laying } = made(p), stones = all(stonesOfDistrict(laying, ALL, town)), beds = stones.filter((s) => !/:(kerb|drain|weeds)$/.test(s.shape));
  const paved = laying.stretches.filter((s) => s.stones);
  it('have stones, on paved ground and on dry land alone', () => {
    expect(beds.length).toBeGreaterThan(300);
    expect(beds.filter((b) => open.blocked(b.x, b.z)).map(key)).toEqual([]);
    expect(beds.filter((b) => !laying.squares.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < (q.w + q.d) / 2) && !paved.some((s) => s.way.off(b.x, b.z) < s.width / 2)).map(key)).toEqual([]);
    for (const s of town.streets) expect(s.way === Way.Paved, `${s.width}`).toBe(!!stonesIn(p, s));
  });
  it('have hardly a bed that lies on another', () => {
    let over = 0;
    const by = [...beds].sort((a, b) => a.x - b.x);
    for (let i = 0; i < by.length; i++) for (let j = i + 1; j < by.length && by[j].x - by[i].x < 4; j++) if (Math.hypot(by[i].x - by[j].x, by[i].z - by[j].z) < Math.min(by[i].w, by[i].d, by[j].w, by[j].d) * 0.45) over++;
    expect(over / beds.length).toBeLessThan(0.004);
  });
  it('are the same however the town is cut up', () => {
    const cut = [[-5000, 0], [0, 5000]].flatMap(([x0, x1]) => [[-5000, 130], [130, 5000]].flatMap(([z0, z1]) => all(stonesOfDistrict(laying, { x0, z0, x1, z1 }, town)))).map(key).sort();
    expect(cut).toEqual(stones.map(key).sort());
    expect(paves(laying, ALL)).toBe(true);
    expect(paves(laying, { x0: 9000, z0: 9000, x1: 9900, z1: 9900 })).toBe(false);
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

describe('the great avenues of Caemlyn', () => {
  const { town, laying } = (() => { const p = place({ id: 'caemlyn', type: 'city' }), town = planTown(p, { roads: [0, 1.57, 3.14, -1.57], blocked: () => false }); return { town, laying: all(laySteps(p, town, () => false))! }; })();
  const beds = all(stonesOfDistrict(laying, { x0: -900, z0: -900, x1: 900, z1: 900 }, town)).filter((s) => !/:(kerb|drain|weeds)$/.test(s.shape)), planted = laying.stretches.filter((s) => s.street.open);
  it('leave the strip for the trees in their middle free of stones, up to where they meet', () => {
    expect(planted.length).toBeGreaterThan(3);
    for (const b of beds) for (const s of planted) if (s.way.off(b.x, b.z) < s.street.open! / 2 && Math.min(...[s.way.at(0), s.way.at(s.way.length)].map((e) => Math.hypot(e.x - b.x, e.z - b.z))) > s.street.open! / 2) expect(laying.stretches.some((o) => o !== s && o.width > s.width && o.way.off(b.x, b.z) < o.width / 2), key(b)).toBe(true);
  });
  it('have stones all over where they meet and where they part', () => {
    const by = new Set(beds.map((b) => `${Math.floor(b.x / 20)} ${Math.floor(b.z / 20)}`)), near = (x: number, z: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => by.has(`${Math.floor(x / 20) + i} ${Math.floor(z / 20) + j}`)));
    const bare: string[] = [];
    for (let x = -850; x <= 850; x += 17) for (let z = -850; z <= 850; z += 17) { const on = planted.filter((s) => s.way.off(x, z) < s.width / 2 - 8); if (on.length && on.every((s) => s.way.off(x, z) > s.street.open! / 2 + 8 || on.length > 2) && !near(x, z)) bare.push(`${x} ${z}`); }
    expect(bare).toEqual([]);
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
  it('reach every corner of a great square that nobody sells in, and show the pattern in its paving', () => {
    const p = place({ id: 'tar-valon', type: 'city', culture: 'tar-valon' }), town = planTown(p, { roads: [0, 2.5], blocked: () => false }), laying = all(laySteps(p, { ...town, streets: [] }, () => false))!, bare = laying.squares.filter((q) => q.bare !== undefined), asked = new Set<string>();
    reached(laying, 275, (x, z) => asked.add(`${Math.floor(x / 1100)}/${Math.floor(z / 1100)}`));
    expect(bare.length).toBe(5);
    for (const { x, z, w, d } of bare) for (const u of [-0.49, 0, 0.49]) for (const v of [-0.49, 0, 0.49]) expect(asked).toContain(`${Math.floor((x + u * w) / 1100)}/${Math.floor((z + v * d) / 1100)}`);
    expect(laying.things.filter((t) => bare.some((q) => Math.abs(q.x - t.x) < q.w / 2 && Math.abs(q.z - t.z) < q.d / 2))).toEqual([]);
    const shades = all(stonesOfDistrict(laying, { x0: 300, z0: 300, x1: 900, z1: 900 }, town)).map((s) => s.shade), dark = shades.filter((s) => s < 0.5).length;
    expect(dark).toBeGreaterThan(40);
    expect(dark).toBeLessThan(shades.length * 0.25);
  });
  it('stand on stones inside the walls of Tear, with mud outside', () => {
    const paved = tear.town.streets.filter((s) => s.way === Way.Paved), dirt = tear.town.streets.filter((s) => s.way === Way.Dirt), out = (s: { pts: readonly (readonly [number, number])[] }) => Math.hypot(...s.pts[s.pts.length >> 1]);
    expect(Math.min(paved.length, dirt.length)).toBeGreaterThan(5);
    expect(Math.max(...paved.map(out))).toBeLessThan(tear.town.radius * 0.75);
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
