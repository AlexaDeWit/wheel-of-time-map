// Finds what nothing holds up. Each shape falls apart into pieces that touch nobody else, and a piece is held if it reaches the
// ground or touches one that is. Plain sums, no graphics card. held.test.ts asks it of every model.
import { shape } from '../layers/settlements/shapes';
import type { Form, Placed } from './format';
import { formOf, modelled } from './shapes';

/** Feet. Two pieces nearer than this touch, near by and in the simple form, which is seen from so far off that half a foot is less than a pixel. */
export const TOUCH = 0.25, TOUCH_PLAIN = 0.6;
/** Feet above the ground at which something still stands on it. */
const GROUND = 0.15;
/** What is laid flat on the ground lies a little over it, so that the two don't flicker. */
const LAID = 0.55, FLAT = 0.15;

/** Triangles, nine numbers each, and the box round them. */
interface Piece { pos: Float32Array; box: Float64Array; /** The box round each triangle, once somebody asked. */ tris?: Float32Array }
export interface Afloat { /** Which of the parts it belongs to. */ part: number; /** Its box, in feet. */ box: readonly number[]; /** How far it is from what is held, in feet, if that is less than a foot. */ gap: number }

const boxOf = (pos: ArrayLike<number>, from = 0, to = pos.length): Float64Array => {
  const b = Float64Array.of(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity);
  for (let i = from; i < to; i++) { const k = i % 3, v = pos[i]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }
  return b;
};
const near = (a: ArrayLike<number>, b: ArrayLike<number>, reach: number) => a[0] - reach <= b[3] && b[0] - reach <= a[3] && a[1] - reach <= b[4] && b[1] - reach <= a[4] && a[2] - reach <= b[5] && b[2] - reach <= a[5];
const group = (n: number) => { const up = Int32Array.from({ length: n }, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; return { top, join: (a: number, b: number) => { up[top(a)] = top(b); } }; };

/** Triangles that share a corner hang together. */
function torn(pos: ArrayLike<number>): number[][] {
  const n = pos.length / 9, { top, join } = group(n), at = new Map<string, number>(), all = new Map<number, number[]>();
  for (let i = 0; i < n * 3; i++) { const key = `${Math.round(pos[i * 3] * 50)},${Math.round(pos[i * 3 + 1] * 50)},${Math.round(pos[i * 3 + 2] * 50)}`, t = Math.floor(i / 3), o = at.get(key); if (o === undefined) at.set(key, t); else join(t, o); }
  for (let t = 0; t < n; t++) { const r = top(t), list = all.get(r); if (list) list.push(t); else all.set(r, [t]); }
  return [...all.values()];
}

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], less = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Between two stretches of line, squared (Ericson, Real-Time Collision Detection, 5.1.9). */
function lines(p: number[], p2: number[], q: number[], q2: number[]): number {
  const d = less(p2, p), e = less(q2, q), r = less(p, q), a = dot(d, d), c = dot(e, e), f = dot(e, r), g = dot(d, r), b = dot(d, e), den = a * c - b * b;
  let s = den > 1e-9 ? clamp((b * f - g * c) / den) : 0, t = c > 1e-12 ? (b * s + f) / c : 0;
  if (t < 0) { t = 0; s = a > 1e-12 ? clamp(-g / a) : 0; } else if (t > 1) { t = 1; s = a > 1e-12 ? clamp((b - g) / a) : 0; }
  const x = [0, 1, 2].map((k) => p[k] + d[k] * s - q[k] - e[k] * t);
  return dot(x, x);
}
/** From a point to a triangle, squared, where the point lies over it. Its edges are left to lines(). */
function over(p: number[], a: number[], n: number[], nn: number, b: number[], c: number[]): number {
  const inside = [[a, b], [b, c], [c, a]].every(([u, v]) => dot(cross(less(v, u), less(p, u)), n) >= 0), h = dot(less(p, a), n);
  return inside ? (h * h) / nn : Infinity;
}
/** Whether the triangle at t lies wholly on one side of the plane of that at s, and farther off than `reach`. */
function aside(A: ArrayLike<number>, s: number, B: ArrayLike<number>, t: number, reach: number): boolean {
  const x = A[s], y = A[s + 1], z = A[s + 2], ax = A[s + 3] - x, ay = A[s + 4] - y, az = A[s + 5] - z, bx = A[s + 6] - x, by = A[s + 7] - y, bz = A[s + 8] - z;
  const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, far = reach * Math.sqrt(nx * nx + ny * ny + nz * nz);
  const p = (B[t] - x) * nx + (B[t + 1] - y) * ny + (B[t + 2] - z) * nz, q = (B[t + 3] - x) * nx + (B[t + 4] - y) * ny + (B[t + 5] - z) * nz, r = (B[t + 6] - x) * nx + (B[t + 7] - y) * ny + (B[t + 8] - z) * nz;
  return (p > far && q > far && r > far) || (p < -far && q < -far && r < -far);
}
/** How far apart two triangles are, if that is no more than `reach`. */
function apartBy(A: ArrayLike<number>, s: number, B: ArrayLike<number>, t: number, reach: number): number {
  if (aside(A, s, B, t, reach) || aside(B, t, A, s, reach)) return Infinity;
  const P = [0, 3, 6].map((k) => [A[s + k], A[s + k + 1], A[s + k + 2]]), Q = [0, 3, 6].map((k) => [B[t + k], B[t + k + 1], B[t + k + 2]]);
  let best = Infinity;
  for (const [X, Y] of [[P, Q], [Q, P]]) {
    const n = cross(less(Y[1], Y[0]), less(Y[2], Y[0])), nn = dot(n, n);
    if (nn < 1e-12) continue;
    for (const p of X) best = Math.min(best, over(p, Y[0], n, nn, Y[1], Y[2]));
    for (let i = 0; i < 3; i++) { // an edge that goes through it
      const a = X[i], b = X[(i + 1) % 3], ha = dot(less(a, Y[0]), n), hb = dot(less(b, Y[0]), n);
      if (ha * hb < 0) { const u = ha / (ha - hb); if (over(a.map((v, k) => v + (b[k] - v) * u), Y[0], n, nn, Y[1], Y[2]) < Infinity) return 0; }
    }
  }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) best = Math.min(best, lines(P[i], P[(i + 1) % 3], Q[j], Q[(j + 1) % 3]));
  return Math.sqrt(best);
}
const nearAt = (a: Float32Array, i: number, b: ArrayLike<number>, j: number, reach: number) => a[i] - reach <= b[j + 3] && b[j] - reach <= a[i + 3] && a[i + 1] - reach <= b[j + 4] && b[j + 1] - reach <= a[i + 4] && a[i + 2] - reach <= b[j + 5] && b[j + 2] - reach <= a[i + 5];
/** The triangles of a piece that come near another's box. */
function pick(of: Piece, by: Piece, reach: number): number[] {
  const n = of.pos.length / 9, out: number[] = [];
  if (!of.tris) { of.tris = new Float32Array(n * 6); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const u = of.pos[t * 9 + k], v = of.pos[t * 9 + 3 + k], w = of.pos[t * 9 + 6 + k]; of.tris[t * 6 + k] = Math.min(u, v, w); of.tris[t * 6 + 3 + k] = Math.max(u, v, w); } }
  for (let t = 0; t < n; t++) if (nearAt(of.tris, t * 6, by.box, 0, reach)) out.push(t);
  return out;
}
/** How near two pieces come, in feet, as soon as that is no more than `enough`. Infinity if it is more than `reach`. */
function between(a: Piece, b: Piece, reach: number, enough: number): number {
  if (!near(a.box, b.box, reach)) return Infinity;
  const A = pick(a, b, reach), B = A.length ? pick(b, a, reach) : [];
  let best = Infinity;
  for (const s of A) for (const t of B) if (nearAt(a.tris!, s * 6, b.tris!, t * 6, Math.min(reach, best))) { best = Math.min(best, apartBy(a.pos, s * 9, b.pos, t * 9, Math.min(reach, best))); if (best <= enough) return best; }
  return best <= reach ? best : Infinity;
}
/** Whether any of a piece's outermost corners is buried in another, as a flag's edge is in its staff. Counts the faces over the corner, a little aslant, so that no seam is hit. */
function within({ pos }: Piece, by: Piece): boolean {
  const ends = [0, 0, 0, 0, 0, 0]; // the corners farthest out on each side
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { if (pos[i + k] < pos[ends[k] + k]) ends[k] = i; if (pos[i + k] > pos[ends[k + 3] + k]) ends[k + 3] = i; }
  return [...new Set(ends)].some((i) => inside([pos[i], pos[i + 1], pos[i + 2]], by));
}
function inside(p: readonly number[], by: Piece): boolean {
  const { pos, box } = by, [px, py, pz] = p;
  if (p.some((v, k) => v < box[k] || v > box[k + 3])) return false;
  const slack = 0.014 * (box[4] - box[1]); let n = 0;
  for (let t = 0; t < pos.length; t += 9) {
    if (pos[t + 1] < py && pos[t + 4] < py && pos[t + 7] < py) continue;
    const x0 = pos[t] - px, x1 = pos[t + 3] - px, x2 = pos[t + 6] - px;
    if ((x0 > slack && x1 > slack && x2 > slack) || (x0 < -slack && x1 < -slack && x2 < -slack)) continue;
    const y0 = pos[t + 1] - py, y1 = pos[t + 4] - py, y2 = pos[t + 7] - py, ax = x0 - y0 * 0.0137, bx = x1 - y1 * 0.0137, cx = x2 - y2 * 0.0137, az = pos[t + 2] - pz - y0 * 0.0071, bz = pos[t + 5] - pz - y1 * 0.0071, cz = pos[t + 8] - pz - y2 * 0.0071;
    const a = bx * cz - bz * cx, b = cx * az - cz * ax, c = ax * bz - az * bx, sum = a + b + c;
    if (Math.abs(sum) > 1e-9 && a * sum >= 0 && b * sum >= 0 && c * sum >= 0 && (a * y0 + b * y1 + c * y2) / sum > 0) n += Math.sign(sum);
  }
  return n !== 0;
}

