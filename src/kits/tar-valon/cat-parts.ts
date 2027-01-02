// The Blue Cat: an inn that is a cat curled up asleep. New Spring says no more than that; the sculpture is ours.
// The cat lies round the middle of its ground with its back to -z and its face to +z, its chin on the end of its tail.
import type { Form, Forms } from '../format';
import { Model, type V } from '../model';

const TAU = Math.PI * 2, smooth = (t: number) => t * t * (3 - 2 * t);
/** Values at evenly spaced points, joined smoothly. */
export const along = (list: readonly number[], t: number) => { const u = Math.min(list.length - 1.0001, Math.max(0, t * (list.length - 1))), i = Math.floor(u); return list[i] + (list[i + 1] - list[i]) * smooth(u - i); };
/** A closed skin over a grid of points, its faces turned outwards whichever way the grid runs. */
export function skin(m: Model, nu: number, nv: number, at: (u: number, v: number) => V, tone: (i: number, j: number) => number, folds = false) {
  const t = new Model();
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) t.at(tone(i, j)).quad(at(i / nu, j / nv), at((i + 1) / nu, j / nv), at((i + 1) / nu, (j + 1) / nv), at(i / nu, (j + 1) / nv));
  let v = 0;
  for (let i = 0; i < t.pos.length; i += 9) { const [a, b, c, d, e, f, g, h, k] = t.pos.slice(i, i + 9); v += a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g); }
  for (let i = 0; i < t.pos.length; i += 9) { const p = [0, 3, 6].map((o) => t.pos.slice(i + o, i + o + 3) as unknown as V); m.at(t.shade[i / 3]); if (v > 0) m.tri(p[0], p[1], p[2]); else m.tri(p[0], p[2], p[1]);
    // Where the body turns more sharply than it is wide, its inner flank folds over and faces the wrong way. There it gets both faces.
    const c = Math.floor(i / 18 / nv) / nu, e = at(c, 0), f = at(c, 1), [a, b, d] = p, n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), 0, (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
    if (folds && (n[0] * (a[0] - (e[0] + f[0]) / 2) + n[2] * (a[2] - (e[2] + f[2]) / 2)) * (v > 0 ? 1 : -1) < -1e-6) { if (v > 0) m.tri(p[0], p[2], p[1]); else m.tri(p[0], p[1], p[2]); }
  }
}
export const ball = (m: Model, [cx, cy, cz]: V, [rx, ry, rz]: V, nu: number, nv: number, tone: (i: number, j: number) => number = () => m.tone) => skin(m, nu, nv, (u, v) => { const a = u * TAU, b = (v - 0.5) * Math.PI; return [cx + rx * Math.cos(b) * Math.cos(a), cy + ry * Math.sin(b), cz + rz * Math.cos(b) * Math.sin(a)]; }, tone);

