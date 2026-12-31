// The test world must keep the promises that the real one will make, since every layer is built on it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Biome, TILE_SAMPLES, type World } from '../contracts';
import { decodeTile, parseTileKey, sampleHeightFt, tileKey, tileParent, tilePath, tileSize, TILE_STRIDE, type TileData } from './tiles';

const root = 'public/test-world/';
const world = JSON.parse(readFileSync(`${root}world.json`, 'utf8')) as World;
const { meta, places, lines, regions } = world;
const tiles = new Map<string, TileData>(Object.entries(meta.tiles).map(([k, hash]) => [k, decodeTile(readFileSync(root + tilePath(parseTileKey(k), hash)))]));

describe('test world', () => {
  it('has a parent for every tile', () => {
    for (const k of tiles.keys()) {
      const p = tileParent(parseTileKey(k));
      if (p) expect(tiles.has(tileKey(p)), k).toBe(true);
    }
  });
  it('has identical heights along shared edges', () => {
    const last = TILE_SAMPLES, at = (d: TileData, r: number, c: number) => d.heightFt[r * TILE_STRIDE + c];
    let pairs = 0;
    for (const [k, d] of tiles) {
      const t = parseTileKey(k), east = tiles.get(tileKey({ ...t, tx: t.tx + 1 })), north = tiles.get(tileKey({ ...t, ty: t.ty + 1 }));
      for (let i = 1; i <= last; i++) {
        if (east && at(d, i, last) !== at(east, i, 1)) throw new Error(`${k} differs from its east neighbour at ${i}`);
        if (north && at(d, 1, i) !== at(north, last, i)) throw new Error(`${k} differs from its north neighbour at ${i}`);
      }
      pairs += Number(!!east) + Number(!!north);
    }
    expect(pairs).toBeGreaterThan(20);
  });
  it('covers every biome', () => {
    const seen = new Set<number>();
    for (const d of tiles.values()) for (const b of d.biome) seen.add(b);
    expect([...seen].sort((a, b) => a - b)).toEqual(Object.values(Biome).filter((v) => typeof v === 'number'));
  });
  it('has a rich spot in plainer country', () => {
    const [spot] = meta.spots, area = meta.areas.find((a) => a.id === spot.area)!, place = places.find((p) => p.id === spot.placeId)!;
    expect(spot.maxZoom).toBeGreaterThanOrEqual(area.maxZoom + 3);
    const s = tileSize(spot.maxZoom);
    expect(meta.tiles).toHaveProperty([tileKey({ z: spot.maxZoom, tx: Math.floor(place.pos[0] / s), ty: Math.floor(place.pos[1] / s) })]);
    expect(place.fills.map((f) => f.basis)).toContain('history');
  });
  it('puts places on the ground, inside known areas', () => {
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    for (const p of places) {
      expect(meta.areas.some((a) => a.id === p.area), p.id).toBe(true);
      for (let z = meta.maxZoom; z >= 0; z--) {
        const s = tileSize(z), t = { z, tx: Math.floor(p.pos[0] / s), ty: Math.floor(p.pos[1] / s) }, d = tiles.get(tileKey(t));
        if (!d) continue;
        if (z >= 6) expect(Math.abs(sampleHeightFt(t, d, ...p.pos) - p.elevFt), p.id).toBeLessThan(150);
        break;
      }
    }
  });
  it('runs its river downhill to the sea, and draws every kind of line and region ring', () => {
    const river = lines.find((l) => l.type === 'river')!.points;
    for (let i = 1; i < river.length; i++) expect(river[i][2]).toBeLessThanOrEqual(river[i - 1][2]);
    expect(river.at(-1)![2]).toBe(0);
    expect(new Set(lines.map((l) => l.type)).size).toBe(6);
    for (const r of regions) expect(r.rings[0].length, r.id).toBeGreaterThan(2);
  });
});
