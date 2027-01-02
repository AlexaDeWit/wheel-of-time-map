// The tree in the palace garden from which Elayne and Gawyn watch Logain go by (EotW 39, 40): towering, in full leaf though it is
// winter everywhere else, and with limbs that one can climb. Its front, +z, reaches out over the garden wall.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { tube } from '../ogier/stone';
import { both } from './palace-parts';

/** Where somebody who sits on the limb over the wall has their eyes, in feet from the foot of the trunk. */
export const PERCH: V = [-2.5, 24.5, 5];
/** Limbs: where each leaves the trunk, and where it ends. The low ones go round the trunk like a stair. */
const LIMBS: readonly (readonly [from: number, to: V, r: number])[] = [
  [5, [-9, 9, -11], 0.75], [8.5, [11, 12.5, -7], 0.75], [12, [-15, 16.5, 2], 0.72], [15.5, [14, 20, 2], 0.7],
  [18.5, [-3, 24, 23], 0.9], [20, [8, 29, 19], 0.7], [22, [-4, 29, -18], 0.7], [27, [-17, 35, 7], 0.6], [29, [16, 37, -6], 0.6], [33, [3, 42, 14], 0.5],
];
/** The crown, in rounds of leaves: the middle, the half width and the half height. None hangs between the perch and the road. */
export const LEAVES: readonly (readonly [at: V, r: number, h: number])[] = [
  [[-3, 33, 21], 9, 6], [[9, 36, 16], 10, 7], [[-15, 37, 9], 11, 8], [[16, 38, -5], 11.5, 9], [[-6, 34, -17], 11.5, 8.5], [[-10, 15, -13], 5.5, 4], [[12, 17, -10], 5, 4],
  [[0, 39, 0], 12, 8], [[4, 44, 12], 12, 9], [[-7, 46, -5], 12.5, 9.5], [[8, 47, -9], 11.5, 9], [[1, 53, 1], 11, 8.8],
];
const axis = (y: number): V => [0.5 * Math.sin(y * 0.11), y, 0.9 * Math.sin(y * 0.07)];
const girth = (y: number, a: number) => 2.1 * (1 - y / 62) + 1.3 * Math.exp(-Math.max(0, y) / 2.2) * (0.7 + 0.5 * Math.cos(a * 4));
function trunk(m: Model, rich: boolean) {
  const ys = rich ? [-1, 0.6, 2, 4.5, 9, 15, 22, 30, 39, 48] : [-1, 2.5, 20, 48];
  tube(m, ys.map(axis), (t, a) => girth(-1 + 49 * t ** (rich ? 1.9 : 1.6), a) * (rich ? 1 + 0.07 * Math.cos(a * 7) : 1), rich ? 14 : 5);
}
function limbs(m: Model, rich: boolean) {
  for (const [i, [from, to, r]] of LIMBS.entries()) {
    const o = axis(from), at = (t: number): V => [o[0] + (to[0] - o[0]) * t, from + (to[1] - from) * t ** 1.5 + (rich ? 0.35 * Math.sin(t * 9 + i) * t : 0), o[2] + (to[2] - o[2]) * t];
    tube(m, (rich ? [0, 0.2, 0.42, 0.65, 0.85, 1] : [0, 1]).map(at), (t) => r * (1 - 0.66 * t), rich ? 7 : 3, 0.95, rich);
    if (rich) for (const s of [-1, 1]) { const b = at(0.62), e = at(1), x = e[0] - b[0], z = e[2] - b[2]; tube(m, [b, [b[0] + x * 0.5 - s * z * 0.45, b[1] + 1.8, b[2] + z * 0.5 + s * x * 0.45], [b[0] + x * 0.9 - s * z * 0.7, b[1] + 4.5, b[2] + z * 0.9 + s * x * 0.7]], (t) => r * 0.42 * (1 - 0.7 * t), 4, 0.9); }
  }
}
function leaves(m: Model, sides: number, rows: number, sprays: number) {
  LEAVES.forEach(([[x, y, z], r, h], b) => {
    const p = (i: number, k: number): V => { const a = ((i % sides) / sides) * 2 * Math.PI, e = (k / rows - 0.5) * Math.PI, q = sprays ? 0.9 + 0.1 * Math.sin(a * 3 + b + k) : 0.97; return [x + r * q * Math.cos(e) * Math.cos(a), y + h * q * Math.sin(e), z + r * q * Math.cos(e) * Math.sin(a)]; };
    for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) { m.at(0.66 + (0.46 * (k + 0.5)) / rows); if (k) m.tri(p(i + 1, k), p(i, k), p(i, k + 1)); if (k < rows - 1) m.tri(p(i + 1, k), p(i, k + 1), p(i + 1, k + 1)); }
    for (let i = 0; i < sprays; i++) {
      const u = 1 - (1.9 * (i + 0.5)) / sprays, a = i * 2.39996 + b, c = Math.sqrt(1 - u * u), n: V = [c * Math.cos(a), u, c * Math.sin(a)], o: V = [x + n[0] * r * 0.94, y + n[1] * h * 0.94, z + n[2] * r * 0.94], l = 2 + chance(i, b), w = l * 0.5;
      const back: V = [o[0], o[1] + 0.5, o[2]], tip: V = [o[0] + n[0] * l * 0.8, o[1] + 0.3 - l * 0.4, o[2] + n[2] * l * 0.8], L: V = [o[0] - Math.sin(a) * w, o[1] - 0.3, o[2] + Math.cos(a) * w], R: V = [o[0] + Math.sin(a) * w, o[1] - 0.3, o[2] - Math.cos(a) * w], g = 0.84 + 0.17 * (u + 1) + 0.14 * chance(b, i);
      m.at(g).tri(back, L, tip).at(g * 0.88).tri(back, tip, R).at(g * 0.7).tri(tip, L, R);
    }
  });
}
export const climbingTree: Forms = {
  'climb-trunk': both([6.4, 48, 6.4], [1.4, 1.1, 1.4], trunk, 1),
  'climb-limbs': both([36, 43, 42], 1.2, limbs, 0.6),
  'climb-leaves': { size: [55, 62, 60], stretch: 1.2, fine: (m) => leaves(m, 11, 6, 26), plain: (m) => leaves(m, 5, 3, 0), keep: 1 },
};
