// What the Borderlands build alike: roofs that shed snow, few and small openings, and everything ready for a raid.
// It is no kit of its own. A Borderland kit spreads these into its `parts` and adds what only its own people have:
//   parts: { ...borderland, ...mine }
// From the books: big shingles on steep roofs almost to the ground, tall chimneys set at an angle, doors bound with
// iron (Shienar: EotW 46, TGH 2, 3), small windows and sturdy doors, streets lit all night (ToM 24, NS 15).
// How a shingle roof and a wooden gallery are put together follows common old practice. The rest is ours.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { shutEaves } from '../roofs';

/** Shingles laid in courses on a slope. `at(u, v, lift)`: u across in feet, v from 0 at the top to 1 at the eaves. */
function course(m: Model, at: (u: number, v: number, lift: number) => V, courses: number, x0: number, x1: number, wide: number, key: number) {
  m.at(0.6).quad(at(x0, 1, 0), at(x1, 1, 0), at(x1, 0, 0), at(x0, 0, 0)); // boards below, or one sees through the gaps
  for (let k = 0; k < courses; k++) {
    const a = k / courses, b = (k + 1) / courses, l = x0, r = x1, n = Math.max(1, Math.round((r - l) / wide));
    for (let i = 0; i < n; i++) {
      const u0 = l + ((r - l) * i) / n, u1 = l + ((r - l) * (i + 1)) / n, edge = k === courses - 1, low = b + (edge ? 0.004 : 0.012 * (chance(i, k + key) - 0.2)), lift = 0.3 + 0.14 * chance(i + key, k);
      m.at(0.97 + 0.06 * Math.sin(k * 1.3) + 0.09 * (chance(i + 3, k + key) - 0.5));
      m.quad(at(u0, low, lift), at(u1, low, lift), at(u1, a, 0.06), at(u0, a, 0.06)).at(0.52).quad(at(u0, low, -0.05), at(u1, low, -0.05), at(u1, low, lift), at(u0, low, lift));
    }
  }
}

const SW = 10, SH = 36, SD = 38;
const pitched = (m: Model, end: boolean, SW = 10, wide = 1.45, rows = 15) => {
  const run = Math.hypot(SH, SD / 2), nz = SH / run, ny = SD / 2 / run;
  m.at(0.45).quad([-SW / 2, 0.02, -SD / 2], [SW / 2, 0.02, -SD / 2], [SW / 2, 0.02, SD / 2], [-SW / 2, 0.02, SD / 2]);
  for (const s of [1, -1]) course(m, (u, v, l) => [s * u, SH * (1 - v) + l * ny, s * ((SD / 2) * v + l * nz)], rows, -SW / 2, SW / 2, wide, s * 9);
  m.at(0.8).beam([-SW / 2, SH + 0.1, 0.35], [SW / 2, SH + 0.1, 0.35], 1, 0.3, false).beam([-SW / 2, SH + 0.25, -0.3], [SW / 2, SH + 0.25, -0.3], 1, 0.3, false); // ridge boards
  if (!end) return;
  for (const s of [1, -1]) m.at(0.6).beam([SW / 2 + 0.2, SH + 1, 0], [SW / 2 + 0.2, -0.3, s * (SD / 2 + 0.2)], 1.5, 0.4);
  m.at(0.7).beam([SW / 2 + 0.2, SH - 0.6, 0], [SW / 2 + 0.2, SH + 3.4, 0], 0.5); // a finial where the boards cross
};
const pitchedPlain = (m: Model, SW = 10) => shutEaves(m, SW, SH, SD).at(0.94).quad([-SW / 2, 0, SD / 2], [SW / 2, 0, SD / 2], [SW / 2, SH, 0], [-SW / 2, SH, 0]).quad([SW / 2, 0, -SD / 2], [-SW / 2, 0, -SD / 2], [-SW / 2, SH, 0], [SW / 2, SH, 0]).at(0.45).quad([-SW / 2, 0.02, -SD / 2], [SW / 2, 0.02, -SD / 2], [SW / 2, 0.02, SD / 2], [-SW / 2, 0.02, SD / 2]);

