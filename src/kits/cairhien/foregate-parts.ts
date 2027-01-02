// What the Foregate was made of: cheap timber, quickly nailed, and paint. From the books: wooden buildings, some of seven
// storeys and more that swayed, halls without windows, signs of players and tumblers. How they were put together is ours.
import type { Forms } from '../format';
import { chance, type Model } from '../model';
import { pitched, pitchedSize } from '../roofs';

const S = (m: Model, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => m.slab(x0, y0, z0, x1, y1, z1);

/** Split wood, no two alike. */
const shakes = pitched({ wide: 1, shows: 2, wave: 0, lip: 0.2, bond: true, mix: 0.2 }, pitchedSize(9, 24, 13));

export const foregate: Forms = {
  shakes: shakes.bay, 'shakes-end': shakes.end,
  /** A thin brick chimney, mended once. */
  'chimney-thin': {
    size: [2.6, 12, 2.6], stretch: [1.4, 2.2, 1.4],
    fine: (m) => { for (let k = 0; k < 18; k++) { const o = 0.05 * (k % 2) + (k > 15 ? 0.14 : 0), x = k > 9 ? 0.16 : 0; m.at(0.92 + 0.14 * chance(k, 3)).box(-1.1 - o + x, k * 0.62, -1.1 - o, 1.1 + o + x, k * 0.62 + 0.56, 1.1 + o).at(0.6).box(-1.05 + x, k * 0.62 + 0.56, -1.05, 1.05 + x, (k + 1) * 0.62, 1.05, 'tb'); } m.at(0.5).box(-0.7, 11.1, -0.7, 0.9, 12, 0.9, 'b'); },
    plain: (m) => m.at(0.94).box(-1.1, 0, -1.1, 1.2, 11.15, 1.1, 'b').at(0.5).box(-0.7, 11.1, -0.7, 0.9, 12, 0.9, 'b'),
  },
  /** For the inn's sign. y = 0 is the foot of the board. */
  'emblem-grapes': { size: [1.9, 1.9, 0.3], stretch: 1.2, fine: (m) => { for (const [y, n] of [[1.5, 4], [1.18, 3], [0.86, 3], [0.54, 2], [0.24, 1]]) for (let i = 0; i < n; i++) m.at(0.85 + 0.35 * chance(i, y * 10)).stone((i - (n - 1) / 2) * 0.44, y, 0.24, 0.22, 0.24); }, plain: (m) => m.at(1).plate([[0, 0.02], [0.9, 1.3], [0.9, 1.7], [-0.9, 1.7], [-0.9, 1.3]], 0, 0.16) },
  'emblem-leaf': { size: [1.8, 2.2, 0.2], stretch: 1.2, fine: (m) => m.at(1).plate([[0.1, 1.6], [0.9, 1.5], [0.8, 2], [0.45, 2.2], [0.15, 2]], 0.1, 0.28).plate([[-0.75, 1.65], [0, 1.6], [0, 2], [-0.45, 2.15]], 0.1, 0.26), plain: 'bare' },
  /** Upright boards of every width, some split, some patched. */
  planks: {
    size: [9, 9.5, 0.45], stretch: [1.5, 1.4, 1.5], plain: 'bare',
    fine: (m) => {
      m.at(0.45).quad([-4.5, 0, 0.05], [4.5, 0, 0.05], [4.5, 9.5, 0.05], [-4.5, 9.5, 0.05]);
      const cut = [-4.5]; for (let i = 0; i < 10; i++) cut.push(cut[i] + 0.62 + 0.55 * chance(i, 12)); const k = 9 / (cut[10] + 4.5), x = cut.map((v) => (v + 4.5) * k - 4.5);
      for (let i = 0; i < 10; i++) { const d = 0.04, low = i % 9 ? 0.35 * chance(i, 13) : 0, top = i % 9 ? 9.5 - 0.3 * chance(i, 14) : 9.5; m.at(0.88 + 0.24 * chance(i, 15)); S(m, x[i] + (i ? d : 0), low, 0, x[i + 1] - (i < 9 ? d : 0), top, 0.14 + 0.12 * chance(i, 16)); }
      for (const [a, y, w, r] of [[-2.6, 2, 2.3, 0.08], [1.2, 6, 2.6, -0.1]]) m.at(1.2).plate([[a, y], [a + w, y + r], [a + w, y + 0.75 + r], [a, y + 0.75]], 0.2, 0.36);
      m.at(0.72); S(m, -4.5, 9.1, 0, 4.5, 9.5, 0.42);
    },
  },
  /** A window knocked through afterwards, with odd shutters. */
  'plank-window': {
    size: [5.2, 4.6, 0.6], stretch: [1.35, 1.4, 1.35],
    fine: (m) => {
      m.at(0.2).quad([-1.2, 0.4, 0.3], [1.2, 0.4, 0.3], [1.2, 4, 0.3], [-1.2, 4, 0.3]).at(0.85);
      S(m, -1.45, 0.3, 0, -1.2, 4.1, 0.5); S(m, 1.2, 0.3, 0, 1.45, 4.1, 0.5); m.plate([[-1.7, 4], [1.7, 4.15], [1.7, 4.5], [-1.7, 4.35]], 0, 0.55); S(m, -1.65, 0.05, 0, 1.65, 0.38, 0.6);
      m.at(0.5); S(m, -0.06, 0.4, 0.3, 0.06, 4, 0.42); S(m, -1.2, 2.1, 0.3, 1.2, 2.22, 0.4);
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const a = s * (1.55 + i * 0.5), b = a + s * 0.46, r = s < 0 ? 0 : 0.12; m.at(1.05 + 0.2 * chance(i, s + 30)).plate([[Math.min(a, b), 0.5 - r], [Math.max(a, b), 0.5 + r], [Math.max(a, b), 3.9 + r], [Math.min(a, b), 3.9 - r]], 0.1, 0.42); }
    },
    plain: (m) => { m.at(1.08); S(m, -2.5, 0.5, 0, -1.55, 3.9, 0.42); S(m, 1.55, 0.5, 0, 2.5, 3.9, 0.42); m.at(0.85); S(m, -1.5, 0.05, 0, 1.5, 4.4, 0.3); m.at(0.26).quad([-1.2, 0.4, 0.36], [1.2, 0.4, 0.36], [1.2, 4, 0.36], [-1.2, 4, 0.36]); },
  },
  'plank-door': {
    size: [4, 7.4, 0.6], stretch: [2.4, 1.6, 1.5],
    fine: (m) => { m.at(0.7); S(m, -2, 0, 0, -1.6, 7, 0.5); S(m, 1.6, 0, 0, 2, 7, 0.5); S(m, -2.1, 6.9, 0, 2.1, 7.4, 0.6); for (let i = 0; i < 5; i++) { m.at(0.95 + 0.25 * chance(i, 41)); S(m, -1.6 + i * 0.64 + 0.02, 0.1, 0, -0.96 + i * 0.64 - 0.02, 6.9, 0.28); } m.at(0.75).beam([-1.4, 1, 0.34], [1.4, 5.6, 0.34], 0.45, 0.14); S(m, -1.55, 0.7, 0.28, 1.55, 1.15, 0.42); S(m, -1.55, 5.6, 0.28, 1.55, 6.05, 0.42); },
    plain: (m) => { m.at(0.72); S(m, -2, 0, 0, 2, 7.4, 0.3); m.at(1).quad([-1.6, 0.1, 0.36], [1.6, 0.1, 0.36], [1.6, 6.9, 0.36], [-1.6, 6.9, 0.36]); },
  },
  /** An outside walk on brackets, with a rail that is mostly straight. */
  gallery: {
    size: [10, 7.4, 4.4], stretch: [1.5, 1.4, 1.3],
    fine: (m) => {
      for (const x of [-4.2, 0, 4.2]) m.at(0.72).beam([x, 0, 0.1], [x, 2.9, 3.6], 0.4, 0.4, false).box(x - 0.2, 2.8, 0, x + 0.2, 3.2, 4.3, 'k').at(0.85).box(x - 0.17, 3.4, 3.9, x + 0.17, 7.2 + 0.2 * chance(x + 9, 2), 4.25, 'b');
      for (let i = 0; i < 4; i++) m.at(0.95 + 0.2 * chance(i, 44)).box(-5, 3.2, 0.1 + i * 1.08, 5, 3.4, 1.1 + i * 1.08, 'lrk');
      m.at(1.05).beam([-5, 6.6, 4.1], [5, 6.75, 4.1], 0.3, 0.3, false).at(0.9).beam([-5, 5, 4.1], [5, 4.9, 4.1], 0.22, 0.2, false); for (let i = 0; i < 8; i++) { const x = -4.5 + i * 1.25; if (i !== 5) m.at(0.9).box(x - 0.09, 3.4, 4, x + 0.09, 6.6, 4.18, 'tb'); }
    },
    plain: (m) => { m.at(0.9).box(-5, 2.9, 0, 5, 3.4, 4.3, 'klr').at(0.95).box(-5, 6.4, 4, 5, 6.8, 4.25, 'lr').box(-5, 4.7, 4, 5, 5.1, 4.2, 'lr'); for (const x of [-4.2, 0, 4.2]) m.at(0.74).beam([x, 0, 0.1], [x, 2.9, 3.6], 0.4, 0.4, false).at(0.85).box(x - 0.17, 3.4, 3.9, x + 0.17, 7.2, 4.25, 'tb'); },
  },
  /** A long beam that shores up a wall about to lean. y runs up it, z = 0 is the wall at its top. */
  prop: { size: [1.2, 24, 9], stretch: [1.5, 2, 1.6], fine: (m) => { m.at(0.85).beam([0, -0.5, 8.6], [0, 23.5, 0.3], 0.95, 0.9).at(0.7).beam([0, 9, 5.4], [0, 9, 0], 0.5, 0.5, false).slab(-0.6, 22.4, 0, 0.6, 24, 0.4); m.at(0.5).box(-0.6, 8.6, 5, 0.6, 9.5, 5.9); }, plain: (m) => m.at(0.84).beam([0, -0.5, 8.6], [0, 23.7, 0.2], 0.95, 0.9).at(0.7).beam([0, 9, 5.4], [0, 9, 0], 0.5, 0.5, false) },
  /** A striped cloth on two poles over a shop's table. The cloth is `awning`. */
  stall: {
    size: [9, 8, 6], stretch: 1.35,
    fine: (m) => { for (const x of [-4.2, 4.2]) m.at(0.8).beam([x, 0, 5.6], [x, 7, 5.6], 0.3, 0.3); m.at(1).box(-4, 2.6, 1.4, 4, 2.85, 4.6).at(0.7); for (const x of [-3.6, 3.6]) for (const z of [1.7, 4.2]) m.box(x - 0.15, 0, z - 0.15, x + 0.15, 2.6, z + 0.15, 'tb'); for (let i = 0; i < 5; i++) { const x = -3.2 + i * 1.6, k = 0.5 + 0.2 * chance(i, 50); m.at(0.9 + 0.3 * chance(i, 51)).box(x - k, 2.85, 2, x + k, 3.2 + 0.4 * chance(i, 52), 3.6, 'b').at(1.2).lathe([[0.3, 3.2], [0.42, 3.7], [0.2, 4.1], [0, 4.15]], 7, undefined, x, 2.8); } },
    plain: (m) => { for (const x of [-4.2, 4.2]) m.at(0.8).box(x - 0.15, 0, 5.45, x + 0.15, 7, 5.75, 'tb'); m.at(1).box(-4, 2.4, 1.4, 4, 3.5, 4.6).at(0.7); for (const x of [-3.6, 3.6]) m.box(x - 0.15, 0, 1.7, x + 0.15, 2.4, 4.2, 'tb'); },
  },
  awning: {
    size: [10, 2.6, 6.4], stretch: 1.4,
    fine: (m) => { const n = 10; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = -5 + i, dip = (t: number) => 2.5 - 1.9 * t - 0.35 * Math.sin(t * Math.PI), y0 = dip(k / 3), y1 = dip((k + 1) / 3), z0 = (k * 6) / 3, z1 = ((k + 1) * 6) / 3; m.at(i % 2 ? 1.18 : 0.72).quad([a, y1, z1], [a + 1, y1, z1], [a + 1, y0, z0], [a, y0, z0]).at(0.5).quad([a, y0 - 0.05, z0], [a + 1, y0 - 0.05, z0], [a + 1, y1 - 0.05, z1], [a, y1 - 0.05, z1]); if (k === 2) m.at(i % 2 ? 1.1 : 0.68).quad([a, -0.1, 6.3], [a + 1, -0.1, 6.3], [a + 1, 0.6, 6], [a, 0.6, 6]); } },
    plain: (m) => m.at(0.95).quad([-5, 0.6, 6], [5, 0.6, 6], [5, 2.5, 0], [-5, 2.5, 0]).quad([-5, -0.1, 6.3], [5, -0.1, 6.3], [5, 0.6, 6], [-5, 0.6, 6]).at(0.5).quad([-5, 2.45, 0], [5, 2.45, 0], [5, 0.55, 6], [-5, 0.55, 6]),
  },
  /** Little flags on a line, from wall to pole. */
  bunting: {
    size: [18, 3, 0.2], stretch: [1.6, 1.5, 14], plain: 'bare', keep: 1,
    fine: (m) => { const y = (x: number) => 1.6 + 1.3 * (x / 9) ** 2; for (const x of [-9, 9]) m.at(0.5).beam([x, y(x), 0.1], [x, y(x), -1.1], 0.14); for (let i = 0; i < 8; i++) { const a = -9 + i * 2.25, b = a + 2.25; m.at(0.4).beam([a, y(a), 0], [b, y(b), 0], 0.08, 0.08, false); } for (let i = 0; i < 16; i++) { const x = -8.6 + i * 1.145, t = y(x); m.at([0.62, 1.25, 0.9][i % 3]); for (const s of [1, -1]) m.tri([x - s * 0.42, t, s * 0.04], [x, t - 1.35, s * 0.1], [x + s * 0.42, t, s * 0.04]); } },
  },
  /** The painted front board of a hall: a player with a flute, a harper, one who tumbles and one who juggles. */
  'players-board': {
    size: [22, 7, 0.5], stretch: 1.5,
    fine: (m) => {
      m.at(1.05); S(m, -11, 0, 0, 11, 7, 0.2); m.at(0.55); for (const [a, b, c, d] of [[-11, 0, 11, 0.4], [-11, 6.6, 11, 7], [-11, 0.4, -10.6, 6.6], [10.6, 0.4, 11, 6.6]]) S(m, a, b, 0.2, c, d, 0.42);
      const body = (x: number, lean = 0) => { m.at(0.42).plate([[x - 0.6, 2.2], [x + 0.6, 2.2], [x + 0.75 + lean, 4.4], [x - 0.75 + lean, 4.4]], 0.2, 0.3).stone(x + lean * 1.3, 5.1, 0.5, 0.55, 0.36); for (const s of [-1, 1]) m.at(0.5).plate([[x + s * 0.35 - 0.2, 0.7], [x + s * 0.5 + 0.2, 0.7], [x + s * 0.3 + 0.22, 2.3], [x + s * 0.3 - 0.22, 2.3]], 0.2, 0.29); };
      body(-8); m.at(0.3).plate([[-7.9, 4.85], [-5.7, 4.3], [-5.6, 4.55], [-7.9, 5.1]], 0.3, 0.38); body(-3.2); m.at(0.3).plate([[-2.3, 2.2], [-2, 2.1], [-1.2, 4.7], [-1.5, 4.9]], 0.3, 0.38).plate([[-2.3, 2.2], [-0.7, 3.4], [-0.9, 3.6], [-2.3, 2.5]], 0.3, 0.38);
      m.at(0.42).plate([[2.2, 2.6], [4.2, 2.1], [4.6, 3.2], [2.6, 3.6]], 0.2, 0.3).stone(2, 1.9, 0.5, 0.5, 0.36).plate([[4.2, 2.4], [5.9, 4.6], [5.5, 4.9], [3.9, 3]], 0.2, 0.3).plate([[3.6, 3], [4, 5.4], [3.6, 5.5], [3, 3.2]], 0.2, 0.3);
      body(8.2); for (let i = 0; i < 5; i++) { const a = 0.5 + i * 0.53; m.at(0.75).stone(8.2 + 2 * Math.cos(a), 4.4 + 1.9 * Math.sin(a), 0.26, 0.26, 0.34); }
    },
    plain: (m) => { m.at(0.96); S(m, -11, 0, 0, 11, 7, 0.24); for (const x of [-8, -3.2, 3.4, 8.2]) m.at(0.5).quad([x - 0.8, 1, 0.3], [x + 0.8, 1, 0.3], [x + 0.6, 5.4, 0.3], [x - 0.6, 5.4, 0.3]); },
  },
  /** What people lived in on the ashes: boughs stuck in a ring, bent together and heaped with brush. */
  'brush-hut': {
    size: [11, 7, 12], stretch: 1.4,
    fine: (m) => {
      m.at(0.62).lathe([[5, -0.4], [4.9, 1.6], [3.9, 4.2], [2, 5.9], [0, 6.4]], 9, [0.7, 0.85, 1, 1.15]);
      for (let i = 0; i < 46; i++) { const a = chance(i, 61) * 6.28, k = chance(i, 62), r = 4.9 * Math.cos(k * 1.35) + 0.25, y = 5.9 * Math.sin(k * 1.35), t = a + 0.5 * (chance(i, 63) - 0.5), up = 1.2 + 1.6 * chance(i, 64); m.at(0.7 + 0.6 * chance(i, 65)).beam([r * Math.cos(a), y - up * 0.5, r * Math.sin(a)], [(r - 0.5) * Math.cos(t), Math.min(7, y + up * 0.6), (r - 0.5) * Math.sin(t)], 0.55, 0.2, false); }
      m.at(0.22).plate([[-1.3, 0], [1.3, 0], [1, 3.4], [-0.8, 3.7]], 4.75, 5.1).at(0.8).beam([-1.6, -0.3, 5.2], [-0.7, 4.3, 4.6], 0.3, 0.3).beam([1.6, -0.3, 5.2], [0.8, 4, 4.7], 0.3, 0.3);
    },
    plain: (m) => m.at(0.9).lathe([[5.2, -0.4], [5, 1.8], [4, 4.4], [2, 6.2], [0, 6.8]], 6, [0.75, 0.9, 1, 1.15]).at(0.25).plate([[-1.3, 0], [1.3, 0], [0.8, 3.5], [-0.8, 3.5]], 4.8, 5.2),
  },
  /** A tent that has been slept in for a year: it sags, one side is patched and the other has come loose. */
  'rag-tent': {
    size: [8, 6.4, 11], stretch: 1.5,
    fine: (m) => {
      const n = 6, top = (k: number) => 6 - 1.1 * Math.sin((k / n) * Math.PI) + 0.25 * chance(k, 70), foot = (k: number, s: number) => 3.6 + 0.35 * chance(k, s + 72), z = (k: number) => 5.2 - (k * 10.4) / n;
      for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
        const loose = s > 0 && k === 3 ? 1.1 : 0, a: [number, number, number] = [s * foot(k, s), loose * 0.4, z(k)], b: [number, number, number] = [s * foot(k + 1, s), loose, z(k + 1)], c: [number, number, number] = [0, top(k + 1), z(k + 1)], d: [number, number, number] = [0, top(k), z(k)];
        m.at(0.84 + 0.3 * chance(k, s + 75)); if (s > 0) m.quad(a, b, c, d); else m.quad(b, a, d, c);
        m.at(0.4); if (s > 0) m.quad(b, a, d, c); else m.quad(a, b, c, d);
      }
      m.at(0.25).tri([-3.5, 0, 4.9], [3.5, 0, 4.9], [0, 5.8, 4.9]).at(0.9).tri([-3.6, 0, 5.1], [-1, 0, 5.3], [0, 6, 5.15]).at(0.8).tri([3.5, 0, -5.1], [-3.5, 0, -5.1], [0, 6, -5.1]);
      for (const q of [5.25, -5.25]) m.at(0.5).beam([0, 0, q], [0.15, 6.4, q], 0.22, 0.22); for (const s of [-1, 1]) m.at(0.45).beam([0, 6, s * 5.2], [s * 0.6, 0, s * 8], 0.07, 0.07, false);
      m.at(1.25).plate([[1.2, 1.5], [3, 1.4], [3, 3], [1.3, 3.1]], -5.3, -5.2);
    },
    plain: (m) => { for (const q of [-1, 1]) m.at(0.45).beam([0, 6.3, q * 5.2], [q * 0.6, 0, q * 8], 0.12, 0.12, false); m.at(0.95).quad([3.7, 0, 5.2], [3.7, 0, -5.2], [0, 5.5, -5.2], [0, 5.5, 5.2]).quad([-3.7, 0, -5.2], [-3.7, 0, 5.2], [0, 5.5, 5.2], [0, 5.5, -5.2]).at(0.45).tri([-3.6, 0, 5.15], [3.6, 0, 5.15], [0, 5.7, 5.15]).at(0.8).tri([3.6, 0, -5.15], [-3.6, 0, -5.15], [0, 5.7, -5.15]); },
  },
  /** A king or a queen for a procession, in a robe over hoops and a tall crown. */
  'puppet-crowned': {
    size: [7, 15, 4], stretch: 1.9,
    fine: (m) => {
      for (const x of [-1.6, 1.6]) m.at(0.6).beam([x, 0, 0], [x * 0.5, 8, 0], 0.18, 0.18);
      m.lathe([[2.9, 3.2], [2.6, 5], [1.9, 7.4], [1.5, 9.2], [0, 9.5]], 12, [0.7, 0.9, 1.1, 1]); m.at(1.35).lathe([[3, 3.1], [3, 3.6]], 12).lathe([[1.75, 8.9], [1.5, 9.5]], 12);
      for (const s of [-1, 1]) m.at(0.95).beam([s * 1.4, 8.9, 0], [s * 3.1, 7.2, 0.8], 0.9, 0.9).at(1.25).stone(s * 3.2, 7, 0.45, 0.45, 1.2, 6);
      m.at(1.3).lathe([[0.7, 9.2], [1.35, 10], [1.4, 11.4], [0.9, 12.3], [0, 12.4]], 10).at(0.3); for (const x of [-0.5, 0.5]) m.box(x - 0.2, 11, 1.25, x + 0.2, 11.3, 1.42); m.at(0.5).box(-0.5, 10.1, 1.25, 0.5, 10.35, 1.42);
      m.at(1.45).lathe([[1.3, 12], [1.45, 13.1]], 10); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; m.at(1.5).beam([1.4 * Math.cos(a), 13, 1.4 * Math.sin(a)], [1.55 * Math.cos(a), 14.9, 1.55 * Math.sin(a)], 0.42, 0.16); }
    },
    plain: (m) => { m.at(0.6); for (const x of [-1.6, 1.6]) m.beam([x, 0, 0], [x * 0.5, 8, 0], 0.18, 0.18, false); m.lathe([[2.95, 3.2], [1.9, 7.4], [1.5, 9.4], [0, 9.5]], 5, [0.75, 1, 1]); for (const s of [-1, 1]) m.at(0.95).beam([s * 1.4, 8.9, 0], [s * 3.3, 6.9, 0.9], 0.9, 0.9); m.at(1.3).lathe([[1.3, 9.4], [1.3, 12.2], [0, 12.4]], 5).at(1.45).lathe([[1.35, 12.2], [1.6, 14.7], [0, 13]], 5); },
  },
  /** A lion with wings, on four poles. Its front is +z. */
  'puppet-lion': {
    size: [5, 11, 9], stretch: 1.6,
    fine: (m) => {
      for (const x of [-1, 1]) for (const z of [-2.4, 2.2]) m.at(0.6).beam([x, 0, z], [x, 6, z], 0.18, 0.18);
      m.at(1).beam([0, 6.6, -2.9], [0, 6.9, 2.6], 2.3, 2.1).stone(0, 7.7, 1.9, 1.8, 3, 9); m.at(0.72); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; m.beam([1.2 * Math.cos(a), 7.8 + 1.2 * Math.sin(a), 2.9], [2 * Math.cos(a), 7.8 + 1.9 * Math.sin(a), 2.2], 0.7, 0.4); }
      m.at(1.12).box(-0.9, 7, 3, 0.9, 8.8, 4.2).box(-0.55, 6.8, 4.2, 0.55, 7.6, 4.8).at(0.2); for (const x of [-0.5, 0.5]) m.box(x - 0.16, 8, 4.2, x + 0.16, 8.3, 4.28);
      for (const s of [-1, 1]) { m.at(1.3).plate([[s * 1, 7.6], [s * 1.7, 10.9], [s * 2.1, 10.6], [s * 1.6, 7.4]].map(([x, y]) => [x, y]) as never, -1.6, 0.6); for (const z of [-2.4, 1.9]) m.at(0.95).beam([s * 0.8, 6.2, z], [s * 1, 3.6, z + 0.7], 0.75, 0.75); }
      m.at(0.9).beam([0, 7, -2.8], [0, 8.8, -4.2], 0.35, 0.35).at(0.7).stone(0, 9, 0.5, 0.6, -4.3, 6);
    },
    plain: (m) => { m.at(0.85).beam([0, 7, -2.8], [0, 9, -4.8], 0.5, 0.5, false); m.at(0.6); for (const x of [-1, 1]) for (const z of [-2.4, 2.2]) m.beam([x, 0, z], [x, 6, z], 0.18, 0.18, false); m.at(1).box(-1.15, 5.7, -3, 1.15, 7.8, 2.6).at(0.72).box(-1.9, 6, 2, 1.9, 9.6, 3).at(1.1).box(-0.9, 7, 3, 0.9, 8.8, 4.6).at(1.3); for (const s of [-1, 1]) m.beam([s * 1, 7.4, -0.5], [s * 1.9, 10.9, -0.5], 1.8, 0.3); },
  },
  /** A goat with two heads. */
  'puppet-goat': {
    size: [5, 11, 9], stretch: 1.6,
    fine: (m) => {
      for (const x of [-0.9, 0.9]) for (const z of [-2.2, 1.9]) m.at(0.6).beam([x, 0, z], [x, 5.6, z], 0.18, 0.18).at(0.9).beam([x, 6, z], [x, 3.2, z + 0.2], 0.5, 0.5);
      m.at(1.05).beam([0, 6.3, -2.8], [0, 6.5, 2.2], 1.9, 2);
      for (const s of [-1, 1]) {
        m.at(1).beam([s * 0.4, 6.8, 1.8], [s * 1.3, 8.8, 3], 0.85, 0.85).at(1.1).beam([s * 1.3, 9, 2.7], [s * 1.55, 8.3, 4.4], 0.8, 0.85).at(0.55).beam([s * 1.55, 7.8, 4.1], [s * 1.55, 6.8, 4.2], 0.35, 0.2);
        for (const t of [-0.25, 0.3]) m.at(1.3).beam([s * 1.3 + t, 9.3, 2.8], [s * 1.5 + t * 2, 10.6, 2], 0.25, 0.25).beam([s * 1.5 + t * 2, 10.6, 2], [s * 1.5 + t * 2.6, 10.2, 1.1], 0.18, 0.18);
        m.at(0.2).box(s * 1.45 - 0.45, 8.75, 3.3, s * 1.45 + 0.45, 9, 3.5);
      }
      m.at(0.8).beam([0, 7.1, -2.7], [0, 8, -3.4], 0.5, 0.3);
    },
    plain: (m) => { m.at(0.6); for (const x of [-0.9, 0.9]) for (const z of [-2.2, 1.9]) m.beam([x, 0, z], [x, 5.6, z], 0.18, 0.18, false); m.at(1.05).box(-0.95, 5.3, -2.8, 0.95, 7.4, 2.2); for (const s of [-1, 1]) m.at(1).beam([s * 0.4, 6.8, 1.8], [s * 1.3, 9, 3], 0.9, 0.9).at(1.1).beam([s * 1.3, 9, 2.7], [s * 1.55, 8.2, 4.4], 0.85, 0.85).at(1.3).beam([s * 1.35, 9.3, 2.8], [s * 1.6, 10.7, 1.7], 0.6, 0.2); },
  },
  /** A great puppet for a procession, half again as high as a man once scaled for it: a Trolloc as somebody made it who never saw one. */
  puppet: {
    size: [7, 15, 4], stretch: 1.9,
    fine: (m) => {
      for (const x of [-2, 0, 2]) m.at(0.6).beam([x, 0, -1.2], [x * 0.5, 9, 0], 0.16, 0.16); m.at(0.9).lathe([[2.3, 3.6], [1.9, 6], [1.3, 9], [0, 9.2]], 9, [0.8, 1.05]);
      for (const s of [-1, 1]) m.at(0.85).beam([s * 1.2, 8.6, 0], [s * 3, 6.4, 0.9], 0.7, 0.7).beam([s * 3, 6.4, 0.9], [s * 2.6, 4.6, 1.8], 0.6, 0.6).at(1.15).stone(s * 2.6, 4.5, 0.5, 0.5, 2.2, 6);
      m.at(1).box(-1.7, 9.4, -1.3, 1.7, 12.8, 1.3).at(1.15).box(-1, 9.8, 1.3, 1, 11.2, 2).at(0.3).box(-0.8, 10, 2, 0.8, 10.4, 2.05).at(1.3); for (const x of [-0.6, 0.6]) m.box(x - 0.12, 10.3, 2, x + 0.12, 10.8, 2.1); m.at(0.2); for (const x of [-0.85, 0.85]) m.box(x - 0.3, 11.6, 1.3, x + 0.3, 12.1, 1.36);
      for (const s of [-1, 1]) m.at(1.2).beam([s * 1.3, 12.6, 0], [s * 2.2, 13.8, 0.2], 0.5, 0.5).beam([s * 2.2, 13.8, 0.2], [s * 1.9, 15, 0.8], 0.3, 0.3);
    },
    plain: (m) => { m.at(0.6); for (const x of [-2, 2]) m.beam([x, 0, -1.2], [x * 0.5, 9, 0], 0.16, 0.16, false); m.at(0.95).lathe([[2.3, 3.6], [1.3, 9], [0, 9.2]], 4); for (const s of [-1, 1]) m.at(0.9).beam([s * 1.2, 8.6, 0], [s * 2.9, 4.4, 1.6], 0.7, 0.7); m.at(1).box(-1.7, 9.4, -1.3, 1.7, 12.8, 1.7); for (const s of [-1, 1]) m.at(1.15).beam([s * 1.3, 12.6, 0], [s * 2.1, 15, 0.5], 0.42, 0.42); },
  },
};
