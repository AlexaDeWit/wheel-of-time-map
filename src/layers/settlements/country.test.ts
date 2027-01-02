// Open country: how settled it is, and what stands there.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Biome, type Line, type Place, type Region, type XY } from '../../contracts';
import country from '../../../world/country.json';
import { Tilth } from '../../farmland/tilth';
import { hashText } from './random';
import { COUNTRY, countrySteps, type Country } from './country';
import { bareFt, LEVELS, livedIn, suburbs } from './lived';
import type { Setting } from './plan';
import { Walkable } from './spot';
import { at as on, type When } from '../../story/when';

const read = <T,>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;
const places = read<Place[]>('world/skeleton/places.json'), lines = read<Line[]>('world/skeleton/lines.json'), regions = read<Region[]>('world/skeleton/regions.json');
const told = read<{ stretches: { id: string; farms: string }[]; outskirts: { near: string[] }[] }>('research/countryside.json');
const lived = livedIn({ places, lines, regions }), at = (id: string, east = 0, north = 0): XY => { const [x, y] = places.find((p) => p.id === id)!.pos; return [x + east, y + north]; };

describe('how settled the land is', () => {
  it('follows the research, and names only what exists', () => {
    for (const z of country.zones as { id: string; farms: string; region?: string; place?: string; road?: string[] }[]) {
      expect(told.stretches.find((s) => s.id === z.id)?.farms, z.id).toBe(z.farms);
      expect(z.farms in LEVELS, z.id).toBe(true);
      for (const id of z.road ?? (z.place ? [z.place] : [])) expect(places.some((p) => p.id === id), id).toBe(true);
      if (z.region) expect(regions.some((r) => r.id === z.region), z.region).toBe(true);
    }
    for (const s of told.stretches) expect(country.zones.some((z) => z.id === s.id), s.id).toBe(true);
    for (const o of told.outskirts) expect(o.near.some((id) => id in country.suburbs), o.near.join()).toBe(true);
  });
  it('leaves empty what the books leave empty', () => {
    for (const id of ['aiel-waste', 'great-blight', 'blasted-lands']) expect(lived.level(regions.find((r) => r.id === id)!.labelAt), id).toBe(0);
    expect(lived.level(at('caemlyn', 20))).toBeGreaterThan(3);
    expect(lived.level(at('cairhien-city', 40, -5))).toBeLessThan(1.2);
    expect(lived.level(regions.find((r) => r.id === 'caralain-grass')!.labelAt)).toBeLessThan(1);
  });
  it('leaves the small islands of the open sea to the birds', () => {
    const ring: Line = { id: 'coast-wild-x-1', name: '', type: 'coast', importance: 5, confidence: 'low', stated: false, src: [], points: [[-4000, -2500, 0, 0], [-3995, -2500, 0, 0], [-3998, -2495, 0, 0], [-4000, -2500, 0, 0]] } as Line;
    const there = livedIn({ places, regions, lines: [...lines, ring] });
    expect([there.level([-3998, -2498]), there.once([-3998, -2498])]).toEqual([0, false]);
    expect(there.level([-3980, -2498])).toBeGreaterThan(0);
  });
  it('sends no houses out where nobody lives, or where the books leave the ground bare', () => {
    for (const p of places) if (p.status !== 'inhabited') expect(suburbs(p), p.id).toBe(0);
    for (const z of country.zones as { farms: string; place?: string }[]) if (z.farms === 'none' && z.place) expect(suburbs(places.find((p) => p.id === z.place)!), z.place).toBe(0);
    expect(suburbs(places.find((p) => p.id === 'caemlyn')!)).toBe(1);
    expect(bareFt('fal-dara')).toBe(6000);
  });
  it('has a farm for every day of the walk from Whitebridge to Caemlyn', () => {
    const [a, b] = [at('whitebridge'), at('caemlyn')];
    for (let t = 0.02; t < 1; t += 0.02) expect(lived.level([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])).toBeGreaterThan(1);
  });
});

