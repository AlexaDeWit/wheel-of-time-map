// Ships at their moorings, for any kit with a harbour: a Sea Folk raker, a Seanchan greatship, and small local craft.
// Not a kit. A kit spreads `ships` into its own parts, and moor.ts puts them up. Feet. Every ship lies along x with its
// bow at +x, and y = 0 is the water.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

/** A flat face that looks the way of `out`, whichever way its corners run. */
function face(m: Model, a: V, b: V, c: V, d: V, out: V) {
  const u = [0, 1, 2].map((k) => c[k] - a[k]), v = [0, 1, 2].map((k) => d[k] - b[k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0) m.quad(a, b, c, d); else m.quad(c, b, a, d);
}
interface Lines {
  /** Over all, and half the beam. */
  long: number; half: number;
  /** How high the rail stands over the water so far along, -1 at the stern and 1 at the bow, and how deep the hull goes. */
  rail(t: number): number; deep: number;
  /** Share of the beam that is left so far along. */
  beam(t: number): number;
  /** How far the stem leans out over the water. */
  rake: number;
  /** How deep the deck lies under the rail. */
  well: number;
}
/** Where the rail of a ship runs, for what stands on it. */
function hull(m: Model, l: Lines, n: number, rows: number, rich: boolean) {
  const body = l.long - l.rake, at = (t: number, k: number, s: number): V => {
    const r = k / rows, high = l.rail(t), y = -l.deep + (high + l.deep) * r, full = 0.62 + 0.38 * Math.sin(Math.min(1, r * 1.25) * Math.PI / 2);
    return [-l.long / 2 + (body * (t + 1)) / 2 + l.rake * r * r * Math.max(0, t) ** 5, y, s * l.half * l.beam(t) * full];
  };
  /** A point on the inside of its planks as they are drawn, so far down from the rail. */
  const within = (t: number, down: number, s: number): V => { const one = (l.rail(t) + l.deep) / rows, k = Math.max(0, rows - Math.floor(down / one + 1e-6) - 1), f = k + 1 - (rows - down / one), a = at(t, k + 1, s), b = at(t, k, s), p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * f); return [p[0] - Math.max(0, t) * 0.6, p[1], Math.sign(s) * Math.max(0, Math.abs(p[2]) - 0.5)]; };
  const ts = Array.from({ length: n + 1 }, (_, i) => -Math.cos((i / n) * Math.PI) * 0.35 + (-1 + (2 * i) / n) * 0.65);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [t, u] = [ts[i], ts[i + 1]], out: V = [Math.max(0, t) * 0.6, 0.1, s];
    for (let k = 0; k < rows; k++) { m.at(rich ? (k === rows - 1 ? 1.2 : 0.9 + 0.13 * (k % 2) + 0.05 * chance(i, k)) : 0.98); face(m, at(t, k, s), at(u, k, s), at(u, k + 1, s), at(t, k + 1, s), out); }
    const inner = (x: number, down: number): V => within(x, down, s);
    m.at(0.7); face(m, inner(t, 0), inner(u, 0), inner(u, l.well), inner(t, l.well), [-Math.max(0, t) * 0.6, 0, -s]);
    m.at(1.15); face(m, at(t, rows, s), at(u, rows, s), inner(u, 0), inner(t, 0), [0, 1, 0]);
  }
  const deck = (t: number, s: number): V => within(t, l.well, s);
  for (let i = 0; i < n; i++) { m.at(1.06); face(m, deck(ts[i], 1), deck(ts[i + 1], 1), deck(ts[i + 1], -1), deck(ts[i], -1), [0, 1, 0]); }
  for (let k = 0; k < rows; k++) { m.at(rich ? 0.86 + 0.16 * (k % 2) : 0.95); face(m, at(-1, k, 1), at(-1, k, -1), at(-1, k + 1, -1), at(-1, k + 1, 1), [-1, 0, 0]); }
  const a = at(-1, rows, 1), b = at(-1, rows, -1); m.at(0.7); face(m, a, b, deck(-1, -1), deck(-1, 1), [1, 0, 0]);
  if (l.beam(1) > 0.1) { for (let k = 0; k < rows; k++) { m.at(rich ? 0.9 + 0.13 * (k % 2) : 0.98); face(m, at(1, k, 1), at(1, k, -1), at(1, k + 1, -1), at(1, k + 1, 1), [1, 0, 0]); } m.at(0.7); face(m, at(1, rows, 1), at(1, rows, -1), deck(1, -1), deck(1, 1), [-1, 0, 0]); } // a bluff bow is flat in front
}
const made = (l: Lines, n: number, rows: number, extra?: (m: Model, rich: boolean) => void, high = Math.max(l.rail(-1), l.rail(1))): Form => ({
  size: [l.long, high, l.half * 2], stretch: 1.25,
  fine: (m) => { hull(m, l, n, rows, true); extra?.(m, true); }, plain: (m) => { hull(m, l, 6, 1, false); extra?.(m, false); },
});

