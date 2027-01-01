// The palace gardens: the wall made to look like a cliff, roses on frames, arbours over the walks, beds and banks of
// flowers. Each colour is a part of its own, so one shape serves for every kind of blossom.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { both } from './palace-parts';
import { SLOPE, TOP } from './palace-hill';

const TAU = Math.PI * 2;
/** A blossom that faces along n, `r` across its middle. */
function blossom(m: Model, c: V, n: V, r: number, petals: number, tone = 1) {
  const l = Math.hypot(...n), d = n.map((v) => v / l) as unknown as V, a: V = Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  const u0: V = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], lu = Math.hypot(...u0), u = u0.map((v) => v / lu) as unknown as V, v: V = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const p = (k: number): V => { const t = (k / petals) * TAU, x = r * Math.cos(t), y = r * Math.sin(t); return [0, 1, 2].map((i) => c[i] + u[i] * x + v[i] * y) as unknown as V; }, top = [0, 1, 2].map((i) => c[i] + d[i] * r * 0.5) as unknown as V;
  for (let k = 0; k < petals; k++) m.at(tone * (k % 2 ? 0.9 : 1.1)).tri(top, p(k), p(k + 1));
}
/** A tuft of leaves: a lump with few sides. */
const tuft = (m: Model, [x, y, z]: V, r: number, h: number, n: number, tone: number, salt = 0) => m.at(tone).lathe([[r * 0.7, y], [r * (0.95 + 0.1 * chance(salt, 4)), y + h * 0.45], [r * 0.6, y + h * 0.85], [0, y + h]], n, [tone * 0.82, tone, tone * 1.14], x, z);

/** The lumps of a broad tree's crown, in a cube of 20: middle, half width, half height. */
const LUMPS: readonly (readonly [V, number, number])[] = [[[0, 11.5, 0], 7.2, 7.6], [[4.6, 8.2, 2.6], 5.2, 5], [[-4.8, 8.6, 1.8], 5, 5.2], [[0.6, 7.6, -4.9], 5, 4.9], [[-1, 7.4, 4.9], 4.9, 4.4], [[3.4, 13.4, -2.6], 4.6, 4.6], [[-3.6, 14, -1.4], 4.4, 4.4]];
const within = ([x, y, z]: V, but: number) => LUMPS.some(([c, r, h], i) => i !== but && ((x - c[0]) / r) ** 2 + ((y - c[1]) / h) ** 2 + ((z - c[2]) / r) ** 2 < 0.93);
function leafy(m: Model, rich: boolean) {
  LUMPS.forEach(([c, r0, h0], l) => {
    const n = rich ? 10 : 6, rows = rich ? 6 : 2, r = rich ? r0 : r0 * 1.06, h = rich ? h0 : h0 * 1.06;
    const at = (i: number, j: number): V => { const b = (j / rows) * Math.PI, a = (((i % n) + (j % 2) / 2) / n) * TAU, k = rich && j > 0 && j < rows ? 0.9 + 0.2 * chance((i % n) + l * 11, j + 90) : 1; return [c[0] + r * k * Math.sin(b) * Math.cos(a), c[1] - h * k * Math.cos(b), c[2] + r * k * Math.sin(b) * Math.sin(a)]; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const q = j % 2, a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1), lit = (v: V) => 0.66 + 0.026 * v[1] + (rich ? 0.14 * (chance(i + l * 7, j + 95) - 0.5) : 0), t = (u: V, v: V, w: V) => { if (!rich || ![u, v, w].every((p) => within(p, l))) m.at(lit([0, (u[1] + v[1] + w[1]) / 3, 0])).tri(u, v, w); };
      // Every other row is shifted by half a step, so the leaning sides of the triangles change over.
      if (q) { if (j > 0) t(a, e, b); if (j < rows - 1) t(a, d, e); } else { if (j > 0) t(a, d, b); if (j < rows - 1) t(b, d, e); }
    }
  });
}
/** A point near the outside of those lumps, and the way it faces. */
function onCrown(i: number, n: number): { at: V; out: V } | null {
  const l = i % 7, [c, r, h] = LUMPS[l], t = (Math.floor(i / 7) + 0.5) / Math.ceil(n / 7), b = Math.acos(1 - 1.8 * t), a = Math.floor(i / 7) * 2.39996 + l, out: V = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], at: V = [c[0] + r * out[0] * 1.02, c[1] + h * out[1] * 1.02, c[2] + r * out[2] * 1.02];
  return within(at, l) ? null : { at, out };
}

