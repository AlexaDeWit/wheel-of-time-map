// Parts that any culture may use: plain carpentry, and the things people leave about. Nothing here may say where it is.
// A part that gives a people its look belongs in that people's own folder.
import { EAVE, SAG, type Forms } from './format';
import { chance, type Model, type V } from './model';
import { fineFurniture } from './furniture/fine-parts';
import { furniture } from './furniture/parts';
import { banners } from './heraldry/banner';
import { fang } from './scrawl';
import { walls } from './walls';

const rope = (m: Model, a: [number, number, number], b: [number, number, number]) => m.at(0.5).beam(a, b, 0.07, 0.07, false);
/** It meets the underside of the roof that Raise.roof() lays: see EAVE and SAG there. */
const gable = (m: Model) => { const y = 1 + SAG - (1 + SAG) / EAVE - SAG; m.quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, y, 0], [-0.5, y, 0]).tri([-0.5, y, 0], [0.5, y, 0], [0, 1, 0]); };
/** What holds up the roof of the well: two posts as high as the ridge, the beam along it, and at each post a pair of rafters on a tie. */
function wellFrame(m: Model, rich: boolean) {
  for (const x of [-2.3, 2.3]) {
    m.at(0.55).box(x - 0.2, 2.9, -0.2, x + 0.2, 8.75, 0.2, rich ? 'b' : 'tb');
    for (const s of [-1, 1]) m.at(0.5).beam([x, 6.95, s * 2.4], [x, 8.8, s * 0.1], 0.2, 0.22, rich);
    if (rich) m.at(0.58).beam([x, 7.2, -2], [x, 7.2, 2], 0.26, 0.3);
  }
  m.at(0.5).beam([-2.95, 8.78, 0], [2.95, 8.78, 0], 0.24, 0.2, rich);
}
/** A broken wall: faces with a few stones out of true, and a top that goes up and down. Bays meet at 0.75 of their height. */
function wreck(m: Model, rich: boolean) {
  const n = rich ? 8 : 4, at = (k: number) => (k <= 0 || k >= 8 ? 6.75 : 9 * (0.5 + 0.5 * chance(k, 90)))
    , top = (i: number) => { const k = (i * 8) / n; return k % 2 ? (at(k - 1) + at(k + 1)) / 2 + 1.3 * (chance(k, 91) - 0.5) : at(k); }, X = (i: number) => -4 + (8 * i) / n, t = 1.1;
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1), ya = top(i), yb = top(i + 1);
    for (const s of [1, -1]) m.at(0.95).quad([s > 0 ? a : b, -1, s * t], [s > 0 ? b : a, -1, s * t], [s > 0 ? b : a, s > 0 ? yb : ya, s * t], [s > 0 ? a : b, s > 0 ? ya : yb, s * t]);
    m.at(1.06).quad([a, ya, t], [b, yb, t], [b, yb, -t], [a, ya, -t]);
  }
  for (const s of [1, -1]) m.at(0.85).quad([s * 4, -1, s * t], [s * 4, -1, -s * t], [s * 4, 6.75, -s * t], [s * 4, 6.75, s * t]);
  if (!rich) return;
  for (const s of [1, -1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { // stones that still show their faces
    const w = 8 / 6, x = -4 + (i + 0.5 + (j % 2 ? 0.25 : -0.1)) * w, y = 0.2 + j * 1.3, o = t + 0.06 + 0.14 * chance(i + s, j + 95), r = w * 0.44;
    if (x - r < -4 || x + r > 4 || y + 1.1 > Math.min(top(Math.floor(((x - r + 4) / 8) * n)), top(Math.ceil(((x + r + 4) / 8) * n))) || chance(i, j + 97 + s) < 0.15) continue;
    m.at(0.92 + 0.2 * chance(j, i + 98));
    const q = (u: number, v: number, z: number): V => [s * u, v, s * z], k = s * x;
    m.quad(q(k - r, y, o), q(k + r, y, o), q(k + r, y + 1.1, o), q(k - r, y + 1.1, o)).at(0.7).quad(q(k - r, y, t), q(k + r, y, t), q(k + r, y, o), q(k - r, y, o)).quad(q(k - r, y + 1.1, o), q(k + r, y + 1.1, o), q(k + r, y + 1.1, t), q(k - r, y + 1.1, t));
  }
}
/** Both ends of a bay of dry-stone wall, `low` and `high` from its middle at the foot and the top, so that it is solid where it stops. */
const wallEnds = (m: Model, top: number, low: number, high: number) => { for (const s of [1, -1]) m.at(0.85).quad([s * 4, -1, s * low], [s * 4, -1, -s * low], [s * 4, top, -s * high], [s * 4, top, s * high]); return m; };
/** Roots from the top of a wall 9 ft high, down over its faces and out along the ground. */
function grip(m: Model, rich: boolean) {
  const n = rich ? 8 : 6, steps = rich ? 6 : 2;
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const end = -4.4 + (8.8 * (i + 0.5)) / n, pts: V[] = [[end * 0.15, 9.2, 0]], thick = 0.35 + 0.45 * chance(i, 110 + s) ** 2;
    for (let k = 0; k <= steps; k++) { const t = k / steps; pts.push([end * (0.25 + 0.6 * t ** 0.7) + (rich ? 0.5 * (chance(i * 7 + k, 111 + s) - 0.5) : 0), 9 - 9 * t, s * (1.3 + 0.15 * Math.sin(k + i))]); }
    pts.push([end * 1.02, -0.3, s * (2.4 + 0.6 * chance(i, 112))]);
    if (!rich) pts.splice(1, 1);
    for (let k = 1; k < pts.length; k++) if (!rich) { const [a, b] = [pts[k - 1], pts[k]], w = thick / 2, e = s * w; m.at(0.97).quad([a[0] - e, a[1], a[2] + e], [b[0] - e, b[1], b[2] + e], [b[0] + e, b[1], b[2] + e], [a[0] + e, a[1], a[2] + e]); } else m.at(0.85 + 0.25 * chance(i, 113 + s)).beam(pts[k - 1], pts[k], thick * (k < 2 ? 1.3 : 1), thick * (k < 2 ? 1.3 : 1), false);
  }
}
/** A wall that wind and sand have worked on: rounded above, eaten away near the ground, its softer courses cut back. Bays meet as those of wreck() do. */
function scoured(m: Model, rich: boolean) {
  const n = rich ? 8 : 4, X = (i: number) => -4 + (8 * i) / n, top = (i: number) => [6.75, 7.5, 8.6, 8.9, 8.2, 6.6, 5.3, 5.6, 6.75][(i * 8) / n]
    , rows: readonly (readonly [number, number])[] = rich ? [[-1 / 7, 1.1], [0.02, 1.06], [0.07, 0.8], [0.2, 0.84], [0.25, 1.04], [0.56, 1], [0.59, 0.9], [0.68, 0.9], [0.72, 0.96], [0.93, 0.84], [1, 0.5]] : [[-1 / 7, 1.08], [0.1, 0.84], [0.26, 1.02], [0.92, 0.88], [1, 0.5]];
  const p = (i: number, k: number, s: number): V => [X(i), k ? rows[k][0] * top(i) : -1, s * rows[k][1]];
  for (let k = 1; k < rows.length; k++) {
    m.at(rows[k][1] < 0.91 && k < rows.length - 2 ? 0.84 : k > rows.length - 3 ? 1.06 : 0.95);
    for (let i = 0; i < n; i++) m.quad(p(i, k - 1, 1), p(i + 1, k - 1, 1), p(i + 1, k, 1), p(i, k, 1)).quad(p(i + 1, k - 1, -1), p(i, k - 1, -1), p(i, k, -1), p(i + 1, k, -1));
    m.at(0.85).quad(p(n, k - 1, 1), p(n, k - 1, -1), p(n, k, -1), p(n, k, 1)).quad(p(0, k - 1, -1), p(0, k - 1, 1), p(0, k, 1), p(0, k, -1));
  }
  const last = rows.length - 1;
  for (let i = 0; i < n; i++) m.at(1.08).quad(p(i, last, 1), p(i + 1, last, 1), p(i + 1, last, -1), p(i, last, -1));
}
/** Sand against a wall at z = 0: highest in the middle, running out to nothing. */
function drift(m: Model, n: number, steps: number) {
  const p = (i: number, k: number): V => { const u = (i / n) * 2 - 1, t = k / steps, side = Math.max(0, 1 - u * u); return [5 * u, k === steps ? -0.25 : 3 * side ** 1.3 * (1 - t) ** 1.7 - 0.02, 5 * t * (0.35 + 0.65 * Math.sqrt(side))]; };
  for (let k = 0; k < steps; k++) for (let i = 0; i < n; i++) m.at(1).quad(p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), p(i, k));
  for (let i = 0; i < n; i++) { const a = p(i, 0), b = p(i + 1, 0); m.at(0.9).quad([b[0], -0.25, 0], [a[0], -0.25, 0], a, b); } // for where no wall is left behind it
}
/** A heap the wind made: a long slope up, a crest, and a short steep side. */
function dune(m: Model, n: number, steps: number) {
  const p = (i: number, k: number): V => { const a = (i / n) * 6.28319, r = 1 - k / steps; return [5 * r * Math.cos(a) + 1.6 * (1 - r), k ? 2 * (1 - r) ** 1.3 : -0.2, 4 * r * Math.sin(a)]; };
  for (let k = 0; k < steps; k++) for (let i = 0; i < n; i++) m.at(Math.cos(((i + 0.5) / n) * 6.28319) > 0.3 ? 0.86 : 1.03).quad(p(i + 1, k), p(i, k), p(i, k + 1), p(i + 1, k + 1));
}
/** A dry bush: stiff stems from one root, with a few leaves near their ends. */
function scrub(m: Model) {
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, out = 0.7 + 1.5 * chance(i, 120), y = 1.2 + 1.7 * chance(i, 121) * (1 - out / 4), c = Math.cos(a), s = Math.sin(a), k: V = [out * 0.45 * c, y * 0.62, out * 0.45 * s], e: V = [out * c, y, out * s];
    m.at(0.6).beam([0.1 * c, -0.2, 0.1 * s], k, 0.12, 0.12, false).beam(k, e, 0.07, 0.07, false);
    for (let j = 0; j < 4; j++) { const t = 0.45 + 0.18 * j, q = [0, 1, 2].map((v) => k[v] + (e[v] - k[v]) * t) as unknown as V, b = a + j * 2, r = 0.3, u: V = [q[0] + r * Math.cos(b), q[1] + 0.22, q[2] + r * Math.sin(b)], w: V = [q[0] + r * Math.cos(b + 1.1), q[1] + 0.05, q[2] + r * Math.sin(b + 1.1)]; m.at(0.95 + 0.25 * chance(i, j + 122)).tri(q, u, w).tri(q, w, u); }
  }
}
const worn = (m: Model) => { const n = 22, p = (i: number): V => { const a = ((i % n) / n) * 6.28319, r = 5 * (0.9 + 0.1 * Math.sin(a * 3 + 1) * Math.sin(a * 5)) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.75; return [r * Math.cos(a), 0.1, r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.tri([0, 0.1, 0], p(i + 1), p(i)); };
/** Staves, hoops and a head. */
const cask = (m: Model, sides: number) => {
  m.lathe([[0.82, 0], [1, 0.75], [1.05, 1.5], [1, 2.25], [0.82, 3], [0.76, 3], [0.76, 2.9], [0, 2.9]], sides, [0.9, 1, 1, 0.9, 0.7, 0.5, 1.15]);
  for (const [y, r] of [[0.35, 0.93], [0.95, 1.05], [2, 1.05], [2.6, 0.93]]) m.lathe([[r, y], [r + 0.05, y], [r + 0.05, y + 0.14], [r, y + 0.14]], sides, [0.45, 0.45, 0.45]);
};

export const common: Forms = {
  ...walls, ...banners, ...furniture, ...fineFurniture,
  /** A box with an underside, for what hangs over the ground. Any size. */
  box: { size: [1, 1, 1], stretch: Infinity, fine: (m) => m.box(-0.5, 0, -0.5, 0.5, 1, 0.5), plain: (m) => m.box(-0.5, 0, -0.5, 0.5, 1, 0.5) },
  /** The piece of wall under the end of a roof, as wide as the walls are deep and as high as the roof rises. Use `gables()`. */
  'gable-wall': { size: [1, 1, 1], stretch: Infinity, fine: gable, plain: gable },

  /** Ground that feet and hooves have worn bare, with an uneven edge. */
  yard: { size: [10, 0.1, 10], stretch: Infinity, fine: (m) => worn(m), plain: (m) => worn(m) },
  /** The Dragon's Fang, scrawled with a burnt stick: a teardrop on its point. See scrawl.ts. */
  'dragons-fang': { size: [2, 3, 0.03], stretch: 1.6, keep: 0.12, fine: (m) => fang(m, true), plain: (m) => fang(m, false) },
  /** A framed board hanging edge on from an arm, so that it reads along the street. Its middle is at (0, 1.75, 2.6).
   *  `signs()` in format.ts hangs it, with its arm and what it shows. */
  sign: {
    size: [0.3, 3.4, 4.4], stretch: 1.25,
    fine: (m) => {
      m.at(1).box(-0.07, 0.5, 1.15, 0.07, 3, 4.05).at(0.5);
      for (const y of [0.4, 2.98]) m.box(-0.12, y, 1.02, 0.12, y + 0.17, 4.18);
      for (const z of [1.02, 4.02]) m.box(-0.12, 0.57, z, 0.12, 2.98, z + 0.16, 'tb');
      m.beam([0, 3.15, 1.1], [0, 3.42, 2.6], 0.13, 0.2).beam([0, 3.42, 2.6], [0, 3.15, 4.1], 0.13, 0.2);
    },
    plain: (m) => m.at(0.95).box(-0.1, 0.4, 1.02, 0.1, 3.15, 4.18),
  },
  'sign-arm': {
    size: [0.32, 4.2, 4.4], stretch: 1.25,
    fine: (m) => {
      m.box(-0.16, 2.6, 0, 0.16, 4.2, 0.12, 'k').beam([0, 3.75, 0], [0, 3.75, 4.3], 0.16).beam([0, 2.75, 0.1], [0, 3.3, 0.75], 0.11).beam([0, 3.3, 0.75], [0, 3.7, 1.7], 0.11);
      m.lathe([[0, 3.58], [0.12, 3.68], [0.12, 3.82], [0, 3.95]], 6, undefined, 0, 4.3);
      for (const z of [1.5, 3.7]) rope(m, [0, 3.7, z], [0, 3.1, z]);
    },
    plain: (m) => m.beam([0, 3.75, 0], [0, 3.75, 4.3], 0.16).beam([0, 2.75, 0.1], [0, 3.6, 1.5], 0.11),
  },
  /** A square lamp on an iron arm, with its light apart: see lamplight. */
  lantern: {
    size: [0.7, 1.9, 1.5], stretch: 1.3,
    fine: (m) => {
      m.at(0.5).slab(-0.12, 0.7, -0.35, 0.12, 1.6, 0.08).beam([0, 1.45, 0], [0, 1.45, 1.1], 0.1).beam([0, 0.85, 0.05], [0, 1.4, 0.7], 0.08);
      m.box(-0.3, 0, 0.7, 0.3, 0.08, 1.3).lathe([[0.45, 1], [0.1, 1.3], [0, 1.4]], 4, undefined, 0, 1);
      for (const x of [-0.27, 0.27]) for (const z of [0.73, 1.27]) m.beam([x, 0.05, z], [x, 1.02, z], 0.06);
    },
    plain: (m) => m.at(0.5).slab(-0.12, 0.7, -0.35, 0.12, 1.6, 0.08).beam([0, 1.45, 0], [0, 1.45, 1.1], 0.1).box(-0.3, 0, 0.7, 0.3, 1.2, 1.3),
  },
  lamplight: { size: [0.42, 0.8, 0.42], stretch: 1.5, fine: (m) => m.lathe([[0.2, 0], [0.21, 0.6], [0, 0.8]], 6), plain: (m) => m.lathe([[0.2, 0], [0.21, 0.6], [0, 0.8]], 4) },

  /** Two stone steps up to a door, worn in the middle. */
  steps: {
    size: [5, 1.2, 2.4],
    fine: (m) => { for (const [x, y, z] of [[2.5, 0.6, 2.4], [2.2, 1.2, 1.2]]) m.at(0.95).slab(-x, -1, 0, x, y - 0.1, z).at(1.06).slab(-x - 0.08, y - 0.1, 0, x + 0.08, y, z + 0.1).at(0.9).quad([-x * 0.4, y + 0.01, z * 0.5], [-x * 0.3, y + 0.01, z], [x * 0.35, y + 0.01, z], [x * 0.4, y + 0.01, z * 0.5]); },
    plain: (m) => { for (const [x, y, z] of [[2.5, 0.6, 2.4], [2.2, 1.2, 1.2]]) m.slab(-x, -1, 0, x, y, z); },
  },
  bench: {
    size: [6, 1.6, 1.3], stretch: [1.6, 1.15, 1.2],
    fine: (m) => {
      for (const z of [-0.45, 0, 0.45]) m.at(z ? 1 : 0.9).box(-3, 1.4, z - 0.2, 3, 1.6, z + 0.2);
      for (const x of [-2.3, 2.3]) m.at(0.75).box(x - 0.13, 0, -0.5, x + 0.13, 1.4, 0.5, 't').beam([x, 1.3, 0], [x * 0.55, 0.7, 0], 0.16);
      m.at(0.7).box(-2.2, 0.55, -0.1, 2.2, 0.8, 0.1);
    },
    plain: (m) => { m.box(-3, 1.4, -0.65, 3, 1.6, 0.65); for (const x of [-2.3, 2.3]) m.at(0.75).box(x - 0.13, 0, -0.5, x + 0.13, 1.4, 0.5, 'tb'); },
  },
  table: {
    size: [7, 2.5, 3], stretch: [1.4, 1.15, 1.3],
    fine: (m) => {
      for (let i = 0; i < 5; i++) m.at(0.92 + 0.16 * chance(i, 4)).box(-3.5, 2.32, -1.5 + i * 0.6 + 0.02, 3.5, 2.5, -0.9 + i * 0.6 - 0.02);
      for (const x of [-2.6, 2.6]) m.at(0.75).beam([x, 0, -1.2], [x, 2.35, 0.5], 0.24, 0.24).beam([x, 0, 1.2], [x, 2.35, -0.5], 0.24, 0.24);
      m.beam([-2.6, 1.3, 0], [2.6, 1.3, 0], 0.25, 0.2);
    },
    plain: (m) => { m.box(-3.5, 2.32, -1.5, 3.5, 2.5, 1.5); for (const x of [-2.6, 2.6]) m.at(0.75).box(x - 0.12, 0, -0.9, x + 0.12, 2.32, 0.9, 'tb'); },
  },
  barrel: { size: [2.2, 3, 2.2], stretch: 1.3, fine: (m) => cask(m, 12), plain: (m) => m.lathe([[0.82, 0], [1.05, 1.5], [0.82, 2.95], [0, 2.95]], 7, [0.92, 0.88, 1.05]) },
  /** A rail on two posts, to tie horses to. */
  hitchrail: {
    size: [9, 3.6, 0.6], stretch: [1.5, 1.15, 1.2],
    fine: (m) => {
      for (const x of [-3.9, 3.9]) m.at(0.85).box(x - 0.26, -1, -0.26, x + 0.26, 3.5, 0.26, 'b').at(1.05).lathe([[0.36, 3.5], [0, 3.75]], 4, undefined, x, 0);
      m.at(1).beam([-4.5, 2.9, 0], [4.5, 2.95, 0], 0.32, 0.3);
      for (const x of [-1.7, 1.2]) m.at(0.5).beam([x, 2.85, 0.16], [x, 2.25, 0.16], 0.06).lathe([[0.14, 2.2], [0.2, 2.2], [0.2, 2.35], [0.14, 2.35]], 6, undefined, x, 0.33);
    },
    plain: (m) => { for (const x of [-3.9, 3.9]) m.at(0.85).box(x - 0.26, -1, -0.26, x + 0.26, 3.6, 0.26, 'b'); m.at(1).beam([-4.5, 2.9, 0], [4.5, 2.95, 0], 0.32, 0.3); },
  },
  /** A long stone trough with water in it. */
  trough: {
    size: [7, 1.9, 2.4], stretch: [1.4, 1.2, 1.2],
    fine: (m) => {
      for (const s of [-1, 1]) m.at(1).box(-3.5, -0.8, s > 0 ? 0.85 : -1.2, 3.5, 1.9, s > 0 ? 1.2 : -0.85, 'b').at(0.94).box(s > 0 ? 3.1 : -3.5, -0.8, -0.85, s > 0 ? 3.5 : -3.1, 1.9, 0.85, 'bfk');
      m.at(0.5).quad([-3.1, 1.55, 0.85], [3.1, 1.55, 0.85], [3.1, 1.55, -0.85], [-3.1, 1.55, -0.85]);
    },
    plain: (m) => m.box(-3.5, -0.8, -1.2, 3.5, 1.7, 1.2, 'bt').at(1).box(-3.5, 1.7, -1.2, 3.5, 1.9, 1.2, 'bt').at(0.62).quad([-3.5, 1.8, 1.2], [3.5, 1.8, 1.2], [3.5, 1.8, -1.2], [-3.5, 1.8, -1.2]),
  },
  /** Split logs stacked against a wall, their ends out. */
  firewood: {
    size: [8, 5, 1.8], stretch: [1.6, 1.5, 1.2],
    fine: (m) => {
      m.at(0.5).box(-3.9, 0, 0, 3.9, 4.6, 1.3, 'b');
      for (let j = 0; j < 9; j++) for (let i = 0; i < 14; i++) {
        const x = -3.9 + (i + (j % 2 ? 0.75 : 0.25)) * 0.555, y = 0.3 + j * 0.53, r = 0.27 + 0.05 * chance(i, j), z = 1.45 + 0.3 * chance(j, i);
        if (x > 3.85) continue;
        m.at(1.2 + 0.25 * chance(i + 3, j));
        const sides = chance(i, j + 9) < 0.5 ? 3 : 5, a = chance(j, i + 5) * 6, p = (k: number, d: number): [number, number, number] => [x + r * 1.1 * Math.cos(a + (k / sides) * 6.2832), y + r * 1.1 * Math.sin(a + (k / sides) * 6.2832), d];
        for (let k = 0; k < sides; k++) { m.at(1.25).tri([x, y, z], p(k, z), p(k + 1, z)).at(0.7).quad(p(k, 1.25), p(k + 1, 1.25), p(k + 1, z), p(k, z)); }
      }
    },
    plain: (m) => m.at(0.84).box(-3.95, 0, 0, 3.95, 4.9, 1.6, 'b'),
  },
  /** A round well with a little roof over its winch. */
  well: {
    size: [6, 9, 6], stretch: 1.2,
    fine: (m) => {
      for (let k = 0; k < 4; k++) m.at(k % 2 ? 1.05 : 0.92).lathe([[2.5 + 0.06 * (k % 2), -0.8 + k * 0.85], [2.5 + 0.06 * (k % 2), 0.05 + k * 0.85]], 12);
      m.at(1.1).lathe([[2.5, 2.6], [2.7, 2.6], [2.7, 2.95], [1.9, 2.95], [1.9, 1.2], [0, 1.2]], 12, [0.9, 1.1, 1.15, 0.5, 0.3]);
      wellFrame(m, true);
      m.at(0.6).beam([-2.9, 5.2, 0], [2.6, 5.2, 0], 0.45).beam([-2.9, 5.2, 0], [-2.9, 4.5, 0.5], 0.14);
      rope(m, [0.3, 5, 0.1], [0.3, 3.8, 0.1]); for (const s of [-1, 1]) m.at(0.5).beam([0.3, 3.82, 0.1], [0.3 + s * 0.38, 3.36, 0.1], 0.05); m.at(0.5).lathe([[0.3, 2.7], [0.42, 3.4], [0.36, 3.4], [0.3, 2.9], [0, 2.9]], 8, undefined, 0.3, 0.1);
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { // courses of boards, each lying on the one below it
        const on = (x: number, v: number, out: number): V => [s * x, 7 + v * 0.5 + 0.78 * out, s * (2.5 - v * 0.62 + 0.63 * out)], lo = k ? k - 0.15 : 0, rest = k ? 0.14 : 0, t = 0.14;
        const q = (x: number) => [on(x, lo, rest), on(x, k + 1, 0), on(x, k + 1, t), on(x, lo, rest + t)], [l, r] = [q(-3), q(3)];
        m.at(0.62 + 0.07 * k).quad(l[3], r[3], r[2], l[2]).at(0.45).quad(l[1], r[1], r[0], l[0]).at(0.55).quad(l[0], r[0], r[3], l[3]).quad(r[0], r[1], r[2], r[3]).quad(l[3], l[2], l[1], l[0]);
      }
      m.at(0.7).beam([-3.05, 9.1, 0], [3.05, 9.1, 0], 0.16, 0.5); // the board over the ridge
    },
    plain: (m) => {
      m.lathe([[2.55, -0.8], [2.65, 2.95], [1.9, 2.95], [1.9, 1.2], [0, 1.2]], 6, [1, 1.1, 0.5, 0.3]);
      wellFrame(m, false);
      m.at(0.6).beam([-2.9, 5.2, 0], [2.6, 5.2, 0], 0.45).at(0.72).quad([-3, 7, 2.5], [3, 7, 2.5], [3, 9, 0], [-3, 9, 0]).quad([3, 7, -2.5], [-3, 7, -2.5], [-3, 9, 0], [3, 9, 0]).at(0.5).quad([3, 9, 0], [3, 7, 2.5], [-3, 7, 2.5], [-3, 9, 0]).quad([-3, 9, 0], [-3, 7, -2.5], [3, 7, -2.5], [3, 9, 0]);
    },
  },
  /** A bay of split-rail fence. */
  fence: {
    size: [9, 3.8, 0.5], stretch: [1.3, 1.2, 1.2],
    fine: (m) => { m.at(0.85).box(-4.6, -1, -0.22, -4.2, 3.8, 0.22, 'b'); for (let k = 0; k < 3; k++) m.at(0.95 + 0.06 * k).beam([-4.5, 0.9 + k * 1.15, 0.05 * (k - 1)], [4.5, 1 + k * 1.1 + 0.1 * chance(k, 2), 0.05 * (1 - k)], 0.36, 0.2); },
    plain: (m) => { m.at(0.85).box(-4.6, -1, -0.22, -4.2, 3.8, 0.22, 'b'); for (let k = 0; k < 3; k++) m.at(1).quad([-4.5, 0.75 + k * 1.15, 0], [4.5, 0.75 + k * 1.15, 0], [4.5, 1.1 + k * 1.15, 0], [-4.5, 1.1 + k * 1.15, 0]).quad([4.5, 0.75 + k * 1.15, 0], [-4.5, 0.75 + k * 1.15, 0], [-4.5, 1.1 + k * 1.15, 0], [4.5, 1.1 + k * 1.15, 0]); },
  },
  /** A bay of dry-stone wall, both faces. */
  'stone-wall': {
    size: [8, 4.2, 2], stretch: [1.35, 1.3, 1.3],
    fine: (m) => {
      const z = (y: number) => 1 - y * 0.1;
      for (const s of [1, -1]) {
        const put = (x: number, y: number, o: number): [number, number, number] => [s * x, y, s * (z(y) + o)];
        m.at(0.62).quad(put(-4, -1, -0.12), put(4, -1, -0.12), put(4, 3.7, -0.12), put(-4, 3.7, -0.12));
        let y = -0.3;
        for (let j = 0; j < 5; j++) {
          const h = 0.9 - j * 0.06, n = 5 + (j % 2);
          for (let i = 0; i < n; i++) {
            const wide = 8 / n, x = -4 + (i + 0.5) * wide, rx = wide * 0.47, ry = h * 0.45, o = 0.05 + 0.13 * chance(i, j * 3 + s), cy = y + h / 2;
            m.at(0.95 + 0.16 * chance(i + 7, j + s));
            const c = [put(x - rx, cy - ry, 0), put(x + rx, cy - ry * 0.9, 0), put(x + rx * 0.94, cy + ry, 0), put(x - rx * 0.95, cy + ry * 0.92, 0)], e = [put(x - rx * 0.8, cy - ry * 0.7, o), put(x + rx * 0.8, cy - ry * 0.66, o), put(x + rx * 0.76, cy + ry * 0.7, o), put(x - rx * 0.78, cy + ry * 0.66, o)];
            m.quad(e[0], e[1], e[2], e[3]); for (let k = 0; k < 4; k++) { const l = (k + 1) % 4; m.quad(c[k], c[l], e[l], e[k]); }
          }
          y += h;
        }
      }
      for (let i = 0; i < 9; i++) { const x = -4 + (i + 0.5) * (8 / 9); m.at(0.92 + 0.2 * chance(i, 31)).box(x - 0.4, 3.6, -0.68, x + 0.38, 4.1 + 0.25 * chance(i, 5), 0.68, 'b'); } // stones on edge along the top
      wallEnds(m, 3.7, 0.98, 0.51);
    },
    plain: (m) => wallEnds(m, 4.15, 1.1, 0.65).at(0.98).quad([-4, -1, 1.1], [4, -1, 1.1], [4, 4.15, 0.65], [-4, 4.15, 0.65]).quad([4, -1, -1.1], [-4, -1, -1.1], [-4, 4.15, -0.65], [4, 4.15, -0.65]).quad([-4, 4.15, 0.65], [4, 4.15, 0.65], [4, 4.15, -0.65], [-4, 4.15, -0.65]),
  },

  /** Where a dry-stone wall stops or turns: long stones laid crosswise by turns, a little proud of both its faces. */
  'wall-head': {
    size: [2.5, 4.5, 2.5], stretch: 1.3,
    fine: (m) => {
      for (let j = 0, y = -1; j < 6; j++) {
        const h = j ? 0.84 : 1, a = 1.22 - 0.04 * j - 0.1 * chance(j, 3), c = 1.06 - 0.04 * j, [x, z] = j % 2 ? [a, c] : [c, a];
        m.at(0.9 + 0.2 * chance(j, 11)).box(-x, y, -z, x, y + h - 0.03, z, 'b'); y += h;
      }
      m.at(1.08).box(-1.14, 4.17, -1.14, 1.14, 4.5, 1.14, 'b');
    },
    plain: (m) => m.at(0.98).box(-1.15, -1, -1.15, 1.15, 4.5, 1.15, 'b'),
  },

  // ---------- What time leaves, for ruin.ts ----------
  /** A bay of thick old wall, broken off along its top. Its middle is at z = 0. */
  'broken-wall': {
    size: [8, 9, 2.2], stretch: [1.4, 9, 1.5],
    fine: (m) => wreck(m, true), plain: (m) => wreck(m, false),
  },
  /** Fallen stone in a heap. */
  rubble: {
    size: [10, 3, 8], stretch: 2.5,
    fine: (m) => {
      m.at(0.7).lathe([[4.2, -0.5], [3, 0.9], [1.2, 1.7], [0, 1.9]], 9);
      for (let i = 0; i < 34; i++) {
        const r = 4.4 * Math.sqrt(chance(i, 1)), a = chance(i, 2) * 6.2832, k = 0.4 + 0.6 * chance(i, 3), x = r * Math.cos(a), z = r * Math.sin(a) * 0.85, y = 1.7 * (1 - r / 4.6) - 0.1, t = chance(i, 4) * 3;
        m.at(0.88 + 0.28 * chance(i, 5)).beam([x - k * Math.cos(t), y + 0.25 * k, z - k * Math.sin(t)], [x + k * Math.cos(t), y + 0.8 * k * chance(i, 6) + 0.3 * k, z + k * Math.sin(t)], k * 0.95, k * 1.3);
      }
    },
    plain: (m) => m.at(0.95).lathe([[4.6, -0.5], [3.6, 1], [1.5, 2], [0, 2.3]], 7),
  },
  /** Leaves climbing a wall, in sheets that lap over each other. */
  creeper: {
    size: [8, 9, 0.7], stretch: [1.6, 1.8, 1.5], plain: 'bare', keep: 3,
    fine: (m) => m.lined(() => {
      for (let j = 10; j >= 0; j--) for (let i = 0; i < 6; i++) { // each row laps over the one above it
        const x = -4 + (i + (j % 2 ? 0.75 : 0.25)) * 1.33, y = j * 0.78, high = 8.6 * (0.62 + 0.38 * Math.sin(x * 0.9 + 1.2) * Math.sin(x * 2.1));
        if (y > high || chance(i, j + 70) < 0.06) continue;
        const r = Math.min(0.95, 4 - Math.abs(x)) , z = 0.25 + 0.3 * chance(i, j + 80), low = Math.max(0, y - 0.3);
        m.at(0.72 + 0.5 * (y / 9) + 0.12 * chance(i, j)).quad([x - r, y + 0.55, z * 0.4], [x - r * 0.45, low, z], [x + r * 0.45, low, z], [x + r, y + 0.55, z * 0.4]).quad([x - r, y + 0.55, z * 0.4], [x + r, y + 0.55, z * 0.4], [x + r * 0.5, y + 1.25, 0.05], [x - r * 0.5, y + 1.25, 0.05]);
      }
    }),
  },
  /** The roots of a tree that stands on a wall, spilling down both its faces. y = 0 is the ground. */
  roots: {
    size: [9, 9, 6], stretch: [1.5, 9, 1.5],
    fine: (m) => grip(m, true), plain: (m) => m.lined((o) => grip(o, false)),
  },
  /** The same bay of wall as `broken-wall`, after centuries of wind and sand. */
  'worn-wall': { size: [8, 9, 2.2], stretch: [1.4, 9, 1.5], fine: (m) => scoured(m, true), plain: (m) => scoured(m, false) },
  /** Sand blown against a wall. */
  drift: { size: [10, 3, 5], stretch: 5, fine: (m) => drift(m, 14, 6), plain: (m) => drift(m, 6, 3) },
  /** Sand in the open, steep on the side away from the wind. */
  dune: { size: [10, 2, 8], stretch: 4, fine: (m) => dune(m, 18, 6), plain: (m) => dune(m, 9, 3) },
  scrub: { size: [5, 3, 5], stretch: 3, fine: scrub, plain: (m) => m.at(0.8).lathe([[0.2, 0], [1.3, 0.9], [1.9, 1.7], [1.1, 2.5], [0, 2.6]], 7, [0.6, 0.85, 1, 1]) },
};
