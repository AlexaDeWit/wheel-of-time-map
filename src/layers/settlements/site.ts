// Reads the ground round one town: the roads that reach it, and the water it can't build on.
import { Biome, FEET_PER_MILE, type Ctx, type Harbour, type Line, type Terrain, type XY } from '../../contracts';
import { COUNTRY } from './basics';
import type { Country, Neighbour } from './country';
import type { Arm, Setting } from './plan';
import type { Stead } from '../../farmland/tilth';
import { named, SAMPLES } from './trees';
import { Course } from '../water/course';
import type { P2 } from './basics';
import { woodsOf, type Woods } from '../../trees/woods';

/** Null too where a test's terrain has no such thing. */
export const coverAt = (t: Partial<Terrain>, p: XY) => t.cover?.(p) ?? null;
export function isWet(t: Terrain, p: XY): boolean {
  const c = coverAt(t, p);
  return c ? c.biome === Biome.Ocean || c.biome === Biome.Shallows || c.biome === Biome.Lake : t.elevFt(p) <= 0.5;
}

/** Stretches of line near a town, in feet from its centre: x east, z south. */
export interface Stretch { type: Line['type']; ax: number; az: number; bx: number; bz: number; half: number }

/** Points `from` to `to` of a line, and the box they fill with their width: its middle and half its sides, in miles. */
interface Run { line: Line; from: number; to: number; x: number; y: number; wide: number; high: number }
const runs = new WeakMap<readonly Line[], Run[]>(), RUN = 24;
/** All roads and rivers in short runs, so that the few near a town are found at once. Made the first time. */
function runsOf(lines: readonly Line[]): Run[] {
  let out = runs.get(lines);
  if (out) return out;
  runs.set(lines, (out = []));
  for (const line of lines) if (line.type === 'road' || line.type === 'river') for (let from = 0; from < line.points.length - 1; from += RUN) {
    const to = Math.min(line.points.length - 1, from + RUN);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, half = 0;
    for (let i = from; i <= to; i++) { const [x, y, , w] = line.points[i]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); half = Math.max(half, w / 2); }
    out.push({ line, from, to, x: (x0 + x1) / 2, y: (y0 + y1) / 2, wide: (x1 - x0) / 2 + half, high: (y1 - y0) / 2 + half });
  }
  return out;
}
const courses = new WeakMap<Line, Course>();
/** The line as the map draws it, which bends between its points. */
const courseOf = (l: Line, { terrain, world: { meta } }: Ctx) => courses.get(l) ?? courses.set(l, new Course(l, meta.xMax - meta.xMin, terrain)).get(l)!;
/** Feet between the points of a road near a town. */
const BEND = 90;
/** Finds the runs ahead of time. */
export const readLines = (ctx: Ctx) => { runsOf(ctx.world.lines); };

export function linesNear(ctx: Ctx, pos: XY, reachFt: number): Stretch[] {
  const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin, reach = reachFt / FEET_PER_MILE, out: Stretch[] = [];
  for (const { line: l, from, to, x, y, wide, high } of runsOf(ctx.world.lines)) {
    const off = x - pos[0];
    if (Math.abs(y - pos[1]) > reach + high || (wide < lap / 4 && Math.abs(off - Math.round(off / lap) * lap) > reach + wide)) continue;
    const near = (p: Line['points'][number]): [number, number] => { const dx = p[0] - pos[0]; return [dx - Math.round(dx / lap) * lap, pos[1] - p[1]]; };
    for (let i = from + 1; i <= to; i++) {
      const [ax, az] = near(l.points[i - 1]), [bx, bz] = near(l.points[i]), half = l.points[i][3] / 2, r = reach + half;
      if (Math.min(ax, bx) > r || Math.max(ax, bx) < -r || Math.min(az, bz) > r || Math.max(az, bz) < -r || Math.abs(bx - ax) > lap / 2) continue;
      const put = (ax: number, az: number, bx: number, bz: number) => out.push({ type: l.type, ax: ax * FEET_PER_MILE, az: az * FEET_PER_MILE, bx: bx * FEET_PER_MILE, bz: bz * FEET_PER_MILE, half: half * FEET_PER_MILE });
      const course = l.type === 'road' ? courseOf(l, ctx) : null, span = course?.between(i);
      if (!span) { put(ax, az, bx, bz); continue; }
      const n = Math.min(400, Math.max(1, Math.ceil(((span[1] - span[0]) * FEET_PER_MILE) / BEND)));
      for (let k = 1, last = [ax, az]; k <= n; k++) {
        const p = course!.place(span[0] + ((span[1] - span[0]) * k) / n), dx = p.x - pos[0], to = k === n ? [bx, bz] : [dx - Math.round(dx / lap) * lap, pos[1] - p.y];
        if (Math.hypot((last[0] + to[0]) / 2, (last[1] + to[1]) / 2) < r + 0.1) put(last[0], last[1], to[0], to[1]);
        last = to;
      }
    }
  }
  return out;
}

