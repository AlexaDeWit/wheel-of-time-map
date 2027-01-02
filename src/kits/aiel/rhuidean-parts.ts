// Rhuidean's own parts: marble fronts filled with cut glass, unfinished masonry, columns fluted in spirals, mosaic in
// endless spirals, great windows of coloured glass, and what stands on the plaza.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

type P = readonly [number, number];
const TAU = Math.PI * 2;
const both = (m: Model, a: V, b: V, c: V) => m.tri(a, b, c).tri(c, b, a);
/** An arched opening, anticlockwise from its lower right corner. */
const arched = (w: number, spring: number, n: number, y0 = 0): P[] => [[w / 2, y0], ...Array.from({ length: n + 1 }, (_, i): P => { const a = (i / n) * Math.PI; return [(w / 2) * Math.cos(a), spring + (w / 2) * Math.sin(a)]; }), [-w / 2, y0]];
/** The frame between two such lines, standing out from the wall. */
const frame = (m: Model, a: readonly P[], b: readonly P[], z: number) => { for (let i = 1; i < a.length; i++) { const [p, q, r, s] = [a[i - 1], a[i], b[i], b[i - 1]], t = m.tone; m.quad([p[0], p[1], z], [s[0], s[1], z], [r[0], r[1], z], [q[0], q[1], z]).at(t * 0.7).quad([p[0], p[1], -0.4], [p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], -0.4]).at(t * 0.95).quad([s[0], s[1], z], [s[0], s[1], -0.4], [r[0], r[1], -0.4], [r[0], r[1], z]).at(t); } };

// ---------- A palace front: two storeys high, with a great pane in it ----------
const BW = 40, BH = 56;
const PANE = { x: 13, y0: 7, y1: 47 };
const front = (m: Model) => {
  for (const s of [-1, 1]) for (const [a, b, z] of [[13, 15, 1.1], [15, 17.4, 2], [17.4, 20, 1.3]]) m.at(1).box(s > 0 ? a : -b, 0, 0, s > 0 ? b : -a, 48.5, z, s > 0 ? (a === 17.4 ? 'krb' : 'kb') : a === 17.4 ? 'klb' : 'kb');
  m.at(1.04).box(-20, 0, 0, 20, 2.4, 2.6, 'klrb').at(0.97).box(-15, 2.4, 0, 15, 7, 1.2, 'kb');
  for (const [y0, y1, z, t] of [[47, 48.5, 1.1, 0.96], [48.5, 51, 2.2, 1], [51, 53, 1.5, 0.94], [53, 54.4, 2.6, 1.03], [54.4, 56, 3.4, 1.07]]) m.at(t).box(-20, y0, 0, 20, y1, z, 'klr');
  for (let i = 0; i < 20; i++) m.at(1).box(-19.5 + i * 2, 51.4, 1.5, -18.5 + i * 2, 53, 2.4, 'kt');
};
const frontFar = (m: Model) => { for (const s of [-1, 1]) m.at(1).box(s > 0 ? 13 : -20, 0, 0, s > 0 ? 20 : -13, 48.5, 1.5, s > 0 ? 'krb' : 'klb'); m.at(1).box(-20, 0, 0, 20, 7, 1.9, 'klrb').box(-20, 47, 0, 20, 53, 1.8, 'klr').at(1.05).box(-20, 53, 0, 20, 56, 3, 'klr'); };
/** Cut glass: facets that each catch the light their own way. */
const facets = (m: Model) => { const nx = 4, ny = 7, w = (2 * PANE.x) / nx, h = (PANE.y1 - PANE.y0) / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -PANE.x + i * w, y = PANE.y0 + j * h, c: V = [x + w * (0.35 + 0.3 * chance(i, j + 201)), y + h * (0.35 + 0.3 * chance(j, i + 202)), 1], q: V[] = [[x, y, 0.12], [x + w, y, 0.12], [x + w, y + h, 0.12], [x, y + h, 0.12]]; for (let k = 0; k < 4; k++) m.at([0.7, 0.95, 1.25, 0.85][k] * (0.85 + 0.3 * chance(i * 3 + 1, j + 200))).tri(q[k], q[(k + 1) % 4], c); } };

