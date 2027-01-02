// Markets: stalls and what lies on them, barrows, pens and crates.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { ball, cloth, TAU } from '../travelers/shapes';

export const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.3, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });
/** For a small thing that is cheap enough to be drawn in full from any way off: 120 triangles at most. It saves a draw call. */
export const small = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => form(size, (m) => draw(m, true), more);
/** A wheel that stands along x, its hub at (x, r, z). */
export function wheel(m: Model, x: number, z: number, r: number, rich: boolean, spokes = 10) {
  const n = rich ? 16 : 7, p = (t: number, q: number, d: number): V => [x + q * Math.sin(t * TAU), r - q * Math.cos(t * TAU), z + d], w = 0.13;
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n;
    if (!rich) { m.at(0.72).tri([x, r, z], p(a, r, 0), p(b, r, 0)).tri([x, r, z], p(b, r, 0), p(a, r, 0)); continue; }
    m.at(0.85).quad(p(a, r, w), p(b, r, w), p(b, r * 0.84, w), p(a, r * 0.84, w)).quad(p(b, r, -w), p(a, r, -w), p(a, r * 0.84, -w), p(b, r * 0.84, -w));
    m.at(0.5).quad(p(a, r, -w), p(b, r, -w), p(b, r, w), p(a, r, w)).at(0.66).quad(p(b, r * 0.84, -w), p(a, r * 0.84, -w), p(a, r * 0.84, w), p(b, r * 0.84, w));
  }
  if (!rich) return;
  for (let i = 0; i < spokes; i++) m.at(0.95).beam(p(i / spokes, 0.15, 0), p(i / spokes, r * 0.88, 0), 0.15, 0.13, false);
  m.at(0.7).beam([x, r, z - 0.3], [x, r, z + 0.3], 0.5, 0.5);
}
const basket = (m: Model, x: number, y: number, z: number, r: number, h: number, rich: boolean) => !rich ? m.lathe([[r * 0.78, y], [r, y + h], [0, y + h * 0.7]], 5, [0.85, 0.75], x, z) : m.lathe([[r * 0.78, y], [r, y + h], [r * 0.9, y + h], [r * 0.85, y + h * 0.7], [0, y + h * 0.7]], rich ? 12 : 5, [0.85, 1.15, 0.6, 0.6], x, z);
/** A heap of round things in a basket or a tray. */
const heap = (m: Model, x: number, y: number, z: number, r: number, each: number, rich: boolean, salt: number, squash = 1) => {
  if (!rich) { m.at(1).lathe([[r, y], [r * 0.7, y + each * 1.7], [0, y + each * 2.6]], 5, undefined, x, z); return; }
  for (let i = 0; i < 12; i++) { const ring = i < 7 ? 0.72 : i < 11 ? 0.38 : 0, a = i * 0.9 + salt, up = i < 7 ? 0.4 : i < 11 ? 1.3 : 2; ball(m, [x + r * ring * Math.cos(a), y + each * up, z + r * ring * Math.sin(a)], [each, each * squash, each], 6, 4, 0.9 + 0.28 * chance(i, salt)); }
};
const slatted = (m: Model, x: number, y: number, z: number, w: number, h: number, d: number, rich: boolean) => {
  if (!rich) { m.at(0.8).box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, 'b'); return; }
  m.at(0.4).box(x - w / 2 + 0.16, y + 0.1, z - d / 2 + 0.16, x + w / 2 - 0.16, y + h - 0.16, z + d / 2 - 0.16);
  for (const e of [0, h - 0.18]) for (const s of [-1, 1]) m.at(1).box(x - w / 2, y + e, z + s * (d / 2 - 0.07) - 0.07, x + w / 2, y + e + 0.18, z + s * (d / 2 - 0.07) + 0.07).box(x + s * (w / 2 - 0.07) - 0.07, y + e, z - d / 2, x + s * (w / 2 - 0.07) + 0.07, y + e + 0.18, z + d / 2);
  const n = Math.round(w / 0.45);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) m.at(0.9 + 0.2 * chance(i, s + 3)).box(x - w / 2 + 0.05 + (i * (w - 0.24)) / n, y + 0.16, z + s * (d / 2 - 0.05) - 0.05, x - w / 2 + 0.19 + (i * (w - 0.24)) / n, y + h - 0.16, z + s * (d / 2 - 0.05) + 0.05, 'tb');
  for (let i = 0; i < n; i++) m.at(1 + 0.12 * chance(i, 9)).box(x - w / 2 + 0.06 + i * (w / n), y + h - 0.16, z - d / 2 + 0.1, x - w / 2 + 0.2 + i * (w / n), y + h - 0.04, z + d / 2 - 0.1, 'b');
};

