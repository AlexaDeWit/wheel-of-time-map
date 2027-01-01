// The great buildings of Tear, and its docks: domes as good as square, pointed towers ringed with balconies, columns, ships.
import { bar, cut, disc, type Piece } from '../andor/emblems';
import { outdoors as south } from '../altaran/outdoors';
import { palaces as cairhien } from '../cairhien/palace-parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.35, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
/** A point on a square with soft corners, r from its middle to its sides. */
const squarish = (i: number, n: number, r: number, p = 6): [number, number] => { const a = ((i % n) / n) * TAU + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), k = r / (Math.abs(c) ** p + Math.abs(s) ** p) ** (1 / p); return [k * c, k * s]; };
const shell = (m: Model, profile: readonly (readonly [r: number, y: number])[], n: number, p: number, tone: (k: number, i: number) => number) => { for (let k = 1; k < profile.length; k++) for (let i = 0; i < n; i++) { const at = (j: number, q: number): V => { const [x, z] = squarish(j, n, profile[q][0], p); return [x, profile[q][1], z]; }; m.at(tone(k, i)).quad(at(i, k - 1), at(i, k), at(i + 1, k), at(i + 1, k - 1)); } };
const DOME: readonly (readonly [number, number])[] = [[18.6, 0], [18.9, 2], [19.9, 2.4], [19.9, 3.8], [19.2, 4], [19.4, 7], [19, 11], [17.9, 15], [16, 18.6], [13.2, 21.8], [9.6, 24.2], [5.4, 25.8], [1.6, 26.6], [1.2, 28.4], [1.8, 29.4], [0.9, 30.6], [0, 34]];
/** A tower's ring of eight sides. */
const eight = (m: Model, profile: readonly (readonly [number, number])[], tones?: readonly number[]) => m.lathe(profile, 8, tones);
const shaft = (m: Model, rich: boolean) => {
  eight(m, [[8.6, -1], [8.6, 2.4], [8, 2.8], [8, 48.4], [8.6, 48.8], [8.6, 50], [0, 50]], [0.95, 1.05, 1, 1.05, 1.05, 1]); if (!rich) return;
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU, d = 8 * Math.cos(Math.PI / 8), c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [(d + o) * c - u * s, y, (d + o) * s + u * c], face = (u0: number, u1: number, y0: number, y1: number, o: number) => m.quad(at(u1, y0, o), at(u0, y0, o), at(u0, y1, o), at(u1, y1, o));
    for (const y of i % 2 ? [6, 27] : [16, 37]) { m.at(0.22); face(-0.75, 0.75, y, y + 6, 0.06); m.tri(at(0.75, y + 6, 0.06), at(-0.75, y + 6, 0.06), at(0, y + 7.8, 0.06)); m.at(1.1); face(-1.25, -0.75, y - 0.5, y + 6.4, 0.3); face(0.75, 1.25, y - 0.5, y + 6.4, 0.3); m.at(1.12); face(-1.6, 1.6, y - 1.1, y - 0.5, 0.5); }
    for (const u of [-2.9, 2.9]) { m.at(1.05); face(u - 0.2, u + 0.2, 2.8, 48.4, 0.22); }
  }
};
/** A balcony all the way round such a tower, on brackets. */
const gallery = (m: Model, rich: boolean) => {
  eight(m, [[8, 0], [11.4, 2.6], [11.4, 3.2], [7.8, 3.2]], [0.7, 1.05, 0.95]);
  if (!rich) { eight(m, [[11, 3.2], [11, 6.6], [10.2, 6.6]], [0.86, 1.1]); return; }
  for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) { const p = (j: number, t: number): [number, number] => { const a = (j / 8) * TAU, b = ((j + 1) / 8) * TAU, r = 11; return [r * (Math.cos(a) + (Math.cos(b) - Math.cos(a)) * t), r * (Math.sin(a) + (Math.sin(b) - Math.sin(a)) * t)]; }, [x, z] = p(i, k / 7); m.at(0.98).box(x - 0.22, 3.2, z - 0.22, x + 0.22, 6.1, z + 0.22, 'tb'); }
  eight(m, [[10.6, 6.1], [11.4, 6.1], [11.4, 6.7], [10.6, 6.7], [10.6, 6.1]], [0.7, 1.08, 1.1, 0.8]);
};
const point = (m: Model, rich: boolean) => eight(m, rich ? [[9.4, 0], [9.6, 0.8], [8.8, 1.4], [7, 6], [5.2, 12], [3.4, 20], [1.7, 29], [0.5, 36], [0.9, 37], [0.3, 38], [0, 42]] : [[9.4, 0], [9.6, 0.8], [5.2, 12], [1.7, 29], [0, 42]], rich ? [0.9, 1.1, 1, 1.03, 0.98, 1.03, 0.98, 1.02, 1.1, 1.1] : [0.95, 1, 1.01, 1.01]);
const pane = (m: Model, x0: number, x1: number, y0: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

/** A raker's hull, 300 feet: a long low body, sharp in front at +x. */
const half = (x: number) => 17 * Math.max(0, 1 - Math.max(0, x / 150) ** 2.2) ** 0.8 * (x < -110 ? 1 - 0.28 * ((-110 - x) / 40) ** 2 : 1), rail = (x: number) => 15 + (x > 60 ? 6 * ((x - 60) / 90) ** 2 : 0) + (x < -88 ? 8 : 0);
const hull = (m: Model, rich: boolean) => {
  const cuts = rich ? [-150, -130, -110, -88.01, -88, -60, -30, 0, 30, 60, 85, 105, 122, 136, 145, 150] : [-150, -88.01, -88, 60, 118, 150], rows = rich ? [[-3, 0.5], [2, 0.84], [7, 0.97], [11, 1]] : [[-3, 0.72]];
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]]; if (b - a < 0.1) { m.at(0.9).quad([a, 15, -half(a)], [a, 15, half(a)], [a, 23, half(a)], [a, 23, -half(a)]).quad([a, 15, half(a)], [a, 15, -half(a)], [a, 23, -half(a)], [a, 23, half(a)]); continue; }
    const edge = (x: number, y: number, k: number, s: number): V => [x, y, s * Math.max(0.15, half(x) * k)];
    for (const s of [1, -1]) {
      const q = (p: V, r: V, t: V, u: V) => (s > 0 ? m.quad(p, r, t, u) : m.quad(u, t, r, p)), all = [...rows.map(([y, k]) => [y, k] as const), null];
      for (let j = 1; j < all.length; j++) { const [y0, k0] = all[j - 1]!, n = all[j]; m.at(j % 2 ? 0.92 : 1.06); q(edge(a, y0, k0, s), edge(b, y0, k0, s), edge(b, n ? n[0] : rail(b), n ? n[1] : 1, s), edge(a, n ? n[0] : rail(a), n ? n[1] : 1, s)); }
      m.at(0.65); q(edge(b, rail(b) - 3.5, 0.97, s), edge(a, rail(a) - 3.5, 0.97, s), edge(a, rail(a), 0.97, s), edge(b, rail(b), 0.97, s)); m.at(1.2); q(edge(a, rail(a), 1, s), edge(b, rail(b), 1, s), edge(b, rail(b), 0.965, s), edge(a, rail(a), 0.965, s));
    }
    m.at(1.15).quad([a, rail(a) - 3.5, 0.97 * half(a)], [b, rail(b) - 3.5, Math.max(0.15, 0.97 * half(b))], [b, rail(b) - 3.5, -Math.max(0.15, 0.97 * half(b))], [a, rail(a) - 3.5, -0.97 * half(a)]);
  }
  const h = half(-150); m.at(0.95).quad([-150, -3, -h * 0.5], [-150, -3, h * 0.5], [-150, 23, h], [-150, 23, -h]);
  if (rich) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = -145 + i * 9, z = s * (half(x + 2) + 0.15); m.at(0.3); if (s > 0) m.quad([x, 15.5, z], [x + 4, 15.5, z], [x + 4, 19, z], [x, 19, z]); else m.quad([x + 4, 15.5, z], [x, 15.5, z], [x, 19, z], [x + 4, 19, z]); }
  if (rich) m.at(0.95).box(-70, 11, -5, -56, 18, 5, 'b').box(20, 11, -6, 36, 14, 6, 'b'); m.at(0.95).beam([140, 18, 0], [196, 32, 0], 1.6, 1.6);
};
/** Masts, yards and ropes: three great masts, and a shorter one at the stern. */
const MASTS = [[-66, 136], [2, 150], [70, 138], [-122, 92]] as const; // and the short one on the raised deck
const YARDS = [[0.36, 42], [0.6, 33], [0.82, 23]] as const;
const rigging = (m: Model, rich: boolean) => { for (const [x, h] of MASTS) { m.at(1).beam([x, 10, 0], [x - 5, h, 0], rich ? 2 : 2, 2, false); const short = x < -100; if (short && !rich) continue; for (const [k, w] of (rich ? YARDS : [YARDS[0], YARDS[2]]).map(([at, wide]) => [short ? at + 0.14 : at, short ? wide * 0.55 : wide])) m.at(0.95).beam([x - 5 * k + 1.5, h * k, -w], [x - 5 * k + 1.5, h * k, w], 1, 1, rich); if (rich) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.at(0.6).beam([x - 8 + i * 5, 15, s * 15.5], [x - 4, h * 0.6, s * 0.8], 0.28, 0.28, false); } if (rich) for (const [a, b] of [[0, 1], [1, 2]]) m.beam([MASTS[a][0] - 5, MASTS[a][1] - 2, 0], [MASTS[b][0], 40, 0], 0.3, 0.3, false); m.at(0.6).beam([MASTS[2][0] - 5, MASTS[2][1] - 2, 0], [194, 32, 0], 0.35, 0.35, false); };
/** Sails rolled up under the yards. */
const furled = (m: Model, rich: boolean) => { for (const [x, h] of MASTS) for (const [k, w] of YARDS.map(([at, wide]) => (x < -100 ? [at + 0.14, wide * 0.55] : [at, wide]))) { if (!rich && x < -100) continue; const n = rich ? 9 : 1, at = x - 5 * k + 1.5; for (let i = 0; i < n; i++) { const a = -w * 0.95 + (i * 1.9 * w) / n, b = a + (1.9 * w) / n, r = rich ? 2.1 + 0.5 * (i % 2) : 2.3; m.at(rich && i % 2 ? 1.05 : 0.95).beam([at, h * k - 1.8, a], [at, h * k - 1.8, b], r, r + 0.5); } } };

