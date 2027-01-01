// The copy of a tile that stays in the page, for elevFt() and for growing finer tiles from. About 200 are held
// at once, so heights are 16-bit steps between the tile's lowest and highest foot.
import type { TileData } from '../../core/tiles';
import { prepare, type Grown, type Job, type Prepared } from './prepare';

export type Kept = Omit<Grown, 'heightFt'> & { steps: Uint16Array; zeroFt: number; stepFt: number };
export type KeptJob = Omit<Job, 'parent'> & { parent: Kept | null };
export type KeptTile = Omit<Prepared, 'data'> & { data: Kept };

export function pack({ heightFt, ...rest }: Grown): Kept {
  let lo = Infinity, hi = -Infinity;
  for (const h of heightFt) { if (h < lo) lo = h; if (h > hi) hi = h; }
  const stepFt = (hi - lo) / 65535 || 1;
  return { ...rest, steps: Uint16Array.from(heightFt, (h) => Math.round((h - lo) / stepFt)), zeroFt: lo, stepFt };
}
export function unpack({ steps, zeroFt, stepFt, ...rest }: Kept): Grown {
  return { ...rest, heightFt: Float32Array.from(steps, (s) => zeroFt + s * stepFt) } satisfies TileData;
}

/** prepare(), from and to tiles as they are kept. */
export function work(job: KeptJob): KeptTile {
  const p = prepare({ ...job, parent: job.parent && unpack(job.parent) });
  return { ...p, data: pack(p.data) };
}
export const buffersOfKept = (t: KeptTile): ArrayBuffer[] => {
  const { ground, cover, range, data: { steps, biome, trees, shore, guess, rawFt } } = t;
  return [ground, cover, range, steps, biome, trees, shore, guess, ...(rawFt ? [rawFt] : [])].map((a) => a.buffer as ArrayBuffer);
};
