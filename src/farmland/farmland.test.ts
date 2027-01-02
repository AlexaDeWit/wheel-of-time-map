import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import farming from '../../world/farming.json';
import type { World } from '../contracts';
import { CROPS, LANDS, landMap, LAND_CELL, pick } from './crops';
import { bend, FIELD, middleAt, plotAt, plotsOf, seedOf, unbend, WAVES } from './plots';
import { packGrowth } from '../layers/terrain/prepare';
import { farmedOf, needOf, peopleOf, Tilth } from './tilth';

const part = (name: string) => JSON.parse(readFileSync(`world/skeleton/${name}.json`, 'utf8'));
const meta = { xMin: -16950, xMax: 4950, yMin: -8515, yMax: 2435 } as World['meta'];
const world = { meta, places: part('places').places ?? part('places'), lines: part('lines').lines ?? part('lines'), regions: part('regions').regions ?? part('regions') } as World;

describe('fields', () => {
  it('cover a square mile without a gap', () => {
    const plots = plotsOf(12, -7);
    expect(plots).toHaveLength(2 ** FIELD);
    expect(plots.reduce((n, p) => n + p.w * p.h, 0)).toBeCloseTo(1, 9);
  });
  it('find their way back from the bent pattern', () => {
    for (const [x, y] of [[-370.2, 55.7], [1023.9, -2000.4], [3.01, 0.02]]) { const [u, v] = bend(x, y), [bx, by] = unbend(u, v); expect(Math.hypot(bx - x, by - y)).toBeLessThan(1e-7); }
  });
  it('bend by the very waves that the ground\'s shader uses', () => {
    const wave = (v: number) => WAVES.reduce((n, [long, far]) => n + far * Math.sin((v / long) * 2 * Math.PI), 0);
    for (let k = 0; k < 2000; k++) {
      const x = Math.sin(k * 1.7) * 16_000, y = Math.cos(k * 2.3) * 9_000, [u, v] = bend(x, y);
      expect(Math.hypot(u - x - wave(y), v - y - wave(x))).toBeLessThan(1e-6); // miles
    }
  });
  it('are the same whether one is looked up or the whole square mile is cut', () => {
    for (let k = 0; k < 500; k++) {
      const { i, j, plot, u, v } = plotAt(Math.sin(k * 1.7) * 900, Math.cos(k * 2.3) * 900), same = plotsOf(i, j).find((p) => u >= p.x0 && u < p.x0 + p.w && v >= p.y0 && v < p.y0 + p.h)!;
      expect(plot.seed).toBe(seedOf(i, j));
      expect(plot).toEqual(same);
    }
  });
  it('have the middle that middleAt says', () => {
    const mid = { u: 0, v: 0 };
    for (let k = 0; k < 200; k++) {
      const x = -400 + k * 1.737, y = 90 - k * 0.913, { i, j, plot } = plotAt(x, y);
      middleAt(x, y, mid);
      expect(mid.u).toBeCloseTo(i + plot.x0 + plot.w / 2, 9); expect(mid.v).toBeCloseTo(j + plot.y0 + plot.h / 2, 9);
    }
  });
});

describe('what lands grow', () => {
  it('is known for every region that world/farming.json names', () => {
    const { data, cols } = landMap(meta, world.regions), at = (id: string) => LANDS.findIndex((l) => l.id === id);
    for (const id of Object.keys(farming.regions)) expect(world.regions.some((r) => r.id === id), id).toBe(true);
    const [x, y] = world.places.find((p) => p.id === 'emonds-field')!.pos;
    expect(data[Math.floor((y - meta.yMin) / LAND_CELL) * cols + Math.floor((x - meta.xMin) / LAND_CELL)]).toBe(at('two-rivers'));
    for (const land of LANDS) expect(pick(land.crops, 0.9999)).toBeLessThan(CROPS.length);
  });
});

