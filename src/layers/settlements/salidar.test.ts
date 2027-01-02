import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { at, START, type When } from '../../story/when';
import { planTown, type Town } from './plan';
import { STREAM, TOWER } from './salidar';

const place = (JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as Place[]).find((p) => p.id === 'salidar')!, plans = new Map<When, Town>();
const plan = (now: When) => { let t = plans.get(now); if (!t) plans.set(now, (t = planTown(place, { roads: [], now, blocked: () => false }))); return t; };
const FULL = at('LoC', 8), MENDED = at('TFoH', 27), LEFT = at('LoC', 52), having = (now: When, what: RegExp) => [...plan(now).parts, ...plan(now).details].filter((p) => what.test(p.shape));
const spots = (t: Town) => t.homes.map((h) => `${h.x.toFixed(1)} ${h.z.toFixed(1)} ${h.w.toFixed(1)}`);

describe('Salidar', () => {
  it('is a large village, and its houses keep off the water', () => {
    const { homes } = plan(FULL);
    expect(homes.length).toBeGreaterThan(70); expect(homes.length).toBeLessThan(180);
    for (const h of homes) for (const [x, z] of STREAM) expect(Math.hypot(h.x - x, h.z - z)).toBeGreaterThan(24);
  });
  it('lies under the forest until the sisters come', () => {
    const t = plan(START);
    expect(t.homes).toEqual([]); expect(t.empty).toBe(true); expect(t.insides).toEqual([]);
    expect(having(START, /:thatch/)).toEqual([]); expect(having(START, /:(broken-wall|creeper)$/).length).toBeGreaterThan(100); expect(having(START, /^tree-/).length).toBeGreaterThan(150);
  });
  it('is mended, lived in and left, and no house moves', () => {
    expect(having(MENDED, /:(scaffold|house-frame)$/).length).toBeGreaterThan(5); expect(having(FULL, /:(scaffold|house-frame)$/)).toEqual([]);
    const full = new Set(spots(plan(FULL)));
    for (const s of spots(plan(MENDED))) expect(full.has(s)).toBe(true);
    expect(spots(plan(LEFT))).toEqual(spots(plan(FULL)));
    expect(plan(FULL).empty).toBe(false); expect(plan(LEFT).empty).toBe(true);
    expect(having(FULL, /great-kettle/).length).toBeGreaterThan(8); expect(having(LEFT, /great-kettle/)).toEqual([]);
  });
  it('has the three buildings that one can walk into', () => { for (const now of [MENDED, FULL, LEFT]) expect(plan(now).insides!.map((i) => i.id).sort()).toEqual(['little-tower', 'logains-house-salidar', 'nynaeves-house-salidar']); });
  it('sets nothing on the ground of the Little Tower', () => { for (const h of plan(FULL).homes) expect(Math.abs(h.x - TOWER[0]) > 63 + 10 || Math.abs(h.z - TOWER[1]) > 78 + 10).toBe(true); });
});