/** Where the masons stopped: courses stepping up and down, loose blocks, the inside of the wall in sight. */
function ragged(m: Model, cols: number, rich: boolean) {
  const W = 40, H = 24, t = 4, top = (i: number) => { const u = ((i + 0.5) / cols) * 8, k = Math.floor(u); return 3 + Math.round(6 * chance(k, 210) + 1.2 * Math.sin(k)) * 2.9; };
  for (let i = 0; i < cols; i++) { const a = -W / 2 + (i * W) / cols, b = a + W / cols, y = Math.min(H, top(i)); m.at(0.98).quad([a, 0, 0], [b, 0, 0], [b, y, 0], [a, y, 0]).at(0.82).quad([b, 0, -t], [a, 0, -t], [a, y, -t], [b, y, -t]).at(1.08).quad([a, y, 0], [b, y, 0], [b, y, -t], [a, y, -t]); for (const [x, j, s] of [[a, i - 1, -1], [b, i + 1, 1]] as const) { const low = j < 0 || j >= cols ? 0 : Math.min(H, top(j)); if (low < y) { m.at(0.86); if (s > 0) m.quad([x, low, 0], [x, low, -t], [x, y, -t], [x, y, 0]); else m.quad([x, low, -t], [x, low, 0], [x, y, 0], [x, y, -t]); } } }
  if (!rich) return;
  for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { const x = -W / 2 + (i + (j % 2 ? 0.5 : 0)) * 2.5, y = j * 2.9 + 0.1; if (x + 2.4 > W / 2 || y + 2.8 > Math.min(top(Math.floor(((x + 20) / W) * cols)), top(Math.min(cols - 1, Math.floor(((x + 22.4 ) / W) * cols)))) || chance(i, j + 211) < 0.35) continue; m.at(0.95 + 0.14 * chance(j, i + 212)).slab(x + 0.06, y, 0, x + 2.44, y + 2.7, 0.15 + 0.2 * chance(i, j)); }
  for (let i = 0; i < 9; i++) { const x = -18 + i * 4.4, y = Math.min(H, top(Math.floor(((x + 20) / W) * cols))); if (chance(i, 213) < 0.5) m.at(1.05).box(x - 0.9, y, -2.8, x + 0.9, y + 1.3, -1.2, 'b'); }
}

// ---------- Columns ----------
/** Flutes that wind up a shaft: radius and height from the foot, and how many turns. */
const twisted = (m: Model, line: readonly P[], flutes: number, turns: number, deep: number, rows: number) => {
  const n = flutes * 2, H0 = line[0][1], H1 = line[line.length - 1][1], R = (y: number) => { let k = 1; while (k < line.length - 1 && line[k][1] < y) k++; const [a, b] = [line[k - 1], line[k]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
  const p = (i: number, j: number): V => { const v = j / rows, y = H0 + (H1 - H0) * v, a = ((i % n) / n + v * turns) * TAU, r = R(y) * (i % 2 ? 1 - deep : 1); return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) m.at(i % 2 ? 1.14 : 0.84).quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1));
};
const SPIRAL: P[] = [[3.5, 3.4], [3.6, 20], [3.1, 54]];
const head = (m: Model, n: number) => m.at(1).box(-4.5, -1, -4.5, 4.5, 1.4, 4.5, 'b').lathe([[4.3, 1.4], [4.4, 2.2], [3.6, 2.6], [3.9, 3], [3.5, 3.4]], n, [1, 1.08, 0.85, 1]).lathe([[3.1, 54], [3.5, 54.4], [3.1, 54.9], [4.5, 58]], n, [1.05, 0.8, 1]).at(1.05).box(-4.6, 58, -4.6, 4.6, 60, 4.6);
const SPIRE: P[] = [[20, 0], [18, 90], [17, 200], [14, 300]];

// ---------- Mosaic ----------
/** Ribbons that wind into each other, four to a bay, and run on into the next. */
const spirals = (m: Model, seg: number, rich: boolean) => {
  const S = 14, turns = 2.25, z = 0.14;
  for (let q = 0; q < 4; q++) {
    const cx = (q % 2 ? 1 : -1) * (S / 2), cy = (q < 2 ? 0.5 : 1.5) * S, way = (q + (q >> 1)) % 2 ? 1 : -1, n = Math.round(turns * seg), at = (i: number, o: number): V => { const v = i / n, a = (0.25 + v * turns) * TAU, r = 0.5 + 6 * v; return [cx + way * (r + o) * Math.cos(a), cy + (r + o) * Math.sin(a), z]; };
    for (let i = 0; i < n; i++) { const w = 0.45 + 0.4 * Math.min(1, i / (n * 0.3)), a = at(i, -w), b = at(i, w), c = at(i + 1, w), d = at(i + 1, -w); m.at(rich ? 0.9 + 0.22 * chance(i, q + 220) : 1); if (way > 0) m.quad(a, b, c, d); else m.quad(c, b, a, d); }
  }
  for (const y of [0, 14, 27.3]) m.at(1).quad([-S, y, z], [S, y, z], [S, y + 0.7, z], [-S, y + 0.7, z]);
};
const tiles = (m: Model) => { const n = 14, one = 28 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -14 + i * one, y = j * one, g = 0.07; m.at(0.93 + 0.13 * chance(i + 2, j + 221)).quad([x + g, y + g, 0.07], [x + one - g, y + g, 0.07], [x + one - g, y + one - g, 0.07], [x + g, y + one - g, 0.07]); } };