export const stalls: Forms = {
  /** Boards on trestles. Goods go on it at 2.9. */
  counter: form([9, 2.9, 3.4], (m, rich) => {
    if (rich) for (let i = 0; i < 5; i++) m.at(0.92 + 0.16 * chance(i, 11)).box(-4.5, 2.72, -1.7 + i * 0.68 + 0.02, 4.5, 2.9, -1.04 + i * 0.68 - 0.02); else m.at(1).box(-4.5, 2.72, -1.7, 4.5, 2.9, 1.7);
    for (const x of [-3.5, 3.5]) { for (const s of [-1, 1]) m.at(0.75).beam([x, -0.2, s * 1.5], [x, 2.72, s * 0.3], 0.26, 0.26, false); if (rich) m.beam([x, 1.1, -1], [x, 1.1, 1], 0.2); }
    if (rich) m.at(0.7).beam([-3.5, 1.2, 0], [3.5, 1.2, 0], 0.22, 0.16);
  }),
  /** Four poles for an awning. */
  'stall-poles': form([9.6, 9.2, 6], (m) => { for (const x of [-4.6, 4.6]) for (const z of [-2.8, 2.8]) m.at(0.85).beam([x, -0.5, z], [x, z > 0 ? 7.9 : 9.2, z], 0.28, 0.28, false); for (const [y, z] of [[7.9, 2.8], [9.2, -2.8]]) m.at(0.95).beam([-4.8, y, z], [4.8, y, z], 0.24, 0.24); for (const x of [-4.6, 4.6]) m.beam([x, 9.2, -2.8], [x, 7.9, 2.8], 0.22, 0.22, false); }),
  /** Its cloth, in two parts that lie side by side in strips: each takes a dye of its own. */
  ...Object.fromEntries([0, 1].map((k) => [k ? 'stall-cloth-b' : 'stall-cloth', form([10.8, 3.4, 7.6], (m, rich) => {
    for (let i = k; i < 9; i += 2) {
      const a = -5.4 + i * 1.2, sag = (u: number, v: number) => -(rich ? 0.34 : 0.24) * Math.sin(Math.min(1, v) * Math.PI) * Math.sin(((a + u * 1.2 + 5.4) / 10.8) * Math.PI);
      cloth(m, 1, rich ? 4 : 2, (u, v) => [a + u * 1.2, 2.9 - 1.5 * v + sag(u, v), -3.2 + 6.6 * v], (_, v) => 1.06 - 0.1 * v);
      const h = rich ? 0.75 : 0.65, y = 1.4 + sag(0.5, 1); // the strip that hangs over the front, each end cut round
      cloth(m, rich ? 3 : 1, 1, (u, v) => [a + u * 1.2, y - v * h * (rich ? 0.7 + 0.5 * Math.sin(u * Math.PI) : 1), 3.4 + 0.1 * v], 0.86);
    }
  }, { keep: 1.2 })])),

  // ---------- What is on it ----------
  baskets: form([8, 1.5, 3], (m, rich) => { for (let i = 0; i < 4; i++) basket(m, -3 + i * 2, 0, 0.35 * (i % 2 ? 1 : -1), 0.92, 0.85, rich); }),
  /** Apples, turnips, oranges or eggs: what fills those baskets, in two dyes. */
  ...Object.fromEntries([0, 1].map((k) => [k ? 'produce-b' : 'produce', form([8, 1.5, 3], (m, rich) => { for (let i = k; i < 4; i += 2) heap(m, -3 + i * 2, 0.6, 0.35 * (i % 2 ? 1 : -1), 0.8, k ? 0.27 : 0.23, rich, i + 1, k ? 0.8 : 1); }, { keep: 0.8, stretch: 1.5 })])),
  loaves: form([8, 1, 3], (m, rich) => { if (!rich) { for (let i = 0; i < 9; i++) { const x = -3.4 + (i % 5) * 1.65 + (i > 4 ? 0.8 : 0), z = i > 4 ? -0.7 : 0.6; m.lathe([[0.55, 0], [0, 0.66]], 5, [1], x, z); } return; } for (let i = 0; i < 9; i++) { const x = -3.4 + (i % 5) * 1.65 + (i > 4 ? 0.8 : 0), z = i > 4 ? -0.7 : 0.6, r: V = i % 3 ? [0.62, 0.36, 0.42] : [0.5, 0.42, 0.5]; ball(m, [x, 0.3, z], r, rich ? 9 : 4, rich ? 5 : 2, (u, v) => (v > 0.7 ? 1.15 : 0.9) + 0.06 * Math.sin(u * 30)); } }),
  /** Fish laid out in rows, heads one way. */
  fish: form([8, 0.6, 3], (m, rich) => { if (!rich) { for (let i = 0; i < 16; i++) { const x = -3.5 + (i % 8), z = i < 8 ? 0.7 : -0.7, a: V = [x, 0.32, z]; m.at(0.9 + 0.25 * chance(i, 21)).tri([x - 0.25, 0.05, z - 0.3], [x, 0.1, z + 0.6], a).tri([x, 0.1, z + 0.6], [x + 0.25, 0.05, z - 0.3], a).tri([x + 0.25, 0.05, z - 0.3], [x - 0.25, 0.05, z - 0.3], a); } return; } for (let i = 0; i < 16; i++) { const x = -3.5 + (i % 8), z = i < 8 ? 0.7 : -0.7, t = 0.9 + 0.25 * chance(i, 21); ball(m, [x, 0.17, z], [0.27, 0.16, 0.6], rich ? 7 : 3, rich ? 5 : 2, t); if (rich) m.at(t * 0.85).quad([x - 0.06, 0.16, z - 0.5], [x + 0.06, 0.16, z - 0.5], [x + 0.25, 0.2, z - 0.85], [x - 0.25, 0.2, z - 0.85]); } }),
  /** Bolts of cloth in a stack, in three parts for three dyes. */
  ...Object.fromEntries([0, 1, 2].map((k) => [`bolts-${'abc'[k]}`, form([8, 1.7, 3], (m, rich) => { for (let i = k; i < 11; i += 3) { const low = i < 7, x = low ? -3.45 + i * 1.15 : -2.4 + (i - 7) * 1.5, y = low ? 0.36 : 1.05, n = rich ? 10 : 4, p = (a: number, z: number): V => [x + 0.5 * Math.cos(a), y + 0.34 * Math.sin(a), z]; for (let j = 0; j < n; j++) { const a = (j / n) * TAU, c = ((j + 1) / n) * TAU; m.at(0.95 + 0.1 * Math.sin(a)).quad(p(c, 1.4), p(a, 1.4), p(a, -1.4), p(c, -1.4)).at(j % 2 && rich ? 0.72 : 1.05).tri([x, y, 1.4], p(a, 1.4), p(c, 1.4)).tri([x, y, -1.4], p(c, -1.4), p(a, -1.4)); } } }, { keep: 0.9 })])),
  /** Jugs, bowls and crocks. */
  pots: form([8, 1.9, 3], (m, rich) => { const s = rich ? 10 : 3; for (let i = 0; i < 9; i++) { const x = -3.5 + i * 0.88, z = (i % 2 ? 0.75 : -0.6) + 0.2 * chance(i, 31), t = 0.85 + 0.3 * chance(i, 32), k = 0.8 + 0.4 * chance(i, 33); m.lathe((!rich ? (i % 3 ? [[0.42, 0], [0.34, 1.3], [0, 1.3]] : [[0.25, 0], [0.52, 0.5]]) : i % 3 ? [[0.25, 0], [0.48, 0.55], [0.4, 1], [0.2, 1.2], [0.3, 1.45], [0, 1.25]] : [[0.25, 0], [0.55, 0.5], [0.5, 0.52], [0, 0.2]]).map(([r, y]) => [r * k, y * k] as const), s, [t * 0.9, t * 1.1, t, t * 0.8, t * 0.5], x, z); } }),
  /** Knives and shears in rows on a cloth. */
  blades: form([8, 0.3, 3], (m, rich) => { const n = rich ? 15 : 6; for (let i = 0; i < n; i++) { const x = -3.6 + (i * 7.2) / (n - 1), l = 0.55 + 0.5 * chance(i, 41); if (!rich) { m.at(0.95).box(x - 0.14, 0, -l, x + 0.14, 0.15, l * 0.5 + 0.4, 'b'); continue; } m.at(1.1).beam([x, 0.1, -l], [x + 0.06, 0.1, l * 0.5], 0.06, 0.17).at(0.5).beam([x + 0.06, 0.12, l * 0.5], [x + 0.1, 0.12, l * 0.5 + 0.45], 0.14, 0.15); } }, { stretch: 1.5 }),
  /** Hens, ducks or geese look out of it. */
  coop: form([5.4, 3.7, 2.8], (m, rich) => { slatted(m, -0.1, 0, 0, 4.6, 1.8, 2.5, rich); slatted(m, 0.5, 1.85, 0.05, 3.4, 1.7, 2.2, rich); }, { keep: 0.5 }),
  /** A bay of hurdle, woven of split rods, to pen sheep and goats. */
  hurdle: form([8, 3.7, 0.5], (m, rich) => { const n = rich ? 8 : 4; for (const x of [-3.9, 0, 3.9]) m.at(0.8).beam([x, -0.5, 0], [x, 3.7, 0], 0.22, 0.22); if (!rich) { for (let j = 0; j < n; j++) m.at(0.95).beam([-4, 0.5 + j * 0.85, 0], [4, 0.5 + j * 0.85, 0], 0.5, 0.14, false); return; } for (let j = 0; j < n; j++) for (let i = 0; i < 8; i++) { const s = (i + j) % 2 ? 0.14 : -0.14; m.at(0.9 + 0.2 * chance(i, j + 51)).beam([-4 + i, 0.4 + j * 0.42, -s], [-3 + i, 0.4 + j * 0.42, s], 0.3, 0.1, false); } }),

  // ---------- On wheels ----------
  /** A seller's barrow: two wheels, two legs, and handles towards +x. */
  barrow: form([8.6, 3.2, 3.6], (m, rich) => {
    if (!rich) { m.at(0.9).box(-3.2, 2.1, -1.3, 2.4, 2.6, 1.3); for (const s of [-1, 1]) { m.at(0.8).beam([2.4, 2.25, s * 1.1], [4.9, 2.35, s * 1.05], 0.22, 0.2, false).beam([1.9, 2, s * 1.1], [1.9, -0.1, s * 1.1], 0.2, 0.2, false); wheel(m, -1.5, s * 1.55, 1.5, false); } return; }
    for (let i = 0; i < 4; i++) m.at(0.92 + 0.16 * chance(i, 61)).box(-3.2, 2.1, -1.3 + i * 0.65 + 0.01, 2.4, 2.25, -0.65 + i * 0.65 - 0.01);
    for (const s of [-1, 1]) { m.at(0.9).box(-3.2, 2.25, s * 1.25 - 0.06, 2.4, 3.1, s * 1.25 + 0.06).at(0.8).beam([-3.1, 2, s * 1.1], [4.9, 2.35, s * 1.05], 0.22, 0.2).beam([1.9, 2, s * 1.1], [1.9, -0.1, s * 1.1], 0.2, 0.2); wheel(m, -1.5, s * 1.55, 1.5, true, 8); }
    for (const x of [-3.2, 2.34]) m.at(0.88).box(x, 2.25, -1.25, x + 0.1, 3.1, 1.25);
  }),
  /** The charcoal grill of somebody who sells meat pies, for a barrow: its foot is at 2.25. */
  grill: form([3, 1.6, 2.2], (m, rich) => { m.at(0.8).box(-1.4, 0, -1, 1.4, 1, 1, 'bt').at(0.5).quad([-1.3, 0.86, 1], [1.3, 0.86, 1], [1.3, 0.86, -1], [-1.3, 0.86, -1]); const n = rich ? 9 : 4; for (let i = 0; i < n; i++) { const x = -1.3 + (2.6 * i) / (n - 1); m.at(1).beam([x, 1.05, -1.02], [x, 1.05, 1.02], 0.07, 0.07, false); } }),
  'pie-stack': form([2.4, 0.6, 1.8], (m, rich) => { for (let i = 0; i < 8; i++) { const x = -0.9 + (i % 4) * 0.6, z = i < 4 ? 0.4 : -0.4; m.lathe(rich ? [[0.25, 0], [0.3, 0.2], [0.12, 0.32], [0, 0.33]] : [[0.3, 0], [0, 0.4]], rich ? 9 : 5, [rich ? 0.85 : 1.05, 1.1, 1.2], x, z); } }),
  /** A porter's low barrow with one wheel, its load apart. */
  'hand-barrow': form([9, 2.6, 2.8], (m, rich) => { for (const s of [-1, 1]) m.at(0.85).beam([-3.3, 1.1, s * 0.5], [4.4, 1.9, s * 1.15], 0.24, 0.22).beam([1.7, 1.5, s * 0.95], [1.9, -0.1, s * 1.05], 0.2, 0.2); wheel(m, -3.1, 0, 1.1, rich, 6); m.at(0.95).beam([-2, 1.45, 0], [2.4, 1.85, 0], 0.14, 1.9); m.at(0.9).beam([-2.1, 1.4, 0], [-2.35, 2.6, 0], 0.12, 1.7); }),
  /** A cart without wheels, dragged by hand. */
  sledge: form([8, 2, 3.4], (m, rich) => { for (const s of [-1, 1]) m.at(0.8).beam([-4, 1, s * 1.3], [-3, 0.14, s * 1.3], 0.28, 0.26).beam([-3, 0.14, s * 1.3], [4, 0.14, s * 1.3], 0.28, 0.26); const n = rich ? 7 : 1; for (let i = 0; i < n; i++) m.at(0.92 + 0.16 * chance(i, 71)).box(-3 + (i * 7) / n + 0.03, 0.75, -1.6, -3 + ((i + 1) * 7) / n - 0.03, 0.92, 1.6); if (rich) for (const x of [-2.4, 0.4, 3.2]) for (const s of [-1, 1]) m.at(0.7).box(x - 0.12, 0.2, s * 1.3 - 0.12, x + 0.12, 0.76, s * 1.3 + 0.12, 'tb'); }),
};
