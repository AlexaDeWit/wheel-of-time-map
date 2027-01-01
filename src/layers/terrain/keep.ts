// The copy of a tile that stays in the page, for elevFt() and for growing finer tiles from. About 200 are held
// at once, so heights are 16-bit steps between the tile's lowest and highest foot.
import type { TileData } from '../../core/tiles';
import { prepare, type Grown, type Job, type Prepared } from './prepare';

interface Steps { steps: Uint16Array; zeroFt: number; stepFt: number }
/** `raw` holds rawFt, which every tile beside water or a landmark has. */
export type Kept = Omit<Grown, 'heightFt' | 'rawFt'> & Steps & { raw?: Steps };
export type KeptJob = Omit<Job, 'parent'> & { parent: Kept | null };
export type KeptTile = Omit<Prepared, 'data'> & { data: Kept };

function toSteps(ft: Float32Array): Steps {
  let lo = Infinity, hi = -Infinity;
  for (const h of ft) { if (h < lo) lo = h; if (h > hi) hi = h; }
  // A power of two, counted from sea level: neighbours then round the heights they share alike, and grow alike.
  const stepFt = 2 ** Math.ceil(Math.log2(Math.max((hi - lo) / 65534, 1 / 64))), zeroFt = Math.floor(lo / stepFt) * stepFt;
  return { steps: Uint16Array.from(ft, (h) => Math.round((h - zeroFt) / stepFt)), zeroFt, stepFt };
}
const toFeet = ({ steps, zeroFt, stepFt }: Steps) => Float32Array.from(steps, (s) => zeroFt + s * stepFt);

export function pack({ heightFt, rawFt, ...rest }: Grown): Kept {
  return { ...rest, ...toSteps(heightFt), ...(rawFt && { raw: toSteps(rawFt) }) };
}
export function unpack({ steps, zeroFt, stepFt, raw, ...rest }: Kept): Grown {
  return { ...rest, heightFt: toFeet({ steps, zeroFt, stepFt }), ...(raw && { rawFt: toFeet(raw) }) } satisfies TileData;
}

/** prepare(), from and to tiles as they are kept. */
export function work(job: KeptJob): KeptTile {
  const p = prepare({ ...job, parent: job.parent && unpack(job.parent) });
  return { ...p, data: pack(p.data) };
}
export const buffersOfKept = (t: KeptTile): ArrayBuffer[] => {
  const { height, ground, cover, range, data: { steps, biome, trees, shore, guess, raw } } = t;
  return [height, ground, cover, range, steps, biome, trees, shore, guess, ...(raw ? [raw.steps] : [])].map((a) => a.buffer as ArrayBuffer);
};
