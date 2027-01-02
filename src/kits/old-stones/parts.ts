// The parts of old places that stand alone: a steel tower, Portal Stones, a spire like lace, melted rock, hills and steps.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { parts as ogier } from '../ogier/parts';
import { shells } from '../aridhol/parts';
import { limb, stones } from '../aridhol/stone-parts';
import { carved, roll, shift } from './carved';

const TAU = Math.PI * 2, both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 2, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const draw = (f: Form) => (m: Model, rich: boolean) => (rich || f.plain === 'bare' || !f.plain ? f.fine(m) : f.plain(m));
/** The same part, tipped over. */
const tipped = (f: Form, size: Form['size'], ...turns: readonly ((p: V) => V)[]): Form => both(size, (m, rich) => { draw(f)(m, rich); for (const t of turns) shift(m, 0, t); }, { stretch: 1.4 });
const lift = (x: number, y: number, z: number) => (p: V): V => [p[0] + x, p[1] + y, p[2] + z];

/** Two hundred feet high and forty thick, with nothing on it at all. */
const steel = (m: Model, rich: boolean) => {
  const n = rich ? 96 : 22, p = (i: number, y: number): V => { const a = ((i % n) / n) * TAU; return [20 * Math.sin(a), y, 20 * Math.cos(a)]; }; // the long bright and dark bands of a polished pipe
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; m.at(0.98 + 0.2 * Math.cos(a * 3 + 0.7) + 0.12 * Math.cos(a * 7 + 2)).quad(p(i, -2), p(i + 1, -2), p(i + 1, 200), p(i, 200)).at(1).tri(p(i, 200), p(i + 1, 200), [0, 200, 0]); }
};
/** What a bronze knife draws on it: three white lines, and the dark way in between them, a wavy line across. */
const door = (m: Model, lines: boolean) => {
  const on = (u: number, y: number, o: number): V => { const a = u / 20; return [(20 + o) * Math.sin(a), y, (20 + o) * Math.cos(a) - 20]; }, pts: [number, number][] = [[-3.4, 8.2], [3.4, 8.2], [0, 1.2]];
  if (!lines) { for (let i = 0; i < 8; i++) { const a = -3.4 + 0.85 * i, b = a + 0.85, low = (u: number) => 1.2 + (7 * Math.abs(u)) / 3.4; m.at(1).quad(on(a, low(a), 0.06), on(b, low(b), 0.06), on(b, 8.2, 0.06), on(a, 8.2, 0.06)); } return; }
  const bar = (a: [number, number], b: [number, number]) => { const n = 8, q = (t: number) => on(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0.12); for (let i = 0; i < n; i++) m.at(1).beam(q(i / n), q((i + 1) / n), 0.16, 0.16); };
  for (let i = 0; i < 3; i++) bar(pts[i], pts[(i + 1) % 3]); const wave = (t: number): [number, number] => [-4.6 + 9.2 * t, 6 + 0.7 * Math.sin(t * TAU * 1.5)]; for (let i = 0; i < 12; i++) m.at(1).beam(on(...wave(i / 12), 0.12), on(...wave((i + 1) / 12), 0.12), 0.14, 0.14);
};
/** A round hill of turf, 100 by 100 and 20 high. `mound()` gives the height of its skin. */
export const mound = (x: number, z: number, w: number, h: number, d: number) => { const r2 = (x / (w / 2)) ** 2 + (z / (d / 2)) ** 2; return r2 >= 1 ? 0 : h * (1 - r2) ** 1.6; };
const hill = (n: number, rows: number) => (m: Model) => { const p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, r = 1 - k / rows; return [50 * r * Math.cos(a), k ? 20 * (1 - r * r) ** 1.6 : -0.3, -50 * r * Math.sin(a)]; }; for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { m.at(0.94 + 0.1 * chance(i, k)); if (k === rows - 1) m.tri(p(i, k), p(i + 1, k), p(0, rows)); else m.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)); } };
// ---------- The hollow with steps ----------
/** Seven steps down to a floor, and the bank that holds them: `HOLLOW.r(i)` is the outer edge of step i, `y(i)` its top. */
export const HOLLOW = { n: 7, r: (i: number) => 22 + i * 6, y: (i: number) => 1 + i * 1.6, bank: 124 } as const;
const step = (i: number) => (m: Model, rich: boolean) => { const a = HOLLOW.r(i - 1), b = HOLLOW.r(i), y = HOLLOW.y(i); m.at(1).lathe([[b, y], [a, y], [a, y - 1.8]], rich ? 64 : 22, [1.04, 0.8]); };
const bank = (m: Model, rich: boolean) => { const a = HOLLOW.r(7), y = HOLLOW.y(7), n = rich ? 56 : 15, ring = rich ? [[a + 50, -0.4], [a + 34, 2.4], [a + 18, 7], [a + 6, y + 0.7], [a - 1, y + 0.5], [a - 1, y - 2.2]] : [[a + 50, -0.4], [a + 18, 7], [a - 1, y + 0.6], [a - 1, y - 2.2]]; const p = (i: number, k: number): V => { const t = ((i % n) / n) * TAU, [r, h] = ring[k], w = k < 3 ? 1 + 0.04 * Math.sin(t * 3) + 0.03 * Math.sin(t * 7) : 1; return [r * w * Math.cos(t), h, -r * w * Math.sin(t)]; }; for (let k = 1; k < ring.length; k++) for (let i = 0; i < n; i++) m.at(0.96 + 0.08 * chance(i, k)).quad(p(i, k - 1), p(i + 1, k - 1), p(i + 1, k), p(i, k)); };
const floor = (m: Model, rich: boolean) => m.at(1).lathe([[HOLLOW.r(0), 1], [0, 1]], rich ? 48 : 20);
// ---------- Golden lace ----------
/** A slender spire of golden lace, 280 ft along its own line, that leans out of a hillside. */
const LEAN = 0.3, spine = (t: number): V => [-38 + 280 * t * Math.sin(LEAN), -16 + 280 * t * Math.cos(LEAN), 0];
const lace = (m: Model, rich: boolean) => {
  const r = (t: number) => 11 * (1 - t) ** 0.72 * (1 + 0.1 * Math.sin(t * TAU * 5)) + 0.15, at = (a: number, t: number, k = 1): V => { const [x, y] = spine(t), c = r(t) * k * Math.cos(a), w = r(t) * k * Math.sin(a); return [x + c * Math.cos(LEAN), y - c * Math.sin(LEAN), -w]; };
  if (!rich) { const n = 5; for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, u = k / 5, v = (k + 1) / 5; m.at(0.9).quad(at(a, u), at(b, u), at(b, v), at(a, v)); } return; }
  const strip = (f: (t: number) => number, a: number, b: number, w: number, n: number, tone: number) => { for (let i = 0; i < n; i++) { const t = a + ((b - a) * i) / n, u = a + ((b - a) * (i + 1)) / n, e = w / Math.max(0.6, r(t)), g = w / Math.max(0.6, r(u)), q = [at(f(t) - e, t), at(f(t) + e, t), at(f(u) + g, u), at(f(u) - g, u)] as const; m.at(tone).quad(q[0], q[1], q[2], q[3]).at(tone * 0.7).quad(q[2], q[1], q[0], q[3]); } };
  for (let i = 0; i < 9; i++) for (const s of [1, -1]) strip((t) => (i / 9) * TAU + s * 5.5 * t ** 0.8, 0, 0.99, 0.42, 27, s > 0 ? 1.06 : 0.94);
  for (let k = 1; k < 12; k++) { const t = 0.08 * k, n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, h = 0.0035; m.at(1.1).quad(at(a, t - h, 1.04), at(b, t - h, 1.04), at(b, t + h, 1.04), at(a, t + h, 1.04)).at(0.7).quad(at(b, t - h), at(a, t - h), at(a, t + h), at(b, t + h)); } }
};
// ---------- Rock that ran ----------
/** A lump of rock that melted and set again: it stands in drips and folds, like wax. */
const melt = (seed: number) => (m: Model, rich: boolean) => { const n = rich ? 34 : 10, rows = rich ? 15 : 6; const p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rows, sag = 1.35 - 0.9 * t ** 0.55 + 0.12 * Math.sin(t * 11 + Math.sin(a * 2 + seed) * 2), w = 1 + 0.13 * Math.sin(a * 5 + seed * 3) + 0.2 * Math.sin(a * 2 + seed) + 0.07 * Math.sin(a * 9 + seed), r = k === rows ? 0 : 7.2 * sag * w * (1 - t ** 5 * 0.6); return [r * Math.cos(a) + 1.5 * t * Math.sin(seed), k ? 9 * t * (1 + 0.12 * Math.sin(a * 3 + seed)) : -1, -r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(0.6).tri(p(i + 1, 0), p(i, 0), [0, -1, 0]); for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU; m.at(0.94 + 0.14 * Math.sin(a * 5 + seed * 3) + 0.08 * Math.sin(k * 1.7)); if (k === rows - 1) m.tri(p(i, k), p(i + 1, k), p(0, rows)); else m.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1)); } };
// ---------- Towers, arches, swords ----------
/** A tower that an oak has pushed over, with a top like broken teeth. Forty feet, its foot torn out on one side. */
const leaner = (m: Model, rich: boolean) => {
  const n = rich ? 30 : 9, rows = rich ? 16 : 2, top = (i: number) => 37 + 4 * Math.sin((i % n) * 1.9) + 5 * Math.sin(((i % n) / n) * TAU + 2), p = (i: number, t: number, r: number): V => { const a = ((i % n) / n) * TAU; return roll(-0.17)([r * Math.cos(a), t * top(i) - 2, -r * Math.sin(a)]); };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) m.at(rich ? 0.86 + 0.22 * chance(i, k) : 0.95).quad(p(i, k / rows, 10.5 - (1.4 * k) / rows), p(i + 1, k / rows, 10.5 - (1.4 * k) / rows), p(i + 1, (k + 1) / rows, 10.5 - (1.4 * (k + 1)) / rows), p(i, (k + 1) / rows, 10.5 - (1.4 * (k + 1)) / rows));
  for (let i = 0; i < n; i++) m.at(1.05).quad(p(i, 1, 9.1), p(i + 1, 1, 9.1), p(i + 1, 1, 6.8), p(i, 1, 6.8)).at(0.6).quad(p(i + 1, 0.4, 7), p(i, 0.4, 7), p(i, 1, 6.8), p(i + 1, 1, 6.8)).at(0.4).tri(p(i, 0.4, 7), p(i + 1, 0.4, 7), roll(-0.17)([0, 14, 0]));
  if (rich) for (const [a, y] of [[0.7, 15], [2.4, 22], [4, 13], [4.9, 26]]) { const q = (u: number, v: number): V => roll(-0.17)([(10.15 - 0.03 * v) * Math.cos(a + u / 10), y + v, -(10.15 - 0.03 * v) * Math.sin(a + u / 10)]); m.at(0.16).quad(q(-0.6, 0), q(0.6, 0), q(0.6, 4.4), q(-0.6, 4.4)); }
};
/** An arch of huge, finely cut stones. Its carving has worn to ripples. */
const arch = (m: Model, rich: boolean) => {
  const R = 15, S = 22, Y = 24, T = 6.5, n = rich ? 13 : 5;
  for (const s of [1, -1]) for (let k = 0; k < (rich ? 6 : 1); k++) { const h = rich ? 4 : 24, y = k * h, o = rich ? 0.25 * chance(k, s + 4) : 0, a = R - o, b = S + 3.5 - o; m.at(0.92 + 0.14 * chance(k, s + 2)).box(s > 0 ? a : -b, k ? y + 0.1 : -1, -T + o, s > 0 ? b : -a, y + h - 0.1, T - o, rich ? '' : 'b'); if (rich) for (const z of [1, -1]) for (let i = 0; i < 4; i++) { const c = s * (R + 2.2 + i * 1.9), w = 0.55, e = z * (T - o + 0.14), yy = y + 0.9 + 1.2 * chance(i, k + 3), q: V[] = [[c - w * z, yy, e], [c + w * z, yy + 0.3, e], [c + w * 0.8 * z, yy + 1.8, e], [c - w * 0.8 * z, yy + 1.5, e]]; m.at(0.74).quad(q[0], q[1], q[2], q[3]); } }
  for (const s of [1, -1]) m.at(1.06).box(s > 0 ? R - 1 : -S - 4.2, Y, -T - 0.8, s > 0 ? S + 4.2 : -R + 1, Y + 1.8, T + 0.8);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, g = rich ? 0.006 : 0, out = rich && i === 6 ? 24.5 : S + (rich ? 0.5 * chance(i, 2) : 0), q = (t: number, r: number, z: number): V => [r * Math.cos(t), Y + 1.8 + r * Math.sin(t), z], [u, v] = [a + g, b - g], z = T - (rich ? 0.3 * chance(i, 5) : 0); m.at(0.92 + 0.16 * chance(i, 8)).quad(q(u, R, z), q(u, out, z), q(v, out, z), q(v, R, z)).quad(q(u, out, -z), q(u, R, -z), q(v, R, -z), q(v, out, -z)).at(1.04).quad(q(u, out, z), q(u, out, -z), q(v, out, -z), q(v, out, z)).at(0.66).quad(q(u, R, -z), q(u, R, z), q(v, R, z), q(v, R, -z)); if (rich) m.at(0.8).quad(q(u, S - 2, z), q(u, S - 2, -z), q(u, out, -z), q(u, out, z)).quad(q(v, S - 2, -z), q(v, S - 2, z), q(v, out, z), q(v, out, -z)); if (rich) for (const k of [1, -1]) for (let j = 0; j < 3; j++) { const t = a + ((b - a) * (j + 0.5)) / 3, w = 0.03, r0 = 16.6 + 1.2 * chance(j, i), e = k * (z + 0.13); const c = [q(t - w * k, r0, e), q(t - w * k, r0 + 2.6, e), q(t + w * k, r0 + 2.9, e), q(t + w * k, r0 + 0.3, e)] as const; m.at(0.74).quad(c[0], c[1], c[2], c[3]); } }
  if (rich) for (const s of [1, -1]) for (let k = 0; k < 3; k++) m.at(0.9 + 0.1 * chance(k, 7)).box(s > 0 ? 20 - k * 0.3 : -25, Y + 1.8 + k * 3.6, -T + 0.6, s > 0 ? 25 - k * 2.2 : -20, Y + 5.2 + k * 3.6 - 0.15, T - 0.6);
};
/** A sword of stone, point down in the ground: two spans of it. */
const sword = (m: Model, rich: boolean) => { const t = (p: V) => roll(0.12)(p), blade: [number, number][] = [[0.95, 0], [1, 8]]; for (const z of [1, -1]) for (const s of [1, -1]) { const q: V[] = [[s * blade[0][0], -1, 0], [s * blade[1][0], 8, 0], [0, 8, z * 0.34], [0, -1, z * 0.34]]; m.at(s > 0 ? 1.04 : 0.9); const [a, b, c, d] = q.map(t) as [V, V, V, V]; if (s * z > 0) m.quad(a, b, c, d); else m.quad(c, b, a, d); } m.at(1.06).beam(t([-2.4, 8.3, 0]), t([2.4, 8.3, 0]), 0.9, 0.8).at(0.94).beam(t([0, 8.6, 0]), t([0, 11.2, 0]), 0.62, 0.62).at(1.08); const r = rich ? 8 : 4; for (let i = 0; i < r; i++) { const a = (i / r) * TAU, b = ((i + 1) / r) * TAU, q = (u: number, y: number, w: number): V => t([w * Math.cos(u), y, -w * Math.sin(u)]); m.tri(q(a, 11.1, 0.3), q(b, 11.1, 0.3), q(b, 11.6, 0.62)).tri(q(a, 11.1, 0.3), q(b, 11.6, 0.62), q(a, 11.6, 0.62)).tri(q(a, 11.6, 0.62), q(b, 11.6, 0.62), t([0, 12.2, 0])); } };
/** A small tree that the wind has bent for all its life, 14 ft: its trunk, and its crown. */
const bent = (m: Model, rich: boolean) => { limb(m, rich ? [[0, -0.5, 0], [0.3, 2, 0], [1.3, 4.2, 0.2], [3, 5.9, 0.2], [5, 7, -0.1]] : [[0, -0.5, 0], [0.8, 3.2, 0], [5, 7, 0]], (t) => 0.62 * (1 - 0.6 * t), rich ? 7 : 3); for (const [x, y, z, a, b, c] of [[0.6, 3, 0, 3.4, 7.2, 2], [1.6, 4.6, 0.2, 5.6, 8.8, -1.8], [3, 5.9, 0.2, 7.6, 7.4, 1.4]] as const) limb(m, [[x, y, z], [(x + a) / 2, (y + b) / 2 + 0.5, (z + c) / 2], [a, b, c]], (t) => 0.3 * (1 - 0.6 * t), rich ? 5 : 3); };
const tufts = (m: Model, rich: boolean) => { for (const [x, y, z, r] of [[3.6, 7.4, 2, 2], [5.8, 9, -1.6, 2.3], [7.8, 7.6, 1.2, 2.1], [5.2, 7.4, 0, 2.2], [9.4, 8.2, -0.6, 1.5]] as const) { const n = rich ? 12 : 4, k = rich ? 6 : 2, p = (i: number, j: number): V => { const a = ((i % n) / n) * TAU, e = (j / k) * Math.PI - Math.PI / 2, w = r * (1 + (rich ? 0.24 * (chance(i % n, j + x * 3) - 0.5) : 0)); return [x + 1.35 * w * Math.cos(e) * Math.cos(a), y + 0.55 * w * Math.sin(e), z - w * Math.cos(e) * Math.sin(a)]; }; for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { m.at(0.74 + (0.4 * j) / k + 0.12 * chance(i, j)); if (j) m.tri(p(i, j), p(i + 1, j), p(i + 1, j + 1)); if (j < k - 1) m.tri(p(i, j), p(i + 1, j + 1), p(i, j + 1)); } } };
const grass = (m: Model) => { for (let i = 0; i < 70; i++) { const a = i * 2.4, r = 4.6 * Math.sqrt(chance(i, 2)), x = r * Math.cos(a), z = r * Math.sin(a), h = 1.3 + 1.6 * chance(i, 3), p: V = [x + 0.9 * (chance(i, 4) - 0.2), h, z + 0.7 * (chance(i, 5) - 0.5)], w = 0.13; m.at(0.8 + 0.4 * chance(i, 6)).tri([x - w, -0.2, z], [x + w, -0.2, z + w], p).tri([x + w, -0.2, z + w], [x - w, -0.2, z], p); } };

