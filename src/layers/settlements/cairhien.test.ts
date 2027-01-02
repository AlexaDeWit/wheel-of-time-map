import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { terracesOf } from '../../core/hills';
import { terraceFt } from '../../core/terraces';
import { at } from '../../story/when';
import { Use } from './basics';
import { closeUp, floorOf } from './close';
import { planTown, type Setting, type Town } from './plan';
import { walkOf } from './spot';

const place = { id: 'cairhien-city', name: 'Cairhien', type: 'city', culture: 'cairhienin', importance: 5, status: 'inhabited', region: null, pos: [0, 0] } as unknown as Place;
const river = (x: number) => x < -11_250 && x > -13_050, set: Setting = { roads: [0.3, 2, 4.4], blocked: river, shore: { angle: Math.PI, distance: 11_250 } };
const stand = (now?: number) => planTown(place, { ...set, now }), cut = terracesOf('cairhien-city')!, WALL = 10_750, outside = (p: { x: number; z: number }) => Math.max(Math.abs(p.x), Math.abs(p.z)) > WALL + 20 && p.x > -11_300;
const whole = stand(), ash = stand(at('LoC', 15)), huts = stand(at('CoT', 0));
const shelters = (t: Town) => t.parts.filter((p) => /:(brush-hut|rag-tent)$/.test(p.shape));

describe('the terraces of Cairhien', () => {
  it('have every house on level ground', () => {
    const on = whole.homes.filter((h) => !outside(h)).filter((h) => {
      const c = Math.cos(h.turn), s = Math.sin(h.turn), v = (h.d - h.deep) / 2, feet = [-0.5, 0.5].flatMap((p) => [-0.5, 0.5].map((q) => { const u = p * h.w, w = q * h.deep + v; return terraceFt(cut, h.x + u * c - w * s, h.z + u * s + w * c); }));
      return Math.max(...feet) - Math.min(...feet) > 0.5;
    });
    expect(on).toEqual([]);
  });
  it('have a stair wherever a narrow street meets a wall', () => {
    const stairs = whole.parts.filter((p) => p.shape.endsWith(':street-stair'));
    expect(stairs.length).toBeGreaterThan(1000);
    for (const p of stairs) expect(whole.parts.find((q) => q !== p && q.use === Use.Mark && q.shape === 'block' && q.h > 12 && Math.abs(q.x - p.x) < q.w / 2 && Math.abs(q.z - p.z) < q.d / 2)).toBeUndefined();
  });
  it('leave whole level blocks for the markets', () => {
    expect(whole.markets!.length).toBeGreaterThanOrEqual(6);
    for (const { ring } of whole.markets!) expect(new Set(ring.map(([x, z]) => terraceFt(cut, x, z))).size).toBe(1);
  });
  it('have room for three hundred thousand people', () => {
    const houses = whole.homes.filter((h) => !outside(h)).reduce((n, h) => n + h.count, 0);
    expect(300_000 / houses).toBeGreaterThan(3.5);
    expect(300_000 / houses).toBeLessThan(8);
  });
});
it('has the Topless Towers on the points of a grid, each on a hilltop', () => {
  const towers = whole.named!.filter((p) => p.id === 'topless-towers');
  expect(towers).toHaveLength(16);
  for (const t of towers) {
    for (const v of [t.x, t.z]) expect([2625, 7875]).toContain(Math.round(Math.abs(v)));
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(terraceFt(cut, t.x + u * 375, t.z + v * 375)).toBeLessThan(terraceFt(cut, t.x, t.z));
  }
});
describe('the Foregate', () => {
  it('has streets at every angle, and none of its houses over the river', () => {
    const turns = whole.homes.filter(outside).map((h) => Math.floor((((h.turn % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) * 9 / (Math.PI / 2))), count = Array.from({ length: 9 }, (_, k) => turns.filter((t) => t === k).length);
    expect(turns.length).toBeGreaterThan(5000);
    expect(Math.min(...count)).toBeGreaterThan(turns.length / 9 / 3);
    expect(whole.homes.filter((h) => river(h.x) || h.x < -13_050)).toEqual([]);
  });
  it('is ashes once it has burned, and then has huts and tents on them', () => {
    expect([shelters(whole), shelters(ash)]).toEqual([[], []]);
    expect(ash.homes.filter(outside).length).toBe(whole.homes.filter(outside).length);
    expect(ash.homes.filter((h) => outside(h) && !h.was?.ash)).toEqual([]);
    expect(shelters(huts).length).toBeGreaterThan(3000);
    expect(shelters(huts).filter((p) => !outside(p))).toEqual([]);
    expect(huts.homes.filter((h) => outside(h) && !h.was?.ash)).toEqual([]);
    expect(ash.streets.filter((s) => s.pts.some(([x, z]) => outside({ x, z })))).toEqual([]); // nobody sells anything there
  });
  it('is all but empty until the huts go up', () => {
    const ways = (t: Town) => { const w = walkOf(t).ways; let feet = 0; for (let i = 0; i < w.length; i += 5) if (outside({ x: w[i], z: w[i + 1] })) feet += Math.hypot(w[i + 2] - w[i], w[i + 3] - w[i + 1]); return feet; };
    expect(ways(ash)).toBeLessThan(ways(huts) * 0.1);
    expect(ways(ash)).toBeGreaterThan(0);
  });
  it('loses its fences and sheds in the fire', () => {
    const sheds = (t: Town) => { const some = t.homes.filter(outside).slice(0, 60), steps = closeUp(t, some, floorOf([]), { x0: -1e5, z0: -1e5, x1: 1e5, z1: 1e5 }); for (;;) { const s = steps.next(); if (s.done) return s.value.filter((p) => p.shape.startsWith('yards:')).length; } };
    expect(sheds(whole)).toBeGreaterThan(5);
    expect(sheds(ash)).toBe(0);
  });
  it('changes nothing within the walls', () => {
    const inside = (t: Town) => t.homes.filter((h) => !outside(h)).map((h) => [h.x, h.z, h.h, h.house]);
    expect(inside(ash)).toEqual(inside(whole));
    expect(inside(huts)).toEqual(inside(whole));
  });
});
it('has granaries over the river, until they burn and are built up again', () => {
  const far = (t: Town) => t.parts.filter((p) => p.x < -13_050 && p.h > 20), shells = far(stand(at('TFoH', 41)));
  expect(far(whole).length).toBeGreaterThan(40);
  expect(shells.length).toBeGreaterThan(100);
  expect(Math.max(...shells.map((p) => p.shade))).toBeLessThan(0.3); // black, all of them
  expect(far(stand(at('ToM', 52))).some((p) => p.shape.endsWith(':scaffold'))).toBe(true);
});
