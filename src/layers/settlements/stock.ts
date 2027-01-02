// Parts of towns as plain numbers, in the form the graphics card reads them. draft.ts makes them, in a worker where
// there is one, and pool.ts draws them. Pure: no three.js, as it would have to be loaded again in the worker.
import { Use, USES } from './basics';
import { halvings } from '../../kits/late';
import type { Part, Root } from './plan';
import { seedAt } from './random';
import type { Shape } from './shapes';

const FT = 1 / 6000;
/** Stands in a part's use for what comes up out of the ground: see `rises` in plan.ts. */
export const RISES = 8;

/** Numbers in a part, of which some are named here. In groups of four, as the card reads them:
 *  its axis along its width, and its height; its depth over its width, how far that side leans, its kind, use and seed in one, and how high it stands;
 *  x and z from the town's centre in miles, its colour packed into one, its order; the ground under it, that under what it takes the place of, how far it comes first where two share a plane, and what its x and z lack (see lost);
 *  its colour from afar packed into one, the size it is seen at (below 0 for panes), then height from afar over its own, and base from afar in miles. */
export const PART = 20, AT = { wide: 0, tall: 3, deep: 4, what: 6, up: 7, x: 8, z: 9, tint: 10, order: 11, ground: 12, first: 14, lost: 15, far: 16, seen: 17 } as const;
/** Uses there can be, with RISES, and the steps of a seed. Kind, use and seed are one number, which keeps them whole up to 3,600 kinds. All towns drafted in one visit can name some 2,100. */
export const WHATS = RISES + 1, SEEDS = 512;
export const whatOf = (kind: number, use: number, seed: number) => kind * WHATS + use + Math.min(SEEDS - 2, Math.max(2, Math.round(seed * SEEDS))) / SEEDS;
export const kindIn = (what: number) => Math.floor(what / WHATS);
export const useIn = (what: number) => Math.floor(what) % WHATS;
/** Numbers in a block's row: the town's centre from the camera (x, z), how far its largest blocks stand however near they are, 1 if it shows; how
 *  much nearer it is drawn, one that is free, growth, how far its near parts have come in; then 1 if its houses may show, and the shares of its fields, ground and walls. */
export const ROW = 12;
/** Parts in a block. */
export const BLOCK = 32;

/** Names by number, in the order they first came up. It only grows. */
export class Names {
  readonly list: string[] = [];
  private readonly by = new Map<string, number>();
  of(name: string): number {
    let n = this.by.get(name);
    if (n === undefined) { this.by.set(name, (n = this.list.length)); this.list.push(name); }
    return n;
  }
}

/** Parts that come and go together, sorted by use, then order. */
export interface Numbers {
  n: number; data: Float32Array<ArrayBuffer>;
  /** First part after each use. */
  ends: Uint32Array<ArrayBuffer>;
  /** Does each part lean with the ground? */
  leans: Uint8Array<ArrayBuffer>;
  /** Two for each part: its paint, and its paint as it is seen from afar. See `paintOf`. */
  paint: Float32Array<ArrayBuffer>;
  /** Points that whole buildings stand on, two numbers each, in feet. For each part, the one it stands on and the one that
   *  what it takes the place of stands on, or -1 for its own middle. */
  roots: Float32Array<ArrayBuffer>; root: Int32Array<ArrayBuffer>;
  /** Every key that the parts name, once. */
  uses: Uint16Array<ArrayBuffer>;
}
export const PAINT = 2;
/** A material's number and a brightness below 8, in one number, as a great city has a hundred thousand parts. */
export const paintOf = (mat: number, shade: number) => mat * 8 + Math.min(7.9, Math.max(0, shade));
/** Stands in a key for every material that takes a dye: they share one white one. */
export const DYED = 'dyed';
/** Crystal keeps its own, whatever its dye. */
const keyOf = (p: Part) => `${p.shape}/${p.mat.startsWith('crystal') ? 'crystal' : p.mat.includes('|') ? DYED : p.mat}`;
/** Parts that lean with the ground instead of standing upright on it. */
const LEANS: ReadonlySet<Shape> = new Set<Shape>(['curtain', 'rampart', 'field', 'strip', 'floor', ...(['power:crystal-sheet', 'power:crystal-crack'] as unknown as Shape[])]);

