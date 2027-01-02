// Roads, streets, paths and the trodden or grassy ground of towns, as plain shapes. Pure, as the worker that draws up
// towns makes them too. waypaint.ts has the ground's shader draw them.
import { FEET_PER_MILE, type XY } from '../contracts';

/** What people have made of the ground, and the small water in and round their homes. Later ones lie over earlier ones,
 *  unless `over` says otherwise. */
export const enum Way {
  Grass, Trodden, Water, Dirt, Paved,
  /** Yards side by side behind a row of houses: see plotsOf. They lie with the trodden ground. */ Plots,
  /** What share of a wide piece of town is green, for the eye that is too far off to see its yards: see greenOf. */ Green,
}
/** Numbers in a shape: both ends of its middle line, in feet east and south of the sheet's place; half its width; its code. */
export const SHAPE = 6;
/** A hole in the ground, such as a moat: nothing of the land is drawn there, and whoever digs it builds what is inside. It lies over everything. */
export const PIT = 6 * 16;
/** What `Filled.shapes` calls one, in place of its way. */
export const HOLE = 7;
/** `square` ends stop at the line's ends, others are round. What is `over` lies over every road. */
export const codeOf = (way: Way, { square = false, over = false, stone = 0 } = {}) => (over ? 5 : way) * 16 + (square ? 8 : 0) + way + (way === Way.Paved ? stone / TOLD : 0);

/** The kinds of paving, as src/kits/streets/paving.ts describes them. The shader knows each by its number. */
export const COURSES = ['cobble', 'pebble', 'fist', 'sett', 'lattice', 'brick', 'flag', 'block', 'broad'] as const;
export type Course = (typeof COURSES)[number];
/** What its stones are cut from, where how light they are doesn't say it. */
export const enum Cut { Gray, White, Yellow }
/** What lies along a street's stones: nothing, kerbs, a drain down the middle. `Field` is for a square: its courses go by the town's middle and not by its own, so that pieces of one floor fit. */
export const enum Rim { None, Kerb, Drain, Field }
/** Paving as one whole number below 65,536, for `stone` in codeOf. `light` is 0 to 1, and `wear` runs from 0, new, to 1, broken. 0 stands for stones of which nothing is known. */
export const paving = ({ light, kind, wear = 0, cut = Cut.Gray, rim = Rim.None }: { light: number; kind: Course; wear?: number; cut?: Cut; rim?: Rim }) =>
  Math.min(63, Math.max(1, Math.round(light * 64))) * 1024 + COURSES.indexOf(kind) * 64 + Math.min(3, Math.round(wear * 3.4)) * 16 + cut * 4 + rim;
/** By this a paving is divided to go into a code. It stays under a half, or it would count as the next kind of way. */
export const TOLD = 131072;
/** The same paving as the floor of a square: no kerbs. Small stones would be lost on a great one. */
export const asField = (stone: number, across: number) => (stone ? (stone & ~3 & (across > 260 ? ~(15 * 64) : ~0)) + (across > 260 ? COURSES.indexOf('block') * 64 : 0) + Rim.Field : 0);

/** What grows in a garden: grass, one of four beds, bare earth, or ashes. */
export const enum Grows { Grass, Crops, Greens, Herbs, Roots, Bare, Ash }
/** Added to the code of trodden ground: it has garden beds wherever nothing else lies. */
export const BEDDED = 0.25;
/** Added to the code of trodden ground that is there only so that no beds are. */
export const SWEPT = 1 / 16;
export const isBedded = (code: number) => code < PIT && Math.floor(code % 8) === Way.Trodden && code % 1 > 0.1;
/** Yards along a line, each with something of its own growing in it. `own` is 0 to 1. None at all: it all burned. */
export const plotsOf = (count: number, own: number) => Way.Trodden * 16 + 8 + Way.Plots + (Math.min(31, count) * 256 + Math.min(255, Math.floor(own * 256))) / 16384;
/** What grows in the nth yard: grass below LAWN, then beds, and bare earth from BARE. The ground's shader does the same sum. */
export const growsIn = (own: number, nth: number) => ((Math.min(255, Math.floor(own * 256)) * 37 + nth * 101 + nth * nth * 29) % 251) / 251;
export const LAWN = 0.55, BARE = 0.8;
export const greenOf = (share: number) => Way.Trodden * 16 + 8 + Way.Green + Math.min(0.98, share) / 2;

export interface Sheet {
  pos: XY;
  /** Miles from there to the farthest shape. */
  reach: number;
  /** The shapes, or how to make them when somebody comes near. */
  shapes: Float32Array | (() => Float32Array);
}

/** Cells along a side of a window. */
export const N = 128;
/** `cell` in feet. Only shapes at least `least` feet wide are in it. `room` is for shapes, and `refs` for the lists of the
 *  cells: Seandar, the greatest city, fills two thirds of it. Edges soften as the eye goes up, so cells list what is within `fringe` feet. */
