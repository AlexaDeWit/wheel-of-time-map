import { describe, expect, it } from 'vitest';
import type { Ctx, Line, Place } from '../../contracts';
import { Biome } from '../../contracts';
import { Draughtsman, type QuietNumbers, type TownNumbers } from './draft';
import { gistOf } from './gist';
import { carryOut, inOne, packed } from './orders';
import { namesIn } from './brought';
import { AT, PART, RISES, useIn } from './stock';
import { settingOf, survey } from './site';

const city = { id: 'baerlon', name: 'Baerlon', type: 'town', region: null, pos: [0, 0], importance: 1, status: 'inhabited', culture: 'andoran' } as unknown as Place;
const river = { type: 'river', points: [[-0.3, 5, 0, 0.1], [-0.3, -5, 0, 0.1]] } as unknown as Line;
/** Lake in the east, farmland in the south. */
const ctx = {
  world: { lines: [river], meta: { xMin: -100, xMax: 100 } },
  terrain: { elevFt: () => 100, cover: ([x, y]: [number, number]) => ({ biome: x > 0.25 ? Biome.Lake : y < -0.2 ? Biome.Farmland : Biome.Grassland, trees: 0, shore: 0 }) },
} as unknown as Ctx;
function all<T>(steps: Generator<unknown, T>): T { for (;;) { const s = steps.next(); if (s.done) return s.value; } }
const order = (key = 1) => ({ key, place: city, site: all(survey(ctx, [0, 0], 1500, [{ x: 100, z: 0, r: 50 }], true)).site });

describe('drafts of towns', () => {
  it('lay no stone on water that was not known when the town was laid out', () => {
    const by = new Draughtsman(), town = all(by.town(order())), at = town.districts.findIndex((d) => d.paved && d.houses > 10), n = 24;
    const ground = (wet?: Uint8Array) => { const { stock: { n: count, data } } = all(by.close({ key: 1, district: at, stones: true, wet: wet && { n, at: wet } })); let k = 0; for (let i = 0; i < count; i++) if (useIn(data[i * PART + AT.what]) === RISES) k++; return k; };
    expect(ground(new Uint8Array(n * n))).toBe(ground());
    expect(ground(new Uint8Array(n * n).fill(1))).toBeLessThan(ground() * 0.1);
  });
  it('lay each stone once, and not again for the large districts that hold fields', () => {
    const by = new Draughtsman(), town = all(by.town({ ...order(), place: { ...city, id: 'caemlyn', type: 'city' } as Place })), paved = town.districts.filter((d) => d.paved);
    expect(paved.length).toBeGreaterThan(5);
    expect(new Set(paved.map((d) => d.half)).size).toBe(1);
    expect(new Set(paved.map((d) => `${d.x} ${d.z}`)).size).toBe(paved.length);
    expect(Math.max(...town.districts.map((d) => d.half))).toBeGreaterThan(paved[0].half);
  });
  it('know the ground from a few samples of it', () => {
    const { blocked } = settingOf(order().site);
    expect([blocked(-1800, 0), blocked(1700, 0), blocked(100, 20), blocked(-600, 600)]).toEqual([true, true, true, false]);
  });
  it('come over in one piece of memory, and unharmed', () => {
    const town = all(new Draughtsman().town(order())), [copy, buffer] = inOne(town), sent = structuredClone({ copy }, { transfer: [buffer] }).copy;
    expect(buffer.byteLength).toBe(0);
    expect(town.districts.length).toBeGreaterThan(10);
    expect(sent).toEqual(town);
  });
  it('bring each shape in memory of its own, as the page lets go of them one by one', () => {
    const by = new Draughtsman(), names = [...namesIn(all(by.town(order())).keys)].slice(0, 5), done = { shapes: all(by.shapes(names)) }, [copy, buffers] = packed(done);
    expect(names.length).toBe(5);
    expect(copy).toEqual(done);
    expect(Object.values((copy as typeof done).shapes).map(({ fine }) => fine.at.buffer)).toEqual(buffers);
    expect(new Set(buffers).size).toBe(5);
  });
  it('are the same whoever draws them up, and after whatever else', () => {
    const by = new Draughtsman(), fresh = all(by.town(order()));
    all(by.town({ ...order(2), place: { ...city, culture: 'cairhienin' } as Place }));
    expect(all(by.town(order(3)))).toEqual(fresh);
  });
  it('keep a quiet town for its districts, in the same order', () => {
    const loud = new Draughtsman(), town = all(loud.town(order())), at = town.districts.findIndex((d) => d.lived && d.paved);
    for (const quiet of ['check', 'plan'] as const) {
      const by = new Draughtsman(), { gist, walk, insides } = all(by.town({ ...order(), quiet })) as QuietNumbers;
      for (const stones of [undefined, true] as const) expect(all(by.close({ key: 1, district: at, stones }))).toEqual(all(loud.close({ key: 1, district: at, stones })));
      if (quiet === 'check') expect([gist, walk, insides]).toEqual([gistOf(town.keys, town.districts), town.walk, town.insides]); else expect(walk).toBeUndefined();
    }
  });
  it('can be taken up by another who has not laid out the town', () => {
    const known = new Map([[1, order()]]), first = new Draughtsman(), town = all(carryOut(first, { town: order() })) as TownNumbers;
    const at = town.districts.findIndex((d) => d.lived && d.houses > 10), close = { close: { key: 1, district: at } };
    expect(all(carryOut(new Draughtsman(), close, known))).toEqual(all(carryOut(first, close)));
  });
});
