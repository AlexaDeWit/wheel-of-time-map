import { expect, it } from 'vitest';
import type { Line } from '../../contracts';
import { TILE_STRIDE as N, tileSize } from '../../core/tiles';
import { bed, Beds } from './beds';

const road = { id: 'r', name: 'r', type: 'road', importance: 3, confidence: 'high', points: [[1, 7.9, 500, 0.01], [3, 8.1, 700, 0.01], [7, 8, 700, 0.01]] } satisfies Line;
const beds = new Beds({ lines: [road] }), Z = 11, s = tileSize(Z), step = s / 256;
/** A tile of made-up bumps, and its heights once a road runs through. */
const tile = (tx: number, ty: number) => {
  const from = new Float32Array(N * N), at = (r: number, c: number) => [tx * s + (c - 1) * step, (ty + 1) * s - (r - 1) * step];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const [x, y] = at(r, c); from[r * N + c] = 600 + 150 * Math.sin(x * 9) * Math.cos(y * 7); }
  return { from, at, out: bed({ z: Z, tx, ty }, beds.near({ z: Z, tx, ty })!, from) };
};

it('brings the ground near a road to its height, and leaves the rest alone', () => {
  const { from, at, out } = tile(1, 2);
  for (let n = 0; n < N * N; n++) {
    const [x, y] = at(Math.floor(n / N), n % N), off = Math.abs(y - 8 + (x < 3 ? 0 : (x - 3) / 40) - 0.1);
    if (x < 4.1 || x > 6.9) continue;
    if (off < 0.005) expect(Math.abs(out[n] - 700)).toBeLessThan(20);
    if (off > 0.41) expect(out[n]).toBe(from[n]);
  }
});

it('agrees along the edge of two tiles', () => {
  const low = tile(1, 1).out, high = tile(1, 2).out; // y = 8 is their edge, and the road runs along it
  for (let c = 0; c < N; c++) for (let k = 0; k < 3; k++) expect(high[(N - 3 + k) * N + c]).toBe(low[k * N + c]);
});

it('has nothing to say far from roads, or from far away', () => {
  expect(beds.near({ z: Z, tx: 5, ty: 5 })).toBeUndefined();
  expect(beds.near({ z: 9, tx: 0, ty: 0 })).toBeUndefined();
});
