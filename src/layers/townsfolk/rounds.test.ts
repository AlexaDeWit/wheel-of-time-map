import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { allFolk } from '../../people/folk';
import { at as when } from '../../story/when';
import { planTown } from '../settlements/plan';
import { SHARED, Walkable } from '../settlements/spot';
import { WAYS } from '../../kits/streets/people';
import { SWEEP } from '../../kits/streets/water';
import { BUCKET, atDoor, atStall, atWell, peopled, standOf, stretches, type Stand, type Walker } from './rounds';
import { CROWD, folkOf, handsFor, LATE, MAIN, meets, outAt } from './who';

const place = (type: string, culture = 'andoran') => ({ id: `some-${type}`, name: '', type, culture, region: null, importance: 3, status: 'inhabited', pos: [0, 0] }) as unknown as Place;
const at = (w: Walker, t: number): Stand => standOf(w, t, { x: 0, z: 0, yaw: 0, a: 0, b: 0, k: 0 });
const street = { pts: [0, 0, 300, 0, 500, 120], width: 30, x: 0, z: 0, long: 533, seed: 5 };

describe('a street', () => {
  it('is cut into stretches with nothing lost', () => {
    const ways = new Float32Array([0, 0, 900, 0, 24, 900, 0, 900, 700, 24, 0, 50, 200, 50, 18]), all = stretches(ways, 3);
    expect(all.reduce((n, s) => n + s.long, 0)).toBeCloseTo(1800, 0);
    expect(Math.max(...all.map((s) => s.long))).toBeLessThan(641);
    expect(all.at(-1)).toMatchObject({ width: 18, long: 200 });
    expect(stretches(ways, 3, new Uint8Array([1, 1, 0])).map((s) => s.stony)).toEqual(all.map((s) => s.width === 24));
  });
  const folk = peopled(street, 0.07, () => false);
  it('has walkers and people who stand, always the same ones', () => {
    expect(folk.length).toBeGreaterThan(25);
    expect(folk.filter((w) => w.does === 'walk').length / folk.length).toBeGreaterThan(0.5);
    expect(peopled(street, 0.07, () => false)).toEqual(folk);
  });
  it('keeps its walkers apart, facing where they go, at an even pace', () => {
    const walkers = folk.filter((w) => w.go);
    for (let t = 0; t < 400; t += 13) {
      const all = walkers.map((w) => at(w, t));
      all.forEach((a, i) => all.slice(0, i).forEach((b, j) => { if (walkers[i].loop === walkers[j].loop) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1.5); }));
      walkers.forEach((w, i) => {
        const a = all[i], b = at(w, t + 0.25), go = Math.hypot(b.x - a.x, b.z - a.z);
        expect(go).toBeLessThan(w.go * 0.26); expect(go).toBeGreaterThan(w.go * 0.1);
        expect(((b.x - a.x) * Math.sin(a.yaw) + (b.z - a.z) * Math.cos(a.yaw)) / go).toBeGreaterThan(0.3);
      });
    }
  });
  it('leaves out what stands in the way', () => {
    const solid = (x: number, _z: number, room: number) => Math.abs(x - 150) < 20 + room;
    for (const w of peopled(street, 0.07, solid)) for (let t = 0; t < 300; t += 3) expect(Math.abs(at(w, t).x - 150)).toBeGreaterThan(17);
  });
});
it.each(['city', 'town', 'village'])('keeps everybody in a %s out of its houses', (type) => {
  const town = planTown(place(type), { roads: [0.4, 2.5, 4], blocked: () => false }), walkable = new Walkable(town), { ways, doors } = walkable.walk, solid = (x: number, z: number, room: number) => walkable.solid(x, z, room), { main, lane, door } = CROWD[type as 'city'];
  const near = stretches(ways, 1).filter((s) => Math.hypot(s.x, s.z) < 1500), folk = near.flatMap((s) => peopled(s, s.width >= MAIN ? main : lane, solid));
  if (door) for (let i = 0; i < doors.length; i += 3) folk.push(...atDoor(doors[i], doors[i + 1], doors[i + 2], i, door, solid));
  expect(folk.length).toBeGreaterThan({ city: 300, town: 100, village: 8 }[type]!);
  for (const w of folk) for (let t = 0; t < 200; t += 20) { const { x, z } = at(w, t); expect(walkable.solid(x, z, 0)).toBe(false); }
}, 30_000);

