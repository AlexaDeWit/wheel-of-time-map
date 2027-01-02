import { expect, it } from 'vitest';
import type { Ctx, Place } from '../../contracts';
import { Biome } from '../../contracts';
import { at } from '../../story/when';
import { Draughtsman } from './draft';
import { survey } from './site';
import { Guard } from './spot';

const place = { id: 'falme', name: 'Falme', type: 'town', region: null, pos: [0, 0], importance: 1, status: 'inhabited', culture: 'toman-head' } as unknown as Place;
const ctx = { world: { lines: [], meta: { xMin: -100, xMax: 100 } }, terrain: { elevFt: () => 100, cover: () => ({ biome: Biome.Grassland, trees: 0, shore: 0 }) } } as unknown as Ctx;
function all<T>(steps: Generator<unknown, T>): T { for (;;) { const s = steps.next(); if (s.done) return s.value; } }
const site = all(survey(ctx, [0, 0], 4200, [], true)).site;
const town = (now: number) => { const t = all(new Draughtsman().town({ key: 1, place, site, now: now as ReturnType<typeof at> })); return { t, houses: t.districts.reduce((a, d) => a + d.houses, 0), posts: t.walk.posts }; };

it('keeps its streets and houses on the last day, with guards before the High Lord’s door while the Seanchan are there', () => {
  const before = town(at('TGH', 28)), held = town(at('TGH', 29)), fight = town(at('TGH', 46)), after = town(at('TGH', 48));
  expect(before.posts).toBeUndefined(); expect(after.posts).toBeUndefined();
  const count = (p: Float32Array, kind: number) => Array.from({ length: p.length / 4 }, (_, i) => p[i * 4]).filter((k) => k === kind).length;
  expect(count(held.posts!, Guard.Grolm)).toBe(2); expect(count(held.posts!, Guard.Soldier)).toBeGreaterThan(14); expect(count(fight.posts!, Guard.Soldier)).toBeGreaterThan(80);
  for (const t of [held, fight, after]) { expect(t.houses).toBeGreaterThan(before.houses * 0.97); expect(t.t.districts.length).toBe(before.t.districts.length); }
  for (const t of [before, held, fight, after]) for (const d of t.t.districts) for (const v of [d.x, d.z, d.half]) expect(Number.isFinite(v)).toBe(true);
});
