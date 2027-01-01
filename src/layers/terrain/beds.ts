// The ground under roads. Grown ground has bumps down to a few hundred feet, which a road would climb one by one.
// People dig through them and fill the dips, so near a road the land keeps close to the height recorded for it, and
// the further from it the freer. The bake finds that height: see tools/roads.
//
// A pure function of position, like channels.ts, so neighbouring tiles agree. Water and landmarks come after it and win.
import { FEET_PER_MILE, TILE_SAMPLES, type Line } from '../../contracts';
import { TILE_STRIDE, tileSize, type TileId } from '../../core/tiles';

/** Coarser tiles are only drawn far off, with triangles far wider than a road. */
const FROM_DEPTH = 10;
/** Miles from a road within which land is shaped, and within which it is shaped in full. */
const REACH = 0.4, FULL = 0.2;
/** Feet by which land may leave the road's height beside it, and how steeply it may from there. */
const LOOSE_FT = 3, SIDE = 0.45;
const CELL = 4;

/** Numbers a segment: x, y and height at both ends. */
const SEGMENT = 6;

export class Beds {
  private readonly cells = new Map<string, number[]>();
  private readonly points: number[] = [];

  /** No road crosses the seam, which is open ocean, so x needs no wrapping. */
  constructor({ lines }: { lines: Line[] }) {
    for (const l of lines) if (l.type === 'road') l.points.forEach(([x, y, ft], n) => {
      this.points.push(x, y, ft);
      if (!n) return;
      const k = this.points.length / 3 - 2, [ax, ay] = l.points[n - 1];
      for (let i = Math.floor((Math.min(ax, x) - REACH) / CELL); i <= Math.floor((Math.max(ax, x) + REACH) / CELL); i++) {
        for (let j = Math.floor((Math.min(ay, y) - REACH) / CELL); j <= Math.floor((Math.max(ay, y) + REACH) / CELL); j++) {
          const key = `${i}/${j}`, list = this.cells.get(key);
          if (list) list.push(k); else this.cells.set(key, [k]);
        }
      }
    });
  }

  /** The stretches of road that shape a tile, its border included. Undefined where there are none. */
  near({ z, tx, ty }: TileId): Float64Array | undefined {
    if (z < FROM_DEPTH || !this.points.length) return undefined;
    const s = tileSize(z), more = s / 64, found = new Set<number>();
    for (let i = Math.floor((tx * s - more) / CELL); i <= Math.floor(((tx + 1) * s + more) / CELL); i++) {
      for (let j = Math.floor((ty * s - more) / CELL); j <= Math.floor(((ty + 1) * s + more) / CELL); j++) for (const k of this.cells.get(`${i}/${j}`) ?? []) found.add(k);
    }
    const out = [...found].sort((a, b) => a - b).flatMap((k) => this.points.slice(k * 3, k * 3 + SEGMENT));
    return out.length ? new Float64Array(out) : undefined;
  }
}

/** Shapes the heights of a tile. */
export function bed({ z, tx, ty }: TileId, segments: Float64Array, from: Float32Array): Float32Array {
  const N = TILE_STRIDE, size = tileSize(z), step = size / (TILE_SAMPLES - 1), west = tx * size, north = (ty + 1) * size;
  const sum = new Float32Array(N * N), total = new Float32Array(N * N), least = new Float32Array(N * N).fill(REACH);
  for (let k = 0; k < segments.length; k += SEGMENT) {
    const [ax, ay, aFt, bx, by, bFt] = segments.subarray(k, k + SEGMENT), dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
    const c0 = Math.max(0, Math.ceil((Math.min(ax, bx) - REACH - west) / step + 1)), c1 = Math.min(N - 1, Math.floor((Math.max(ax, bx) + REACH - west) / step + 1));
    const r0 = Math.max(0, Math.ceil((north - Math.max(ay, by) - REACH) / step + 1)), r1 = Math.min(N - 1, Math.floor((north - Math.min(ay, by) + REACH) / step + 1));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const px = west + (c - 1) * step - ax, py = north - (r - 1) * step - ay, t = Math.min(1, Math.max(0, (px * dx + py * dy) / len));
      const ex = px - t * dx, ey = py - t * dy, off = Math.sqrt(ex * ex + ey * ey);
      if (off >= REACH) continue;
      // Between two arms of a bend the land turns gradually from one's height into the other's.
      const n = r * N + c, near = 1 / (off + 0.01) ** 4, weight = near * Math.sqrt(len);
      sum[n] += weight * (aFt + (bFt - aFt) * t); total[n] += weight;
      if (off < least[n]) least[n] = off;
    }
  }
  const out = from.slice();
  for (let n = 0; n < N * N; n++) if (total[n]) {
    const road = sum[n] / total[n], off = least[n], free = LOOSE_FT + SIDE * FEET_PER_MILE * off, gone = Math.max(0, (off - FULL) / (REACH - FULL));
    const h = road + free * Math.tanh((from[n] - road) / free);
    if (from[n] > 2) out[n] = Math.max(2, h + (from[n] - h) * gone * gone * (3 - 2 * gone));
  }
  return out;
}
