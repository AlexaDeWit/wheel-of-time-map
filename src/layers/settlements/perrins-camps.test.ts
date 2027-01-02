import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import { FEET_PER_MILE, type Place } from '../../contracts';
import { CLIFF_AT, CLIFF_FT, hollowFt, LONG, SPRING, streamZ, WIDE } from '../../core/reshape/mist-hollow';
import { riseFt, hillsOf } from '../../core/hills';
import { isNamed } from '../../story/changes';
import { at, START, type When } from '../../story/when';
import { CAMPED, folkOf, heldAt } from '../townsfolk/who';
import { peopled, stretches } from '../townsfolk/rounds';
import { LONE } from './lone-places';
import { ARM, AROUND, BEND, FARMERS, GHEALDANIN, HUTS, MEADOW, MEN, SLICES, STAKES, STORES, WINGS } from './perrins-camps';
import { planTown, type Town } from './plan';
import { Walkable } from './spot';

const place = (id: string) => (placesJson as unknown as Place[]).find((p) => p.id === id)!, plans = new Map<string, Town>();
const lay = (id: string, now: When): Town => { const key = `${id} ${now}`, t = plans.get(key) ?? planTown(place(id), { roads: [], blocked: () => false, now }); plans.set(key, t); return t; };
const all = (t: Town) => [...t.parts, ...t.details], of = (t: Town, part: string) => all(t).filter((p) => p.shape.endsWith(`:${part}`)), far = (p: { x: number; z: number }, [x, z]: readonly [number, number] = [0, 0]) => Math.hypot(p.x - x, p.z - z);
const HERE: [id: string, from: When, last: When][] = [['mist-camp', at('TDR', 1), at('TDR', 6)], ['bethal-camp', at('TPoD', 8), at('WH', 1)], ['abila-camp', at('WH', 2), at('WH', 6)], ['brytan-camp', at('CoT', 5), at('TGS', 16)], ['jehannah-road-camp', at('TGS', 17), at('TGS', 43)], ['sword-arm-camp', at('TGS', 44), at('ToM', 39)]];

