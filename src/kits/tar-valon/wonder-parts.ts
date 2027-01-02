// What stands in the squares of Tar Valon, and the houses that Ogier masons made in the likeness of shells and of cliffs that
// wind has carved. The Library's waves (library-parts.ts) serve again for those like waves.
import { turned } from '../domes';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

type P = readonly [number, number];
const TAU = Math.PI * 2;
const two = (size: Form['size'], stretch: Form['stretch'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
const some = <T,>(list: readonly T[], keep: readonly number[]) => keep.map((i) => list[i]);

/** A column as high as a tower, with one long ribbon of carving wound up it from the plinth to the top. */
const COLUMN: readonly P[] = [[10.5, 12], [10.5, 14], [9, 16], [8.2, 18], ...Array.from({ length: 26 }, (_, i): P => [8 - 1.5 * (i / 25), 19 + i * 4.5]), [6.6, 134], [7.4, 135.5], [6.6, 137], [7.4, 139], [10.4, 143.5], [10.4, 145.5], [0, 146]];
function column(m: Model, rich: boolean) {
  m.at(1.02).box(-16, -1, -16, 16, 2, 16, 'b').at(0.98).box(-13.5, 2, -13.5, 13.5, 4, 13.5, 'b').at(0.96).box(-11.5, 4, -11.5, 11.5, 10.6, 11.5, 'b').at(1.05).box(-12.5, 10.6, -12.5, 12.5, 12, 12.5);
  const n = rich ? 28 : 9, line = rich ? COLUMN : some(COLUMN, [0, 2, 4, 29, 33, 34, 36]), deep = (r: number, i: number) => 0.5 + 0.5 * Math.cos((i / n) * 2 * TAU - line[r][1] * 0.42), carved = (r: number) => r > 3 && r < 30;
  turned(m.at(1), line, { sides: n, ...(rich && { swell: (r, i) => (carved(r) ? 1 + 0.07 * deep(r, i) + 0.03 * chance(i, r) : 1), tone: (r, i) => (carved(r) ? 0.76 + 0.3 * deep(r, i) : 1.02) }) });
  if (rich) for (const s of [0, 1, 2, 3]) { const c = Math.cos(s * 1.5708), q = Math.sin(s * 1.5708), at = (u: number, y: number, o: number): V => [c * u - q * o, y, q * u + c * o]; for (let i = 0; i < 5; i++) { const u = -8 + i * 4; m.at(1.1).quad(at(u - 1.3, 5, 11.9), at(u + 1.3, 5, 11.9), at(u + 1.3, 9.4, 11.9), at(u - 1.3, 9.4, 11.9)).at(0.7).quad(at(u - 1.3, 9.4, 11.5), at(u - 1.3, 9.4, 11.9), at(u + 1.3, 9.4, 11.9), at(u + 1.3, 9.4, 11.5)); } }
}
/** The Flame of Tar Valon in the round, thirty feet of it, turning as it rises. */
const FLAME: readonly P[] = [[2, 0], [5.4, 2], [8, 5], [9.2, 9], [8.9, 13], [7.3, 17], [5.2, 21], [3.1, 25], [1.3, 29], [0, 33]];
const flame = (m: Model, rich: boolean) => { const n = rich ? 30 : 8, line = rich ? Array.from({ length: 19 }, (_, i): P => { const t = i / 2, k = Math.min(8, Math.floor(t)), f = t - k; return [FLAME[k][0] + (FLAME[k + 1][0] - FLAME[k][0]) * f, FLAME[k][1] + (FLAME[k + 1][1] - FLAME[k][1]) * f]; }) : some(FLAME, [0, 2, 4, 6, 9]), fold = (r: number, i: number) => 0.5 + 0.5 * Math.cos((i / n) * 5 * TAU + line[r][1] * 0.16); turned(m.at(1), line, { sides: n, ...(rich && { swell: (r, i) => 0.88 + 0.16 * fold(r, i), tone: (r, i) => 0.84 + 0.22 * fold(r, i) }) }); m.at(0.7).lathe([[0, 0.02], [2, 0]], 8); };

// ---- a house like a sea snail's shell, its mouth on the street (+z) ----
/** `u` from the tip of the coil to its mouth, `v` round the tube from its outer side over the top. Below its middle the tube
 *  goes straight down to the ground, so that the last turn is the wall of the house. */
export const SHELL = { turns: 3.4, each: 0.6, R: 38, r: 30, mid: 31, tip: 104 } as const;
export function coil(u: number, v: number): V {
  const { turns, each, R, r, mid, tip } = SHELL, a = (u - 1) * turns * TAU, g = each ** ((1 - u) * turns), flare = 1 + 0.14 * Math.max(0, (u - 0.95) / 0.05) ** 2, c = Math.cos(v * TAU), s = Math.sin(v * TAU), high = mid * g + tip * (1 - g);
  const out = R * g + r * g * flare * Math.sign(c) * Math.abs(c) ** (s < 0 ? 0.55 : 0.9); return [out * Math.cos(a), s < 0 ? high + s * (high + 1) : high + r * g * flare * s, out * Math.sin(a)];
}
function snail(m: Model, rich: boolean) {
  const nu = rich ? 74 : 20, nv = rich ? 14 : 7, middle = coil(1, 0).map((v, k) => (v + coil(1, 0.5)[k]) / 2) as unknown as V, tip = coil(0, 0.25);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = coil(i / nu, j / nv), b = coil((i + 1) / nu, j / nv), c = coil((i + 1) / nu, (j + 1) / nv), d = coil(i / nu, (j + 1) / nv); m.at(rich ? 0.9 + 0.12 * (i % 2) + 0.05 * Math.sin(j * 2) : 0.98).quad(a, d, c, b); }
  for (let j = 0; j < nv; j++) { const a = coil(1, j / nv), b = coil(1, (j + 1) / nv); m.at(0.8).tri(middle, a, b); m.at(1).tri(tip, coil(0, (j + 1) / nv), coil(0, j / nv)); if (rich && (a[1] > 0 || b[1] > 0)) m.at(1.08).beam(a, b, 2.6, 2.6); } // the mouth, and its lip
}
// ---- a hall under half of a great scallop, which opens to +z ----
/** `u` along the rim from left to right, `v` from the hinge behind to the rim. */
export function fan(u: number, v: number, rib = 0): V { const a = Math.PI * (1 - u), edge = 1 + 0.035 * rib, out = v * edge, up = Math.sin(a) ** 0.72; return [72 * Math.cos(a) * (0.18 + 0.82 * out ** 0.8), -1 + 84 * up * Math.sin(Math.min(1, out) * 1.75) * 1.02 - 2 * (1 - v), -46 + 84 * out - 16 * up * out ** 3]; }
function scallop(m: Model, rich: boolean) {
  const nu = rich ? 44 : 14, nv = rich ? 14 : 6, rib = (i: number) => (rich ? (i % 4 === 0 ? -0.6 : i % 4 === 2 ? 1 : 0.5) : 0), p = (i: number, j: number, o: number): V => { const q = fan(i / nu, j / nv, (rib(i) * j) / nv), k = 1 - o / 90; return [q[0] * k, q[1] * k + 0.02 * rib(i) * q[1] * (j / nv) - (o ? 0.6 : 0), q[2] + (o ? 0.4 : 0)]; };
  for (let i = 0; i < nu; i++) { for (let j = 0; j < nv; j++) { const a = p(i, j, 0), b = p(i + 1, j, 0), c = p(i + 1, j + 1, 0), d = p(i, j + 1, 0); m.at(rich ? (i % 4 < 2 ? 1.05 : 0.86) * (0.97 + 0.05 * (j % 2)) : 0.96).quad(a, d, c, b); m.at(0.5).quad(p(i, j, 3), p(i + 1, j, 3), p(i + 1, j + 1, 3), p(i, j + 1, 3)); } m.at(1.08).quad(p(i, nv, 0), p(i, nv, 3), p(i + 1, nv, 3), p(i + 1, nv, 0)); }
}
/** What closes it: a wall set back under the rim. Its windows are a part of their own. */
const FRONT = 24, sill = (x: number) => 74.5 * Math.sqrt(Math.max(0, 1 - (x / 63) ** 2)) ** 0.9;
const front = (m: Model, rich: boolean) => { for (const s of [-1, 1]) m.at(1).box(s * 62.4 - 2.2, -1, FRONT - 3, s * 62.4 + 2.2, 7, FRONT + 2, 'b'); const n = rich ? 24 : 6; for (let i = 0; i < n; i++) { const a = -61.6 + (123.2 * i) / n, b = a + 123.2 / n; m.at(0.94).quad([a, -1, FRONT], [b, -1, FRONT], [b, sill(b), FRONT], [a, sill(a), FRONT]); } for (let k = -5; k <= 5; k++) { const x = k * 11 + (k < 0 ? 5.5 : k > 0 ? -5.5 : 0); if (!k) continue; m.at(1.04).lathe(rich ? [[1.9, -1], [1.9, 2], [1.3, 3], [1.2, sill(x) - 3], [2.4, sill(x) - 0.5], [0, sill(x) - 0.5]] : [[1.5, -1], [1.5, sill(x) - 0.5], [0, sill(x) - 0.5]], rich ? 10 : 3, undefined, x, FRONT + 1); } };
const glass = (m: Model, rich: boolean) => { for (let k = -4; k <= 4; k++) { const c = k * 11, h = sill(Math.abs(c) + 4) - 6, w = 3.6, y0 = k ? 4 : 18; if (h < y0 + 6) continue; m.at(0.26).quad([c - w, y0, FRONT + 0.2], [c + w, y0, FRONT + 0.2], [c + w, h, FRONT + 0.2], [c - w, h, FRONT + 0.2]); if (rich) { for (let y = y0 + 6; y < h; y += 6) m.at(0.7).slab(c - w, y, FRONT + 0.2, c + w, y + 0.4, FRONT + 0.45); m.at(0.7).slab(c - 0.2, y0, FRONT + 0.2, c + 0.2, h, FRONT + 0.45); } } };

// ---- a house like a cliff that the wind has been at for ten thousand years ----
/** How far out the rock stands, `a` round it and `t` of the way up. Soft beds are eaten back and hard ones hang over them. */
const BEDS = [1, 1.03, 0.97, 1.02, 0.9, 0.84, 0.98, 1.05, 1.0, 0.87, 0.8, 0.79, 0.95, 1.03, 0.97, 0.83, 0.76, 0.9, 0.96, 0.9, 0.74, 0.7, 0.84, 0.88, 0.6, 0];
export const CLIFF = { x: 84, z: 62, high: 132 } as const;
const bite = (a: number, t: number) => 1 - 0.2 * Math.max(0, Math.cos(2 * a + 1.2 + 1.5 * t)) ** 2 - 0.1 * Math.max(0, Math.sin(5 * a - 2.1 * t)) + 0.07 * Math.sin(a + 3 * t) - 0.3 * Math.exp(-(((((a + 0.25 * Math.sin(t * 9)) % TAU) - 2.2) / 0.28) ** 2)) - 0.24 * Math.exp(-(((((a - 0.2 * Math.sin(t * 7)) % TAU) - 5.2) / 0.22) ** 2));
export function cliff(a: number, t: number, out = 0): V { const k = Math.min(BEDS.length - 1.001, Math.max(0, t * (BEDS.length - 1))), i = Math.floor(k), b = BEDS[i] + (BEDS[i + 1] - BEDS[i]) * (k - i), soft = 0.45 + 0.55 * Math.max(0, Math.sin(a * 2 + t * 4)), r = (1 - (1 - Math.min(1, b)) * (t > 0.95 ? 1 : soft) + Math.max(0, b - 1)) * bite(a, t) * (1 - 0.42 * t); return [(CLIFF.x * r + out) * Math.cos(a), CLIFF.high * t * (1 - 0.22 * t * (0.5 + 0.5 * r * Math.cos(a - 0.7))) - 1, (CLIFF.z * r + out) * Math.sin(a)]; }
function bluff(m: Model, rich: boolean) { const n = rich ? 50 : 14, rows = rich ? BEDS.length - 1 : 11; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const p = (c: number, k: number) => cliff((c / n) * TAU, k / rows), a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); m.at(rich ? [1.04, 0.9, 1, 0.84, 0.95][j % 5] + 0.04 * Math.sin(i * 1.7 + j) : 0.95); if (j === rows - 1) m.tri(b, a, c); else m.quad(b, a, d, c); } }
/** Rooms look out from the soft beds, where the harder stone above keeps off the rain. */
const HOLES = [0.2, 0.42, 0.64, 0.8].flatMap((t, row) => { const n = [10, 9, 7, 4][row]; return Array.from({ length: n }, (_, i) => ({ a: ((i + 0.3 * chance(i, row) + row * 0.4) / n) * TAU, t: t - 0.012 + 0.02 * chance(i, row + 9), r: 2.6 + 1.5 * chance(i, row + 5) })); });
const hollows = (m: Model, rich: boolean) => { const n = rich ? 12 : 4; for (const h of HOLES) { const at = (u: number, v: number, o = rich ? 0.6 : 0.3): V => cliff(h.a + (u * h.r) / (CLIFF.x * 0.75), h.t + (v * h.r * 1.25) / CLIFF.high, o), c = at(0, 0); const p = (k: number, o?: number) => at(Math.cos((k / n) * TAU), Math.sin((k / n) * TAU), o); m.at(0.3).lined((l) => { for (let i = 0; i < n; i += rich ? 1 : 4) l.quad(p(i), p(i + 1), p(i + 1, -1.2), p(i, -1.2)); }, 1); if (rich) for (let i = 0; i < n; i++) m.tri(c, p(i + 1), p(i)); else m.quad(p(3), p(2), p(1), p(0)).quad(p(0), p(1), p(2), p(3)); } };

export const wonderParts: Forms = {
  'great-column': two([32, 147, 32], 1.4, column), 'great-flame': two([19, 33, 19], 1.8, flame),
  'snail-house': two([150, 112, 150], 1.3, snail), 'fan-house': two([146, 92, 90], 1.3, scallop), 'fan-front': two([132, 78, 27], 1.3, front), 'fan-glass': two([110, 74, 1], 1.3, glass, { keep: 7 }),
  'terrace-cliff': two([170, 140, 126], 1.3, bluff), 'cliff-hollows': two([170, 140, 126], 1.3, hollows, { keep: 5 }),
};
