import { beforeAll, describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { at, START, type When } from '../../story/when';
import { RINGS, within } from './emonds-field-grown';
import { planTown, Use, type Town } from './plan';

const place = { id: 'emonds-field', name: 'Emond’s Field', type: 'village', region: null, pos: [0, 0], importance: 2, culture: 'two-rivers' } as unknown as Place;
const DATES: Record<string, When> = { opening: START, staked: at('TSR', 42), growing: at('TFoH', 49), town: at('WH', 26), walled: at('ToM', 18) };
const towns: Record<string, Town> = {};
beforeAll(() => { for (const [k, now] of Object.entries(DATES)) towns[k] = planTown(place, { roads: [], blocked: () => false, now }); });
const parts = (k: string) => [...towns[k].parts, ...towns[k].details], having = (k: string, shape: RegExp) => parts(k).filter((p) => shape.test(p.shape));
const wall = (k: string) => parts(k).filter((p) => p.use === Use.Wall && p.shape === 'curtain');

describe('Emond’s Field as the story goes on', () => {
  it('opens as a village with nothing of what comes later', () => {
    expect(having('opening', /stake-hedge|catapult|name-stone|house-frame|tiles-house/)).toEqual([]);
    expect(wall('opening')).toEqual([]);
  });
  it('puts stakes all round and six catapults behind them', () => {
    expect(having('staked', /stake-hedge/).length).toBeGreaterThan(100);
    expect(having('staked', /catapult/)).toHaveLength(6);
    for (const k of ['growing', 'town', 'walled']) expect(having(k, /stake-hedge|catapult/), k).toEqual([]);
  });
  it('leaves no tree of the Westwood outside the stakes', () => {
    const far = (k: string) => parts(k).filter((p) => p.x < -1650 && p.h > 8 && !within(RINGS.stakes, p.x, p.z)).length;
    expect(far('opening')).toBeGreaterThan(200);
    expect(far('staked')).toBe(0);
  });
  it('grows, and turns from thatch to stone and tile', () => {
    const homes = Object.keys(DATES).map((k) => towns[k].homes.length);
    expect(homes[2]).toBeGreaterThan(homes[1] * 1.4); expect(homes[3]).toBeGreaterThan(homes[2] * 1.2);
    expect(having('growing', /house-frame/).length).toBeGreaterThan(5);
    expect(having('growing', /name-stone/)).toHaveLength(1);
  });
  it('closes its wall all round, but for the roads and the stream', () => {
    const long = (k: string) => wall(k).reduce((sum, p) => sum + p.w, 0);
    expect(long('town') / long('walled')).toBeGreaterThan(0.6); expect(long('town') / long('walled')).toBeLessThan(0.9);
    const angles = wall('walled').map((p) => Math.atan2(p.z, p.x - RINGS.wall.x)).sort((p, q) => p - q);
    const gaps = angles.map((a, i) => (angles[i + 1] ?? angles[0] + Math.PI * 2) - a).filter((g) => g * 1200 > 110);
    expect(gaps.length).toBeLessThanOrEqual(4);
    expect(Math.max(...gaps) * 1100).toBeLessThan(260);
  });
  it('lets no house or garden run through the wall', () => {
    const on = wall('walled'), near = (p: { x: number; z: number }) => on.some((w) => Math.hypot(w.x - p.x, w.z - p.z) < 24);
    expect([...towns.walled.homes, ...parts('walled').filter((p) => p.shape === 'field')].filter(near).length).toBe(0);
  });
  it('keeps the old houses where they stood', () => {
    const spots = (k: string) => new Set(towns[k].homes.map((h) => `${Math.round(h.x)},${Math.round(h.z)}`)), before = [...spots('opening')];
    for (const k of ['staked', 'growing', 'town', 'walled']) { const now = spots(k); expect(before.filter((s) => now.has(s)).length / before.length, k).toBeGreaterThan(0.95); }
  });
});