it('puts a seller behind each stall, and those who buy before it', () => {
  const turn = 0.7, c = Math.cos(turn), s = Math.sin(turn);
  let sold = 0, bought = 0;
  for (const deep of [7.8, 4.2]) for (let seed = 0; seed < 200; seed++) {
    const folk = atStall(100, 50, turn, deep, seed, () => false);
    if (folk.length) expect(folk[0].does).toBe('sell');
    for (const { loop: { at: [x, z] }, yaw, does } of folk) {
      const v = (z - 50) * c - (x - 100) * s, look = Math.cos(yaw) * c - Math.sin(yaw) * s; // along the way the front looks
      if (does === 'sell') { sold++; expect(v).toBeLessThan(-2); expect(look).toBeGreaterThan(0.9); } else { bought++; expect(v).toBeGreaterThan(2); expect(look).toBeLessThan(-0.9); }
    }
  }
  expect(sold).toBeGreaterThan(330); expect(bought).toBeGreaterThan(100);
  expect(atStall(0, 0, 0, 4.2, 3, () => true)).toEqual([]);
});
it('has people wash at a tank, turn the crank of a well and wait for the bucket', () => {
  const turn = 0.7, c = Math.cos(turn), s = Math.sin(turn), does = { washing: { wash: 0, crank: 0, talk: 0 }, well: { wash: 0, crank: 0, talk: 0 }, 'bow-well': { wash: 0, crank: 0, talk: 0 }, 'sweep-well': { wash: 0, crank: 0, talk: 0 } };
  expect(BUCKET).toBeCloseTo(SWEEP - 1.4);
  for (const [sort, name] of SHARED.entries()) for (let seed = 0; seed < 200; seed++) {
    const folk = atWell(sort, 100, 50, turn, seed, () => false);
    for (const w of folk) {
      const [x, z] = w.loop.at, u = (x - 100) * c + (z - 50) * s, v = (z - 50) * c - (x - 100) * s, ahead = [Math.sin(w.yaw) * c + Math.cos(w.yaw) * s, Math.cos(w.yaw) * c - Math.sin(w.yaw) * s];
      if (w.does in does[name]) does[name][w.does as 'wash']++;
      if (w.does === 'wash') { expect(Math.abs(v)).toBeCloseTo(4.25); expect(Math.abs(u)).toBeLessThan(8); expect(ahead[1] * Math.sign(v)).toBeCloseTo(-1); } // on the knees, facing the water
      else if (w.does === 'crank') { expect(u).toBeGreaterThan(4); expect(ahead[0]).toBeCloseTo(-1); } else expect(Math.hypot(u - (name === 'sweep-well' ? BUCKET : 0), v)).toBeGreaterThan(4.4);
      if (w.does === 'wash' || w.does === 'crank') expect(w.order).toBeGreaterThan(LATE);
    }
  }
  expect(does.washing.wash).toBeGreaterThan(400); expect(does.well.crank).toBeGreaterThan(60);
  for (const name of SHARED) expect(does[name].talk, name).toBeGreaterThan(20);
  expect(atWell(1, 0, 0, 0, 3, () => true).filter((w) => w.does !== 'crank')).toEqual([]);
});
it('finds somebody to wash and to turn a crank among every people with wells, and nobody rich or armed', () => {
  for (const culture of Object.keys(WAYS)) for (const type of ['city', 'town', 'village'] as const) {
    const id = folkOf(place(type, culture)), folk = allFolk.find((f) => f.id === id);
    if (!folk || id === 'seanchan') continue; // no town of theirs has wells yet
    for (const does of ['wash', 'crank'] as const) {
      const hands = handsFor(folk, type, does);
      expect(hands.length, `${does}, ${id} in a ${type}`).toBeGreaterThan(0);
      for (const l of hands) expect(l.id).not.toMatch(/merchant|lord|lady|guard|guild|arms|soldier|cloak|rider|noble/);
    }
  }
});
it('dresses everybody in something that is worn there', () => {
  expect(folkOf(place('city', 'tairen'))).toBe('tear');
  expect(folkOf({ ...place('city'), status: 'ruined' })).toBeUndefined();
  // Sidon burns in TDR 33.
  expect(folkOf({ ...place('village', 'altaran'), id: 'sidon' }, when('TDR', 32))).toBe('altara');
  expect(folkOf({ ...place('village', 'altaran'), id: 'sidon' }, when('TDR', 33))).toBeUndefined();
  // The story comes to a village on Toman Head and finds nobody there.
  expect([when('TGH', 40), when('TGH', 41)].map((now) => !!folkOf({ ...place('village', 'toman-head'), id: 'star-juggler-village' }, now))).toEqual([true, false]);
  const indoors = (f: (typeof allFolk)[number]) => f.looks.every((l) => l.weight === 0); // the household of one great building, never in a street
  for (const folk of allFolk.filter((f) => !indoors(f))) for (const size of ['city', 'town', 'village'] as const) {
    const looks = folk.looks.filter((l) => meets(l, size));
    expect(looks.some((l) => l.moves.includes('walk')) && looks.some((l) => l.moves.includes('stand')), `${folk.id} in a ${size}`).toBe(true);
    expect(looks.some((l) => (l.weight ?? 1) >= 1 && l.build.frame !== 'child' && l.moves.some((m) => ['talk', 'listen', 'stand'].includes(m))), `who sells for ${folk.id}`).toBe(true);
    expect(new Set(looks.map((l) => l.build.frame)).size, `${folk.id} in a ${size}`).toBeGreaterThan(1);
  }
});
it('sends most of them home at night, a few at a time', () => {
  expect(outAt(-0.5)).toBe(LATE); expect(outAt(0.6)).toBe(1);
  for (let h = -0.3; h < 0.3; h += 0.01) expect(outAt(h + 0.01) - outAt(h)).toBeLessThan(0.08);
});
