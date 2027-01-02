import { describe, expect, it } from 'vitest';
import geometry from '../../../world/skeleton/geometry.json';
import placesJson from '../../../world/skeleton/places.json';
import { Biome, FEET_PER_MILE, type Place } from '../../contracts';
import { LOOKOUT, STOOD, VALLEY, bloodSprings, fromMora, halfway, kandorFord, midway, springsTorn, tarwinsGap } from '../../core/reshape/battlegrounds';
import type { Form } from '../../core/reshape';
import { sizeOf } from '../../kits/war/merrilor';
import { START, at, type When } from '../../story/when';
import { BY_THE_RIVER, GAP_CAMPS, GATEWAY, KANDOR_CAMPS, SPRINGS_CAMPS } from './battlegrounds';
import { FIRES } from '../sky/fires';
import { LONE } from './lone-places';
import { off, planTown } from './plan';
import type { Camps } from './war-camps';

const places = placesJson as unknown as Place[], find = (id: string) => places.find((p) => p.id === id)!;
type P2 = [number, number];
const river = (id: string, by: Place): P2[] => (geometry.features as unknown as { id: string; path?: number[][] }[]).find((f) => f.id === id)!.path!.map(([x, y]) => [(x - by.pos[0]) * FEET_PER_MILE, (by.pos[1] - y) * FEET_PER_MILE]);
/** Points all along a river, every 200 feet, as far as `reach` from the place. */
const along = (line: P2[], reach: number): P2[] => line.slice(1).flatMap(([x, z], i) => { const [a, b] = line[i], n = Math.ceil(Math.hypot(x - a, z - b) / 200); return Array.from({ length: n }, (_, k): P2 => [a + ((x - a) * k) / n, b + ((z - b) * k) / n]); }).filter((p) => Math.hypot(...p) < reach);
const fromLine = (line: P2[], x: number, z: number) => Math.min(...line.slice(1).map((p, i) => off(x, z, line[i], p)));
const on = (id: string, now: When) => { const t = planTown(find(id), { roads: [], blocked: () => false, now }), all = [...t.parts, ...t.details]; return { all, of: (part: string) => all.filter((p) => p.shape.endsWith(`:${part}`)), count: (test: RegExp) => all.filter((p) => test.test(p.shape)).length }; };
const ground = (form: Form, x: number, z: number, state = 'as-drawn', base = 1000, natural = base) => { const out = { ft: natural, biome: -1, trees: undefined as number | undefined }; form.shape(x, z, state, base, out); return out; };
const WAR = /:(tent|banner|wagon|flames|earth|arrows|spears|beast|hall|horse-line|faggots)/;

it('shows nothing of a battle before its chapter', () => {
  for (const [id, last] of [['tarwins-gap', at('EotW', 50)], ['blood-springs', at('AMoL', 23)], ['kandor-ford', at('AMoL', 8)]] as const) for (const now of [START, last]) expect(on(id, now).count(WAR), `${id} ${now}`).toBe(0);
  expect(on('tarwins-gap', at('ToM', 57)).count(WAR)).toBe(0);
});
it('has each thing at its date', () => {
  const many = (id: string, test: RegExp, ...now: When[]) => now.map((w) => on(id, w).count(test) > 0);
  expect(many('tarwins-gap', /flames/, at('EotW', 51), at('EotW', 53), at('AMoL', 6), at('AMoL', 7), at('AMoL', 11))).toEqual([true, false, false, true, false]);
  expect(many('tarwins-gap', /banner-saldaea|saldaea/, at('ToM', 'epilogue'), at('AMoL', 7), at('AMoL', 11))).toEqual([false, true, false]);
  expect(many('kandor-ford', /tent-command/, at('AMoL', 9), at('AMoL', 20), at('AMoL', 25), at('AMoL', 33))).toEqual([true, false, true, false]);
  const count = (id: string, test: RegExp, now: When) => on(id, now).count(test);
  expect(count('tarwins-gap', /flames/, at('AMoL', 9))).toBeGreaterThan(count('tarwins-gap', /flames/, at('AMoL', 8))); // the heaps are alight
  expect(count('tarwins-gap', /tent/, at('AMoL', 9))).toBe(count('tarwins-gap', /tent/, at('AMoL', 8)));
  const sides = (now: When) => on('blood-springs', now).all.filter((p) => p.shape === 'common:box' && p.h === 8).length;
  expect([sides(at('AMoL', 28)), sides(at('AMoL', 29))]).toEqual([3, 0]); // a roof on poles
  expect(many('blood-springs', /hall-roof/, at('AMoL', 24), at('AMoL', 28), at('AMoL', 32))).toEqual([true, true, false]);
  const wide = (now: When) => on('kandor-ford', now).all.filter((p) => p.shape === 'common:box' && p.mat.startsWith('glow') && p.w > 20).reduce((a, p) => a + p.w, 0);
  expect(wide(at('AMoL', 20))).toBeCloseTo(GATEWAY.wide); expect(wide(at('AMoL', 21))).toBe(0);
});
it('has smoke only where something burns', () => {
  const when: Record<string, When> = { battle: at('EotW', 51), pyres: at('AMoL', 9), gateway: at('AMoL', 20), burning: at('AMoL', 27), roofless: at('AMoL', 29) };
  for (const { place, during, at: [x, z] } of FIRES.filter((f) => ['tarwins-gap', 'blood-springs', 'kandor-ford'].includes(f.place))) {
    const flames = on(place, place === 'blood-springs' && during === 'battle' ? at('AMoL', 28) : when[during]).of('flames');
    expect(Math.min(...flames.map((f) => Math.hypot(f.x - x, f.z - z))), `${place} ${during} ${x}, ${z}`).toBeLessThan(150);
  }
});
it('keeps every camp dry, in reach, and clear of the others', () => {
  for (const [id, camps, water] of [['tarwins-gap', GAP_CAMPS, null], ['blood-springs', SPRINGS_CAMPS, 'river-mora'], ['kandor-ford', KANDOR_CAMPS, 'kandor-arafel-border-river']] as const) {
    const { from = [0, 0], radius } = LONE[id], all = Object.entries(camps as Camps).map(([name, c]) => ({ name, c, r: Math.hypot(...sizeOf(c)) / 2, w: sizeOf(c)[0] })), line = water && river(water, find(id));
    for (const { name, c, r } of all) {
      expect(Math.hypot(c.at[0] - from[0], c.at[1] - from[1]) + r, name).toBeLessThan(radius);
      if (line) expect(fromLine(line, ...c.at) - r, `${name} and the river`).toBeGreaterThan(250);
    }
    for (const a of all) for (const b of all) if (a.name < b.name && a.c.on.some((s) => b.c.on.includes(s))) expect(Math.hypot(a.c.at[0] - b.c.at[0], a.c.at[1] - b.c.at[1]), `${a.name} and ${b.name}`).toBeGreaterThan((a.w + b.w) / 2);
  }
  expect(fromLine(river('kandor-arafel-border-river', find('kandor-ford')), ...BY_THE_RIVER)).toBeGreaterThan(700);
});

