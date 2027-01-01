// Arafel's own parts. From the books: bells, in a city named for ten thousand of them and in everyone's braids (KoD 9, CoT prologue),
// roses red and white (Companion), yellow brick, and a small neat garden of flower beds (TGH 22), and a pass between straight walls of
// rock (ToM 42). How each is made is ours. What the Borderlands build alike comes from ../borderland, ../shienar and ../kandori.
import { parts as andor } from '../andor/parts';
import { parts as west } from '../two-rivers/parts';
import { parts as murandy } from '../murandian/parts';
import { parts as amadicia } from '../amadician/parts';
import { parts as kandor } from '../kandori/parts';
import { borderland } from '../borderland/parts';
import { mine as shienar } from '../shienar/parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

type P = readonly [number, number];
const TAU = Math.PI * 2, some = (from: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));

// ---------- Bells ----------
/** A bell with its mouth at `y`, `r` wide from the middle to its lip and `h` high. */
const ring = (m: Model, x: number, y: number, z: number, r: number, h: number, n: number) => {
  const line: P[] = n > 7 ? [[0, 0.06], [1, 0], [0.92, 0.1], [0.68, 0.34], [0.58, 0.66], [0.4, 0.86], [0, 0.95]] : [[0, 0.06], [1, 0], [0.62, 0.4], [0.45, 0.85], [0, 0.95]];
  m.lathe(line.map(([a, b]): P => [a * r, y + b * h]), n, n > 7 ? [0.3, 1.2, 1, 0.94, 1.06, 1.15] : [0.35, 1.05, 0.96, 1.1], x, z);
};
/** One bell on a bracket, to ring at a door. y = 0 is its mouth. */
const doorBell: Form = {
  size: [1.1, 2.7, 1.8], stretch: 1.6,
  fine: (m) => { m.at(0.5).beam([0, 2.4, 0], [0, 2.4, 1.6], 0.16).beam([0, 1.5, 0], [0, 2.35, 1], 0.12).slab(-0.25, 1.3, 0, 0.25, 2.7, 0.12).beam([0, 1.3, 1.2], [0, 2.4, 1.2], 0.08).at(0.7).beam([0, -0.5, 1.2], [0, 0.4, 1.2], 0.1); ring(m.at(1), 0, 0, 1.2, 0.55, 1.5, 10); },
  plain: (m) => { m.at(0.5).beam([0, 2.4, 0], [0, 2.4, 1.6], 0.18).quad([-0.25, 1.3, 0.1], [0.25, 1.3, 0.1], [0.25, 2.7, 0.1], [-0.25, 2.7, 0.1]).tri([-0.1, 0.3, 1.2], [0, -0.5, 1.2], [0.1, 0.3, 1.2]); ring(m.at(1), 0, 0, 1.2, 0.55, 1.6, 5); },
};
/** A bar of seven small bells that the wind rings, to hang under eaves. */
const chime: Form = {
  size: [8, 1.9, 0.9], stretch: 1.5,
  fine: (m) => { m.at(0.5).beam([-4, 1.75, 0.5], [4, 1.75, 0.5], 0.16); for (const x of [-3.6, 3.6]) m.beam([x, 1.75, 0], [x, 1.75, 0.5], 0.14); for (let i = 0; i < 7; i++) { const x = -3 + i, h = 0.75 + 0.35 * chance(i, 3), y = 1.35 - h - 0.25 * chance(i, 8); m.at(0.5).beam([x, y + h * 0.9, 0.5], [x, 1.72, 0.5], 0.05, 0.05, false); ring(m.at(0.95 + 0.15 * chance(i, 2)), x, y, 0.5, h * 0.4, h, 8); } },
  plain: (m) => { m.at(0.5).quad([-4, 1.66, 0.5], [4, 1.66, 0.5], [4, 1.84, 0.5], [-4, 1.84, 0.5]); for (let i = 0; i < 7; i++) { const x = -3 + i, h = 0.75 + 0.35 * chance(i, 3), y = 1.35 - h - 0.25 * chance(i, 8); m.at(1).tri([x - h * 0.4, y, 0.6], [x + h * 0.4, y, 0.6], [x, y + h * 1.1, 0.6]); } },
};
/** A bell of its own, to hang in an arch. */
const hungBell: Form = { size: [3, 3.6, 3], stretch: 1.9, fine: (m) => { ring(m.at(1), 0, 0, 0, 1.5, 3.2, 14); m.at(0.5).beam([0, 2.9, 0], [0, 3.6, 0], 0.24).beam([-1.5, 3.5, 0], [1.5, 3.5, 0], 0.22); }, plain: (m) => { ring(m.at(1), 0, 0, 0, 1.5, 3.4, 6); m.at(0.5).quad([-1.5, 3.4, 0], [1.5, 3.4, 0], [1.5, 3.6, 0], [-1.5, 3.6, 0]).quad([1.5, 3.4, 0], [-1.5, 3.4, 0], [-1.5, 3.6, 0], [1.5, 3.6, 0]); } };
/** An arch on a ridge with room for a bell. The bell's mouth is at y = 3.2. */
const cote: Form = {
  size: [6.6, 11, 2.6], stretch: 1.4,
  fine: (m) => {
    m.at(0.95).box(-3, -1, -1.2, 3, 2.4, 1.2, 'b').at(1.1).box(-3.3, 2.4, -1.3, 3.3, 2.8, 1.3);
    for (const s of [-1, 1]) m.at(0.98).box(s * 2.4 - 0.55, 2.8, -1.05, s * 2.4 + 0.55, 6.8, 1.05, 'b');
    const n = 6, A = (i: number, r: number, z: number): V => [r * Math.cos((i / n) * Math.PI), 6.8 + r * 0.92 * Math.sin((i / n) * Math.PI), z]; // the arch, and the little gable over it
    for (let i = 0; i < n; i++) { const top = (x: number) => 10.7 - Math.abs(x) * 1.15, o = (k: number, z: number): V => { const x = 2.95 * Math.cos((k / n) * Math.PI); return [x, top(x), z]; }; m.at(1).quad(A(i, 1.85, 1.05), o(i, 1.05), o(i + 1, 1.05), A(i + 1, 1.85, 1.05)).quad(A(i + 1, 1.85, -1.05), o(i + 1, -1.05), o(i, -1.05), A(i, 1.85, -1.05)).at(0.7).quad(A(i, 1.85, -1.05), A(i, 1.85, 1.05), A(i + 1, 1.85, 1.05), A(i + 1, 1.85, -1.05)); }
    for (const s of [1, -1]) { const a: V = [s * 3.25, 7, 1.3], b: V = [s * 3.25, 7, -1.3], c: V = [0, 11, -1.3], d: V = [0, 11, 1.3]; m.at(1.12); if (s > 0) m.quad(a, b, c, d); else m.quad(d, c, b, a); m.at(0.8).beam([s * 3.2, 6.9, 1.2], [0, 10.85, 1.2], 0.3, 0.25).beam([s * 3.2, 6.9, -1.2], [0, 10.85, -1.2], 0.3, 0.25); }
  },
  plain: (m) => { m.at(0.97).box(-3.1, -1, -1.2, 3.1, 2.8, 1.2, 'b'); for (const s of [-1, 1]) m.box(s * 2.4 - 0.55, 2.8, -1.05, s * 2.4 + 0.55, 7, 1.05, 'bt'); m.at(1).quad([-1.9, 8.4, 1.1], [1.9, 8.4, 1.1], [0.2, 10.9, 1.1], [-0.2, 10.9, 1.1]).quad([1.9, 8.4, -1.1], [-1.9, 8.4, -1.1], [-0.2, 10.9, -1.1], [0.2, 10.9, -1.1]); for (const s of [1, -1]) { const a: V = [s * 3.25, 7, 1.3], b: V = [s * 3.25, 7, -1.3], c: V = [0, 11, -1.3], d: V = [0, 11, 1.3]; m.at(1.1); if (s > 0) m.quad(a, b, c, d); else m.quad(d, c, b, a); } },
};
/** One open floor of a bell tower: piers at the corners, an arch on each side and a parapet between, with a sill all round. */
const belfry: Form = {
  size: [26, 22, 26], stretch: 1.5,
  fine: (m) => {
    m.at(1.1).box(-13, 0, -13, 13, 1, 13).at(0.5).quad([-12, 21, 12], [-12, 21, -12], [12, 21, -12], [12, 21, 12]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.at(0.97).box(x * 9.9 - 2.4, 1, z * 9.9 - 2.4, x * 9.9 + 2.4, 21, z * 9.9 + 2.4, 'tb').at(1.1).box(x * 9.9 - 2.7, 11.4, z * 9.9 - 2.7, x * 9.9 + 2.7, 12.3, z * 9.9 + 2.7);
    for (let f = 0; f < 4; f++) {
      const c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f], at = (u: number, y: number, w: number): V => [u * c + w * s, y, -u * s + w * c], n = 10;
      const q = (a: readonly [number, number, number][]) => m.quad(at(...a[0]), at(...a[1]), at(...a[2]), at(...a[3]));
      for (let i = 0; i < n; i++) { const A = (k: number): P => { const t = Math.PI * (1 - k / n); return [7.5 * Math.cos(t), 12.3 + 7 * Math.sin(t)]; }, [x0, y0] = A(i), [x1, y1] = A(i + 1); m.at(1); q([[x0, y0, 12.1], [x1, y1, 12.1], [x1, 21, 12.1], [x0, 21, 12.1]]); m.at(0.85); q([[x1, y1, 9], [x0, y0, 9], [x0, 21, 9], [x1, 21, 9]]); m.at(0.66); q([[x1, y1, 12.1], [x0, y0, 12.1], [x0, y0, 9], [x1, y1, 9]]); m.at(1.14); const k = 1.09; q([[x0 * k, 12.3 + (y0 - 12.3) * k, 12.4], [x1 * k, 12.3 + (y1 - 12.3) * k, 12.4], [x1, y1, 12.4], [x0, y0, 12.4]].reverse() as [number, number, number][]); }
      m.at(1); q([[-7.5, 1, 11.8], [7.5, 1, 11.8], [7.5, 4.6, 11.8], [-7.5, 4.6, 11.8]]); m.at(0.8); q([[7.5, 1, 11], [-7.5, 1, 11], [-7.5, 4.6, 11], [7.5, 4.6, 11]]); m.at(1.15); q([[-7.5, 4.6, 11.8], [7.5, 4.6, 11.8], [7.5, 4.6, 11], [-7.5, 4.6, 11]]);
    }
    m.at(1.12).box(-13, 21, -13, 13, 22, 13);
  },
  plain: (m) => {
    m.at(1.05).box(-12.8, 0, -12.8, 12.8, 1, 12.8, 'b').box(-12.8, 19, -12.8, 12.8, 22, 12.8).at(0.97); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x * 9.7 - 2.6, 1, z * 9.7 - 2.6, x * 9.7 + 2.6, 19, z * 9.7 + 2.6, 'tb');
    for (let f = 0; f < 4; f++) { const c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f], at = (u: number, y: number, w: number): V => [u * c + w * s, y, -u * s + w * c]; m.at(1).quad(at(-7.2, 1, 11.8), at(7.2, 1, 11.8), at(7.2, 4.6, 11.8), at(-7.2, 4.6, 11.8)).at(0.8).quad(at(7.2, 1, 11), at(-7.2, 1, 11), at(-7.2, 4.6, 11), at(7.2, 4.6, 11)).at(0.98); for (const k of [-1, 1]) { const a = at(k * 7.3, 13, 12), b = at(k * 7.3, 19, 12), d = at(k * 2, 19, 12); if (k > 0) m.tri(a, b, d); else m.tri(a, d, b); } }
  },
};

