import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { allFolk } from '../../people/folk';
import { SHOULDERS as IN_KIT } from '../../kits/lucas-show/show';
import { isNamed } from '../../story/changes';
import { at, START, type When } from '../../story/when';
import { acting, peopled, stretches } from '../townsfolk/rounds';
import { folkOf, heldAt, SHOWS, THRONG } from '../townsfolk/who';
import { ACTS, BEASTS, Guard, SHOULDERS } from './acts';
import { inTheOpen } from './falme';
import { LONE } from './lone-places';
import { planTown, type Town } from './plan';
import { PITCHES } from './show';
import { Walkable } from './spot';

const place = (id: string) => (placesJson as unknown as Place[]).find((p) => p.id === id)!, plans = new Map<string, Town>();
const ROAD: [number, number][] = [[-3000, 300], [3000, 300]], arms = [{ heading: 0, pts: ROAD }];
const lay = (id: string, now: When): Town => { const key = `${id} ${now}`, t = plans.get(key) ?? planTown(place(id), { roads: [0], arms, blocked: () => false, now }); plans.set(key, t); return t; };
const of = (t: Town, part: string) => [...t.parts, ...t.details].filter((p) => p.shape.endsWith(`:${part}`));
interface At { kind: number; x: number; z: number; yaw: number }
const posts = (t: Town): At[] => { const p = [...(t.posts ?? [])]; return Array.from({ length: p.length / 4 }, (_, i) => ({ kind: p[i * 4], x: p[i * 4 + 1], z: p[i * 4 + 2], yaw: p[i * 4 + 3] })); };
const HERE: [id: string, from: When, last: When][] = [
  ['show-sienda', at('TFoH', 13), at('TFoH', 17)], ['show-samara', at('TFoH', 37), at('TFoH', 47)], ['show-ebou-dar', at('WH', 15), at('CoT', 3)],
  ['show-jurador', at('CoT', 29), at('KoD', 7)], ['show-runnien-crossing', at('KoD', 8), at('KoD', 8)], ['show-maderin', at('KoD', 11), at('KoD', 11)],
];