const KH = 9, KD = 4;
/** The roof going on down past the wall. Its top edge is at the back. */
const skirt = (m: Model, rich: boolean) => {
  const run = Math.hypot(KH, KD), nz = KH / run, ny = KD / run, x = SW / 2;
  if (rich) course(m, (u, v, l) => [u, KH * (1 - v) + l * ny, KD * v + l * nz], 5, -x, x, 1.45, 23);
  else m.at(0.94).quad([-x, 0, KD], [x, 0, KD], [x, KH, 0], [-x, KH, 0]);
  m.at(0.45).quad([-x, 0, 0], [x, 0, 0], [x, 0, KD], [-x, 0, KD]).at(0.7).quad([x, 0, 0], [-x, 0, 0], [-x, KH, 0], [x, KH, 0]).tri([x, 0, KD], [x, 0, 0], [x, KH, 0]).tri([-x, 0, 0], [-x, 0, KD], [-x, KH, 0]);
};

/** A small steep roof with its ridge along z and its gable, boarded, to the front. */
const LW = 9, LH = 9, LD = 12;
const little = (m: Model, rich: boolean) => {
  const x = LW / 2, z = LD / 2, run = Math.hypot(LH, x), nx = LH / run, ny = x / run;
  for (const s of [1, -1]) {
    if (rich) course(m, (u, v, l) => [s * (x * v + l * nx), LH * (1 - v) + l * ny, -s * u], 6, -z, z, 1.5, 40 + s);
    else m.at(0.94).quad([s * x, 0, s * z], [s * x, 0, -s * z], [0, LH, -s * z], [0, LH, s * z]);
    if (rich) m.at(0.6).beam([0, LH + 0.5, z + 0.1], [s * (x + 0.3), -0.3, z + 0.1], 0.8, 0.3);
  }
  const g = z - 0.7;
  m.at(0.84).tri([-x, 0, g], [x, 0, g], [0, LH, g]).tri([x, 0, -z], [-x, 0, -z], [0, LH, -z]).at(0.45).quad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z]);
  if (rich) for (let i = -2; i <= 2; i++) { const h = LH * (1 - Math.abs(i * 1.4) / x) - 0.6; if (h > 0.5) m.at(0.6).slab(i * 1.4 - 0.1, 0, g, i * 1.4 + 0.1, h, g + 0.12); }
};

const PW = 44, PH = 32;
/** Four slopes that meet in a point, over a square tower. */
const spire = (m: Model, rich: boolean) => {
  const h = PW / 2, run = Math.hypot(PH, h), nz = PH / run, ny = h / run, K = 15;
  for (let f = 0; f < 4; f++) {
    const c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f], at = (u: number, v: number, l: number): V => { const y = PH * (1 - v) + l * ny, z = h * v + l * nz; return [u * c + z * s, y, -u * s + z * c]; };
    if (!rich) { m.at(0.94).tri(at(-h, 1, 0), at(h, 1, 0), at(0, 0, 0)); continue; }
    m.at(0.6).tri(at(-h, 1, 0), at(h, 1, 0), at(0, 0, 0));
    for (let k = 0; k < K; k++) {
      const a = k / K, b = (k + 1) / K, n = Math.max(1, Math.round((PW * b) / 2.3));
      for (let i = 0; i < n; i++) {
        const u = (j: number, v: number) => h * v * ((2 * j) / n - 1), lift = 0.3 + 0.14 * chance(i, k + f);
        m.at(0.97 + 0.06 * Math.sin(k * 1.3) + 0.09 * (chance(i + 3, k + f) - 0.5)).quad(at(u(i, b), b, lift), at(u(i + 1, b), b, lift), at(u(i + 1, a), a, 0.06), at(u(i, a), a, 0.06));
        m.at(0.52).quad(at(u(i, b), b, -0.05), at(u(i + 1, b), b, -0.05), at(u(i + 1, b), b, lift), at(u(i, b), b, lift));
      }
    }
    m.at(0.66).beam(at(h, 1, 0), at(0, 0, 0), 0.6, 0.7, false);
  }
  m.at(0.45).quad([-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]);
};
const CR = 12, CH = 26;
/** A pointed roof on a round tower. */
const cone = (m: Model, rich: boolean) => {
  const n = rich ? 24 : 12, K = 12;
  if (!rich) m.at(0.94).lathe([[CR, 0], [0, CH]], n);
  else m.at(0.6).lathe([[CR, 0], [0, CH]], n);
  if (rich) for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
    const a = k / K, b = (k + 1) / K, t0 = (i + (k % 2) / 2) / n, t1 = t0 + 1 / n, p = (t: number, v: number, l: number): V => [(CR * v + l) * Math.cos(t * 6.28319), CH * (1 - v) + l * 0.4, -(CR * v + l) * Math.sin(t * 6.28319)], lift = 0.25 + 0.12 * chance(i, k);
    m.at(0.97 + 0.06 * Math.sin(k * 1.3) + 0.09 * (chance(i + 3, k) - 0.5)).quad(p(t0, b, lift), p(t1, b, lift), p(t1, a, 0.05), p(t0, a, 0.05)).at(0.52).quad(p(t0, b, 0), p(t1, b, 0), p(t1, b, lift), p(t0, b, lift));
  }
  for (let i = 0; i < n; i++) { const p = (j: number): V => [CR * Math.cos((j / n) * 6.28319), 0, CR * Math.sin((j / n) * 6.28319)]; m.at(0.45).tri([0, 0, 0], p(i), p(i + 1)); }
};

