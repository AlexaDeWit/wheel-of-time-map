// That towns have water to hand, and that no well stands in a street, in a house or in a river.
import { describe, expect, it } from 'vitest';
import type { Place } from '../../contracts';
import { THINGS, type Thing } from '../../kits/streets/things';
import { laySteps } from './laying';
import { off, planTown, type Setting, type Town } from './plan';
import { Walkable, walkOf } from './spot';

const all = <T>(steps: Generator<unknown, T>): T => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
const place = (id: string, type: string, culture: string, more: Partial<Place> = {}) => ({ id, name: id, type, culture, region: null, pos: [0, 0], importance: 2, status: 'inhabited', ...more }) as unknown as Place;
const river: Setting = { roads: [0.3, 2, 4], blocked: (x) => x > 420 && x < 520 };
const made = (p: Place, empty = false, set = river) => { const town = planTown(p, set), houses = new Walkable(walkOf(town)); return { town, things: all(laySteps(p, town, (x, z, r) => houses.solid(x, z, r), empty))!.things }; };
const WET = /well$|washing|dry-tank/;
const inHouse = (town: Town, x: number, z: number, room: number) => town.homes.some((h) => { const c = Math.cos(h.turn), s = Math.sin(h.turn), v = (h.d - h.deep) / 2, a = x - h.x + v * s, b = z - h.z - v * c; return Math.hypot(Math.max(0, Math.abs(a * c + b * s) - h.w / 2), Math.max(0, Math.abs(b * c - a * s) - h.deep / 2)) < room; });

describe.each([['some-hill', 'village', 'two-rivers'], ['some-tear', 'village', 'tairen'], ['baerlon', 'town', 'andoran'], ['some-domani', 'town', 'domani']])('the wells of %s', (id, type, culture) => {
  const p = place(id, type, culture), { town, things } = made(p), wells = things.filter((t) => WET.test(t.name));
  it('are enough for its houses, with a place to wash, and the same each time', () => {
    const houses = town.homes.reduce((n, h) => n + h.count, 0), dug = wells.filter((t) => /well$/.test(t.name)).length;
    expect(dug).toBeGreaterThan(0); expect(houses / dug).toBeLessThan(type === 'village' ? 60 : 110);
    expect(wells.length).toBeGreaterThanOrEqual(0.85 * town.commons!.length); // what the plan finds room for is there on the ground
    expect(wells.some((t) => t.name === 'washing')).toBe(true);
    expect(planTown(p, river).commons).toEqual(town.commons);
  });
  it('stand on dry ground, clear of streets, houses and each other', () => {
    for (const { name, x, z, turn } of wells) {
      const { long, deep } = THINGS[name] as Thing, c = Math.cos(turn), s = Math.sin(turn);
      for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) {
        const px = x + u * long * c - v * deep * s, pz = z + u * long * s + v * deep * c;
        expect(river.blocked(px, pz)).toBe(false); expect(inHouse(town, px, pz, 0.2), `${name} ${x | 0} ${z | 0}`).toBe(false);
        for (const st of town.streets) for (let i = 1; i < st.pts.length; i++) expect(off(px, pz, st.pts[i - 1], st.pts[i]), `${name} on a street of ${st.width}`).toBeGreaterThan(st.width / 2);
      }
      for (const o of wells) if (o.x !== x || o.z !== z) expect(Math.hypot(o.x - x, o.z - z)).toBeGreaterThan(100);
    }
  });
});

it('raises the bucket as the people there do', () => {
  const names = (culture: string, type = 'town') => new Set((planTown(place('somewhere', type, culture), river).commons ?? []).map((c) => c.name));
  expect([...names('andoran')].sort()).toEqual(['washing', 'well']); expect([...names('altaran')].sort()).toEqual(['bow-well', 'washing']);
  expect([...names('murandian', 'village')]).toContain('sweep-well');
});
it('puts a washing place by the water, if there is any', () => {
  const tanks = (planTown(place('baerlon', 'town', 'andoran'), river).commons ?? []).filter((c) => c.name === 'washing'), by = tanks.filter((c) => c.x > 300 && c.x < 640);
  expect(by.length / tanks.length).toBeGreaterThanOrEqual(0.5);
});
it('leaves the wells of an empty town, with nobody’s washing, and digs none in Tar Valon or in a ruin', () => {
  const gone = made(place('some-empty-town', 'town', 'andoran'), true).things.filter((t) => WET.test(t.name));
  expect(gone.some((t) => t.name === 'well')).toBe(true); expect(gone.some((t) => t.name === 'washing')).toBe(false); expect(gone.some((t) => t.name === 'dry-tank')).toBe(true);
  const left = made(place('eianrod', 'town', 'cairhienin', { status: 'abandoned' }), true).things; // people ran from it with the wells all over town (TFoH 30)
  expect(left.filter((t) => t.name === 'well').length).toBeGreaterThan(4);
  for (const id of ['tar-valon', 'malden']) expect(planTown(place(id, 'town', id === 'malden' ? 'altaran' : 'tar-valon'), river).commons, id).toBeUndefined();
  expect(planTown(place('some-ruin', 'ruin', 'andoran', { status: 'ruined' }), river).commons).toBeUndefined();
});
