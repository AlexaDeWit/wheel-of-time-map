// The great things of the One Power: the cavern and the pool of the Eye, Far Madding's floor, and what Egwene left at Merrilor.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { carved } from '../old-stones/carved';
import { parts as stones } from '../old-stones/parts';
import { across, both, mix, skin, TAU } from './shape';

type P2 = readonly [number, number];
/** A six-sided crystal from its root to its point. */
function shard(m: Model, from: V, to: V, r: number, rich: boolean, k = 0) {
  const way: V = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], n = rich ? 6 : 3, neck = mix(from, to, 0.76 + 0.1 * chance(k, 3)), cut = (q: number) => Array.from({ length: n }, (_, i): P2 => { const a = (i / n) * TAU + k, u = q * (0.85 + 0.3 * chance(i, k)); return [u * Math.cos(a), u * Math.sin(a)]; });
  const over: V = Math.abs(way[1]) > 0.9 * Math.hypot(...way) ? [0, 0, 1] : [0, 1, 0], tone = (i: number) => 0.88 + 0.24 * chance(i, k + 7);
  const root = across(from, way, cut(r * 0.8), over), girth = across(neck, way, cut(r), over); skin(m, [root, girth], { ends: 'first', tone });
  for (let i = 0; i < n; i++) m.at(tone(i + 1)).tri(girth[i], girth[(i + 1) % n], to);
}
/** The same, hanging from above, with its root at three feet. */
const hung = (m: Model, rich: boolean) => { const from = m.pos.length; clump(m, rich); for (let i = from; i < m.pos.length; i += 3) { m.pos[i + 1] = 3 - m.pos[i + 1]; m.pos[i + 2] *= -1; } };
/** A clump that grows out of one point, up and aside. */
const clump = (m: Model, rich: boolean) => { const n = rich ? 15 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4, lean = i ? 0.3 + 0.75 * chance(i, 1) : 0.08, l = i ? 1.3 + 1.3 * chance(i, 2) : 2.9; shard(m, [0.25 * Math.cos(a), -0.2, 0.25 * Math.sin(a)], [l * Math.sin(lean) * Math.cos(a), l * Math.cos(lean), l * Math.sin(lean) * Math.sin(a)], (rich ? 0.2 : 0.34) + 0.16 * chance(i, 5), rich, i); } };