// ---------- Roses and gardens ----------
/** An open rose from in front: petals round a darker heart. */
const open = (m: Model, x: number, y: number, z: number, r: number, turn: number) => { m.at(1 + 0.16 * (chance(x * 3, y * 5) - 0.5)).stone(x, y, r, r, z, 5, turn); m.at(0.72).stone(x, y, r * 0.42, r * 0.42, z + 0.04, 5, turn + 0.6); };
const where = (i: number): P => [-3.7 + 7.4 * chance(i, 60), 0.9 + 7.4 * chance(i, 61)];
/** Roses in bloom over a bay of `creeper`. Two of these in two dyes share a wall. */
const blooms: Form = {
  size: [8, 9, 0.9], stretch: [1.6, 1.8, 1.5], keep: 0.7,
  fine: (m) => { for (let i = 0; i < 26; i++) { const [x, y] = where(i); open(m, x, y, 0.55 + 0.3 * chance(i, 62), 0.24 + 0.14 * chance(i, 63), i); } },
  plain: (m) => { for (let i = 0; i < 26; i++) { const [x, y] = where(i), r = 0.27 + 0.14 * chance(i, 63); m.at(0.97).quad([x - r, y, 0.7], [x, y - r, 0.7], [x + r, y, 0.7], [x, y + r, 0.7]); } },
};
/** A bed in a garden: low leaves, rounded on top, in an edging of their own. */
const bed: Form = {
  size: [10, 1.7, 4], stretch: [1.6, 1.5, 1.6],
  fine: (m) => { m.at(0.62).box(-5, -0.3, -2, 5, 0.4, 2, 'b'); for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const x = -4.5 + i + 0.3 * (chance(i, j) - 0.5), z = -1.5 + j + 0.3 * (chance(j, i) - 0.5), r = 0.62, h = 0.9 + 0.7 * chance(i, j + 20); m.at(0.8 + 0.3 * chance(j, i + 30)).lathe([[r * 0.8, 0.3], [r, h * 0.55], [r * 0.5, h * 0.95], [0, h]], 6, [0.75, 1, 1.15], x, z); } },
  plain: (m) => m.at(0.66).box(-5, -0.3, -2, 5, 0.5, 2, 'bt').at(0.95).quad([-5, 0.5, 2], [5, 0.5, 2], [4.5, 1.25, 1], [-4.5, 1.25, 1]).quad([5, 0.5, -2], [-5, 0.5, -2], [-4.5, 1.25, -1], [4.5, 1.25, -1]).quad([-4.5, 1.25, 1], [4.5, 1.25, 1], [4.5, 1.25, -1], [-4.5, 1.25, -1]).tri([5, 0.5, 2], [5, 0.5, -2], [4.5, 1.25, 0]).tri([-5, 0.5, -2], [-5, 0.5, 2], [-4.5, 1.25, 0]),
};
/** The flowers of a bed, on stalks over its leaves. */
const flowers: Form = {
  size: [10, 2.3, 4], stretch: [1.6, 1.5, 1.6], keep: 0.5,
  fine: (m) => { for (let i = 0; i < 34; i++) { const x = -4.6 + 9.2 * chance(i, 70), z = -1.7 + 3.4 * chance(i, 71), y = 1.45 + 0.7 * chance(i, 72), r = 0.22 + 0.13 * chance(i, 73); m.at(0.95 + 0.2 * chance(i, 74)).lathe([[0, y - 0.1], [r, y + 0.06], [r * 0.35, y + 0.13], [0, y + 0.1]], 6, [0.8, 1.08, 0.6], x, z); } },
  plain: (m) => { for (let i = 0; i < 34; i++) { const x = -4.6 + 9.2 * chance(i, 70), z = -1.7 + 3.4 * chance(i, 71), y = 1.5 + 0.7 * chance(i, 72), r = 0.25 + 0.13 * chance(i, 73); m.at(0.98).quad([x - r, y, z], [x, y, z + r], [x + r, y, z], [x, y, z - r]); } },
};
/** A rose bush, for a square or beside a door. Its blooms are a part of the same size. */
const ball = (i: number): V => { const a = i * 2.4, v = (i + 0.5) / 22, y = 1 - 0.95 * v; const r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; };
const bush: Form = {
  size: [4.6, 4.3, 4.6], stretch: 1.5,
  fine: (m) => { m.at(0.45).lathe([[1.7, 0.2], [2, 1.6], [1.5, 3.2], [0, 3.9]], 9); for (let i = 0; i < 44; i++) { const a = i * 2.4, v = (i + 0.5) / 44, y = 1 - 1.1 * v, r = Math.sqrt(Math.max(0, 1 - y * y)), c: V = [2 * r * Math.cos(a), 2 + 2 * y, 2 * r * Math.sin(a)], k = 0.5 + 0.2 * chance(i, 3), n: V = [r * Math.cos(a), y, r * Math.sin(a)], u: V = [-Math.sin(a), 0, Math.cos(a)], w: V = [-y * Math.cos(a), r, -y * Math.sin(a)], p = (q: number): V => [0, 1, 2].map((j) => c[j] + k * (u[j] * Math.cos(q) + w[j] * Math.sin(q))) as unknown as V, t = [0, 1, 2].map((j) => c[j] + n[j] * 0.3) as unknown as V; m.at(0.72 + 0.34 * (y * 0.5 + 0.5) + 0.12 * chance(i, 9)); for (let q = 0; q < 5; q++) m.tri(t, p(-q * 1.2566), p(-(q + 1) * 1.2566)); } },
  plain: (m) => m.at(0.9).lathe([[1.9, 0], [2.2, 1.8], [1.5, 3.6], [0, 4.2]], 7, [0.68, 0.9, 1.1]),
};
const bushBlooms: Form = {
  size: [5.4, 4.8, 5.4], stretch: 1.5, keep: 0.6,
  fine: (m) => { for (let i = 0; i < 22; i++) { const [x, y, z] = ball(i), r = 0.3 + 0.12 * chance(i, 5), c: V = [2.55 * x, 2.1 + 2.55 * y, 2.55 * z], h = Math.hypot(x, z) || 1, u: V = [-z / h, 0, x / h], w: V = [-(y * x) / h, h, -(y * z) / h], p = (q: number, k: number, o: number): V => [0, 1, 2].map((j) => c[j] + [x, y, z][j] * o + r * k * (u[j] * Math.cos(q) + w[j] * Math.sin(q))) as unknown as V; for (let q = 0; q < 6; q++) { const a = -q * 1.0472, b = -(q + 1) * 1.0472; m.at(0.92 + 0.14 * (q % 2)).quad(p(a, 1, -0.06), p(b, 1, -0.06), p(b, 0.4, 0.1), p(a, 0.4, 0.1)).at(0.7).tri(p(a, 0.4, 0.1), p(b, 0.4, 0.1), p(0, 0, 0.06)); } } },
  plain: (m) => { for (let i = 0; i < 22; i++) { const [x, y, z] = ball(i), r = 0.34, c: V = [2.6 * x, 2.1 + 2.6 * y, 2.6 * z], h = Math.hypot(x, z) || 1, u: V = [-z / h, 0, x / h], w: V = [-(y * x) / h, h, -(y * z) / h], p = (a: number, b: number): V => [0, 1, 2].map((j) => c[j] + r * (a * u[j] + b * w[j])) as unknown as V; m.at(0.98).quad(p(0, -1), p(1, 0), p(0, 1), p(-1, 0)); } },
};

