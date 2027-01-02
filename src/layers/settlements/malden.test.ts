import { expect, it } from 'vitest';
import placesJson from '../../../world/skeleton/places.json';
import { FEET_PER_MILE, type Place } from '../../contracts';
import { CAMP, CLEARING, MILLS, OUTLET, ROOF, WALL, pipeZ, shoreAt, valleyFt, WEST, EAST } from '../../core/reshape/malden';
import { isNamed } from '../../story/changes';
import { at, START, type When } from '../../story/when';
import { CAMPED, folkOf, heldAt } from '../townsfolk/who';
import { peopled, stretches } from '../townsfolk/rounds';
import { LONE } from './lone-places';
import { CISTERN, edgeAt, fromWay, GATES, INSIDE, INSIDE_TURN, RED_TENT, roofAt, WATER, WAYS } from './malden';
import { planTown, type Town } from './plan';
import { Walkable } from './spot';

const place = (id: string) => (placesJson as unknown as Place[]).find((p) => p.id === id)!, plans = new Map<string, Town>();
const lay = (id: string, now: When): Town => { const key = `${id} ${now}`, t = plans.get(key) ?? planTown(place(id), { roads: [], blocked: () => false, now }); plans.set(key, t); return t; };
const all = (t: Town) => [...t.parts, ...t.details], of = (t: Town, part: RegExp) => all(t).filter((p) => part.test(p.shape));
const HELD = [at('CoT', 8), at('KoD', 5)], TENTS = /:(low-|peaked-|walled-five|tent-)/;
/** Feet from the town to where what is laid at such a place is measured from. */
const middle = (id: string) => { const p = place(id).pos, m = place('malden').pos, [e, s] = LONE[id].from!; return [(p[0] - m[0]) * FEET_PER_MILE + e, (m[1] - p[1]) * FEET_PER_MILE + s]; };

