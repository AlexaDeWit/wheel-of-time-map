// Whitebridge with its own road and river: its bridge comes down in the market square, as it does in the first book (EotW 26).
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FEET_PER_MILE, type Ctx, type Line, type Place } from '../../contracts';
import { HALF, RAMP, whiteBridge } from '../../landmarks/white-bridge/plan';
import { fates } from '../../story/towns';
import { modelToWorld, standAt, worldToModel } from '../landmarks/place';
import { areaOf, boxOf, inRing, toRing } from './grown';
import { planTown } from './plan';
import { alongBridge, settingOf, survey } from './site';
import { radiusFt } from './size';

const LAP = 21_900, place = (JSON.parse(readFileSync('world/skeleton/places.json', 'utf8')) as Place[]).find((p) => p.id === 'whitebridge')!;
/** The Arinelle and the Caemlyn road near the town, as the bake has them: x, y and width in miles. The skeleton's road only starts here. */
const near = {
  river: [[-757.23, -742.18, 0.449], [-756.99, -742.73, 0.449], [-756.77, -743.29, 0.45], [-756.53, -743.84, 0.45], [-756.3, -744.4, 0.45], [-756.21, -744.94, 0.45], [-756.12, -745.48, 0.45], [-756.02, -746.01, 0.451], [-755.93, -746.55, 0.451], [-755.73, -747.07, 0.451]],
  road: [[-757.149, -744.424, 0.01], [-756.99, -744.48, 0.01], [-756.873, -744.496, 0.01], [-756.694, -744.532, 0.01], [-756.634, -744.522, 0.01], [-756.462, -744.494, 0.01], [-756.289, -744.465, 0.01], [-756.117, -744.436, 0.01], [-755.944, -744.407, 0.01], [-755.9, -744.4, 0.01], [-755.725, -744.3, 0.01], [-755.575, -744.225, 0.01], [-755.275, -744.075, 0.01], [-754.625, -743.75, 0.01]],
};
const lines = Object.entries(near).map(([type, points]) => ({ id: type, name: type, type, importance: 2, confidence: 'high', points: points.map(([x, y, width]) => [x, y, 100, width]) })) as unknown as Line[];
const feet = ([x, y]: readonly number[]): [number, number] => [(x - place.pos[0]) * FEET_PER_MILE, (place.pos[1] - y) * FEET_PER_MILE];
const bridge = standAt(whiteBridge, place.pos, lines.filter((l) => l.type === 'river'), LAP), foot = feet(modelToWorld(bridge, HALF + RAMP, 0));
const clear = alongBridge(bridge, whiteBridge.sizeFt).map(({ pos, r }) => { const [x, z] = feet(pos); return { x, z, r }; });
const steps = survey({ world: { lines, meta: { xMin: -LAP / 2, xMax: LAP / 2 } }, terrain: { elevFt: () => 100, cover: () => null } } as unknown as Ctx, place.pos, radiusFt(place), clear, true);
let site = steps.next(); while (!site.done) site = steps.next();
const set = settingOf(site.value.site), town = planTown(place, set), { ring } = town.markets!.find((m) => m.chief)!;
type Side = readonly [readonly [number, number], readonly [number, number]];
const turns = ([a, b]: Side, c: readonly [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cross = (p: Side, q: Side) => turns(p, q[0]) * turns(p, q[1]) < 0 && turns(q, p[0]) * turns(q, p[1]) < 0;

it('has a big square of one piece where the bridge comes down', () => {
  expect(inRing(ring, ...foot)).toBe(true);
  expect(toRing(ring, ...foot)).toBeLessThan(120); // at its edge, and not out in the middle
  const { long, wide } = boxOf(ring);
  expect(wide).toBeGreaterThan(400);
  expect(long / wide).toBeLessThan(1.8);
  expect(Math.abs(areaOf(ring))).toBeGreaterThan(200_000);
  const side = (i: number) => [ring[i], ring[(i + 1) % ring.length]] as const, met: string[] = [];
  for (let i = 0; i < ring.length; i++) for (let j = i + 2; j < ring.length; j++) if ((j + 1) % ring.length !== i && cross(side(i), side(j))) met.push(`${i} ${j}`);
  expect(met).toEqual([]);
});
it('keeps its houses off the bridge and out of the square, and has them all round it', () => {
  const quarters = new Set<number>(), middle = boxOf(ring);
  for (const h of town.homes) {
    const c = Math.cos(h.turn), s = Math.sin(h.turn);
    for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) {
      const x = h.x + u * h.w * c - v * h.d * s, z = h.z + u * h.w * s + v * h.d * c, [along, off] = worldToModel(bridge, [place.pos[0] + x / FEET_PER_MILE, place.pos[1] - z / FEET_PER_MILE], LAP);
      expect(Math.abs(along) < HALF + RAMP && Math.abs(off) < 42, `house at ${h.x | 0} ${h.z | 0} on the bridge`).toBe(false);
    }
    if (!h.hall) expect(inRing(ring, h.x, h.z), `house at ${h.x | 0} ${h.z | 0} in the square`).toBe(false);
    if (toRing(ring, h.x, h.z) < 70) quarters.add(Math.floor((Math.atan2(h.z - middle.z, h.x - middle.x) + Math.PI) / (Math.PI / 2)) % 4);
  }
  expect(quarters.size).toBe(4);
});
it('leads every main road to the square, with no turn back', () => {
  const main = Math.max(...town.streets.map((s) => s.width)), roads = town.streets.filter((s) => s.width === main);
  expect(roads.length).toBeGreaterThan(2);
  for (const { pts } of roads) {
    expect(Math.min(...pts.map((p) => toRing(ring, ...p)))).toBeLessThan(90);
    for (let i = 1; i < pts.length - 1; i++) { const a = [pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]], b = [pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]]; expect(a[0] * b[0] + a[1] * b[1]).toBeGreaterThanOrEqual(0); }
  }
});
it('has the Wayfarers’ Rest and the merchant’s house on the square, looking over it', () => {
  for (const id of ['wayfarers-rest', 'whitebridge-merchant-house']) {
    const p = town.named!.find((n) => n.id === id)!, front = (by: number): [number, number] => [p.x - by * Math.sin(p.turn), p.z + by * Math.cos(p.turn)];
    expect(toRing(ring, ...front(p.d / 2)), id).toBeLessThan(45);
    expect(inRing(ring, ...front(p.d / 2 + 60)), id).toBe(true);
  }
});
it('loses half a dozen buildings round the square, and no others, once Moiraine comes through (EotW 28)', () => {
  const burnt = planTown(place, { ...set, fate: fates.whitebridge.scarred }).homes.filter((h) => h.was), houses = burnt.reduce((n, h) => n + h.count, 0);
  expect(houses).toBeGreaterThan(3);
  expect(houses).toBeLessThan(9);
  for (const h of burnt) expect(toRing(ring, h.x, h.z)).toBeLessThan(90);
});