/** Long and narrow, with a bow like a knife and a raised deck at the stern. */
const RAKER: Lines = { long: 300, half: 20, deep: 4, rake: 34, well: 3.4, rail: (t) => 15 + 7 * Math.max(0, t) ** 2 + 4 * Math.max(0, -t) ** 3, beam: (t) => (t > 0 ? Math.max(0.02, 1 - t ** 2.2) : 1 - 0.45 * t ** 4) };
/** Square and bluff: as broad at the bow as most ships are amidships. */
const GREAT: Lines = { long: 240, half: 39, deep: 4, rake: 8, well: 4, rail: (t) => 25 + 5 * t * t, beam: (t) => (t > 0 ? Math.max(0.3, (1 - t ** 6) ** 0.45) : 1 - 0.16 * t ** 4) };
/** What fishermen and small traders sail: a sharp bow, and one deck. */
const SMACK: Lines = { long: 46, half: 6.6, deep: 2, rake: 7, well: 1.8, rail: (t) => 4.4 + 3 * Math.max(0, t) ** 2 + 0.8 * Math.max(0, -t) ** 2, beam: (t) => (t > 0 ? Math.max(0.03, 1 - t ** 2.1) : 1 - 0.5 * t ** 4) };

/** A mast `high`, with its yards squared across it, each at a share of its height and so long. */
const yards: readonly (readonly [number, number])[] = [[0.36, 62], [0.62, 48], [0.84, 32]], MAST = 130;
/** Canvas rolled up along a yard, tied every few feet. */
function roll(m: Model, y: number, long: number, r: number, rich: boolean) {
  const n = rich ? 8 : 1, k = rich ? 6 : 4, w = long * 0.46;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const z = (j: number) => s * (w * j) / n, q = (j: number) => r * (1 - 0.55 * (j / n) ** 2) * (rich && j % 2 ? 0.82 : 1);
    for (let j = 0; j < k; j++) { const a = (j / k) * 6.2832, b = ((j + 1) / k) * 6.2832, p = (u: number, v: number): V => [1.1 + q(v) * Math.cos(u), y - r * 0.9 + q(v) * Math.sin(u), z(v)]; m.at(0.92 + 0.12 * Math.sin((a + b) / 2)); face(m, p(a, i), p(b, i), p(b, i + 1), p(a, i + 1), [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0]); }
  }
}
const SHROUD = 0.17;
/** Ropes from the sides up to the mast, with the cross lines one climbs by. */
function shrouds(m: Model, top: number, foot: number, half: number, many: number, rich: boolean) {
  for (const s of [-1, 1]) {
    const p = (i: number, t: number): V => [(i - (many - 1) / 2) * 4.4 * (1 - t) - 2, foot + (top - foot) * t, s * (half * (1 - t) + 0.6 * t)];
    const thin = (a: V, b: V, w: number) => { m.at(0.8).tri([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], b).tri([a[0] + w, a[1], a[2]], [a[0] - w, a[1], a[2]], b); };
    for (let i = 0; i < many; i++) thin(p(i, 0), p(i, 1), rich ? SHROUD : SHROUD * 1.6);
    if (rich) for (let j = 1; j < 15; j++) { const a = p(0, j / 18), b = p(many - 1, j / 18); m.at(0.7).quad(a, b, [b[0], b[1] + 0.12, b[2]], [a[0], a[1] + 0.12, a[2]]).quad(b, a, [a[0], a[1] + 0.12, a[2]], [b[0], b[1] + 0.12, b[2]]); }
  }
}

