import { afterEach, describe, expect, it } from 'vitest';
import skeleton from '../../world/skeleton/places.json';
import type { Place, World } from '../contracts';
import { allKits } from '../kits/found';
import { ADDRESS, LEFT_OUT } from '../layers/settlements/addresses';
import { waysInto } from '../layers/settlements/dress';
import { insideAt, roomsOf, sorted } from '../layers/ui/inside';
import { entryOf, find, indexOf } from '../layers/ui/find';
import { planTown } from '../layers/settlements/plan';
import { at as when, START } from '../story/when';
import { addCave, houseOf, setWaysIn, waysIn, type WayIn } from './doors';
import { layRooms } from './rooms';

const places = skeleton as unknown as Place[], world = { places, regions: [], lines: [], meta: { xMin: -10950, xMax: 10950 } } as unknown as World, place = (id: string) => places.find((p) => p.id === id)!;
const at = (now: number) => { const steps = waysInto(now); for (;;) { const s = steps.next(); if (s.done) return s.value; } };
afterEach(() => setWaysIn([]));

describe('what one can go into', () => {
  it('has every building of the kits with rooms, each at a place of the map and with a door on the ground', () => {
    const all = at(START), ids = new Set(places.map((p) => p.id));
    for (const kit of allKits) for (const b of kit.buildings) if (b.inside) expect(ids, b.id).toContain(b.place);
    expect(all.map((w) => w.id)).toEqual(expect.arrayContaining(['winespring-inn', 'white-tower', 'heart-of-the-stone', 'stone-river-gate']));
    for (const w of all) { expect(w.fronts.length, w.id).toBeGreaterThan(0); expect(w.id in ADDRESS || Object.values(LEFT_OUT).flat().includes(w.id) || places.some((p) => p.id === w.place), w.id).toBe(true); }
  });
  it('lists what lies within a city on the card of the city too, and nothing on that of a place without rooms', () => {
    setWaysIn(at(START));
    const names = (id: string) => insideAt({ world }, place(id)).map((w) => w.id);
    expect(names('white-tower')).toContain('white-tower'); expect(names('tar-valon')).toContain('white-tower');
    expect(names('tear-city')).toContain('heart-of-the-stone'); expect(names('emonds-field')).toEqual(['winespring-inn']);
    expect(names('dragonmount')).toEqual([]);
  });
  it.each(['salidar', 'black-tower', 'emonds-field', 'fal-dara'])('names no door of %s before the town has it, and none that it has lost', (id) => {
    for (const now of [START, when('TFoH', 27), when('LoC', 42), when('WH', 0), when('KoD', 'epilogue'), when('AMoL', 30)]) {
      const there = new Set((planTown(place(id), { roads: [], now, blocked: () => false }).insides ?? []).map((i) => i.id));
      expect(new Set(at(now).filter((w) => w.place === id).map((w) => w.id)), `${id} at ${now}`).toEqual(there);
    }
  });
  it('knows a landmark by the place that it stands at', () => {
    setWaysIn(at(START));
    const lift = layRooms({ id: 'heart-of-the-stone', place: 'stone-of-tear', pos: place('stone-of-tear').pos, turn: 0, elevFt: () => 0 });
    expect(insideAt({ world }, place('stone-of-tear')).map((w) => w.id)).toContain('heart-of-the-stone');
    lift();
  });
  it('takes in caves, and lets go of them', () => {
    const cave: WayIn = { id: 'hole', name: 'A hole', place: 'emonds-field', rooms: [], fronts: [], mouth: { pos: [0, 0], elevFt: () => 0 } }, close = addCave(cave);
    expect(waysIn()).toContain(cave); close(); expect(waysIn()).toEqual([]);
  });
  it('finds the nearest of several buildings that are alike', () => {
    const lay = (x: number) => layRooms({ id: 'twin', pos: [x, 0], turn: 0, elevFt: () => 0 }), lifts = [lay(50), lay(3), lay(-20)];
    expect(houseOf('twin', [0, 0], (a, b) => Math.abs(a[0] - b[0]))!.pos[0]).toBe(3);
    for (const lift of lifts) lift();
    expect(houseOf('twin', [0, 0], () => 0)).toBe(null);
  });
  it('is found by name in the search, apart from its town', () => {
    const town = { kind: 'place' as const, data: place('emonds-field') }, way = at(START).find((w) => w.id === 'winespring-inn')!, index = [...indexOf([town]), entryOf(town, way)];
    expect(find(index, 'winespring')[0].way).toBe(way); expect(find(index, 'emonds')[0].way).toBeUndefined();
  });
  it('shows doors of several places from high up, and the nearest ones to somebody who is down there', () => {
    const list = ['caemlyn', 'caemlyn', 'emonds-field', 'tear-city'].map((id, n) => ({ n, place: place(id) })), from = (altitudeMiles: number) => sorted(list, { flight: { pos: place('caemlyn').pos, altitudeMiles }, world } as never).map((d) => d.place.id);
    expect(new Set(from(5000).slice(0, 3)).size).toBe(3); expect(from(1).slice(0, 2)).toEqual(['caemlyn', 'caemlyn']);
  });
  it('names a few rooms and counts the rest', () => {
    expect(roomsOf({ rooms: [] })).toBe(''); expect(roomsOf({ rooms: ['The guard hall', 'The Heart'] })).toBe('The guard hall, the Heart');
    expect(roomsOf({ rooms: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] })).toBe('A, B, C, D and 3 more rooms');
  });
});
