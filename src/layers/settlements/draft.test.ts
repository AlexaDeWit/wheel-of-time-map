import { describe, expect, it } from 'vitest';
import type { Ctx, Line, Place } from '../../contracts';
import { Biome } from '../../contracts';
import { Draughtsman, type TownNumbers, type TownOrder } from './draft';
import { carryOut, inOne, packed } from './orders';
import { AT, LAYERED, PART } from './stock';
import { Use } from './basics';
import { settingOf, survey } from './site';

const city = { id: 'baerlon', name: 'Baerlon', type: 'town', region: null, pos: [0, 0], importance: 1, status: 'inhabited', culture: 'andoran' } as unknown as Place;
const river = { type: 'river', points: [[-0.3, 5, 0, 0.1], [-0.3, -5, 0, 0.1]] } as unknown as Line;
/** Lake in the east, farmland in the south. */
const ctx = {
  world: { lines: [river], meta: { xMin: -100, xMax: 100 } },
  terrain: { elevFt: () => 100, cover: ([x, y]: [number, number]) => ({ biome: x > 0.25 ? Biome.Lake : y < -0.2 ? Biome.Farmland : Biome.Grassland, trees: 0, shore: 0 }) },
} as unknown as Ctx;
function all<T>(steps: Generator<unknown, T>): T { for (;;) { const s = steps.next(); if (s.done) return s.value; } }
const order = (key = 1): TownOrder => ({ key, place: city, site: all(survey(ctx, [0, 0], 1500, [{ x: 100, z: 0, r: 50 }], true)).site });

describe('drafts of towns', () => {
  it('lay no street or garden on water that was not known when the town was laid out', () => {
    const by = new Draughtsman(), town = all(by.town(order())), at = town.districts.findIndex((d) => d.lived && d.houses > 10), n = 24;
    const ground = (wet?: Uint8Array) => { const { stock: { n: count, data } } = all(by.close({ key: 1, district: at, wet: wet && { n, at: wet } })); let k = 0; for (let i = 0; i < count; i++) if (Math.floor(data[i * PART + AT.use]) === LAYERED || Math.floor(data[i * PART + AT.use]) === Use.Ground) k++; return k; };
    expect(ground(new Uint8Array(n * n))).toBe(ground());
    expect(ground(new Uint8Array(n * n).fill(1))).toBeLessThan(ground() * 0.7);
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
  it('bring their shapes apart from the numbers, as those are kept when the town is gone', () => {
    const town = all(new Draughtsman().town(order())), [copy, buffers] = packed(town), shapes = Object.values(copy.shapes!);
    expect(shapes.length).toBeGreaterThan(0);
    for (const { fine } of shapes) expect(fine.at.buffer).toBe(buffers[1]);
    for (const { far } of copy.districts) expect(far.data.buffer).toBe(buffers[0]);
    expect(copy).toEqual(town);
  });
  it('can be taken up by another who has not laid out the town', () => {
    const known = new Map([[1, order()]]), first = new Draughtsman(), town = all(carryOut(first, { town: order() })) as TownNumbers;
    const at = town.districts.findIndex((d) => d.lived && d.houses > 10), close = { close: { key: 1, district: at } };
    expect(all(carryOut(new Draughtsman(), close, known))).toEqual(all(carryOut(first, close)));
  });
});
