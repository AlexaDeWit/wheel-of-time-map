// What lies about a camp: fires and their kettles, lines for horses and for washing, poles with cloth in the wind, stores.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { TAU, ball, cloth, limb } from './shapes';

const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const bare = (size: Form['size'], fine: Form['fine'], more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine, plain: 'bare', ...more });
const cask = (m: Model, x: number, y: number, z: number, sides: number) => { const p: [number, number][] = [[0.82, 0], [1.03, 1], [1.03, 2], [0.82, 3], [0, 3]]; m.lathe(p.map(([r, h]) => [r, y + h] as const), sides, [0.9, 1.05, 0.95, 1.15], x, z); if (sides > 6) for (const h of [0.45, 2.45]) m.lathe([[1.05, y + h], [1.05, y + h + 0.17]], sides, [0.45], x, z); };
const LINE = 24;

export const camp: Forms = {
  // ---------- Fires ----------
  'fire-ring': form([4.4, 0.8, 4.4], (m, rich) => { const n = rich ? 11 : 6; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = 0.42 + 0.16 * chance(i, 3); if (rich) ball(m, [1.75 * Math.cos(a), 0.2, 1.75 * Math.sin(a)], [r * 1.15, 0.42, r], 6, 4, 0.85 + 0.3 * chance(i, 4)); else m.at(1).beam([1.75 * Math.cos(a) - 0.4, 0.2, 1.75 * Math.sin(a)], [1.75 * Math.cos(a) + 0.4, 0.2, 1.75 * Math.sin(a)], 0.7, 0.8, false); } }),
  'fire-ring-broken': form([4.4, 0.8, 4.4], (m, rich) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3 * chance(i, 8), d = 1.5 + 0.8 * chance(i, 9); ball(m, [d * Math.cos(a), 0.12, d * Math.sin(a)], [0.5, 0.36, 0.42], rich ? 6 : 3, rich ? 4 : 2, 0.95); } }),
  /** Burning logs. The light in them is `embers`. */
  faggots: form([3, 1.1, 3], (m, rich) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, c = Math.cos(a), s = Math.sin(a); m.at(0.8 + 0.3 * chance(i, 2)).beam([1.4 * c, 0.15, 1.4 * s], [-0.15 * c, 0.85, -0.15 * s], 0.28, 0.28, rich); } }),
  embers: form([2.2, 2.2, 2.2], (m, rich) => { m.at(1); const n = rich ? 7 : 3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = 0.35 + 0.35 * chance(i, 21), h = 1 + 1.1 * chance(i, 22); m.lathe([[0.1, 0.2], [0.24, 0.55], [0.1, h * 0.75], [0, h]], rich ? 5 : 3, undefined, r * Math.cos(a), r * Math.sin(a)); } }),
  /** An iron tripod with a kettle. */
  tripod: form([4, 5.2, 4], (m, rich) => {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; m.at(0.9).beam([1.9 * Math.cos(a), 0, 1.9 * Math.sin(a)], [-0.12 * Math.cos(a), 5.2, -0.12 * Math.sin(a)], 0.14, 0.14, false); }
    if (rich) m.at(0.8).beam([0, 5, 0], [0, 3, 0], 0.06, 0.06, false);
    m.lathe([[0, 1.5], [0.62, 1.65], [0.82, 2.1], [0.72, 2.6], [0.8, 2.72], [0.3, 2.95], [0, 3]], rich ? 10 : 5, [0.7, 0.9, 1, 0.8, 1.1, 1.1]);
  }, { keep: 0.5 }),
  'log-seat': form([7, 1.4, 1.5], (m, rich) => { limb(m, [[-3.5, 0.6, 0, 0.62, 0.62], [0, 0.66, 0.1, 0.68, 0.66], [3.5, 0.58, 0, 0.58, 0.58]], rich ? 9 : 5, (u, v) => (u < 0.2 || u > 0.8 ? 1.35 : 0.9 + 0.12 * Math.sin(v * 31))); }),

  // ---------- Lines ----------
  /** Two forked poles with a rope between, and washing on it in two parts, each in a dye of its own. */
  'wash-line': form([20, 7, 0.7], (m) => { for (const x of [-9.8, 9.8]) m.at(0.9).beam([x, -0.5, 0], [x, 7, 0], 0.28, 0.28).beam([x, 5.8, 0], [x + Math.sign(x) * 0.7, 0, 0.3], 0.16, 0.16, false); for (let i = 0; i < 4; i++) { const y = (k: number) => 6.7 - 1.1 * (1 - ((k - 2) / 2) ** 2), x = (k: number) => -9.8 + 4.9 * k; m.at(1).beam([x(i), y(i), 0], [x(i + 1), y(i + 1), 0], 0.09, 0.09, false); } }, { keep: 0.4 }),
  ...Object.fromEntries([0, 1].map((k) => [k ? 'washing-b' : 'washing', form([20, 7, 0.9], (m, rich) => {
    for (let i = k; i < 7; i += 2) {
      const x = -8.3 + i * 2.7, w = 1.1 + 0.9 * chance(i, 31), h = 2 + 2 * chance(i, 32), top = 6.65 - 1.1 * (1 - (x / 9.8) ** 2);
      cloth(m, rich ? 4 : 1, rich ? 3 : 1, (u, v) => [x + (u - 0.5) * 2 * w * (1 + 0.1 * v), top - h * v, rich ? (0.14 + 0.22 * v) * Math.sin(u * 7 + i) : 0], (u, v) => 0.95 + 0.1 * Math.sin(u * 7 + i + 1.3) - 0.04 * v);
    }
  }, { keep: 0.6 })])),
  /** A bay of the rope that horses are tied to, its stake at the left end. */
  'horse-line': bare([LINE, 3.9, 0.5], (m) => { m.at(0.85).beam([-LINE / 2, -0.6, 0], [-LINE / 2, 3.9, 0], 0.34, 0.34); for (let i = 0; i < 4; i++) { const y = (k: number) => 3.55 - 0.4 * (1 - ((k - 2) / 2) ** 2), x = (k: number) => -LINE / 2 + (LINE * k) / 4; m.at(1.1).beam([x(i), y(i), 0], [x(i + 1), y(i + 1), 0], 0.13, 0.13, false); } }),
  /** A thick rope on posts, to keep a crowd in line. */
  'crowd-rope': form([10, 3.6, 0.6], (m, rich) => { m.at(0.8).box(-5.25, -1, -0.25, -4.75, 3.6, 0.25, 'b'); const n = rich ? 6 : 2; for (let i = 0; i < n; i++) { const y = (k: number) => 3.1 - 0.7 * (1 - (2 * k / n - 1) ** 2), x = (k: number) => -5 + (10 * k) / n; m.at(1.15).beam([x(i), y(i), 0], [x(i + 1), y(i + 1), 0], 0.28, 0.28, false); } }, { keep: 0.5 }),

  // ---------- Poles ----------
  mast: { size: [0.8, 30, 0.8], stretch: [1.6, 2.2, 1.6], keep: 0.5, fine: (m) => m.lathe([[0.36, -1], [0.3, 10], [0.2, 29.5], [0.3, 29.6], [0, 30]], 7, [0.95, 1, 0.8, 1]), plain: (m) => m.lathe([[0.36, -1], [0.2, 29.5], [0, 30]], 4) },
  /** A long thin flag, blown out along +x from a pole at x = 0. */
  streamer: { size: [14, 3.4, 2], stretch: [1.9, 1.9, 1.5], keep: 1, ...(() => { const at = (u: number, v: number): V => [14 * u, 3.1 - 1.5 * v * (1 - 0.55 * u) - 1.9 * u * u + 0.35 * Math.sin(u * 7), 0.85 * Math.sin(u * 9) * u ** 0.6], tone = (u: number) => 1 + 0.13 * Math.cos(u * 9); return { fine: (m: Model) => { cloth(m, 14, 2, at, tone); }, plain: (m: Model) => { cloth(m, 6, 1, at, tone); } }; })() },

  // ---------- Stores ----------
  crates: form([10, 7.4, 8], (m, rich) => {
    const list = [[-3.2, 0, -2, 1.9, 2.4, 1.8], [0.6, 0, -2.1, 1.7, 2.2, 1.7], [3.5, 0, -1.9, 1.3, 2.9, 1.8], [-3, 0, 1.8, 1.8, 2.5, 1.8], [0.8, 0, 1.9, 1.8, 2.4, 1.7], [-2.6, 2.5, -1.5, 1.7, 2.3, 1.7], [0.9, 2.3, -0.7, 1.6, 2.5, 1.8], [-1.4, 4.85, -1.1, 1.8, 2.4, 1.6]] as const;
    for (const [i, [x, y, z, w, h, d]] of list.entries()) {
      m.at(0.88 + 0.18 * chance(i, 41)); if (!rich) { m.box(x - w, y, z - d, x + w, y + h, z + d, 'b'); continue; }
      m.box(x - w + 0.08, y, z - d + 0.08, x + w - 0.08, y + h, z + d - 0.08, 'b').at(1.1); // battens on its edges and faces
      for (const e of [0, h - 0.3]) for (const s of [-1, 1]) { m.box(x - w, y + e, s > 0 ? z + d - 0.08 : z - d, x + w, y + e + 0.3, s > 0 ? z + d : z - d + 0.08).box(s > 0 ? x + w - 0.08 : x - w, y + e, z - d, s > 0 ? x + w : x - w + 0.08, y + e + 0.3, z + d); }
      m.beam([x - w + 0.2, y + 0.3, z + d - 0.02], [x + w - 0.2, y + h - 0.3, z + d - 0.02], 0.28, 0.1, false);
    }
  }),
  /** Casks in a heap, two high. */
  casks: form([11, 6.1, 6.6], (m, rich) => { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { if (j === 1 && i % 4) continue; if (rich) cask(m, -4.4 + i * 2.2, 0, -2.2 + j * 2.2, 9); else m.lathe([[1, 0], [1, 3], [0, 3]], 4, [0.98, 1.1], -4.4 + i * 2.2, -2.2 + j * 2.2); } for (let i = 0; i < 4; i++) for (let j = 0; j < (rich ? 2 : 0); j++) cask(m, -3.3 + i * 2.2, 3, -1.1 + j * 2.2, 7); if (!rich) m.at(1).box(-4.3, 3, -2.1, 4.3, 6, 2.1, 'b'); }),
  sacks: form([8, 4, 5], (m, rich) => { const list = [[-2.6, 0.7, -1], [0, 0.7, -1.1], [2.5, 0.7, -0.9], [-1.4, 0.7, 1.1], [1.3, 0.7, 1.2], [-1.3, 2, -0.5], [1.2, 2, -0.3], [0, 3.2, -0.3]]; list.forEach(([x, y, z], i) => { ball(m, [x, y, z], [1.5, 0.78, 1.15], rich ? 10 : 4, rich ? 7 : 2, 0.92 + 0.16 * chance(i, 61)); }); }),
  hay: form([9, 5.5, 7], (m, rich) => { const n = rich ? 16 : 7; m.lathe([[3.6, -0.3], [3.4, 1.4], [2.5, 3.4], [1.2, 4.9], [0, 5.4]], n, [0.85, 0.95, 1.05, 1.15]); if (rich) for (let i = 0; i < 46; i++) { const a = chance(i, 1) * TAU, y = 0.2 + 4 * chance(i, 2), r = 3.6 - 0.1 * y * y; m.at(0.85 + 0.4 * chance(i, 3)).beam([r * Math.cos(a), y, r * Math.sin(a)], [(r + 0.5) * Math.cos(a + 0.15), Math.max(0, y - 0.9), (r + 0.5) * Math.sin(a + 0.15)], 0.1, 0.16, false); } }),
  /** Lances stood together in a cone, points up. */
  lances: form([4.4, 11, 4.4], (m, rich) => { const n = rich ? 9 : 5; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a), b: V = [-0.4 * c, 10, -0.4 * s]; m.at(0.85).beam([2 * c, 0, 2 * s], b, 0.15, 0.15, false); if (rich) m.at(2.2).beam(b, [-0.55 * c, 11, -0.55 * s], 0.24, 0.07); } }, { keep: 0.5 }),
};

