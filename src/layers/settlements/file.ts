// A town as it was laid out by the bake (tools/towns), in a file small enough to fetch on the way there: every wall, street,
// house and roof that shows from afar, with the ground it was laid out on, from which the worker can draw up the same town
// again for its streets. Pure, as the bake writes these files and a worker reads them.
// Parts stand in columns, one kind of number after another, which pack far better than part by part.
import type { DistrictNumbers, TownNumbers } from './draft';
import { WINDOWS } from '../../core/ways';
import { Use, USES } from './basics';
import { halvings } from '../../kits/late';
import type { Site } from './site';
import { AT, kindIn, lost, PAINT, PART, SEEDS, useIn, WHATS, type Numbers } from './stock';

/** What is left to the worker: where people walk, and the rooms. */
export type Shown = Omit<TownNumbers, 'walk' | 'insides'>;
export interface Filed {
  site: Site; /** Feet from the town's place to its middle. */ shift: [number, number];
  town: Shown; /** See gist.ts. */ gist: number;
}
type Spot = NonNullable<Shown['spots']>[number];
/** Goes up when a file is put together differently. */
const FORM = 1;
const FT = 1 / 6000;
/** Steps in a foot: for what stands for houses from afar, and for walls and great buildings, which one comes close to. */
const ROUGH = 32, FINE = 256;
const stepsOf = (use: number) => (use === Use.House || use === Use.Quarter || use === Use.Ward || use === Use.Field || use === Use.Ground ? ROUGH : FINE);
const SHADES = 128, LATE = 200, ORDERS = 2 ** 20, WAYS = 32, SPOTS = 8, TURN = 32768 / Math.PI;
/** By how much two seeds move a part forward: firstOf() in stock.ts. */
const jitter = (seed: number) => ((seed * 7.31) % 1) * 0.04;

// ---------- Bytes ----------
type Column = Int32Array | Float32Array;
/** Four bytes a number, all the lowest first. What changes slowly is then mostly zeros. */
function shuffled(a: Column): Uint8Array {
  const from = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), n = a.length, out = new Uint8Array(from.length);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) out[k * n + i] = from[i * 4 + k];
  return out;
}
function sorted(bytes: Uint8Array, n: number): ArrayBuffer {
  const out = new Uint8Array(n * 4);
  for (let k = 0, at = 0; k < 4; k++) for (let i = 0; i < n; i++) out[i * 4 + k] = bytes[at++];
  return out.buffer;
}
/** Small numbers of either sign as small numbers without one. */
const fold = (v: number) => (v << 1) ^ (v >> 31), unfold = (v: number) => (v >>> 1) ^ -(v & 1);
class Writer {
  private readonly parts: Uint8Array[] = [];
  ints(a: Int32Array) { this.parts.push(shuffled(a.map(fold))); }
  floats(a: Float32Array) { this.parts.push(shuffled(a)); }
  bytes(a: Uint8Array) { this.parts.push(a); }
  done(head: unknown): Uint8Array<ArrayBuffer> {
    const text = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(4 + text.length + this.parts.reduce((n, p) => n + p.length, 0));
    new DataView(out.buffer).setUint32(0, text.length, true);
    out.set(text, 4);
    let at = 4 + text.length;
    for (const p of this.parts) { out.set(p, at); at += p.length; }
    return out;
  }
}
class Reader {
  private at: number;
  readonly head: any;
  constructor(private readonly all: Uint8Array) {
    const long = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
    this.at = 4 + long;
    this.head = JSON.parse(new TextDecoder().decode(all.subarray(4, this.at)));
  }
  bytes(n: number): Uint8Array<ArrayBuffer> { const out = this.all.slice(this.at, this.at + n); if (out.length < n) throw new Error('The file ends too soon'); this.at += n; return out as Uint8Array<ArrayBuffer>; }
  ints(n: number): Int32Array { const a = new Int32Array(sorted(this.bytes(n * 4), n)); for (let i = 0; i < n; i++) a[i] = unfold(a[i]); return a; }
  floats(n: number): Float32Array { return new Float32Array(sorted(this.bytes(n * 4), n)); }
}