const portal = ogier['wild-portal-stone'], wall = (name: string): Form => ({ ...shells[name], stretch: 2.6 });
export const parts: Forms = {
  ...carved, waygate: ogier.waygate, 'wild-bramble': ogier['wild-bramble'], ...Object.fromEntries(['a', 'b', 'c'].map((k) => [`wild-giant-${k}`, { ...ogier[`wild-giant-${k}`], stretch: 2.5 }])), 'wild-portal-stone': portal,
  'wild-steel-tower': both([40, 200, 40], steel, { stretch: 1.2 }), 'wild-door-dark': both([7, 8.2, 0.6], (m) => door(m, false)), 'wild-door-lines': both([9.4, 8.2, 1.2], (m) => door(m, true), { plain: 'bare', keep: 1 }),
  /** Ground that rises all round a hollow. */
  'wild-rim': { size: [160, 15, 160], stretch: 3, fine: (m) => m.at(0.98).lathe([[80, -0.3], [72, 2.5], [60, 9], [50, 14], [43, 15], [36, 12.5], [27, 5], [19, 0.3]], 40), plain: (m) => m.at(0.98).lathe([[80, -0.3], [50, 14.5], [36, 12.5], [19, 0.3]], 15) },
  'wild-hill': { size: [100, 20, 100], stretch: 14, fine: hill(48, 12), plain: hill(12, 4) },
  /** Lying, half in the ground. */
  'wild-portal-lying': tipped(portal, [18, 2, 3], lift(0, -9, 0), roll(Math.PI / 2 + 0.05), lift(0, 0.45, 0)),
  /** Slanting out of a slope. */
  'wild-portal-slant': tipped(portal, [9.5, 16, 3], lift(0, -2.5, 0), roll(-0.5), lift(-4, 0, 0)),
  ...Object.fromEntries(Array.from({ length: HOLLOW.n }, (_, k) => [`terrace-step-${k + 1}`, both([HOLLOW.r(k + 1) * 2, HOLLOW.y(k + 1), HOLLOW.r(k + 1) * 2], step(k + 1))])), 'terrace-bank': both([HOLLOW.r(7) * 2 + 100, 13, HOLLOW.r(7) * 2 + 100], bank), 'terrace-floor': both([44, 1, 44], floor),
  'wild-lace-spire': both([110, 256, 24], lace, { stretch: 1.3 }), 'wild-melt': both([22, 9, 20], melt(1), { stretch: 4.5 }), 'wild-melt-b': both([22, 9, 20], melt(4.2), { stretch: 4.5 }),
  'leaning-tower': both([28, 42, 22], leaner, { stretch: 1.5 }), 'great-arch': both([52, 50, 15], arch, { stretch: 1.3 }), 'wild-stone-sword': both([5, 12.2, 1.4], sword, { stretch: 1.4 }),
  'wild-bent-trunk': both([9, 9, 4], bent, { stretch: 2.2, keep: 0.5 }), 'wild-bent-crown': both([10, 4, 6], tufts, { stretch: 2.2 }), 'wild-grass': { size: [10, 2.8, 10], stretch: 1.8, fine: grass, plain: 'bare' },
  column: stones.column, 'column-broken': { ...stones['column-broken'], stretch: 5 }, 'column-fallen': { ...stones['column-fallen'], stretch: 2.6 }, 'tower-snapped': { ...stones['tower-snapped'], stretch: 2.6 }, 'tower-shaft': { ...stones['tower-shaft'], stretch: 2.6 }, 'wild-snag': stones['wild-snag'],
  'manor-wall': wall('wall'), 'manor-door': wall('wall-door'), 'manor-torn': wall('wall-torn'), 'manor-falls': wall('wall-falls'), 'manor-rises': wall('wall-rises'), 'manor-stub': wall('wall-stub'), 'spill-stone': { ...stones['spill-stone'], stretch: 3 }, 'spill-brick': { ...stones['spill-brick'], stretch: 3 }, 'dome-round-half': shells['dome-round-half'], 'dome-onion-hacked': shells['dome-onion-hacked'],
  'stone-block': both([1.3, 1, 1], (m, rich) => { const k = rich ? 3 : 1; for (let i = 0; i < k; i++) m.at(0.94 + 0.08 * i).beam([-0.62 + (1.24 * i) / k, 0.34, -0.1], [-0.62 + (1.24 * (i + 1)) / k, 0.44 + 0.04 * i, 0.1], 0.84, 0.8); }, { stretch: 9 }),
  rafter: both([0.5, 7.5, 13], (m) => m.beam([0, 0, 0.6], [0, 7.3, -12.2], 0.5, 0.5)), 'tile-rag': both([5, 5, 8], (M, rich) => { const n = rich ? 7 : 2; M.lined((m) => { for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, w = 2.3 * (1 - 0.5 * chance(i, 3)), o = 0.5 * (chance(i, 5) - 0.5), q = (x: number, v: number, l: number): V => [x, 0.15 + 4.6 * v + l, 0.4 - 7.6 * v]; m.at(0.9 + 0.2 * chance(i, 2)).quad(q(o - w, t, 0.1), q(o + w, t, 0.1), q(o + w, u, 0), q(o - w, u, 0)).at(0.5).quad(q(o + w, t, 0), q(o - w, t, 0), q(o - w, u, -0.1), q(o + w, u, -0.1)); } }); }),
  /** Three poles, a boom and a rope: what diggers lift stone with. */
  crane: both([16, 34, 34], (m, rich) => { for (const [x, z] of [[-7, -5], [7, -5], [0, 8]]) m.at(1).beam([x, -0.5, z], [0, 30, 0], 0.9, 0.9); m.at(1.06).beam([0, 22, -12], [0, 34, 20], 0.9, 1).at(0.6).beam([0, 33.6, 19.4], [0, 8, 19.4], 0.16, 0.16, false); if (rich) { m.at(0.6).beam([0, 33.6, 19.4], [0, 4, -5], 0.14, 0.14, false).at(0.9).beam([-7, 5, -5], [7, 5, -5], 1.4, 1.4).beam([0, 5, -5], [0, 5, -7.3], 0.5, 0.5); for (const a of [0, 1.57]) m.beam([-2.6 * Math.cos(a), 5 - 2.6 * Math.sin(a), -7], [2.6 * Math.cos(a), 5 + 2.6 * Math.sin(a), -7], 0.3, 0.3); } }),
};
