// How hilly low country is: feet from valley floor to crest, on a coarse grid that the bake writes into world.json.
// Grown hills take their height from it, so that land the books call flat stays flat however close one comes.
import type { World } from '../../contracts';
import { tileSize, type TileId } from '../../core/tiles';

/** The part of the grid round a tile. Row 0 is the southern one. */
export interface Relief { x: number; y: number; cell: number; cols: number; ft: Float32Array }
/** Where the world says nothing. */
export const USUAL_FT = 200;

export class ReliefMap {
  private readonly bytes: Uint8Array | null;
  constructor(private readonly world: World) {
    const text = world.meta.relief?.data;
    this.bytes = text ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : null;
  }

  near({ z, tx, ty }: TileId): Relief | undefined {
    const { meta } = this.world, { bytes } = this;
    if (!bytes || !meta.relief) return undefined;
    const { cell, cols: all, unitFt } = meta.relief, rows = bytes.length / all, s = tileSize(z), more = s / 64;
    const i0 = Math.floor((tx * s - more - meta.xMin) / cell), i1 = Math.floor(((tx + 1) * s + more - meta.xMin) / cell) + 1;
    const j0 = Math.floor((ty * s - more - meta.yMin) / cell), j1 = Math.floor(((ty + 1) * s + more - meta.yMin) / cell) + 1;
    const cols = i1 - i0 + 1, ft = new Float32Array(cols * (j1 - j0 + 1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      ft[(j - j0) * cols + i - i0] = unitFt * bytes[Math.min(rows - 1, Math.max(0, j)) * all + (((i % all) + all) % all)];
    }
    return { x: meta.xMin + i0 * cell, y: meta.yMin + j0 * cell, cell, cols, ft };
  }
}

export function reliefAt(r: Relief | undefined, x: number, y: number): number {
  if (!r) return USUAL_FT;
  const u = (x - r.x) / r.cell, v = (y - r.y) / r.cell, i = Math.floor(u), k = Math.floor(v) * r.cols + i, fu = u - i, fv = v - Math.floor(v);
  return (r.ft[k] * (1 - fu) + r.ft[k + 1] * fu) * (1 - fv) + (r.ft[k + r.cols] * (1 - fu) + r.ft[k + r.cols + 1] * fu) * fv;
}
