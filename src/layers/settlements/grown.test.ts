// That a town nobody planned looks like one: its roads meet at a market, its lanes end at older ones, and no two houses share ground.
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { Way } from '../../core/ways';
import { THINGS } from '../../kits/streets/things';
import { areaOf, inRing, Taken, toRing } from './grown';
import { boxes, laySteps } from './laying';
import { off, planTown, type Setting } from './plan';
import { Walkable, walkOf } from './spot';

const all = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const place = (id: string, type: Place['type'], culture: string) => ({ id, name: id, type, culture, region: null, pos: [0, 0], importance: 2, status: 'inhabited' }) as unknown as Place;
const set: Setting = { roads: [0.3, 2, 4], blocked: (x, z) => x < -900 && z > 700 };
const middle = (h: { x: number; z: number; turn: number; d: number; deep: number }) => { const v = (h.d - h.deep) / 2; return { x: h.x - v * Math.sin(h.turn), z: h.z + v * Math.cos(h.turn) }; };

describe.each([['baerlon', 'town', 'andoran'], ['samara', 'town', 'ghealdanin'], ['some-village', 'village', 'two-rivers'], ['falme', 'town', 'toman-head'], ['lugard', 'city', 'murandian']] as const)('%s', (id, type, culture) => {
  const at = place(id, type, culture), town = planTown(at, set), chief = town.markets!.find((m) => m.chief)!;
  it('is the same each time', () => { const again = planTown(at, set); expect(again.streets).toEqual(town.streets); expect(again.homes.length).toBe(town.homes.length); });
  it('has no two houses on the same ground, and none in a street or a market', () => {
    const taken = new Taken(), over: string[] = [];
    for (const h of town.homes) { const box = Taken.box({ ...middle(h), turn: h.turn, w: h.w - 1, d: h.deep - 1 }); if (!taken.free(box)) over.push(`${h.x | 0} ${h.z | 0}`); taken.take(box); }
    expect(over).toEqual([]);
    for (const h of town.homes) {
      const { x, z } = middle(h);
      for (const m of town.markets!) if (!h.hall) expect(inRing(m.ring, x, z), `${x | 0} ${z | 0}`).toBe(false);
    }
    const pieces = town.streets.flatMap((s) => s.pts.slice(1).map((p, i) => ({ a: s.pts[i], b: p, half: s.width / 2 })));
    const on = town.homes.slice(0, 600).filter((h) => { const { x, z } = middle(h); return pieces.some(({ a, b, half }) => off(x, z, a, b) < half + Math.min(h.deep, h.w) / 2 - 2); });
    expect(on.map((h) => `${h.x | 0} ${h.z | 0}`)).toEqual([]);
  });
  it('has its doors on a street or the market', () => {
    const pieces = town.streets.flatMap((s) => s.pts.slice(1).map((p, i) => ({ a: s.pts[i], b: p, half: s.width / 2 })));
    const lost = town.homes.slice(0, 600).filter((h) => { const x = h.x - (h.d / 2) * Math.sin(h.turn), z = h.z + (h.d / 2) * Math.cos(h.turn); return !town.markets!.some((m) => toRing(m.ring, x, z) < 40) && !pieces.some(({ a, b, half }) => off(x, z, a, b) < half + 40); });
    expect(lost.length / Math.min(600, town.homes.length)).toBeLessThan(0.02); // outside the gates, houses stand where they like
  });
  it('has a market where its roads meet, of no plain shape', () => {
    const roads = town.streets.filter((s) => s.width === Math.max(...town.streets.map((t) => t.width)));
    expect(roads.length).toBeGreaterThan(1);
    expect(roads.some((s) => s.pts.some((p) => inRing(chief.ring, ...p)))).toBe(true);
    expect(areaOf(chief.ring)).toBeGreaterThan(type === 'village' ? 8000 : 25_000);
  });
  if (type !== 'village') it('has stalls in rows on it, with room between them and the doors, and the roads kept open', () => {
    const houses = new Walkable(walkOf(town)), laying = all(laySteps(at, town, (x, z, r) => houses.solid(x, z, r)))!, on = laying.things.filter((t) => inRing(chief.ring, t.x, t.z)), stalls = on.filter((t) => THINGS[t.name] && THINGS[t.name].deep > 7 && THINGS[t.name].deep < 7.9);
    expect(stalls.length).toBeGreaterThan(11);
    for (const t of stalls) for (const s of laying.stretches) expect(s.way.off(t.x, t.z)).toBeGreaterThan(s.width / 2 + 2);
    const taken = new Taken();
    for (const t of boxes({ ...laying, things: on })) { const box = Taken.box({ ...t, w: t.w - 0.2, d: t.d - 0.2 }); expect(taken.free(box)).toBe(true); taken.take(box); }
    expect([Way.Paved, Way.Trodden]).toContain(chief.way);
  });
});

it.each([['canluum', 'city', 'kandori'], ['katar', 'town', 'domani'], ['godan', 'town', 'tairen'], ['maderin', 'town', 'altaran'], ['nor-chasen', 'village', 'altaran']] as const)('the roads of %s run whole from the market to the gates, past whatever else stands there', (id, type, culture) => {
  const { streets, radius } = planTown(place(id, type, culture), { ...set, blocked: () => false }), widest = Math.max(...streets.map((s) => s.width)), roads = streets.filter((s) => s.width === widest);
  for (const { pts: [a, ...rest] } of roads) { const far = [a, rest[rest.length - 1]].map((p) => Math.hypot(...p)); expect(Math.min(...far)).toBeLessThan(radius * 0.3); expect(Math.max(...far)).toBeGreaterThan(radius * 0.7); }
});
it('no lane of Tear goes through the wall of its inner city', () => {
  const { streets, parts } = planTown(place('tear-city', 'city', 'tairen'), { ...set, blocked: () => false }), walls = parts.filter((p) => p.shape === 'curtain'), widest = Math.max(...streets.map((s) => s.width));
  expect(walls.length).toBeGreaterThan(20);
  const through = streets.filter((s) => s.width < widest).flatMap((s) => s.pts).filter(([x, z]) => walls.some((w) => Math.abs((x - w.x) * Math.cos(w.turn) + (z - w.z) * Math.sin(w.turn)) < w.w / 2 && Math.abs((z - w.z) * Math.cos(w.turn) - (x - w.x) * Math.sin(w.turn)) < w.d / 2));
  expect(through).toEqual([]);
});