// ---------- The Eye of the World ----------
/** An almond with its points at x = -1 and 1, going round anticlockwise from above. */
const almond = (n: number): P2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2, u = t < 1 ? 1 - 2 * t : 2 * (t - 1) - 1, s = t < 1 ? -1 : 1; return [u, s * (1 - Math.abs(u) ** 1.7)]; });
const LONG = 27, WIDE = 11.5;
const shore = (n: number, k: number, y: number): V[] => almond(n).map(([x, z]): V => [x * (LONG + k), y, z * (WIDE + k)]);
const water = (m: Model, rich: boolean) => { const n = rich ? 64 : 16, edge = shore(n, 0, 0.1); for (let i = 0; i < n; i++) m.at(1).tri([0, 0.1, 0], edge[i], edge[(i + 1) % n]); };
/** The flat edging of crystals, a hand high. */
const edging = (m: Model, rich: boolean) => { const n = rich ? 96 : 20, a = shore(n, 0, 0), b = shore(n, 0, 0.5), c = shore(n, 1.1, 0.5), d = shore(n, 1.1, 0); for (let i = 0; i < n; i++) { const j = (i + 1) % n, t = rich ? 0.8 + 0.4 * chance(i, 2) : 1, lift = (p: V): V => [p[0], p[1] + (rich ? 0.22 * chance(Math.round(p[0] * 9), 4) : 0.1), p[2]]; m.at(t).quad(lift(c[i]), lift(c[j]), lift(b[j]), lift(b[i])).at(t * 0.9).quad(a[j], a[i], lift(b[i]), lift(b[j])).quad(d[i], d[j], lift(c[j]), lift(c[i])); } };
/** The empty basin that is left, and the steps down into it. The cavern's floor has to leave room for it, so it stands in a raised one. */
const DEEP = 7;
const basin = (m: Model, rich: boolean) => { const n = rich ? 64 : 16, rows = rich ? 5 : 1; m.lined((q) => { for (let k = 0; k < rows; k++) { const at = (j: number) => shore(n, -j * 3.4 / rows, DEEP * (1 - j / rows)), a = at(k), b = at(k + 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; q.at(0.95 + 0.06 * (rich ? chance(i, k) : 0.5)).quad(b[i], b[j], a[j], a[i]); } } const low = shore(n, -3.4, 0.02); for (let i = 0; i < n; i++) q.at(0.92).tri([0, 0.02, 0], low[i], low[(i + 1) % n]); }, 0.9); };
/** The floor of living rock round the pool, with the pool left out. */
const SHELF = 15, lip = (n: number, k: number, y: number): V[] => almond(n).map(([x, z]): V => { const a = Math.atan2(z * (WIDE + k), x * (LONG + k)); return [(LONG + k) * Math.cos(a), y, (WIDE + k + 6) * Math.sin(a)]; });
const shelf = (m: Model, rich: boolean) => { const n = rich ? 64 : 15, a = shore(n, 0.9, DEEP), b = lip(n, SHELF, DEEP), c = lip(n, SHELF, 0), d = shore(n, 0.9, 0); for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.at(0.96 + 0.08 * (rich ? chance(i) : 0.5)).quad(b[i], b[j], a[j], a[i]).at(0.82).quad(c[i], c[j], b[j], b[i]).at(0.7).quad(d[j], d[i], a[i], a[j]).quad(d[i], d[j], c[j], c[i]); } };
/** The back half of a dome of rough rock. */
const VAULT: V = [LONG + SHELF + 3, 34, WIDE + SHELF + 9];
const vault = (m: Model, rich: boolean) => {
  const n = rich ? 30 : 9, rows = rich ? 16 : 5, p = (i: number, k: number, out = 0): V => { const a = Math.PI + (i / n) * Math.PI, e = (k / rows) * Math.PI / 2, rough = 1 + (rich ? 0.09 : 0) * (chance(i % n, k) - 0.5) + out, c = k === rows ? 0 : Math.cos(e) ** 0.8; return [VAULT[0] * rough * c * Math.cos(a), VAULT[1] * (k ? rough : 1) * Math.sin(e), VAULT[2] * rough * c * Math.sin(a)]; };
  const T = 0.05;
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = p(i, k), b = p(i + 1, k), c = p(i + 1, k + 1), d = p(i, k + 1), A = p(i, k, T), B = p(i + 1, k, T), C = p(i + 1, k + 1, T), D = p(i, k + 1, T); m.at(rich ? 0.82 + 0.3 * chance(i + 40, k) : 0.97); if (k < rows - 1) m.quad(a, b, c, d).at(0.9).quad(B, A, D, C); else m.tri(a, b, c).at(0.9).tri(B, A, C); }
  for (let k = 0; k < rows; k++) for (const i of [0, n]) { const a = p(i, k), b = p(i, k + 1), A = p(i, k, T), B = p(i, k + 1, T); m.at(0.75); if (i) m.quad(a, A, B, b); else m.quad(A, a, b, B); }
};
const steps = (m: Model) => { for (let i = 0; i < 7; i++) m.at(0.9 + 0.06 * (i % 2)).box(-2, 0, 7 - i - 1, 2, 7 - i - 0.02 * i, 7 - i, 'b'); };
/** What stands in the empty pool: a column of crystal too thick to put one's arms round. */
const pillar = (m: Model, rich: boolean) => { const n = rich ? 9 : 5, rows: P2[] = [[0, 1.5], [0.8, 1.2], [6.5, 1.05], [8.2, 0.85], [9, 0.15]], tone = (i: number, k: number) => 0.9 + 0.2 * chance(i, k); skin(m, rows.map(([y, r], k) => Array.from({ length: n }, (_, i): V => { const a = -(i / n) * TAU - k * 0.11, q = r * (0.9 + 0.2 * chance(i, 9)); return [q * Math.cos(a), y, q * Math.sin(a)]; })), { tone }); };

