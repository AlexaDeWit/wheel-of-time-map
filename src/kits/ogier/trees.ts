// Great Trees at their true size, the ordinary wood between them, and the stump in the middle of the town.
// All of it is named wild-something: nobody has to tend a tree for it to stand, so a ruin keeps them.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { tube } from './stone';

const TAU = Math.PI * 2;
/** Radius of a Great Tree's trunk: sixty feet through above its buttresses, and ridged all the way up. */
const BOLE = 330;
const girth = (a: number, y: number, rich = true) => {
  const up = Math.max(0, y), flare = Math.exp(-up / 24), rib = Math.max(0, Math.cos(a * 4.5 + 0.5 * Math.sin(a * 2))) ** 2 + 0.6 * Math.max(0, Math.cos(a * 4 + 2)) ** 4;
  return 29 * (1 - (0.34 * up) / BOLE) + flare * (3 + 15 * rib) + (rich ? 1.7 * (Math.abs(Math.sin(a * 11 + 0.006 * up)) - 0.6) + 0.7 * Math.sin(a * 5 + up * 0.03) : 0);
};
const RISE = [-5, 0, 3, 7, 12, 18, 26, 37, 52, 72, 98, 130, 168, 210, 255, 295, BOLE];
function bole(m: Model, sides: number, rise: readonly number[], rich: boolean) {
  const p = (i: number, y: number): V => { const a = ((i % sides) / sides) * TAU, r = girth(a, y, rich); return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let k = 1; k < rise.length; k++) for (let i = 0; i < sides; i++) m.at(rich ? (i % 3 === 0 ? 0.78 : i % 3 === 1 ? 1.06 : 0.98) * (0.95 + 0.1 * chance(i, k)) : 0.95).quad(p(i + 1, rise[k - 1]), p(i, rise[k - 1]), p(i, rise[k]), p(i + 1, rise[k]));
}
/** Long plates of bark on its lowest hundred feet. */
function bark(m: Model) {
  for (let i = 0; i < 320; i++) {
    const a = (i / 320) * TAU * 7.03, y = 92 * chance(i, 1) ** 1.3, h = 7 + 12 * chance(i, 2), w = 0.9 + 1.2 * chance(i, 3);
    const q = (s: number, t: number, o: number): V => { const yy = y + h * t, b = a + 0.02 * Math.sin(yy * 0.2 + i), r = girth(b, yy) + o, c = b + (s * w * (1 - 0.75 * Math.abs(2 * t - 1))) / r; return [r * Math.cos(c), yy, r * Math.sin(c)]; };
    for (const [u, v] of [[0, 0.5], [0.5, 1]]) m.at(1.08 + 0.12 * chance(i, 4)).quad(q(0, u, 1), q(-1, u, 0), q(-1, v, 0), q(0, v, 1)).at(0.74).quad(q(1, u, 0), q(0, u, 1), q(0, v, 1), q(1, v, 0));
  }
}
/** The limbs, from y = 0 where the trunk ends up into the crown. Or the boughs that fork from them, out among the leaves. */
function limbs(m: Model, rich: boolean, forks = false) {
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.3 * chance(i, 20), far = 92 + 26 * chance(i, 21), high = 34 + 34 * chance(i, 22);
    const at = (t: number, b = a): V => [far * t * Math.cos(b + 0.15 * t), -42 + (42 + high) * t ** 0.72, far * t * Math.sin(b + 0.15 * t)];
    if (!rich) { tube(m, [at(0.1), at(1)], (t) => 8 - 5.4 * t, 3, 0.95); continue; }
    if (!forks) tube(m, [0.06, 0.2, 0.36, 0.55, 0.78, 1].map((t) => at(t)), (t) => 8.6 - 6.4 * t, 7, 0.95, true);
    else for (const s of [-1, 1]) { const o = at(0.5), e = at(1.05, a + s * 0.3); tube(m, [o, [(o[0] + e[0]) / 2, (o[1] + e[1]) / 2 + 9, (o[2] + e[2]) / 2], [e[0], e[1] + 12, e[2]]], (t) => 3.9 - 2.8 * t, 5, 0.95); }
  }
  if (!forks) tube(m, rich ? [[0, -6, 0], [4, 50, -3], [-2, 110, 2], [0, 165, 0]] : [[0, -6, 0], [0, 165, 0]], (t) => 19 - 15 * t, rich ? 9 : 4, 0.95, rich);
}
/** A level spread of leaves, domed above and dark beneath. With `sprays`, only those: twigs of leaves that lap over each other on top of it. */
function pad(m: Model, n: number, rows: number, sprays: number, soft: number) {
  const R = 50, edge = (a: number) => R * (0.86 + 0.09 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7));
  const top = (a: number, t: number): V => { const r = edge(a) * t, x = r * Math.cos(a), z = r * Math.sin(a); return [x, 7 + 23 * (1 - t ** 2.6) ** 0.8 + soft * 2.4 * (1 - t) * Math.sin(x * 0.19 + 1) * Math.cos(z * 0.17) + soft * 1.4 * Math.sin(x * 0.4 + z * 0.3) * (1 - t * t), z]; };
  const low = (a: number, t: number): V => { const r = edge(a) * t; return [r * Math.cos(a), 7 - 5 * (1 - t * t) + soft * 1.8 * Math.sin(a * 5 + t * 9) * (1 - t), r * Math.sin(a)]; };
  if (!sprays) for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 1) % n / n) * TAU;
    for (let k = 0; k < rows; k++) { const t = Math.sin(((k / rows) * Math.PI) / 2), u = Math.sin((((k + 1) / rows) * Math.PI) / 2); m.at((1.08 - 0.3 * u) * (soft ? 0.95 + 0.1 * chance(i, k) : 1.07)); if (k) m.quad(top(a, t), top(b, t), top(b, u), top(a, u)); else m.tri(top(a, 0), top(b, u), top(a, u)); }
    const q = soft ? 2 : 1; for (let k = 0; k < q; k++) { const t = k / q, u = (k + 1) / q; m.at(0.55); if (k) m.quad(low(b, t), low(a, t), low(a, u), low(b, u)); else m.tri(low(0, 0), low(a, u), low(b, u)); }
  }
  for (let i = 0; i < sprays; i++) {
    const a = i * 2.39996, t = Math.sqrt((i + 0.5) / sprays), p = top(a, Math.min(0.999, t)), l = 3.2 + 2.6 * chance(i, 30), w = l * 0.5, c = Math.cos(a), s = Math.sin(a), lean = 0.35 + 1.1 * t * t;
    const tip: V = [p[0] + c * l, p[1] + 1.5 - l * lean, p[2] + s * l], back: V = [p[0] - c * l * 0.3, p[1] + 1.1, p[2] - s * l * 0.3], L: V = [p[0] - s * w, p[1] + 0.3 - lean, p[2] + c * w], r: V = [p[0] + s * w, p[1] + 0.3 - lean, p[2] - c * w], g = (1.12 - 0.26 * t) * (0.9 + 0.32 * chance(i, 31));
    m.at(g).tri(back, L, tip).at(g * 0.9).tri(back, tip, r);
    m.at(0.6).tri(r, tip, L); // and from below
  }
}
/** A root along z, thickest at -50, where it leaves the trunk. */
function root(m: Model, rich: boolean) {
  const at = (z: number): V => { const t = (z + 50) / 100; return [7 * Math.sin(t * 5.2) * t ** 0.6, 1.7 - 2.1 * t + (rich ? 0.35 * Math.sin(z * 0.31) : 0), z]; }, r = (t: number, a: number) => (3.1 - 2.5 * t) * (rich ? 1 + 0.1 * Math.sin(a * 3 + t * 20) : 1);
  tube(m, Array.from({ length: rich ? 27 : 8 }, (_, i) => at(-50 + (100 * i) / (rich ? 26 : 7))), r, rich ? 9 : 4);
  for (const [z, s, l] of [[-12, 1, 34], [8, -1, 30], [24, 1, 20]] as const) {
    const o = at(z), k = (1.9 * l) / 34, pts = (rich ? [0, 0.25, 0.5, 0.75, 1] : [0, 1]).map((t): V => [o[0] + s * l * 0.62 * t ** 0.8, 0.7 - 1.3 * t, z + l * t]);
    tube(m, pts, (t) => k * (1 - 0.8 * t), rich ? 7 : 3);
  }
}
/** The trunk of an oak or a beech, a hundred feet tall at most, with its first boughs. */
function trunk(m: Model, rich: boolean) {
  const n = rich ? 14 : 5, ys = rich ? [-2, 0, 1.5, 4, 9, 17, 27, 37, 46] : [-2, 2, 12, 46];
  const p = (i: number, y: number): V => { const a = ((i % n) / n) * TAU, r = (2.5 - 0.026 * y) + 1.7 * Math.exp(-Math.max(0, y) / 2.4) * (rich ? 0.6 + 0.7 * Math.max(0, Math.cos(a * 4)) : 1) + (rich ? 0.16 * (i % 2 ? 1 : -1) : 0); return [r * Math.cos(a) + 0.5 * Math.sin(y * 0.09), y, r * Math.sin(a) + 0.4 * Math.sin(y * 0.12)]; };
  for (let k = 1; k < ys.length; k++) for (let i = 0; i < n; i++) m.at(rich ? (i % 2 ? 1.06 : 0.84) : 0.95).quad(p(i + 1, ys[k - 1]), p(i, ys[k - 1]), p(i, ys[k]), p(i + 1, ys[k]));
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + 0.5, y = 22 + i * 3.6, l = 15 - i * 0.9, e: V = [l * Math.cos(a), y + 11, l * Math.sin(a)], o: V = [Math.cos(a), y, Math.sin(a)]; tube(m, rich ? [o, [e[0] * 0.5, y + 4, e[2] * 0.5], e] : [o, e], (t) => 0.95 - 0.7 * t, rich ? 5 : 3, 0.9); }
}
const BOUGHS = [[0, 27, 0, 14.5], [12, 16, 5, 13], [-8, 17, 11, 13], [-11, 14, -8, 13.5], [7, 18, -12, 12.5], [1, 10, 1, 13]] as const;
/** Its leaves: boughs that run into each other, each in sprays. */
function crown(m: Model, sides: number, rows: number, sprays: number) {
  BOUGHS.forEach(([x, y, z, r], b) => {
    const p = (i: number, k: number): V => { const a = ((i % sides) / sides) * TAU, e = (k / rows) * Math.PI - Math.PI / 2, q = r * (sprays ? 0.9 + 0.13 * Math.sin(a * 3 + b + k) : 0.97); return [x + q * Math.cos(e) * Math.cos(a), y + 0.82 * q * Math.sin(e), z + q * Math.cos(e) * Math.sin(a)]; };
    for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) { m.at(0.66 + (0.46 * (k + 0.5)) / rows + 0.006 * (y - 14)); if (k) m.tri(p(i + 1, k), p(i, k), p(i, k + 1)); if (k < rows - 1) m.tri(p(i + 1, k), p(i, k + 1), p(i + 1, k + 1)); }
    for (let i = 0; i < sprays; i++) {
      const u = 1 - (1.86 * (i + 0.5)) / sprays, a = i * 2.39996 + b, c = Math.sqrt(1 - u * u), n: V = [c * Math.cos(a), u, c * Math.sin(a)], l = 3.8 + 2 * chance(i, b), w = l * 0.56, q = r * 0.97, o: V = [x + n[0] * q, y + n[1] * q * 0.82, z + n[2] * q];
      const s: V = [-Math.sin(a), 0, Math.cos(a)], tip: V = [o[0] + n[0] * l * 0.8, o[1] + 0.4 - l * 0.55, o[2] + n[2] * l * 0.8], back: V = [o[0] + n[0] * 0.4, o[1] + 0.8, o[2] + n[2] * 0.4], g = 0.8 + 0.34 * (u * 0.5 + 0.5) + 0.14 * chance(b, i);
      m.at(g).tri(back, [o[0] + s[0] * w, o[1] - 0.6, o[2] + s[2] * w], tip).at(g * 0.88).tri(back, tip, [o[0] - s[0] * w, o[1] - 0.6, o[2] - s[2] * w]);
      const left: V = [o[0] + s[0] * w, o[1] - 0.6, o[2] + s[2] * w], right: V = [o[0] - s[0] * w, o[1] - 0.6, o[2] - s[2] * w]; m.at(g * 0.7); if (u > 0.5) m.tri(back, tip, left).tri(back, right, tip); // The highest stand up so far that one sees them from behind
    }
  });
}
function pine(m: Model, tiers: number, n: number) {
  for (let k = 0; k < tiers; k++) {
    const y = 20 + (46 * k) / tiers, r = 11.5 * (1 - k / (tiers + 0.6)) ** 0.8, h = 62 / tiers;
    for (let i = 0; i < n; i++) { const a = ((i + 0.5 * (k % 2)) / n) * TAU, b = a + TAU / n, c = (a + b) / 2, q = r * (n > 8 ? 0.84 + 0.3 * chance(i, k) : 1), R = r * 0.66, top: V = [0, y + h, 0], tip: V = [q * Math.cos(c), y - q * 0.3, q * Math.sin(c)], A: V = [R * Math.cos(a), y + h * 0.12, R * Math.sin(a)], B: V = [R * Math.cos(b), y + h * 0.12, R * Math.sin(b)]; m.at(0.82 + 0.3 * (k / tiers) + 0.1 * chance(i, k)).tri(top, tip, A).at(0.74 + 0.3 * (k / tiers)).tri(top, B, tip).at(0.5).tri([0, y, 0], A, tip).tri([0, y, 0], tip, B); }
  }
}
function fern(m: Model) {
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, l = 2 + 0.9 * chance(i, 60), at = (t: number, s: number): V => { const r = l * t, w = s * 0.46 * Math.sin(Math.min(1, t * 1.25 + 0.1) * Math.PI) ; return [r * Math.cos(a) - w * Math.sin(a), 2.3 * Math.sin(t * 2.5) * (0.7 + 0.3 * chance(i, 61)), r * Math.sin(a) + w * Math.cos(a)]; };
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const p = [at(k / 6, 0), at((k + 0.15) / 6, s), at((k + 1) / 6, 0)] as const; m.at(0.85 + 0.07 * k); if (s > 0) m.tri(p[0], p[1], p[2]).tri(p[2], p[1], p[0]); else m.tri(p[2], p[1], p[0]).tri(p[0], p[1], p[2]); }
  }
}
const STUMP = 145, TALL = 9.6;
const rim = (a: number, rich = true) => STUMP * (1 + 0.022 * Math.sin(a * 5 + 1) + 0.014 * Math.sin(a * 11)) + (rich ? 1.1 * Math.sin(a * 46) : 0);
function stump(m: Model, n: number, rows: readonly (readonly [number, number])[], rich: boolean) {
  const p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, r = rim(a, rich) + rows[k][1] * (rich ? 1 + 0.9 * Math.max(0, Math.cos(a * 17)) ** 3 : 1); return [r * Math.cos(a), rows[k][0], r * Math.sin(a)]; };
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < n; i++) m.at(rich ? (i % 2 ? 1.08 : 0.82) * (0.95 + 0.1 * chance(i, k)) : 0.95).quad(p(i + 1, k - 1), p(i, k - 1), p(i, k), p(i + 1, k));
}
/** Its top, worn as smooth as a floor, with its rings. */
function rings(m: Model, n: number, rows: number) {
  const p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rows, r = (rim(a, false) - 0.6) * t; return [r * Math.cos(a) + 9 * (1 - t) * t, TALL, r * Math.sin(a) - 6 * (1 - t) * t]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { m.at(rows > 9 ? [1.04, 0.9, 1, 0.94, 1.06, 0.87, 1.02][k % 7] : 0.975); if (k) m.quad(p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), p(i, k)); else m.tri(p(0, 0), p(i + 1, 1), p(i, 1)); }
}
export const STUMP_R = STUMP;
export const trees: Forms = {
  'wild-great-trunk': { size: [84, BOLE, 84], stretch: 1.5, fine: (m) => bole(m, 66, RISE, true), plain: (m) => bole(m, 24, [-5, 6, 24, 62, 160, BOLE], false) },
  'wild-great-bark': { size: [84, BOLE, 84], stretch: 1.5, fine: bark, plain: 'bare' },
  'wild-great-limbs': { size: [240, 200, 240], stretch: 1.7, fine: (m) => limbs(m, true), plain: (m) => limbs(m, false) },
  'wild-great-boughs': { size: [240, 200, 240], stretch: 1.7, fine: (m) => limbs(m, true, true), plain: 'bare' },
  'wild-great-leaves': { size: [100, 30, 100], stretch: 3.3, fine: (m) => pad(m, 16, 4, 0, 1), plain: (m) => pad(m, 9, 2, 0, 0) },
  'wild-great-sprays': { size: [100, 30, 100], stretch: 3.3, fine: (m) => pad(m, 0, 0, 780, 1), plain: 'bare' },
  'wild-great-root': { size: [28, 6, 100], stretch: 1.6, fine: (m) => root(m, true), plain: (m) => root(m, false) },
  'wild-trunk': { size: [9, 46, 9], stretch: 2.6, fine: (m) => trunk(m, true), plain: (m) => trunk(m, false) },
  'wild-crown': { size: [50, 42, 50], stretch: 2.3, fine: (m) => crown(m, 7, 5, 112), plain: (m) => crown(m, 5, 4, 0) },
  'wild-pine': { size: [23, 70, 23], stretch: 1.8, fine: (m) => pine(m, 12, 15), plain: (m) => pine(m, 4, 6) },
  'wild-fern': { size: [5.4, 2.3, 5.4], stretch: 1.6, fine: fern, plain: 'bare' },
  'wild-stump': { size: [300, TALL, 300], stretch: 1.3, fine: (m) => stump(m, 184, [[-2, 9], [0, 5.5], [2.2, 2.4], [5, 0.8], [TALL, 0], [TALL - 0.03, -6]], true), plain: (m) => stump(m, 38, [[-2, 9], [2.2, 3], [TALL, 0], [TALL - 0.03, -6]], false) },
  'wild-stump-top': { size: [300, TALL, 300], stretch: 1.3, fine: (m) => rings(m, 46, 28), plain: (m) => rings(m, 23, 3) },
};