const RIBS = 9, SW = 44, SH = 58;
/** A sail stiffened by ribs, hoisted on its mast. It lies along x, as moored ships let them hang. */
function ribbed(m: Model, rich: boolean) {
  const edge = (t: number) => SW * (0.5 + 0.12 * Math.sin(t * Math.PI)), z = (x: number, t: number) => 1.6 * Math.sin((x / SW + 0.5) * Math.PI) * (rich ? 1 - 0.35 * Math.abs(Math.sin(t * RIBS * Math.PI)) : 0.8);
  const n = rich ? 6 : 2, k = rich ? RIBS * 2 : 3;
  for (const s of [1, -1]) for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) {
    const p = (a: number, b: number): V => { const t = b / k, x = -edge(t) * 0.8 + (a / n) * edge(t) * 1.8; return [x, t * SH * (1 + 0.1 * (x / SW)), z(x, t) + s * 0.08]; };
    m.at(rich ? 0.9 + 0.14 * (j % 2) : 0.97); face(m, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [0, 0, s]);
  }
}
function castle(m: Model, rich: boolean) { // a tower of timber on a ship's deck, 34 long by 60 across and 26 high
  const X = 17, Z = 30, H = 22;
  m.at(0.94).box(-X, -3, -Z, X, H, Z, 'bt').at(1.05).box(-X - 1.6, H, -Z - 1.6, X + 1.6, H + 0.9, Z + 1.6);
  for (const [a, b, c, d] of [[-X - 1.6, X + 1.6, -Z - 1.6, -Z - 1.1], [-X - 1.6, X + 1.6, Z + 1.1, Z + 1.6], [-X - 1.6, -X - 1.1, -Z - 1.6, Z + 1.6], [X + 1.1, X + 1.6, -Z - 1.6, Z + 1.6]] as const) m.at(1).box(a, H + 0.9, c, b, H + 4, d, 'b');
  if (!rich) return;
  for (const s of [-1, 1]) {
    for (let j = 1; j < 9; j++) { const y = j * 2.45; m.at(0.68).quad([s > 0 ? -X : X, y, s * (Z + 0.04)], [s > 0 ? X : -X, y, s * (Z + 0.04)], [s > 0 ? X : -X, y + 0.16, s * (Z + 0.04)], [s > 0 ? -X : X, y + 0.16, s * (Z + 0.04)]); m.quad([s * (X + 0.04), y, s > 0 ? Z : -Z], [s * (X + 0.04), y, s > 0 ? -Z : Z], [s * (X + 0.04), y + 0.16, s > 0 ? -Z : Z], [s * (X + 0.04), y + 0.16, s > 0 ? Z : -Z]); }
    for (let i = 0; i < 7; i++) { const z = -Z + 3 + i * 9; m.at(1.12).box(s > 0 ? X : -X - 0.5, -3, z - 0.6, s > 0 ? X + 0.5 : -X, H, z + 0.6, s > 0 ? 'lbt' : 'rbt'); if (i < 6) { const w = z + 4.5; m.at(0.2).quad([s * (X + 0.1), 12, w + s * 1.5], [s * (X + 0.1), 12, w - s * 1.5], [s * (X + 0.1), 16.5, w - s * 1.5], [s * (X + 0.1), 16.5, w + s * 1.5]); } }
    for (let i = 0; i < 4; i++) { const x = -X + 2.4 + i * 9.7; m.at(1.12).box(x - 0.6, -3, s > 0 ? Z : -Z - 0.5, x + 0.6, H, s > 0 ? Z + 0.5 : -Z, s > 0 ? 'kbt' : 'fbt'); }
  }
}