// ---------- The banner of the Roses ----------
/** Two quarters of a hanging banner. Its staff is at the left, so that at the top the red is away from it. */
const quarters: Form = { size: [8, 15, 0.9], stretch: 1.5, fine: (m) => { for (const [x, y] of [[-4, 8.1], [0, 0.6]]) for (let i = 0; i < 4; i++) { const a = x + i, z = (u: number) => 0.44 + 0.14 * Math.sin(u * 1.9); m.at(0.97 + 0.07 * Math.sin(a * 1.9 + 1)).quad([a, y, z(a)], [a + 1, y, z(a + 1)], [a + 1, y + 7.5, z(a + 1)], [a, y + 7.5, z(a)]); } }, plain: (m) => { for (const [x, y] of [[-4, 8.1], [0, 0.6]]) m.at(0.97).quad([x, y, 0.46], [x + 4, y, 0.46], [x + 4, y + 7.5, 0.46], [x, y + 7.5, 0.46]); } };
/** Three roses in each of the two quarters that are `top` at the left or not. */
const roses = (left: boolean): Form => {
  const at: P[] = [[left ? -2 : 2, 11.9], [left ? 2 : -2, 4.4]].flatMap(([x, y]): P[] => [[x - 0.95, y + 0.9], [x + 0.95, y + 0.9], [x, y - 1.1]]);
  return { size: [6.6, 12, 0.9], stretch: 1.5, fine: (m) => { for (const [x, y] of at) { for (let k = 0; k < 5; k++) { const a = k * (TAU / 5) + 0.94; m.at(1 + 0.06 * (k % 2)).stone(x + 0.42 * Math.cos(a), y + 0.42 * Math.sin(a), 0.42, 0.42, 0.72, 6, a); } m.at(0.7).stone(x, y, 0.25, 0.25, 0.8, 6); } }, plain: (m) => { for (const [x, y] of at) m.at(1).quad([x - 0.72, y - 0.5, 0.66], [x + 0.72, y - 0.5, 0.66], [x + 0.5, y + 0.72, 0.66], [x - 0.5, y + 0.72, 0.66]); } };
};