it('measures the camp from the town, and the aqueduct from its own middle', () => {
  for (const [id, [x, z]] of [['malden-camp', [0, 0]], ['malden-windmills', WATER]] as const) { const m = middle(id); expect(Math.hypot(m[0] - x, m[1] - z), id).toBeLessThan(40); }
});
it('is there from the day it is found until it is fled from, and leaves its rubbish', () => {
  for (const [now, named, folk] of [[START, false, false], [at('CoT', 7), false, false], [at('CoT', 8), true, true], [at('KoD', 28), true, true], [at('KoD', 30), true, false], [at('TGS', 9), true, true], [at('AMoL', 40), true, false]] as const)
    expect([now, isNamed('malden-camp', now), !!folkOf(place('malden-camp'), now)]).toEqual([now, named, folk]);
  expect(all(lay('malden-camp', START))).toHaveLength(0);
  expect([START, at('CoT', 9), at('TGS', 9)].map((now) => folkOf(place('malden'), now))).toEqual(['altara', 'aiel', undefined]);
  const then = of(lay('malden-camp', HELD[1]), TENTS).length, after = of(lay('malden-camp', at('TGS', 9)), TENTS).length, late = lay('malden-camp', at('TGS', 20));
  expect(then).toBeGreaterThan(4000); expect(after).toBeLessThan(then / 15); expect(of(late, TENTS)).toHaveLength(0); expect(of(late, /litter/).length).toBeGreaterThan(300);
  expect(of(lay('malden-camp', at('KoD', 29)), /tents-fallen/).length).toBeGreaterThan(800);
  expect(of(lay('malden-camp', at('TGS', 9)), /:wagon$/)).toHaveLength(50);
});
it('has runners under its wagons while there is snow, and wheels after it', () => {
  const [snow, mud] = HELD.map((now) => lay('malden-camp', now));
  expect(of(snow, /:runners/).length).toBeGreaterThan(100); expect(of(snow, /:wagon$/)).toHaveLength(0); expect(of(mud, /:runners/)).toHaveLength(0); expect(of(mud, /:wagon$/).length).toBeGreaterThan(100);
});
it('reaches more than a mile from the walls on every side, and leaves its lanes and its one red tent free', () => {
  for (let a = 0; a < 6.28; a += 0.1) { expect(edgeAt(a) - 1390).toBeGreaterThan(4200); expect(edgeAt(a)).toBeLessThan(LONE['malden-camp'].radius); }
  const t = lay('malden-camp', HELD[1]), on = new Walkable(t), solid = (x: number, z: number, room: number) => on.solid(x, z, room);
  for (const p of of(t, /:(low-|peaked-|walled-five)/)) { const d = Math.hypot(p.x, p.z); expect(d).toBeGreaterThan(CAMP.from); expect(fromWay(p.x, p.z)).toBeGreaterThanOrEqual(49); expect(Math.hypot(p.x - RED_TENT[0], p.z - RED_TENT[1])).toBeGreaterThan(100); }
  expect(of(t, /:tent-command/)).toHaveLength(1); expect(solid(...t.stand!, 2)).toBe(false);
  expect(stretches(on.walk.ways, 3).flatMap((s) => peopled(s, CAMPED, solid)).length).toBeGreaterThan(400); expect(heldAt('malden-camp', HELD[1])!.locals).toBe(0);
  expect(all(t).length).toBeLessThan(24_000);
});
it('starts its ways at the town’s gates, and brings the water to the cistern', () => {
  const t = lay('malden', HELD[0]), ends = t.streets.filter((s) => s.width > 40).map((s) => s.pts[s.pts.length - 1]);
  for (const [x, z] of ends) expect(Math.min(...GATES.map(([u, v]) => Math.hypot(u - x, v - z))), `${x} ${z}`).toBeLessThan(130);
  for (const g of GATES) expect(WAYS.some(({ pts }) => Math.hypot(pts[0][0] - g[0], pts[0][1] - g[1]) < 20)).toBe(true);
  const old = of(t, /altaran-inland:aqueduct-arch/).sort((a, b) => a.x - b.x), last = old[old.length - 1]; // the kit's own two, beside the cistern
  expect(Math.hypot(last.x + (last.w / 2) * Math.cos(last.turn) - CISTERN[0], last.z + (last.w / 2) * Math.sin(last.turn) - CISTERN[1])).toBeLessThan(8); expect(Math.abs(last.turn - INSIDE_TURN)).toBeLessThan(0.06);
  for (const h of t.homes) for (const [x, z] of INSIDE) expect(Math.hypot(h.x - x, h.z - z)).toBeGreaterThan(Math.min(h.w, h.d) / 2 + 8);
});
it('runs downhill all the way, on arches over the valleys and along the ground on the ridges', () => {
  const far = (x: number) => roofAt(x) - valleyFt(x, pipeZ(x)); let last = -Infinity;
  for (let x = WALL[0]; x < OUTLET[0]; x += 50) { expect(roofAt(x)).toBeGreaterThanOrEqual(last); last = roofAt(x); expect(far(x), `${x}`).toBeGreaterThan(-0.5); }
  for (const [x] of [MILLS, CLEARING]) expect(far(x)).toBeLessThan(7); expect(far(13_000)).toBeGreaterThan(80); expect(far(4000)).toBeGreaterThan(50);
  const [x, z] = shoreAt(Math.PI + 0.24); expect(OUTLET[0] - x).toBeGreaterThan(-60); expect(Math.abs(z - OUTLET[1])).toBeLessThan(200);
  expect((x - 0) / FEET_PER_MILE).toBeGreaterThan(4.5); expect((x - 0) / FEET_PER_MILE).toBeLessThan(5.3); expect(ROOF).toHaveLength(5);
  const t = lay('malden-windmills', START); expect(of(t, /mill-tower/)).toHaveLength(7); expect(of(t, /arch-|channel-/).length).toBeGreaterThan(700);
  expect(all(lay('malden-windmills', at('TGS', 20)))).toHaveLength(all(t).length);
});
it('lies in a valley with a ridge a thousand paces beyond the tents on either side', () => {
  for (const z of [-3000, 0, 3000]) { expect(valleyFt(WEST(z), z)).toBeGreaterThan(90); expect(-WEST(z) - edgeAt(Math.atan2(z, WEST(z)))).toBeGreaterThan(1800); }
  expect(valleyFt(EAST(300), 300)).toBeLessThan(0.55 * valleyFt(EAST(-5600), -5600)); // the saddle
  for (let a = 0; a < 6.28; a += 0.2) for (const r of [0, 2000, 4000, 6000]) expect(Math.abs(valleyFt(r * Math.cos(a), r * Math.sin(a)))).toBeLessThan(8);
});