describe('worked ground', () => {
  const tilth = new Tilth(farmedOf(world)), place = (id: string) => world.places.find((p) => p.id === id)!;
  /** Square miles worked within so many miles of a place, as the ground's shader gets them in country with a few trees. */
  const worked = (id: string, half: number, step: number) => { const [x, y] = place(id).pos, n = Math.round((2 * half) / step); return tilth.raster(x - half, y + half, step, n).reduce((a, b) => a + Math.max(0, 128 - packGrowth(40, b * 255)) / 127, 0) * step * step; };
  it('feeds a great city and a village', () => {
    expect(worked('caemlyn', 40, 0.5)).toBeGreaterThan(needOf(peopleOf(place('caemlyn'))));
    expect(worked('emonds-field', 2, 1 / 64)).toBeGreaterThan(needOf(peopleOf(place('emonds-field'))) * 0.8);
  });
  it('reaches the far side of the world', () => {
    expect(place('seandar').pos[0]).toBeLessThan(meta.xMin + (meta.xMax - meta.xMin) / 4);
    expect(worked('seandar', 45, 0.5)).toBeGreaterThan(needOf(peopleOf(place('seandar'))) * 0.9);
  });
  it('leaves room for the houses of farms and hamlets, near a city too', () => {
    const [x, y] = place('caemlyn').pos.map(Math.floor), s = 1 / 128, t = tilth.raster(x + 10, y, s, 257), steads = tilth.steadsIn(x + 10, y - 2, x + 12, y);
    expect(steads.length).toBeGreaterThan(8);
    for (const at of steads) expect(t[Math.round((y - at.y) / s) * 257 + Math.round((at.x - x - 10) / s)], at.kind).toBe(0);
  });
  it('leaves Emond\'s Field its houses and gives it fields beside them', () => {
    const [x, y] = place('emonds-field').pos, t = tilth.raster(x - 1, y + 1, 1 / 128, 257), at = (east: number, south: number) => t[Math.round((1 + south / 6000) * 128) * 257 + Math.round((1 + east / 6000) * 128)];
    expect(at(0, 0)).toBe(0);
    expect(at(-400, 1900)).toBeGreaterThan(0.6);
  });
  it('is the same on the edge that two tiles share', () => {
    // Near Seandar a parcel reaches far across such an edge.
    for (const [step, x, y] of [[1 / 8, -12_928, -1664], [1 / 16, -12_928, -1664], [1 / 64, -12_928, -1664]]) {
      const size = step * 256, west = Math.floor(x / size) * size, north = Math.ceil(y / size) * size, a = tilth.raster(west - step, north + step, step, 259);
      const east = tilth.raster(west + size - step, north + step, step, 259), south = tilth.raster(west - step, north - size + step, step, 259);
      for (let k = 0; k < 259; k++) for (const o of [0, 1, 2]) { expect(east[k * 259 + o]).toBe(a[k * 259 + 256 + o]); expect(south[o * 259 + k]).toBe(a[(256 + o) * 259 + k]); }
    }
    const [x, y] = place('caemlyn').pos.map(Math.floor), s = 1 / 128, a = tilth.raster(x + 9, y, s, 259), b = tilth.raster(x + 9 + 256 * s, y, s, 259);
    for (let r = 0; r < 259; r++) for (const c of [0, 1, 2]) expect(b[r * 259 + c]).toBe(a[r * 259 + 256 + c]);
  });
  it('is about as much from afar as close by', () => {
    for (const id of ['emonds-field', 'whitebridge', 'baerlon']) {
      const close = worked(id, 6, 1 / 64);
      for (const step of [1 / 16, 0.5]) { const share = worked(id, 6, step) / close; expect(share, `${id} by ${step}`).toBeGreaterThan(0.6); expect(share, `${id} by ${step}`).toBeLessThan(1.5); }
    }
  }, 20_000); // millions of samples, slow on a busy machine
});
