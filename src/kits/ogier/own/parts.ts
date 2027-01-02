// Things that no book describes, made the Ogier way: grown or sung into shape, and never nailed together.
import type { Forms } from '../../format';
import { chance, type Model, type V } from '../../model';
import { tube } from '../stone';

const TAU = Math.PI * 2, curve = (n: number, at: (t: number) => V): V[] => Array.from({ length: n + 1 }, (_, i) => at(i / n));

/** Young trees sung together overhead. Their stems stand in two rows along x and meet above the middle. */
const BOWER = { w: 34, h: 20, d: 24, rows: 4 };
const stem = (x: number, side: number, lean: number) => (t: number): V => [x + lean * Math.sin(t * 3), 15.4 * Math.sin(t * 1.5) ** 0.8, side * (BOWER.d / 2 - 2) * (1 - t ** 2.6)];
function stems(m: Model, n: number, sides: number) {
  for (let k = 0; k < BOWER.rows; k++) for (const s of [-1, 1]) {
    const x = (k / (BOWER.rows - 1) - 0.5) * (BOWER.w - 7), lean = (chance(k, s + 3) - 0.5) * 2.4, at = stem(x, s, lean);
    tube(m, curve(n, (t) => (t === 0 ? [x, -0.8, s * (BOWER.d / 2 - 2)] : at(t))), (t) => 0.85 - 0.5 * t + 0.5 * Math.max(0, 0.12 - t) * 8, sides, 0.95 + 0.1 * chance(k, s));
    if (n > 4) for (const e of [-1, 1]) { const o = at(0.5); tube(m, [o, [o[0] + e * 2.6, o[1] + 3, o[2] * 0.86], [o[0] + e * 5.2, o[1] + 4.2, o[2] * 0.6]], (t) => 0.38 - 0.22 * t, 5, 1); }
  }
}
/** The leaves over it: a low vault, open at the sides, with a ragged edge. */
function leaves(m: Model, n: number, k: number, sprays: number) {
  const top = (u: number, v: number): V => { const e = 1 + 0.05 * Math.sin(u * 9) + 0.04 * Math.sin(v * 11 + 2); return [u * (BOWER.w / 2) * e, 1.2 + 7.6 * (1 - Math.abs(v) ** 2.3) * (1 - 0.3 * u ** 4) + 0.5 * Math.sin(u * 8 + 1) * Math.cos(v * 6), v * (BOWER.d / 2) * e]; };
  const low = (u: number, v: number): V => { const p = top(u, v); return [p[0] * 0.97, p[1] - 1.5 * (1 - Math.max(u * u, v * v)) - 0.9, p[2] * 0.97]; };
  const g = (i: number, c: number) => (2 * i) / c - 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const a = g(i, n), b = g(i + 1, n), c = g(j, k), d = g(j + 1, k);
    m.at(0.86 + 0.24 * chance(i, j)).quad(top(a, d), top(b, d), top(b, c), top(a, c)).at(0.6).quad(low(a, c), low(b, c), low(b, d), low(a, d));
  }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = g(s > 0 ? i : i + 1, n), b = g(s > 0 ? i + 1 : i, n); m.at(0.74).quad(low(a, s), low(b, s), top(b, s), top(a, s)); }
  for (let j = 0; j < k; j++) for (const s of [-1, 1]) { const a = g(s > 0 ? j + 1 : j, k), b = g(s > 0 ? j : j + 1, k); m.at(0.74).quad(low(s, a), low(s, b), top(s, b), top(s, a)); }
  for (let i = 0; i < sprays; i++) {
    const u = 2 * chance(i, 1) - 1, v = 2 * chance(i, 2) - 1, p = top(u, v), a = chance(i, 3) * TAU, l = 1.3 + 1.2 * chance(i, 4), c = Math.cos(a) * l, s = Math.sin(a) * l, y = p[1];
    const tip: V = [p[0] + c, y + 0.1 - 0.9 * v * v, p[2] + s], L: V = [p[0] - s * 0.5, y + 0.45, p[2] + c * 0.5], R: V = [p[0] + s * 0.5, y + 0.45, p[2] - c * 0.5];
    m.at(0.95 + 0.35 * chance(i, 5)).tri(L, tip, R).tri(R, tip, L);
  }
}

