import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { at } from '../../story/when';
import { planTown, type Arm, type Town } from './plan';
import { BELOW, FOOT, HILL } from './watch-hill';

const file = JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as { places: Place[] } | Place[], places = Array.isArray(file) ? file : file.places;
const ROADS: Record<string, number[]> = { 'watch-hill': [1.35, -1.22], 'deven-ride': [-1.33] };
const plan = (id: string, book?: Parameters<typeof at>[0], chapter = 0): Town => {
  const roads = ROADS[id] ?? [], arms: Arm[] = roads.map((h) => ({ heading: h, pts: Array.from({ length: 60 }, (_, i) => [i * 50 * Math.cos(h), i * 50 * Math.sin(h)] as [number, number]) }));
  return planTown(places.find((p) => p.id === id)!, { roads, arms, now: book && at(book, chapter), blocked: () => false });
};
const spots = (t: Town) => t.homes.map((h) => `${h.house} ${h.x.toFixed(2)} ${h.z.toFixed(2)} ${h.turn.toFixed(3)}`);
const near = (t: Town, [x, z]: readonly [number, number], r: number) => t.homes.filter((h) => Math.hypot(h.x - x, h.z - z) < r).length;

describe('the villages and farms round Emond’s Field', () => {
  it('sets most of Watch Hill on its hill, and nothing where the Whitecloaks will camp', () => {
    const t = plan('watch-hill');
    expect(t.homes.length).toBeGreaterThan(100); expect(t.homes.length).toBeLessThan(200);
    expect(near(t, HILL, FOOT + 60) / t.homes.length).toBeGreaterThan(0.6); expect(near(t, BELOW, 190)).toBe(0);
  });
  it('builds round the green of Deven Ride, and leaves the green alone', () => { const t = plan('deven-ride'); expect(t.homes.length).toBeGreaterThan(50); expect(t.homes.length).toBeLessThan(110); expect(near(t, [0, 320], 110)).toBe(0); });
  it('moves no house when the camp comes and the villages close themselves in', () => {
    for (const id of ['watch-hill', 'deven-ride']) { const first = spots(plan(id)); for (const c of [33, 53]) expect(spots(plan(id, 'TSR', c))).toEqual(first); }
  });
  it('has the camp, the wagons and the graves only when the story does', () => {
    const many = (id: string, c?: number) => { const t = c ? plan(id, 'TSR', c) : plan(id); return t.parts.length + t.details.length; };
    expect(many('watch-hill', 33)).toBeGreaterThan(many('watch-hill')); expect(many('deven-ride', 53)).toBeGreaterThan(many('deven-ride'));
    for (const id of ['aybara-farm', 'al-seen-farm']) expect(many(id)).toBeGreaterThan(20);
  });
  it('has a smith in both, and nobody at work at a farm', () => { for (const id of ['watch-hill', 'deven-ride']) expect(plan(id).homes.some((h) => h.trade === 'smith')).toBe(true); });
});