export const ships: Forms = {
  'raker-hull': made(RAKER, 22, 8, (m, rich) => {
    m.at(0.95).box(-147, 12, -13, -104, 23, 13, 'b').at(1.1).box(-148, 23, -14, -103, 23.8, 14); // the stern deck
    if (rich) { for (const z of [-9, -3, 3, 9]) m.at(0.2).quad([-103.9, 14, z + 1.3], [-103.9, 14, z - 1.3], [-103.9, 20, z - 1.3], [-103.9, 20, z + 1.3]); for (const x of [-62, -8, 50]) m.at(0.72).box(x, 11.5, -5, x + 13, 13.4, 5, 'b').at(1).box(x - 0.4, 13.4, -5.4, x + 13.4, 13.9, 5.4); }
    m.at(1).beam([112, 13.5, 0], [149, 30, 0], 1.4);
  }, 30),
  'greatship-hull': made(GREAT, 20, 8, (m, rich) => { if (rich) for (const x of [-46, 0, 44]) m.at(0.72).box(x, 20, -8, x + 15, 23, 8, 'b'); }, 30),
  /** The tower at either end of a greatship. Its foot is the deck. */
  'greatship-tower': { size: [37.2, 26, 63.2], stretch: 1.3, fine: (m) => castle(m, true), plain: (m) => castle(m, false) },
  'smack-hull': made(SMACK, 14, 5, (m, rich) => { if (rich) m.at(0.75).box(-14, 2.5, -2.6, -5, 4.6, 2.6, 'b').at(1.05).box(-14.3, 4.6, -2.9, -4.7, 5, 2.9).at(0.9).box(4, 2.6, -2, 9, 3.6, 2, 'b'); }),

  /** A tall mast with three yards across it, the canvas that is rolled on them, and the ropes that hold it. All one size. */
  'mast-square': { size: [3, MAST, 62], stretch: 1.6, keep: 0.6, fine: (m) => { m.at(1).lathe([[1.5, 0], [1.3, MAST * 0.5], [0.9, MAST * 0.9], [0, MAST]], 8); for (const [y, l] of yards) m.at(0.9).beam([0.4, MAST * y, -l / 2], [0.4, MAST * y, l / 2], 1); m.at(1.05).box(-2.2, MAST * 0.66, -2.2, 2.2, MAST * 0.665, 2.2); }, plain: (m) => { m.at(1).lathe([[1.5, 0], [0, MAST]], 4); for (const [y, l] of yards) m.at(0.9).beam([0.4, MAST * y, -l / 2], [0.4, MAST * y, l / 2], 1, 1, false); } },
  'canvas-rolled': { size: [3, MAST, 62], stretch: 1.6, fine: (m) => { for (const [y, l] of yards) roll(m, MAST * y, l, 1.9, true); }, plain: (m) => { for (const [y, l] of yards) roll(m, MAST * y, l, 1.9, false); } },
  'mast-shrouds': { size: [26, MAST, 40], stretch: 1.7, keep: 0.3, fine: (m) => { shrouds(m, MAST * 0.64, 12, 19, 5, true); }, plain: (m) => shrouds(m, MAST * 0.64, 12, 19, 3, false) },
  /** A bare pole, for a ship with sails of another kind. */
  'mast-plain': { size: [3, 110, 3], stretch: 1.6, fine: (m) => m.at(1).lathe([[1.5, 0], [1.2, 70], [0.8, 104], [0, 110]], 9), plain: (m) => m.at(1).lathe([[1.5, 0], [0, 110]], 4) },
  /** A short mast and one long slanting yard, with its sail rolled along it. */
  'mast-slant': { size: [44, 42, 1.4], stretch: 1.6, keep: 0.3, fine: (m) => m.at(1).lathe([[0.55, 0], [0.45, 30], [0, 36]], 7).at(0.9).beam([-17, 9, 0.6], [20, 41, 0.6], 0.5), plain: (m) => m.at(1).lathe([[0.55, 0], [0, 36]], 4).at(0.9).beam([-17, 9, 0.6], [20, 41, 0.6], 0.5, 0.5, false) },
  'canvas-slant': {
    size: [44, 42, 1.4], stretch: 1.6,
    fine: (m) => { const n = 10; for (let i = 0; i < n; i++) { const p = (k: number): V => [-15.5 + (33.5 * k) / n, 9.6 + (29 * k) / n, 0.6]; m.at(0.94 + 0.1 * (i % 2)).beam(p(i), p(i + 1), i % 2 ? 1.5 : 1.15, i % 2 ? 1.5 : 1.15); } },
    plain: (m) => m.at(0.98).beam([-15.5, 9.6, 0.6], [18, 38.6, 0.6], 1.35, 1.35, false),
  },
  'sail-ribbed': { size: [SW * 1.12, SH * 1.06, 3.6], stretch: 1.6, keep: 1.4, fine: (m) => ribbed(m, true), plain: (m) => ribbed(m, false) },
  'sail-ribs': {
    size: [SW * 1.12, SH * 1.06, 3.6], stretch: 1.6, keep: 0.5,
    fine: (m) => { for (let j = 0; j <= RIBS; j++) { const t = j / RIBS, e = SW * (0.5 + 0.12 * Math.sin(t * Math.PI)), a = -e * 0.8, b = e; m.at(1).beam([a, t * SH * (1 + 0.1 * (a / SW)), 1], [b, t * SH * (1 + 0.1 * (b / SW)), 1], 0.5, 3.2); } },
    plain: (m) => { for (let j = 0; j <= RIBS; j += 3) { const t = j / RIBS, e = SW * (0.5 + 0.12 * Math.sin(t * Math.PI)), a = -e * 0.8, b = e; m.at(1).beam([a, t * SH * (1 + 0.1 * (a / SW)), 1], [b, t * SH * (1 + 0.1 * (b / SW)), 1], 0.5, 3.2, false); } },
  },
};