/** A point of an uneven round bed, 12 across. */
const sown = (i: number, n: number): [number, number] => { const a = i * 2.39996, r = 5.4 * Math.sqrt((i + 0.5) / n) * (0.9 + 0.2 * chance(i, 3)); return [r * Math.cos(a), r * Math.sin(a)]; };
const HOOP = { r: 7, side: 5 };
/** A point of the hoops over a walk, t from one foot to the other. */
const hoop = (t: number, z: number, o = 0): { at: V; n: V } => {
  const long = HOOP.side * 2 + Math.PI * HOOP.r, s = t * long, r = HOOP.r + o;
  if (s < HOOP.side) return { at: [r, s, z], n: [1, 0, 0] };
  if (s > long - HOOP.side) return { at: [-r, long - s, z], n: [-1, 0, 0] };
  const a = (s - HOOP.side) / HOOP.r; return { at: [r * Math.cos(a), HOOP.side + r * Math.sin(a), z], n: [Math.cos(a), Math.sin(a), 0] };
};
/** Leaves over the hoops, as a broken skin one can see from both sides. */
function bower(m: Model, rich: boolean) {
  const n = rich ? 16 : 7, k = rich ? 6 : 1;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    if (rich && chance(i, j + 70) < 0.12) continue;
    const o = (a: number, b: number) => (rich ? 0.35 + 0.7 * chance(a, b % k + 71) : 0.7), p = (a: number, b: number) => hoop(a / n, -5 + (b * 10) / k, o(a, b)).at, q: V[] = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)];
    m.at(rich ? 0.82 + 0.34 * chance(i, j + 72) : 1).quad(q[3], q[2], q[1], q[0]).at(0.62).quad(q[0], q[1], q[2], q[3]);
  }
}
/** The garden's wall. Its stones are left as rough as the rock they came from, and fitted so close that no joint shows. */
function cliff(m: Model, rich: boolean) {
  const W = 9, H = 14, nx = rich ? 18 : 2, ny = rich ? 12 : 1;
  for (const s of [1, -1]) {
    const at = (i: number, j: number): V => { const edge = i === 0 || i === nx, x = -W + (i * 2 * W) / nx, y = -1 + (j * (H + 1)) / ny, ledge = rich && !edge && j < ny ? 0.95 * (chance(Math.floor((i + (Math.floor(j / 3) % 2)) / 3), Math.floor(j / 3) + 80 + s) - 0.45) + 0.5 * (chance(i, j + 84 + s) - 0.5) : 0; return [x, y, s * (1.5 + ledge)]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { m.at(rich ? 0.9 + 0.17 * chance(i, j + 88 + s) : 0.98); const q: V[] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); }
  }
  m.at(1.08).quad([-W, H, 1.5], [W, H, 1.5], [W, H, -1.5], [-W, H, -1.5]).at(0.95).quad([W, -1, 1.5], [W, -1, -1.5], [W, H, -1.5], [W, H, 1.5]).quad([-W, -1, -1.5], [-W, -1, 1.5], [-W, H, 1.5], [-W, H, -1.5]);
}
/** Where things grow on the slope below the wall. Its foot is at +z. */
const bank = (i: number, n: number): V => { const t = 0.06 + 0.88 * ((i * 0.618) % 1), x = -11.6 + 23.2 * ((i + 0.5) / n); return [x, TOP * (1 - t) ** 1.15, -SLOPE / 2 + t * SLOPE]; };

