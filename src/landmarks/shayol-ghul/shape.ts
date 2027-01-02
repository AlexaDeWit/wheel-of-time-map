// The lie of the land round Shayol Ghul, as plain sums. x and z are miles from the peak, east and south; heights are in
// feet over the land around. The mountain as a whole is drawn in large steps, and two stretches of it over again in small
// ones: the slope with the path, and the pass.
import { FEET_PER_MILE as MILE } from '../../contracts';
import { noise, ridges, smooth, type Steps } from '../kit';

/** The land around, in feet above the sea. It lies between 900 and 1,800 there, and the valley's floor has to be over all of it. One number, and not
 *  what the ground says, so that the mountain and its parts always agree, also while finer ground is still coming in. */
export const FOOT = 1_420;
export const SUMMIT_FT = 26_000, REACH = 18 * MILE, MID = 8;
/** How much of a point's height belongs to the pass. */
const passing = (x: number) => smooth(12.3, 13.1, x) * smooth(16.3, 15.4, x);
/** The middle of the valley and then of the pass. The floor bends a little. */
export const bend = (x: number) => 0.55 * Math.sin(x * 0.5 + 1) * smooth(4, 7, x) + 0.07 * Math.sin(x * 4.3) * passing(x);
/** Half the width of the floor. In the pass fifty men can march abreast (AMoL 24). */
export const half = (x: number) => 0.014 + 0.48 * smooth(13.1, 12.3, x) + 1.9 * smooth(13, 9, x) * (0.8 + 0.4 * noise(x * 0.7, 3)) + 2.9 * smooth(15.5, 17, x);
/** The valley's floor. It climbs to the pass and goes down again behind it. */
const floorFt = (x: number, z: number) => 330 + 900 * smooth(11, 13.4, x) * smooth(17, 14.4, x) + 90 * noise(x * 2.1, z * 2.1);

/** Where the stream runs, as z: down the slope, past the forge, and away along the valley. */
export const stream = (x: number) => bend(x) * smooth(4.6, 6.5, x) + 0.03 * Math.sin(x * 9) + 0.5 * Math.sin(x * 1.3) * smooth(5.4, 7.5, x) - 0.35 * smooth(5.4, 7.5, x);

/** The forge, in feet: 100 to the south of the stream, on ground made level for it. */
export const FORGE = [4.95 * MILE, stream(4.95) * MILE + 104] as const;

/** The height at a point. `broad` leaves the pass a wide trough, for triangles too large to follow it. */
export function risesFt(X: number, Z: number, broad = false): number {
  const r = Math.hypot(X, Z), a = Math.atan2(Z, X), east = smooth(1.1, 0.35, Math.abs(a)), wide = 9 - 3.9 * east, pass = passing(X);
  const cone = Math.max(0, 1 - r / wide) ** 1.8;
  // Knife edges run down from the summit, and deep gashes between them.
  const teeth = Math.abs(((a * 5.5) / Math.PI + 0.5 * noise(X * 0.8, Z * 0.8) + 8) % 1 - 0.5) * 2;
  const peak = cone + ((ridges(X * 0.7 + 3, Z * 0.7, 5) - 0.6) * 0.34 + (teeth - 0.55) * 0.13) * smooth(0, 0.3, cone) * (1 - 0.7 * smooth(0.7, 1, cone));
  const side = Z - bend(X), off = Math.abs(side) - half(X) - (broad ? 0.17 * pass : 0), along = smooth(2.5, 5, X) * smooth(17.8, 15, X), north = side < 0 ? 1.25 : 1;
  const ridge = (2_500 + 7_000 * ridges(X * 0.55 + 7, Z * 0.55 + 20, 5)) * north, cliff = broad ? 0 : pass * (620 * smooth(-0.002, 0.045, off) + 260 * smooth(0.05, 0.13, off));
  const wall = along * (smooth(0, 1.7, off) * smooth(6.5, 1.9, off) * ridge + cliff), base = along * smooth(0.5, -0.1, off * (1 - pass)) * floorFt(X, Z);
  return Math.max(SUMMIT_FT * peak, wall + pass * base, base) - 300 * (1 - along);
}

