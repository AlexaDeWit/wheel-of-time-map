// What is left of the statue of Artur Hawkwing, in the abandoned stedding where he meant to build his capital: lumps of
// gray stone as big as houses, half in the ground. One has an eye, and one is four fingers of a hand.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { tube } from './stone';

const TAU = Math.PI * 2;
interface Lump { r: V; seed: number; /** Broken off flat beyond this x. */ cut: number; /** Smooth, as it was carved, where this is 0, and eroded all over at 1. */ worn: number }
/** A point of a lump's skin: `a` round it, `e` from its foot to its top. */
function skin({ r, seed, cut, worn }: Lump, a: number, e: number): V {
  const c = Math.cos(e), d: V = [c * Math.cos(a), Math.sin(e), c * Math.sin(a)], w = 1 + worn * (0.13 * Math.sin(d[0] * 3.1 + seed) * Math.cos(d[2] * 2.7 + seed * 2) + 0.08 * Math.sin(d[1] * 5.3 + d[0] * 4 + seed) + 0.05 * Math.sin(d[2] * 9 + d[1] * 7));
  const x = d[0] * r[0] * w, y = d[1] * r[1] * w;
  return [Math.min(x, cut + 0.5 * Math.sin(y * 1.3 + seed) + 0.4 * Math.sin(d[2] * r[2] * 1.1)), y, d[2] * r[2] * w];
}
function lump(m: Model, l: Lump, sides: number, rows: number) {
  const fine = sides > 12, p = (i: number, k: number): V => skin(l, ((i % sides) / sides) * TAU, -0.35 + ((Math.PI / 2 + 0.35) * k) / rows);
  for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) {
    const a = p(i, k), b = p(i + 1, k), c = p(i + 1, k + 1), d = p(i, k + 1), raw = Math.min(a[0], b[0], c[0]) > l.cut - 1.1;
    m.at((raw ? 0.72 : 0.94) + (fine ? (raw ? 0.24 : 0.12) * chance(i * 7 + k, l.seed) : 0.1)).tri(a, d, b);
    if (k < rows - 1) m.tri(b, d, c);
  }
}
const HEAD: Lump = { r: [9.5, 9.6, 8.4], seed: 3, cut: 6.2, worn: 0.35 };
/** The eye under its brow, on the side that faces +z, wider than a man's head is high by far. */
function eye(m: Model, rich: boolean) {
  const W = 2.3, at = (x: number, y: number, out: number): V => { // on the face, found by halving
    let lo = 0, hi = Math.PI / 2 - 0.05; const e = Math.asin(Math.min(0.95, y / HEAD.r[1]));
    for (let i = 0; i < 18; i++) { const a = (lo + hi) / 2; if (skin(HEAD, a, e)[0] > x) lo = a; else hi = a; }
    const s = skin(HEAD, lo, e); return [x, y, s[2] + out];
  };
  const n = rich ? 14 : 4, Y = 4.9, lid = (t: number, up: number): [number, number] => [W * (2 * t - 1), Y + up * Math.sin(t * Math.PI) ** 0.8 * (up > 0 ? 1 : 0.62) * 0.8];
  const line = (f: (t: number) => [number, number], out: number) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = f(i / n); return at(x, y, out); });
  for (const [up, r] of [[1, 0.24], [-1, 0.17]] as const) tube(m, line((t) => lid(t, up), 0.08), (t) => r * (0.5 + 0.5 * Math.sin(t * Math.PI)), rich ? 7 : 3, 1.14);
  tube(m, line((t) => [-2.9 + 5.9 * t, Y + 1.75 + 0.75 * Math.sin(t * 2.6)], 0), (t) => 0.55 * (0.45 + 0.55 * Math.sin(t * Math.PI)), rich ? 8 : 3, 1.02);
  // The ball between the lids, and the ring of its iris.
  for (let i = 0; i < n; i++) for (const up of [1, -1]) { const [ax, ay] = lid(i / n, up), [bx, by] = lid((i + 1) / n, up), o = at(0, Y, 0.3); m.at(0.8); if (up > 0) m.tri(o, at(bx, by, 0.04), at(ax, ay, 0.04)); else m.tri(o, at(ax, ay, 0.04), at(bx, by, 0.04)); }
  if (rich) for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, b = ((i + 1) / 20) * TAU, q = (t: number, r: number): V => at(r * Math.cos(t), Y + r * Math.sin(t) * 0.94, 0.34); m.at(0.45).quad(q(a, 0.46), q(a, 0.58), q(b, 0.58), q(b, 0.46)).at(0.55).tri(q(a, 0.16), q(b, 0.16), at(0, Y, 0.33)); }
}
/** Four fingers side by side, each broken off at another length. They lean out over whoever shelters under them. */
function hand(m: Model, rich: boolean) {
  const long = [0.86, 1, 0.94, 0.72];
  for (let f = 0; f < 4; f++) {
    const x = (f - 1.5) * 3.5, n = rich ? 15 : 4, end = long[f], pts = Array.from({ length: n + 1 }, (_, i): V => { const t = (i / n) * end; return [x + 0.3 * Math.sin(t * 5 + f), -1 + 13.6 * Math.sin(t * 1.5) ** 0.9, -7 + 17 * t ** 1.25]; });
    const r = (t: number, a: number) => (1.86 + 0.24 * Math.cos(t * end * TAU * 1.5) - 0.3 * t) * (rich ? 1 + 0.05 * Math.sin(a * 3 + t * 9 + f) + 0.03 * Math.sin(t * 40) : 1), sides = rich ? 13 : 5;
    tube(m, pts, r, sides, 1);
    const [a, b] = [pts[n - 1], pts[n]], d = [0, 1, 2].map((k) => b[k] - a[k]), l = Math.hypot(d[0], d[1], d[2]), u: V = [0, d[2] / l, -d[1] / l]; // the broken end
    const q = (i: number): V => { const t = ((i % sides) / sides) * TAU, c = -Math.cos(t) * r(1, t), s = Math.sin(t) * r(1, t); return [b[0] + c, b[1] + u[1] * s, b[2] + u[2] * s]; };
    for (let i = 0; i < sides; i++) m.at(0.7 + 0.2 * chance(i, f)).tri(b, q(i + 1), q(i)).tri(b, q(i), q(i + 1));
  }
  // The palm that they come out of, sunk in the hillside.
  const l: Lump = { r: [8.6, 5.4, 5], seed: 8, cut: 99, worn: 0.6 }, was = m.pos.length;
  lump(m, l, rich ? 22 : 7, rich ? 9 : 2);
  for (let i = was + 2; i < m.pos.length; i += 3) m.pos[i] -= 7.5;
}
const stoneLump = (r: V, seed: number, cut: number, worn = 1): Forms[string] => ({ size: [r[0] * 2, r[1], r[2] * 2], stretch: 1.7, fine: (m) => lump(m, { r, seed, cut, worn }, 34, 14), plain: (m) => lump(m, { r, seed, cut, worn }, 10, 4) });
export const giant: Forms = {
  'wild-giant-eye': { size: [17, 9.6, 17], stretch: 1.3, fine: (m) => { lump(m, HEAD, 40, 16); eye(m, true); }, plain: (m) => { lump(m, HEAD, 12, 4); eye(m, false); } },
  'wild-giant-hand': { size: [17.5, 13, 20], stretch: 1.3, fine: (m) => hand(m, true), plain: (m) => hand(m, false) },
  'wild-giant-a': stoneLump([13, 11, 9], 1.3, 9.5), 'wild-giant-b': stoneLump([8, 6.5, 10], 4.1, 5.5), 'wild-giant-c': stoneLump([17, 8, 8.5], 6.6, 12.5),
  /** Brambles over and round a stone: arching stems with a few leaves. */
  'wild-bramble': {
    size: [13, 4.2, 9], stretch: 1.8, plain: (m) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 1.3 + 3 * chance(i, 2), x = r * Math.cos(a), z = r * 0.7 * Math.sin(a), h = 2 + 2 * chance(i, 1); m.at(0.9).tri([x - 2, -0.2, z], [x + 2, -0.2, z + 0.7], [x, h, z]).tri([x + 2, -0.2, z + 0.7], [x - 2, -0.2, z], [x, h, z]); } },
    fine: (m) => { for (let i = 0; i < 34; i++) {
      const a = i * 2.39996, r = 0.6 + 3.6 * chance(i, 2), b = a + 2 * (chance(i, 3) - 0.5), l = 2 + 2.6 * chance(i, 4), h = 2 + 2.3 * chance(i, 1), at = (t: number): V => [r * Math.cos(a) + l * (t - 0.4) * Math.cos(b), h * Math.sin(Math.min(1, t * 1.12) * Math.PI) - 0.2, 0.68 * (r * Math.sin(a) + l * (t - 0.4) * Math.sin(b))];
      tube(m, [0, 0.25, 0.5, 0.75, 1].map(at), () => 0.07, 3, 0.66);
      for (let k = 1; k < 6; k++) { const p = at(k / 6.5), s = 0.42 + 0.2 * chance(i, k), t = chance(k, i) * 6.3, e: V = [p[0] + s * Math.cos(t), p[1] + 0.25, p[2] + s * Math.sin(t)], f: V = [p[0] - s * 0.6 * Math.sin(t), p[1] + 0.1, p[2] + s * 0.6 * Math.cos(t)]; m.at(1 + 0.2 * chance(i, k + 9)).tri(p, e, f).tri(f, e, p); }
    } },
  },
  /** A spring-fed pool that a man crosses in two strides: first its sandy bed, then what lies over it. */
  'wild-pool-sand': { size: [13, 0.2, 10], stretch: 1.6, fine: (m) => pool(m, 1, 26, 0.1), plain: (m) => pool(m, 1, 10, 0.1) },
  'wild-pool': { size: [13, 0.2, 10], stretch: 1.6, fine: (m) => pool(m, 0.76, 26, 0.17), plain: (m) => pool(m, 0.76, 10, 0.17) },
};
function pool(m: Model, k: number, n: number, y: number) {
  const p = (i: number): V => { const a = ((i % n) / n) * TAU, r = k * (1 + 0.08 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5)); return [5.8 * r * Math.cos(a), y, 4.4 * r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) m.at(1).tri([0, y, 0], p(i + 1), p(i));
}
