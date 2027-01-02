// Masts, ropes and sails for the hulls in hull.ts. Square sails are turned a little, as they are with the wind on one side.
import type { Model, V } from '../model';
import { lift, railAt, railPoint, type Hull } from './hull';

const TAU = Math.PI * 2;
type Square = readonly [from: number, to: number, foot: number, head: number];
/** x is feet from amidships, h feet above the water, `lean` how far the top is towards the stern. */
export interface Mast {
  x: number; h: number; r: number; lean: number;
  /** Square sails: between which shares of the mast's height, and half their width below and above. */
  square?: readonly Square[];
  /** A triangular sail on a long slanted yard: how high it crosses the mast, how long the yard is, how steep, and how much hangs in front of the mast. */
  slant?: { at: number; yard: number; steep: number; fore?: number };
}
export interface Rig { masts: readonly Mast[]; /** The spar out over the bow. */ sprit?: { long: number; rise: number }; /** Triangular sails on the ropes in front. */ jibs?: number; ribbed?: boolean }
const TURN = 0.8, along: V = [Math.sin(TURN), 0, Math.cos(TURN)], ahead: V = [Math.cos(TURN), 0, -Math.sin(TURN)];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A round spar that gets thinner from a to b. */
export const spar = (m: Model, a: V, b: V, r0: number, r1: number, n: number, ends: 'both' | 'first' | 'last' | 'none' = n > 3 ? 'both' : 'none') => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, e = d.map((v) => v / l), f = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], k = Math.hypot(...u), U = u.map((v) => v / k), W = [e[1] * U[2] - e[2] * U[1], e[2] * U[0] - e[0] * U[2], e[0] * U[1] - e[1] * U[0]];
  const p = (c: V, r: number, i: number): V => { const q = (i / n) * TAU, x = Math.cos(q) * r, y = Math.sin(q) * r; return [c[0] + U[0] * x + W[0] * y, c[1] + U[1] * x + W[1] * y, c[2] + U[2] * x + W[2] * y]; };
  for (let i = 0; i < n; i++) { m.quad(p(a, r0, i), p(a, r0, i + 1), p(b, r1, i + 1), p(b, r1, i)); if (ends === 'both' || ends === 'first') m.tri(a, p(a, r0, i + 1), p(a, r0, i)); if (ends === 'both' || ends === 'last') m.tri(b, p(b, r1, i), p(b, r1, i + 1)); }
};
const line = (m: Model, a: V, b: V, r = 0.14) => spar(m, a, b, r, r, 3);
const on = (k: Mast, y: number): V => [k.x - (k.lean * y) / k.h, y, 0];
const both = (m: Model, a: V, b: V, c: V, d: V, tone: number) => m.at(tone).quad(a, b, c, d).at(tone * 0.9).quad(c, b, a, d);
/** How thick a mast is at a share of its height, as half a width. */
const girth = (k: Mast, share: number) => k.r * (1 - 0.6 * share);
/** How far ahead of the mast's middle a square yard lies: against it. */
const before = (k: Mast, share: number) => girth(k, share) + k.r * 0.45;
/** The two ends of a slanted yard, which lies against the mast: the low one in front and the high one behind. */
const yardOf = (k: Mast): [V, V] => { const s = k.slant!, c = on(k, k.h * s.at), f = s.fore ?? 0.36, d: V = [Math.cos(s.steep), -Math.sin(s.steep), 0.12]; const z = before(k, s.at); return [add([c[0], c[1], z], d, s.yard * f), add([c[0], c[1], z], d, -s.yard * (1 - f))]; };
const clew = (h: Hull, k: Mast): V => { const [a, b] = yardOf(k), t = Math.max(-1, b[0] / (h.long / 2)); return [Math.max(b[0] + 0.1 * (a[0] - b[0]), -h.long / 2 - 2), Math.max(a[1], railAt(h, t) + 3), 2.5]; };
const sprit = (h: Hull, r: Rig): [V, V] => { const y = railAt(h, 0.9) - 0.5; return [[h.long * 0.44, railAt(h, 0.88) + lift(h, 0.88) - h.well + 0.2, 0], [h.long / 2 + h.rake[0] + r.sprit!.long, y + r.sprit!.rise, 0]]; };
/** A triangle of cloth that the wind has filled towards +z. */
const cloth = (m: Model, a: V, b: V, c: V, belly: number, n: number, tones: (i: number) => number) => {
  const p = (i: number, j: number): V => { const u = i / n, v = j / n, q = mix(mix(a, b, u), c, v); return [q[0], q[1], q[2] + belly * 4 * u * (1 - u) * (1 - v) * (0.4 + 1.6 * v)]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (j === n - 1) { const t = tones(i); m.at(t).tri(p(i, j), p(i + 1, j), c).at(t * 0.9).tri(c, p(i + 1, j), p(i, j)); } else both(m, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), tones(i)); }
};
const jibs = (h: Hull, r: Rig): [V, V, V][] => {
  if (!r.sprit) return []; const [foot, tip] = sprit(h, r), k = r.masts.reduce((a, b) => (b.x > a.x ? b : a)), n = r.jibs ?? 0;
  return Array.from({ length: n }, (_, i): [V, V, V] => { const a = mix(tip, foot, (i * 0.66) / n), b = mix(a, on(k, k.h * (0.92 - 0.14 * i)), 0.84 - 0.08 * i); return [add(a, [0, 0.4, 0]), b, [a[0] - (a[0] - k.x) * 0.62, a[1] + 5 + 0.06 * k.h, 2]]; });
};

