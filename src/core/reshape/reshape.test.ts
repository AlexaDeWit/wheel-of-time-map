import { describe, expect, it } from 'vitest';
import { Biome, FEET_PER_MILE, type World } from '../../contracts';
import { pack, unpack, work } from '../../layers/terrain/keep';
import { at, START } from '../../story/when';
import { TILE_STRIDE, tileSize } from '../tiles';
import { datedLakes, shapedIn } from './dated';
import { bareIn, lookOfShaped, reshape, shapedNear, type Ground } from '.';
import { emondsField } from './emonds-field';
import { natrinsBarrow } from './natrins-barrow';
import { EDGE, eyeOfTheWorld, gardenFt, KEPT, overrun } from './eye-of-the-world';
import { floorFt, LAKE_FT, rhuidean } from './rhuidean';

const world = { places: [{ id: 'rhuidean', pos: [1019.1, -271.4], elevFt: 2400 }, { id: 'baerlon', pos: [0, 0], elevFt: 10 }], meta: { xMin: -16950, xMax: 4950 } } as unknown as World;
const ftAt = (x: number, z: number, lake: boolean, base = 1000) => { const out = { ft: base, biome: -1 }; rhuidean.shape(x, z, lake ? 'lake' : 'fog', 2400, out); return out; };

describe('the valley of Rhuidean', () => {
  it('is level under the city, and shut in by mountains all round', () => {
    for (let a = 0; a < 6.28; a += 0.1) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      for (const r of [0, 4000, 9000]) expect(ftAt(r * c, r * s, false).ft, `${a} ${r}`).toBe(2400);
      expect(Math.max(...Array.from({ length: 50 }, (_, i) => ftAt((15_000 + i * 700) * c, (15_000 + i * 700) * s, false).ft)) - 2400, `${a}`).toBeGreaterThan(1100);
      expect(ftAt(84_600 * c, 84_600 * s, false)).toEqual({ ft: 1000, biome: -1 }); // and beyond it is the world's own
    }
  });
  it('loses its mountain in the north, and some of Chaendaer', () => {
    const top = (x: number, z: number, lake: boolean) => Math.max(...Array.from({ length: 625 }, (_, i) => ftAt(x + ((i % 25) - 12) * 300, z + (Math.floor(i / 25) - 12) * 300, lake).ft)) - 2400;
    expect(top(500, -39_500, false)).toBeGreaterThan(2500);
    expect(top(500, -39_500, true)).toBeLessThan(1400);
    expect(top(-44_500, -15_000, false) - top(-44_500, -15_000, true)).toBeGreaterThan(500);
  });
  it('holds its lake in the lowest ground, with dry land all round and under the city', () => {
    const ring = rhuidean.lake!.ring(), long = Math.max(...ring.map((p) => p[1])) - Math.min(...ring.map((p) => p[1]));
    expect(long / FEET_PER_MILE).toBeGreaterThan(2);
    expect(long / FEET_PER_MILE).toBeLessThan(4);
    for (const [x, z] of ring) { expect(ftAt(x, z, true).ft - 2400).toBeGreaterThanOrEqual(LAKE_FT); expect(Math.hypot(x, z)).toBeGreaterThan(9400); }
    for (let a = 0; a < 6.28; a += 0.05) for (const r of [0, 3000, 6000, 9300]) expect(floorFt(r * Math.cos(a), r * Math.sin(a), true)).toBeGreaterThan(LAKE_FT);
    expect(ftAt(-700, 19_500, true).biome).toBe(Biome.Lake);
  });
});

it('follows the story, and finds the tiles it concerns', () => {
  const then = shapedIn(world, START), now = shapedIn(world, at('TSR', 58)), s = tileSize(9), id = { z: 9, tx: Math.floor(1019.1 / s), ty: Math.floor(-271.4 / s) };
  expect(lookOfShaped(shapedNear(then, id))).not.toBe(lookOfShaped(shapedNear(now, id)));
  expect(lookOfShaped(then)).toBe(lookOfShaped(shapedIn(world, at('TSR', 57))));
  expect(shapedNear(then, { z: 0, tx: 0, ty: -1 })).toEqual([]);
  expect(shapedNear(then, { z: 0, tx: 0, ty: -1 }, true)).toHaveLength(1);
  expect(shapedNear(then, { ...id, tx: id.tx + 40 })).toEqual([]);
  const [lake] = datedLakes(world);
  expect([START, at('TSR', 57), at('TSR', 58), at('ToM', 48)].map(lake.full)).toEqual([false, false, true, true]);
  const out = { ft: 0, biome: -1 };
  reshape(shapedNear(now, id), 1019.1, -271.4, out);
  expect(out.ft).toBeCloseTo(2400);
});
it('makes the same land on both sides of a tile’s edge, and keeps what finer tiles grow from', () => {
  const n = TILE_STRIDE, flat = pack({ heightFt: new Float32Array(n * n).fill(900), biome: new Uint8Array(n * n).fill(Biome.Steppe), trees: new Uint8Array(n * n).fill(90), shore: new Uint8Array(n * n).fill(255), guess: new Uint8Array(n * n) });
  const s = tileSize(10), tx = Math.floor(1019.1 / s), ty = Math.floor(-274.5 / s), all = shapedIn(world, at('TSR', 58));
  const [a, b] = [0, 1].map((k) => { const id = { z: 10, tx: tx + k, ty }; return unpack(work({ id, png: null, parent: flat, open: 0, plain: true, shaped: shapedNear(all, id) }).data); });
  for (let r = 0; r < n; r++) expect(Math.abs(a.heightFt[r * n + n - 2] - b.heightFt[r * n + 1])).toBeLessThan(0.5);
  expect(a.rawBiome!.every((v) => v === Biome.Steppe)).toBe(true);
  expect(Math.max(...a.rawFt!.map((v) => Math.abs(v - 900)))).toBeLessThan(200);
});