const HW = 10;
/** A bay of wooden gallery hung outside the top of a wall, to drop things from. y = 0 is the foot of its struts, its floor is
 *  at 4, and its boards end at 11.5, where a roof sits. */
const hoarding = (m: Model, rich: boolean) => {
  const x = HW / 2, out = 6;
  m.at(0.95).lined((o) => o.box(-x, 4, 0, x, 11.5, out, 'bt')).at(0.5).quad([-x, 4, 0], [x, 4, 0], [x, 4, out], [-x, 4, out]);
  for (const c of [-2.5, 2.5]) { // what is thrown from it goes through here
    m.at(0.85).beam([c, 0.3, 0.1], [c, 3.8, out - 0.6], 0.55, 0.55, false).at(0.14).quad([c - 0.9, 7.3, out + 0.13], [c + 0.9, 7.3, out + 0.13], [c + 0.9, 8.3, out + 0.13], [c - 0.9, 8.3, out + 0.13]);
  }
  if (!rich) return;
  for (let i = 0; i < 10; i++) for (const [a, b] of [[4, 7.3], [8.3, 11.5]]) m.at(0.9 + 0.22 * chance(i, 8)).slab(-x + i + 0.03, a - 0.3 * chance(i, 9) * (a < 5 ? 1 : 0), out, -x + i + 0.97, b, out + 0.12);
  for (let i = 0; i < 5; i++) if (i % 2 === 0) m.at(0.95).slab(-x + i * 2 + 0.03, 7.3, out, -x + i * 2 + 1.5, 8.3, out + 0.1);
  for (const y of [4.1, 11]) m.at(0.72).slab(-x, y, out + 0.1, x, y + 0.5, out + 0.34);
  for (const c of [-2.5, 2.5]) m.at(0.72).box(c - 0.3, 3.5, 0, c + 0.3, 4, out + 0.9, 'k').slab(c - 0.25, 4.6, out + 0.1, c + 0.25, 11, out + 0.3);
};