// ---------- The two stretches drawn closely ----------
export interface Box { x0: number; x1: number; z0: number; z1: number }
export const SLOPE: Box = { x0: 3.35, x1: 6.1, z0: -1.05, z1: 0.7 };
/** Here z is counted from the middle of the pass. */
export const PASS: Box = { x0: 12.45, x1: 15.95, z0: -0.5, z1: 0.5 };
/** How far into a box a point is: 0 at its edge, 1 from a fifth of a mile on. */
const into = (b: Box, x: number, z: number) => smooth(0, 0.2, Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z));
/** What the whole mountain shows: it keeps under the two stretches. */
export const wholeFt = (x: number, z: number) => {
  const slope = into(SLOPE, x, z), pass = into(PASS, x, z - bend(x));
  const ft = risesFt(x, z);
  return ft - 230 * slope + (pass ? (risesFt(x, z, true) - 120 - ft) * pass : 0);
};

// ---------- The whole mountain's own triangles ----------
/** Rings and spokes of the whole mountain from close by. */
export const gridOf = (rich: boolean) => (rich ? [170, 240] : [60, 110]) as [rings: number, spokes: number];
const EAST = Math.PI / 2;
/** Where its rings and spokes meet, in feet: closer together towards the valley and its pass. `ring` and `turn` from 0 to 1. */
export function knot(ring: number, turn: number): [x: number, z: number] {
  const r = REACH * ring ** 1.2, u = turn * 2 * Math.PI, a = u - 0.6 * Math.sin(u - EAST);
  return [r * Math.sin(a), -r * Math.cos(a)];
}
/** How high those triangles lie at a point, in feet. They are large, so that is seldom what the sums say. */
export function drawnFt(x: number, z: number, rich: boolean): number {
  const [rings, spokes] = gridOf(rich), X = x * MILE, Z = z * MILE, a = Math.atan2(X, -Z);
  let u = a;
  for (let i = 0; i < 24; i++) u -= (u - 0.6 * Math.sin(u - EAST) - a) / (1 - 0.6 * Math.cos(u - EAST));
  const r = Math.floor((Math.hypot(X, Z) / REACH) ** (1 / 1.2) * rings), s = Math.floor((u / (2 * Math.PI)) * spokes);
  let best = -Infinity, ft = 0;
  // The chord of a ring lies inside it, so the point may be in the next ring.
  for (const ring of [r, r + 1]) for (const three of [[[0, 0], [0, 1], [1, 0]], [[0, 1], [1, 1], [1, 0]]]) {
    const [p, q, t] = three.map(([dr, ds]) => knot((ring + dr) / rings, (s + ds) / spokes)), area = (q[0] - p[0]) * (t[1] - p[1]) - (t[0] - p[0]) * (q[1] - p[1]);
    const v = ((X - p[0]) * (t[1] - p[1]) - (t[0] - p[0]) * (Z - p[1])) / area, w = ((q[0] - p[0]) * (Z - p[1]) - (X - p[0]) * (q[1] - p[1])) / area, least = Math.min(v, w, 1 - v - w);
    if (least > best) { best = least; const h = [p, q, t].map(([kx, kz]) => wholeFt(kx / MILE, kz / MILE)); ft = h[0] * (1 - v - w) + h[1] * v + h[2] * w; }
  }
  return ft;
}
/** What to add to the slope's sheet, so that its edges lie on those triangles and no step shows round it. */
export function meetFt(x: number, z: number, rich: boolean): number {
  const { x0, x1, z0, z1 } = SLOPE, ex = x - x0 < x1 - x ? x0 : x1, ez = z - z0 < z1 - z ? z0 : z1, wx = smooth(0.25, 0, Math.abs(x - ex)), wz = smooth(0.25, 0, Math.abs(z - ez));
  const gap = (X: number, Z: number) => drawnFt(X, Z, rich) - risesFt(X, Z);
  return (wx && wx * gap(ex, z)) + (wz && wz * gap(x, ez)) - (wx && wz && wx * wz * gap(ex, ez));
}