export const gardenParts: Forms = {
  'cliff-wall': both([18, 14, 4.4], [1.35, 1.1, 1.2], cliff, 0.9),
  'bank-leaves': both([24, TOP, SLOPE], 1.15, (m, rich) => { const n = rich ? 60 : 14; for (let i = 0; i < n; i++) { const [x, y, z] = bank(i, n); tuft(m, [x, y - 0.5, z], rich ? 1.5 : 2, 1.7, rich ? 6 : 3, 0.95 + 0.2 * chance(i, 5), i); } }, 0.9),
  'bank-flowers': both([24, TOP + 1, SLOPE], 1.15, (m, rich) => { const n = rich ? 150 : 28; for (let i = 0; i < n; i++) { const [x, y, z] = bank(i, n); blossom(m, [x, y + 1.35, z], [0, 1, 0.6], rich ? 0.5 : 1, rich ? 5 : 3, 0.95 + 0.15 * chance(i, 6)); } }, 0.9),
  /** A bed in the grass, its leaves and its flowers. */
  'bed-leaves': both([12, 1.5, 12], 1.9, (m, rich) => { const n = rich ? 54 : 9; for (let i = 0; i < n; i++) { const [x, z] = sown(i, n); tuft(m, [x, 0, z], rich ? 1 : 2, rich ? 1.2 : 1.1, rich ? 6 : 4, 0.9 + 0.25 * chance(i, 7), i); } }, 0.6),
  'bed-flowers': both([12, 2.3, 12], 1.9, (m, rich) => { const n = rich ? 110 : 22; for (let i = 0; i < n; i++) { const [x, z] = sown(i, n); blossom(m, [x, 1.25 + 0.6 * chance(i, 8), z], [0.3 * (chance(i, 9) - 0.5), 1, 0.3 * (chance(i, 10) - 0.5)], rich ? 0.36 : 0.85, rich ? 6 : 4, 0.9 + 0.2 * chance(i, 11)); } }, 0.5),
  /** Flowers like a sunflower's, two feet and more across, on stalks as tall as an Ogier. */
  'giant-stems': both([9, 9.4, 4], 1.4, (m, rich) => { for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2, z = 1.2 * Math.sin(i * 2.3), h = 8.2 + 1.1 * chance(i, 12); m.at(0.85).beam([x, 0, z], [x + 0.2, h, z + 0.2], rich ? 0.22 : 0.3, 0.22, false); for (let k = 1; k < (rich ? 5 : 2); k++) { const s = k % 2 ? 1 : -1, y = (h * k) / 5; m.at(1.05).tri([x, y, z], [x + s * 1.3, y + 0.5, z + 0.5], [x + s * 0.6, y + 0.9, z - 0.3]).tri([x, y, z], [x + s * 0.6, y + 0.9, z - 0.3], [x + s * 1.3, y + 0.5, z + 0.5]); } } }, 0.4),
  'giant-flowers': both([9, 10.8, 4.4], 1.4, (m, rich) => { for (let i = 0; i < 7; i++) { const x = -3.4 + i * 1.2, z = 1.2 * Math.sin(i * 2.3) + 0.3, h = 8.2 + 1.1 * chance(i, 12); blossom(m, [x, h, z], [0.3 * Math.sin(i), 0.35, 1], 1.15, rich ? 16 : 5); if (rich) blossom(m, [x, h + 0.1, z + 0.32], [0.3 * Math.sin(i), 0.35, 1], 0.5, 8, 0.45); } }, 0.5),
  /** Blossoms in scarlet and gold that look almost like birds. */
  'bird-flowers': both([7, 4.6, 7], 1.5, (m) => { for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 3 * Math.sqrt((i + 0.5) / 14), x = r * Math.cos(a), z = r * Math.sin(a), y = 2.8 + 1.1 * chance(i, 13), c = Math.cos(a), s = Math.sin(a), p = (f: number, u: number, v: number): V => [x + f * c - u * s, y + v, z + f * s + u * c]; for (const e of [-1, 1]) { m.at(1.05).tri(p(-0.5, 0, 0), p(0.3, 0, 0), p(-0.4, e * 0.95, 0.6)).tri(p(0.3, 0, 0), p(-0.5, 0, 0), p(-0.4, e * 0.95, 0.6)); } m.at(0.85).tri(p(0.2, -0.16, 0), p(0.9, 0, 0.25), p(0.2, 0.16, 0)).tri(p(0.2, 0.16, 0), p(0.9, 0, 0.25), p(0.2, -0.16, 0)); } }, 0.4),
  bush: both([7, 5, 7], 1.7, (m, rich) => { const n = rich ? 14 : 7, prof: [number, number][] = [[2.4, -0.3], [3.3, 1.2], [3.3, 2.8], [2.4, 4.1], [0, 4.9]]; for (let k = 1; k < prof.length; k++) for (let i = 0; i < n; i++) { const p = (j: number, c: number): V => { const q = c % n, a = (q / n) * TAU, r = prof[j][0] * (rich ? 0.88 + 0.24 * chance(q, j + 14) : 1); return [r * Math.cos(a), prof[j][1], r * Math.sin(a)]; }, a = p(k - 1, i), b = p(k - 1, i + 1), c = p(k, i + 1), d = p(k, i); m.at(0.74 + 0.11 * k + (rich ? 0.12 * (chance(i, k + 20) - 0.5) : 0)).tri(a, d, c); if (k > 0) m.tri(a, c, b); } }),
  'bush-bloom': both([7.6, 5.6, 7.6], 1.7, (m, rich) => { const n = rich ? 70 : 16; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.39996, y = 0.9 + 3.9 * t, r = 3.45 * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (y - 2) / 3) ** 2)); blossom(m, [r * Math.cos(a), y, r * Math.sin(a)], [Math.cos(a), 1.6 * t, Math.sin(a)], rich ? 0.36 : 0.7, rich ? 6 : 4, 0.92 + 0.16 * chance(i, 15)); } }, 0.5),
  /** The crown of a broad tree, and what it bears in flower or in fruit: of the same size. */
  'leafy-crown': both([20, 20, 20], 3, leafy, 1.2),
  'crown-bloom': both([20, 20, 20], 3, (m, rich) => { const n = rich ? 560 : 105; for (let i = 0; i < n; i++) { const p = onCrown(i, n); if (p) blossom(m, p.at, p.out, rich ? 0.5 : 1, rich ? 5 : 3, 0.92 + 0.16 * chance(i, 16)); } }, 1),

  /** Slats against a wall, and the roses woven through them. */
  trellis: both([10, 7.4, 0.9], 1.35, (m, rich) => { for (let i = 0; i < (rich ? 11 : 4); i++) { const x = -4.8 + (i * 9.6) / (rich ? 10 : 3); m.at(0.95).slab(x - 0.1, 0, 0.55, x + 0.1, 7.2, 0.7); } for (let j = 0; j < (rich ? 6 : 2); j++) { const y = 0.8 + j * (rich ? 1.2 : 5); m.at(1.05).slab(-5, y, 0.68, 5, y + 0.18, 0.84); } }, 0.3),
  'trellis-leaves': both([10, 7.4, 1.5], 1.35, (m, rich) => { const n = rich ? 90 : 14; for (let i = 0; i < n; i++) { const x = -4.6 + 9.2 * ((i * 0.618) % 1), y = 0.5 + 6.3 * ((i + 0.5) / n); blossom(m, [x, y, 0.85 + 0.25 * chance(i, 17)], [0.5 * (chance(i, 18) - 0.5), 0.3, 1], rich ? 0.62 : 1.5, rich ? 5 : 4, 0.8 + 0.35 * chance(i, 19)); } }, 0.6),
  'trellis-roses': both([10, 7.6, 1.9], 1.35, (m, rich) => { const n = rich ? 48 : 14; for (let i = 0; i < n; i++) { const x = -4.5 + 9 * ((i * 0.618 + 0.3) % 1), y = 0.9 + 6.1 * ((i + 0.5) / n); blossom(m, [x, y, 1.3 + 0.2 * chance(i, 21)], [0.3 * (chance(i, 22) - 0.5), 0.3, 1], rich ? 0.38 : 0.7, rich ? 8 : 4); } }, 0.5),
  /** Ten feet of hoops over a walk. Leaves and flowers go over them: vines on the arbours, red roses on the Rose March. */
  hoops: both([15, 13, 10], 1.3, (m, rich) => { const n = rich ? 14 : 5; for (const z of rich ? [-3.75, -1.25, 1.25, 3.75] : [-2.5, 2.5]) for (let i = 0; i < n; i++) m.at(0.95).beam(hoop(i / n, z).at, hoop((i + 1) / n, z).at, 0.24, 0.24, false); for (const t of rich ? [0.14, 0.3, 0.5, 0.7, 0.86] : [0.5]) m.at(1.05).beam(hoop(t, -5).at, hoop(t, 5).at, 0.18, 0.18, false); }, 0.3),
  'hoop-leaves': both([17, 14, 10], 1.3, bower, 0.8),
  'hoop-roses': both([17.4, 14.2, 10], 1.3, (m, rich) => { const n = rich ? 130 : 22; for (let i = 0; i < n; i++) { const h = hoop(0.05 + 0.9 * ((i + 0.5) / n), -4.7 + 9.4 * ((i * 0.618) % 1), 1.15); blossom(m, h.at, h.n, rich ? 0.42 : 0.9, rich ? 7 : 4, 0.92 + 0.16 * chance(i, 23)); if (i % 3 === 0) { const q = hoop(0.05 + 0.9 * ((i + 0.5) / n), -4.7 + 9.4 * ((i * 0.618) % 1), 0.1); blossom(m, q.at, q.n.map((v) => -v) as unknown as V, rich ? 0.42 : 0.9, rich ? 7 : 4, 0.85); } } }, 0.5),

  /** A walk of flags, each of its own shape, with grass in the joints. */
  'flag-walk': both([12, 0.3, 6.5], [1.5, 1.5, 1.6], (m, rich) => { if (!rich) { m.at(0.97).quad([-6, 0.22, 3.1], [6, 0.22, 3.1], [6, 0.22, -3.1], [-6, 0.22, -3.1]); return; } for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = (k: number) => -6 + k * 2.4 + (k > 0 && k < 5 ? 0.9 * (chance(k, j + 24) - 0.5) : 0), z0 = -3.1 + j * 2.07 + (j ? 0 : 0.3 * chance(i, 25)), z1 = z0 + 1.95, a = x(i) + 0.07, b = x(i + 1) - 0.07; m.at(0.9 + 0.2 * chance(i, j + 26)).quad([a, 0.24, z1], [b, 0.24, z1], [b, 0.24, z0], [a, 0.24, z0]); } }),
  /** A bench of white stone without a back. */
  'stone-bench': both([7, 1.9, 2.2], 1.3, (m, rich) => { m.at(1.04).box(-3.5, 1.45, -1.1, 3.5, 1.9, 1.1); for (const s of [-1, 1]) { m.at(0.95).box(s * 2.5 - 0.4, 0, -0.8, s * 2.5 + 0.4, 1.45, 0.8, 'tb'); if (rich) m.at(0.9).box(s * 2.5 - 0.6, 0, -1, s * 2.5 + 0.6, 0.3, 1, 'b').box(s * 2.5 - 0.55, 1.2, -0.95, s * 2.5 + 0.55, 1.45, 0.95, 't'); } }),
  /** A small pond with a soft edge, and what lies round it. */
  'pond-rim': both([60, 0.9, 44], 1.5, (m, rich) => { const n = rich ? 48 : 14; for (let i = 0; i < n; i++) { const p = (j: number, k: number, y: number): V => { const a = ((j % n) / n) * TAU, w = 1 + 0.07 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 3); return [26 * w * k * Math.cos(a), y, 19 * w * k * Math.sin(a)]; }; m.at(0.92 + 0.14 * chance(i, 27)).quad(p(i + 1, 1.07, 0), p(i, 1.07, 0), p(i, 1.03, 0.7), p(i + 1, 1.03, 0.7)).quad(p(i + 1, 1.03, 0.7), p(i, 1.03, 0.7), p(i, 0.97, 0.6), p(i + 1, 0.97, 0.6)).at(0.7).quad(p(i + 1, 0.97, 0.6), p(i, 0.97, 0.6), p(i, 0.95, 0.1), p(i + 1, 0.95, 0.1)); } }),
  'pond-water': both([60, 0.4, 44], 1.5, (m, rich) => { const n = rich ? 48 : 14, c = rich ? 4 : 1; for (let k = 0; k < c; k++) for (let i = 0; i < n; i++) { const p = (j: number, q: number): V => { const a = ((j % n) / n) * TAU, w = 1 + 0.07 * Math.sin(a * 2 + 1) + 0.05 * Math.sin(a * 3); return [26 * w * 0.98 * q * Math.cos(a), 0.34, 19 * w * 0.98 * q * Math.sin(a)]; }; m.at(1 + 0.08 * (k % 2)); if (k) m.quad(p(i, k / c), p(i + 1, k / c), p(i + 1, (k + 1) / c), p(i, (k + 1) / c)); else m.tri([0, 0.34, 0], p(i + 1, 1 / c), p(i, 1 / c)); } }),
  /** Fish among the lilies, gold and white and red. */
  fish: both([14, 0.3, 14], 2, (m) => { for (let i = 0; i < 10; i++) { const a = i * 2.4 + 1, r = 1.5 + 4.6 * chance(i, 28), x = r * Math.cos(a), z = r * Math.sin(a), t = a + 1.7, c = Math.cos(t), s = Math.sin(t), p = (f: number, u: number): V => [x + f * c - u * s, 0.25, z + f * s + u * c]; m.at(1 + 0.2 * (i % 2)).quad(p(0.55, 0), p(0, -0.2), p(-0.45, 0), p(0, 0.2)).tri(p(-0.35, 0), p(-0.8, -0.22), p(-0.8, 0.22)); } }, 0.3),
};