it('has each camp, its name and its people only while the story has them there', () => {
  for (const [id, from, last] of HERE) for (const [now, here] of [[START, false], [from - 1, false], [from, true], [last, true], [last + 1, false]] as const) {
    const huts = id === 'mist-camp' && now > last; // log huts stay when their people go
    expect([id, now, lay(id, now).parts.length > (huts || id === 'mist-camp' ? 15 : 300), isNamed(id, now), !!folkOf(place(id), now)]).toEqual([id, now, here || huts, here || huts, here]);
  }
  expect(of(lay('mist-camp', at('TDR', 7)), 'mast')).toHaveLength(0);
});
it('gives everyone room to stand and to walk', () => {
  for (const [id, now] of [...HERE, ['brytan-camp', at('CoT', 25)]] as [string, When][]) {
    const t = lay(id, now), on = new Walkable(t), solid = (x: number, z: number, room: number) => on.solid(x, z, room);
    expect(solid(...t.stand!, 2), `standing in ${id}`).toBe(false);
    expect(stretches(on.walk.ways, 3).flatMap((s) => peopled(s, CAMPED, solid)).length, id).toBeGreaterThan(id === 'mist-camp' ? 15 : 50);
    expect(heldAt(id, now)!.locals).toBe(0);
    for (const p of t.parts) expect(far(p), `${p.shape} in ${id}`).toBeLessThan(LONE[id].radius * 1.05);
    for (const p of all(t)) expect(p.up, `${p.shape} in ${id}`).toBeLessThan(40);
    expect(all(t).length, id).toBeLessThan(14_000);
  }
});
it('keeps the huts on the sides of the bowl, and the largest highest at the far end', () => {
  const ft = HUTS.map(([x, z]) => hollowFt(x, z).ft), t = lay('mist-camp', at('TDR', 2)); expect(Math.max(...ft.slice(1))).toBeLessThan(ft[0]); expect(HUTS[0][0]).toBeGreaterThan(LONG);
  expect(Math.max(...HUTS.map((h) => h[2]))).toBe(HUTS[0][2]); expect(of(t, 'log-hut')).toHaveLength(HUTS.length + 2); expect(of(t, 'banner-dragon-white')).toHaveLength(1);
  // A sheer wall behind it, steep sides, and one way in that a stream has cut.
  expect(hollowFt(LONG + CLIFF_AT + 90, 0).ft - hollowFt(LONG + CLIFF_AT - 90, 0).ft).toBeGreaterThan(CLIFF_FT); expect(hollowFt(0, WIDE + 900).ft).toBeGreaterThan(330); expect(hollowFt(-2200, streamZ(-2200)).ft).toBeLessThan(0); expect(hollowFt(-2200, streamZ(-2200) + 260).ft).toBeGreaterThan(200);
  for (let x = SPRING[0]; x > -3000; x -= 50) expect(hollowFt(x - 50, streamZ(x - 50)).ft, `water at ${x}`).toBeLessThan(hollowFt(x, streamZ(x)).ft);
});
it('camps the Mayeners in straight lines below the Aiel, and the farmers round the bend', () => {
  const t = lay('bethal-camp', at('TPoD', 8)), up = (x: number, z: number) => riseFt(hillsOf('bethal-camp'), x, z), horses = [...of(t, 'beast-horse'), ...of(t, 'beast-horse-grazing')];
  const wings = horses.filter((p) => far(p, MEADOW) < 420).length; expect(wings).toBeGreaterThan(750); expect(wings).toBeLessThan(1000); // nine hundred or so
  for (const p of of(t, 'tent-low')) expect(up(p.x, p.z)).toBeGreaterThan(70);
  for (const p of of(t, 'tent-command')) expect(far(p, MEADOW)).toBeLessThan(5);
  expect(of(t, 'tent-walled-stripes').filter((p) => far(p, BEND) < 60)).toHaveLength(1); expect(up(...BEND)).toBe(0);
});
it('has four camps at Abila, and the Ghealdanin laid out as the Mayeners are', () => {
  const t = lay('abila-camp', at('WH', 2)), fires = (mid: readonly [number, number]) => of(t, 'lances').filter((p) => far(p, mid) < 420).length;
  expect(fires(WINGS)).toBe(fires(GHEALDANIN)); expect(far({ x: 0, z: 0 }, FARMERS)).toBeGreaterThan(2400); expect(far({ x: 0, z: 0 }, FARMERS)).toBeLessThan(2800); // half a mile
  for (const p of of(t, 'tent-low')) expect(far(p)).toBeLessThan(190);
});
it('closes the ring at Brytan with stakes ten paces deep, stores inside and men between', () => {
  const t = lay('brytan-camp', at('CoT', 5)), later = lay('brytan-camp', at('CoT', 25)), stakes = of(t, 'stake-hedge').map((p) => far(p));
  expect(Math.max(...stakes) - Math.min(...stakes)).toBeGreaterThan(20); expect(Math.min(...stakes)).toBeGreaterThan(MEN); expect(Math.max(...stakes)).toBeLessThan(STAKES + 20);
  for (const p of of(t, 'water-cart')) expect(far(p)).toBeLessThan(STORES);
  for (const part of ['tent-low', 'shelter-brush', 'lances']) for (const p of of(t, part)) { expect(far(p), part).toBeGreaterThan(STORES); expect(far(p), part).toBeLessThan(MEN + 12); }
  expect(SLICES.map(([w]) => w).filter((w) => w === 'ours')).toHaveLength(4); expect(SLICES.at(-1)![2] - SLICES[0][1]).toBeCloseTo(Math.PI * 2);
  const [, , aiel] = SLICES; expect((aiel[1] + aiel[2]) / 2).toBeGreaterThan(-1); expect((aiel[1] + aiel[2]) / 2).toBeLessThan(0);
  expect(of(t, 'bough-hut')).toHaveLength(0); expect(of(later, 'bough-hut').length).toBeGreaterThan(80); expect(of(later, 'shelter-brush')).toHaveLength(0);
  const v = place('brytan').pos, c = place('brytan-camp').pos; expect(Math.hypot(v[0] - c[0], v[1] - c[1]) * FEET_PER_MILE).toBeGreaterThan(STAKES + 400);
});
it('keeps each people apart after Malden, and the stone arm at the edge of the last camp', () => {
  for (const arm of [false, true]) { const camps = AROUND(arm); for (const [i, a] of camps.entries()) { expect(Math.hypot(...a.at) - a.r).toBeGreaterThan(290); for (const c of camps.slice(0, i)) expect(Math.hypot(a.at[0] - c.at[0], a.at[1] - c.at[1]), `${a.who} ${c.who}`).toBeGreaterThan(a.r + c.r + 10); } }
  const v = place('amahnrukane-hand').pos, c = place('sword-arm-camp').pos; expect((v[0] - c[0]) * FEET_PER_MILE).toBeCloseTo(ARM[0], -2); expect((c[1] - v[1]) * FEET_PER_MILE).toBeCloseTo(ARM[1], -2);
  for (const k of AROUND(true)) expect(far({ x: k.at[0], z: k.at[1] }, ARM)).toBeGreaterThan(k.r + 140);
});
