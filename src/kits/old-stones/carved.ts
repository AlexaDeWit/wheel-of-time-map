// Great statues, in the pieces that are left: heads, a bust, fists with swords, a hand round a ball, the river's kings.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { limb } from '../aridhol/stone-parts';

const TAU = Math.PI * 2;
/** Weather darkens what faces down and aside and bleaches what faces up, so a carving can be read on its shaded side too. */
function weather(m: Model, tip?: (p: V) => V) {
  for (let i = 0; i < m.pos.length; i += 9) {
    const p = m.pos.slice(i, i + 9), u = [0, 1, 2].map((k) => p[3 + k] - p[k]), v = [0, 1, 2].map((k) => p[6 + k] - p[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
    const k = 0.98 + 0.5 * ((n[0] * -0.62 + n[1] * 0.68 + n[2] * 0.3) / l - 0.14); for (let j = 0; j < 3; j++) m.shade[i / 3 + j] *= Math.max(0.42, Math.min(1.34, k));
  }
  if (tip) shift(m, 0, tip);
}
const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}, tip?: (p: V) => V): Form => ({ size, stretch: 2, fine: (m) => { draw(m, true); weather(m, tip); }, plain: (m) => { draw(m, false); weather(m, tip); }, ...more });
interface Face { hair?: boolean; beard?: boolean; /** The mouth drawn wide, in pain or rage. */ grim?: boolean; /** Daggers, standing in a ring. */ crown?: boolean; /** A plain band with points. */ band?: boolean; crack?: boolean; /** 0 as carved, 1 as good as gone. */ worn?: number; seed?: number }
const bell = (d: number, s: number) => Math.exp(-(d * d) / (2 * s * s));
/** How far the skin stands out of an egg: u round the head from the nose, v up from the middle of the face, both in radians. */
function relief(u: number, v: number, { hair, beard, grim, crack, worn = 0, seed = 0 }: Face) {
  const U = Math.abs(u), k = 1 - worn; let d = 0;
  if (U < 1.3) {
    d += k * (bell(u, 0.095) * (v < 0.16 && v > -0.3 ? 0.09 + 0.19 * Math.max(0, (0.16 - v) / 0.36) * (v < -0.2 ? Math.max(0, 1 - (-0.2 - v) / 0.09) : 1) : 0)
      + 0.1 * bell(U - 0.34, 0.24) * bell(v - (grim ? 0.2 - 0.12 * (0.34 - U) : 0.21), 0.06) - 0.14 * bell(U - 0.37, 0.18) * bell(v - 0.07, 0.085) + 0.085 * bell(U - 0.37, 0.1) * bell(v - 0.06, 0.05) + 0.04 * bell(U - 0.52, 0.18) * bell(v + 0.14, 0.12) + 0.06 * bell(u, 0.24) * bell(v + 0.78, 0.13));
    if (grim) { const w = -0.45 - 0.4 * u * u; d += k * (-0.15 * bell(U, 0.24) * bell(v - w, 0.065) + 0.06 * bell(U, 0.3) * (bell(v - w - 0.13, 0.04) + bell(v - w + 0.13, 0.05)) + 0.035 * bell(U - 0.44 - 0.3 * (-0.2 - v), 0.06) * bell(v + 0.34, 0.16)); }
    else d += k * (0.075 * bell(u, 0.19) * (bell(v + 0.38, 0.035) + bell(v + 0.475, 0.04)) - 0.045 * bell(u, 0.24) * bell(v + 0.428, 0.02));
  }
  const line = 0.62 - 0.18 * bell(U - 1.1, 0.35); // where the hair begins
  if (v > line || (U > (hair ? 0.98 : 1.25) && v > (hair ? -2 : -0.25))) d += (0.08 + 0.035 * Math.sin(u * 15 + 2.5 * Math.sin(v * 4) + seed)) * (1 - 0.6 * worn) + (hair && v < 0 ? 0.16 * Math.min(1, -v) : 0);
  if (beard && v < -0.3 && U < 1.35 && !(U < 0.3 && v > -0.52)) d += (0.13 + 0.3 * Math.max(0, -v - 0.5) * bell(u, 0.8) + 0.035 * Math.sin(u * 17 + v * 6)) * Math.min(1, (-0.3 - v) * 8);
  if (crack) d -= 0.16 * bell(u + 0.55 - 0.35 * v + 0.05 * Math.sin(v * 17), 0.035);
  return d + worn * 0.03 * Math.sin(u * 5 + seed) * Math.sin(v * 7 + seed * 2);
}
const ROWS = [-1.5, -1.12, -0.9, -0.76, -0.64, -0.55, -0.48, -0.43, -0.38, -0.3, -0.24, -0.18, -0.11, -0.03, 0.04, 0.09, 0.15, 0.21, 0.28, 0.4, 0.58, 0.8, 1.1, 1.571], PLAIN = [-1.5, -0.7, -0.1, 0.35, 1, 1.571];
/** Where soot and wet have settled in the cuts: under the brow and the lower lid, in the eye, beside and under the nose, between the lips. */
const stain = (u: number, v: number, { grim, beard, worn = 0 }: Face) => {
  const U = Math.abs(u), w = -0.45 - 0.4 * u * u;
  return 1 - (1 - 0.85 * worn) * Math.min(0.66, 0.62 * bell(U - 0.37, 0.19) * bell(v - 0.125, 0.032) + 0.34 * bell(U - 0.37, 0.15) * bell(v - 0.005, 0.03) + 0.5 * bell(U - 0.35, 0.055) * bell(v - 0.065, 0.03) + 0.4 * bell(U, 0.15) * bell(v + 0.275, 0.025) + 0.3 * bell(U - 0.19, 0.045) * bell(v + 0.08, 0.12)
    + (grim ? 0.9 * bell(U, 0.26) * bell(v - w, 0.055) : 0.6 * bell(U, 0.2) * bell(v + 0.405, 0.022) + 0.22 * bell(U, 0.16) * bell(v + 0.52, 0.03)) + (beard ? 0.2 * bell(U - 0.62, 0.1) * bell(v + 0.34, 0.06) : 0));
};
/** A head ten feet high that looks along +z, its chin at y = 0. */
export const head = (f: Face, tone = 1) => (m: Model, rich: boolean, at: V = [0, 0, 0], k = 1) => {
  const n = rich ? 42 : 7, rows = rich ? ROWS : PLAIN, round = (i: number) => { const s = ((i / n) * 2 - 1); return Math.PI * s * (0.52 + 0.48 * s * s); };
  const p = (i: number, j: number): V => { const a = round(i), e = rows[j], d = 1 + relief(a, e, f), low = Math.max(0, -e), c = Math.cos(e); return [at[0] + k * 3.9 * d * Math.sin(a) * c * (1 - 0.16 * low * low), at[1] + k * (4.9 + 5 * Math.sin(e) * (e > 0 ? 1 + 0.5 * (d - 1) : d)), at[2] + k * (4.4 * d * Math.cos(a) * c * (1 - 0.06 * low) + 0.25 * low)]; };
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1), u = (round(i) + round(i + 1)) / 2, v = (rows[j] + rows[j + 1]) / 2, deep = rich ? relief(u, v, f) : 0;
    m.at(tone * (rich ? stain(u, v, f) : 1) * (0.97 + 0.9 * Math.max(-0.5, Math.min(0.12, deep * (v > 0.6 || Math.abs(u) > 1 ? 0.6 : 2.6)))));
    if (j === rows.length - 2) m.tri(a, b, c); else if (j === 0) m.tri(b, c, a).tri(a, c, d); else m.quad(a, b, c, d);
  }
  const g = (q: V): V => [at[0] + k * q[0], at[1] + k * q[1], at[2] + k * q[2]];
  if (f.crown) for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU, x = 3.75 * Math.sin(t), z = 4.15 * Math.cos(t), broken = i === 4 || i === 9; m.at(1.06).beam(g([x, 7, z]), g(rich || broken ? [x * 1.18, broken ? 8.4 : 10.4, z * 1.18] : [x * 1.27, 11.8, z * 1.27]), 0.5 * k, 0.2 * k); if (rich && !broken) m.at(1.1).beam(g([x * 1.18, 10.4, z * 1.18]), g([x * 1.27, 11.8, z * 1.27]), 0.24 * k, 0.12 * k); if (rich) m.at(0.9).beam(g([x * 1.03 - 0.8 * Math.cos(t), 8.5, z * 1.03 + 0.8 * Math.sin(t)]), g([x * 1.03 + 0.8 * Math.cos(t), 8.5, z * 1.03 - 0.8 * Math.sin(t)]), 0.3 * k, 0.4 * k); }
  if (f.band) for (let i = 0; i < (rich ? 14 : 6); i++) { const t = (i / (rich ? 14 : 6)) * TAU, s = TAU / (rich ? 28 : 12), q = (a: number, y: number): V => g([4.35 * Math.sin(a), y, 4.85 * Math.cos(a)]); m.at(1.05).quad(q(t - s, 6.9), q(t + s, 6.9), q(t + s, 8.3), q(t - s, 8.3)).tri(q(t - s, 8.3), q(t + s, 8.3), q(t, 10.1)).at(0.7).tri(q(t + s, 8.3), q(t - s, 8.3), q(t, 10.1)); }
};
const shift = (m: Model, from: number, f: (p: V) => V) => { for (let i = from; i < m.pos.length; i += 3) { const q = f([m.pos[i], m.pos[i + 1], m.pos[i + 2]]); m.pos[i] = q[0]; m.pos[i + 1] = q[1]; m.pos[i + 2] = q[2]; } };
const pitch = (a: number) => ([x, y, z]: V): V => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const roll = (a: number) => ([x, y, z]: V): V => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
/** Shoulders in folds of stone, with the neck that a head of 1.6 sits on. Forty feet across, cut off by the ground. */
const shoulders = (m: Model, rich: boolean) => {
  const n = rich ? 48 : 12, cuts = rich ? [[-1, 19, 9.5], [3, 18.8, 9.4], [6.5, 17.6, 8.8], [9.5, 15, 8], [11.5, 11, 7], [12.8, 7.4, 5.8], [14, 5.4, 5], [19, 4.9, 4.7]] : [[-1, 19, 9.5], [8, 16.6, 8.6], [12.8, 7.4, 5.8], [19, 4.9, 4.7]];
  const p = (i: number, j: number): V => { const a = ((i % n) / n) * TAU, [y, rx, rz] = cuts[j], f = rich && y < 13 ? 1 + 0.035 * Math.sin(a * 16 + y * 0.35) : 1; return [rx * f * Math.cos(a), y + (rich && y < 13 ? 0.5 * Math.sin(a * 3 + y) : 0), -rz * f * Math.sin(a)]; };
  for (let j = 1; j < cuts.length; j++) for (let i = 0; i < n; i++) m.at(rich && cuts[j][0] < 13 ? 0.97 + 0.11 * Math.sin(((i + 0.5) / n) * TAU * 16 + cuts[j][0] * 0.35) : 0.97).quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j));
};
/** An arm out of the ground and a fist round a hilt. `blade` is how far it reaches: into the ground, or to where it broke. */
const swordArm = (blade: number, ring: boolean) => (m: Model, rich: boolean) => {
  const k = rich ? 14 : 5, tilt = -0.42, c = Math.cos(tilt), s = Math.sin(tilt), H = 20, on = (t: number, a: number, r: number): V => { const u = r * Math.cos(a), w = r * Math.sin(a); return [t * c - u * s, H + t * s + u * c, w]; };
  limb(m, rich ? [[-3.4, -2, -1.2], [-3, 3, -1.1], [-2.3, 8, -0.9], [-1.5, 12.5, -0.7], [-0.8, 15.6, -0.5]] : [[-3.4, -2, -1.2], [-0.8, 15.6, -0.5]], (t) => 3.5 - 1.35 * t + 0.35 * Math.sin(t * Math.PI), k, 1);
  if (rich) for (let i = 0; i < 2; i++) limb(m, Array.from({ length: 13 }, (_, j): V => { const t = (j / 12) * TAU, y = 11.6 + i * 1.3, r = 3.05 - i * 0.16; return [-1.7 + i * 0.25 + r * Math.cos(t), y + 0.3 * Math.sin(t), -0.7 - r * Math.sin(t)]; }), () => 0.3, 5, 1.08, false); // the cuff
  limb(m, [[-0.9, 15, -0.5], [-0.4, 17.4, -1.4], [0.1, 20, -2]], (t) => 2.3 + 0.35 * Math.sin(t * Math.PI), k, 0.98);
  for (let f = 0; f < 4; f++) { const t = -2.4 + f * 1.55, r = 1.95 - 0.1 * Math.abs(f - 1.2); limb(m, Array.from({ length: rich ? 11 : 3 }, (_, i) => on(t, -2 + (i / (rich ? 10 : 2)) * 4.5, r)), (q) => 0.84 * (1 - 0.18 * q) * (rich ? 1 + 0.09 * Math.cos(q * TAU * 2) : 1), rich ? 9 : 3, f % 2 ? 1.02 : 0.94); }
  limb(m, rich ? [on(-3.2, -1.6, 1.9), on(-1.6, -0.5, 2.35), on(0.4, 0.5, 2.7), on(2.2, 1, 2.7)] : [on(-3.2, -1.6, 1.9), on(2.2, 1, 2.7)], (q) => 0.95 - 0.25 * q, rich ? 9 : 3, 1.06); // the thumb, over them
  if (ring && rich) { limb(m, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * TAU; const q = on(0.7, 0.9, 1.9); return [q[0] + 1.0 * Math.cos(a) * c, q[1] + 1.0 * Math.sin(a) * 0.9, q[2] + 0.5 * Math.cos(a)] as V; }), () => 0.24, rich ? 5 : 3, 1.2, false); }
  m.at(1).beam(on(-5.6, 0, 0), on(4.6, 0, 0), 1.9, 1.9); m.at(1.08).beam(on(-7, 0, 0), on(-5.4, 0, 0), 3, 3).beam(on(5.2, 0, -6.6), on(5.2, 0, 6.6), 1.7, 1.5);
  const edge = (t: number, v: number): V => on(t, 0, v), B = 6, E = 6 + blade; // flat, with a ridge down the middle
  for (const q of [1, -1]) { const top = (t: number): V => { const [x, y] = on(t, 0, 0); return [x - q * 0.5 * s, y + q * 0.5 * c, 0]; }; for (const e of [1, -1]) { const a = edge(B, e * 2), b = edge(E, e * (blade > 30 ? 1.5 : 1.9)), d = top(B), g = top(E - (blade > 30 ? 0 : 1.4 * e)); m.at(e > 0 ? 1.04 : 0.9); if (q * e > 0) m.quad(a, b, g, d); else m.quad(b, a, d, g); } }
};
/** A palm and five fingers that hold a ball of ten feet from below. */
/** A hand that clutches a ball of ten feet: four fingers close together behind it and the thumb in front, out of a wrist that slants. */
const cup = (m: Model, rich: boolean) => {
  const R = 5, Y = 7.6, n = rich ? 12 : 3, at = (az: number, el: number, out: number): V => { const r = R + out; return [r * Math.cos(el) * Math.sin(az), Y + r * Math.sin(el), r * Math.cos(el) * Math.cos(az)]; };
  const bones = (t: number) => (rich ? 1 + 0.09 * Math.exp(-(((t - 0.36) / 0.07) ** 2)) + 0.07 * Math.exp(-(((t - 0.7) / 0.06) ** 2)) : 1);
  for (const [az, end, w] of [[2.3, 0.72, 1.2], [2.84, 1.02, 1.3], [3.4, 0.98, 1.3], [3.96, 0.62, 1.1], [-0.55, 0.3, 1.45]] as const) {
    const sides = rich ? 11 : 4, rings = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, a = az, el = -1 + (end + 1) * t, r = w * (1.12 - 0.3 * t) * bones(t) * (rich && i === n ? 0.62 : 1), c = at(a, el, w * (0.85 - 0.2 * t));
      return Array.from({ length: sides }, (_, j): V => { const q = (j / sides) * TAU + 0.4, x = r * Math.cos(q), y = -r * 0.94 * Math.sin(q); return [c[0] + x * Math.cos(a) + y * Math.cos(el) * Math.sin(a), c[1] + y * Math.sin(el), c[2] - x * Math.sin(a) + y * Math.cos(el) * Math.cos(a)]; });
    }), tip = at(az, end + 0.07, w * 0.6);
    m.at(0.97 + 0.03 * w); for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; for (let i = 1; i <= n; i++) m.quad(rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j]); m.tri(tip, rings[n][j], rings[n][k]); }
  }
  const sides = rich ? 28 : 7, palm = (rich ? [-1.5, -1.3, -1.1, -0.9, -0.74] : [-1.45, -0.8]).map((e): [number, number] => [(R + 1.7) * Math.cos(e), Y + (R + 1.7) * Math.sin(e)]);
  m.at(1).lathe([[0, palm[0][1]], ...palm, [R * Math.cos(-0.72), Y + R * Math.sin(-0.72)]], sides);
  limb(m, rich ? [[0, 2.6, 0], [-0.1, 1, -0.7], [-0.2, -1, -1.8], [-0.3, -3.5, -3]] : [[0, 2.6, 0], [-0.3, -3.5, -3]], (t) => 3.7 - 0.9 * Math.sin(Math.min(1, t * 1.5) * 1.57) + 0.3 * t, rich ? 18 : 6, 1);
};
/** A king or a queen of the river: a robe in folds, hands on the hilt of a sword that stands on its point. A hundred feet with the head. */
const robe = (seed: number, worn: number) => (m: Model, rich: boolean) => {
  const n = rich ? 40 : 7, cuts = [[0, 17, 9], [6, 15.5, 8.6], [20, 13.4, 7.6], [38, 12, 7], [50, 11, 6.5], [60, 12.2, 7], [70, 14, 7.4], [77, 13.6, 6.6], [81, 9, 5.4], [84, 4.6, 4.6], [90, 4, 4.2]].filter((_, i) => rich || i % 3 === 0 || i === 10);
  const fold = (a: number, y: number) => (1 - worn) * 0.07 * Math.sin(a * 13 + seed + 1.6 * Math.sin(y * 0.03 + seed)) * (y < 50 ? 1 : 0.35), p = (i: number, j: number): V => { const a = ((i % n) / n) * TAU, [y, rx, rz] = cuts[j], k = 1 + (rich ? fold(a, y) : 0) + worn * 0.04 * Math.sin(a * 4 + y * 0.2); return [rx * k * Math.cos(a), y, -rz * k * Math.sin(a)]; };
  for (let j = 1; j < cuts.length; j++) for (let i = 0; i < n; i++) m.at(0.98 + (rich ? 1.7 * fold(((i + 0.5) / n) * TAU, cuts[j][0]) : 0)).quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j));
  const k = rich ? 10 : 4; for (const s of [1, -1]) { limb(m, rich ? [[s * 12.5, 75, 0], [s * 15.6, 66, 2], [s * 15, 56, 5.4], [s * 8, 53, 9.4], [s * 1.5, 54.5, 10.6]] : [[s * 12.5, 75, 0], [s * 15.4, 57, 5], [s * 1.5, 54.5, 10.6]], (t) => 4 - 1.7 * t, k, 1); if (rich) limb(m, [[s * 13, 62, 4.6], [s * 12.6, 52, 6.6], [s * 12, 43, 6.8]], (t) => 3.4 - 2.4 * t, 8, 0.9); }
  limb(m, [[0, 52, 10.4], [0, 56.5, 11]], () => 3, k, 1.04); m.at(1.08).beam([0, 50, 10.6], [0, 64, 11], 1.5, 1.5).box(-7, 48.6, 9.6, 7, 50.6, 11.8).at(1).beam([0, 49, 10.7], [0, 0, 11.5], 3.4, 1.2);
};
/** The land behind a cliff: from the cliff's height it falls away to the back, steeper further down. Bays meet. */
const slope = (m: Model, rich: boolean) => {
  const rows = rich ? 10 : 4, cols = rich ? 4 : 1, h = (k: number): [number, number] => { const t = k / rows; return [120 * (1 - t) ** 1.25 * (1 + 0.45 * t), 130 - 260 * t]; };
  const bump = (i: number, k: number) => (rich && k && k < rows && i && i < cols ? 5 * chance(i, k + 40) - 2 : 0);
  for (let k = 0; k < rows; k++) for (let i = 0; i < cols; i++) { const [y0, z0] = h(k), [y1, z1] = h(k + 1), l = (i / cols - 0.5) * 80, r = ((i + 1) / cols - 0.5) * 80; m.at(rich ? 0.92 + 0.14 * chance(i, k) : 0.98).quad([l, y0 + bump(i, k), z0], [r, y0 + bump(i + 1, k), z0], [r, y1 + bump(i + 1, k + 1), z1], [l, y1 + bump(i, k + 1), z1]); }
  for (const u of [-40, 40]) for (let k = 0; k < rows; k++) { const [y0, z0] = h(k), [y1, z1] = h(k + 1); m.at(0.9); if (u < 0) m.quad([u, 0, z1], [u, 0, z0], [u, y0, z0], [u, y1, z1]); else m.quad([u, 0, z0], [u, 0, z1], [u, y1, z1], [u, y0, z0]); }
};
/** The face of a river cliff, in layers, 80 ft of it. Bays meet. */
const cliff = (m: Model, rich: boolean) => {
  const nx = rich ? 20 : 4, ny = rich ? 26 : 5, p = (i: number, j: number): V => { const x = -40 + (80 * i) / nx, y = -4 + (128 * j) / ny, u = (x / 80) * TAU, lay = Math.sin(y * 0.28 + 0.5 * Math.sin(u)) ** 3; return [x, y - (j === ny ? 3 + 3 * Math.sin(u * 2) : 0), 5 * Math.sin(u + y * 0.02) + 2.4 * Math.sin(u * 3 + 1) + 3.2 * lay + 2 * Math.sin(u * 2 + y * 0.13) - y * 0.07 + (rich ? 1.6 * (chance(i % nx, j) - 0.5) : 0)]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const y = -4 + (128 * (j + 0.5)) / ny; m.at(0.94 + 0.14 * Math.sin(y * 0.28) + (rich ? 0.1 * (chance(i, j + 40) - 0.5) : 0)).quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); }
  for (let i = 0; i < nx; i++) { const a = p(i, ny), b = p(i + 1, ny); m.at(1.02).quad(a, b, [b[0], 121, -40], [a[0], 121, -40]); }
  m.at(0.85).quad([40, -4, -40], [-40, -4, -40], [-40, 121, -40], [40, 121, -40]); // its back and its two sides, for where it stands alone
  for (const s of [1, -1]) for (let j = 0; j < ny; j++) { const a = p(s > 0 ? nx : 0, j), b = p(s > 0 ? nx : 0, j + 1), c: V = [b[0], b[1], -40], d: V = [a[0], a[1], -40]; m.at(0.88); if (s > 0) m.quad(a, d, c, b); else m.quad(b, c, d, a); }
};
/** Toes of a statue that was two hundred feet high, worn until they are boulders. */
const toes = (m: Model, rich: boolean) => { for (let i = 0; i < 5; i++) { const n = rich ? 18 : 6, r = [2.9, 2.2, 2, 1.8, 1.6][i], x = [-5.4, -0.6, 3.2, 6.6, 9.7][i], z = [1.4, 1.8, 1, -0.4, -2.2][i], rows = rich ? 9 : 3; const p = (a: number, j: number): V => { const t = ((a % n) / n) * TAU, e = (j / rows) * 1.5708, w = 1 + 0.06 * Math.sin(t * 3 + i * 2 + e * 4); return [x + r * w * Math.cos(e) * Math.cos(t), -0.4 + r * 1.25 * w * Math.sin(e), z - r * 1.9 * w * Math.cos(e) * Math.sin(t)]; }; for (let j = 0; j < rows; j++) for (let a = 0; a < n; a++) { m.at(0.94 + 0.12 * chance(a, j + i * 9)); if (j === rows - 1) m.tri(p(a, j), p(a + 1, j), p(0, rows)); else m.quad(p(a, j), p(a + 1, j), p(a + 1, j + 1), p(a, j + 1)); } } };

