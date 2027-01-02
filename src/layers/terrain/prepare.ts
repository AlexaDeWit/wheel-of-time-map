// Turns a tile's PNG, or its parent where nothing finer is baked, into what the GPU and elevFt() read.
// Pure, with no DOM: it runs in a worker, or on the page when a worker can't start.
//
// Every tile here agrees exactly with its neighbours along shared edges and in the border. Anything added
// must therefore be a function of world position and of samples that both neighbours hold.
import { Biome, FEET_PER_MILE, TILE_SAMPLES } from '../../contracts';
import { raisedFt, type Raised } from '../../core/hills';
import { hash, noise } from '../../core/noise';
import { bareIn, reshape, type Ground, type Shaped } from '../../core/reshape';
import { hollowed, type Hollow } from '../../core/hollows';
import { levelled, padsIn, type Pad } from '../../core/pad';
import { canPlough, levelEnough, Tilth, type Farmed } from '../../farmland/tilth';
import { bed } from './beds';
import { carve, DRY, lakeFloors, type Water } from './channels';
import { byQuay, reliefAt, type Relief } from './relief';
import { decodeTile, TILE_STRIDE, tileSize, type TileData, type TileId } from '../../core/tiles';

const N = TILE_STRIDE, CELLS = TILE_SAMPLES - 1;

export interface Job {
  id: TileId;
  /** Null where nothing is baked: the tile is then grown from its parent. */
  png: Uint8Array | null;
  parent: Grown | null;
  /** Which of the 8 neighbours have no baked tile of this depth, as bits in the order of NEIGHBOURS. */
  open: number;
  /** Smooth the grown ground only. For tiles deeper than the rest, whose outer edge meets its parent's ground. */
  plain: boolean;
  /** Ground to make level, of the whole map or only what touches this tile. */
  pads?: Pad[];
  /** Hills under towns that reach into this tile, from hillsNear(). */
  hills?: Raised[];
  /** Land that a place shapes for itself, as it stands at the map's date, from shapedNear(). */
  shaped?: Shaped[];
  /** Holes that are open at the map's date and reach into this tile, from hollowsNear(). */
  hollows?: Hollow[];
  /** Rivers and lake shores near the tile, from Channels.near(). */
  channels?: Water;
  /** How hilly the country round the tile is, from ReliefMap.near(). */
  relief?: Relief;
  /** Roads near the tile, from Beds.near(). */
  roads?: Float64Array;
}
export interface Prepared {
  data: Grown;
  /** R16F: height above `baseFt`. */
  height: Uint16Array;
  /** RGBA8: slope east and south (see packSlope), shore, trees or fields (see packGrowth). */
  ground: Uint8Array;
  /** RG8: biome, plus 128 where the samples all round are the same biome; guess. */
  cover: Uint8Array;
  baseFt: number;
  /** Lowest and highest foot in each quarter: SW, SE, NW, NE. */
  range: Float32Array;
  /** Bit per quarter that has anything but open sea. Bare sea floor is not worth growing. */
  land: number;
}

/** `rawFt` is the height before any ground was made level or cut for a river. Finer tiles grow from it, so that depths agree. */
export type Grown = TileData & { rawFt?: Float32Array; /** The same where a hole has changed them. */ rawBiome?: Uint8Array; rawTrees?: Uint8Array; /** How much of the ground is worked, 0 to 255. Never grown from a parent. */ tilled?: Uint8Array };

export const NEIGHBOURS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const;

const AROUND = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1];

const isSea = (b: number) => b === Biome.Ocean || b === Biome.Shallows;

/** How rough each kind of ground is, as rise over run at a 4 mile scale. Water, beaches and cities stay as baked. */
const ROUGH = new Float32Array(20);
Object.entries({
  [Biome.Farmland]: 0.013, [Biome.Grassland]: 0.012, [Biome.Forest]: 0.016, [Biome.Conifer]: 0.024,
  [Biome.Jungle]: 0.016, [Biome.Swamp]: 0.001, [Biome.Hills]: 0.028, [Biome.Rock]: 0.07, [Biome.Snow]: 0.06,
  [Biome.Desert]: 0.014, [Biome.Steppe]: 0.011, [Biome.Blight]: 0.02, [Biome.BlastedLands]: 0.045, [Biome.Ice]: 0.005,
}).forEach(([b, r]) => { ROUGH[Number(b)] = r; });

