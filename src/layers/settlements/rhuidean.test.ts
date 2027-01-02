import { beforeAll, describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { at, START, type When } from '../../story/when';
import { planTown, type Town } from './plan';

const place = { id: 'rhuidean', name: 'Rhuidean', type: 'city', region: null, pos: [1019.1, -271.4], importance: 2, status: 'abandoned', culture: 'aiel' } as unknown as Place;
const DATES: Record<string, When> = { opening: START, fight: at('TSR', 58), settled: at('TFoH', 2), wet: at('TFoH', 7), healed: at('ToM', 48) };
const towns: Record<string, Town> = {};
beforeAll(() => { for (const [k, now] of Object.entries(DATES)) towns[k] = planTown(place, { roads: [], blocked: () => false, now }); });
const count = (when: string, shape: string | RegExp) => [...towns[when].parts, ...towns[when].details].filter((p) => (typeof shape === 'string' ? p.shape === `aiel:${shape}` : shape.test(p.shape))).length;

describe('Rhuidean', () => {
  it('has one tree, rings of columns and a great plaza at every date', () => {
    for (const k in towns) { expect(count(k, 'glass-column'), k).toBeGreaterThan(80); expect(towns[k].streets.length).toBe(26); }
    for (const k in towns) expect(count(k, /^aiel:(mass|wreck)-[a-z]+$/), k).toBeGreaterThan(350);
  });
  it('is whole and empty as the story opens', () => {
    expect(count('opening', /wreck|heap|toppled|tangle|crop|tent|wagon|basin-water|jet/)).toBe(0);
    expect(towns.opening.pits ?? []).toEqual([]);
  });
  it('lies half in heaps after the fight, with a rift across it', () => {
    expect(towns.fight.pits!.length).toBeGreaterThan(50);
    const down = count('fight', /^aiel:(wreck-|heap-great)/), up = count('fight', /^aiel:mass-[a-z]+$/);
    expect(down / (down + up)).toBeGreaterThan(0.35);
    expect(down / (down + up)).toBeLessThan(0.7);
    expect(count('fight', /crop|tent|wagon|basin-water/)).toBe(0);
  });
  it('fills with people, and then with water', () => {
    expect([count('settled', /wagon$/), count('wet', /wagon$/)]).toEqual([26, 0]);
    expect(count('settled', 'crop-beans')).toBeGreaterThan(100);
    expect([count('settled', 'basin-water'), count('wet', 'basin-water') > 40]).toEqual([0, true]);
    expect([count('settled', /redstone-doorway|twisted-doorway/), count('wet', /redstone-doorway|twisted-doorway/)]).not.toEqual([0, 0]);
  });
  it('has a clean plaza by the last books', () => {
    expect(count('healed', /:thing-|tangle|black-spire/)).toBe(0);
    expect(count('healed', 'crop-beans')).toBeGreaterThan(count('wet', 'crop-beans'));
  });
  it('keeps the same buildings where they stood', () => {
    const spots = (k: string) => new Set(towns[k].parts.filter((p) => /:mass-[a-z]+$/.test(p.shape)).map((p) => `${p.shape}${Math.round(p.x)},${Math.round(p.z)}`)), before = spots('opening');
    for (const s of spots('wet')) expect(before.has(s), s).toBe(true);
  });
});
