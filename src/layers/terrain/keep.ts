// The copy of a tile that stays in the page, for elevFt() and for growing finer tiles from. About 200 are held
// at once, so heights are 16-bit steps between the tile's lowest and highest foot, and what is the same all over a
// tile, as the distance to the shore is for most, is kept once.
import { prepare, type Grown, type Job, type Prepared } from './prepare';

interface Steps { steps: Uint16Array; zeroFt: number; stepFt: number }
/** `raw` holds rawFt, which every tile beside water or a landmark has, in the same steps: a bit for each sample that
 *  differs from the height, and those samples. `biome`, `trees`, `shore` and `guess` have one value, or one a sample. */
export type Kept = Omit<Grown, 'heightFt' | 'rawFt'> & Steps & { raw?: { differs: Uint8Array; steps: Uint16Array } };
export type KeptJob = Omit<Job, 'parent'> & { parent: Kept | null };
export type KeptTile = Omit<Prepared, 'data'> & { data: Kept };

const once = (a: Uint8Array) => (a.every((v) => v === a[0]) ? a.slice(0, 1) : a);
const all = (a: Uint8Array, n: number) => (a.length === 1 ? new Uint8Array(n).fill(a[0]) : a);
/** One sample of what may be kept once. */
export const sample = (a: Uint8Array, i: number): number => a[a.length === 1 ? 0 : i];

function scaleOf(...of: Float32Array[]): { zeroFt: number; stepFt: number } {
  let lo = Infinity, hi = -Infinity;
  for (const ft of of) for (const h of ft) { if (h < lo) lo = h; if (h > hi) hi = h; }
  // A power of two, counted from sea level: neighbours then round the heights they share alike, and grow alike.
  const stepFt = 2 ** Math.ceil(Math.log2(Math.max((hi - lo) / 65534, 1 / 64))), zeroFt = Math.floor(lo / stepFt) * stepFt;
  return { zeroFt, stepFt };
}
const toSteps = (ft: Float32Array, { zeroFt, stepFt }: Omit<Steps, 'steps'>) => Uint16Array.from(ft, (h) => Math.round((h - zeroFt) / stepFt));
const toFeet = ({ steps, zeroFt, stepFt }: Steps) => Float32Array.from(steps, (s) => zeroFt + s * stepFt);

export function pack({ heightFt, rawFt, ...rest }: Grown): Kept {
  const scale = scaleOf(heightFt, ...(rawFt ? [rawFt] : [])), steps = toSteps(heightFt, scale);
  const kept: Kept = { ...rest, biome: once(rest.biome), trees: once(rest.trees), tilled: rest.tilled && once(rest.tilled), rawBiome: rest.rawBiome && once(rest.rawBiome), rawTrees: rest.rawTrees && once(rest.rawTrees), shore: once(rest.shore), guess: once(rest.guess), steps, ...scale };
  if (rawFt) {
    const raw = toSteps(rawFt, scale), differs = new Uint8Array(Math.ceil(raw.length / 8));
    raw.forEach((v, i) => { if (v !== steps[i]) differs[i >> 3] |= 1 << (i & 7); });
    kept.raw = { differs, steps: raw.filter((v, i) => v !== steps[i]) };
  }
  return kept;
}
export function unpack({ steps, zeroFt, stepFt, raw, ...rest }: Kept): Grown {
  const n = steps.length, feet = (of: Uint16Array) => toFeet({ steps: of, zeroFt, stepFt });
  let k = 0;
  const before = raw && steps.map((v, i) => (raw.differs[i >> 3] & (1 << (i & 7)) ? raw.steps[k++] : v));
  return { ...rest, biome: all(rest.biome, n), trees: all(rest.trees, n), tilled: rest.tilled && all(rest.tilled, n), rawBiome: rest.rawBiome && all(rest.rawBiome, n), rawTrees: rest.rawTrees && all(rest.rawTrees, n), shore: all(rest.shore, n), guess: all(rest.guess, n), heightFt: feet(steps), ...(before && { rawFt: feet(before) }) } satisfies Grown;
}

/** prepare(), from and to tiles as they are kept. */
export function work(job: KeptJob): KeptTile {
  const p = prepare({ ...job, parent: job.parent && unpack(job.parent) });
  return { ...p, data: pack(p.data) };
}
export const buffersOfKept = (t: KeptTile): ArrayBuffer[] => {
  const { height, ground, cover, range, data: { steps, biome, trees, tilled, shore, guess, raw, rawBiome, rawTrees } } = t;
  return [height, ground, cover, range, steps, biome, trees, shore, guess, ...[tilled, rawBiome, rawTrees].filter((a) => !!a), ...(raw ? [raw.differs, raw.steps] : [])].map((a) => a.buffer as ArrayBuffer);
};
