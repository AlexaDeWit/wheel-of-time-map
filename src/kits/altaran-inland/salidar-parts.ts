// What only Salidar has: great kettles over fires in the open, plaster with holes that show the laths, and the ferns on its old road.
import type { Forms } from '../format';
import { furniture } from '../furniture/parts';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** A ragged hole, its edge in steps round the middle. */
const ragged = (n: number, w: number, h: number, seed: number): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, r = 0.62 + 0.38 * chance(i, seed); return [(w / 2) * r * Math.cos(a), h / 2 + (h / 2) * r * Math.sin(a)]; });
/** Laths in the dark behind a hole in plaster. `to` lays the wall's x, y and z where they belong. */
function hole(m: Model, w: number, h: number, seed: number, rich: boolean, to: (x: number, y: number, z: number) => V) {
  const rim = ragged(11, w, h, seed), mid: [number, number] = [0, h / 2];
  for (let i = 0; i < rim.length; i++) { const [a, c] = [rim[i], rim[(i + 1) % rim.length]]; m.at(0.3).tri(to(...mid, 0.02), to(...a, 0.02), to(...c, 0.02)); if (rich) m.at(1.2).quad(to(a[0], a[1], 0.07), to(a[0] * 1.05, h / 2 + (a[1] - h / 2) * 1.05, 0.02), to(c[0] * 1.05, h / 2 + (c[1] - h / 2) * 1.05, 0.02), to(c[0], c[1], 0.07)); }
  const n = Math.round(h / 0.28);
  for (let k = 0; k < n; k++) { // one lath after the other, as far as the hole goes
    const y = (k + 0.5) * (h / n), cut: number[] = [];
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; if ((p[1] - y) * (q[1] - y) < 0) cut.push(p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1])); });
    if (cut.length < 2) continue;
    const a = Math.min(...cut), c = Math.max(...cut); if (c - a < 0.2) continue;
    m.at(0.72 + 0.2 * chance(k, seed + 4)).quad(to(a, y - 0.08, 0.05), to(c, y - 0.08, 0.05), to(c, y + 0.08, 0.05), to(a, y + 0.08, 0.05));
  }
}
function kettle(m: Model, rich: boolean) {
  const n = rich ? 16 : 6;
  m.lathe([[0.5, 1.1], [1.6, 1.35], [2.25, 2.2], [2.4, 3.1], [2.2, 4], [2.45, 4.3], [2.2, 4.35], [2, 3.9], [0, 3.85]], n, [0.7, 0.8, 0.95, 1.05, 1.1, 1.2, 0.5, 0.35]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; m.at(0.8).beam([1.5 * Math.cos(a), 1.7, 1.5 * Math.sin(a)], [2.1 * Math.cos(a), 0, 2.1 * Math.sin(a)], 0.3, 0.3, false); }
  if (rich) for (const s of [-1, 1]) m.at(1).beam([s * 2.3, 3.6, -0.5], [s * 2.95, 3.9, 0], 0.16).beam([s * 2.95, 3.9, 0], [s * 2.3, 3.6, 0.5], 0.16);
}
/** One fern: fronds that bend out from the middle, seen from both sides. */
function fern(m: Model, x: number, z: number, k: number, n: number, rich: boolean, seed: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + chance(i, seed), long = k * (2 + 0.9 * chance(i, seed + 1)), up = k * (1.5 + 0.7 * chance(i, seed + 2)), c = Math.cos(a), s = Math.sin(a), wide = k * 0.42, tone = 0.85 + 0.3 * chance(i, seed + 3);
    const at = (t: number, side: number): V => [x + c * long * t - s * side, up * Math.sin(t * 2.3) * 0.95, z + s * long * t + c * side], stops = rich ? [0, 0.35, 0.7, 1] : [0, 0.5, 1];
    m.lined((o) => { for (let j = 1; j < stops.length; j++) { const p = stops[j - 1], q = stops[j], w = (t: number) => wide * Math.sin(Math.PI * Math.min(0.97, 0.18 + t * 0.8)); o.at(tone * (0.8 + 0.25 * q)).quad(at(p, w(p)), at(p, -w(p)), at(q, -w(q)), at(q, w(q))); } }, 0.8);
  }
}
const bed = (m: Model, rich: boolean) => {
  for (let i = 0; i < 9; i++) if (rich || i % 2 === 0) fern(m, -5.8 + (i % 5) * 2.9 + 0.9 * (chance(i, 5) - 0.5), (i < 5 ? -1.9 : 1.9) + 1.6 * (chance(i, 6) - 0.5), (rich ? 0.85 : 1.25) + 0.35 * chance(i, 7), rich ? 7 : 3, rich, i * 3 + 1);
};

export const salidarParts: Forms = {
  /** The rug of every house. This kit's own `rug` is one that hangs out for sale. */ 'floor-rug': furniture.rug,
  'great-kettle': { size: [5.9, 4.35, 4.9], stretch: 1.4, fine: (m) => kettle(m, true), plain: (m) => kettle(m, false) },
  /** On a wall. */
  'lath-hole': { size: [3, 2.2, 0.08], stretch: 2.2, plain: 'bare', fine: (m) => hole(m, 3, 2.2, 2, true, (x, y, z) => [x, y, z]) },
  /** The same over one's head: its plaster is at y = 0, and it hangs down a little. */
  'lath-overhead': { size: [3, 0.08, 2.4], stretch: 2.2, plain: 'bare', fine: (m) => hole(m, 3, 2.4, 9, true, (x, y, z) => [x, -z, y - 1.2]) },
  /** The rail of a stair, put together from what wood there was. It climbs along x, 6 feet over its length. */
  'cobbled-rail': { size: [8.55, 9.2, 0.3], stretch: 1.3, fine: (m) => { const up = (x: number) => ((x + 4.275) / 8.55) * 6; for (let i = 0; i < 6; i++) { const x = -4 + i * 1.6; m.at(0.85 + 0.3 * chance(i, 3)).box(x - 0.11, up(x), -0.11, x + 0.11, up(x) + 3, 0.11); } m.at(1.1).beam([-4.2, 3, 0], [4.2, 8.95, 0], 0.24, 0.3).at(0.9).beam([-4, 1.5, 0], [0.4, 4.9, 0], 0.2, 0.12).beam([-0.4, 4, 0.04], [4.1, 7.5, 0.04], 0.24, 0.12); }, plain: (m) => { m.at(1.1).beam([-4.2, 3, 0], [4.2, 8.95, 0], 0.24, 0.3); m.at(0.9).beam([-4, 1.5, 0], [4.1, 7.5, 0], 0.2, 0.12); for (const x of [-4, 0, 4]) m.at(1).box(x - 0.11, ((x + 4.275) / 8.55) * 6, -0.11, x + 0.11, ((x + 4.275) / 8.55) * 6 + 3, 0.11); } },
  /** Ferns close together, in a stretch of a long ribbon that runs along x. */
  'fern-bed': { size: [15, 2.1, 7.4], stretch: 1.3, keep: 1, fine: (m) => bed(m, true), plain: (m) => bed(m, false) },
};