const temp = new Float32Array(N * N);
/** Weights of the samples before, at and after: on a sample, then halfway to the next one. */
type Kernel = readonly [readonly [number, number, number], readonly [number, number, number]];
const SMOOTH: Kernel = [[1 / 8, 6 / 8, 1 / 8], [0, 1 / 2, 1 / 2]];
const CHANGE: Kernel = [[-1 / 2, 0, 1 / 2], [0, -1, 1]]; // the slope of the same curve, per parent sample
/** Doubles a quarter of `src` with cubic B-spline weights, which need only the 1-sample border. */
function grow(src: ArrayLike<number>, ox: number, oy: number, out: Float32Array, east = SMOOTH, south = SMOOTH) {
  for (let c = 0; c < N; c++) {
    const i = c - 1, at = ox + 1 + (i >> 1), [a, b, d] = east[i & 1];
    // Halfway, the sample before is not needed, and at the border there is none.
    for (let r = 0; r < N; r++) { const k = r * N + at; temp[r * N + c] = (a && a * src[k - 1]) + b * src[k] + d * src[k + 1]; }
  }
  for (let r = 0; r < N; r++) {
    const j = r - 1, k = (oy + 1 + (j >> 1)) * N, [a, b, d] = south[j & 1];
    for (let c = 0; c < N; c++) out[r * N + c] = (a && a * temp[k - N + c]) + b * temp[k + c] + d * temp[k + N + c];
  }
}

/** Gullies that run down the slope (sx, sy is its direction, length 1), -1..1. Each depth follows the slopes of the
 *  one above, gullies included, so small ones branch off larger ones as running water would cut them. */
function gully(x: number, y: number, sx: number, sy: number, seed: number): number {
  const i0 = Math.floor(x), j0 = Math.floor(y);
  let sum = 0, total = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    const h = hash(i, j, seed), dx = x - i - h, dy = y - j - ((h * 977) % 1), w = Math.max(0, 1 - dx * dx - dy * dy);
    if (!w) continue;
    sum += Math.cos((dx * sy - dy * sx) * 2 * Math.PI) * w * w;
    total += w * w;
  }
  return sum / (total + 0.05); // no jump where the last point comes into reach
}

const rough = new Float32Array(N * N), roughUp = new Float32Array(N * N);
const treesUp = new Float32Array(N * N), shoreUp = new Float32Array(N * N), guessUp = new Float32Array(N * N);
const eastUp = new Float32Array(N * N), southUp = new Float32Array(N * N);
/** Depth of a gully as a share of how far the slope falls across it. */
const GULLY = 0.5;
const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v)));

/** Low country by the size of its hills, from 4 miles across down. Streams cut it into hills half a mile or so wide,
 *  so those stand out more than larger and smaller ones. `gain` is how much more. `slope` is how steep the ground of the
 *  parent usually is: hills are higher where it is steeper. */
const LOW = [[0.8, 0.0018], [1.3, 0.005], [2.2, 0.008], [3.4, 0.014], [3, 0.022], [1.6, 0.027]] as const;
const AS_STEEP = [1, 0.08] as const;
/** Rise over run at a 4 mile scale of country with HILLY_FT from valley floor to crest. Set so that the hills of every
 *  depth together, within 5 miles, come to about the relief asked for. terrain.test.ts holds it there. */
const LOW_ROUGH = 0.0065, HILLY_FT = 300;

/** Which samples lie in a lake, by its outline: null where no outline is known. The parent's are too far apart to follow a
 *  shore. Land that took its kind from one in the lake would be painted as water, and the Blight's plants would stand in the lake. */
