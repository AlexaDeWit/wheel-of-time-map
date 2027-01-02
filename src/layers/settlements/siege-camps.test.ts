import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import type { Place } from '../../contracts';
import { isNamed } from '../../story/changes';
import { at, START, type When } from '../../story/when';
import { peopled, stretches } from '../townsfolk/rounds';
import { CAMPED, folkOf } from '../townsfolk/who';
import { LONE } from './lone-places';
import { off, planTown, type Arm, type Town } from './plan';
import { SIEGE } from './siege';
import { FRINGE, SOLDIERS } from './siege-camps';
import { Walkable } from './spot';

const places = placesJson as unknown as Place[], place = (id: string) => places.find((p) => p.id === id)!, CAMPS = Object.keys(SIEGE), FIRST = at('CoT', 0), plans = new Map<string, Town>();
const ROAD: Arm[] = [{ heading: 1.9, pts: [[60, 0], [-900, 2600], [-1800, 5200]] }, { heading: -1.3, pts: [[60, 0], [300, -2600], [500, -5200]] }];
const lay = (id: string, now: When, arms: Arm[] = ROAD): Town => { const key = `${id} ${now} ${arms.length}`, t = plans.get(key) ?? planTown(place(id), { roads: arms.map((a) => a.heading), arms, blocked: () => false, now }); plans.set(key, t); return t; };
const all = (t: Town) => [...t.parts, ...t.details], of = (t: Town, part: string) => all(t).filter((p) => p.shape.endsWith(`:${part}`)), far = (p: { x: number; z: number }) => Math.hypot(p.x, p.z);

it('lays eight camps round Caemlyn, each a couple of miles before the walls, for as long as the siege lasts', () => {
  expect(CAMPS).toHaveLength(8); const [cx, cy] = place('caemlyn').pos;
  for (const id of CAMPS) {
    const [x, y] = place(id).pos, d = Math.hypot(x - cx, y - cy); expect(d, id).toBeGreaterThan(6.7); expect(d, id).toBeLessThan(7.3); // the walls are five miles from the middle
    const turned = Math.atan2(y - cy, cx - x); expect(Math.cos(turned - SIEGE[id].city), id).toBeGreaterThan(0.999);
    for (const [now, here] of [[START, false], [FIRST - 1, false], [FIRST, true], [at('KoD', 33), true], [at('KoD', 34), false]] as [When, boolean][]) expect([id, now, lay(id, now).parts.length > 400, isNamed(id, now), !!folkOf(place(id), now)]).toEqual([id, now, here, here, here]);
  }
});
it('leaves the road open, and gives everyone room to stand and to walk', () => {
  for (const id of CAMPS) {
    const t = lay(id, FIRST), on = new Walkable(t), solid = (x: number, z: number, room: number) => on.solid(x, z, room);
    expect(solid(...t.stand!, 2), `standing in ${id}`).toBe(false);
    expect(stretches(on.walk.ways, 3).flatMap((s) => peopled(s, CAMPED, solid)).length, id).toBeGreaterThan(50);
    for (const p of all(t)) { expect(far(p), `${p.shape} in ${id}`).toBeLessThan(LONE[id].radius * 1.05); for (const { pts } of ROAD) for (let i = 1; i < pts.length; i++) expect(off(p.x, p.z, pts[i - 1], pts[i]), `${p.shape} on the road in ${id}`).toBeGreaterThan(9); }
    expect(all(t).length, id).toBeLessThan(14_000);
  }
});
it('has room for thousands, in tents of every sort that nobody has put in rows', () => {
  const t = lay('siege-tar-valon-road', FIRST), tents = all(t).filter((p) => /:(tent-(small|walled|round|store|command)|shelter-brush)$/.test(p.shape)); expect(tents.length).toBeGreaterThan(750);
  expect(new Set(tents.map((p) => p.shape)).size).toBe(6); expect(tents.filter((p) => far(p) > SOLDIERS + 20).length).toBeGreaterThan(90); expect(Math.max(...tents.map(far))).toBeLessThan(FRINGE + 30);
  expect(of(t, 'beast-horse').length + of(t, 'beast-horse-grazing').length).toBeGreaterThan(700);
});
it('flies Arymilla’s claim in the first camp, and empties the horse lines on the day of the attack', () => {
  const t = lay('siege-tar-valon-road', FIRST); for (const b of ['banner-marne-navy', 'banner-andor-red', 'banner-raened-green', 'banner-talkend-blue']) expect(of(t, b).length, b).toBeGreaterThan(0);
  const then = lay('siege-tar-valon-road', at('KoD', 32)); expect(of(then, 'beast-horse').length * 5).toBeLessThan(of(t, 'beast-horse').length); expect(of(then, 'tent-small')).toHaveLength(of(t, 'tent-small').length);
});