/** The line of its back, seen from above: from its shoulders (t = 0) round behind to its rump (t = 1). */
export const SPAN = { from: 2.25, to: 2.25 + 4.72 }, A = 36, B = 27;
const WIDE = [13, 20, 22.5, 23, 24, 26.5, 27, 20], HIGH = [25, 35, 38.5, 39, 41, 46, 46, 34], POW = 2.8;
export const spine = (t: number): { x: number; z: number; nx: number; nz: number; wide: number; high: number } => {
  const a = SPAN.from + (SPAN.to - SPAN.from) * t, x = A * Math.cos(a), z = B * Math.sin(a), nx = Math.cos(a) / A, nz = Math.sin(a) / B, n = Math.hypot(nx, nz);
  return { x, z, nx: nx / n, nz: nz / n, wide: along(WIDE, t), high: along(HIGH, t) };
};
/** How far out its flank is at a height. */
export const flank = (t: number, y: number) => { const s = spine(t); return s.wide * (1 - Math.min(1, Math.max(0, y) / s.high) ** POW) ** (1 / POW); };
/** Broad bands of stone, a little lighter and darker by turns, like the coat of a tabby. */
const coat = (t: number, k: number) => 1 + 0.07 * Math.sin(t * 47 + 0.9 * Math.sin(k * 7)) + 0.03 * Math.sin(k * 40);
function body(m: Model, nu: number, nv: number, cut: (t: number) => number = () => 1) {
  const end = (t: number) => Math.min(1, Math.sqrt(Math.max(0, Math.min(t, 1 - t) / 0.06)));
  const at = (u: number, v: number): V => {
    const s = spine(u), k = end(u), a = Math.PI * v, c = Math.cos(a), h = Math.sin(a), e = 2 / POW, out = Math.sign(c) * Math.abs(c) ** e * s.wide * k, up = Math.abs(h) ** e * s.high * (0.35 + 0.65 * k) * cut(u);
    return [s.x + s.nx * out, k > 0 ? up : Math.min(up, 2), s.z + s.nz * out];
  };
  skin(m, nu, nv, at, (i, j) => coat((i + 0.5) / nu, (j + 0.5) / nv), true);
}
/** The tail: from the rump round the front, under the chin. */
function tail(m: Model, nu: number, nv: number) {
  const at = (u: number, v: number): V => { const a = 0.62 + 1.75 * u, k = 1 + 0.02 * Math.sin(a * 3), x = 56 * k * Math.cos(a), z = 54 * k * Math.sin(a), r = along([7.5, 6.6, 6, 5.4, 4.6, 1.2], u), b = v * TAU; return [x + r * Math.cos(b) * Math.cos(a), Math.max(-0.5, r * 0.82 + r * Math.sin(b)), z + r * Math.cos(b) * Math.sin(a)]; };
  skin(m, nu, nv, at, (i) => 1 + 0.12 * Math.sin((i / nu) * 26));
}
/** Its head lies on its tail, tipped a little to one side. */
export const HEAD: V = [-3, 19, 41];
const R: V = [18.5, 14.5, 15];
function head(m: Model, nu: number, nv: number) {
  const at = (u: number, v: number): V => {
    const a = u * TAU, b = (v - 0.5) * Math.PI, x = Math.cos(b) * Math.cos(a), y = Math.sin(b), z = Math.cos(b) * Math.sin(a), face = Math.max(0, z);
    const cheek = 1 + 0.12 * Math.exp(-(((Math.abs(x) - 0.75) / 0.3) ** 2) - ((y + 0.25) / 0.35) ** 2), brow = 1 - 0.1 * face * Math.max(0, y);
    return [HEAD[0] + R[0] * x * cheek, HEAD[1] + R[1] * y * brow, HEAD[2] + R[2] * z * (1 - 0.12 * Math.max(0, y) * face)];
  };
  skin(m, nu, nv, at, (i, j) => { const a = ((i + 0.5) / nu) * TAU, y = (j + 0.5) / nv - 0.5; return 1 + 0.03 * Math.sin(j * 2.2) + (y > 0.1 && Math.sin(a) > 0 ? 0.07 * Math.sin(a * 22) : 0); });
}
/** Where its face is, in front of a point (x, y) as seen from the street. */
const face = (x: number, y: number, out = 0): V => { const u = x / R[0], v = y / R[1]; return [HEAD[0] + x, HEAD[1] + y, HEAD[2] + R[2] * Math.sqrt(Math.max(0.02, 1 - u * u - v * v)) * (1 - 0.06 * Math.max(0, v)) + out]; };
const box = (w: number, h: number, d: number): Form['size'] => [w, h, d];
/** A strip along the face, from a list of points, each with half its height. */
const strip = (m: Model, pts: readonly [number, number, number][], out: number) => { for (let i = 1; i < pts.length; i++) { const [x0, y0, h0] = pts[i - 1], [x1, y1, h1] = pts[i]; m.quad(face(x0, y0 - h0, out), face(x1, y1 - h1, out), face(x1, y1 + h1, out), face(x0, y0 + h0, out)).quad(face(x0, y0 - h0, 0), face(x1, y1 - h1, 0), face(x1, y1 - h1, out), face(x0, y0 - h0, out)).quad(face(x0, y0 + h0, out), face(x1, y1 + h1, out), face(x1, y1 + h1, 0), face(x0, y0 + h0, 0)); } };
const eye = (s: number, n: number, h: number, dy = 0) => Array.from({ length: n + 1 }, (_, i): [number, number, number] => { const t = i / n - 0.5; return [s * 7 + t * 7, 1.6 - 1.9 * (1 - 4 * t * t) + dy, h * (1 - 3.4 * t * t)]; });
function ear(m: Model, s: number, inner: boolean) {
  const at: V = [HEAD[0] + s * 11, HEAD[1] + 9.5, HEAD[2] + 1], tip: V = [at[0] + s * 4.5, at[1] + 13.5, at[2] - 1], a: V = [at[0] - 6.5, at[1] + 1.5, at[2] + 2], b: V = [at[0] + 6, at[1] - 3, at[2] + 2], c: V = [at[0], at[1], at[2] - 5];
  if (inner) { const mid = (p: V, k: number): V => [0, 1, 2].map((i) => p[i] + ((a[i] + b[i] + tip[i]) / 3 - p[i]) * k + (i === 2 ? 0.35 : 0)) as unknown as V; m.at(0.9).tri(mid(a, 0.3), mid(b, 0.3), mid(tip, 0.24)); return; }
  m.at(1).tri(a, b, tip).at(0.85).tri(b, c, tip).at(0.95).tri(c, a, tip);
}
const WHOLE = box(128, 47, 112);