describe('the land round Emond’s Field', () => {
  const home = { places: [{ id: 'emonds-field', pos: [0, 0], elevFt: 400 }], meta: { xMin: -16950, xMax: 4950 } } as unknown as World;
  it('loses the nearest of the Westwood once the village gets ready to fight, and never changes its height', () => {
    const then = (x: number, state: string) => { const out = { ft: 400, biome: Biome.Forest as number }; emondsField.shape(x, 0, state, 400, out); return out; };
    expect([then(-2000, 'as-drawn').biome, then(-2000, 'staked').biome, then(-3050, 'staked').biome]).toEqual([Biome.Forest, Biome.Grassland, Biome.Forest]);
    expect(then(-2000, 'walled').ft).toBe(400);
  });
  it('has no fields or hedges close by from then on', () => {
    expect(bareIn(shapedIn(home, START))).toEqual([]);
    const [round] = bareIn(shapedIn(home, at('TSR', 42)));
    expect(round.r * FEET_PER_MILE).toBeCloseTo(2450);
  });
});

describe('the ridge of Natrin’s Barrow', () => {
  const land = (x: number, z: number) => { const out = { ft: 3000, biome: -1 }; natrinsBarrow.shape(x, z, 'as-drawn', 5000, out); return out; };
  it('has level ground for the palace, high over a lake that the land shuts in', () => {
    for (let x = -180; x <= 180; x += 30) for (let z = -100; z <= 150; z += 25) expect(land(x, z).ft, `${x} ${z}`).toBe(5000);
    const { ring, levelFt } = natrinsBarrow.lake!, shore = ring();
    expect(levelFt).toBeLessThan(-400);
    for (const [x, z] of shore) { expect(land(x, z).ft - 5000).toBeGreaterThanOrEqual(levelFt - 8); expect(land(x * 1.0 + (x + 150) * 0.15, z + (z - 3150) * 0.15).ft - 5000).toBeGreaterThan(levelFt); }
    expect(land(-150, 3150).biome).toBe(Biome.Lake);
  });
  it('gives way to the land of the bake', () => expect(land(0, 12_000)).toEqual({ ft: 3000, biome: -1 }));
});
describe('the Green Man’s garden', () => {
  const ask = (x: number, z: number, state: string) => { const out: Ground = { ft: 900, biome: -1 }; eyeOfTheWorld.shape(x, z, state, 1000, out); return out; };
  it('has a level clearing with a hill behind it, and a sheer drop of a hundred feet behind that', () => {
    for (let a = 0; a < 6.28; a += 0.2) expect(Math.abs(ask(130 * Math.cos(a), 130 * Math.sin(a), 'as-drawn').ft - 1000)).toBeLessThan(1);
    const along = Array.from({ length: 70 }, (_, i) => gardenFt(0, -150 - i * 10));
    along.forEach((ft, i) => i && expect(ft, `${-150 - i * 10}`).toBeGreaterThan(along[i - 1] - 4)); // it climbs all the way
    expect(gardenFt(0, EDGE + 5) - gardenFt(0, EDGE - 50)).toBeGreaterThan(98);
  });
  it('fades into the land round it', () => {
    for (let a = 0; a < 6.28; a += 0.3) { const at = (r: number) => ask(r * Math.cos(a), r * Math.sin(a), 'as-drawn'); expect(at(5190).ft).toBeCloseTo(900, 0); expect(at(4000).biome).toBe(-1); expect(at(1200).biome).toBeGreaterThan(-1); }
  });
  it('is given back to the Blight, but for the ring round the oak', () => {
    expect([ask(900, 900, 'fallen').biome, ask(900, 900, 'lost').biome, ask(KEPT.x, KEPT.z, 'lost').biome]).toEqual([expect.any(Number), -1, Biome.Grassland]);
    expect(overrun(900, 900, 'as-drawn')).toBe(false); expect(overrun(900, 900, 'lost')).toBe(true); expect(overrun(KEPT.x + 40, KEPT.z, 'lost')).toBe(false); expect(overrun(0, -165, 'lost')).toBe(false);
    expect(ask(300, -500, 'lost').ft).toBe(ask(300, -500, 'as-drawn').ft);
  });
});