// ---------- A great window, 20 wide and 24 high. Each colour of its glass is a part, laid over the one before ----------
const GW = 16, SPR = 13, Y0 = 1.5;
const win = (n: number): P[] => arched(GW, SPR + Y0, n, Y0);
const glass = (size: number, fine: (m: Model) => void, plain: (m: Model) => void = fine): Form => ({ size: [20, 25, size], stretch: [2.6, 2.6, 2.6], keep: 0.4, fine, plain });
/** Seen in a mirror, for her right hand is on our left. */
const other = (points: readonly P[]): P[] => points.map(([x, y]): P => [-x, y]).reverse();
/** One that stands facing us: robes, then what is not robes. */
const robe = (m: Model, rich: boolean) => {
  const z = 0.34, skirt: P[] = [[-3.1, 2.6], [3.1, 2.6], [2.1, 7.6], [1.35, 11], [-1.35, 11], [-2.1, 7.6]];
  m.at(0.95).plate(skirt, z, z).at(1.05).plate([[-1.35, 11], [1.35, 11], [2, 14.3], [0.6, 15], [-0.6, 15], [-2, 14.3]], z, z);
  m.at(0.85).plate(other([[-2, 14.3], [-3.1, 10.6], [-2.6, 8.9], [-1.7, 9.2], [-1.3, 12.6]]), z, z); // the arm at her side
  m.at(1.1).plate(other([[1.7, 14.4], [1.5, 13], [3.5, 13.4], [4.2, 16.4], [3.2, 16.3], [2.8, 14.9]]), z, z); // the one raised
  if (rich) { for (const [x, y, u, v, t] of [[-2.2, 2.8, -0.9, 10.8, 0.7], [-0.7, 2.8, -0.3, 10.8, 1.25], [0.7, 2.8, 0.35, 10.8, 0.72], [2.1, 2.8, 0.9, 10.8, 1.25], [-1, 11.4, -0.2, 14.6, 0.75], [1, 11.4, 0.2, 14.6, 1.2]]) m.at(t).quad([x - 0.16, y, z + 0.03], [x + 0.16, y, z + 0.03], [u + 0.1, v, z + 0.03], [u - 0.1, v, z + 0.03]); m.at(1.3).quad([-1.4, 10.9, z + 0.05], [1.4, 10.9, z + 0.05], [1.35, 11.4, z + 0.05], [-1.35, 11.4, z + 0.05]); }
};
const skin = (m: Model, n: number) => { const z = 0.42, oval = (x: number, y: number, a: number, b: number): P[] => Array.from({ length: n }, (_, i): P => [x + a * Math.cos((i / n) * TAU), y + b * Math.sin((i / n) * TAU)]); m.at(1.1).plate(oval(0, 16.4, 0.78, 1.05), z, z).quad([-0.35, 14.8, z], [0.35, 14.8, z], [0.32, 15.5, z], [-0.32, 15.5, z]).plate(oval(-3.75, 17.3, 0.42, 0.85), z, z).plate(oval(2.2, 8.5, 0.36, 0.55), z, z); };
const hair = (m: Model, rich: boolean) => { m.at(1); for (const s of [-1, 1]) { const q: V[] = [[s * 0.72, 13.4, 0.45], [s * 1.4, 13.9, 0.45], [s * 1.25, 16.9, 0.45], [s * 0.66, 16.7, 0.45]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } m.plate([[-1.25, 16.9], [0, 17.1], [1.25, 16.9], [0.7, 17.9], [0, 18.15], [-0.7, 17.9]], 0.45, 0.45); if (rich) for (const s of [-1, 1]) m.at(1).quad([s * 0.33 - 0.16, 16.45, 0.47], [s * 0.33 + 0.16, 16.45, 0.47], [s * 0.33 + 0.16, 16.57, 0.47], [s * 0.33 - 0.16, 16.57, 0.47]); };
const inside = (x: number, y: number, by = 0.3) => Math.abs(x) < GW / 2 - by && (y < SPR + Y0 || Math.hypot(x, y - SPR - Y0) < GW / 2 - by);
const pieces = (m: Model) => { // the ground of the window, in many panes
  const n = 10, r = 13, w = GW / n, h = 21.4 / r;
  m.at(1).plate(win(12), 0.15, 0.15);
  for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { const x = -GW / 2 + i * w, y = Y0 + j * h, g = 0.07; if (![[x, y], [x + w, y], [x, y + h], [x + w, y + h]].every(([a, b]) => inside(a, b, -0.02))) continue; m.at(0.8 + 0.42 * chance(i + 3, j + 230)).quad([x + g, y + g, 0.2], [x + w - g, y + g, 0.2], [x + w - g, y + h - g, 0.2], [x + g, y + h - g, 0.2]); }
};
const sun = (m: Model, rays: number) => { const c: P = [0, 7], z = 0.3; m.at(1.15).plate(Array.from({ length: 16 }, (_, i): P => [2.9 * Math.cos((i / 16) * TAU), c[1] + 2.9 * Math.sin((i / 16) * TAU)]), z, z); for (let i = 0; i < rays; i++) { const a = ((i + 0.5) / rays) * Math.PI, far = i % 2 ? 11.5 : 8.5, d = 0.09; let r = far; while (!inside(r * Math.cos(a), c[1] + r * Math.sin(a), 0.5)) r -= 0.5; m.at(0.95 + 0.12 * (i % 2)).tri([3.3 * Math.cos(a - d), c[1] + 3.3 * Math.sin(a - d), z], [r * Math.cos(a), c[1] + r * Math.sin(a), z], [3.3 * Math.cos(a + d), c[1] + 3.3 * Math.sin(a + d), z]); } };
const stars = (m: Model) => { for (let i = 0; i < 46; i++) { const x = (chance(i, 240) - 0.5) * 15, y = 2.5 + 19 * chance(i, 241), r = 0.14 + 0.5 * chance(i, 242) ** 3; if (!inside(x, y, 0.7)) continue; m.at(1.1).plate(Array.from({ length: 8 }, (_, k): P => { const q = k % 2 ? r * 0.4 : r * 1.5, a = (k / 8) * TAU; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }), 0.3, 0.3); } };
const hills = (m: Model) => { const z = 0.36, n = 16, f = (x: number, k: number) => 4.4 - k * 1.3 + 0.9 * Math.sin(x * 0.6 + k * 2) + 0.4 * Math.sin(x * 1.5 + k); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = -GW / 2 + (i * GW) / n, b = a + GW / n; m.at(k ? 0.8 : 1.1).quad([a, Y0, z + k * 0.04], [b, Y0, z + k * 0.04], [b, f(b, k), z + k * 0.04], [a, f(a, k), z + k * 0.04]); } };