function lakeAt({ z, tx, ty }: TileId, water?: Water): ((n: number) => boolean) | null {
  const size = tileSize(z), floor = water && lakeFloors(water.lakes, tx * size, (ty + 1) * size, size / CELLS);
  return floor ? (n) => floor[n] < DRY : null;
}
/** How far to look for land, each way, from a sample of the parent and from halfway to the next. The border reaches that far. */
const BESIDE = [[0, -1, 1], [0, 1]] as const;
/** The nearest sample of the parent that is no lake, or else the one given. `flip` takes turns between equals. */
function landNear(biome: Uint8Array, at: number, oddX: number, oddY: number, flip: number, otherwise: number): number {
  let best = otherwise, least = Infinity;
  for (const dy of BESIDE[oddY]) for (const dx of BESIDE[oddX]) {
    const k = at + dy * N + dx, far = Math.hypot(dx - oddX / 2, dy - oddY / 2) + 0.1 * ((dx * 3 + dy * 5 + 16 + flip) % 7) / 7;
    if (biome[k] !== Biome.Lake && far < least) { least = far; best = k; }
  }
  return best;
}

/** The same for land or sea, along a quay. */
function sideNear(biome: Uint8Array, at: number, oddX: number, oddY: number, sea: boolean, otherwise: number): number {
  let best = otherwise, least = Infinity;
  for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) {
    const k = at + dy * N + dx, far = Math.hypot(dx - oddX / 2, dy - oddY / 2);
    if (k >= 0 && k < biome.length && biome[k] !== Biome.Lake && isSea(biome[k]) === sea && far < least) { least = far; best = k; }
  }
  return best;
}