// ---------- Far Madding ----------
const FLOOR = 50, RED = 7;
/** Tiles in rings, walls and ways of a maze in two colours. Gives the faces of one of them. */
const maze = (m: Model, rich: boolean, blue: boolean) => {
  const rows = rich ? 20 : 4, n = rich ? 60 : 24, p = (r: number, i: number): V => { const a = (i / n) * TAU; return [r * Math.cos(a), 0.12, r * Math.sin(a)]; };
  const wall = (k: number, i: number) => { if (!rich) return (i + k) % 2 === 0; const sector = Math.floor(i / 5); if (k % 2) return i % 5 === Math.floor(chance(sector, k) * 5) && chance(sector, k + 30) < 0.72; return !(i % 15 === Math.floor(chance(Math.floor(i / 15), k + 60) * 15)); };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { if (wall(k, i) !== blue) continue; const a = RED + ((FLOOR - RED) * k) / rows, b = RED + ((FLOOR - RED) * (k + 1)) / rows; m.at(rich ? 0.95 + 0.1 * chance(i, k) : 1).quad(p(a, i + 1), p(b, i + 1), p(b, i), p(a, i)); }
};
/** The red oval, pointed at both ends, and its yellow rim. */
const oval = (k: number) => (m: Model, rich: boolean) => { const n = rich ? 40 : 16, e = almond(n).map(([x, z]): V => [x * (RED - 1 + k), 0.16 - k * 0.02, z * (2.8 + k * 0.7)]); for (let i = 0; i < n; i++) m.at(1).tri([0, 0.16 - k * 0.02, 0], e[i], e[(i + 1) % n]); };
const middle = (m: Model, rich: boolean) => { const n = rich ? 60 : 24; for (let i = 0; i < n; i++) { const q = (j: number): V => [RED * Math.cos((j / n) * TAU), 0.1, RED * Math.sin((j / n) * TAU)]; m.at(1).tri([0, 0.1, 0], q(i + 1), q(i)); } };
/** The metal collar round one of the three discs, marked like a compass. */
const collar = (m: Model, rich: boolean) => { const n = rich ? 48 : 16; m.at(0.95).lathe([[3.5, 0.1], [3.45, 0.3], [3, 0.3], [3, 0.1]], n); if (rich) for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, l = i % 8 ? i % 4 ? 0.1 : 0.16 : 0.22, c = Math.cos(a), s = Math.sin(a); m.at(0.42).beam([(3.22 - l) * c, 0.315, (3.22 - l) * s], [(3.22 + l) * c, 0.315, (3.22 + l) * s], 0.02, i % 8 ? 0.035 : 0.07, false); } };
/** The long thin wedge that lies in the disc and swings to where somebody channels. Its point is at -z. */
const wedge = (m: Model) => { const a: V = [0, 0.2, -2.9], b: V = [0.42, 0.2, 2.6], c: V = [-0.42, 0.2, 2.6], A: V = [0, 0.26, -2.9], B: V = [0.3, 0.46, 2.6], C: V = [-0.3, 0.46, 2.6]; m.at(1.08).tri(C, B, A).at(1).quad(a, A, B, b).at(0.9).quad(A, a, c, C).at(1).quad(c, b, B, C); };