describe('the land of Tarwin’s Gap', () => {
  const floor = (z: number, state?: string) => ground(tarwinsGap, midway(z), z, state).ft, wall = (z: number, side: number) => ground(tarwinsGap, midway(z) + side * (halfway(z) + 3600), z).ft;
  it('is a long way between steep walls, which an army can march through', () => {
    for (let z = -1000; z > -24_000; z -= 500) {
      for (const side of [-1, 1]) expect(wall(z, side) - floor(z), `${z} ${side}`).toBeGreaterThan(420);
      expect(Math.abs(floor(z) - floor(z - 500)), `${z}`).toBeLessThan(60);
      expect(2 * halfway(z)).toBeGreaterThan(2600);
      expect(ground(tarwinsGap, midway(z), z).trees).toBe(0);
    }
    for (let a = 0; a < 6.28; a += 0.05) expect(ground(tarwinsGap, 35_900 * Math.cos(a), 35_900 * Math.sin(a), 'broken', 1000, 1700).ft).toBeCloseTo(1700);
  });
  it('rolls in waves north of where he stood, and not where the lances are', () => {
    const rough = (from: number, to: number) => { let most = 0; for (let z = from; z > to; z -= 20) most = Math.max(most, Math.abs(floor(z, 'broken') - floor(z))); return most; };
    expect(rough(3000, STOOD - 800)).toBe(0); expect(rough(STOOD - 4000, -20_000)).toBeGreaterThan(18); expect(rough(STOOD - 4000, -20_000)).toBeLessThan(160);
  });
});
it('has hills south-west of the ford, less than a quarter of a mile from it, and the first camp in a valley between them', () => {
  const ft = (x: number, z: number) => ground(kandorFord, x, z, 'as-drawn', 0).ft;
  let near = Infinity; for (let x = -4000; x < 4000; x += 50) for (let z = 0; z < 4000; z += 50) if (ft(x, z) > 12) near = Math.min(near, Math.hypot(x + 655, z)); // the river's middle lies that far west of the place
  expect(near).toBeLessThan(1500); expect(near).toBeGreaterThan(400);
  expect(ft(VALLEY.x, VALLEY.z)).toBeLessThan(30); expect(ft(VALLEY.x + 400, VALLEY.z - 3000)).toBeGreaterThan(120); expect(ft(VALLEY.x - 2200, VALLEY.z + 2900)).toBeGreaterThan(120);
  for (const x of [-12_000, -8000, -4000]) expect(ft(x, -2000)).toBe(0); // and the plain is a plain
  const wet = along(river('kandor-arafel-border-river', find('kandor-ford')), 24_000);
  expect(wet.length).toBeGreaterThan(150); for (const [x, z] of wet) expect(ft(x, z), `${x}, ${z}`).toBeLessThan(3);
});
it('has hills by the Mora for the archers', () => {
  expect(ground(bloodSprings, LOOKOUT.x, LOOKOUT.z, 'as-drawn', 0).ft).toBeGreaterThan(80);
  const wet = along(river('river-mora', find('blood-springs')), 15_000);
  expect(wet.length).toBeGreaterThan(100);
  for (const [x, z] of wet) { expect(ground(bloodSprings, x, z, 'scarred', 0).ft, `${x}, ${z}`).toBeLessThan(3); expect(Math.abs(fromMora(x, z)), `${x}, ${z}`).toBeLessThan(500); expect(springsTorn(x, z)).toBe(0); }
  for (const { at: [x, z] } of Object.values(SPRINGS_CAMPS)) expect(fromMora(x, z)).toBeGreaterThan(600); // the army, its hills and the fight are all on one side
  expect(fromMora(LOOKOUT.x, LOOKOUT.z)).toBeGreaterThan(600);
  expect(ground(kandorFord, 0, 0).biome).toBe(-1); expect(Biome.Rock).toBeGreaterThan(0);
});
