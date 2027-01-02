// The parts of a stedding. Mounds, stone and trees have files of their own.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { giant } from './giant';
import { own } from './own/parts';
import { mounds } from './mounds';
import { stone, tube } from './stone';
import { trees } from './trees';
import { ways } from './ways';

/** Trodden earth laid over a root. The path runs along z. */
function ramp(m: Model, n: number, k: number) {
  const at = (i: number, j: number): V => { const t = (2 * i) / n - 1, u = (2 * j) / k - 1; return [u * 7.5 * (1 + 0.16 * (1 - t * t)), Math.max(-0.2, 5.2 * (Math.cos(t * Math.PI) * 0.5 + 0.5) * (1 - Math.abs(u) ** 3.5)) + (n > 6 && Math.abs(u) < 0.9 ? 0.16 * chance(i, j) * (1 - t * t) : 0), t * 18]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.at(Math.abs(j + 0.5 - k / 2) > k * 0.34 ? 0.84 : 1.02).quad(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), at(i, j));
}
/** A bench grown in one piece: a seat that runs down into its own feet, and up into a back. */
function bench(m: Model, n: number, rich: boolean) {
  const cut: readonly V[] = [[0, 2.7, 0.9], [0, 2.85, 0.3], [0, 2.7, -0.55], [0, 3.3, -0.72], [0, 5, -1.2], [0, 4.9, -1.35], [0, 3.4, -1], [0, 2.4, -0.7], [0, 2.4, 0.8]], L = 9;
  const at = (i: number, j: number): V => { const t = (2 * i) / n - 1, c = cut[j % cut.length], end = Math.abs(t) ** 6; return [t * (L / 2) * (1 + (c[1] > 3 ? -0.06 : 0)), c[1] + (c[1] > 4 ? 0.35 * Math.cos(t * Math.PI * 1.5) - 0.9 * end : 0.1 * t * t), c[2] + 0.25 * t * t]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < cut.length; j++) m.at(rich ? 0.96 + 0.16 * chance(j, 3) : 1).quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
  for (const s of [-1, 1]) { m.at(0.9); for (let j = 3; j < cut.length + 1; j++) { const e = s > 0 ? n : 0, a = at(e, 2), b = at(e, j), c = at(e, j + 1); // from the crook, which sees all of it
      if (s > 0) m.tri(a, c, b); else m.tri(a, b, c); } for (const z of [0.55, -0.6]) tube(m, rich ? [[s * 3.4, 2.6, z], [s * 3.6, 1.3, z * 1.1], [s * 3.95, -0.2, z * 1.5]] : [[s * 3.4, 2.6, z], [s * 3.95, -0.2, z * 1.5]], (t) => 0.42 - 0.16 * Math.sin(t * 3), rich ? 7 : 3, 0.95); }
}
export const parts: Forms = {
  ...mounds, ...stone, ...trees, ...giant, ...own, ...ways,
  ramp: { size: [15, 5.2, 36], stretch: 1.6, fine: (m) => ramp(m, 16, 10), plain: (m) => ramp(m, 6, 5) },
  /** A length of trodden path with soft edges. */
  path: { size: [9, 0.2, 24], stretch: 2, fine: (m) => { const n = 9, e = (i: number, s: number): V => [s * (4.1 + 0.5 * Math.sin(i * 2.1 + s) * Math.sin((i / n) * Math.PI)), 0.12, -12 + (24 * i) / n]; for (let i = 0; i < n; i++) m.at(0.96 + 0.08 * chance(i, 1)).quad(e(i, -1), e(i + 1, -1), e(i + 1, 1), e(i, 1)); }, plain: (m) => m.quad([-4.1, 0.12, -12], [-4.1, 0.12, 12], [4.1, 0.12, 12], [4.1, 0.12, -12]) },
  'bench-sung': { size: [9, 5.2, 2.6], stretch: 1.3, fine: (m) => bench(m, 16, true), plain: (m) => bench(m, 2, false) },
  /** Broad steps up to the top of the stump, with a cheek of root on either side. */
  'steps-stump': {
    size: [20, 9.6, 17], stretch: 1.4,
    fine: (m) => { const n = 9; for (let s = 0; s < n; s++) { const y = (9.6 * (s + 1)) / n, z = 8.5 - (17 * s) / n; for (let i = 0; i < 5; i++) { const x = -8.5 + i * 3.4; m.at(0.95 + 0.14 * chance(i, s)).box(x + 0.05, y - 1.3, z - 2.4, x + 3.35, y - 0.03 * chance(s, i), z + 0.12 * chance(i, s + 5), 'bk'); } } for (const s of [-1, 1]) tube(m, [[s * 9.2, 9.4, -9], [s * 9.3, 6.6, -3], [s * 9.5, 2.8, 4], [s * 10, 0, 10]], (t) => 1.3 - 0.5 * t, 8, 0.85); },
    plain: (m) => { const n = 9; for (let s = 0; s < n; s++) { const y = (9.6 * (s + 1)) / n, z = 8.5 - (17 * s) / n; m.at(1).box(-8.5, y - 1.3, z - 2.4, 8.5, y, z, 'bk'); } for (const s of [-1, 1]) tube(m, [[s * 9.2, 9.4, -9], [s * 10, 0, 10]], (t) => 1.3 - 0.5 * t, 3, 0.9); },
  },
  /** What a tree-tender puts down for a moment: a shovel, a mattock and a saw, leaning on something at z = 0. */
  tools: { size: [5, 7.2, 2], stretch: 1.3, plain: 'bare', fine: (m) => { const lean = (x: number, h: number): void => { m.at(1).beam([x, 0, 1.6], [x + 0.25, h, 0.1], 0.2); }; lean(-1.9, 6.6); m.at(0.5).box(-2.35, -0.1, 1.5, -1.45, 1.4, 1.62); lean(0, 7); m.at(0.5).beam([-1.1, 6.7, 0.35], [1.5, 6.5, 0.35], 0.35, 0.22); m.at(0.55).quad([1.5, 0.2, 1.5], [2.2, 0.1, 1.5], [2.5, 5.4, 0.3], [1.9, 5.5, 0.3]).quad([2.2, 0.1, 1.5], [1.5, 0.2, 1.5], [1.9, 5.5, 0.3], [2.5, 5.4, 0.3]); m.at(1).box(1.75, 5.3, 0.1, 2.65, 6.4, 0.45); } },
  bucket: { size: [2.2, 2.2, 2.2], stretch: 1.3, fine: (m) => { m.at(0.95).lathe([[0.75, 0], [1.02, 1.8], [0.92, 1.8], [0.85, 1.4], [0, 1.4]], 12, [1, 1.1, 0.5, 0.25]); m.at(0.5).lathe([[0.84, 0.4], [0.9, 0.4], [0.93, 0.6], [0.86, 0.6]], 12); for (let i = 0; i < 6; i++) { const p = (k: number): V => [1.02 * Math.cos((k / 6) * Math.PI), 1.7 + 0.5 * Math.sin((k / 6) * Math.PI), 0]; m.beam(p(i), p(i + 1), 0.09); } }, plain: (m) => m.at(0.9).lathe([[0.78, 0], [1.02, 1.8], [0, 1.9]], 6, [1, 0.35]) },
};
