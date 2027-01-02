// What stands on the grounds round the Black Tower's village: a dead tree and what hangs on it, posts to strike at, and the workshops' own things.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { ball, limb } from '../travelers/shapes';
import { board } from '../heraldry/banner';
import { SWORD } from '../heraldry/things';
import { two } from './stone-parts';

const TAU = Math.PI * 2;
/** Where cords are tied to the tree: each on a bough, so many feet up. */
export const BOUGHS: readonly V[] = [[8.6, 12.4, 2.6], [-7.8, 13.6, 4.4], [-2.4, 14.6, -8.8], [4.6, 15.8, -6.6], [10.9, 14.2, -2]];
/** A broad old tree without a leaf. Every bough forks twice, and the lowest are where the cords hang. */
const bare = (m: Model, rich: boolean) => {
  const sides = rich ? 8 : 4;
  m.at(0.85); limb(m, [[0, -1, 0, 2.5, 2.5], [0.1, 0.6, 0, 1.9, 1.9], [0.4, 5, 0.2, 1.35, 1.35], [0.1, 9.4, 0.1, 1.25, 1.2], [-0.4, 14, 0.2, 0.9, 0.9], [-0.1, 19, -0.4, 0.55, 0.55], [0.6, 25, -0.2, 0.12, 0.12]], rich ? 11 : 4, rich ? (u, v) => 0.8 + 0.3 * Math.abs(Math.sin(u * 19 + v * 2)) : 0.9);
  const bough = (from: V, to: V, r: number, deep: number, k: number): void => {
    const sag = (t: number): V => [from[0] + (to[0] - from[0]) * t + 0.5 * Math.sin(t * 5 + k), from[1] + (to[1] - from[1]) * (t + 0.28 * Math.sin(t * Math.PI)), from[2] + (to[2] - from[2]) * t + 0.5 * Math.cos(t * 4 + k)], a = sag(0), b = sag(0.5), c = sag(1);
    if (!rich && deep < 2) { m.at(0.9).beam([...a], [...c], r * 0.8, r * 0.8, false); return; }
    m.at(0.84 + 0.2 * chance(k, 3)); limb(m, [[...a, r, r], [...b, r * 0.72, r * 0.72], [...c, r * 0.34, r * 0.34]] as const, Math.max(3, deep === 2 ? sides - 2 : sides - 5), 1);
    if (!deep || (!rich && deep < 2)) return;
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]) * 0.56, way = Math.atan2(to[2] - from[2], to[0] - from[0]);
    for (const [i, at] of ([[0, b], [1, b], [2, c]] as const)) { const turn = way + (i === 0 ? 0.75 : i === 1 ? -0.7 : 0.2 * (chance(k, 9) - 0.5)) + 0.3 * (chance(k, i) - 0.5); bough(at, [at[0] + long * Math.cos(turn), at[1] + long * (0.55 + 0.5 * chance(k, i + 4)), at[2] + long * Math.sin(turn)], r * (i === 2 ? 0.34 : 0.42), deep - 1, k * 3 + i + 1); }
  };
  for (const [i, [x, y, z]] of BOUGHS.entries()) bough([0.1, 7.6 + i * 1.5, 0.1], [x * 1.12, y + 0.35, z * 1.12], 0.72, 2, i + 1);
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.5; bough([-0.2, 15 + i * 1.6, 0], [7 * Math.cos(a), 21 + i, 7 * Math.sin(a)], 0.42, rich ? 1 : 0, i + 11); }
  if (rich) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; m.at(0.75); limb(m, [[1.1 * Math.cos(a), 1, 1.1 * Math.sin(a), 0.75, 0.9], [2.5 * Math.cos(a), 0.25, 2.5 * Math.sin(a), 0.5, 0.45], [4.2 * Math.cos(a + 0.2), -0.35, 4.2 * Math.sin(a + 0.2), 0.2, 0.2]], 5); }
};
/** A man's head on a cord, turned away from the path. Its hair hides most of it. The cord's end is at the top. */
const head = (m: Model, rich: boolean) => {
  m.at(0.5).beam([0, 1, 0], [0, 2.6, 0], 0.07, 0.07, false);
  m.at(1); ball(m, [0, 0.52, 0], [0.31, 0.46, 0.36], rich ? 12 : 5, rich ? 8 : 4, 1);
  m.at(0.3); ball(m, [0, 0.66, -0.07], [0.38, 0.45, 0.4], rich ? 12 : 5, rich ? 8 : 4, 0.3);
  if (rich) for (let i = 0; i < 7; i++) { const a = Math.PI + 0.3 + (i / 6) * 2.5; m.at(0.26 + 0.1 * chance(i, 2)).beam([0.3 * Math.cos(a), 0.62, 0.3 * Math.sin(a) - 0.05], [0.33 * Math.cos(a), -0.05 + 0.2 * chance(i, 5), 0.33 * Math.sin(a) - 0.07], 0.1, 0.17); }
};
/** A post wound with straw rope, for swords of lath. */
const pell = (m: Model, rich: boolean) => { const n = rich ? 10 : 5; m.at(0.7).lathe([[0.34, -1], [0.3, 6.4], [0, 6.5]], n); m.at(1.25); for (let i = 0; i < (rich ? 6 : 1); i++) { const y = 2.4 + i * 0.5, h = rich ? 0.46 : 2.9; m.lathe([[0.3, y], [0.46, y + h * 0.2], [0.46, y + h * 0.8], [0.3, y + h]], n); } m.at(0.75).beam([-1.5, 4.7, 0], [1.5, 4.7, 0], 0.22, 0.22); };
/** Blocks of dressed stone in courses, as the wagons fetch them. */
const courses = (m: Model, rich: boolean) => { if (!rich) { for (const [y, x0, n] of [[0, -5, 4], [2.2, -3.55, 3], [4.4, -1.55, 1]] as const) for (let i = 0; i < n; i++) m.at(1).box(x0 + i * 2.5, y, -2.3, x0 + i * 2.5 + 2.4, y + 2.16, 2.3, 'b'); return; } for (const [y, x0, n] of [[0, -5, 4], [2.2, -3.6, 3], [4.4, -1.6, 1]] as const) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = x0 + i * 2.5 + 0.1 * chance(i, y + 3); m.at(0.88 + 0.24 * chance(i * 2 + s, y)).box(x, y + 0.03, s > 0 ? 0.06 : -2.35 + 0.15 * chance(i, 4), x + 2.36, y + 2.16, s > 0 ? 2.35 - 0.15 * chance(i, 8) : -0.06, 'b'); } };
/** Trunks with their bark off, in a heap. */
const trunks = (m: Model, rich: boolean) => { const n = rich ? 9 : 4; for (const [y, k] of [[0, 4], [1.7, 3], [3.4, 2]] as const) for (let i = 0; i < k; i++) { const z = (i - (k - 1) / 2) * 1.95, o = 0.5 * chance(i, y + 1); m.at(0.92 + 0.16 * chance(i, y)); const ring = (x: number, r: number): V[] => Array.from({ length: n }, (_, j) => [x, y + 1 + r * Math.sin((j / n) * TAU), z + r * Math.cos((j / n) * TAU)]); const a = ring(-11 + o, 0.98), b = ring(11 + o, 0.84); for (let j = 0; j < n; j++) { const q = (j + 1) % n; m.quad(a[j], b[j], b[q], a[q]); if (j > 1) m.tri(a[0], a[j - 1], a[j]).tri(b[0], b[j], b[j - 1]); } } };