// ---------- Timber, and the rock of a pass ----------
/** A bay of timber framing to lay over brick: posts, rails and a brace each way. */
const frame: Form = { size: [10, 9, 0.45], stretch: [1.5, 1.5, 1.5], plain: 'bare', keep: 0.9, fine: (m) => { m.at(0.95).slab(-5, 0, 0, 5, 0.8, 0.45).slab(-5, 8.2, 0, 5, 9, 0.45).at(1).slab(-5, 0.8, 0, -4.55, 8.2, 0.4).slab(4.55, 0.8, 0, 5, 8.2, 0.4); for (const s of [-1, 1]) m.at(0.9).beam([s * 4.7, 5.2, 0.18], [s * 2.2, 8.4, 0.18], 0.7, 0.34, false); } };
const CW = 80, CH = 150;
/** How far rock stands out at u (0 to 1 along) and v (0 to 1 up). It is the same at both ends, so that bays meet. */
const rock = (u: number, v: number): number => {
  const a = u * TAU, shelf = v * 7 + 0.5 * Math.sin(a + 1) + 0.35 * Math.sin(2 * a), step = Math.floor(shelf), f = shelf - step, lean = 7 * (1 - v) ** 1.15;
  return Math.max(0.3, lean * 0.8 + 1.8 * (1 - Math.min(1, f * 3)) * (v < 0.98 ? 1 : 0) + 0.9 * Math.sin(3 * a + step * 2.1) + 0.35 * Math.sin(5 * a + step * 4.3 + 1) + 1.6);
};
const cliff = (m: Model, nx: number, ny: number) => {
  const p = (i: number, j: number): V => [(i / nx - 0.5) * CW, (j / ny) * (CH + 3) - 3, rock(i / nx, j / ny)];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = (j + 0.5) / ny, slope = rock((i + 0.5) / nx, j / ny) - rock((i + 0.5) / nx, (j + 1) / ny); m.at(0.94 + 0.06 * Math.sin(Math.floor(v * 7) * 2.3) + Math.max(-0.16, Math.min(0.18, slope * 0.03)) + (nx > 12 ? 0.05 * (chance(i, j) - 0.5) : 0)).quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); }
  m.at(1.05); for (let i = 0; i < nx; i++) { const a = p(i, ny), b = p(i + 1, ny); m.quad(a, b, [b[0], CH, 0], [a[0], CH, 0]); }
};

