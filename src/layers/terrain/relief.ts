// How hilly low country is: feet from valley floor to crest, on a coarse grid that the bake writes into world.json.
// Grown hills take their height from it, so that land the books call flat stays flat however close one comes.
import type { World, XY } from '../../contracts';
import { tileSize, type TileId } from '../../core/tiles';

/** The part of the grid round a tile. Row 0 is the southern one. */
export interface Relief { x: number; y: number; cell: number; cols: number; ft: Float32Array; towns?: Town[]; /** Near these, sea and land part along a smooth line. */ quays?: XY[] }
/** People build where the land is easiest, so hills are low within `r` miles of a place, and back to their full height at `out`. */
interface Town { x: number; y: number; r: number; out: number }
/** Miles by type of place. Great cities have their own size. */
const LIVED_IN: Record<string, number> = { city: 2.5, town: 1.2, village: 0.8, fortress: 0.8, ruin: 1, stedding: 0.8, inn: 0.5, farm: 0.25 };
const LEFT = 0.2; // of a hill's height, in the middle of a town
/** Where the world says nothing. */
export const USUAL_FT = 200;

export class ReliefMap {
  private readonly bytes: Uint8Array | null;
  private readonly towns: Town[];
  constructor(private readonly world: World) {
    const text = world.meta.relief?.data;
    this.bytes = text ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : null;
    const lap = world.meta.xMax - world.meta.xMin;
    this.towns = world.places.flatMap((p) => {
      const great = world.meta.relief?.cities?.[p.id], [x, y, r] = great ?? [...p.pos, LIVED_IN[p.type]];
      return r ? [-lap, 0, lap].map((dx) => ({ x: x + dx, y, r, out: great ? Math.max(r * 1.3, r + 1) : r * 3 })) : [];
    });
  }

  /** Where the shore runs smooth near a tile. */
  private quaysBy(near: (at: number, lo: number, out: number) => boolean, x: number, y: number): XY[] | undefined {
    const { quays } = this.world.meta.relief!, lap = this.world.meta.xMax - this.world.meta.xMin;
    const found = quays?.flatMap(([a, b]) => [-lap, 0, lap].map((dx): XY => [a + dx, b])).filter(([a, b]) => near(a, x, QUAY) && near(b, y, QUAY));
    return found?.length ? found : undefined;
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
    const near = (at: number, lo: number, out: number) => at > lo - more - out && at < lo + s + more + out;
    return {
      x: meta.xMin + i0 * cell, y: meta.yMin + j0 * cell, cell, cols, ft,
      towns: this.towns.filter((t) => near(t.x, tx * s, t.out) && near(t.y, ty * s, t.out)), quays: this.quaysBy(near, tx * s, ty * s),
    };
  }
}

/** Miles round a point of a quay within which the shore runs smooth. */
const QUAY = 0.8;
export const byQuay = (r: Relief | undefined, x: number, y: number) => !!r?.quays?.some(([a, b]) => Math.hypot(x - a, y - b) < QUAY);

export function reliefAt(r: Relief | undefined, x: number, y: number): number {
  if (!r) return USUAL_FT;
  const u = (x - r.x) / r.cell, v = (y - r.y) / r.cell, i = Math.floor(u), k = Math.floor(v) * r.cols + i, fu = u - i, fv = v - Math.floor(v);
  let calm = 1;
  for (const t of r.towns ?? []) {
    const d = Math.min(1, Math.max(0, (Math.hypot(x - t.x, y - t.y) - t.r) / (t.out - t.r)));
    if (d < 1) calm = Math.min(calm, LEFT + (1 - LEFT) * d * d * (3 - 2 * d));
  }
  return calm * ((r.ft[k] * (1 - fu) + r.ft[k + 1] * fu) * (1 - fv) + (r.ft[k + r.cols] * (1 - fu) + r.ft[k + r.cols + 1] * fu) * fv);
}