const loaf: Piece[] = [[1, disc(0, 1, 1, 12, 0.55), 0.14], ...[-0.45, 0, 0.45].map((x): Piece => [1.35, bar([x - 0.1, 0.72], [x + 0.14, 1.3], 0.11), 0.18])];
export const great: Forms = {
  /** A dome over a room that is square, and square itself but for its corners. */
  'dome-square': form([40, 34, 40], (m, rich) => shell(m, rich ? DOME : [DOME[0], DOME[3], DOME[7], DOME[9], DOME[11], DOME[12], DOME[16]], rich ? 40 : 8, rich ? 5 : 40, (k, i) => (rich ? (k < 5 ? [0.9, 1.1, 1.05, 0.9][k - 1] : 1 + (i % 5 === 0 ? 0.05 : 0)) : 1)), { stretch: [1.9, 1.9, 1.9], keep: 1 }),
  'dome-square-broken': form([40, 15, 40], (m, rich) => { const n = rich ? 40 : 8, top = (i: number) => 3 + 11 * Math.max(0, Math.sin((((i % n) * 40) / n) * 0.157)) * (0.7 + 0.3 * chance(((i % n) * 40) / n, 5)); for (const [r, s] of [[19, 1], [17.6, -1]] as const) for (let i = 0; i < n; i++) { const p = (j: number, y: number): V => { const [x, z] = squarish(j, n, r - y * 0.1, 5); return [x, y, z]; }, a = p(i, -0.5), b = p(i + 1, -0.5), c = p(i + 1, top(i + 1)), d = p(i, top(i)); m.at(s > 0 ? 1 : 0.8); if (s > 0) m.quad(a, d, c, b); else m.quad(b, c, d, a); } }, { stretch: [1.9, 1.9, 1.9] }),
  /** A storey of a tower with eight sides, and what goes round it and on top. */
  'palace-tier': form([17.2, 50, 17.2], shaft, { stretch: [1.9, 1.8, 1.9], keep: 0.7 }),
  'palace-gallery': form([22.8, 6.7, 22.8], gallery, { stretch: [1.9, 1.5, 1.9], keep: 0.7 }),
  'palace-point': form([19.2, 42, 19.2], point, { stretch: [1.9, 1.6, 1.9] }),
  /** A tall window of a great house: a stone frame under a small steep gable, and a pierced screen. */
  'palace-window': form([6.4, 13, 0.9], (m, rich) => {
    m.at(0.24); pane(m, -2.2, 2.2, 1, 10, 0.05); m.at(1.08).slab(-3, 0.5, 0, -2.2, 10.4, 0.5).slab(2.2, 0.5, 0, 3, 10.4, 0.5).slab(-3.2, 0, 0, 3.2, 0.9, 0.9); m.at(1.05).plate([[-3.2, 10], [3.2, 10], [0, 13]], 0, 0.8);
    if (!rich) { m.at(0.62); pane(m, -2.2, 2.2, 1, 10, 0.1); return; }
    for (let i = 0; i < 4; i++) m.at(0.95).slab(-1.66 + i * 0.96, 0.9, 0.05, -1.42 + i * 0.96, 10, 0.28); for (let j = 0; j < 8; j++) m.at(0.9).slab(-2.2, 1.9 + j * 1.05, 0.05, 2.2, 2.1 + j * 1.05, 0.24);
  }, { stretch: [1.5, 1.6, 1.4], keep: 0.6 }),
  /** Twelve feet on a side, like all its fellows before the great hall. */
  'square-column': form([15, 56, 15], (m, rich) => { m.at(1).box(-6, 3, -6, 6, 52, 6, 'tb'); for (const [y0, y1, r] of rich ? [[-1, 1.8, 7.5], [1.8, 3, 6.8], [52, 53.4, 6.7], [53.4, 56, 7.5]] : [[-1, 3, 7.3], [52, 56, 7.3]]) m.at(1.07).box(-r, y0, -r, r, y1, r); if (rich) for (const y of [3, 15.2, 27.5, 39.8]) for (const [s, z] of [[1, 6], [-1, 6]] as const) { m.at(0.86).box(s > 0 ? z : -z - 0.05, y, -5.9, s > 0 ? z + 0.05 : -z, y + 0.3, 5.9).box(-5.9, y, s > 0 ? z : -z - 0.05, 5.9, y + 0.3, s > 0 ? z + 0.05 : -z); } }, { stretch: [1.2, 1.3, 1.2], keep: 0.8 }),
  'square-column-broken': form([15, 24, 15], (m) => { m.at(1.05).box(-7.4, -1, -7.4, 7.4, 3, 7.4, 'b').at(1).quad([-6, 3, 6], [6, 3, 6], [6, 18, 6], [-6, 24, 6]).quad([6, 3, -6], [-6, 3, -6], [-6, 21, -6], [6, 14, -6]).quad([6, 3, 6], [6, 3, -6], [6, 14, -6], [6, 18, 6]).quad([-6, 3, -6], [-6, 3, 6], [-6, 24, 6], [-6, 21, -6]).at(1.08).quad([-6, 24, 6], [6, 18, 6], [6, 14, -6], [-6, 21, -6]); }, { stretch: [1.2, 1.3, 1.2] }),
  /** A bay of fifty steps, its back at z = 0 and its foot in front. */
  'terrace-stairs': { size: [34, 25, 52], stretch: [1.4, 1.3, 1.3], keep: 0.8, fine: (m) => { for (let i = 0; i < 50; i++) { const y = 25 - i * 0.5, z = 2 + i; m.at(1.02 + 0.05 * (i % 2)).quad([-17, y, z], [17, y, z], [17, y, z - (i ? 1 : 2)], [-17, y, z - (i ? 1 : 2)]).at(0.86).quad([-17, y - 0.5, z], [17, y - 0.5, z], [17, y, z], [-17, y, z]); } for (const s of [-1, 1]) { const q: V[] = [[s * 17, -1, 52], [s * 17, -1, 0], [s * 17, 25, 0], [s * 17, 25, 2]]; m.at(0.95); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); } }, plain: (m) => { m.at(0.98).quad([-17, 0, 52], [17, 0, 52], [17, 25, 2], [-17, 25, 2]).quad([-17, 25, 2], [17, 25, 2], [17, 25, 0], [-17, 25, 0]); for (const s of [-1, 1]) { const q: V[] = [[s * 17, -1, 52], [s * 17, -1, 0], [s * 17, 25, 0], [s * 17, 25, 2]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); } } },
  /** Two leaves of bronze, in panels, thirty feet high. */
  'bronze-doors': form([16, 30, 1.2], (m, rich) => { m.at(0.75).slab(-8, 0, 0, 8, 30, 0.3); for (const s of [-1, 1]) { const a = s < 0 ? -7.7 : 0.15, b = a + 7.55; m.at(0.95).slab(a, 0.3, 0.3, b, 29.7, 0.6); for (let j = 0; j < 6; j++) for (let i = 0; i < (rich ? 2 : 1); i++) { const w = rich ? 3.4 : 7, x = a + 0.3 + i * 3.6, y = 0.9 + j * 4.8; if (rich) m.at(1.2).slab(x, y, 0.6, x + w, y + 4.3, 0.75).at(0.8).slab(x + 0.4, y + 0.4, 0.75, x + w - 0.4, y + 3.9, 0.8).at(1.25).plate(disc(x + w / 2, y + 2.15, 1.1, 8), 0.8, 1); else if (j % 2) m.at(1.1).slab(x, y, 0.6, x + w, y + 4.3, 0.7); } m.at(1.35).slab(s < 0 ? -1 : 0.5, 8, 0.6, s < 0 ? -0.5 : 1, 11, 1.2); } }, { keep: 0.7 }),

  // ---------- The docks ----------
  'raker-hull': { size: [350, 36, 34], stretch: 1.3, keep: 1.5, fine: (m) => hull(m, true), plain: (m) => hull(m, false) },
  'raker-masts': { size: [300, 150, 84], stretch: 1.3, keep: 1.2, fine: (m) => rigging(m, true), plain: (m) => rigging(m, false) },
  'raker-sails': { size: [300, 150, 84], stretch: 1.3, keep: 1.2, fine: (m) => furled(m, true), plain: (m) => furled(m, false) },
  /** A fisherman's boat with its mast down and its nets in a heap. */
  skiff: form([18, 3.4, 6], (m, rich) => {
    const n = rich ? 10 : 4, h = (x: number) => 2.9 * Math.sqrt(Math.max(0.01, 1 - Math.abs(x / 9) ** 2.6)), t = (x: number) => 1.6 + 1.1 * (x / 9) ** 4, X = (i: number) => -9 + (18 * i) / n;
    for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1); for (const s of [1, -1]) { const q = (p: V, r: V, u: V, v: V) => (s > 0 ? m.quad(p, r, u, v) : m.quad(v, u, r, p)); m.at(0.95); q([a, -0.5, s * h(a) * 0.7], [b, -0.5, s * h(b) * 0.7], [b, t(b), s * h(b)], [a, t(a), s * h(a)]); m.at(0.6); q([b, 0.5, s * h(b) * 0.8], [a, 0.5, s * h(a) * 0.8], [a, t(a), s * h(a)], [b, t(b), s * h(b)]); } m.at(0.75).quad([a, 0.5, h(a) * 0.8], [b, 0.5, h(b) * 0.8], [b, 0.5, -h(b) * 0.8], [a, 0.5, -h(a) * 0.8]); }
    if (!rich) return; for (const x of [-4, 1]) m.at(1.05).box(x - 0.5, 1.2, -2.6, x + 0.5, 1.4, 2.6); m.at(0.85).beam([-7.5, 1.9, 0.9], [8.4, 2.7, 0.5], 0.3, 0.3).at(1.2).lathe([[1.6, 0.5], [1.3, 1.3], [0.5, 1.9], [0, 2]], 7, undefined, 4.4, -0.3);
  }),
  /** Baskets of the day's catch. */
  baskets: form([8, 1.9, 4], (m, rich) => { for (let i = 0; i < 6; i++) { const x = -2.9 + (i % 3) * 2.9, z = i < 3 ? -1 : 1; m.lathe([[0.75, 0], [1.05, 1.3], [0.9, 1.3]], rich ? 9 : 3, [0.92, 1.2], x, z); if (!rich) m.at(1.1).quad([x - 0.8, 1.3, z + 0.8], [x + 0.8, 1.3, z + 0.8], [x + 0.8, 1.3, z - 0.8], [x - 0.8, 1.3, z - 0.8]); } }),
  fish: form([8, 1.9, 4], (m, rich) => { for (let i = 0; i < 6; i++) { const x = -2.9 + (i % 3) * 2.9, z = i < 3 ? -1 : 1; if (!rich) { m.at(1).lathe([[0.85, 1.25], [0, 1.75]], 5, undefined, x, z); continue; } for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.5 * chance(k, i); m.at(0.85 + 0.35 * chance(k, i + 3)).beam([x + r * Math.cos(a) - 0.45 * Math.sin(a), 1.3 + 0.05 * k, z + r * Math.sin(a) + 0.45 * Math.cos(a)], [x + r * Math.cos(a) + 0.45 * Math.sin(a), 1.36 + 0.05 * k, z + r * Math.sin(a) - 0.45 * Math.cos(a)], 0.14, 0.3); } } }),
  /** A heap of long fruit. */
  fruit: form([7, 3, 5], (m, rich) => { if (!rich) { m.lathe([[2.9, 0], [1.9, 1.6], [0, 2.9]], 7, [0.95, 1.05]); return; } m.at(0.6).lathe([[2.7, 0], [1.6, 1.5], [0, 2.3]], 9); for (let i = 0; i < 80; i++) { const t = i / 80, a = i * 2.4, r = 2.9 * (1 - t) ** 0.7, y = 0.15 + 2.5 * t ** 1.1; m.at(0.85 + 0.35 * chance(i, 3)).beam([r * Math.cos(a) - 0.55 * Math.sin(a), y, r * Math.sin(a) * 0.8 + 0.55 * Math.cos(a)], [r * Math.cos(a) + 0.55 * Math.sin(a), y + 0.25 * chance(i, 5), r * Math.sin(a) * 0.8 - 0.55 * Math.cos(a)], 0.34, 0.34); } }),
  barrow: form([7, 3, 2.8], (m, rich) => { m.at(1).box(-1.8, 1, -1.1, 1.8, 2.5, 1.1, 'b').at(0.5).quad([-1.6, 2.2, 0.95], [1.6, 2.2, 0.95], [1.6, 2.2, -0.95], [-1.6, 2.2, -0.95]); for (const z of [-1, 1]) m.at(0.9).beam([-4.4, 2.1, z], [2.6, 0.9, z * 0.4], 0.2, 0.2).beam([-1.6, 1, z * 0.9], [-1.8, 0, z * 0.9], 0.2, 0.2, false); const n = rich ? 10 : 4; for (let i = 0; i < n; i++) { const p = (k: number): V => [2.5 + 0.85 * Math.cos((k / n) * TAU), 0.88 + 0.85 * Math.sin((k / n) * TAU), 0]; m.at(0.75).beam(p(i), p(i + 1), 0.22, 0.26, false); } }, { keep: 0.5 }),
  bollard: form([2.4, 3, 2.4], (m, rich) => m.lathe([[0.95, 0], [0.75, 2], [1.15, 2.3], [1.1, 2.8], [0, 3]], rich ? 12 : 6, [1, 0.8, 1.05, 1.1])),
  crane: cairhien.crane, ferry: south.ferry, 'dyed-cloth': south['dyed-cloth'], sacks: south.sacks, 'beast-horse': south['beast-horse'],

  'emblem-loaf': cut(...loaf),
  /** What weavers and tailors hang out: a loom with cloth on it, and a needle over a bolt of cloth. */
  'emblem-loom': cut([1, bar([-0.95, 0], [-0.95, 2.1], 0.12), 0.14], [1, bar([0.95, 0], [0.95, 2.1], 0.12), 0.14], [1.1, bar([-1.15, 1.9], [1.15, 1.9], 0.11), 0.17], [1.1, bar([-1.05, 0.35], [1.05, 0.35], 0.11), 0.17], ...[-0.6, -0.3, 0, 0.3, 0.6].map((x): Piece => [1.3, bar([x, 1.1], [x, 1.85], 0.035), 0.1])),
  'emblem-loom-cloth': cut([1, [[-0.72, 0.42], [0.72, 0.42], [0.72, 1.12], [-0.72, 1.12]], 0.12], [1.3, bar([-0.72, 0.75], [0.72, 0.75], 0.06), 0.15]),
  'emblem-bolt': cut([1, [[-1, 0.35], [0.9, 0.35], [0.9, 1.05], [-1, 1.05]], 0.12], [0.75, disc(-1, 0.7, 0.35, 10), 0.16], [1.2, [[0.1, 0.05], [1.05, 0.05], [0.9, 0.45], [0.1, 0.45]], 0.1]),
  'emblem-needle': cut([1, [[-0.95, 1.25], [0.95, 1.95], [1.1, 2.1], [0.85, 2.12]], 0.2]),
};