export function distance(s: Stretch, x: number, z: number): number {
  const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.min(1, Math.max(0, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
}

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

/** How far a great city's middle is from its river bank, in its own radii. Walls may touch the bank. */
const BANK = 0.9;
export interface Clear { x: number; z: number; r: number }
/** What a plan has to know of the ground, in plain numbers, so that it can be drawn up in a worker. Feet from the town's centre. */
export interface Site {
  roads: number[]; arms?: Arm[]; shore?: Setting['shore']; /** The coast is too coarse here to say where the land ends: build anyway. */ drowned: boolean;
  rivers: Stretch[]; clear: Clear[];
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
/** `clear` holds circles kept for landmark models, in feet from the place. `shift` is where the town is centred, in
 *  feet from there too. `both`: the city has a quarter on the other bank as well. */
export function* survey(ctx: Ctx, pos: XY, R: number, clear: Clear[], fixed: boolean, both = false): Generator<void, { site: Site; shift: [number, number] }> {
  const near = linesNear(ctx, pos, R * 4 + 9000), rivers = near.filter((s) => s.type === 'river');
  yield;
  const world = (x: number, z: number): XY => [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE];
  const wet = (x: number, z: number) => inRiver(rivers, x, z) || isWet(ctx.terrain, world(x, z));
  const share = (ox: number, oz: number) => {
    let n = 0;
    for (let i = 0; i < 40; i++) { const r = R * Math.sqrt((i + 0.5) / 40), a = i * 2.4; if (wet(ox + r * Math.cos(a), oz + r * Math.sin(a))) n++; }
    return n / 40;
  };
  // A place recorded on a river or a coast is moved to its nearer bank when most of it would be under water.
  let shift: [number, number] = [0, 0], best = share(0, 0);
  if (!fixed && best > 0.3) for (const d of [0.5, 1, 1.5, 2.2, 4]) {
    for (let k = 0; k < 16; k++) {
      const x = d * R * Math.cos((k / 16) * 2 * Math.PI), z = d * R * Math.sin((k / 16) * 2 * Math.PI), s = share(x, z);
      if (s < best - 0.05) { best = s; shift = [x, z]; }
      yield;
    }
    if (best < 0.25) break;
  }
  // And no great city straddles its river: it stands back until its edge is on the bank.
  let bank: [x: number, z: number, far: number] | null = null;
  if (!fixed && R > 2500) for (let k = 0; k < 4; k++) {
    let least = Infinity, over = 0, line = 0, ax = 0, az = 0;
    for (const s of rivers) {
      if (s.half < 75) continue; // streams may run through
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.min(1, Math.max(0, ((shift[0] - s.ax) * dx + (shift[1] - s.az) * dz) / (dx * dx + dz * dz || 1)));
      const x = shift[0] - s.ax - t * dx, z = shift[1] - s.az - t * dz, far = Math.hypot(x, z);
      if (far < least) { least = far; line = R * BANK + s.half; over = R * BANK + s.half - far; ax = x / (far || 1); az = z / (far || 1); }
    }
    if (over < 100) break;
    shift = [shift[0] + ax * over, shift[1] + az * over];
    bank = [ax, az, line];
  }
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
  return { shift, site: { ...(bank && !both && { bank }), roads: roadsOut(moved, R), arms: armsOf(moved, R, R * 1.1 + 900), shore: drowned ? undefined : shore, drowned, rivers: moved.filter((s) => s.type === 'river'), clear: clear.map((c) => ({ ...c, x: c.x - ox, z: c.z - oz })), half, n, ground, trees: treesRound(ctx, world(ox, oz), R) } };
}
/** A harbour is laid out already. */
export function* surveyPort(port: Harbour): Generator<void, { site: Site; shift: [number, number] }> {
  return { shift: [0, 0], site: { port, roads: [], drowned: false, rivers: [], clear: [], half: 1, n: 1, ground: new Uint8Array(1), trees: new Uint8Array(0) } };
}
/** Which of `n` by `n` points of a square are water now. The ground is often finer than when its town was laid out. */
export function wetNow(t: Terrain, pos: XY, { x, z, half }: { x: number; z: number; half: number }, n: number): Uint8Array {
  const out = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) out[j * n + i] = +isWet(t, [pos[0] + (x + ((i + 0.5) / n * 2 - 1) * half) / FEET_PER_MILE, pos[1] - (z + ((j + 0.5) / n * 2 - 1) * half) / FEET_PER_MILE]);
  return out;
}
const inRiver = (rivers: Stretch[], x: number, z: number) => rivers.some((s) => distance(s, x, z) < s.half + 35);

/** The ground of a square of open country round `pos`. `filled`: a landmark lays its own ground or water there. */
export function* surveyCountry(ctx: Ctx, pos: XY, level: number, once: boolean, near: Neighbour[], clear: Clear[], filled: (p: XY) => boolean, steads: Stead[]): Generator<void, { site: Site; shift: [number, number] }> {
  const lines = linesNear(ctx, pos, COUNTRY * 0.75), half = COUNTRY / 2, n = 80, ground = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const p: XY = [pos[0] + (((i + 0.5) / n) * 2 - 1) * half / FEET_PER_MILE, pos[1] - (((j + 0.5) / n) * 2 - 1) * half / FEET_PER_MILE], biome = coverAt(ctx.terrain, p)?.biome ?? Biome.Grassland;
      ground[j * n + i] = (isWet(ctx.terrain, p) || filled(p) ? WATER : 0) | (biome * BIOME);
    }
    yield;
  }
  return { shift: [0, 0], site: { roads: [], drowned: false, rivers: lines.filter((s) => s.type === 'river'), clear, half, n, ground, country: { level, once, lines: lines.filter((s) => s.type === 'road' || s.type === 'river'), near, steads: steads.map((s) => ({ kind: s.kind, x: (s.x - pos[0]) * FEET_PER_MILE, z: (pos[1] - s.y) * FEET_PER_MILE, R: s.built * FEET_PER_MILE, turn: -s.turn })) }, trees: treesRound(ctx, pos, half) } };
}

export function settingOf({ bank, roads, arms, shore, drowned, rivers, clear, half, n, ground, trees }: Site): Setting & { biome(x: number, z: number): number } {
  const near = rivers.filter((s) => distance(s, 0, 0) < s.half + half * 1.5), cell = (v: number) => Math.min(n - 1, Math.max(0, Math.floor((v / half + 1) / 2 * n)));
  const is = (x: number, z: number, what: number) => (ground[cell(z) * n + cell(x)] & what) !== 0;
  return {
    roads, arms, shore, trees: named(trees),
    blocked: (x, z) => (bank !== undefined && x * bank[0] + z * bank[1] < -bank[2]) || clear.some((c) => Math.hypot(x - c.x, z - c.z) < c.r) || (!drowned && (inRiver(near, x, z) || is(x, z, WATER))),
    biome: (x, z) => Math.floor(ground[cell(z) * n + cell(x)] / BIOME),
  };
}
