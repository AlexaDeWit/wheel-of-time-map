// Along a harbour's quay the shore runs as smoothly as its distance says, where elsewhere it frays from sample to sample.
import { expect, it } from 'vitest';
import { Biome } from '../../contracts';
import { TILE_STRIDE as N, tileSize, type TileData } from '../../core/tiles';
import { growTile } from './prepare';
import type { Relief } from './relief';

/** A slanting shore, land to its north-west: miles to it in samples at each column and row. */
const inland = (c: number, r: number) => (60 - c + (190 - r) * 0.4) / 1.08;
const parent = (): TileData => {
  const d: TileData = { heightFt: new Float32Array(N * N), biome: new Uint8Array(N * N), trees: new Uint8Array(N * N), shore: new Uint8Array(N * N), guess: new Uint8Array(N * N) };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const n = r * N + c, s = inland(c, r);
    d.shore[n] = Math.min(255, Math.max(0, Math.round(128 + s * 16)));
    d.biome[n] = d.shore[n] < 128 ? Biome.Shallows : Biome.Farmland;
    d.heightFt[n] = s < 0 ? -8 : 12;
  }
  return d;
};
const sea = (b: number) => b === Biome.Shallows || b === Biome.Ocean;

it('keeps the shore smooth beside a quay, and nowhere else', () => {
  const id = { z: 7, tx: 4, ty: 4 }, flat: Relief = { x: -1e4, y: -1e4, cell: 1e5, cols: 2, ft: new Float32Array(6) };
  const size = tileSize(id.z), wide = Math.ceil(size) + 2, quays = Array.from({ length: wide * wide }, (_, i): [number, number] => [id.tx * size - 1 + (i % wide), id.ty * size - 1 + Math.floor(i / wide)]), wrong = (relief: Relief) => {
    const d = growTile(id, parent(), false, relief);
    let n = 0;
    for (let i = 0; i < N * N; i++) {
      if (sea(d.biome[i]) !== d.shore[i] < 128) n++;
      expect(sea(d.biome[i]) ? d.heightFt[i] <= -2 : d.heightFt[i] >= 2).toBe(true);
    }
    return n;
  };
  expect(wrong(flat)).toBeGreaterThan(10);
  expect(wrong({ ...flat, quays })).toBeLessThan(3);
});