/** A bridge that is alive: the roots of two trees, led across from either bank and grown into each other. It runs along z. */
const SPAN = 48, arc = (z: number) => 3.6 * (1 - (2 * z / SPAN) ** 2);
function bridge(m: Model, rich: boolean) {
  const n = rich ? 16 : 6, k = rich ? 9 : 1, W = 4.6, z = (i: number) => -SPAN / 2 + (SPAN * i) / n;
  for (let i = 0; i < n; i++) m.at(rich ? 0.72 : 0.95).quad([-W, arc(z(i + 1)) - 0.1, z(i + 1)], [W, arc(z(i + 1)) - 0.1, z(i + 1)], [W, arc(z(i)) - 0.1, z(i)], [-W, arc(z(i)) - 0.1, z(i)]).at(0.5).quad([-W, arc(z(i)) - 0.9, z(i)], [W, arc(z(i)) - 0.9, z(i)], [W, arc(z(i + 1)) - 0.9, z(i + 1)], [-W, arc(z(i + 1)) - 0.9, z(i + 1)]);
  if (rich) for (let j = 0; j < k; j++) { const x = -W + (2 * W * j) / (k - 1); tube(m, curve(n, (t) => [x + 0.5 * Math.sin(t * 11 + j * 1.7), arc(-SPAN / 2 + SPAN * t) + 0.02 * (j % 3) - 0.12, -SPAN / 2 + SPAN * t]), () => 0.42 + 0.08 * (j % 2), 4, 0.9 + 0.16 * chance(j, 2)); }
  for (const s of [-1, 1]) {
    tube(m, curve(n, (t) => { const q = -SPAN / 2 + SPAN * t; return [s * (W + 0.3), arc(q) - 0.5, q]; }), () => 0.85, rich ? 6 : 4, 0.86);
    // The rail: a root of its own, that bends down into the bank at either end.
    tube(m, curve(rich ? 20 : 8, (t) => { const q = -SPAN / 2 - 2 + (SPAN + 4) * t, e = Math.min(1, Math.min(t, 1 - t) * 9); return [s * (W + 0.5 + (1 - e) * 2.2), Math.max(-0.6, arc(q)) * 1 + 4.6 * Math.sin((e * Math.PI) / 2) - 0.4, q]; }), () => 0.42, rich ? 5 : 3, 1);
    if (rich) for (let i = 1; i < 13; i++) { const q = -SPAN / 2 + 1.5 + ((SPAN - 3) * i) / 13, l = (i % 2 ? 1 : -1) * 1.6; tube(m, [[s * (W + 0.3), arc(q) - 0.3, q], [s * (W + 0.7), arc(q) + 2.1, q + l * 0.6], [s * (W + 0.5), arc(q + l) + 4.1, q + l]], (t) => 0.24 - 0.05 * t, 4, 1.05); }
  }
}
/** A table on one grown stem, as high as an Ogier wants it. */
function table(m: Model, n: number) {
  m.at(1).lathe([[2.6, -0.3], [1.1, 0.7], [0.75, 2], [1, 3.4], [3.2, 4.3]], n, [0.9, 1, 1.04, 0.8]);
  const p = (i: number, k = 1): [number, number] => { const a = (i / (n * 2)) * TAU, r = 1 + 0.05 * Math.sin(a * 3 + 1); return [5.6 * k * r * Math.cos(a), 3.3 * k * r * Math.sin(a)]; };
  for (let i = 0; i < n * 2; i++) { const [a, b] = p(i), [c, d] = p(i + 1); m.at(1.1).tri([0, 4.95, 0], [c, 4.9, d], [a, 4.9, b]).at(0.9).quad([a, 4.45, b], [a, 4.9, b], [c, 4.9, d], [c, 4.45, d]).at(0.65).tri([0, 4.2, 0], [a, 4.45, b], [c, 4.45, d]); }
}
/** A chair that is still growing out of the ground: its legs are rooted, and the last twigs have not been sung smooth. */
function growing(m: Model, rich: boolean) {
  const k = rich ? 6 : 3;
  for (const s of [-1, 1]) for (const z of [-1.5, 1.5]) tube(m, curve(rich ? 6 : 2, (t) => [s * (1.9 + 0.9 * (1 - t) ** 3), -0.3 + 4 * t, z * (1 + 0.3 * (1 - t) ** 3)]), (t) => 0.42 - 0.12 * t, k, 0.95);
  m.at(1.1).box(-2.3, 3.5, -1.9, 2.3, 4, 1.9);
  for (const s of [-1, 0, 1]) tube(m, curve(rich ? 6 : 2, (t) => [s * 1.8 + 0.5 * Math.sin(t * 5 + s), 3.7 + (5.6 - Math.abs(s)) * t, -1.7 - 0.7 * t]), (t) => 0.34 - 0.2 * t, k, 1);
  if (rich) for (let i = 0; i < 12; i++) { const s = (i % 3) - 1, y = 7 + (2.2 - Math.abs(s)) * chance(i, 1), x = s * 1.8 + 0.5 * Math.sin(5 + s), a = chance(i, 2) * TAU, e: V = [x + 0.9 * Math.cos(a), y + 0.7, -2.2 + 0.9 * Math.sin(a)]; m.at(1.15).tri([x - 0.2, y, -2.2], [x + 0.2, y, -2.2], e).tri([x + 0.2, y, -2.2], [x - 0.2, y, -2.2], e); }
}
/** A block half worked: rough on one side, and on the other already flowing like water. */
function begun(m: Model, n: number, rows: number) {
  const p = (i: number, j: number): V => {
    const a = ((i % n) / n) * TAU, c = Math.cos(a), s = Math.sin(a), q = 0.45, t = j / rows, worked = Math.min(1, Math.max(0, (c + 0.35) * 2));
    const r = (1 - worked) * (1 + 0.12 * (chance(i % n, j) - 0.5)) + worked * (0.86 + 0.1 * Math.sin(t * 9 + a * 2) - 0.1 * t);
    return [3.1 * r * Math.sign(c) * Math.abs(c) ** q, -0.3 + 7.3 * t, 2.5 * r * Math.sign(s) * Math.abs(s) ** q];
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) m.at(0.92 + 0.16 * chance(i, j)).quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1));
  for (let i = 0; i < n; i++) m.at(1.1).tri([0, 7.1, 0], p(i + 1, rows), p(i, rows));
}
/** A round bed inside a ring of stones. The soil, the stones, or what grows in it. */
const BED = { rx: 7, rz: 5 };
function soil(m: Model, n: number) { const p = (i: number, r: number, y: number): V => { const a = (i / n) * TAU; return [BED.rx * r * Math.cos(a), y, BED.rz * r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(0.9).tri([0, 1.05, 0], p(i + 1, 0.9, 0.7), p(i, 0.9, 0.7)).at(0.8).quad(p(i + 1, 0.9, 0.7), p(i + 1, 0.94, -0.2), p(i, 0.94, -0.2), p(i, 0.9, 0.7)); }
function rim(m: Model, n: number, rich: boolean) {
  const q = (i: number, r: number, y: number): V => { const a = (i / n) * TAU; return [BED.rx * r * Math.cos(a), y, BED.rz * r * Math.sin(a)]; };
  if (!rich) { for (let i = 0; i < n; i++) m.at(0.95).quad(q(i + 1, 1.06, -0.2), q(i, 1.06, -0.2), q(i, 1, 1.25), q(i + 1, 1, 1.25)).at(1.06).quad(q(i + 1, 1, 1.25), q(i, 1, 1.25), q(i, 0.86, 1.1), q(i + 1, 0.86, 1.1)).at(0.9).quad(q(i + 1, 0.86, 1.1), q(i, 0.86, 1.1), q(i, 0.84, 0.4), q(i + 1, 0.84, 0.4)); return; }
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = BED.rx * 0.95 * Math.cos(a), z = BED.rz * 0.95 * Math.sin(a), r = ((BED.rx + BED.rz) / 2) * (Math.PI / n) * 1.1, h = 1 + 0.5 * chance(i, 1); m.at(0.9 + 0.2 * chance(i, 2)).lathe([[r, -0.2], [r * 0.95, h * 0.6], [r * 0.6, h], [0, h * 1.05]], 7, [0.9, 1, 1.1], x, z); }
}
/** Still water, or its bed of sand. The shore wanders. */
function pond(m: Model, k: number, n: number, y: number) { const p = (i: number): V => { const a = ((i % n) / n) * TAU, r = k * (1 + 0.07 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 5)); return [37 * r * Math.cos(a), y, 17.5 * r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(1).tri([0, y, 0], p(i + 1), p(i)); }
function greens(m: Model, n: number) {
  for (let i = 0; i < n; i++) {
    const row = i % 5, z = (row - 2) * 1.75, half = BED.rx * 0.8 * Math.sqrt(1 - (z / BED.rz) ** 2), x = half * (2 * chance(i, 1) - 1), h = [1.5, 2.3, 1.1, 2, 1.4][row] * (0.7 + 0.5 * chance(i, 2)), a = chance(i, 3) * Math.PI, c = 0.55 * Math.cos(a), s = 0.55 * Math.sin(a), tip: V = [x + 0.5 * s, 0.8 + h, z + 0.5 * c];
    m.at(0.85 + 0.4 * chance(i, 4)).tri([x - c, 0.8, z - s], [x + c, 0.8, z + s], tip).tri([x + c, 0.8, z + s], [x - c, 0.8, z - s], tip);
  }
}
export const own: Forms = {
  'bower-stems': { size: [BOWER.w - 5, 15.8, BOWER.d - 2], stretch: 1.5, fine: (m) => stems(m, 9, 7), plain: (m) => stems(m, 3, 3) },
  'bower-leaves': { size: [BOWER.w, 8.6, BOWER.d], stretch: 2, fine: (m) => leaves(m, 14, 10, 620), plain: (m) => leaves(m, 5, 4, 0) },
  'bridge-grown': { size: [14, 8.4, SPAN + 4], stretch: 1.6, fine: (m) => bridge(m, true), plain: (m) => bridge(m, false) },
  'table-sung': { size: [11.6, 5, 6.9], stretch: 1.3, fine: (m) => table(m, 13), plain: (m) => table(m, 5) },
  'chair-growing': { size: [6, 9.4, 4.6], stretch: 1.3, fine: (m) => growing(m, true), plain: (m) => growing(m, false) },
  'stone-begun': { size: [6.2, 7, 5], stretch: 1.6, fine: (m) => begun(m, 26, 12), plain: (m) => begun(m, 8, 2) },
  'bed-soil': { size: [13, 1.1, 9.4], stretch: 1.4, fine: (m) => soil(m, 20), plain: (m) => soil(m, 8) },
  'bed-rim': { size: [15, 1.5, 11], stretch: 1.4, fine: (m) => rim(m, 26, true), plain: (m) => rim(m, 12, false) },
  'wild-pond-sand': { size: [84, 0.2, 40], stretch: 1.3, fine: (m) => pond(m, 1, 40, 0.1), plain: (m) => pond(m, 1, 12, 0.1) },
  'wild-pond': { size: [84, 0.2, 40], stretch: 1.3, fine: (m) => pond(m, 0.88, 40, 0.17), plain: (m) => pond(m, 0.88, 12, 0.17) },
  'bed-greens': { size: [12, 2.8, 8.5], stretch: 1.4, fine: (m) => greens(m, 190), plain: 'bare' },
};