// ---------- Towns ----------
/** The columns of a part, all of them whole numbers. */
const COLUMNS = ['x', 'z', 'turn', 'w', 'h', 'd', 'up', 'kind', 'seed', 'order', 'late', 'mat', 'shade', 'farMat', 'farShade', 'farHigh', 'farUp', 'seen', 'leans', 'root', 'from'] as const;
type Columns = Record<(typeof COLUMNS)[number], Int32Array>;
/** Those that the two halves of a house, its walls and its roof, have in common. They follow each other, so the difference is mostly nothing. */
const SHARED = ['x', 'z', 'turn', 'd', 'seed', 'shade'] as const;
/** Houses and what stands for them show by distance alone, and never by their order. */
const ordered = (use: number) => use !== Use.House && use !== Use.Quarter && use !== Use.Ward;
const big = (v: number, of: string) => { if (!(Math.abs(v) < 2 ** 30)) throw new Error(`${of} is ${v}, too large for a file`); return v; };

export function write({ site, shift, town, gist }: Filed): Uint8Array<ArrayBuffer> {
  const { districts, paint, spots, ...rest } = town, out = new Writer(), all = districts.reduce((n, d) => n + d.far.n, 0), c = Object.fromEntries(COLUMNS.map((k) => [k, new Int32Array(all)])) as Columns;
  const roots: number[] = [], ends: number[] = [];
  let i = 0, rooted = 0;
  for (const { x, z, far } of districts) {
    const { n, data, root } = far;
    let last = -1;
    for (const e of far.ends) ends.push(e);
    for (const v of far.roots) roots.push(Math.round(v * ROUGH));
    for (let k = 0, o = 0; k < n; k++, o += PART, i++) {
      const what = data[o + AT.what], use = useIn(what), step = stepsOf(use), ft = step / FT, seed = what % 1;
      const w = Math.hypot(data[o], data[o + 2]) / FT, h = data[o + AT.tall] / FT, d = w * data[o + AT.deep], up = data[o + AT.up] / FT;
      c.x[i] = big(Math.round(data[o + AT.x] * ft - x * step), 'x'); c.z[i] = big(Math.round(data[o + AT.z] * ft - z * step), 'z');
      c.turn[i] = Math.round(Math.atan2(data[o + 2], data[o]) * TURN); c.w[i] = big(Math.round(w * step), 'width'); c.d[i] = big(Math.round(d * step), 'depth');
      c.h[i] = big(Math.round(h * step), 'height'); c.up[i] = big(Math.round(up * step), 'base');
      c.kind[i] = kindIn(what) * WHATS + use; c.seed[i] = Math.round(seed * SEEDS);
      if (ordered(use)) c.order[i] = big(Math.round(data[o + AT.order] * ORDERS), 'order') - (k && use === useIn(data[o - PART + AT.what]) ? Math.round(data[o - PART + AT.order] * ORDERS) : 0);
      c.late[i] = Math.round((data[o + AT.first] - halvings(c.w[i] / step, c.h[i] / step, c.d[i] / step) - jitter(seed)) * LATE); // from the sizes as they come back, or a part near a step would change places with its neighbour
      const near = far.paint[k * PAINT], off = far.paint[k * PAINT + 1];
      c.mat[i] = Math.floor(near / 8); c.shade[i] = Math.round((near % 8) * SHADES); c.farMat[i] = Math.floor(off / 8) - c.mat[i]; c.farShade[i] = Math.round((off % 8) * SHADES) - c.shade[i];
      c.farHigh[i] = big(Math.round((data[o + AT.seen + 1] - 1) * 1024), 'height from afar'); c.farUp[i] = big(Math.round(data[o + AT.seen + 2] * ft) - c.up[i], 'base from afar');
      c.seen[i] = big(Math.round(data[o + AT.seen] * 1024), 'size'); c.leans[i] = far.leans[k];
      c.root[i] = root[k * 2] - last; last = root[k * 2]; c.from[i] = root[k * 2 + 1] - root[k * 2];
    }
    rooted += far.roots.length;
  }
  for (const k of SHARED) for (let j = all - 1; j > 0; j--) c[k][j] -= c[k][j - 1];
  for (const k of COLUMNS) out.ints(c[k]);
  out.ints(Int32Array.from(roots)); out.ints(Int32Array.from(ends));
  // A street's next stretch mostly begins where the last one ends.
  const n = paint.length / 6, whole = Int32Array.from({ length: n * 5 }, (_, i) => big(Math.round(paint[Math.floor(i / 5) * 6 + (i % 5)] * WAYS), 'a way'));
  for (let j = 0; j < 5; j++) out.ints(Int32Array.from({ length: n }, (_, k) => whole[k * 5 + j] - (j < 2 ? (k && whole[k * 5 - 3 + j]) : j < 4 ? whole[k * 5 + j - 2] : 0)));
  out.floats(Float32Array.from({ length: n }, (_, k) => paint[k * 6 + 5]));
  // A stedding keeps sixteen thousand of them clear for its trees.
  if (spots) for (const of of [(p: Spot) => p.x, (p: Spot) => p.z, (p: Spot) => p.r]) out.ints(Int32Array.from(spots, (p) => big(Math.round(of(p) * SPOTS), 'a spot')));
  if (spots) out.bytes(Uint8Array.from(spots, (p) => +!!p.grassy));
  const { ground, trees, ...land } = site;
  out.bytes(ground); out.bytes(trees);
  return out.done({ form: FORM, shift, gist, land, trees: trees.length, rooted, n, spots: spots?.length, town: rest, districts: districts.map(({ far, ...d }) => ({ ...d, n: far.n, roots: far.roots.length })) });
}