it('is outside each town, by name and with its people, only while the story has it there', () => {
  expect(Object.keys(PITCHES).sort()).toEqual(HERE.map(([id]) => id).sort()); expect(Object.keys(SHOWS).sort()).toEqual(Object.keys(PITCHES).sort());
  for (const [id, from, last] of HERE) for (const [now, here] of [[START, false], [from - 1, false], [from, true], [last, true]] as const) expect([id, now, lay(id, now).parts.length + lay(id, now).details.length > 200, isNamed(id, now), !!folkOf(place(id), now)]).toEqual([id, now, here, here, here]);
  for (const [id, , last] of HERE) expect(posts(lay(id, last + 1)), id).toHaveLength(0);
});
it('leaves only its canvas behind at Samara, and nobody', () => {
  const t = lay('show-samara', at('TFoH', 48));
  expect(of(t, 'canvas-side').length).toBeGreaterThan(30); expect(of(t, 'highwalk')).toHaveLength(0); expect(of(t, 'show-sign')).toHaveLength(1);
  expect(folkOf(place('show-samara'), at('TFoH', 48))).toBeUndefined(); expect(t.streets).toHaveLength(0);
  expect(lay('show-samara', at('LoC', 0)).parts).toHaveLength(0);
});
it('has the red sign first and the blue banner later, and never both', () => {
  for (const [id, from] of HERE) { const t = lay(id, from); expect([id, of(t, 'show-sign').length, of(t, 'show-banner').length]).toEqual([id, id === 'show-samara' ? 1 : 0, +(from >= at('WH', 15))]); }
  const banner = of(lay('show-ebou-dar', at('WH', 15)), 'show-banner')[0]; expect(Math.abs(300 - banner.z)).toBeGreaterThan(280); expect(Math.abs(300 - banner.z)).toBeLessThan(320); // a hundred paces from the road
});
it('gives everybody room, and keeps off the road', () => {
  for (const [id, now] of HERE) {
    const t = lay(id, now), on = new Walkable(t), solid = (x: number, z: number, room: number) => on.solid(x, z, room);
    expect(solid(...t.stand!, 2), `standing at ${id}`).toBe(false); expect(of(t, 'yard').filter((p) => p.w > 20)).toHaveLength(0); // the land has its own ground, but for what the fires scorch
    const people = stretches(on.walk.ways, 3).flatMap((s) => peopled(s, THRONG.main, solid)); expect(people.length, id).toBeGreaterThan(8);
    for (const p of t.parts) { expect(Math.hypot(p.x, p.z), `${p.shape} in ${id}`).toBeLessThan(LONE[id].radius * 1.05); expect(Math.abs(p.z - 300), `${p.shape} at ${id} on the road`).toBeGreaterThan(12); }
    const all = posts(t), still = all.filter((p) => p.kind !== Guard.Act && p.kind >= Guard.Act);
    expect(all.length).toBe(posts({ ...t, posts: new Float32Array(t.posts!) }).length);
    for (const p of still) if (ACTS[p.kind - Guard.Act].up === 0) expect(solid(p.x, p.z, 0.5), `${id}: ${JSON.stringify(ACTS[p.kind - Guard.Act])} at ${p.x},${p.z}`).toBe(false);
    const watch = all.filter((p) => p.kind === Guard.Act).length, left = inTheOpen(t.posts!, (x, z) => solid(x, z, 0.8)).length / 4;
    expect(all.length - left, `${id}: watchers in a wagon`).toBeLessThanOrEqual(watch * 0.25);
  }
});
it('stands four acrobats on one another, and puts every performer where the gear is', () => {
  expect(SHOULDERS).toBe(IN_KIT);
  const looks = allFolk.find((f) => f.id === 'showfolk')!.looks;
  for (const a of ACTS) if ('look' in a) expect(looks.find((l) => l.id === a.look)?.moves, a.look).toContain(a.does);
  for (const [id, now] of HERE) {
    const t = lay(id, now), all = posts(t), up = (look: string, y: number) => all.filter((p) => { const a = ACTS[p.kind - Guard.Act]; return !!a && 'look' in a && a.look === look && Math.abs(a.up - y) < 0.1; });
    for (let k = 1; k < 4; k++) { const mine = up('tumbler', k * SHOULDERS); expect(mine, `${id} ${k}`).toHaveLength(1); expect(up('tumbler', 0).some((p) => Math.hypot(p.x - mine[0].x, p.z - mine[0].z) < 0.01)).toBe(true); }
    for (const kind of ['sredit', 'sredit-cow', 'sredit-calf']) expect(all.filter((p) => BEASTS[p.kind - Guard.Beast]?.beast === kind), `${kind} at ${id}`).toHaveLength(1);
    const [walker] = up('ropewalker', 30.2), [rope] = of(t, 'highwalk'), act = ACTS[walker?.kind - Guard.Act];
    if (walker) { const { loop } = acting(walker.x, walker.z, walker.yaw, 1, act); for (let i = 0; i < loop.n; i++) { const dx = loop.at[i * 2] - rope.x, dz = loop.at[i * 2 + 1] - rope.z; expect(Math.abs(-dx * Math.sin(rope.turn) + dz * Math.cos(rope.turn)), 'off the rope').toBeLessThan(0.05); expect(Math.hypot(dx, dz)).toBeLessThan(43); } } else expect(id).toBe('show-sienda');
    for (const p of [...up('juggler', 4), ...up('contortionist', 4)]) expect(of(t, 'stage').some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 7), `a stage at ${id}`).toBe(true);
  }
  const t = lay('show-samara', at('TFoH', 40)), archer = posts(t).find((p) => { const a = ACTS[p.kind - Guard.Act]; return !!a && 'look' in a && a.look === 'archer'; })!, [mark] = of(t, 'archery-fence'), dx = mark.x - archer.x, dz = mark.z - archer.z;
  expect(Math.hypot(dx, dz)).toBeCloseTo(250, 0); expect((Math.sin(archer.yaw) * dx + Math.cos(archer.yaw) * dz) / 250).toBeGreaterThan(0.99);
  expect(posts(t).filter((p) => Math.abs((p.x - archer.x) * dz - (p.z - archer.z) * dx) / 250 < 6 && (p.x - archer.x) * dx + (p.z - archer.z) * dz > 0), 'in the way of an arrow').toHaveLength(0);
  expect(heldAt('show-ebou-dar', at('WH', 15))!.locals).toBeLessThan(heldAt('show-jurador', at('KoD', 7))!.locals);
});