/** A broad tree: lumps of leaf round a middle, and its trunk with the first limbs. Both stand in one place at one size. */
const LUMPS = [[0, 30, 0, 15, 10], [13, 25, 4, 12, 8.5], [-12, 26, 6, 12.5, 8.5], [4, 25, -13, 12, 8], [-7, 24, -10, 11, 8], [3, 24, 13, 12, 8]] as const;
export const trees: Forms = {
  'oak-crown': { size: [50, 40, 50], stretch: 1.5,
    fine: (m) => { LUMPS.forEach(([x, y, z, r, h], k) => ball(m, [x, y, z], [r, h, r], 13, 8, (u, v) => 0.78 + 0.34 * v + 0.16 * (chance(Math.floor(u * 12), k * 9 + Math.floor(v * 7)) - 0.5))); },
    plain: (m) => { for (const [x, y, z, r, h] of LUMPS) ball(m, [x, y, z], [r * 1.02, h, r * 1.02], 4, 3, (_, v) => 0.8 + 0.34 * v); } },
  'oak-trunk': { size: [50, 40, 50], stretch: 1.5,
    fine: (m) => { limb(m, [[0, -1, 0, 3.1, 3.1], [0, 3, 0, 1.9, 1.9], [0.3, 13, 0, 1.6, 1.6], [0, 24, 0, 1, 1]], 9, (_, v) => 0.95 + 0.12 * Math.sin(v * 25)); for (const [x, y, z] of LUMPS.slice(1)) limb(m, [[0, 11.5, 0, 0.9, 0.9], [x * 0.5, 16, z * 0.5, 0.65, 0.65], [x * 0.9, y - 2, z * 0.9, 0.35, 0.35]], 5, 0.95); },
    plain: (m) => { m.at(0.95).lathe([[2.7, -1], [1.8, 4], [1.2, 24]], 5); for (const [x, y, z] of LUMPS.slice(1)) m.beam([0, 11.5, 0], [x * 0.9, y - 2, z * 0.9], 1.2, 1.2, false); } },
};