const ROAD = { type: 'road' as const, ax: -15_000, az: 900, bx: 15_000, bz: 3000, half: 12 }, RIVER = { type: 'river' as const, ax: -15_000, az: -6000, bx: 15_000, bz: -7000, half: 90 };
function square(id: string, more: Partial<Country> = {}, set: Partial<Setting> = {}, biome = Biome.Grassland, culture = 'andoran', pos: XY = [0, 0]) {
  const level = more.level ?? 3, half = COUNTRY / 2 / 6000, i = hashText(id) % 500, x = i * 7.3, y = i * 3.1;
  const steads = new Tilth({ west: -10_950, lap: 21_900, patches: [], lived: { places: [], lines: [], regions: [] } }, { level: () => level }).steadsIn(x - half, y - half, x + half, y + half).map((s) => ({ kind: s.kind, x: (s.x - x) * 6000, z: (y - s.y) * 6000, R: s.built * 6000, turn: -s.turn }));
  const steps = countrySteps({ id, name: '', type: 'country', culture, region: null, importance: 5, status: 'inhabited', pos } as unknown as Place,
    { roads: [], blocked: () => false, biome: () => biome, ...set }, { level: 3, once: true, lines: [ROAD, RIVER], near: [], steads, ...more });
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}
describe('a square of open country', () => {
  it('is the same on every visit', () => expect(JSON.stringify(square('a').parts)).toBe(JSON.stringify(square('a').parts)));
  it('fills up with its level, and stays inside its square', () => {
    const homes = [0, 0.7, 1.8, 3, 4].map((level) => { let n = 0; for (let k = 0; k < 12; k++) { const t = square(`s${k}`, { level }); n += t.homes.length; for (const p of t.parts) expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeLessThan(COUNTRY / 2); } return n / 12; });
    expect(homes[0]).toBe(0);
    for (let i = 1; i < homes.length; i++) expect(homes[i]).toBeGreaterThan(homes[i - 1] * 1.5);
  });
  it('leaves ruins where people once lived, and none where nobody did', () => {
    let ruins = 0;
    for (let k = 0; k < 20; k++) { ruins += square(`r${k}`, { level: 0 }, {}, Biome.Forest).parts.length; expect(square(`r${k}`, { level: 0, once: false }).parts).toHaveLength(0); }
    expect(ruins).toBeGreaterThan(200);
  });
  it('leaves the road free, and lines it with houses outside a gate only where people live', () => {
    const near = [{ x: -12_000, z: 1100, r: 3000, run: 9000, fields: 5000 }], off = (x: number, z: number) => Math.abs((z - 900) * 30_000 - (x + 15_000) * 2100) / Math.hypot(30_000, 2100);
    for (let k = 0; k < 8; k++) for (const p of square(`g${k}`, { level: 4, near }).parts) if (p.home || p.shape !== 'floor') expect(off(p.x, p.z), p.shape).toBeGreaterThan(ROAD.half);
    expect(square('g', { level: 3, near }).homes.length).toBeGreaterThan(square('g', { level: 3 }).homes.length + 20);
    expect(square('g', { level: 0, near }).homes).toHaveLength(0);
    expect(square('g', { level: 3, near }, {}, Biome.Swamp).homes).toHaveLength(0);
  });
  it.each(['andoran', 'shienaran', 'saldaean'])('gives its villages wells and graves, clear of the road and of all that is built: %s', (culture) => {
    let wells = 0, graves = 0;
    for (let k = 0; k < 24; k++) {
      const t = square(`w${k}`, { level: 3.4 }, {}, Biome.Grassland, culture), there = new Walkable({ ...t, solid: [], details: [] });
      for (const p of t.details) expect(t.spots.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < s.r + 1), 'inside the ground that is kept clear').toBe(true);
      for (const { x, z, turn, w, d } of t.solid!) for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) {
        const px = x + u * w * Math.cos(turn) - v * d * Math.sin(turn), pz = z + u * w * Math.sin(turn) + v * d * Math.cos(turn), at = `w${k}: ${px | 0} ${pz | 0}`;
        expect(Math.abs((pz - 900) * 30_000 - (px + 15_000) * 2100) / Math.hypot(30_000, 2100), at).toBeGreaterThan(ROAD.half);
        expect(there.solid(px, pz, 0.5), at).toBe(false);
      }
      wells += new Set(t.details.filter((p) => /well-|windlass|sweep/.test(p.shape)).map((p) => p.root)).size;
      graves += new Set(t.details.filter((p) => /grave/.test(p.shape)).map((p) => p.root)).size > 5 ? 1 : 0;
    }
    expect(wells).toBeGreaterThan(50);
    expect(graves).toBeGreaterThan(8);
    expect(JSON.stringify(square('w1', { level: 3.4 }, {}, Biome.Grassland, culture).details)).toBe(JSON.stringify(square('w1', { level: 3.4 }, {}, Biome.Grassland, culture).details));
  });
  it('leaves a burned village its wells and graves, with nobody\'s washing', () => {
    const shapes = (now: When) => { const out: string[] = []; for (let k = 0; k < 24; k++) for (const p of square(`w${k}`, { level: 3.4 }, { now }, Biome.Grassland, 'cairhienin', [640, -152]).details) out.push(p.shape.split(':')[1]); return out; };
    const before = shapes(on('TFoH', 23)), after = shapes(on('TFoH', 24));
    const many = (of: string[], s: string) => of.filter((o) => o === s).length;
    for (const s of ['wash-tank', 'grave']) expect(many(after, s), s).toBe(many(before, s));
    expect(many(after, 'rinsed')).toBeLessThan(many(before, 'rinsed'));
  });
  it('builds no house where wagons turn round', () => {
    let once = 0;
    for (let k = 0; k < 8; k++) for (const h of square(`t${k}`, { level: 4 }).homes.slice(0, 5)) {
      once++;
      for (const o of square(`t${k}`, { level: 4, fields: [{ x: h.x, z: h.z, r: 70 }] }).homes) expect(Math.hypot(o.x - h.x, o.z - h.z)).toBeGreaterThan(60);
    }
    expect(once).toBeGreaterThan(10);
  });
  it('keeps out of the water and off barren ground', () => {
    const blocked = (_x: number, z: number) => z < -2000;
    for (let k = 0; k < 8; k++) for (const h of square(`w${k}`, { level: 4 }, { blocked }).homes) expect(h.z).toBeGreaterThan(-2000);
    expect(square('b', { level: 4 }, {}, Biome.Desert).homes).toHaveLength(0);
  });
  it('runs on along the road from a gate, thinner farther out, and leaves the town itself alone', () => {
    const homes = square('g', { level: 0.01, once: false, near: [{ x: -12_000, z: 1000, r: 5000, run: 3000, fields: 9000 }] }).homes, far = homes.map((h) => Math.hypot(h.x + 12_000, h.z - 1000) - 5000);
    expect(Math.min(...far)).toBeGreaterThan(-600);
    expect(far.filter((d) => d < 3000).length).toBeGreaterThan(40);
    expect(far.filter((d) => d < 3000).length).toBeGreaterThan(3 * far.filter((d) => d > 6000).length);
  });
});