/** A coat on a hanger, seen flat: broad at the shoulders, and its skirts a little spread. */
const coat = (m: Model, rich: boolean) => { const n = rich ? 6 : 2, half = (v: number) => 0.62 + 0.18 * (v < 0.35 ? (0.35 - v) / 0.35 : 0) + (v > 0.85 ? -2.2 * (v - 0.85) : 0); for (const s of [1, -1]) for (let i = 0; i < n; i++) { const v0 = i / n, v1 = (i + 1) / n, z = (v: number) => s * (0.12 + 0.07 * Math.sin(v * 7)); m.at(0.9 + 0.12 * (i % 2)); const a: V = [-half(v0) * s, v0 * 3.7, z(v0)], b: V = [half(v0) * s, v0 * 3.7, z(v0)], c: V = [half(v1) * s, v1 * 3.7, z(v1)], d: V = [-half(v1) * s, v1 * 3.7, z(v1)]; m.quad(a, b, c, d); } for (const s of [-1, 1]) m.at(0.85).beam([s * 0.62, 3.25, 0], [s * 0.82, 1.3, 0.05], 0.24, 0.26); m.at(0.6).beam([0, 3.7, 0], [0, 4.25, 0], 0.06, 0.06); };
/** A mug with its froth over the brim. */
const mug = (m: Model, rich: boolean) => { m.at(1).plate([[-0.5, 0.05], [0.42, 0.05], [0.38, 1.3], [-0.46, 1.3]], 0, 0.1).plate([[0.38, 1.05], [0.86, 0.95], [0.86, 0.35], [0.41, 0.25], [0.41, 0.45], [0.66, 0.5], [0.66, 0.8], [0.39, 0.86]], 0, 0.08); m.at(1.5).plate([[-0.62, 1.2], [0.52, 1.2], [0.56, 1.46], [0.3, 1.66], [0, 1.56], [-0.32, 1.7], [-0.6, 1.5]], 0, 0.14); if (rich) for (const y of [0.3, 0.95]) m.at(0.6).plate([[-0.49, y], [0.41, y], [0.41, y + 0.09], [-0.49, y + 0.09]], 0.1, 0.125); };

export const groundsParts: Forms = {
  'bare-tree': { size: [34, 30, 34], stretch: 1.3, ...two(bare) }, 'hung-head': { size: [0.8, 2.6, 0.9], stretch: 1.2, ...two(head) },
  'emblem-mug': { size: [1.6, 1.7, 0.14], stretch: 1.2, ...two(mug) }, 'emblem-sword': board(SWORD, 1.9), 'hung-coat': { size: [1.9, 4.25, 0.4], stretch: 1.2, ...two(coat) }, pell: { size: [3, 6.5, 0.9], stretch: 1.3, ...two(pell) }, 'stone-courses': { size: [10, 6.6, 4.7], stretch: 1.4, ...two(courses) }, trunks: { size: [22.5, 5.4, 8], stretch: 1.3, ...two(trunks) },
};