/** `distant`: without its houses and the smaller of their blocks, as draft.ts leaves them out for a town far off, and without the streets that nobody can see from there. */
export function read(bytes: Uint8Array, distant = false): Filed {
  const from = new Reader(bytes);
  if (from.head.form !== FORM) throw new Error(`A town's file has form ${from.head.form}, not ${FORM}`);
  const { shift, gist, land, trees, rooted, n: stretches, spots: kept, town, districts } = from.head as { spots?: number; shift: [number, number]; gist: number; land: Omit<Site, 'ground' | 'trees'>; trees: number; rooted: number; n: number; town: Omit<Shown, 'paint' | 'spots' | 'districts'>; districts: (Omit<DistrictNumbers, 'far'> & { n: number; roots: number })[] };
  const all = districts.reduce((sum, d) => sum + d.n, 0), c = Object.fromEntries(COLUMNS.map((k) => [k, from.ints(all)])) as Columns, roots = from.ints(rooted), ends = from.ints(districts.length * USES);
  for (const k of SHARED) for (let j = 1; j < all; j++) c[k][j] += c[k][j - 1];
  const line = Array.from({ length: 5 }, () => from.ints(stretches)), codes = from.floats(stretches), paint = new Float32Array(stretches * 6);
  for (let k = 0, x = 0, z = 0; k < stretches; k++) {
    const ax = x + line[0][k], az = z + line[1][k];
    x = ax + line[2][k]; z = az + line[3][k];
    paint[k * 6] = ax / WAYS; paint[k * 6 + 1] = az / WAYS; paint[k * 6 + 2] = x / WAYS; paint[k * 6 + 3] = z / WAYS; paint[k * 6 + 4] = line[4][k] / WAYS; paint[k * 6 + 5] = codes[k];
  }
  const spots = kept === undefined ? undefined : spotsOf(from.ints(kept), from.ints(kept), from.ints(kept), from.bytes(kept));
  const site = { ...land, ground: from.bytes(land.n ** 2), trees: from.bytes(trees) } as Site;
  let first = 0, firstRoot = 0;
  const out = districts.map(({ n, roots: holds, ...d }, at): DistrictNumbers => {
    const far = parts(c, first, n, d, ends.slice(at * USES, (at + 1) * USES), roots.subarray(firstRoot, firstRoot + holds), distant);
    first += n; firstRoot += holds;
    return distant ? { ...d, houses: 0, amount: [0, d.amount[1]], far } : { ...d, far };
  });
  return { site, shift, gist, town: { ...town, spots, paint: distant ? paint.filter((_, i) => paint[i - (i % 6) + 4] * 2 >= WINDOWS[1].least) : paint, districts: out } };
}
const spotsOf = (x: Int32Array, z: Int32Array, r: Int32Array, grassy: Uint8Array) => Array.from(x, (_, i): Spot => ({ x: x[i] / SPOTS, z: z[i] / SPOTS, r: r[i] / SPOTS, ...(grassy[i] && { grassy: true }) }));
/** The same from a file as it comes over the net. */
export async function open(body: ArrayBuffer, distant: boolean): Promise<Filed> {
  return read(new Uint8Array(await new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), distant);
}
/** The numbers of one district, as numberSteps() in stock.ts had them. */
function parts(c: Columns, first: number, all: number, { x, z }: { x: number; z: number }, upTo: Int32Array, roots: Int32Array, distant: boolean): Numbers {
  const ends = Uint32Array.from(upTo), left = [Use.House, Use.Quarter].map((use) => [ends[use - 1], ends[use]]), less = distant ? left.reduce((n, [a, b]) => n + b - a, 0) : 0, n = all - less;
  const data = new Float32Array(n * PART), paint = new Float32Array(n * PAINT), leans = new Uint8Array(n), root = new Int32Array(n * 2), uses = new Set<number>();
  for (let j = 0, k = 0, order = 0, stands = -1; j < all; j++) {
    const i = first + j, use = c.kind[i] % WHATS, kind = (c.kind[i] - use) / WHATS;
    order = c.order[i] + (j && use === c.kind[i - 1] % WHATS ? order : 0); stands += c.root[i];
    if (distant && left.some(([a, b]) => j >= a && j < b)) continue;
    const step = stepsOf(use), ft = FT / step, seed = c.seed[i] / SEEDS, turn = c.turn[i] / TURN, w = c.w[i] * ft, h = c.h[i] * ft, px = (x + c.x[i] / step) * FT, pz = (z + c.z[i] / step) * FT, o = k * PART;
    data[o] = Math.cos(turn) * w; data[o + 2] = Math.sin(turn) * w; data[o + AT.tall] = h; data[o + AT.deep] = w ? c.d[i] / c.w[i] : 0; data[o + AT.up] = c.up[i] * ft;
    data[o + AT.what] = kind * WHATS + use + seed; data[o + AT.x] = px; data[o + AT.z] = pz; data[o + AT.order] = order / ORDERS;
    data[o + AT.first] = halvings(c.w[i] / step, c.h[i] / step, c.d[i] / step) + c.late[i] / LATE + jitter(seed); data[o + AT.lost] = lost(px, pz);
    data[o + AT.seen] = c.seen[i] / 1024; data[o + AT.seen + 1] = 1 + c.farHigh[i] / 1024; data[o + AT.seen + 2] = (c.up[i] + c.farUp[i]) * ft;
    paint[k * PAINT] = c.mat[i] * 8 + c.shade[i] / SHADES; paint[k * PAINT + 1] = (c.mat[i] + c.farMat[i]) * 8 + (c.shade[i] + c.farShade[i]) / SHADES;
    leans[k] = c.leans[i]; root[k * 2] = stands; root[k * 2 + 1] = stands + c.from[i];
    uses.add(kind); k++;
  }
  if (distant) ends.forEach((end, use) => { for (const [a, b] of left) if (end >= b) ends[use] -= b - a; });
  return { n, data, ends, leans, paint, root, roots: Float32Array.from(roots, (v) => v / ROUGH), uses: Uint16Array.from(uses) };
}
