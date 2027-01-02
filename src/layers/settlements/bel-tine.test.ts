import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { at } from '../../story/when';
import { gatheringsAt } from '../townsfolk/gatherings';
import { planTown, type Town } from './plan';

const places = JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as Place[], village = places.find((p) => p.id === 'emonds-field')!;
const on = (ch: number): Town => planTown(village, { roads: [-1.57, 2.25, -2.7], blocked: () => false, now: at('EotW', ch) });
const many = (t: Town, part: string) => [...t.parts, ...t.details].filter((p) => p.shape === `two-rivers:${part}`).length;

describe('Bel Tine', () => {
  const eve = on(1), noon = on(3), after = on(8);
  it('has a pole on the Green and rugs out in the yards, until the village burns', () => {
    expect(many(eve, 'spring-pole')).toBe(1); expect(many(eve, 'rug-line')).toBeGreaterThan(12);
    expect(many(after, 'spring-pole') + many(after, 'rug-line')).toBe(0);
  });
  it('hangs every line clear of the houses', () => { for (const p of [...eve.parts, ...eve.details]) if (p.shape === 'two-rivers:rug-line') expect(Math.min(...eve.homes.map((h) => Math.hypot(h.x - p.x, h.z - p.z)))).toBeGreaterThan(12); });
  it('brings the peddler in the third chapter, and leaves his burnt wagon after the night', () => { expect([eve, noon, after].map((t) => [many(t, 'peddler-tilt'), many(t, 'peddler-wreck')])).toEqual([[0, 0], [1, 0], [0, 1]]); });
  it('keeps every house where it was', () => { const spots = (t: Town) => t.homes.map((h) => `${h.x.toFixed(2)} ${h.z.toFixed(2)}`); expect(spots(noon)).toEqual(spots(eve)); expect(spots(after)).toEqual(spots(eve)); });
  it('gathers people where there is something to see', () => {
    const folk = (ch: number) => gatheringsAt('emonds-field', at('EotW', ch)).map((g, i) => g.make(() => false, 7 + i));
    expect(folk(1).map((g) => g.length)).toEqual([20, 7]); expect(folk(2)).toEqual([]); expect(folk(3)[0].length).toBeGreaterThan(40); expect(folk(4)[0].filter((w) => w.as?.[1] === 'gleeman')).toHaveLength(1);
    expect(folk(3)).toEqual(folk(3)); expect(gatheringsAt('watch-hill', at('EotW', 1))).toEqual([]);
  });
});