export const WINDOWS = [{ cell: 256, least: 0, fringe: 16, room: 140_000, refs: 500_000 }, { cell: 2048, least: 50, fringe: 90, room: 12_000, refs: 24_000 }] as const;
/** In `Filled.lists`, where the lists begin. Before them stand two numbers a cell: where its own begins, and how long it is. */
export const LISTS = N * N * 2;
/** Numbers a shape in `Filled.shapes`: its ends, half its width in miles, its way, and where its paving starts, in feet along it and across.
 *  AHEAD is added to those two, and then their signs say: has it square ends, and is it also in the far window? */
export const MADE = 8;
export const AHEAD = 65536;
/** Miles over which narrow ways give out. Country roads come in as lines before that: see roads/index.ts. */
export const GONE = [1.9, 2.25] as const;
/** The most shapes in a cell that count. A phone would stall on more. */
export const MOST = 96;
const FT = 1 / FEET_PER_MILE;
export const sheets = new Set<Sheet>();
/** Goes up with every change. */
export const laid = { times: 0 };
/** Hands in a sheet. Gives back how to take it away. */
export function layWays(sheet: Sheet): () => void {
  sheets.add(sheet);
  laid.times++;
  return () => { if (sheets.delete(sheet)) laid.times++; };
}

// ---------- The windows ----------
export interface Filled { lists: Uint32Array; shapes: Float32Array; /** Shapes, and what the lists hold together. */ n: number; refs: number; /** The most in one cell, before any were left out. */ most: number }
/** Sorts shapes into the cells of a window whose north-west corner is `corner`. Pure, in small steps. */
export function* fill(out: Filled, corner: XY, window: (typeof WINDOWS)[number], from: Iterable<Sheet>, lap: number): Generator<void, void> {
  const { cell, least, fringe, room, refs } = window, side = N * cell, found: number[][] = [[], [], [], [], [], [], []], put = 8;
  let seen = 0;
  for (const s of from) {
    let east = s.pos[0] - corner[0];
    east -= Math.round((east - side * FT / 2) / lap) * lap;
    const x0 = east * FEET_PER_MILE, z0 = (corner[1] - s.pos[1]) * FEET_PER_MILE, far = s.reach * FEET_PER_MILE + fringe;
    if (x0 < -far || z0 < -far || x0 > side + far || z0 > side + far) continue;
    const list = typeof s.shapes === 'function' ? (s.shapes = s.shapes()) : s.shapes;
    for (let i = 0, run = 0; i < list.length; i += SHAPE) {
      if (++seen % 2000 === 0) yield;
      // The next stretch of a street goes on with the courses of the last one. A floor's go by the sheet's middle.
      const on = i > 0 && list[i] === list[i - 4] && list[i + 1] === list[i - 3] && list[i + 5] === list[i - 1];
      run = on ? run + Math.hypot(list[i - 4] - list[i - 6], list[i - 3] - list[i - 5]) : 0;
      const half = list[i + 4], r = half + fringe;
      if (half * 2 < least || (least && isNear(list[i + 5]))) continue;
      const ax = x0 + list[i], az = z0 + list[i + 1], bx = x0 + list[i + 2], bz = z0 + list[i + 3];
      if (Math.max(ax, bx) < -r || Math.max(az, bz) < -r || Math.min(ax, bx) > side + r || Math.min(az, bz) > side + r) continue;
      found[list[i + 5] >> 4].push(ax, az, bx, bz, half, list[i + 5], ...(isPaved(list[i + 5]) ? startOf(list, i, run) : NOWHERE));
    }
  }
  // Should there ever be too many, the lowest go.
  const all = new Float64Array(Math.min(room * put, found.reduce((n, f) => n + f.length, 0)));
  for (let k = found.length - 1, end = all.length; k >= 0 && end > 0; end -= found[k--].length) {
    yield;
    all.set(found[k].length > end ? found[k].slice(-end) : found[k], Math.max(0, end - found[k].length));
  }
  const count = new Uint32Array(N * N + 1);
  const into = function* (visit: (cell: number, shape: number) => void): Generator<void, void> {
    for (let i = 0, done = 0; i < all.length; i += put) {
      const ax = all[i], az = all[i + 1], bx = all[i + 2], bz = all[i + 3], half = all[i + 4], r = half * ((all[i + 5] & 8) ? Math.SQRT2 : 1) + fringe, dx = bx - ax, dz = bz - az, len = dx * dx + dz * dz || 1;
      const at = (v: number) => Math.min(N - 1, Math.max(0, Math.floor(v / cell)));
      for (let k = at(Math.min(az, bz) - r); k <= at(Math.max(az, bz) + r); k++) for (let j = at(Math.min(ax, bx) - r); j <= at(Math.max(ax, bx) + r); j++) {
        if (++done % 4000 === 0) yield;
        const x = (j + 0.5) * cell - ax, z = (k + 0.5) * cell - az, t = Math.min(1, Math.max(0, (x * dx + z * dz) / len));
        if (Math.hypot(x - t * dx, z - t * dz) < r + cell * Math.SQRT1_2) visit(k * N + j, i);
      }
    }
  };
  yield* into((c) => { count[c + 1]++; });
  const full = count.slice(1);
  out.most = 0;
  for (let c = 0; c < N * N; c++) {
    const n = Math.min(MOST, count[c + 1], refs - count[c]);
    out.most = Math.max(out.most, count[c + 1]);
    out.lists[c * 2] = LISTS + count[c]; out.lists[c * 2 + 1] = n;
    count[c + 1] = count[c] + n;
  }
  out.refs = count[N * N]; out.n = all.length / put;
  const next = new Int32Array(N * N);
  for (let c = 0; c < N * N; c++) next[c] = out.lists[c * 2 + 1] - full[c]; // below 0: too many, and the lowest go
  yield* into((c, i) => {
    const k = next[c]++;
    if (k < 0) return;
    out.lists[out.lists[c * 2] + k] = i / put;
  });
  for (let i = 0, o = 0; i < all.length; i += put, o += MADE) {
    if (o % (4000 * MADE) === 0) yield;
    for (let k = 0; k < 5; k++) out.shapes[o + k] = all[i + k] * FT;
    out.shapes[o + 5] = all[i + 5] >= PIT ? HOLE : all[i + 5] % 8; out.shapes[o + 6] = (AHEAD + all[i + 6]) * (all[i + 5] & 8 ? 1 : -1); out.shapes[o + 7] = (AHEAD + all[i + 7]) * (all[i + 4] * 2 >= WINDOWS[1].least && !isNear(all[i + 5]) ? 1 : -1);
  }
}
const isPaved = (code: number) => code < PIT && Math.floor(code % 8) === Way.Paved, NOWHERE = [0, 0] as const;
/** Where the courses of a shape start, in feet along it and across. */
function startOf(list: ArrayLike<number>, i: number, run: number): readonly [number, number] {
  if (!(list[i + 5] & 8) && Math.round((list[i + 5] % 1) * TOLD) % 4 !== Rim.Field) return [run, 0];
  // Pieces that lie the same way must agree to an inch a mile from the middle, so the way they lie is rounded.
  const turn = Math.round(Math.atan2(list[i + 3] - list[i + 1], list[i + 2] - list[i]) * 1000) / 1000, c = Math.cos(turn), s = Math.sin(turn);
  return [list[i] * c + list[i + 1] * s, list[i] * s - list[i + 1] * c];
}
/** Yards, and ground swept of beds, are only there for an eye close by. */
const isNear = (code: number) => code < PIT && (Math.floor(code % 8) === Way.Plots || (Math.floor(code % 8) === Way.Trodden && code % 1 > 0 && !isBedded(code)));
/** Room for what `fill` makes. */
export const emptied = (window: (typeof WINDOWS)[number]): Filled => ({ lists: new Uint32Array(LISTS + window.refs), shapes: new Float32Array(window.room * MADE), n: 0, refs: 0, most: 0 });
/** A curve as few stretches as keep within half a foot of it. `pts` are close together. */
export function thinned(pts: readonly XY[], width: number, code: number, into: number[], stray = 0.5) {
  for (let a = 0; a < pts.length - 1;) {
    let b = a + 1;
    const fits = (to: number) => {
      const [ax, az] = pts[a], dx = pts[to][0] - ax, dz = pts[to][1] - az, len = Math.hypot(dx, dz) || 1;
      for (let i = a + 1; i < to; i++) if (Math.abs((pts[i][0] - ax) * dz - (pts[i][1] - az) * dx) / len > stray) return false;
      return true;
    };
    while (b + 1 < pts.length && b - a < 64 && fits(b + 1)) b++;
    into.push(...pts[a], ...pts[b], width / 2, code);
    a = b;
  }
}
/** A smooth line through points, with one every `step` feet or so, for ways given by a few bends. */
export function rounded(pts: readonly XY[], step = 12): XY[] {
  if (pts.length < 3) return [...pts];
  const out: XY[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = Math.max(1, Math.round(len / step));
    // Directions are weighted to the shorter side, so that uneven spacing makes no loops.
    const lean = (k: number): XY => {
      const p = pts[Math.max(0, k - 1)], q = pts[k], r = pts[Math.min(pts.length - 1, k + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]), e = Math.hypot(r[0] - q[0], r[1] - q[1]), w = !d ? 0 : !e ? 1 : e / (d + e);
      return [0, 1].map((j) => (d ? ((q[j] - p[j]) / d) * w : 0) + (e ? ((r[j] - q[j]) / e) * (1 - w) : 0)) as unknown as XY;
    };
    const u = lean(i - 1), v = lean(i);
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, at = (j: 0 | 1) => (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * len * u[j] + (3 * t2 - 2 * t3) * b[j] + (t3 - t2) * len * v[j];
      out.push([at(0), at(1)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