export const parts: Forms = {
  ...some(andor, ['ashlar', 'ashlar-high', 'brick', 'brick-high', 'footing', 'door', 'barn-door', 'window', 'window-small', 'window-tall', 'quoins', 'band', 'cornice', 'surround', 'casement', 'portal', 'door-arched', 'dormer', 'dormer-roof', 'shopfront', 'chimney-stack', 'chimney-brick', 'coach-arch', 'coach-doors', 'hedge']),
  ...some(west, ['boards']), ...some(murandy, ['wagon', 'wagon-canvas']), ...some(amadicia, ['fieldstone']), /** The same where the wall under it is of something else, so that it can't come and go. */ 'stone-floor': { ...amadicia.fieldstone, plain: (m) => m.at(0.97).quad([-5, 0, 0.26], [5, 0, 0.26], [5, 9, 0.26], [-5, 9, 0.26]), keep: undefined }, ...borderland,
  ...some(shienar, ['pole', 'pennant', 'banner', 'archers-balcony', 'bell']),
  ...some(kandor, ['slates', 'slates-end', 'ashlar-broad', 'tiles-low', 'tiles-low-end', 'ring']),
  'door-bell': doorBell, chime, 'hung-bell': hungBell, 'bell-cote': cote, belfry,
  'rose-blooms': blooms, 'flower-bed': bed, 'bed-flowers': flowers, 'rose-bush': bush, 'bush-blooms': bushBlooms,
  'banner-quarters': quarters, 'roses-red': roses(true), 'roses-white': roses(false),
  frame, 'terrace-cliff': { size: [CW, CH, 11], stretch: [1.7, 1.5, 1.5], fine: (m) => cliff(m, 18, 21), plain: (m) => cliff(m, 6, 7) },
};