// ---------- The path ----------
/** Feet across, and the legs it climbs in. */
export const PATH_FT = 17;
const LEGS = 5, NORTH = -0.5, SOUTH = -0.335, FOOT_X = 4.64;
/** Where the path ends, before the cave: a flat place. Ours are its height, 600 feet over the valley, and every length here. */
export const LEDGE = { rise: 600, wide: 78, deep: 84 };
/** The face that the cave opens in: its height, and how many feet it leans back for each foot up. */
export const FACE = { tall: 58, lean: 0.25 };
export interface PathPoint { x: number; z: number; ft: number }
let trail: PathPoint[] | null = null;
/** From the foot of the slope to the cave. Each leg climbs as steeply as the others, and lies where the slope has that height. */
export function path(): readonly PathPoint[] {
  if (trail) return trail;
  const n = 260, base = risesFt(FOOT_X, SOUTH), pts: PathPoint[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, leg = t * LEGS, k = leg % 2, tri = k < 1 ? k : 2 - k, turn = tri * tri * (3 - 2 * tri) * 0.35 + tri * 0.65;
    const z = SOUTH + (NORTH - SOUTH) * turn + 0.006 * Math.sin(t * 31), ft = base + LEDGE.rise * (t + 0.006 * Math.sin(t * 47) * (1 - t) * 4);
    let lo = 3.7, hi = 4.9;
    for (let j = 0; j < 30; j++) { const mid = (lo + hi) / 2; if (risesFt(mid, z) > ft) lo = mid; else hi = mid; }
    pts.push({ x: lo, z, ft });
  }
  // The slope has steps that a path would go round more gently.
  const eased = pts.map((p, i) => { let x = 0, w = 0; for (let j = Math.max(0, i - 7); j <= Math.min(n, i + 7); j++) { const k = 8 - Math.abs(i - j); x += pts[j].x * k; w += k; } return { ...p, x: x / w }; });
  return (trail = eased);
}
/** The plane of the cave's mouth, which looks east, the middle of it, and how high the flat place before it lies. */
export function mouth(): PathPoint { const p = path()[path().length - 1]; return { x: p.x - LEDGE.deep / MILE, z: p.z, ft: p.ft }; }

/** The slope as it is drawn closely: crags, and what has been cut into them for the path. */
export function slopeFt(x: number, z: number): number {
  const plain = risesFt(x, z), high = smooth(430, 1_000, plain), m = mouth(), inner = into(SLOPE, x, z);
  let ft = plain + inner * (high * (150 * (ridges(x * 7.3, z * 7.3, 4) - 0.55) + 34 * (ridges(x * 31, z * 31, 3) - 0.5)) + (1 - high) * 9 * (noise(x * 26, z * 26) - 0.5));
  const yard = smooth(190, 84, Math.hypot((x * MILE - FORGE[0]) * 0.72, z * MILE - FORGE[1]));
  if (yard) ft += (risesFt(FORGE[0] / MILE, FORGE[1] / MILE) - ft) * yard;
  // The path's shelf.
  if (x > 4 && x < 4.85 && z > -0.62 && z < -0.22) {
    const pts = path();
    let best = Infinity, at = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
      if (d < best) { best = d; at = a.ft + (b.ft - a.ft) * t; }
    }
    const d = best * MILE;
    ft += (plain - ft) * 0.7 * smooth(330, 90, d); // no crags that would bar the way
    ft += (at - ft) * smooth(66, PATH_FT * 0.5 + 9, d);
  }
  // The flat place, and the steep face behind it that the cave opens in.
  const e = (x - m.x) * MILE, n = (z - m.z) * MILE;
  if (e >= 0) return ft + (m.ft + 1.2 * noise(x * 300, z * 300) * smooth(4, 16, e) - ft) * smooth(LEDGE.wide + 46, LEDGE.wide, Math.abs(n)) * smooth(LEDGE.deep + 60, LEDGE.deep + 4, e);
  const near = smooth(210, LEDGE.wide, Math.abs(n)), rough = smooth(12, 40, Math.abs(n)) + smooth(12, 60, -e);
  const brow = m.ft + Math.min(FACE.tall, -e / FACE.lean) + Math.max(0, -e - FACE.tall * FACE.lean) * 0.5 + 16 * (ridges(x * 60, z * 60, 3) - 0.5) * Math.min(1, rough) * smooth(0, 8, -e);
  return ft + (Math.max(-e > 400 ? ft : -Infinity, brow) - ft) * near * smooth(-900, -260, e);
}
/** The pass closely: ledges and rubble down its sides, and a floor one can walk on. */
export function passFt(x: number, z: number): number {
  const plain = risesFt(x, z), off = (Math.abs(z - bend(x)) - half(x)) * MILE, steep = smooth(6, 90, off);
  return plain + into(PASS, x, z - bend(x)) * (steep * (120 * (ridges(x * 9, z * 9, 4) - 0.55) + 46 * (ridges(x * 37, z * 37, 3) - 0.5)) + (1 - steep) * 3.5 * noise(x * 90, z * 90));
}