/** A tile twice as fine as its parent: the same shape, smoothed, with relief that suits the kind of ground. */
export function growTile(id: TileId, from: Grown, plain = false, relief?: Relief, water?: Water): TileData {
  const p = { ...from, heightFt: from.rawFt ?? from.heightFt, biome: from.rawBiome ?? from.biome, trees: from.rawTrees ?? from.trees };
 const ox = (id.tx & 1) * (CELLS / 2), oy = (1 - (id.ty & 1)) * (CELLS / 2);
  const d: TileData = {
    heightFt: new Float32Array(N * N), biome: new Uint8Array(N * N), trees: new Uint8Array(N * N),
    shore: new Uint8Array(N * N), guess: new Uint8Array(N * N),
  };
  for (let i = 0; i < N * N; i++) rough[i] = plain ? 0 : ROUGH[p.biome[i]];
  grow(p.heightFt, ox, oy, d.heightFt);
  grow(rough, ox, oy, roughUp);
  grow(p.heightFt, ox, oy, eastUp, CHANGE, SMOOTH);
  grow(p.heightFt, ox, oy, southUp, SMOOTH, CHANGE);
  grow(p.trees, ox, oy, treesUp);
  grow(p.shore, ox, oy, shoreUp);
  grow(p.guess, ox, oy, guessUp);

  // Each depth adds one octave, a little weaker than the last, so the ground keeps its character on the way down.
  const cellFt = 4 * (tileSize(id.z) / CELLS) * FEET_PER_MILE, height = 24_000 * (cellFt / 24_000) ** 0.9;
  const parentFt = cellFt / 2; // between two of the parent's samples
  const [gain, usual] = LOW[Math.round(Math.log2(24_000 / cellFt))] ?? AS_STEEP;
  const size = tileSize(id.z), step = size / CELLS, inLake = lakeAt(id, water);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const n = r * N + c, i = c - 1, j = r - 1, gi = id.tx * CELLS + i, gj = (id.ty + 1) * CELLS - j;
    // Between samples, borders between kinds of ground take either side, which frays them.
    let pick = (oy + 1 + (j >> 1) + (j & 1 && hash(gi, gj, id.z) < 0.5 ? 1 : 0)) * N
      + ox + 1 + (i >> 1) + (i & 1 && hash(gi, gj, id.z + 50) < 0.5 ? 1 : 0);
    if (p.biome[pick] === Biome.Lake && inLake && !inLake(n)) pick = landNear(p.biome, (oy + 1 + (j >> 1)) * N + ox + 1 + (i >> 1), i & 1, j & 1, Math.floor(hash(gi, gj, id.z + 150) * 7), pick);
    // Elsewhere a shore may fray, but a quay was built straight. How far the sea is changes evenly from sample to sample.
    if (relief?.quays && p.biome[pick] !== Biome.Lake && isSea(p.biome[pick]) !== shoreUp[n] < 128 && byQuay(relief, id.tx * size + i * step, gj * step))
      pick = sideNear(p.biome, (oy + 1 + (j >> 1)) * N + ox + 1 + (i >> 1), i & 1, j & 1, shoreUp[n] < 128, pick);
    const b = p.biome[pick];
    d.biome[n] = inLake?.(n) ? Biome.Lake : b; // its height doesn't matter: carve() lays the bed
    d.guess[n] = guessUp[n];
    let wave = 0;
    if (roughUp[n] > 0 || treesUp[n] > 0) wave = noise(gi / 4, gj / 4, id.z);
    d.trees[n] = byte(treesUp[n] * (1 + wave * 0.7));
    const shore = ((shoreUp[n] - 128) / 16) * 2; // the same distance is twice as many of these finer samples
    d.shore[n] = byte(128 + shore * 16);
    if (b === Biome.Lake) { d.heightFt[n] = p.heightFt[pick]; continue; } // a lake is level right up to its bank
    if (isSea(b)) { d.heightFt[n] = Math.min(d.heightFt[n], -2); continue; }
    const inland = Math.min(1, Math.max(0, shore / 4)), amp = roughUp[n] * height * inland;
    const sx = eastUp[n] / parentFt, sy = -southUp[n] / parentFt, slope = Math.hypot(sx, sy);
    const low = Math.min(1, Math.max(0, (0.04 - roughUp[n]) / 0.015)); // 0 in the mountains
    // Mountains have sharp crests. Low hills are round, with narrow valleys that meet.
    const sharp = 0.45 - 1.8 * Math.abs(wave), round = wave * 0.7 + 1.6 * Math.sqrt(wave * wave + 0.004) - 0.4;
    const hills = low ? Math.min(2.5, reliefAt(relief, id.tx * size + i * step, (id.ty + 1) * size - j * step) / HILLY_FT) : 0;
    const hilly = gain * hills * (0.45 + 0.55 * Math.min(1.7, slope / usual));
    let h = d.heightFt[n] + amp * sharp * (1 - low) + height * inland * LOW_ROUGH * Math.min(1, roughUp[n] / 0.01) * round * hilly * low;
    const cut = Math.min(1, (roughUp[n] / 0.03) * (1 + 0.6 * low * Math.max(0, 1 - slope / 0.1))) * (1 - low + low * Math.min(1, hills * 2)) * inland * Math.min(slope, 0.6) * Math.min(1, slope / 0.01);
    if (cut > 0.002) h += GULLY * cut * cellFt * gully(gi / 4, gj / 4, sx / slope, sy / slope, id.z + 200);
    d.heightFt[n] = p.heightFt[pick] > 0 ? Math.max(h, 2) : h;
  }
  return d;
}

const BAND = 40; // samples over which baked detail fades out where the baked tiles end

/** Fades a baked tile into what its unbaked neighbours will show, so uneven depth leaves no step. */
function blendOpenEdges({ id, open }: Job, d: TileData, far: TileData) {
  const sides = NEIGHBOURS.filter((_, k) => open & (1 << k));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const i = c - 1, south = CELLS - (r - 1);
    let near = BAND;
    for (const [dx, dy] of sides) {
      const x = dx < 0 ? i : dx > 0 ? CELLS - i : 0, y = dy < 0 ? south : dy > 0 ? CELLS - south : 0;
      near = Math.min(near, Math.hypot(Math.max(0, x), Math.max(0, y)));
    }
    if (near >= BAND) continue;
    // The sample beside the edge is left grown too, because it gives the edge its slope.
    const t = Math.max(0, near - 1) / (BAND - 1), w = t * t * (3 - 2 * t), n = r * N + c;
    const mix = (a: number, b: number) => a + (b - a) * w;
    d.heightFt[n] = mix(far.heightFt[n], d.heightFt[n]);
    d.trees[n] = mix(far.trees[n], d.trees[n]);
    d.shore[n] = mix(far.shore[n], d.shore[n]);
    d.guess[n] = mix(far.guess[n], d.guess[n]);
    if (hash(id.tx * CELLS + i, id.ty * CELLS + south, id.z + 100) >= w) d.biome[n] = far.biome[n];
  }
}