const known = new Map<string, Float32Array[]>();
/** A part's own pieces, one unit across. Whatever touches within the part is one piece already. */
function piecesOf(name: string, plain: boolean): Float32Array[] {
  const key = `${name}|${plain}`, touch = plain ? TOUCH_PLAIN : TOUCH;
  let out = known.get(key);
  if (out) return out;
  let pos: ArrayLike<number>, size: readonly number[] = [1, 1, 1];
  if (!name.includes(':')) pos = shape(name as Parameters<typeof shape>[0]).getAttribute('position').array;
  else { const form: Form = formOf(name), make = plain ? form.plain : form.fine; size = form.size; pos = make === 'bare' ? [] : modelled(make).pos; }
  const bits = torn(pos).map((list): Piece => { const p = new Float32Array(list.length * 9); list.forEach((t, i) => { for (let k = 0; k < 9; k++) p[i * 9 + k] = pos[t * 9 + k]; }); return { pos: p, box: boxOf(p) }; });
  const { top, join } = group(bits.length), whole = new Map<number, number[]>();
  if (name.includes(':')) for (let i = 0; i < bits.length; i++) for (let j = i + 1; j < bits.length; j++) if (top(i) !== top(j) && (between(bits[i], bits[j], touch, touch) <= touch || within(bits[i], bits[j]) || within(bits[j], bits[i]))) join(i, j);
  bits.forEach((b, i) => { const r = top(i), list = whole.get(r) ?? []; if (!list.length) whole.set(r, list); for (const v of b.pos) list.push(v); });
  out = [...whole.values()].map((list) => Float32Array.from(list, (v, i) => v / size[i % 3]));
  known.set(key, out);
  return out;
}