/** A piece of ground with rows and columns of its own, close together where much happens. x and z in feet. */
export class Sheet {
  readonly high: Float32Array;
  /** `lean`: how far the columns shift to the south there, in feet. */
  constructor(readonly xs: readonly number[], readonly zs: readonly number[], private readonly lean: (x: number) => number = () => 0) { this.high = new Float32Array(xs.length * zs.length); }
  *fill(ft: (x: number, z: number) => number): Steps<this> {
    const { xs, zs, high } = this, w = xs.length;
    for (let r = 0; r < zs.length; r++) for (let c = 0; c < w; c++) {
      high[r * w + c] = ft(xs[c] / MILE, (zs[r] + this.lean(xs[c])) / MILE);
      if (c % 24 === 23) yield;
    }
    return this;
  }
  point(r: number, c: number): [number, number] { return [this.xs[c], this.zs[r] + this.lean(this.xs[c])]; }
  /** The height of the very triangles that are drawn. The rows run from south to north. */
  at(x: number, z: number): number {
    const { xs, zs, high } = this, w = xs.length, south = z - this.lean(x);
    const c = Math.max(0, Math.min(w - 2, search(xs, x))), r = Math.max(0, Math.min(zs.length - 2, search(zs, south, -1)));
    const u = Math.min(1, Math.max(0, (x - xs[c]) / (xs[c + 1] - xs[c]))), v = Math.min(1, Math.max(0, (south - zs[r]) / (zs[r + 1] - zs[r])));
    const a = high[r * w + c], b = high[r * w + c + 1], d = high[(r + 1) * w + c], e = high[(r + 1) * w + c + 1];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  }
}
/** The last entry not past `v` in a list that only rises, or only falls with `way` -1. */
function search(list: readonly number[], v: number, way = 1): number {
  let lo = 0, hi = list.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (list[mid] * way <= v * way) lo = mid; else hi = mid - 1; }
  return lo;
}
/** Columns or rows from a to b in feet, `fine` apart between p and q, and further apart the further out. */
export function spaced(a: number, b: number, p: number, q: number, fine: number, grow: number, most: number): number[] {
  const out: number[] = [];
  for (let v = p, step = fine; v > a; v -= step, step = Math.min(most, step * grow)) out.unshift(v);
  out.shift();
  for (let v = p; v <= q; v += fine) out.push(v);
  for (let v = q + fine, step = fine * grow; v < b; v += step, step = Math.min(most, step * grow)) out.push(v);
  return [a, ...out.filter((v) => v > a + fine * 0.5 && v < b - fine * 0.5), b];
}