/** Masts, yards and ropes. */
export const spars = (h: Hull, r: Rig) => (m: Model, rich: boolean) => {
  const top = (k: Mast) => on(k, k.h), order = [...r.masts].sort((a, b) => b.x - a.x);
  for (const k of order) {
    m.at(1); spar(m, [k.x, 1, 0], top(k), k.r, k.r * 0.4, rich ? 9 : 3);
    for (const [, to, , head] of k.square ?? []) { const c = add(on(k, k.h * to), ahead, before(k, to)); m.at(0.92); spar(m, add(c, along, -head * 1.08), add(c, along, head * 1.08), k.r * 0.5, k.r * 0.35, rich ? 6 : 3); }
    if (k.square?.length && rich) { const t = on(k, k.h * k.square[0][1] * 1.01), g = girth(k, k.square[0][1]) * 0.9; m.at(0.85).lathe([[g, t[1]], [k.r * 3.4, t[1] + 1.4], [k.r * 3.4, t[1] + 1.9], [g, t[1] + 1.9]], 10, [0.7, 1, 1.15], t[0], 0); } // the top, where a lookout stands
    if (k.slant) { const [a, b] = yardOf(k); m.at(0.92); spar(m, a, b, k.r * 0.55, k.r * 0.25, rich ? 6 : 3); }
    m.at(rich ? 0.6 : 0.5);
    const many = !rich ? 1 : h.long > 100 ? 6 : h.long > 50 ? 4 : 2, head = on(k, k.h * (k.square ? 0.62 : 0.86)), step = many > 2 ? (h.long > 100 ? 3.4 : 2) : 2.4;
    for (const s of [-1, 1]) {
      const foot = (i: number) => railPoint(h, (k.x - 1 - i * step) / (h.long / 2), s); for (let i = 0; i < many; i++) line(m, foot(i), head);
      if (many > 2) for (let j = 1; j < (many > 4 ? 13 : 7); j++) { const t = (j / (many > 4 ? 13 : 7)) * 0.9; line(m, mix(foot(0), head, t), mix(foot(many - 1), head, t), 0.09); }
    }
  }
  if (r.sprit) { const [a, b] = sprit(h, r); m.at(0.95); spar(m, a, b, order[0].r * 0.8, order[0].r * 0.35, rich ? 7 : 3); if (rich) { m.at(0.6); for (const [p, q] of [[b, top(order[0])], [mix(a, b, 0.45), on(order[0], order[0].h * 0.7)]] as const) line(m, p, q); } }
  m.at(0.6); if (rich) for (let i = 1; i < order.length; i++) line(m, on(order[i], order[i].h * 0.95), on(order[i - 1], order[i - 1].h * 0.55)); line(m, top(order[order.length - 1]), [-h.long / 2, railPoint(h, -1, 1)[1], 0]);
};
/** Every sail, full of wind. */
export const sailsOf = (h: Hull, r: Rig) => (m: Model, rich: boolean) => {
  for (const k of r.masts) {
    for (const [from, to, foot, head] of k.square ?? []) {
      const nu = rich ? 6 : 2, nv = rich ? (r.ribbed ? 7 : 5) : 1, belly = (r.ribbed ? 0.12 : 0.2) * head;
      const p = (i: number, j: number): V => { const u = -1 + (2 * i) / nu, v = j / nv, w = foot + (head - foot) * v, c = on(k, k.h * (from + (to - from) * v)); return add(add(c, ahead, before(k, from + (to - from) * v) + k.r * 0.45 + belly * (1 - u * u * 0.85) * (rich ? Math.sin(Math.PI * (0.3 + 0.7 * v)) : 0.8 * (1 - v)) * (rich || i === 1 ? 1 : 0.4)), along, u * w); }; // its head is laced to the yard
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) both(m, p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1), rich ? 1 + 0.05 * ((i % 2) - 0.5) + (r.ribbed ? 0.1 * (j % 2) - 0.05 : 0) : 1);
      if (r.ribbed && rich) for (let j = 0; j <= nv; j++) for (let i = 0; i < 2; i++) m.at(0.55).beam(add(p(i * 3, j), ahead, 0.25), add(p(i * 3 + 3, j), ahead, 0.25), 0.7, 0.7, false);
    }
    if (k.slant) { const [a, b] = yardOf(k); cloth(m, a, b, clew(h, k), 0.1 * k.slant.yard, rich ? (r.masts.length > 2 ? 7 : 9) : 2, (i) => (rich ? 1 + 0.05 * ((i % 2) - 0.5) : 1)); }
  }
  for (const [a, b, c] of jibs(h, r)) cloth(m, a, b, c, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.08, rich ? 5 : 1, (i) => (rich ? 1 + 0.05 * ((i % 2) - 0.5) : 1));
};
/** Every sail rolled up on its yard. */
export const furledOf = (r: Rig) => (m: Model, rich: boolean) => {
  const n = rich ? 10 : 1, g = rich ? 7 : 3, roll = (a: V, b: V, fat: number) => { for (let i = 0; i < n; i++) { const f = (t: number) => fat * (rich ? 0.5 + 0.5 * Math.sin(Math.PI * (0.08 + 0.84 * t)) + 0.14 * (Math.round(t * n) % 2) : 0.85); m.at(0.94 + 0.1 * (i % 2)); spar(m, mix(a, b, i / n), mix(a, b, (i + 1) / n), f(i / n), f((i + 1) / n), g, !rich ? 'none' : i === 0 ? 'first' : i === n - 1 ? 'last' : 'none'); } };
  for (const k of r.masts) {
    for (const [, to, , head] of k.square ?? []) { const c = add(add(on(k, k.h * to), ahead, before(k, to) + k.r * 0.3), [0, -k.r * 0.9, 0]); roll(add(c, along, -head * 0.97), add(c, along, head * 0.97), k.r * 1.1); }
    if (k.slant) { const [a, b] = yardOf(k), low: V = [0, -k.r * 0.7, 0]; roll(add(a, low), add(b, low), k.r * 1.05); }
  }
};