/** How far a part comes first where it shares a plane with another: docs/ENGINE.md, "Depth". First by its size, then by which
 *  was put there later. Two buildings go by their seeds. */
const firstOf = (p: Part, seed: number) => halvings(p.w, p.h, p.d) + (p.late ?? 0) + ((seed * 7.31) % 1) * 0.04;
/** Steps in LOST of a mile, and how many of them go into one number. */
export const LOST = 2 ** -21, STEPS = 4096;
/** What the card's numbers lose of a place in miles, which is up to half a thousandth of a foot: enough to put the wrong one of
 *  two parts in front for an eye a few feet away. Both ways in one number. */
export const lost = (x: number, z: number) => { const of = (v: number) => Math.min(STEPS - 1, Math.max(0, Math.round(((v - Math.fround(v)) / LOST + 0.5) * STEPS))); return of(x) * STEPS + of(z); };
/** Turns parts into numbers, a few at a time. `keys` names a shape and its material, `mats` a material. */
export function* numberSteps(part: Part[], keys: Names, mats: Names): Generator<void, Numbers> {
  // Near parts come in by size, so what is seen from furthest off goes first.
  for (const p of part) if (p.seen) p.order = 1 / p.seen;
  part.sort((a, b) => a.use - b.use || a.order - b.order);
  const n = part.length, leans = new Uint8Array(n), data = new Float32Array(n * PART), ends = new Uint32Array(USES), paint = new Float32Array(n * PAINT);
  const root = new Int32Array(n * 2), roots: number[] = [], rooted = new Map<Root, number>(), uses = new Set<number>();
  const rootOf = (r: Root | undefined) => { if (!r) return -1; let k = rooted.get(r); if (k === undefined) { rooted.set(r, (k = roots.length / 2)); roots.push(r.x, r.z); } return k; };
  for (let i = 0; i < n; i++) {
    if (i % 256 === 255) yield;
    const p = part[i], c = Math.cos(p.turn), s = Math.sin(p.turn), o = i * PART;
    const w = p.w * FT, d = p.d * FT, seed = seedAt(p);
    data[o + AT.first] = firstOf(p, seed); data[o + AT.lost] = lost(p.x * FT, p.z * FT);
    data[o] = c * w; data[o + 2] = s * w; data[o + AT.tall] = p.h * FT;
    data[o + AT.deep] = w ? d / w : 0; data[o + AT.up] = p.up * FT;
    data[o + AT.x] = p.x * FT; data[o + AT.z] = p.z * FT; data[o + AT.order] = p.order;
    data[o + AT.seen] = p.use === Use.House || p.use === Use.Field || p.use >= Use.Quarter ? 0 : p.shape.startsWith('front') ? -(p.seen ?? 0) : p.seen ?? 0;
    data[o + AT.seen + 1] = p.far ? p.far.h / p.h : 1; data[o + AT.seen + 2] = (p.far ? p.far.up : p.up) * FT;
    const kind = keys.of(keyOf(p));
    data[o + AT.what] = whatOf(kind, p.rises ? RISES : p.use, seed);
    for (let u: number = p.use; u < USES; u++) ends[u] = i + 1;
    uses.add(kind);
    root[i * 2] = rootOf(p.root); root[i * 2 + 1] = p.from ? rootOf(p.from) : root[i * 2];
    leans[i] = +(LEANS.has(p.shape) || !!p.rises);
    const far = p.far ?? p;
    paint[i * PAINT] = paintOf(mats.of(p.mat), p.shade); paint[i * PAINT + 1] = paintOf(mats.of(far.mat), far.shade);
  }
  return { n, data, ends, leans, paint, root, roots: new Float32Array(roots), uses: Uint16Array.from(uses) };
}

/** How many parts have an order below `share`, within one use. */
export function upTo({ ends, data }: Numbers, use: Use, share: number): number {
  let lo = use === 0 ? 0 : ends[use - 1], hi = ends[use];
  const start = lo;
  if (share >= 1) return hi - lo;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (data[mid * PART + AT.order] < share) lo = mid + 1; else hi = mid; }
  return lo - start;
}