const HIDDEN = 1 << 23; // the leading 1 that a float leaves out
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export function toHalf(v: number): number {
  f32[0] = v;
  const x = u32[0], sign = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112, m = x & (HIDDEN - 1);
  if (e >= 31) return sign | 0x7bff;
  if (e < -10) return sign;
  if (e <= 0) return sign | ((m | HIDDEN) >> (14 - e));
  return sign | ((e << 10) + (m >> 13) + ((m >> 12) & 1));
}

/** Slopes as bytes, finer where the land is flatter: 128 is level, and SLOPE_BEND is halfway to the steepest. */
export const SLOPE_BEND = 0.25;
export const packSlope = (s: number) => 128 + Math.round((127 * s) / (Math.abs(s) + SLOPE_BEND));

/** Are there fields here, or only trees? Bytes both. */
export const isFarmed = (trees: number, tilled: number) => tilled > 30 || tilled * 2 > trees;
/** Trees and fields keep off each other, so they share a byte: 128 is neither, 255 all trees and 1 all fields. Where anybody farms, the trees in between are left to the vegetation. */
export const packGrowth = (trees: number, tilled: number) => (isFarmed(trees, tilled) ? 128 - Math.round((tilled * 127) / 255) : 128 + Math.round((trees * 127) / 255));

let tilth: Tilth | null = null;
/** Takes what there is to know about who farms where. Without it nothing is tilled. */
export const settle = (farmed: Farmed) => { tilth = new Tilth(farmed); };
function till({ z, tx, ty }: TileId, biome: Uint8Array, h: Float32Array, shaped: readonly Shaped[] = []): Uint8Array {
  const out = new Uint8Array(N * N), s = tileSize(z) / CELLS, run = 2 * s * FEET_PER_MILE;
  if (!tilth || !biome.some(canPlough)) return out;
  const much = tilth.raster(tx * tileSize(z) - s, (ty + 1) * tileSize(z) + s, s, N, bareIn(shaped));
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const n = r * N + c;
    if (!much[n] || !canPlough(biome[n])) continue;
    const x = Math.min(N - 2, Math.max(1, c)), y = Math.min(N - 2, Math.max(1, r)) * N;
    out[n] = byte(255 * much[n] * levelEnough(Math.hypot(h[y + x + 1] - h[y + x - 1], h[y + N + x] - h[y - N + x]) / run));
  }
  return out;
}

