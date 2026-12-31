import { FEET_PER_MILE, type Terrain, type XY } from '../contracts';

const SIDE = 96, LEVELS = 9, FINEST = 0.03; // cells a side, squares in squares, miles in the smallest cell
const EMPTY = -0x7fffffff;

/** Ground heights round the camera in ever wider, coarser squares, so a skyline can read many thousands of
 *  them a frame. Cells are filled a few at a time and keep their value while the camera moves. An empty
 *  cell reads as -Infinity, which hides nothing. */
export class GroundCache {
  private readonly heights = Array.from({ length: LEVELS }, () => new Float32Array(SIDE * SIDE));
  private readonly atX = Array.from({ length: LEVELS }, () => new Int32Array(SIDE * SIDE).fill(EMPTY));
  private readonly atY = Array.from({ length: LEVELS }, () => new Int32Array(SIDE * SIDE).fill(EMPTY));
  private readonly centre = Array.from({ length: LEVELS }, () => [NaN, NaN]);
  private readonly full = new Array<boolean>(LEVELS).fill(false);
  private x = 0;
  private y = 0;
  /** Miles that the widest square reaches. */
  static readonly reach = (SIDE / 2 - 2) * FINEST * 2 ** (LEVELS - 1);

  constructor(private readonly terrain: Terrain) {}

  /** Move to the camera and fill missing cells, nearest square first, for about `ms` milliseconds. */
  update([x, y]: XY, ms: number) {
    this.x = x; this.y = y;
    const stop = performance.now() + ms;
    for (let l = 0; l < LEVELS; l++) {
      const cell = FINEST * 2 ** l, cx = Math.floor(x / cell), cy = Math.floor(y / cell), c = this.centre[l];
      if (c[0] === cx && c[1] === cy && this.full[l]) continue;
      c[0] = cx; c[1] = cy;
      this.full[l] = false;
      const { heights, atX, atY } = this, h = heights[l], ax = atX[l], ay = atY[l];
      for (let iy = cy - SIDE / 2; iy < cy + SIDE / 2; iy++) {
        for (let ix = cx - SIDE / 2; ix < cx + SIDE / 2; ix++) {
          const i = mod(iy) * SIDE + mod(ix);
          if (ax[i] === ix && ay[i] === iy) continue;
          h[i] = this.terrain.elevFt([ix * cell, iy * cell]) / FEET_PER_MILE;
          ax[i] = ix; ay[i] = iy;
        }
        if (performance.now() > stop) return;
      }
      this.full[l] = true;
    }
  }

  /** The ground there changed, so read it again. */
  forget(minX: number, minY: number, maxX: number, maxY: number) {
    for (let l = 0; l < LEVELS; l++) {
      const cell = FINEST * 2 ** l, ax = this.atX[l], ay = this.atY[l], reach = (SIDE / 2 + 1) * cell;
      if (this.x + reach < minX || this.x - reach > maxX || this.y + reach < minY || this.y - reach > maxY) continue;
      for (let i = 0; i < ax.length; i++) {
        const x = ax[i] * cell, y = ay[i] * cell;
        if (x >= minX && x <= maxX && y >= minY && y <= maxY) { ax[i] = EMPTY; this.full[l] = false; }
      }
    }
  }

  private level = 0;
  at(distance: number): boolean {
    this.level = Math.max(0, Math.ceil(Math.log2(distance / ((SIDE / 2 - 2) * FINEST))));
    return this.level < LEVELS;
  }
  /** The lowest corner of the cell at an offset from the camera (x east, z south), in miles before exaggeration. */
  low(dx: number, dz: number): number {
    const l = this.level, cell = FINEST * 2 ** l, ix = Math.floor((this.x + dx) / cell), iy = Math.floor((this.y - dz) / cell);
    const h = this.heights[l], ax = this.atX[l], ay = this.atY[l];
    let low = Infinity;
    for (let j = iy; j <= iy + 1; j++) {
      const row = mod(j) * SIDE;
      for (let i = ix; i <= ix + 1; i++) {
        const k = row + mod(i);
        if (ax[k] !== i || ay[k] !== j) return -Infinity;
        if (h[k] < low) low = h[k];
      }
    }
    return low;
  }
}
const mod = (v: number) => ((v % SIDE) + SIDE) % SIDE;