export const catParts: Forms = {
  // All of these are modelled where they belong on the cat, so each is put at the middle of the building.
  'cat-body': { size: WHOLE, stretch: 1.1, fine: (m) => body(m, 72, 16), plain: (m) => body(m, 20, 7) },
  'cat-haunch': { size: WHOLE, stretch: 1.1, fine: (m) => ball(m, [33, 9, 33], [21, 21, 15], 26, 14, (i, j) => 1 + 0.05 * Math.sin(i * 0.9 + j)), plain: (m) => ball(m, [33, 9, 33], [20.5, 20.5, 14.8], 9, 5, () => 1) },
  'cat-tail': { size: WHOLE, stretch: 1.1, fine: (m) => tail(m, 48, 12), plain: (m) => tail(m, 14, 5) },
  'cat-head': { size: WHOLE, stretch: 1.1, fine: (m) => { head(m, 44, 20); for (const s of [-1, 1]) ear(m, s, false); }, plain: (m) => { head(m, 13, 8); for (const s of [-1, 1]) ear(m, s, false); } },
  /** The pale parts of it: muzzle, chin, two paws, and the insides of its ears. */
  'cat-pale': {
    size: WHOLE, stretch: 1.1,
    fine: (m) => { for (const s of [-1, 1]) { ball(m.at(1), face(s * 3.6, -5.6, -1.4), [4.7, 3.6, 3.6], 16, 10); ear(m, s, true); } ball(m.at(0.95), face(0, -9.2, -1.6), [3.6, 2.4, 2.8], 12, 8); paw(m, 16, 10); },
    plain: (m) => { for (const s of [-1, 1]) { ball(m.at(0.99), face(s * 3.6, -5.6, -1.4), [4.6, 3.5, 3.5], 6, 3); ear(m, s, true); } ball(m.at(0.95), face(0, -9.2, -1.6), [3.5, 2.3, 2.7], 5, 3); paw(m, 6, 3); },
  },
  /** Its closed eyes, its nose and mouth, and the marks on its brow. */
  'cat-lines': {
    size: WHOLE, stretch: 1.1, keep: 0.8,
    fine: (m) => { m.at(1); for (const s of [-1, 1]) { strip(m, eye(s, 10, 0.42), 0.6); strip(m, [[s * 3.4 - 1.6 * s, 7.2, 0.3], [s * 3.2, 9.6, 0.55], [s * 3.8, 12, 0.3]].sort((p, q) => p[0] - q[0]) as [number, number, number][], 0.45); for (let i = 0; i < 3; i++) m.beam(face(s * 5.5, -5.2 - i * 1.2, 2.2), [HEAD[0] + s * 21, HEAD[1] - 2.5 - i * 2.6, HEAD[2] + 15], 0.32, 0.32); } const n = face(0, -2.6, 2.4); m.at(0.9).tri([n[0] - 2.1, n[1] + 0.9, n[2]], [n[0], n[1] - 1.3, n[2] + 0.2], [n[0] + 2.1, n[1] + 0.9, n[2]]).tri([n[0] - 2.1, n[1] + 0.9, n[2]], [n[0] + 2.1, n[1] + 0.9, n[2]], [n[0], n[1] + 1.2, n[2] - 2.4]); },
    plain: (m) => { m.at(1); for (const s of [-1, 1]) { strip(m, eye(s, 3, 0.5), 0.6); for (let i = 0; i < 3; i++) m.beam(face(s * 5.5, -5.2 - i * 1.2, 2.2), [HEAD[0] + s * 21, HEAD[1] - 2.5 - i * 2.6, HEAD[2] + 15], 0.32, 0.32, false); } const n = face(0, -2.6, 2.4); m.at(0.9).tri([n[0] - 2.1, n[1] + 0.9, n[2]], [n[0], n[1] - 1.3, n[2] + 0.2], [n[0] + 2.1, n[1] + 0.9, n[2]]); },
  },
  /** Lamplight under its lashes: two rooms look out through its eyes. */
  'cat-eyes': { size: WHOLE, stretch: 1.1, fine: (m) => { m.at(1); for (const s of [-1, 1]) strip(m, eye(s, 10, 0.5, 0.85), 0.35); }, plain: (m) => { m.at(1); for (const s of [-1, 1]) strip(m, eye(s, 3, 0.55, 0.85), 0.35); } },
  /** What the forest leaves of it: a breached body, and the great face still asleep. */
  'cat-body-broken': { size: WHOLE, stretch: 1.1, fine: (m) => body(m, 72, 14, torn), plain: (m) => body(m, 20, 6, torn) },
  'cat-head-broken': { size: WHOLE, stretch: 1.1, fine: (m) => { head(m, 44, 20); ear(m, -1, false); }, plain: (m) => { head(m, 13, 8); ear(m, -1, false); } },

  /** A window in the cat's side: a deep frame under a brow like an eyelid, its back inside the wall. */
  'lid-window': {
    size: [6, 7.4, 10], stretch: [1.3, 1.3, 1.6],
    fine: (m) => lid(m, 8), plain: (m) => lid(m, 3),
  },
  'lid-pane': { size: [4, 6, 0.4], stretch: 1.4, fine: (m) => { const p = rise(1.75, 3.7, 1.75, 8); m.at(0.24).plate(p, 0, 0.05).at(0.75).slab(-0.08, 0, 0, 0.08, 5.4, 0.2); for (const y of [1.2, 2.5, 3.8]) m.slab(-1.7, y - 0.06, 0, 1.7, y + 0.06, 0.18); }, plain: (m) => m.at(0.33).plate(rise(1.75, 3.7, 1.75, 3), 0, 0.05) },
};
function paw(m: Model, nu: number, nv: number) { for (const [x, z, t] of [[-17, 55, 0.3], [-25, 50, 0.5]]) { ball(m.at(1), [x, 3.2, z], [5.4 + t, 4.2, 6], nu, nv); if (nu > 10) for (const k of [-1, 1]) m.at(0.6).beam([x + k * 1.7, 3.6, z + 5.5], [x + k * 1.6, 1, z + 6], 0.4, 0.3); } }
function torn(t: number) { return 0.3 + 0.55 * Math.abs(Math.sin(t * 9 + 0.6)) ** 0.7 + 0.1 * Math.sin(t * 61); }
/** Half an ellipse on two posts, anticlockwise from its right foot. */
function rise(r: number, h: number, up: number, n: number): [number, number][] { return [[r, 0], ...Array.from({ length: n + 1 }, (_, i): [number, number] => [r * Math.cos((i / n) * Math.PI), h + up * Math.sin((i / n) * Math.PI)]), [-r, 0]]; }
function lid(m: Model, n: number) {
  const a = rise(1.9, 4.1, 1.8, n), b = rise(2.6, 4.1, 2.6, n), L = a.length, at = (p: readonly [number, number], z: number): V => [p[0], p[1] + 0.5, z];
  m.at(1.04).box(-3, 0, -9, 3, 0.5, 1, 'k');
  for (let i = 1; i < L; i++) m.at(0.98).quad(at(b[i - 1], 0.4), at(b[i], 0.4), at(a[i], 0.4), at(a[i - 1], 0.4)).at(0.9).quad(at(b[i - 1], 0.4), at(b[i - 1], -9), at(b[i], -9), at(b[i], 0.4)).at(0.66).quad(at(a[i], 0.4), at(a[i], -0.5), at(a[i - 1], -0.5), at(a[i - 1], 0.4));
  for (let i = 2; i < L - 1; i++) { const c = (k: number): V => [b[k][0] * 1.13, 0.5 + 4.1 + (b[k][1] - 4.1) * 1.12, 1]; m.at(1.08).quad(at(b[i - 1], 1), c(i - 1), c(i), at(b[i], 1)).at(1).quad(c(i - 1), [c(i - 1)[0], c(i - 1)[1], -6], [c(i)[0], c(i)[1], -6], c(i)).at(0.6).quad(at(b[i], 0.4), at(b[i - 1], 0.4), at(b[i - 1], 1), at(b[i], 1)); }
}