/** The ground itself, before it is packed for the graphics card. The roads and harbours of the bake need no more. */
export function shape(job: Job): Grown {
  const { id, png, parent, open, plain } = job;
  let d: Grown;
  if (png) {
    d = decodeTile(png);
    if (parent && open) blendOpenEdges(job, d, growTile(id, parent, plain, job.relief, job.channels));
  } else {
    if (!parent) throw new Error('A tile needs a PNG or a parent');
    d = growTile(id, parent, plain, job.relief, job.channels);
  }

  if (job.roads) {
    d.rawFt = d.heightFt;
    d.heightFt = bed(id, job.roads, d.heightFt);
  }

  if (job.hills?.length) {
    const s = tileSize(id.z) / CELLS, raw = d.heightFt, out = d.heightFt = new Float32Array(N * N);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) out[r * N + c] = raisedFt(job.hills, id.tx * tileSize(id.z) + (c - 1) * s, (id.ty + 1) * tileSize(id.z) - (r - 1) * s, raw[r * N + c]);
    d.rawFt ??= raw;
  }

  if (job.shaped?.length) {
    const s = tileSize(id.z) / CELLS, raw = d.heightFt, out = d.heightFt = new Float32Array(N * N), at: Ground = { ft: 0, biome: -1 };
    d.rawBiome ??= d.biome;
    d.rawTrees ??= d.trees;
    d.biome = d.biome.slice();
    d.trees = d.trees.slice();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const n = r * N + c;
      at.ft = raw[n]; at.biome = -1; at.trees = 0;
      reshape(job.shaped, id.tx * tileSize(id.z) + (c - 1) * s, (id.ty + 1) * tileSize(id.z) - (r - 1) * s, at);
      out[n] = at.ft;
      if (at.biome >= 0) { d.biome[n] = at.biome; d.trees[n] = byte(255 * (at.trees ?? 0)); }
    }
    d.rawFt ??= raw;
  }

  const pads = padsIn(job.pads ?? [], id);
  if (pads.length) {
    const s = tileSize(id.z) / CELLS, raw = d.heightFt, out = d.heightFt = new Float32Array(N * N);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      out[r * N + c] = levelled(pads, id.tx * tileSize(id.z) + (c - 1) * s, (id.ty + 1) * tileSize(id.z) - (r - 1) * s, raw[r * N + c]);
    }
    d.rawFt ??= raw;
  }

  if (job.channels) {
    d.rawFt ??= d.heightFt;
    d.heightFt = carve(id, job.channels, d.biome, d.heightFt, pads);
  }
  if (job.hollows?.length) {
    const s = tileSize(id.z) / CELLS, raw = d.heightFt, out = d.heightFt = raw.slice();
    d.rawBiome ??= d.biome;
    d.rawTrees ??= d.trees;
    d.biome = d.biome.slice();
    d.trees = d.trees.slice();
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const h of job.hollows) {
      const n = r * N + c, cut = hollowed(h, id.tx * tileSize(id.z) + (c - 1) * s, (id.ty + 1) * tileSize(id.z) - (r - 1) * s, raw[n]);
      if (!cut) continue;
      out[n] = cut.ft;
      d.trees[n] *= cut.trees;
      if (cut.biome >= 0) d.biome[n] = cut.biome;
    }
    d.rawFt ??= raw;
  }

  return d;
}

export function prepare(job: Job): Prepared {
  const { id } = job, d = shape(job);
  const tilled = d.tilled = till(id, d.biome, d.heightFt, job.shaped), h = d.heightFt, range = new Float32Array(8), half = CELLS / 2;
  let land = 0;
  for (let q = 0; q < 4; q++) {
    let lo = Infinity, hi = -Infinity, any = false;
    const c0 = 1 + (q & 1) * half, r0 = 1 + (1 - (q >> 1)) * half;
    for (let r = r0; r <= r0 + half; r++) for (let c = c0; c <= c0 + half; c++) {
      const n = r * N + c;
      if (h[n] < lo) lo = h[n];
      if (h[n] > hi) hi = h[n];
      any ||= !isSea(d.biome[n]);
    }
    range[q * 2] = lo; range[q * 2 + 1] = hi;
    if (any) land |= 1 << q;
  }
  const baseFt = (Math.min(range[0], range[2], range[4], range[6]) + Math.max(range[1], range[3], range[5], range[7])) / 2;

  const height = new Uint16Array(N * N), ground = new Uint8Array(N * N * 4), cover = new Uint8Array(N * N * 2);
  const run = (tileSize(id.z) / CELLS) * FEET_PER_MILE;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const n = r * N + c, w = c ? 1 : 0, e = c < N - 1 ? 1 : 0, u = r ? 1 : 0, s = r < N - 1 ? 1 : 0;
    height[n] = toHalf(h[n] - baseFt);
    ground[n * 4] = packSlope((h[n + e] - h[n - w]) / ((e + w) * run));
    ground[n * 4 + 1] = packSlope((h[n + s * N] - h[n - u * N]) / ((u + s) * run));
    ground[n * 4 + 2] = d.shore[n]; ground[n * 4 + 3] = packGrowth(d.trees[n], tilled[n]);
    cover[n * 2] = d.biome[n]; cover[n * 2 + 1] = d.guess[n];
    if (w && e && u && s) cover[n * 2] += AROUND.every((o) => d.biome[n + o] === d.biome[n]) ? 128 : 0;
  }
  return { data: d, height, ground, cover, baseFt, range, land };
}

