import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { cultureOf, kits, own } from './kits';
import { planTown, radiusFt, Use, type Setting } from './plan';
import { batches, upTo } from './pool';
import { roadsOut } from './site';

const place = (o: Partial<Place>): Place => ({
  id: 'somewhere', name: 'Somewhere', aliases: [], type: 'town', region: null, pos: [0, 0], posErr: 0, elevFt: 0, area: 'a', importance: 3,
  status: 'inhabited', culture: 'andoran', look: '', terrain: '', confidence: 'medium', stated: true, src: [], fills: [], ...o,
});
const open: Setting = { roads: [0, 2.5], blocked: () => false };
const houses = (p: Place, s = open) => planTown(p, s).parts.filter((q) => q.use === Use.House && q.up === 0);

describe('town plans', () => {
  it('are the same every time', () => {
    expect(planTown(place({}), open)).toEqual(planTown(place({}), open));
  });
  it.each(Object.keys(kits))('%s builds every size of place', (culture) => {
    for (const type of ['city', 'town', 'village', 'fortress', 'inn', 'ruin']) {
      const { parts, radius } = planTown(place({ id: `${culture}-${type}`, culture, type }), open);
      if (process.env.COUNT) console.log(culture, type, radius, houses(place({ id: `${culture}-${type}`, culture, type })).length, parts.length);
      expect(parts.length).toBeGreaterThan(2);
      expect(parts.length).toBeLessThan(22_000);
      expect(parts.every((p) => [p.x, p.z, p.turn, p.w, p.h, p.d, p.up].every(Number.isFinite) && p.w > 0 && p.h > 0 && p.d > 0)).toBe(true);
    }
  });
  it('fill a great city with houses and keep a village small', () => {
    expect(houses(place({ id: 'caemlyn', type: 'city', importance: 1 })).length).toBeGreaterThan(2500);
    const village = houses(place({ id: 'emonds-field', type: 'village', importance: 2, culture: 'two-rivers' })).length;
    expect(village).toBeGreaterThan(40);
    expect(village).toBeLessThan(160);
  });
  it('find a road that comes from far away', () => {
    const near = (ax: number, bx: number) => roadsOut([{ type: 'road', ax, az: 0, bx, bz: 0, half: 0 }], 1000);
    expect(near(5e6, 0)).toEqual([0]);
    expect(near(-5e6, 5e6)).toHaveLength(2);
    expect(near(5e6, 2000)).toHaveLength(0);
  });
  it('leave blocked ground clear', () => {
    const s: Setting = { ...open, blocked: (x) => x > 300 };
    expect(houses(place({}), s).every((p) => p.x <= 300)).toBe(true);
  });
  it('give Emond\'s Field no wall and Chachin three', () => {
    const walls = (o: Partial<Place>) => planTown(place(o), open).parts.filter((p) => p.shape === 'curtain').map((p) => Math.hypot(p.x, p.z) / radiusFt(place(o)));
    expect(walls({ id: 'emonds-field', type: 'village', culture: 'two-rivers' })).toHaveLength(0);
    const chachin = walls({ id: 'chachin', type: 'city', culture: 'kandori' });
    for (const r of own.chachin.walls!) expect(chachin.some((w) => Math.abs(w - r) < 0.12)).toBe(true);
  });
  it('place each part among its batch by use and order', () => {
    const { parts } = planTown(place({}), open), all = batches(parts);
    expect(all.reduce((n, b) => n + b.n, 0)).toBe(parts.length);
    const b = all.find((x) => x.key.startsWith('body/') && x.ends[1] - x.ends[0] > 20)!;
    expect(upTo(b, Use.House, 1)).toBe(b.ends[1] - b.ends[0]);
    expect(upTo(b, Use.House, 0.5)).toBeLessThan(b.ends[1] - b.ends[0]);
  });
});

describe('cultures', () => {
  it('fall back from culture to region to a plain kit', () => {
    expect(cultureOf({ culture: 'tairen', region: null, type: 'city' })).toBe('tairen');
    expect(cultureOf({ culture: 'unknown', region: 'illian', type: 'city' })).toBe('illianer');
    expect(cultureOf({ culture: '', region: null, type: 'city' })).toBe('generic');
    expect(cultureOf({ culture: 'andoran', region: null, type: 'stedding' })).toBe('ogier');
  });
});