const H: Form['size'] = [8.6, 10.2, 10];
const face = (f: Face, size: Form['size'] = H, turn?: (p: V) => V) => both(size, head(f), { stretch: 10 }, turn);
export const carved: Forms = {
  'wild-head-giant': face({ beard: true, seed: 2, worn: 0.1 }, [8.6, 10.4, 11]), 'wild-head-grim': face({ beard: false, grim: true, seed: 5, worn: 0.15 }), 'wild-head-queen': face({ hair: true, crown: true, crack: true, seed: 1, worn: 0.15 }, [9.6, 12.4, 10.4]),
  /** On its back in the grass, looking up. */
  'wild-head-woman': face({ hair: true, worn: 0.42, seed: 3 }, [9.6, 9, 12], (p) => { const [x, y, z] = pitch(-1.25)([p[0], p[1] - 5, p[2]]); return [x, y + 1.6, z]; }),
  'wild-head-king': face({ beard: true, band: true, seed: 4, worn: 0.15 }, [9, 10.4, 11]), 'wild-head-queen-river': face({ hair: true, band: true, seed: 6, worn: 0.15 }, [9.6, 10.4, 10.4]), 'wild-head-worn': face({ beard: true, worn: 0.75, seed: 7 }, [8.6, 10.4, 11]),
  'wild-shoulders': both([39, 19, 19.5], shoulders), 'wild-sword-arm': both([42, 27, 14], swordArm(44, false)), 'wild-sword-broken': both([26, 27, 14], swordArm(9, true)),
  'wild-cup': both([14, 13, 14], cup, { stretch: 10 }), 'wild-ball': { size: [10, 10, 10], stretch: 10, fine: (m) => m.ball(0, 5, 0, 5, 40, 20), plain: (m) => m.ball(0, 5, 0, 5, 12, 6) },
  'wild-robe': both([34, 90, 22], robe(1, 0)), 'wild-robe-b': both([34, 90, 22], robe(4, 0.3)), 'wild-robe-worn': both([34, 90, 22], robe(7, 0.85)), 'wild-cliff': both([80, 124, 46], cliff, { stretch: 1.5 }), 'wild-slope': both([80, 120, 260], slope, { stretch: 1.6 }), 'wild-toes': both([21, 4, 12], toes, { stretch: 2.5 }),
};
export { roll, shift };
