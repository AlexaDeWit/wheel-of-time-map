import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { Use } from './basics';
import { planTown, type Setting, type Town } from './plan';

const open: Setting = { roads: [0.4, 2.5], blocked: () => false };
const place = (o: Partial<Place>): Place => ({ id: 'x', name: 'X', type: 'city', culture: 'seanchan', importance: 1, status: 'inhabited', region: null, pos: [0, 0], ...o }) as Place;
/** How far inside a building's ground the nearest house stands. Below 0 there is none in it. */
const inside = (town: Town, [x, z, w, d]: number[]) => Math.max(...town.homes.map((h) => Math.min(w / 2 - Math.abs(h.x - x), d / 2 - Math.abs(h.z - z))));
const marks = (town: Town) => town.parts.filter((p) => p.use === Use.Mark);

describe('named buildings in towns', () => {
  const seandar = planTown(place({ id: 'seandar' }), open);
  it('give the Court of the Nine Moons the middle of Seandar, and no house stands in it', () => {
    expect(inside(seandar, [0, 0, 1510, 2640])).toBeLessThan(0);
    expect(marks(seandar).some((p) => p.shape === 'seanchan-home:crystal-throne')).toBe(true);
    expect(seandar.details.length).toBeGreaterThan(5000);
  });
  it('stand on one level foundation that reaches into the ground', () => {
    const court = marks(seandar).filter((p) => p.root?.x === 0 && p.root.z === 0), base = court.find((p) => p.w === 1510 && p.d === 2640)!;
    expect(base.up).toBeLessThan(-20);
    const top = base.up + base.h;
    expect(top).toBeGreaterThan(5);
    expect(court.filter((p) => p !== base && p.up > -20).every((p) => p.up > top - 0.5)).toBe(true);
    expect(court.some((p) => p.shape === 'strip')).toBe(false); // it would lean with the land
  });
  it('show their small parts once those are large enough to see', () => {
    for (const p of marks(seandar)) if (p.shape.startsWith('seanchan-home:') && Math.max(p.w, p.h, p.d) < 59) expect(p.seen).toBeGreaterThan(0);
  });
  it('stand on dry ground or not at all', () => {
    const halfWet = planTown(place({ id: 'kirendad' }), { ...open, blocked: (x) => x > 0 }), none = planTown(place({ id: 'kirendad' }), { ...open, blocked: () => true });
    const roots = [...new Set(marks(halfWet).filter((p) => p.shape.startsWith('seanchan-home:')).map((p) => p.root!))];
    expect(roots.length).toBeGreaterThan(0);
    expect(roots.every((r) => r.x < -220)).toBe(true);
    expect(marks(none).some((p) => p.shape.startsWith('seanchan-home:'))).toBe(false);
  });
});

describe('the Towers of Midnight', () => {
  const town = planTown(place({ id: 'towers-of-midnight', type: 'fortress', status: 'abandoned' }), { ...open, roads: [] });
  it('are thirteen, each on the ground under itself', () => {
    const gates = marks(town).filter((p) => p.shape === 'seanchan-home:hewn-archway');
    expect(gates).toHaveLength(13);
    expect(new Set(gates.map((p) => `${Math.round(p.root!.x)}/${Math.round(p.root!.z)}`)).size).toBe(13);
  });
  it('stand empty on a bare plain', () => {
    expect(town.homes).toHaveLength(0);
    expect(town.parts.some((p) => p.use === Use.Field || p.shape.startsWith('tree'))).toBe(false);
  });
});
