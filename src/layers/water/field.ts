// Depth and distance to the shore around the camera, sampled from the ground a little each frame.
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGFormat, Vector3 } from 'three/webgpu';
import { renderGroup, uniform } from 'three/tsl';
import { floorFt } from '../../core/hollows';
import type { Space, Terrain, XY } from '../../contracts';

/** Signed miles to the shore for a square grid of heights: positive on land. Capped at `cap`. Pauses after each row. */
export function* shoreDistance(ft: Float32Array, n: number, cell: number, cap: number): Generator<void, Float32Array> {
  // Each cell keeps the nearest shore point found so far, passed from neighbour to neighbour.
  const px = new Float32Array(n * n).fill(1e6), py = new Float32Array(n * n).fill(1e6), best = new Float32Array(n * n).fill(1e12);
  const offer = (i: number, x: number, y: number) => {
    const c = i % n, r = (i - c) / n, d = (x - c) ** 2 + (y - r) ** 2;
    if (d < best[i]) { best[i] = d; px[i] = x; py[i] = y; }
  };
  const cross = (i: number, c: number, r: number, dc: number, dr: number) => {
    const j = i + dc + dr * n;
    if (c + dc >= n || r + dr >= n || ft[i] < 0 === ft[j] < 0) return;
    const t = ft[i] / (ft[i] - ft[j]);
    offer(i, c + dc * t, r + dr * t);
    offer(j, c + dc * t, r + dr * t);
  };
  for (let r = 0; r < n; r++, yield) for (let c = 0; c < n; c++) {
    cross(r * n + c, c, r, 1, 0);
    cross(r * n + c, c, r, 0, 1);
  }
  for (const s of [1, -1]) for (let a = 0; a < n; a++) {
    const r = s > 0 ? a : n - 1 - a, up = r - s;
    if (up >= 0 && up < n) for (let c = 0; c < n; c++) for (let dc = -1; dc <= 1; dc++) {
      const j = up * n + c + dc;
      if (c + dc >= 0 && c + dc < n) offer(r * n + c, px[j], py[j]);
    }
    for (let c = 1; c < n; c++) offer(r * n + c, px[r * n + c - 1], py[r * n + c - 1]);
    for (let c = n - 2; c >= 0; c--) offer(r * n + c, px[r * n + c + 1], py[r * n + c + 1]);
    yield;
  }
  return best.map((d, i) => Math.min(cap, Math.sqrt(d) * cell) * (ft[i] < 0 ? -1 : 1));
}

/** One square of the seabed, centred near the camera. */
export class Field {
  readonly texture: DataTexture;
  /** Scene x and z of the centre, and half its side in miles. 0 until it is first filled. */
  readonly place = uniform(new Vector3()).setGroup(renderGroup);
  private shown: { pos: XY; half: number } | null = null;
  /** The square that is being sampled. What is on screen stays until it is done. */
  private next: { pos: XY; half: number; work: Generator<void, void> } | null = null;
  private readonly ft: Float32Array;
  private stale = false;

  /** `spread` is half the side as a multiple of the camera's height. */
  constructor(readonly n: number, private readonly spread: number) {
    this.ft = new Float32Array(n * n);
    this.texture = new DataTexture(new Uint16Array(n * n * 2), n, n, RGFormat, HalfFloatType);
    this.texture.minFilter = this.texture.magFilter = LinearFilter;
  }

  /** The ground in a box changed. */
  touch(space: Space, minX: number, minY: number, maxX: number, maxY: number) {
    if (this.stale) return;
    const mid = space.toScene([(minX + maxX) / 2, (minY + maxY) / 2]);
    this.stale = [this.shown, this.next].some((s) => {
      if (!s) return false;
      const at = space.toScene(s.pos);
      return Math.abs(mid.x - at.x) < s.half + (maxX - minX) / 2 && Math.abs(mid.z - at.z) < s.half + (maxY - minY) / 2;
    });
  }

  /** Works on the next square until `until`, by performance.now(). */
  update(space: Space, terrain: Terrain, eye: { pos: XY; height: number }, until: number) {
    const half = 2 ** Math.round(Math.log2(Math.max(0.5, eye.height * this.spread)));
    if (!this.next) {
      const s = this.shown, at = s && space.toScene(s.pos), me = space.toScene(eye.pos);
      const off = !s || !at || s.half !== half || Math.max(Math.abs(at.x - me.x), Math.abs(at.z - me.z)) > half * 0.2;
      // Centre on a grid of whole cells, so the same spots are sampled again and the shore doesn't shimmer.
      const grid = (2 * half) / (this.n - 1), snap = (v: number) => Math.round(v / grid) * grid, pos: XY = [snap(eye.pos[0]), snap(eye.pos[1])];
      if (off || this.stale) { this.next = { pos, half, work: this.sample(terrain, pos, half) }; this.stale = false; }
    }
    while (this.next && performance.now() < until) if (this.next.work.next().done) {
      this.texture.needsUpdate = true;
      this.shown = this.next;
      this.next = null;
    }
    if (this.shown) {
      const at = space.toScene(this.shown.pos);
      this.place.value.set(at.x, at.z, this.shown.half);
    }
  }
  private *sample(terrain: Terrain, [x, y]: XY, half: number): Generator<void, void> {
    const { n, ft } = this, cell = (2 * half) / (n - 1);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const p: XY = [x - half + c * cell, y + half - r * cell], own = terrain.elevFt(p);
      ft[r * n + c] = floorFt(p, own) < 0 ? 1 : own; // a hole deeper than the sea is no part of it
      if (c % 16 === 15) yield;
    }
    const shore = yield* shoreDistance(ft, n, cell, half), out = this.texture.image.data as unknown as Uint16Array;
    for (let i = 0; i < n * n; i++) {
      out[i * 2] = DataUtils.toHalfFloat(Math.max(-60_000, Math.min(60_000, ft[i])));
      out[i * 2 + 1] = DataUtils.toHalfFloat(shore[i]);
    }
  }
  dispose() { this.texture.dispose(); }
}