// ---------- The plaza ----------
/** A column of clear glass a foot thick and as tall as the tree. Light runs about in it. */
const needle = (m: Model, rows: number, sides: number) => { for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const p = (k: number, y: number): V => { const a = ((k % sides) / sides) * TAU, r = y > 89 ? 0.3 : 0.6; return [r * Math.cos(a), y, r * Math.sin(a)]; }, y0 = (j * 90) / rows, y1 = ((j + 1) * 90) / rows; m.at(rows > 4 ? 0.72 + 0.75 * chance(i * 3 + 1, j + 250) ** 1.6 + (i === 1 ? 0.12 : 0) : 0.98).quad(p(i + 1, y0), p(i, y0), p(i, y1), p(i + 1, y1)); } };
const bole = (m: Model, n: number, twigs: boolean) => {
  const line: P[] = twigs ? [[9, -1], [6.4, 2], [5.2, 8], [4.8, 18], [5.4, 27], [3.6, 34]] : [[8, -1], [5.2, 7], [3.9, 34]], r = (k: number, i: number) => line[k][0] * (1 + (k < 2 ? 0.22 : 0.07) * Math.sin(((i % n) / n) * TAU * 6)), p = (k: number, i: number): V => { const a = ((i % n) / n) * TAU; return [r(k, i) * Math.cos(a), line[k][1], r(k, i) * Math.sin(a)]; };
  for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) m.at(0.92 + (twigs ? 0.16 * chance(i, k + 260) : 0.08)).quad(p(k - 1, i + 1), p(k - 1, i), p(k, i), p(k, i + 1));
  for (const [x, y, z, s] of LIMBS) { const q: V = [x * 0.5, 30 + (y - 30) * 0.6, z * 0.5], e: V = [x, y, z]; if (!twigs) { m.at(0.99).beam([x * 0.05, 24, z * 0.05], e, 2.6 * s, 2.6 * s, false); continue; } m.at(0.97).beam([x * 0.05, 24, z * 0.05], q, 3.4 * s, 3.4 * s); m.beam(q, e, 2 * s, 2 * s, false); for (let k = 0; k < 6; k++) { const a = k * 1.05 + x; m.at(1.05).beam(e, [x + 8 * Math.cos(a), y + 2 + 3 * chance(k, 261), z + 8 * Math.sin(a)], 0.7, 0.7, false); } }
};
/** Where the limbs of Avendesora end: each carries a cloud of leaves. */
export const LIMBS: readonly (readonly [number, number, number, number])[] = [[0, 82, 0, 1.1], [26, 58, 8, 1], [-24, 60, 12, 1], [6, 62, 27, 1], [-8, 60, -27, 1], [20, 70, -18, 0.9], [-19, 74, -10, 0.9], [34, 48, -14, 0.8], [-36, 47, -6, 0.8], [18, 46, 32, 0.8], [-22, 46, 31, 0.8], [38, 20, 16, 0.65], [-33, 20, 24, 0.65], [-28, 21, -29, 0.65], [27, 21, -32, 0.65]];
/** Leaves of three lobes, in a broad cloud. */
const leaves = (m: Model) => {
  for (let i = 0; i < 205; i++) {
    const v = 1 - (2 * (i + 0.5)) / 205, a = i * 2.39996, r = Math.sqrt(1 - v * v) * (0.82 + 0.18 * chance(i, 270)), c: V = [14 * r * Math.cos(a), 7 + 6.4 * v, 14 * r * Math.sin(a)], t = chance(i, 271) * TAU, s = 1.5 + 0.7 * chance(i, 272), tilt = 0.5 * (chance(i, 273) - 0.5);
    for (let k = 0; k < 3; k++) { const b = t + (k * TAU) / 3, u = Math.cos(b), w = Math.sin(b), tip: V = [c[0] + u * s * 1.35, c[1] + tilt * u * s - 0.35, c[2] + w * s * 1.35], l: V = [c[0] + s * (u * 0.8 - w * 0.55), c[1] + 0.15, c[2] + s * (w * 0.8 + u * 0.55)], q: V = [c[0] + s * (u * 0.8 + w * 0.55), c[1] + 0.15, c[2] + s * (w * 0.8 - u * 0.55)]; m.at(0.8 + 0.3 * (v + 1) * 0.5 + 0.16 * chance(i, k + 274)); both(m, c, l, tip); both(m, c, tip, q); }
  }
};
/** Three women who hold a wide-mouthed fish over their heads. */
const women = (m: Model, n: number, rich: boolean) => {
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.5, x = 2.3 * Math.cos(a), z = 2.3 * Math.sin(a), line: P[] = rich ? [[1.35, 0], [1.2, 1.2], [1.05, 3.4], [1.12, 5.2], [0.8, 6.8], [1, 8.2], [0.95, 9], [0.4, 9.6], [0.38, 10]] : [[1.35, 0], [0.95, 8.6], [0.5, 11.4]];
    m.at(1).lathe(line, n, line.slice(1).map((_, i) => 0.95 + 0.05 * (i % 3)), x, z); if (rich) m.at(1.06).lathe([[0, 9.8], [0.62, 10.5], [0.5, 11.3], [0, 11.5]], n, undefined, x, z);
    for (const s of [-1, 1]) { const sx = x - s * 0.9 * Math.sin(a), sz = z + s * 0.9 * Math.cos(a); if (!rich) { if (s > 0) m.at(1).beam([x, 10, z], [x * 0.5, 13, z * 0.5], 0.7, 0.9, false); continue; } m.at(1).beam([sx, 8.8, sz], [sx * 1.1, 10.9, sz * 1.1], 0.45, 0.45, rich).beam([sx * 1.1, 10.9, sz * 1.1], [sx * 0.55, 12.9, sz * 0.55], 0.36, 0.36, rich); }
  }
  const body: readonly (readonly [number, number, number])[] = rich ? [[-4.6, 0.5, 0.25], [-3.2, 1, 0.7], [-1, 1.7, 1.25], [1.4, 1.75, 1.35], [3, 1.4, 1.3], [3.9, 1.5, 1.6], [4.2, 1.2, 1.3], [3.5, 0.7, 0.8]] : [[-4.6, 0.5, 0.25], [-1, 1.7, 1.25], [3.9, 1.5, 1.6], [3.5, 0.7, 0.8]], q = rich ? 12 : 6, p = (j: number, i: number): V => { const b = ((i % q) / q) * TAU, [l, h, w] = body[j]; return [l, 14 + h * Math.sin(b), w * Math.cos(b)]; };
  for (let j = 1; j < body.length; j++) for (let i = 0; i < q; i++) m.at(j > body.length - 2 ? 0.45 : 0.96 + 0.08 * ((i + j) % 2)).quad(p(j - 1, i), p(j, i), p(j, i + 1), p(j - 1, i + 1));
  both(m.at(1), [-4.4, 14, 0], [-6.2, 15.8, 0], [-5.4, 14, 0]); both(m, [-4.4, 14, 0], [-5.4, 14, 0], [-6.2, 12.4, 0]); both(m, [-1.6, 15.5, 0], [1.6, 15.6, 0], [-0.6, 17, 0]);
};
const strideSteps = (m: Model) => { const n = 20; for (let i = 0; i < n; i++) { const y = ((i + 1) * 14) / n, z = 30 - i * 3; m.at(0.84).quad([-15, i ? y - 0.7 : -1, z], [15, i ? y - 0.7 : -1, z], [15, y, z], [-15, y, z]).at(1.05).quad([-15, y, z + 0.08], [15, y, z + 0.08], [15, y, z - 3], [-15, y, z - 3]); } for (const s of [1, -1]) { m.at(0.94); for (let i = 0; i < n; i++) { const y = ((i + 1) * 14) / n, z = 30 - i * 3, q: V[] = [[15 * s, -1, z], [15 * s, -1, z - 3], [15 * s, y, z - 3], [15 * s, y, z]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } } };

export const rhuidean: Forms = {
  'palace-front': { size: [BW, BH, 3.4], stretch: [1.6, 1.5, 1.6], keep: 1, fine: front, plain: frontFar },
  'palace-glass': { size: [BW, BH, 1], stretch: [1.6, 1.5, 1.6], keep: 1, fine: facets, plain: (m) => m.at(0.94).quad([-PANE.x, PANE.y0, 0.4], [PANE.x, PANE.y0, 0.4], [PANE.x, PANE.y1, 0.4], [-PANE.x, PANE.y1, 0.4]) },
  /** A wall that was never finished. Its outer face is at z = 0. */
  'unfinished-wall': { size: [40, 24, 4.4], stretch: [1.6, 1.8, 1.5], fine: (m) => ragged(m, 16, true), plain: (m) => ragged(m, 8, false) },
  /** Twenty paces high and fluted in spirals. */
  'column-spiral': { size: [9.2, 60, 9.2], stretch: [1.6, 1.6, 1.6], fine: (m) => { head(m, 24); twisted(m, SPIRAL, 14, 1.25, 0.13, 20); }, plain: (m) => { m.at(1).box(-4.5, -1, -4.5, 4.5, 1.6, 4.5, 'b').lathe([[3.45, 1.6], [3.4, 20], [2.95, 54], [4.4, 58]], 10).at(1.05).box(-4.6, 58, -4.6, 4.6, 60, 4.6); } },
  'column-spiral-broken': { size: [9.2, 26, 9.2], stretch: [1.6, 2.4, 1.6], fine: (m) => { m.at(1).box(-4.5, -1, -4.5, 4.5, 1.4, 4.5, 'b').lathe([[4.3, 1.4], [4.4, 2.2], [3.5, 3.4]], 20); twisted(m, [[3.5, 3.4], [3.5, 22]], 14, 0.45, 0.13, 8); m.at(1.05).lathe([[3.5, 22], [2, 26], [0, 24]], 20); }, plain: (m) => m.at(1).box(-4.5, -1, -4.5, 4.5, 1.6, 4.5, 'b').lathe([[3.4, 1.6], [3.4, 22], [2, 25.6], [0, 24]], 10) },
  /** Fifty feet thick and a hundred paces high. */
  'column-colossal': {
    size: [60, 300, 60], stretch: [1.4, 1.4, 1.4],
    fine: (m) => { m.at(1).box(-30, -2, -30, 30, 7, 30, 'b').lathe([[29, 7], [29.6, 10], [26, 13], [27.5, 16], [25, 19], [25, 100], [23.5, 200], [22, 278], [24, 281], [22, 284], [28.5, 293]], 40, [1, 1.07, 0.85, 1, 1, 1.02, 1.04, 1.1, 0.8, 1]).at(1.04).box(-29, 293, -29, 29, 300, 29); for (let j = 1; j < 16; j++) { const y = 19 + j * 16.3, r = y < 100 ? 25 : y < 200 ? 25 - ((y - 100) / 100) * 1.5 : 23.5 - ((y - 200) / 78) * 1.5; m.at(0.8).lathe([[r + 0.06, y - 0.2], [r + 0.06, y + 0.2]], 40); } },
    plain: (m) => m.at(1).box(-30, -2, -30, 30, 8, 30, 'b').lathe([[27, 8], [25, 19], [22.3, 282], [28, 293]], 14).at(1.04).box(-29, 293, -29, 29, 300, 29),
  },
  /** What tops one that was finished: a collar, and a spire fluted the same way. */
  'tower-spire': { size: [40, 120, 40], stretch: [1.6, 1.6, 1.6], fine: (m) => { m.at(1).lathe([[14, 0], [16.5, 5], [16.5, 9], [13.4, 11]], 24, [0.9, 1.1, 0.8]); twisted(m, [[13.6, 10.5], [10, 40], [4.4, 84], [1.2, 112]], 12, 0.7, 0.11, 12); m.at(1.1).lathe([[1.2, 111], [2.3, 113], [2.3, 115], [0, 120]], 12); }, plain: (m) => m.at(0.99).lathe([[14, 0], [16.5, 6], [13, 11], [9.5, 40], [4.2, 84], [0, 120]], 12) },
  /** A tower fluted in a spiral, that stops short. */
  'tower-spiral': { size: [40, 300, 40], stretch: [1.6, 1.6, 1.6], fine: (m) => { twisted(m, SPIRE, 12, 1.5, 0.11, 24); m.at(0.5).lathe([[13, 300], [11, 300], [11, 290], [0, 290]], 24, [1.1, 0.5, 0.3]); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + 1.5 * TAU, h = 3 + 14 * chance(i, 280), d = TAU / 48, p = (r: number, y: number, s: number): V => [r * Math.cos(a + s * d), y, r * Math.sin(a + s * d)]; m.at(1).quad(p(13.2, 299, 1), p(13.2, 299, -1), p(13.2, 300 + h * 0.6, -1), p(13.2, 300 + h * 0.6, 1)).at(0.7).quad(p(11, 299, -1), p(11, 299, 1), p(11, 300 + h * 0.6, 1), p(11, 300 + h * 0.6, -1)).at(1.08).quad(p(13.2, 300 + h * 0.6, 1), p(13.2, 300 + h * 0.6, -1), p(11, 300 + h * 0.6, -1), p(11, 300 + h * 0.6, 1)); } }, plain: (m) => m.at(0.99).lathe([[19, 0], [17, 90], [16, 200], [13, 300], [13, 304], [0, 300]], 12, [1, 1, 1, 1, 0.5]) },

  'mosaic-spirals': { size: [28, 28, 0.2], stretch: [1.5, 1.5, 1.5], keep: 1.1, fine: (m) => spirals(m, 16, true), plain: (m) => spirals(m, 4.4, false) },
  'mosaic-tiles': { size: [28, 28, 0.1], stretch: [1.5, 1.5, 2], plain: 'bare', fine: tiles },
  'steps-stride': { size: [30, 14, 60], stretch: [1.5, 1.4, 1.4], fine: strideSteps, plain: (m) => m.at(0.95).quad([-15, 0, 30.5], [15, 0, 30.5], [15, 14, -28.5], [-15, 14, -28.5]).quad([15, -1, 30.5], [15, -1, -30], [15, 14, -28.5], [15, 0, 30.5]).quad([-15, -1, -30], [-15, -1, 30.5], [-15, 0, 30.5], [-15, 14, -28.5]) },

  /** The stone round a great window, with bars across it. */
  'window-great': { size: [20, 25, 1.5], stretch: [2.6, 2.6, 2.6], fine: (m) => { frame(m.at(1), win(20), arched(18.2, SPR + Y0, 20, 0.6), 1); frame(m.at(1.05), arched(18.2, SPR + Y0, 20, 0.6), arched(20, SPR + Y0, 20, 0), 1.5); m.at(1.06).slab(-10, 0, -0.4, 10, 1.5, 1.5); }, plain: (m) => { frame(m.at(1), win(6), arched(20, SPR + Y0, 6, 0), 1.3); m.at(1.06).slab(-10, 0, -0.4, 10, 1.5, 1.4); } },
  'glass-ground': glass(0.3, pieces, (m) => m.at(1).plate(win(8), 0.2, 0.2)),
  'glass-robe': glass(0.5, (m) => robe(m, true), (m) => robe(m, false)),
  'glass-skin': glass(0.5, (m) => skin(m, 14), (m) => skin(m, 6)),
  'glass-hair': glass(0.5, (m) => hair(m, true), (m) => hair(m, false)),
  'glass-sun': glass(0.4, (m) => sun(m, 17), (m) => sun(m, 9)),
  'glass-stars': glass(0.4, stars, (m) => { let k = 0; for (let i = 0; i < 46; i++) { const x = (chance(i, 240) - 0.5) * 15, y = 2.5 + 19 * chance(i, 241), r = 0.14 + 0.5 * chance(i, 242) ** 3; if (!inside(x, y, 0.7) || k++ > 40) continue; m.at(1.1).quad([x, y - r, 0.3], [x + r, y, 0.3], [x, y + r, 0.3], [x - r, y, 0.3]); } }),
  'glass-hills': glass(0.5, hills),
  /** A tall arch with no glass in it. */
  'arch-open': { size: [12, 20, 0.9], stretch: [1.5, 1.5, 1.5], fine: (m) => { m.at(0.2).plate(arched(9, 13, 12), 0.1, 0.1); frame(m.at(1.04), arched(9, 13, 12), arched(12, 13, 12), 0.7); m.at(1.08).slab(-6, 0, 0, 6, 0.9, 0.9); }, plain: (m) => { m.at(0.2).plate(arched(9, 13, 4), 0.1, 0.1); frame(m.at(1.04), arched(9, 13, 4), arched(12, 13, 4), 0.7); } },
  /** A leaf of a tall bronze door, hinged at x = 0. Both faces. */
  'bronze-leaf': { size: [9, 30, 0.9], stretch: 1.5, fine: (m) => { m.at(0.9).box(0, 0.2, -0.3, 9, 30, 0.3); for (const s of [1, -1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { const x = 0.7 + i * 4, y = 1 + j * 5.8, q = (a: number, b: number, c: number, d: number, o: number) => (s > 0 ? m.box(a, b, 0.3, c, d, o, 'k') : m.box(a, b, -o, c, d, -0.3, 'f')); m.at(1.15); q(x, y, x + 3.6, y + 5, 0.38); m.at(0.85); q(x + 0.4, y + 0.4, x + 3.2, y + 4.6, 0.41); m.at(1.25); q(x + 1.3, y + 2, x + 2.3, y + 3, 0.45); } }, plain: (m) => m.at(1).box(0, 0.2, -0.36, 9, 30, 0.36) },
  'dome-low': { size: [90, 13, 90], stretch: 1.6, fine: (m) => m.at(1).lathe([[45, 0], [45, 2], [43.6, 2.6], [39, 5.4], [32, 8.2], [23, 10.6], [12, 12.3], [0, 13]], 40, [0.95, 1.05, 0.98, 1.02, 1, 1.04, 1.02]), plain: (m) => m.at(1).lathe([[45, 0], [44.4, 2.4], [32, 8.2], [0, 13]], 14, [0.95, 1, 1.03]) },
  /** Broad smooth slabs, with a little dust between them. Its top is at y = 0.3. */
  paving: { size: [40, 0.3, 40], stretch: [1.6, 2, 1.6], fine: (m) => { m.at(0.8).quad([-20, 0.18, 20], [20, 0.18, 20], [20, 0.18, -20], [-20, 0.18, -20]); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = -20 + i * 5, z = -20 + j * 5; m.at(0.94 + 0.1 * chance(i, j + 290)).quad([x + 0.06, 0.3, z + 4.94], [x + 4.94, 0.3, z + 4.94], [x + 4.94, 0.3, z + 0.06], [x + 0.06, 0.3, z + 0.06]); } }, plain: (m) => m.at(0.98).quad([-20, 0.28, 20], [20, 0.28, 20], [20, 0.28, -20], [-20, 0.28, -20]) },
  'fountain-women': { size: [12.4, 17, 7], stretch: 1.6, fine: (m) => women(m, 14, true), plain: (m) => women(m, 4, false) },

  'glass-column': { size: [1.2, 90, 1.2], stretch: [1.8, 1.4, 1.8], keep: 0.6, fine: (m) => needle(m, 18, 6), plain: (m) => needle(m, 1, 4) },
  'great-bole': { size: [80, 90, 80], stretch: 1.3, fine: (m) => bole(m, 36, true), plain: (m) => bole(m, 6, false) },
  'trefoil-leaves': { size: [30, 15, 30], stretch: 1.7, fine: leaves, plain: (m) => m.at(0.98).lathe([[0, 1.5], [5, 0.6], [13, 4], [14, 8], [9, 12.4], [0, 13.6]], 8, [0.7, 0.78, 0.9, 1.03, 1.12]) },
  /** A doorway of red stone whose straight sides the eye cannot follow. */
  'twisted-doorway': { size: [7, 11, 3], stretch: 1.3, fine: (m) => { const n = 7; for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const f = (t: number): V => [s * (2.6 + 0.3 * Math.sin(t * 3)), t * 10, s * 0.9 * (t - 0.5) * 1.8]; m.at(0.95 + 0.06 * (k % 2)).beam(f(k / n), f((k + 1) / n), 1, 1.1); } m.at(1.05).beam([-3.2, 10.4, -0.9], [3.2, 10.1, 0.9], 1.1, 1.1).at(0.9).beam([-3.2, 0.5, 0.9], [3.2, 0.5, -0.9], 1, 1.1); }, plain: (m) => { for (const s of [-1, 1]) m.at(0.98).beam([s * 2.6, 0, -s * 0.8], [s * 2.7, 10, s * 0.8], 1, 1.1); m.at(1).beam([-3.2, 10.4, -0.9], [3.2, 10.1, 0.9], 1.1, 1.1).at(0.9).beam([-3.2, 0.5, 0.9], [3.2, 0.5, -0.9], 1, 1.1); } },
  /** A flat silvery ring ten feet across, thin as a blade. */
  'silver-ring': { size: [10, 0.3, 10], stretch: 1.4, keep: 0.3, fine: (m) => annulus(m, 36), plain: (m) => annulus(m, 12) },
  plinth: { size: [2, 3, 2], stretch: [1.6, 1.8, 1.6], fine: (m) => m.at(1).lathe([[1, 0], [0.9, 0.5], [0.55, 2.8], [0.5, 3], [0, 3]], 8, [0.8, 1.05, 1.2, 1.1]), plain: (m) => m.at(1.03).lathe([[1, 0], [0.5, 3], [0, 3]], 5) },
  /** Black metal, narrow as a spear, standing on its end. */
  'black-spire': { size: [0.5, 7, 0.5], stretch: 1.5, fine: (m) => m.at(1).lathe([[0.1, 0], [0.22, 2], [0.16, 5], [0, 7]], 8), plain: (m) => m.at(1).lathe([[0.15, 0], [0.19, 3], [0, 7]], 4) },
};
function annulus(m: Model, n: number) { for (let i = 0; i < n; i++) for (const s of [1, -1]) { const p = (k: number, r: number): V => { const a = ((k % n) / n) * TAU; return [r * Math.cos(a), 0.15 + s * 0.04, -r * Math.sin(a)]; }, q = [p(i, 4.2), p(i, 5), p(i + 1, 5), p(i + 1, 4.2)]; m.at(1 + 0.2 * Math.sin(i)); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } }
