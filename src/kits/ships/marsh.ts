// The marsh round Illian: grass as tall as a man, and the birds that wade in it. Pure shapes, like every part.
import type { Forms } from '../format';
import { chance, type V } from '../model';

const SIDE = 24;
export const marsh: Forms = {
  /** A patch of it, 24 feet on a side. Lay patches a little over each other, each turned its own way. */
  'wild-reeds': {
    size: [SIDE, 6, SIDE], stretch: [1.5, 1.7, 1.5], keep: 0.6,
    fine: (m) => { for (let i = 0; i < 190; i++) { const x = (chance(i, 1) - 0.5) * SIDE, z = (chance(i, 2) - 0.5) * SIDE, a = chance(i, 3) * 6.28, h = 3.4 + 2.6 * chance(i, 4), w = 0.34 + 0.2 * chance(i, 7), c = Math.cos(a) * w, s = Math.sin(a) * w, lean = 0.9 * (chance(i, 5) - 0.3), p: V = [x - c, -0.3, z - s], q: V = [x + c, -0.3, z + s], t: V = [x + lean, h, z + 0.6 * (chance(i, 6) - 0.5)]; m.at(0.82 + 0.3 * chance(i, 8)).tri(p, q, t).tri(t, q, p); } },
    plain: (m) => { for (let i = 0; i < 42; i++) { const x = ((i % 7) - 3 + 0.5 * (chance(i, 1) - 0.5)) * 3.7, z = (Math.floor(i / 7) - 2.5 + 0.5 * (chance(i, 2) - 0.5)) * 4.3, a = chance(i, 3) * 6.28, c = Math.cos(a) * 1.1, s = Math.sin(a) * 1.1, h = 4 + 2 * chance(i, 4), p: V = [x - c, -0.3, z - s], q: V = [x + c, -0.3, z + s]; m.at(0.96).tri(p, q, [x, h, z]).tri([x, h, z], q, p); } },
  },
  /** A wading bird, its bill to the right. */
  'beast-wader': {
    size: [3.4, 4, 0.8], stretch: 1.6, keep: 0.3,
    fine: (m) => { for (const s of [1, -1]) m.at(0.4).beam([0, 0, s * 0.14], [-0.1, 1.9, s * 0.14], 0.07, 0.07, false); for (let i = 0; i < 6; i++) { const p = (k: number, j: number): V => { const r = 0.4 * Math.sin(Math.PI * Math.min(0.97, 0.06 + k * 0.9)), a = (j / 7) * 6.283; return [-1.2 + k * 1.9, 2.1 + 0.25 * k + r * Math.sin(a), r * Math.cos(a)]; }; for (let j = 0; j < 7; j++) m.at(0.92 + 0.12 * Math.sin((j / 7) * 6.28)).quad(p(i / 6, j + 1), p(i / 6, j), p((i + 1) / 6, j), p((i + 1) / 6, j + 1)); } m.at(1).beam([0.55, 2.35, 0], [0.9, 2.9, 0], 0.2).beam([0.9, 2.9, 0], [0.75, 3.5, 0], 0.16).beam([0.75, 3.5, 0], [1.15, 3.85, 0], 0.2).at(0.5).beam([1.15, 3.85, 0], [2.1, 3.6, 0], 0.09); },
    plain: (m) => { m.at(0.5).box(-0.1, 0, -0.1, 0.05, 1.9, 0.1, 'tb').at(0.98).beam([-1.15, 2.1, 0], [0.7, 2.35, 0], 0.6).beam([0.6, 2.3, 0], [0.9, 3.9, 0], 0.2, 0.2, false).at(0.5).beam([0.9, 3.8, 0], [2.1, 3.6, 0], 0.1, 0.1, false); },
  },
};
