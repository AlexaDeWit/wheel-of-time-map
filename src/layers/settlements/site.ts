// Reads the ground round one town: the roads that reach it, and the water it can't build on.
import { Biome, FEET_PER_MILE, type Ctx, type Harbour, type Terrain, type XY } from '../../contracts';
import { COUNTRY } from './basics';
import type { Country, Neighbour } from './country';
import type { Arm, Setting } from './plan';
import type { Stead } from '../../farmland/tilth';
import { coverAt, distance, inRiver, isWet, linesNear, standing, worldFrom, type Stretch } from './stand';
import { named, SAMPLES } from './trees';
import type { P2 } from './basics';
import { woodsOf, type Woods } from '../../trees/woods';
import type { Stand } from '../landmarks/place';

export { coverAt, distance, isWet, linesNear, readLines, type Stretch } from './stand';

/** Directions in which roads cross a circle round the town. */
export function roadsOut(near: Stretch[], r: number): number[] {
  const out: number[] = [];
  for (const s of near) {
    if (s.type !== 'road') continue;
    // Where the segment enters and leaves the circle: |a + t(b - a)| = r.
    const dx = s.bx - s.ax, dz = s.bz - s.az, A = dx * dx + dz * dz, B = s.ax * dx + s.az * dz, C = s.ax * s.ax + s.az * s.az - r * r, D = B * B - A * C;
    if (A === 0 || D <= 0) continue;
    for (const t of [(-B - Math.sqrt(D)) / A, (-B + Math.sqrt(D)) / A]) if (t >= 0 && t < 1) out.push(Math.atan2(s.az + t * dz, s.ax + t * dx));
  }
  return out;
}

/** Each road from its nearest point to the town's middle outwards, both ways, as far as `reach`, with its direction at `R`.
 *  Only roads that come well inside. */
export function armsOf(near: Stretch[], R: number, reach: number): Arm[] {
  const out: Arm[] = [], ways: P2[][] = [];
  for (const s of near) {
    if (s.type !== 'road') continue;
    const last = ways.at(-1), end = last?.at(-1);
    if (end && Math.hypot(end[0] - s.ax, end[1] - s.az) < 0.5) last!.push([s.bx, s.bz]); else ways.push([[s.ax, s.az], [s.bx, s.bz]]);
  }
  for (const w of ways) {
    const off = w.map(([x, z]) => Math.hypot(x, z)), at = off.indexOf(Math.min(...off));
    if (off[at] > R * 0.5) continue;
    for (const arm of [w.slice(0, at + 1).reverse(), w.slice(at)]) {
      const end = arm.findIndex(([x, z]) => Math.hypot(x, z) > reach), kept = end < 0 ? arm : arm.slice(0, end + 1);
      const edge = kept.find(([x, z]) => Math.hypot(x, z) >= R);
      if (edge) out.push({ heading: Math.atan2(edge[1], edge[0]), pts: kept });
    }
  }
  return out;
}

export interface Clear { x: number; z: number; r: number }
/** The ground that a bridge's model keeps free of town, as circles along it: wide over the water and its banks, and where
 *  it comes down among the houses no wider than its ramp needs. */
export function alongBridge({ pos, turn, grow }: Stand, sizeFt: number): { pos: XY; r: number }[] {
  const foot = 45 * grow, half = (sizeFt / 2) * grow - foot, n = Math.ceil(half / 120);
  return Array.from({ length: 2 * n + 1 }, (_, k) => {
    const along = ((k / n - 1) * half) / FEET_PER_MILE, end = Math.min(k, 2 * n - k);
    return { pos: [pos[0] + along * Math.cos(turn), pos[1] + along * Math.sin(turn)], r: end ? end < 4 ? 95 * grow : 260 : foot };
  });
}
/** What a plan has to know of the ground, in plain numbers, so that it can be drawn up in a worker. Feet from the town's centre. */
export interface Site {
  roads: number[]; arms?: Arm[]; shore?: Setting['shore']; /** The coast is too coarse here to say where the land ends: build anyway. */ drowned: boolean;
  rivers: Stretch[]; clear: Clear[];
  /** The shores of lakes that reach into the town, as they are recorded: the ground may still be too coarse to show a small one. */
  lakes?: P2[][];
  /** Which way the near bank of its river lies, and how far off the river's middle is, if the far side stays country. */
  bank?: [x: number, z: number, far: number];
  /** `n` by `n` samples of the ground from -half to half: 1 for water, 2 for farmland. */
  /** For a square of open country. */
  country?: Country;
  /** For the docks and ships of a harbour: nothing else counts then. */
  port?: Harbour;
  half: number; n: number; ground: Uint8Array;
  /** Some trees that grow round here, as numbers of SPECIES in src/trees. */
  trees: Uint8Array;
}
const WATER = 1, BIOME = 2; // above that stands the kind of land
/** Samples along a side at most. Ground tiles hold one about every 700 feet at best. */
const MOST = 200;

