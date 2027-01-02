import { expect, it } from 'vitest';
import { Biome, FEET_PER_MILE, type World } from '../contracts';
import { pack, unpack, work } from '../layers/terrain/keep';
import { at, START } from '../story/when';
import { goneOf, isNamed, stateOf } from '../story/changes';
import geometry from '../../world/skeleton/geometry.json';
import places from '../../world/skeleton/places.json';
import { floorFt, hollowed, hollowsIn, hollowsNear, knowHollows, waterRadius } from './hollows';
import { TILE_STRIDE, tileSize } from './tiles';

const world = { places: [{ id: 'shadar-logoth', pos: [-1048, -444], elevFt: 880 }, { id: 'baerlon', pos: [0, 0], elevFt: 10 }], meta: { xMin: -16950, xMax: 4950 } } as unknown as World;
const [h] = knowHollows(world), deep = (r: number, a = 0) => hollowed(h, h.x + r * Math.cos(a), h.y + r * Math.sin(a), 880);

it('is three miles across and perhaps half as deep, with water at the bottom', () => {
  for (let a = 0; a < 6.28; a += 0.1) {
    expect(deep(1.51, a)!.ft).toBe(880);
    expect(deep(1.35, a)!.ft).toBeLessThan(500);
    expect(Math.abs(deep(0.1, a)!.ft - h.waterFt)).toBeLessThanOrEqual(40);
  }
  expect(deep(1.7)).toBeNull();
  expect((880 - h.waterFt) / FEET_PER_MILE).toBeCloseTo(1.41);
  expect(waterRadius(h)).toBeGreaterThan(0.4);
  expect(deep(1)!.biome).toBe(Biome.Rock);
});
it('keeps the sea out, and nowhere else', () => {
  expect(floorFt([h.x, h.y], -9000)).toBe(h.waterFt);
  expect(floorFt([h.x + 21_900, h.y], -5000)).toBe(-5000); // once round the globe
  expect(floorFt([h.x + 2, h.y], -50)).toBe(0);
  expect(floorFt([h.x, h.y], 700)).toBe(700);
});
it('opens on its day and not before', () => {
  expect([START, at('WH', 34), at('WH', 35), at('CoT', 19)].map((w) => stateOf('shadar-logoth', w))).toEqual(['as-drawn', 'as-drawn', 'gone', 'gone']);
  expect(goneOf('shadar-logoth', at('WH', 34))).toBeNull();
  expect(goneOf('shadar-logoth', at('WH', 35))!.what).not.toMatch(/three miles/); // nobody has measured it yet
  expect([at('WH', 34), at('WH', 35)].map((w) => isNamed('shadar-logoth-waygate', w))).toEqual([true, false]);
  expect(isNamed('shadar-logoth', at('WH', 35))).toBe(true);
});
it('cuts a tile, and leaves what finer tiles grow from alone', () => {
  const n = TILE_STRIDE ** 2, s = tileSize(8), id = { z: 8, tx: Math.floor(h.x / s), ty: Math.floor(h.y / s) };
  const from = { heightFt: new Float32Array(n).fill(880), biome: new Uint8Array(n).fill(Biome.Forest), trees: new Uint8Array(n).fill(200), shore: new Uint8Array(n).fill(255), guess: new Uint8Array(n) };
  const parent = pack(from);
  const whole = work({ id, png: null, parent, open: 0, plain: true }), cut = work({ id, png: null, parent, open: 0, plain: true, hollows: hollowsNear([h], id) }), d = unpack(cut.data);
  expect(Math.min(...d.heightFt)).toBeLessThan(-7000);
  expect(d.biome).toContain(Biome.Rock);
  expect(d.rawBiome!.every((b) => b === Biome.Forest)).toBe(true);
  const { trees, heightFt } = unpack(whole.data);
  expect(d.rawTrees!.every((v, i) => v === trees[i])).toBe(true);
  expect(Math.min(...d.trees)).toBe(0);
  expect(Math.max(...d.rawFt!.map((v, i) => Math.abs(v - heightFt[i])))).toBeLessThan(1);
});
it('stays clear of every river', () => {
  const rivers = (geometry as unknown as { features: { kind: string; path: number[][] }[] }).features.filter((l) => l.kind === 'river');
  expect(rivers.length).toBeGreaterThan(20);
  for (const hole of hollowsIn(places as unknown as World['places'])) for (const { path } of rivers) path.slice(1).forEach(([bx, by, wide = 0], i) => {
    const [ax, ay] = path[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((hole.x - ax) * dx + (hole.y - ay) * dy) / (dx * dx + dy * dy || 1)));
    expect(Math.hypot(ax + t * dx - hole.x, ay + t * dy - hole.y)).toBeGreaterThan(hole.radius + wide / 2 + 0.05);
  });
});