// ---------- Merrilor ----------
/** Broken ground that has frozen to crystal, 60 feet across, with low facets. */
const sheet = (m: Model, rich: boolean) => {
  const rows = rich ? 9 : 2, n = rich ? 34 : 12, p = (k: number, i: number): V => { const j = i % n, a = ((j + (k % 2) * 0.5) / n) * TAU, r = k ? (30 * (k + (k < rows ? 0.5 * (chance(j, k) - 0.5) : 0))) / rows * (k === rows ? 0.84 + 0.16 * (rich ? chance(j, 77) : 1) : 1) : 0; return [r * Math.cos(a), k === rows ? 0 : (0.25 + (rich ? 1.15 * chance(j, k + 20) : 0.6)) * (1.1 - (k / rows) * 0.5), r * Math.sin(a)]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const t = (q: number) => m.at(rich ? 0.84 + 0.32 * chance(i, k * 2 + q) : 1), a = p(k, i), b = p(k, i + 1), c = p(k + 1, i + 1), d = p(k + 1, i); if (k) t(0).tri(a, b, d); t(1).tri(b, c, d); }
};
/** A crack in the earth, mended and brimful of crystal, like a little river. */
const crack = (m: Model, rich: boolean) => { const n = rich ? 14 : 4, p = (i: number, s: number): V => { const x = (i / n) * 40 - 20, w = (rich ? 0.5 + 0.5 * chance(i, 3) : 0.75) * (1 - Math.abs(x / 20) ** 3) + 0.04; return [x, 0, 1.5 * Math.sin(x * 0.42) + 1.1 * Math.sin(x * 0.9 + 1) + s * w]; }; for (let i = 0; i < n; i++) { const up = (j: number): V => { const a = p(j, 0); return [a[0], 0.3, a[2]]; }; m.at(1.06).quad(p(i, 1), p(i + 1, 1), up(i + 1), up(i)).at(0.92).quad(up(i), up(i + 1), p(i + 1, -1), p(i, -1)); } };
/** The column in the middle: as thick as a leatherleaf, fifty feet high. */
const column = (m: Model, rich: boolean) => {
  const n = rich ? 15 : 7, rows: P2[] = rich ? [[0, 11], [2, 8.9], [6, 7.6], [13, 7.5], [21, 7], [29, 7.1], [37, 6.5], [43, 5.9], [47, 4.1], [50, 1]] : [[0, 11], [4, 8.2], [37, 6.6], [50, 1]];
  skin(m, rows.map(([y, r], k) => Array.from({ length: n }, (_, i): V => { const a = -(i / n) * TAU, q = r * (0.88 + 0.24 * chance(rich ? i : i * 2, 11)) * (rich && k > 1 && k < 9 ? 0.93 + 0.14 * chance(i, k + 40) : 1), t = rich && k > 1 && k < 9 ? 5 * (chance(i, k) - 0.5) : 0; return [q * Math.cos(a), Math.min(50, y + t), q * Math.sin(a)]; })), { tone: (i, k) => 0.86 + 0.28 * chance(i, k) });
  if (rich) for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 8.6 + 3 * chance(i, 1), l = 4 + 9 * chance(i, 2); shard(m, [(r - 2.5) * Math.cos(a), -0.3, (r - 2.5) * Math.sin(a)], [(r + 1.2) * Math.cos(a), l, (r + 1.2) * Math.sin(a)], 1 + 0.5 * chance(i, 5), true, i); }
};
/** The fluted rod, where it shows at the skin of the crystal. */
const rod = (m: Model, rich: boolean) => { const n = rich ? 16 : 5; skin(m, [0, 1.25].map((y) => Array.from({ length: n }, (_, i): V => { const a = -(i / n) * TAU, r = rich && i % 2 ? 0.055 : 0.075; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { tone: (i) => (rich && i % 2 ? 0.8 : 1.1) }); };
/** Somebody in armour, turned to crystal in the middle of a step. No face is told, so there is none. */
const caught = (m: Model, rich: boolean) => {
  const n = rich ? 7 : 3, limb = (path: V[], r: number[], k: number) => skin(m, path.map((p, j) => { const a = path[Math.max(0, j - 1)], b = path[j ? j : 1]; return across(p, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], Array.from({ length: n }, (_, i): P2 => { const t = (i / n) * TAU, q = r[j] * (rich ? 0.86 + 0.28 * chance(i, k) : 1.3); return [q * Math.cos(t), q * Math.sin(t)]; }), [0, 0, 1]); }), { tone: (i, j) => 0.86 + 0.28 * chance(i, j + k) });
  limb([[-0.35, -0.1, 0.9], [-0.33, 1.7, 0.75], [-0.25, 3, 0.1]], [0.3, 0.27, 0.38], 1); limb([[0.38, -0.1, -0.8], [0.34, 1.6, -0.25], [0.25, 3, 0.05]], [0.3, 0.27, 0.38], 2);
  limb([[0, 2.7, 0.05], [0, 3.6, 0.15], [0, 4.7, 0.4], [0, 5.1, 0.5]], [0.55, 0.5, 0.68, 0.3], 3); limb([[0, 5, 0.5], [0, 5.35, 0.62], [0, 5.9, 0.66], [0, 6.2, 0.62]], [0.16, 0.33, 0.36, 0.12], 4);
  limb([[-0.6, 4.75, 0.4], [-1.05, 3.9, 0.9], [-0.85, 3.9, 1.75]], [0.25, 0.2, 0.15], 5); limb([[0.6, 4.75, 0.4], [1.15, 4.1, 0.1], [1.25, 3.3, 0.75]], [0.25, 0.2, 0.15], 6);
  for (let i = 0; i < (rich ? 7 : 0); i++) { const a = i * 2.4; shard(m, [0.3 * Math.cos(a), -0.1, 0.3 * Math.sin(a)], [1.05 * Math.cos(a), 0.9 + 0.8 * chance(i, 8), 1.05 * Math.sin(a)], 0.3, rich, i); }
};

const flat = { stretch: 1.3 };
export const great: Forms = {
  'crystal-clump': both([4, 3, 4], clump, { stretch: 6 }), 'crystal-hung': both([4, 3, 4], hung, { stretch: 6 }),
  'eye-water': both([LONG * 2, 0.1, WIDE * 2], water, flat), 'eye-edging': both([(LONG + 1.1) * 2, 0.7, (WIDE + 1.1) * 2], edging, flat), 'eye-basin': both([LONG * 2, DEEP, WIDE * 2], basin, flat), 'eye-shelf': both([(LONG + SHELF) * 2, DEEP, (WIDE + SHELF + 6) * 2], shelf, flat),
  'eye-vault': both([VAULT[0] * 2, VAULT[1], VAULT[2]], vault, flat), 'eye-steps': both([4, 7, 7], steps, flat), 'eye-pillar': both([2.6, 9, 2.6], pillar),
  'maze-blue': both([FLOOR * 2, 0.12, FLOOR * 2], (m, r) => maze(m, r, true), flat), 'maze-white': both([FLOOR * 2, 0.12, FLOOR * 2], (m, r) => maze(m, r, false), flat), 'maze-middle': both([RED * 2, 0.1, RED * 2], middle, flat), 'maze-oval': both([12, 0.16, 5.6], oval(0), flat), 'maze-oval-rim': both([12.8, 0.15, 6.2], oval(0.4), flat),
  'disc-collar': both([7, 0.32, 7], collar, flat), 'disc-wedge': both([0.84, 0.46, 5.5], wedge, flat),
  'crystal-sheet': both([60, 1.5, 60], sheet, { stretch: 8 }), 'crystal-crack': both([40, 0.3, 6.5], crack, { stretch: 4 }), 'crystal-column': both([22, 50, 22], column), 'frozen-rod': both([0.15, 1.25, 0.15], rod), 'crystal-warrior': both([2.6, 6.2, 2.9], caught, flat),
  'wild-hill': stones['wild-hill'], 'wild-grass': stones['wild-grass'], 'wild-giant-b': stones['wild-giant-b'], 'great-hand': carved['wild-cup'], 'great-ball': carved['wild-ball'],
};

/** What the small things are shown on or beside. */
export const props: Forms = {
  'round-floor': both([26, 0.5, 26], (m, rich) => { const n = rich ? 40 : 14, rings = rich ? [0, 3, 6.5, 10, 13] : [0, 13], p = (r: number, i: number, y = 0.5): V => { const a = (i / n) * TAU; return [r * Math.cos(a), y, r * Math.sin(a)]; }; for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const a = rings[k - 1], b = rings[k], cell = Math.floor(i / 4) * 7 + k; m.at(rich ? 0.94 + 0.12 * chance(cell, 3) : 1); if (a) m.quad(p(a, i + 1), p(b, i + 1), p(b, i), p(a, i)); else m.tri([0, 0.5, 0], p(b, i + 1), p(b, i)); } for (let i = 0; i < n; i++) m.at(0.85).quad(p(13, i + 1, 0), p(13, i, 0), p(13, i), p(13, i + 1)); }, { stretch: 10 }),
  'great-column': both([8, 34, 8], (m, rich) => { m.lathe([[3.9, 0], [3.9, 1.2], [3.4, 1.6], [3.6, 2.2], [3, 2.8], [2.8, 30], [3.1, 30.5], [3, 31], [3.9, 32.6], [3.9, 34], [0, 34]], rich ? 28 : 6, rich ? [1, 1.1, 0.8, 1, 1, 1, 0.8, 1, 1.05, 1] : undefined); }, { stretch: 2 }),
  /** Where it has cracked round the blade. */
  'floor-cracks': both([2.6, 0.03, 2.6], (m) => { for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3 * chance(i), l = 0.5 + 0.75 * chance(i, 1); m.at(0.5).tri([l * Math.cos(a), 0.01, l * Math.sin(a)], [0.05 * Math.cos(a - 1.3), 0.02, 0.05 * Math.sin(a - 1.3)], [0.05 * Math.cos(a + 1.3), 0.02, 0.05 * Math.sin(a + 1.3)]).tri([0.05 * Math.cos(a + 1.3), 0.02, 0.05 * Math.sin(a + 1.3)], [0.05 * Math.cos(a - 1.3), 0.02, 0.05 * Math.sin(a - 1.3)], [l * Math.cos(a), 0.01, l * Math.sin(a)]); } }),
  'clouded-disc': both([6, 0.2, 6], (m, rich) => { const n = rich ? 48 : 12, rows = rich ? 5 : 1; for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const p = (r: number, j: number): V => [3 * r * Math.cos((j / n) * TAU), 0.2, 3 * r * Math.sin((j / n) * TAU)], a = k / rows, b = (k + 1) / rows; m.at(rich ? 0.85 + 0.15 * Math.sin(i * 0.5 + k * 1.7) + 0.1 * chance(i, k) : 0.9); if (k) m.quad(p(a, i + 1), p(b, i + 1), p(b, i), p(a, i)); else m.tri([0, 0.2, 0], p(b, i + 1), p(b, i)); } }),
  stool: both([1.5, 1.6, 1.5], (m, rich) => { m.at(1.05).lathe([[0, 1.42], [0.72, 1.42], [0.75, 1.5], [0.7, 1.6], [0, 1.57]], rich ? 16 : 6); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; m.at(0.85).beam([0.62 * Math.cos(a), 0, 0.62 * Math.sin(a)], [0.4 * Math.cos(a), 1.45, 0.4 * Math.sin(a)], 0.13); } }),
};