/** Kinds of tree in one town, the most common ones. Each takes four draw calls. */
const KINDS = 4;
const woods = new WeakMap<object, Woods>();
/** Kinds of tree as the woods near a place would have them. Its fields and streets count as woodland: what was there before. */
function treesRound({ world: { regions = [], ...world }, terrain }: Ctx, [x, y]: XY, R: number): Uint8Array {
  const key = regions.length ? regions : world.places ?? regions, grows = woods.get(key) ?? woods.set(key, woodsOf(regions)).get(key)!, reach = Math.max(1, R / FEET_PER_MILE);
  const all = Uint8Array.from({ length: SAMPLES }, (_, i) => {
    const r = reach * Math.sqrt((i + 0.5) / SAMPLES), a = i * 2.4, p: XY = [x + r * Math.cos(a), y + r * Math.sin(a)], biome = coverAt(terrain, p)?.biome;
    return grows(p, biome === undefined || biome === Biome.Steppe ? Biome.Forest : biome, terrain.elevFt(p), (i * 0.618 + 0.31) % 1);
  }), often = new Map<number, number>();
  for (const k of all) often.set(k, (often.get(k) ?? 0) + 1);
  const usual = new Set([...often].sort((a, b) => b[1] - a[1]).slice(0, KINDS).map(([k]) => k));
  return all.filter((k) => usual.has(k));
}
/** Lakes within so many feet of a place, in feet from it. */
function lakesNear({ world: { regions = [], meta: { xMin, xMax } } }: Ctx, pos: XY, reach: number): P2[][] {
  const lap = xMax - xMin;
  return regions.filter((r) => r.type === 'lake').flatMap((r) => r.rings).flatMap((ring) => {
    const shift = Math.round((ring[0][0] - pos[0]) / lap) * lap, pts = ring.map(([x, y]): P2 => [(x - shift - pos[0]) * FEET_PER_MILE, (pos[1] - y) * FEET_PER_MILE]), xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    return Math.min(...xs) < reach && Math.max(...xs) > -reach && Math.min(...zs) < reach && Math.max(...zs) > -reach ? [pts] : [];
  });
}
/** Is a point inside a ring? */
export function within(ring: readonly P2[], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside; }
  return inside;
}
/** `clear` holds circles kept for landmark models, in feet from the place. `shift` is where the town is centred, in
 *  feet from there too. `both`: the city has a quarter on the other bank as well.
 *  `middle`: where a town with terraces is centred, in miles, as its ground is cut already. */
export function* survey(ctx: Ctx, pos: XY, R: number, clear: Clear[], fixed: boolean, both = false, middle?: XY): Generator<void, { site: Site; shift: [number, number] }> {
  const { near, wet, shift: found, best, bank } = yield* standing(ctx, pos, R, fixed), world = worldFrom(pos), shift: [number, number] = middle ? [(middle[0] - pos[0]) * FEET_PER_MILE, (pos[1] - middle[1]) * FEET_PER_MILE] : found;
  const [ox, oz] = shift, drowned = best > 0.8;
  let shore: Setting['shore'];
  for (let k = 0; k < 24; k++) {
    for (let r = R * 0.1; r < R * 1.4; r += R * 0.06) {
      const a = (k / 24) * 2 * Math.PI;
      if (shore && r >= shore.distance) break;
      if (wet(ox + r * Math.cos(a), oz + r * Math.sin(a))) { shore = { angle: a, distance: r }; break; }
    }
    yield;
  }
  // As far as any plan reaches.
  const half = R * 1.4 + Math.min(R * 2.5, 9000) + 1200, n = Math.min(MOST, Math.ceil(half / 50)), ground = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      ground[j * n + i] = isWet(ctx.terrain, world(ox + ((i + 0.5) / n * 2 - 1) * half, oz + ((j + 0.5) / n * 2 - 1) * half)) ? WATER : 0;
    }
    yield;
  }
  const moved = near.map((s) => ({ ...s, ax: s.ax - ox, bx: s.bx - ox, az: s.az - oz, bz: s.bz - oz }));
  return { shift, site: { ...(bank && !both && { bank }), roads: roadsOut(moved, R), arms: armsOf(moved, R, R * 1.1 + 900), shore: drowned ? undefined : shore, drowned, rivers: moved.filter((s) => s.type === 'river'), lakes: lakesNear(ctx, pos, R * 1.5).map((l) => l.map(([x, z]): P2 => [x - ox, z - oz])), clear: clear.map((c) => ({ ...c, x: c.x - ox, z: c.z - oz })), half, n, ground, trees: treesRound(ctx, world(ox, oz), R) } };
}
/** A harbour is laid out already. */
export function* surveyPort(port: Harbour): Generator<void, { site: Site; shift: [number, number] }> {
  return { shift: [0, 0], site: { port, roads: [], drowned: false, rivers: [], clear: [], half: 1, n: 1, ground: new Uint8Array(1), trees: new Uint8Array(0) } };
}
/** Spots all over a town of radius R, each with whether it was water when its ground was looked at, to tell later if the coast has sharpened since. */
export interface Shores { at: [number, number][]; wet: boolean[] }
const SPOTS = 72;
export function shoresOf({ half, n, ground }: Pick<Site, 'half' | 'n' | 'ground'>, R: number): Shores {
  const at: [number, number][] = [], wet: boolean[] = [], cell = (v: number) => Math.min(n - 1, Math.max(0, Math.floor((v / half + 1) / 2 * n))), mid = (i: number) => ((i + 0.5) / n * 2 - 1) * half;
  for (let k = 0; k < SPOTS; k++) { const r = R * 1.3 * Math.sqrt((k + 0.5) / SPOTS), i = cell(r * Math.cos(k * 2.4)), j = cell(r * Math.sin(k * 2.4)); at.push([mid(i), mid(j)]); wet.push((ground[j * n + i] & WATER) !== 0); }
  return { at, wet };
}
/** The share of those spots that have turned from land to water or back. */
export const shoresMoved = (t: Terrain, pos: XY, { at, wet }: Shores) => at.reduce((a, [x, z], i) => a + +(isWet(t, [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE]) !== wet[i]), 0) / at.length;
/** Which of `n` by `n` points of a square are water now. The ground is often finer than when its town was laid out. */
export function wetNow(t: Terrain, pos: XY, { x, z, half }: { x: number; z: number; half: number }, n: number): Uint8Array {
  const out = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] = +isWet(t, [pos[0] + (x + ((i + 0.5) / n * 2 - 1) * half) / FEET_PER_MILE, pos[1] - (z + ((j + 0.5) / n * 2 - 1) * half) / FEET_PER_MILE]);
  return out;
}

/** The ground of a square of open country round `pos`. `filled`: a landmark lays its own ground or water there. */
export function* surveyCountry(ctx: Ctx, pos: XY, level: number, once: boolean, near: Neighbour[], clear: Clear[], filled: (p: XY) => boolean, steads: Stead[]): Generator<void, { site: Site; shift: [number, number] }> {
  const lines = linesNear(ctx, pos, COUNTRY * 0.75), { clearings = [], meta: { xMin, xMax } } = ctx.world, lap = xMax - xMin, half = COUNTRY / 2, n = 80, ground = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const p: XY = [pos[0] + (((i + 0.5) / n) * 2 - 1) * half / FEET_PER_MILE, pos[1] - (((j + 0.5) / n) * 2 - 1) * half / FEET_PER_MILE], biome = coverAt(ctx.terrain, p)?.biome ?? Biome.Grassland;
      ground[j * n + i] = (isWet(ctx.terrain, p) || filled(p) ? WATER : 0) | (biome * BIOME);
    }
    yield;
  }
  return { shift: [0, 0], site: { roads: [], drowned: false, rivers: lines.filter((s) => s.type === 'river'), clear, half, n, ground, country: { level, once, fields: clearings.map(([x, y, r]) => ({ x: (x - pos[0] - Math.round((x - pos[0]) / lap) * lap) * FEET_PER_MILE, z: (pos[1] - y) * FEET_PER_MILE, r: r * FEET_PER_MILE })).filter((f) => Math.hypot(f.x, f.z) < COUNTRY), lines: lines.filter((s) => s.type === 'road' || s.type === 'river'), near, steads: steads.map((s) => ({ kind: s.kind, x: (s.x - pos[0]) * FEET_PER_MILE, z: (pos[1] - s.y) * FEET_PER_MILE, R: s.built * FEET_PER_MILE, turn: -s.turn })) }, trees: treesRound(ctx, pos, half) } };
}

export function settingOf({ bank, roads, arms, shore, drowned, rivers, lakes = [], clear, half, n, ground, trees }: Site): Setting & { biome(x: number, z: number): number } {
  const near = rivers.filter((s) => distance(s, 0, 0) < s.half + half * 1.5), cell = (v: number) => Math.min(n - 1, Math.max(0, Math.floor((v / half + 1) / 2 * n)));
  const is = (x: number, z: number, what: number) => (ground[cell(z) * n + cell(x)] & what) !== 0;
  return {
    roads, arms, shore, trees: named(trees),
    blocked: (x, z) => (bank !== undefined && x * bank[0] + z * bank[1] < -bank[2]) || clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.r) || (!drowned && (inRiver(near, x, z) || is(x, z, WATER) || lakes.some((l) => within(l, x, z)))),
    biome: (x, z) => Math.floor(ground[cell(z) * n + cell(x)] / BIOME),
  };
}
