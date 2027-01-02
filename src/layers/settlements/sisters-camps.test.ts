import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import { Biome, type Place } from '../../contracts';
import { BED, fromShore, LEVEL_FT, LONG, rebelLake, shoreAt } from '../../core/reshape/rebel-lake';
import { isNamed } from '../../story/changes';
import { at, START, type When } from '../../story/when';
import { CAMPED, folkOf, heldAt } from '../townsfolk/who';
import { peopled, stretches } from '../townsfolk/rounds';
import { LONE } from './lone-places';
import { planTown, type Town } from './plan';
import { ARMY, CANOPY, CLEARINGS, RECRUITS, STOCKADE, TENTS } from './sisters-camps';
import { Walkable } from './spot';

const place = (id: string) => (placesJson as unknown as Place[]).find((p) => p.id === id)!, plans = new Map<string, Town>();
const lay = (id: string, now: When): Town => { const key = `${id} ${now}`, t = plans.get(key) ?? planTown(place(id), { roads: [], blocked: () => false, now }); plans.set(key, t); return t; };
const of = (t: Town, part: string) => [...t.parts, ...t.details].filter((p) => p.shape.endsWith(`:${part}`)), tents = (t: Town) => t.parts.filter((p) => /:tent-(small|walled|round|store|command)$/.test(p.shape));
const HERE: [id: string, from: When, last: When][] = [['salidar-camp', at('LoC', 0), at('LoC', 43)], ['rebel-snow-camp', at('TPoD', 15), at('TPoD', 29)], ['rebel-siege-camp', at('TPoD', 30), at('TGS', 46)]];

it('has each camp, its name and its people only while the story has them there', () => {
  for (const [id, from, last] of HERE) for (const [now, here] of [[START, false], [from - 1, false], [from, true], [last, true], [last + 1, false]] as const) {
    expect([id, now, lay(id, now).parts.length > 300, isNamed(id, now), !!folkOf(place(id), now)]).toEqual([id, now, here, here, here]);
    if (!here) expect(lay(id, now).lanes).toEqual([]);
  }
  expect([START, at('TPoD', 16), at('TPoD', 17)].map((w) => isNamed('rebel-lake', w))).toEqual([false, false, true]);
});
it('gives everyone room to stand and to walk', () => {
  for (const [id, now] of [...HERE, ['rebel-siege-camp', at('TGS', 8)], ['rebel-lake', at('TPoD', 17)]] as [string, When][]) {
    const t = lay(id, now), on = new Walkable(t), solid = (x: number, z: number, room: number) => on.solid(x, z, room);
    expect(solid(...t.stand!, 2), `standing in ${id}`).toBe(false);
    const people = stretches(on.walk.ways, 3).flatMap((s) => peopled(s, CAMPED, solid));
    expect(people.length, id).toBeGreaterThan(id === 'rebel-lake' ? 3 : 60);
    expect(heldAt(id, now)!.locals).toBe(0);
    for (const p of t.parts) expect(Math.hypot(p.x, p.z), `${p.shape} in ${id}`).toBeLessThan(LONE[id].radius * 1.05);
  }
});
it('keeps the sisters’ tents clear of each other, of the Hall and of its walkway', () => {
  for (const now of [at('TPoD', 30), at('TGS', 8)]) {
    const mine = tents(lay('rebel-siege-camp', now)).filter((p) => Math.hypot(p.x, p.z) < TENTS + 20);
    expect(mine.length).toBeGreaterThan(450);
    for (const [i, a] of mine.entries()) { expect(Math.hypot(a.x, a.z)).toBeGreaterThan(95); for (const c of mine.slice(0, i)) expect(Math.hypot(a.x - c.x, a.z - c.z), `${a.x} ${a.z}`).toBeGreaterThan(14); }
  }
});
it('has no army in sight at first, and then one all round, with its stockade just inside the edge', () => {
  const first = lay('rebel-siege-camp', at('CoT', 17)), later = lay('rebel-siege-camp', at('TGS', 24));
  for (const part of ['tent-four', 'stake-wall', 'shanty', 'stump']) { expect(of(first, part), part).toHaveLength(0); expect(of(later, part).length, part).toBeGreaterThan(30); }
  const men = of(later, 'tent-four').length * 4 * 8; expect(men).toBeGreaterThan(38_000); expect(men).toBeLessThan(56_000);
  for (const p of of(later, 'tent-four')) { expect(Math.hypot(p.x, p.z)).toBeGreaterThan(ARMY[0] - 31); expect(Math.hypot(p.x - STOCKADE[0], p.z - STOCKADE[1])).toBeGreaterThan(100); }
  expect(Math.hypot(...STOCKADE)).toBeLessThan(ARMY[1]); expect(Math.hypot(...RECRUITS)).toBeGreaterThan(ARMY[1]);
  for (const p of of(later, 'shanty')) { expect(p.x).toBeGreaterThan(0); expect(Math.hypot(p.x, p.z)).toBeGreaterThan(ARMY[1]); }
});
it('freezes the lake under the snow, and has the canopy on the ice only for the meeting', () => {
  const ft = (x: number, z: number, state: string) => { const out = { ft: 900, biome: -1 }; rebelLake.shape(x, z, state, 700, out); return out; }, { lake } = rebelLake;
  expect(ft(0, 0, 'as-drawn')).toEqual({ ft: 700 + BED, biome: Biome.Lake }); expect(ft(0, 0, 'ice').ft).toBe(700 + LEVEL_FT); expect(ft(0, 9000, 'ice')).toEqual({ ft: 900, biome: -1 });
  expect(['as-drawn', 'ice', 'met'].map((s) => lake!.full(s))).toEqual([true, false, false]);
  for (const [x, z] of lake!.ring()) expect(ft(x, z, 'as-drawn').ft).toBeGreaterThanOrEqual(700 + LEVEL_FT); // dry land at the water's edge
  for (let a = 0; a < 6.28; a += 0.3) expect(Math.hypot(...shoreAt(a))).toBeLessThan(LONG * 1.2);
  expect(fromShore(...CANOPY)).toBeLessThan(0.75);
  const [roof, ...more] = of(lay('rebel-lake', at('TPoD', 17)), 'pavilion'); expect(more).toHaveLength(0); expect(Math.hypot(roof.x - CANOPY[0], roof.z - CANOPY[1])).toBeLessThan(40); expect(of(lay('rebel-lake', at('TPoD', 17)), 'chair-arms')).toHaveLength(8);
  for (const now of [START, at('TPoD', 16), at('TPoD', 19), at('KoD', 0)]) { const t = lay('rebel-lake', now); expect(of(t, 'pavilion')).toHaveLength(0); expect(of(t, 'wild-reeds').length).toBeGreaterThan(400); }
});
it('puts most of the soldiers near Salidar north of the village', () => {
  const v = place('salidar').pos, c = place('salidar-camp').pos, feet = (c[1] - v[1]) * 5280;
  for (const [, z, r] of CLEARINGS) expect(z + r).toBeLessThan(feet - 900);
  expect(of(lay('salidar-camp', at('LoC', 8)), 'bedrolls').length * 4).toBeGreaterThan(3000);
});
it('leaves nothing hanging in the air', () => {
  for (const [id, now] of [...HERE, ['rebel-snow-camp', at('TPoD', 19)], ['rebel-siege-camp', at('TGS', 8)], ['rebel-lake', at('TPoD', 17)]] as [string, When][]) { const t = lay(id, now); for (const p of [...t.parts, ...t.details]) expect(p.up, `${p.shape} in ${id}`).toBeLessThan(60); }
});
it('stands clear of the slopes of Dragonmount', () => {
  const [x, y] = place('rebel-siege-camp').pos, [u, v] = place('dragonmount').pos; expect(Math.hypot(x - u, y - v)).toBeGreaterThan(11);
});
it('draws up no camp that is heavier than a town', () => {
  for (const [id, now] of [...HERE, ['rebel-siege-camp', at('TGS', 8)]] as [string, When][]) { const t = lay(id, now); console.log(id, now, t.parts.length, t.details.length); expect(t.parts.length + t.details.length).toBeLessThan(14_000); }
});