export const borderland: Forms = {
  /** A bay of a steep roof in big shingles. */
  shingles: { size: [SW, SH, SD], stretch: [1.5, 2.6, 2.6], fine: (m) => pitched(m, false), plain: (m) => pitchedPlain(m) },
  'shingles-end': { size: [SW, SH, SD], stretch: [1.5, 2.6, 2.6], fine: (m) => pitched(m, true), plain: (m) => pitchedPlain(m) },
  /** The same for great halls, in longer bays of broader shingles. */
  'shingles-great': { size: [20, SH, SD], stretch: [1.5, 2.6, 2.6], fine: (m) => pitched(m, false, 20, 2.9, 12), plain: (m) => pitchedPlain(m, 20) },
  'shingles-great-end': { size: [20, SH, SD], stretch: [1.5, 2.6, 2.6], fine: (m) => pitched(m, true, 20, 2.9, 12), plain: (m) => pitchedPlain(m, 20) },
  /** The same roof carried on towards the ground. `lowEaves()` in build.ts lays it. */
  skirt: { size: [SW, KH, KD], stretch: [1.5, 4, 4], fine: (m) => skirt(m, true), plain: (m) => skirt(m, false) },
  /** The roof of a dormer, a porch or a shelter. */
  'little-roof': { size: [LW, LH, LD], stretch: [1.8, 1.8, 2.2], fine: (m) => little(m, true), plain: (m) => little(m, false) },
  spire: { size: [PW, PH, PW], stretch: [2.5, 2.5, 2.5], fine: (m) => spire(m, true), plain: (m) => spire(m, false) },
  'cone-roof': { size: [CR * 2, CH, CR * 2], stretch: [2, 2, 2], fine: (m) => cone(m, true), plain: (m) => cone(m, false) },
  hoarding: { size: [HW, 11.5, 6.9], stretch: [1.4, 1.2, 1.3], fine: (m) => hoarding(m, true), plain: (m) => hoarding(m, false) },

  /** A tall chimney set cornerwise to the roof, so that sliding snow parts on its edge. */
  'chimney-cornerwise': {
    size: [5.2, 22, 5.2], stretch: [1.4, 1.8, 1.4],
    fine: (m) => {
      const n = 15, h = 19 / n;
      for (let k = 0; k < n; k++) { const r = 2.3 - (k % 2) * 0.1; m.at(0.95 + 0.1 * chance(k, 3)).lathe([[r, k * h], [r, (k + 1) * h - 0.1]], 4).at(0.62).lathe([[r - 0.1, (k + 1) * h - 0.1], [r - 0.1, (k + 1) * h]], 4); }
      for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) if (chance(i, k + 20) < 0.6) { // stones in its faces
        const a = (i + 0.5) * 1.5708, c = Math.cos(a), s = Math.sin(a), d = 1.63, w = 0.5 + 0.5 * chance(k, i), u = (chance(i + 4, k) - 0.5) * 1.1, p = (e: number, y: number, o: number): V => [c * (d + o) + s * e, y, s * (d + o) - c * e];
        const y0 = k * h + 0.12, y1 = (k + 1) * h - 0.2; m.at(0.98 + 0.1 * chance(k, i + 7)).quad(p(u - w, y0, 0.14), p(u + w, y0, 0.14), p(u + w, y1, 0.14), p(u - w, y1, 0.14)).at(0.7).quad(p(u - w, y0, -0.1), p(u + w, y0, -0.1), p(u + w, y0, 0.14), p(u - w, y0, 0.14)).quad(p(u - w, y1, 0.14), p(u + w, y1, 0.14), p(u + w, y1, -0.1), p(u - w, y1, -0.1)).quad(p(u + w, y0, 0.14), p(u + w, y0, -0.1), p(u + w, y1, -0.1), p(u + w, y1, 0.14)).quad(p(u - w, y0, -0.1), p(u - w, y0, 0.14), p(u - w, y1, 0.14), p(u - w, y1, -0.1));
      }
      m.at(1.04).lathe([[2.3, 19], [2.6, 19.3], [2.6, 19.9], [1.6, 19.9], [1.5, 18], [0, 18]], 4, [0.7, 1.05, 1.08, 0.4, 0.15]);
      for (let i = 0; i < 4; i++) { const a = i * 1.5708, x = 1.9 * Math.cos(a), z = 1.9 * Math.sin(a); m.at(0.9).box(x - 0.3, 19.9, z - 0.3, x + 0.3, 21.3, z + 0.3, 'tb'); } // a slab on four stones keeps snow out
      m.at(1.05).lathe([[0, 21.3], [2.5, 21.3], [2.5, 21.7], [0, 22]], 4, [0.5, 1, 1.1]);
    },
    plain: (m) => m.at(0.95).lathe([[2.35, 0], [2.35, 19], [2.6, 19.3], [2.6, 19.9], [1.9, 20], [1.9, 21.3], [2.5, 21.3], [2.5, 21.7], [0, 22]], 4, [0.96, 0.8, 1.05, 1.05, 0.4, 0.5, 1, 1.1]),
  },
  /** A small deep window. Its shutters are thick enough to stop an arrow, each with a slit of its own. y = 0 is the sill's foot. */
  'window-shuttered': {
    size: [5.6, 4.4, 0.7], stretch: 1.35,
    fine: (m) => {
      m.at(0.18).quad([-1, 0.4, 0.08], [1, 0.4, 0.08], [1, 3.8, 0.08], [-1, 3.8, 0.08]);
      m.at(0.72).slab(-1.35, 0.3, -0.4, -1, 3.9, 0.5).slab(1, 0.3, -0.4, 1.35, 3.9, 0.5).slab(-1.6, 3.8, -0.4, 1.6, 4.4, 0.6).slab(-1.6, 0, -0.4, 1.6, 0.4, 0.7).at(0.95).slab(-0.07, 0.4, 0.08, 0.07, 3.8, 0.24).slab(-1, 2, 0.08, 1, 2.14, 0.24);
      for (const s of [-1, 1]) {
        const a = s < 0 ? -2.8 : 1.45;
        for (let i = 0; i < 3; i++) m.at(0.98 + 0.12 * chance(i, 21 + s)).slab(a + i * 0.45 + 0.01, 0.4, 0, a + (i + 1) * 0.45 - 0.01, 3.8, 0.24);
        for (const y of [0.8, 2.9]) m.at(0.42).slab(a, y, 0.24, a + 1.35, y + 0.28, 0.34);
        m.at(0.14).quad([a + 0.58, 1.5, 0.27], [a + 0.78, 1.5, 0.27], [a + 0.78, 2.6, 0.27], [a + 0.58, 2.6, 0.27]);
      }
    },
    plain: (m) => m.at(0.95).slab(-2.8, 0.4, -0.4, -1.45, 3.8, 0.24).slab(1.45, 0.4, -0.4, 2.8, 3.8, 0.24).at(0.74).slab(-1.5, 0.05, -0.4, 1.5, 4.35, 0.1).at(0.24).quad([-1, 0.4, 0.17], [1, 0.4, 0.17], [1, 3.8, 0.17], [-1, 3.8, 0.17]),
  },
  /** A door of two layers of plank, strapped with iron and studded. */
  'door-strapped': {
    size: [4.8, 7.8, 0.75], stretch: 1.35,
    fine: (m) => {
      m.at(0.62).slab(-2.4, 0, 0, -1.85, 7.2, 0.5).slab(1.85, 0, 0, 2.4, 7.2, 0.5).slab(-2.4, 7.1, 0, 2.4, 7.8, 0.6);
      for (let i = 0; i < 6; i++) m.at(0.94 + 0.14 * chance(i, 8)).slab(-1.85 + i * 0.617 + 0.02, 0.1, 0, -1.85 + (i + 1) * 0.617 - 0.02, 7.1, 0.22);
      for (const y of [0.9, 2.7, 4.5, 6.3]) { m.at(0.4).slab(-1.85, y - 0.19, 0.22, 1.85, y + 0.19, 0.3); for (let i = 0; i < 6; i++) { const x = -1.55 + i * 0.62; m.at(0.6).slab(x - 0.1, y - 0.1, 0.3, x + 0.1, y + 0.1, 0.42); } }
      m.at(0.3).slab(1.1, 3.4, 0.22, 1.5, 3.9, 0.36).quad([-0.35, 5.2, 0.24], [0.35, 5.2, 0.24], [0.35, 5.6, 0.24], [-0.35, 5.6, 0.24]);
    },
    plain: (m) => { m.at(0.62).slab(-2.4, 0, 0, 2.4, 7.8, 0.14).at(0.97).quad([-1.85, 0.1, 0.22], [1.85, 0.1, 0.22], [1.85, 7.1, 0.22], [-1.85, 7.1, 0.22]); for (const y of [0.9, 2.7, 4.5, 6.3]) m.at(0.42).quad([-1.85, y - 0.19, 0.28], [1.85, y - 0.19, 0.28], [1.85, y + 0.19, 0.28], [-1.85, y + 0.19, 0.28]); },
  },
  /** Double doors of plank, wide enough for a cart, with a bar across. */
  'door-wagon': {
    size: [10, 10, 0.8], stretch: 1.4,
    fine: (m) => {
      m.at(0.62).slab(-5, 0, 0, -4.4, 9.4, 0.5).slab(4.4, 0, 0, 5, 9.4, 0.5).slab(-5, 9.3, 0, 5, 10, 0.6);
      for (let i = 0; i < 10; i++) m.at(0.92 + 0.16 * chance(i, 14)).slab(-4.4 + i * 0.88 + 0.02, 0.15, 0, -4.4 + (i + 1) * 0.88 - 0.02, 9.3, 0.2);
      for (const y of [1, 4.2, 8]) m.at(0.42).slab(-4.4, y, 0.2, -0.1, y + 0.45, 0.32).slab(0.1, y, 0.2, 4.4, y + 0.45, 0.32);
      m.at(0.72).slab(-3.4, 5.4, 0.3, 3.4, 6, 0.75); for (const x of [-2.6, 2.6]) m.at(0.36).slab(x - 0.25, 5.1, 0.2, x + 0.25, 6.2, 0.8);
    },
    plain: (m) => { m.at(0.62).slab(-5, 0, 0, 5, 10, 0.14).at(0.92).quad([-4.4, 0.15, 0.22], [4.4, 0.15, 0.22], [4.4, 9.3, 0.22], [-4.4, 9.3, 0.22]).at(0.72).slab(-3.4, 5.4, 0.2, 3.4, 6, 0.6); for (const y of [1, 4.2, 8]) m.at(0.42).quad([-4.4, y, 0.28], [4.4, y, 0.28], [4.4, y + 0.45, 0.28], [-4.4, y + 0.45, 0.28]); },
  },
  /** A street lamp, for streets that are lit all night. Its light is common's `lamplight`, 10.2 up. */
  'lamp-post': {
    size: [1.6, 12.6, 1.6], stretch: 1.3,
    fine: (m) => { m.at(0.95).lathe([[0.7, -1], [0.7, 0.8], [0.3, 1.3], [0.22, 9.6], [0.5, 10], [0.5, 10.15], [0, 10.15]], 8, [0.9, 1.1, 0.95, 1, 1.1, 0.6]); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) m.at(0.8).beam([x, 10.1, z], [x, 11.5, z], 0.09); m.at(1).lathe([[0, 11.5], [0.8, 11.5], [0.2, 12.3], [0, 12.6]], 4, [0.5, 1, 1]); },
    plain: (m) => m.at(0.95).lathe([[0.65, -1], [0.65, 0.9], [0.27, 1.3], [0.24, 9.8], [0.5, 10.1]], 5).lathe([[0.45, 10.1], [0.45, 11.5], [0.8, 11.5], [0, 12.5]], 4, [0.8, 0.6, 1]),
  },
  /** Cloth on two poles over a shop's front. */
  awning: {
    size: [9, 4, 5.5], stretch: [1.5, 1.3, 1.3],
    fine: (m) => { for (let i = 0; i < 6; i++) { const a = -4.5 + i * 1.5, b = a + 1.5, sag = (v: number) => -0.25 * Math.sin(v * Math.PI); m.at(i % 2 ? 0.86 : 1.04); for (let k = 0; k < 3; k++) { const p = (x: number, j: number): V => [x, 3.9 - 1.7 * (j / 3) + sag(j / 3), 5.2 * (j / 3)]; m.quad(p(a, k + 1), p(b, k + 1), p(b, k), p(a, k)).quad(p(b, k + 1), p(a, k + 1), p(a, k), p(b, k)); } m.quad([a, 1.5, 5.25], [b, 1.5, 5.25], [b, 2.2, 5.2], [a, 2.2, 5.2]).tri([a, 1.5, 5.25], [a + 0.75, 1.15, 5.25], [b, 1.5, 5.25]); } m.at(0.6).beam([-4.5, 3.85, -0.15], [4.5, 3.85, -0.15], 0.25, 0.7, false); },
    plain: (m) => m.at(0.94).quad([-4.5, 2.1, 5.2], [4.5, 2.1, 5.2], [4.5, 3.9, 0], [-4.5, 3.9, 0]).quad([4.5, 2.1, 5.2], [-4.5, 2.1, 5.2], [-4.5, 3.9, 0], [4.5, 3.9, 0]).quad([-4.5, 1.3, 5.25], [4.5, 1.3, 5.25], [4.5, 2.1, 5.2], [-4.5, 2.1, 5.2]),
  },
  /** Hay built up round a pole, bulging and then drawn in to a point that sheds the rain. */
  hayrick: {
    size: [12, 14, 12], stretch: 1.3,
    fine: (m) => {
      const at: [number, number][] = [[4.6, -0.5], [5.5, 2], [5.9, 4.5], [5.2, 7], [3.9, 9.3], [2.2, 11.6], [0.25, 13]];
      for (let k = 0; k < 6; k++) m.at(0.9 + 0.08 * (k % 2)).lathe([[at[k][0], at[k][1]], [at[k + 1][0] + 0.18, at[k + 1][1]], [at[k + 1][0], at[k + 1][1]]], 16);
      for (let i = 0; i < 40; i++) { const a = i * 2.4, k = i % 5, t = chance(i, 2), r = at[k][0] + (at[k + 1][0] - at[k][0]) * t, y = at[k][1] + (at[k + 1][1] - at[k][1]) * t; m.at(0.8 + 0.4 * chance(i, 4)).beam([r * Math.cos(a), y + 0.8, r * Math.sin(a)], [(r + 0.25) * Math.cos(a + 0.05), y - 0.5, (r + 0.25) * Math.sin(a + 0.05)], 0.16, 0.16, false); }
      m.at(0.5).lathe([[0.16, 12], [0.12, 14], [0, 14]], 5);
    },
    plain: (m) => m.at(0.95).lathe([[4.6, -0.5], [5.9, 4.5], [3.9, 9.3], [0, 13.5]], 8),
  },
  /** A ladder up to a door that is out of reach. It can be drawn up. Its head is at z = 0, 9 up. */
  'ladder-up': {
    size: [2.4, 10.5, 3.6], stretch: 1.3,
    fine: (m) => { const z = (y: number) => 3.5 - y * 0.34; for (const x of [-1, 1]) m.at(0.85).beam([x, 0, z(0)], [x, 10.3, z(10.3)], 0.26, 0.26, false); for (let i = 0; i < 9; i++) { const y = 0.9 + i * 1.05; m.at(1).beam([-1.15, y, z(y)], [1.15, y, z(y)], 0.18, 0.18, false); } },
    plain: (m) => { const z = (y: number) => 3.5 - y * 0.34; for (const x of [-1, 1]) m.at(0.85).beam([x, 0, z(0)], [x, 10.3, z(10.3)], 0.26, 0.26, false); for (let i = 0; i < 5; i++) { const y = 0.9 + i * 2.1; m.at(1).beam([-1.1, y, z(y)], [1.1, y, z(y)], 0.18, 0.18, false); } },
  },
  /** An iron basket for a fire. */
  brazier: {
    size: [3, 4.2, 3], stretch: 1.6,
    fine: (m) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28319, c = Math.cos(a), s = Math.sin(a); m.at(0.95).beam([c * 0.6, 2, s * 0.6], [c * 1.45, 4.2, s * 1.45], 0.14); if (i % 3 === 0) m.beam([c * 1.3, 0, s * 1.3], [c * 0.3, 2.1, s * 0.3], 0.16); } for (const [y, r] of [[2.1, 0.66], [3.1, 1.05], [4.05, 1.42]]) m.at(1.1).lathe([[r - 0.06, y], [r + 0.06, y], [r + 0.06, y + 0.15], [r - 0.06, y + 0.15]], 10); m.at(0.45).lathe([[0, 2.15], [0.95, 2.9], [0, 3.3]], 7); },
    plain: (m) => { for (let i = 0; i < 3; i++) { const a = (i * 3 * 6.28319) / 8; m.at(0.9).beam([1.3 * Math.cos(a), 0, 1.3 * Math.sin(a)], [0.3 * Math.cos(a), 2.1, 0.3 * Math.sin(a)], 0.2, 0.2, false); } m.at(0.9).lathe([[0.4, 2], [1.45, 4.2], [1.2, 4.2], [0, 3]], 7, [0.95, 1, 0.5]); },
  },
};