/** What floats among these parts. `firm`: what holds itself up. Whole trees stand by themselves, and what lies among their branches is held by them. */
export function afloat(parts: readonly Placed[], plain = false, firm?: RegExp): Afloat[] {
  const touch = plain ? TOUCH_PLAIN : TOUCH, trees = parts.filter((p) => p.shape.startsWith('tree-')).map((p) => [p.x - p.w / 2, p.up ?? 0, p.z - p.d / 2, p.x + p.w / 2, (p.up ?? 0) + p.h, p.z + p.d / 2]);
  const all: (Piece & { part: number })[] = [], held: number[] = [], is: boolean[] = [];
  parts.forEach((p, part) => {
    if (p.shape.startsWith('tree-')) return;
    const c = Math.cos(p.turn), s = Math.sin(p.turn), up = p.up ?? 0;
    for (const o of piecesOf(p.shape, plain)) {
      const pos = new Float32Array(o.length);
      for (let i = 0; i < o.length; i += 3) { const x = o[i] * p.w, z = o[i + 2] * p.d; pos[i] = p.x + x * c - z * s; pos[i + 1] = up + o[i + 1] * p.h; pos[i + 2] = p.z + x * s + z * c; }
      const box = boxOf(pos);
      all.push({ pos, box, part });
      if ((is[all.length - 1] = firm?.test(p.shape) || box[1] <= GROUND || (box[1] <= LAID && box[4] - box[1] <= FLAT) || trees.some((t) => near(t, box, 0)))) held.push(all.length - 1);
    }
  });
  // By squares of ground, and the few that cover many squares apart.
  const squares = new Map<number, number[]>(), great: number[] = [], on = (box: ArrayLike<number>, more: number) => [box[0] - more, box[2] - more, box[3] + more, box[5] + more].map((v) => Math.floor(v / 12));
  all.forEach(({ box }, i) => { const [x0, z0, x1, z1] = on(box, 0); if ((x1 - x0 + 1) * (z1 - z0 + 1) > 60) { great.push(i); return; } for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x * 65536 + z, list = squares.get(k); if (list) list.push(i); else squares.set(k, [i]); } });
  const last = new Int32Array(all.length).fill(-1); let asked = 0;
  /** The pieces whose boxes come within reach of it. */
  const round = (a: Piece, reach: number): number[] => {
    const [x0, z0, x1, z1] = on(a.box, reach), out: number[] = [], turn = asked++, add = (i: number) => { if (last[i] !== turn) { last[i] = turn; if (near(all[i].box, a.box, reach)) out.push(i); } };
    great.forEach(add);
    if ((x1 - x0) * (z1 - z0) > squares.size) all.forEach((_, i) => add(i)); else for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) squares.get(x * 65536 + z)?.forEach(add);
    return out;
  };
  for (let h = held.pop(); h !== undefined; h = held.pop()) for (const i of round(all[h], touch)) if (!is[i] && (between(all[h], all[i], touch, touch) <= touch || within(all[i], all[h]))) { is[i] = true; held.push(i); }
  return all.flatMap((a, i): Afloat[] => (is[i] ? [] : [{ part: a.part, box: [...a.box], gap: round(a, 1).reduce((g, j) => (is[j] ? Math.min(g, between(a, all[j], 1, touch)) : g), Infinity) }]));
}
