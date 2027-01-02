// What gives an Aiel hold its look: large clay bricks, narrow windows with a white curtain and no glass, roofs planted in
// small cells, and the rock that it all leans on. Rhuidean's parts are in rhuidean-parts.ts.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { walls } from '../walls';
import { parts as coast } from '../altaran/parts';
import { parts as ghealdan } from '../ghealdanin/parts';
import { parts as murandy } from '../murandian/parts';
import { parts as headland } from '../toman-head/parts';
import { palaces } from './palaces';
import { plaza } from './plaza';
import { rhuidean } from './rhuidean-parts';

const TAU = Math.PI * 2;
/** A leaf or a cloth, seen from both sides. */
const sheet = (m: Model, a: V, b: V, c: V, d: V, back = 0.85) => { const t = m.tone; return m.quad(a, b, c, d).at(t * back).quad(c, b, a, d).at(t); };
const both = (m: Model, a: V, b: V, c: V) => m.tri(a, b, c).tri(c, b, a);

/** Large bricks laid flat, here and there one that stands out. */
const bricks = (m: Model) => {
  const W = 12, H = 10, rows = 9, n = 5, one = H / rows, each = W / n;
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - (j % 2); i++) {
    if (chance(i * 5 + 2, j + 20) > 0.38) continue;
    const x = -W / 2 + (i + (j % 2) / 2) * each, o = 0.06 + 0.14 * chance(i, j + 21);
    m.at(0.94 + 0.14 * chance(i + 9, j)).slab(x + 0.07, j * one + 0.06, 0, x + each - 0.07, (j + 1) * one - 0.06, o);
  }
  for (let j = 1; j < rows; j++) m.at(0.76).quad([-W / 2, j * one - 0.05, 0.03], [W / 2, j * one - 0.05, 0.03], [W / 2, j * one + 0.05, 0.03], [-W / 2, j * one + 0.05, 0.03]);
};

// ---------- Roof gardens. A patch is 10 by 10, in cells of 2 ft ----------
const CELLS = 5;
const cells = (put: (x: number, z: number, i: number) => void, share = 1) => { for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const k = j * CELLS + i; if (chance(k, 40) < share) put(-4 + i * 2 + 0.5 * (chance(k, 41) - 0.5), -4 + j * 2 + 0.5 * (chance(k, 42) - 0.5), k); } };
const waffle = (m: Model) => {
  m.at(0.62).quad([-5, 0.12, 5], [5, 0.12, 5], [5, 0.12, -5], [-5, 0.12, -5]);
  for (let i = 0; i <= CELLS; i++) { const c = -5 + i * 2, a = Math.max(-5, c - 0.22), b = Math.min(5, c + 0.22); m.at(1.18).box(-5, 0, a, 5, 0.55, b, 'b').box(a, 0, -5, b, 0.57, 5, 'b'); }
};
/** A mound of leaves that stands for a patch from further off. */
const patch = (high: number, low: number, t: number) => (m: Model) => { const r = 4.4; m.at(t * 0.82); for (let q = 0; q < 4; q++) { const c = Math.round(Math.cos((q * TAU) / 4)), s = Math.round(Math.sin((q * TAU) / 4)), p = (u: number, y: number, o: number): V => [o * c + u * s, y, o * s - u * c]; m.quad(p(-4.8, low, 4.8), p(4.8, low, 4.8), p(r, high, r), p(-r, high, r)); } m.at(t * 1.05).quad([-r, high, r], [r, high, r], [r, high, -r], [-r, high, -r]); };
const squash = (m: Model) => cells((x, z, k) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + chance(k, i), r = 0.5 + 0.55 * chance(i, k + 3), y = 0.5 + 0.8 * chance(i, k), c = Math.cos(a), s = Math.sin(a), w = 0.5; m.at(0.85 + 0.35 * chance(k, i + 7)); sheet(m, [x + c * 0.2 - s * 0.1, 0.3, z + s * 0.2 + c * 0.1], [x + c * r + s * w, y, z + s * r - c * w], [x + c * (r + 0.6), y - 0.1, z + s * (r + 0.6)], [x + c * r - s * w, y, z + s * r + c * w]); } });
const bushes = (m: Model) => cells((x, z, k) => { const h = 1.6 + 0.9 * chance(k, 50); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + k, c = Math.cos(a), s = Math.sin(a), y = 0.3 + 0.25 * i; m.at(0.8 + 0.1 * i); sheet(m, [x, y, z], [x + c * 0.9 + s * 0.35, h * 0.72, z + s * 0.9 - c * 0.35], [x + c * 0.45, h, z + s * 0.45], [x + c * 0.9 - s * 0.35, h * 0.6, z + s * 0.9 + c * 0.35]); } });
const fruit = (m: Model, r: number, high: number) => cells((x, z, k) => { for (let i = 0; i < 2; i++) { const a = k * 2.3 + i * 2.6, px = x + 0.95 * Math.cos(a), pz = z + 0.95 * Math.sin(a), y = high * (0.4 + 0.5 * chance(k, i + 60)); m.at(0.95 + 0.2 * chance(i, k)).lathe([[0, y], [r, y + r * 0.8], [0, y + r * 1.7]], 4, undefined, px, pz); } }, 0.75);
/** Poles leaned together, with vines up them. */
const beans = (m: Model) => { for (const [x, z] of [[-2.5, -2.5], [2.5, -2.3], [-2.4, 2.5], [2.6, 2.4]]) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + x, c = Math.cos(a), s = Math.sin(a); m.at(0.7).beam([x + c * 1.9, 0, z + s * 1.9], [x - c * 0.25, 6.3, z - s * 0.25], 0.1, 0.1, false); for (let k = 0; k < 5; k++) { const t = (k + 0.3) / 5.6, r = 1.95 * (1 - t) + 0.1, y = 6.1 * t, w = 0.55 + 0.35 * chance(i, k); m.at(0.85 + 0.35 * t + 0.1 * chance(k, i)); sheet(m, [x + c * r + s * w, y, z + s * r - c * w], [x + c * (r + 0.25), y - 0.4, z + s * (r + 0.25)], [x + c * r - s * w, y + 0.2, z + s * r + c * w], [x + c * (r - 0.2), y + 1, z + s * (r - 0.2)]); } } };
const beansFar = (m: Model) => { for (const [x, z] of [[-2.5, -2.5], [2.5, -2.3], [-2.4, 2.5], [2.6, 2.4]]) m.at(1).lathe([[2.3, 0], [0.5, 6], [0, 6.3]], 6, undefined, x, z); };
const zemai = (m: Model) => cells((x, z, k) => { const h = 5.4 + 1.1 * chance(k, 51); m.at(0.85).beam([x, 0, z], [x, h, z], 0.12, 0.12, false); for (let i = 0; i < 6; i++) { const a = i * 2.4 + k, c = Math.cos(a), s = Math.sin(a), y = 0.8 + i * 0.75, w = 0.16; m.at(0.85 + 0.07 * i); for (const [r0, y0, r1, y1] of [[0, 0, 0.75, 0.75], [0.75, 0.75, 1.5, 0.25]]) sheet(m, [x + c * r0 + s * w, y + y0, z + s * r0 - c * w], [x + c * r1 + s * w, y + y1, z + s * r1 - c * w], [x + c * r1 - s * w, y + y1, z + s * r1 + c * w], [x + c * r0 - s * w, y + y0, z + s * r0 + c * w]); } });
/** Ears on the stalks, with their tassels, where zemai() has put those. */
const ears = (m: Model) => cells((x, z, k) => { const h = 5.4 + 1.1 * chance(k, 51), a = k * 1.7; m.at(1.05).lathe([[0, 3], [0.2, 3.3], [0, 4.3]], 3, undefined, x + 0.25 * Math.cos(a), z + 0.25 * Math.sin(a)); for (let i = 0; i < 3; i++) { const b = (i / 3) * TAU + k, c = Math.cos(b), s = Math.sin(b); m.at(1.1); both(m, [x - s * 0.05, h - 0.1, z + c * 0.05], [x + s * 0.05, h - 0.1, z - c * 0.05], [x + c * 0.5, h + 0.8, z + s * 0.5]); } });

// ---------- Rock ----------
/** How far the rock stands out at a height, both 0 to 1: beds of stone, some worn back. */
const bed = (v: number, rows: number) => 0.5 + 0.5 * chance(Math.min(rows - 1, Math.floor(v * rows + 1e-6)), 120);
const CW = 50, CH = 60, CD = 10, BEDS = 12;
/** A bay of cliff, in upright blocks that stand out more or less. Its edges depend on the height alone, so bays meet. */
function cliff(m: Model, cols: number, step: number) {
  const out = (i: number, j: number) => { const t = (i + 0.5) / cols, k = Math.floor(t * 20 * 0.5), calm = i === 0 || i === cols - 1 ? 0 : 1; return 2 + (CD - 2) * Math.min(1, Math.max(0, bed((j + 0.5) / BEDS, BEDS) * 0.72 + 0.04 + calm * (0.3 * (chance(k, 125) - 0.4) + 0.12 * (chance(k, 126 + (j >> 2)) - 0.5)))); };
  const X = (i: number) => -CW / 2 + (CW * i) / cols, Y = (j: number) => (j ? (j / BEDS) * CH : -2);
  for (let j = 0; j < BEDS; j += step) for (let i = 0; i < cols; i++) {
    const a = out(i, j), y0 = Y(j), y1 = Y(j + step), x0 = X(i), x1 = X(i + 1), c = j + step < BEDS ? out(i, j + step) : 0;
    m.at(0.86 + 0.24 * chance(j, 121) + (step === 1 ? 0.07 * (chance(i, j + 122) - 0.5) : 0)).quad([x0, y0, a], [x1, y0, a], [x1, y1, a], [x0, y1, a]);
    if (c < a) m.at(1.14).quad([x0, y1, a], [x1, y1, a], [x1, y1, c], [x0, y1, c]); else if (c > a) m.at(0.6).quad([x0, y1, a], [x1, y1, a], [x1, y1, c], [x0, y1, c]);
    const d = i + 1 < cols ? out(i + 1, j) : 0;
    if (d !== a) m.at(0.8).quad([x1, y0, a], [x1, y0, d], [x1, y1, d], [x1, y1, a]);
    if (!i) m.at(0.8).quad([x0, y0, 0], [x0, y0, a], [x0, y1, a], [x0, y1, 0]);
  }
}
const BW = 120, BH = 150, BD = 90;
/** A whole butte: sheer sides in beds, a flat top, a slope of fallen stone at its foot. */
function butte(m: Model, n: number, rows: number, by: number) {
  const r = (i: number, j: number): [number, number] => {
    const a = ((i % n) / n) * TAU, c = Math.cos(a), s = Math.sin(a), sq = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2, v = (j + 0.5) / rows;
    const k = Math.min(1, (0.86 + 0.1 * bed(v, rows) + 0.014 * Math.sin(a * 5 + j * 0.15) + 0.005 * Math.sin(a * 13 + 2)) * (1 - 0.1 * v)) * (j === 0 ? 1.02 : 1);
    return [Math.max(-1, Math.min(1, c * sq * k)) * (BW / 2), Math.max(-1, Math.min(1, s * sq * k)) * (BD / 2)];
  };
  const Y = (j: number) => (j ? (j / rows) ** 0.85 * BH : -4);
  for (let j = 0; j < rows; j += by) for (let i = 0; i < n; i++) {
    const [ax, az] = r(i, j), [bx, bz] = r(i + 1, j), y0 = Y(j), y1 = Y(Math.min(rows, j + by));
    m.at(0.86 + 0.24 * chance(j, 123) + (by === 1 ? 0.06 * (chance(i, j + 124) - 0.5) : 0)).quad([bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz]);
    if (j + by < rows) { const [cx, cz] = r(i, j + by), [dx, dz] = r(i + 1, j + by), ledge = Math.hypot(cx, cz) < Math.hypot(ax, az); m.at(ledge ? 1.14 : 0.62).quad([bx, y1, bz], [ax, y1, az], [cx, y1, cz], [dx, y1, dz]); }
    else m.at(1.1).tri([0, y1, 0], [bx, y1, bz], [ax, y1, az]);
  }
}
function boulder(m: Model, n: number) {
  const ring = [[1, 0], [1.04, 0.3], [0.93, 0.8], [0.74, 1]], p = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, w = 0.86 + 0.09 * Math.sin(a * 2 + 0.6) + 0.06 * Math.sin(a * 5 + k * 0.7); return [6 * ring[k][0] * w * Math.cos(a), k ? 6 * ring[k][1] : -1.5, 4.5 * ring[k][0] * w * Math.sin(a)]; };
  for (let k = 1; k < 4; k++) for (let i = 0; i < n; i++) m.at(0.86 + 0.08 * k + (n > 8 ? 0.05 * chance(i, k) : 0.02)).quad(p(k - 1, i + 1), p(k - 1, i), p(k, i), p(k, i + 1));
  for (let i = 0; i < n; i++) m.at(1.15).tri([0, 6, 0], p(3, i + 1), p(3, i));
}
/** Steps cut in the rock, rising away from the street. The cheeks are rough. */
const carved = (m: Model, n: number) => { for (let i = 0; i < n; i++) { const y0 = (i * 13) / n, y1 = ((i + 1) * 13) / n, z = 6.5 - (i * 13) / n, e = 13 / n; m.at(0.72).quad([-2.5, i ? y0 : -1, z], [2.5, i ? y0 : -1, z], [2.5, y1, z], [-2.5, y1, z]).at(1.14).quad([-2.5, y1, z], [2.5, y1, z], [2.5, y1, z - e], [-2.5, y1, z - e]); for (const s of [1, -1]) { const a: V = [2.5 * s, -1, z], b: V = [2.5 * s, -1, z - e], c: V = [2.5 * s, y1, z - e], d: V = [2.5 * s, y1, z]; m.at(0.85); if (s > 0) m.quad(a, b, c, d); else m.quad(c, b, a, d); } } };
const flags = (m: Model) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const w = 2.5, x = -5 + i * w + (j ? 0 : 0), a = 0.14 * chance(i, j + 130), b = 0.14 * chance(i, j + 131); m.at(0.9 + 0.2 * chance(i, j + 132)).box(x + 0.1 + a, 0, j * 2 - 1.95 + b, x + w - 0.1 - b, 0.28, j * 2 - 0.08 - a, 'b'); } };

/** Earth heaped over a roof of poles, and worn by the wind. */
function dirt(m: Model, n: number) {
  const W = 12, D = 16, y = (i: number, j: number) => (i % n && j % n ? 1 + 0.55 * Math.sin((i / n) * Math.PI) * Math.sin((j / n) * Math.PI) + (n > 4 ? 0.3 * (chance(i, j + 140) - 0.5) : 0) : 0.9), p = (i: number, j: number): V => [-W / 2 + (W * i) / n, y(i, j), D / 2 - (D * j) / n];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m.at(0.98 + (n > 4 ? 0.14 * (chance(i, j + 141) - 0.5) : 0)).quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1));
  m.at(0.8).box(-W / 2, 0, -D / 2, W / 2, 0.9, D / 2, 'tb');
}
/** Bare crooked twigs with a few thick leaves. */
const thorn = (m: Model) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.1 + 1.2 * chance(i, 150), h = 2 + 1.8 * chance(i, 151), c = Math.cos(a), s = Math.sin(a), q: V = [c * r * 0.5, h * 0.62, s * r * 0.5], e: V = [c * r, h, s * r]; m.at(0.62).beam([0, 0, 0], q, 0.13, 0.13, false).beam(q, e, 0.09, 0.09, false); for (let k = 0; k < 7; k++) { const t = k / 6.5, x = q[0] + (e[0] - q[0]) * t, y = q[1] + (e[1] - q[1]) * t, z = q[2] + (e[2] - q[2]) * t, b = k * 2.1 + i, l = 0.55; m.at(0.9 + 0.35 * chance(i, k)); both(m, [x - 0.14, y, z], [x + 0.14, y + 0.05, z + 0.1], [x + l * Math.cos(b), y + 0.35, z + l * Math.sin(b)]); } } };

const hanging = (m: Model, n: number, parts: readonly (readonly [number, number, number])[], out = 0, fringe = false) => { // stripes from y0 to y1, of cloth over a line 6 ft up
  const z = (x: number, y: number) => 0.14 * Math.sin(x * 2.1) * (1 - y / 6.4);
  for (const [y0, y1, t] of parts) for (let i = 0; i < n; i++) { const a = -3 + (6 * i) / n, b = -3 + (6 * (i + 1)) / n; for (const s of [1, -1]) { const o = 0.06 + out, p = (x: number, y: number): V => [x, y, z(x, y) + s * o]; m.at(t + 0.05 * (i % 2)); if (s > 0) m.quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1)); else m.quad(p(b, y0), p(a, y0), p(a, y1), p(b, y1)); } }
  if (fringe) for (let i = 0; i < 24; i++) { const x = -2.94 + i * 0.255; m.at(1.1); both(m, [x - 0.06, 0.8, 0], [x + 0.06, 0.8, 0], [x, 0.3, 0]); }
};
const kiln = (m: Model, n: number) => { if (n > 7) m.at(1).lathe([[3.4, -0.5], [3.4, 1.8], [3, 3.6], [2, 5.1], [0.8, 5.8], [0.8, 6.5], [0.5, 6.5], [0.45, 5.9], [0, 5.9]], n, [1, 0.97, 1.02, 1.05, 0.9, 1.1, 0.4, 0.3]); else m.at(1).lathe([[3.4, -0.5], [3.4, 1.8], [2, 5.1], [0.8, 6.5], [0, 6.2]], n, [1, 1, 1, 0.5]); m.at(1.08).slab(-1.5, 0, 2.6, 1.5, 3, 3.9).at(0.16).quad([-0.95, 0, 3.94], [0.95, 0, 3.94], [0.95, 2.1, 3.94], [-0.95, 2.1, 3.94]); };

const own: Forms = {
  claybrick: { size: [12, 10, 0.25], stretch: [1.5, 1.5, 1.5], plain: 'bare', fine: bricks },
  /** The mud-plastered edge that keeps the earth on a roof. Its back is the face of the wall below. */
  rim: {
    size: [16, 1.7, 1.3], stretch: [1.6, 1.5, 1.4],
    fine: (m) => { const top = (x: number) => 1.55 + 0.12 * Math.sin(x * 0.3927) * Math.sin(x * 2.4 + 1), n = 12; for (let i = 0; i < n; i++) { const a = -8 + (i * 4) / 3, b = a + 4 / 3, c = top(a), d = top(b); m.at(1).quad([a, 0, 0.14], [b, 0, 0.14], [b, d - 0.25, 0.14], [a, c - 0.25, 0.14]).at(1.06).quad([a, c - 0.25, 0.14], [b, d - 0.25, 0.14], [b, d, -0.25], [a, c, -0.25]).at(1.1).quad([a, c, -0.25], [b, d, -0.25], [b, d, -0.85], [a, c, -0.85]).at(0.85).quad([b, 0, -1.1], [a, 0, -1.1], [a, c, -0.85], [b, d, -0.85]); } m.at(0.9).quad([8, 0, 0.14], [8, 0, -1.1], [8, 1.5, -0.85], [8, 1.3, 0.14]).quad([-8, 0, -1.1], [-8, 0, 0.14], [-8, 1.3, 0.14], [-8, 1.5, -0.85]); },
    plain: (m) => m.at(1.02).box(-8, 0, -1.1, 8, 1.5, 0.12, 'b'),
  },
  /** A narrow opening with no glass, its sides smoothed with clay. The curtain is apart. */
  'window-gap': {
    size: [3.6, 6.4, 0.4], stretch: 1.4,
    fine: (m) => m.at(0.16).quad([-1.1, 0.7, 0.1], [1.1, 0.7, 0.1], [1.1, 5.5, 0.1], [-1.1, 5.5, 0.1]).at(1.1).slab(-1.75, 0.35, 0, -1.1, 5.7, 0.3).slab(1.1, 0.35, 0, 1.75, 5.7, 0.3).slab(-1.8, 0, 0, 1.8, 0.7, 0.4).at(1.02).slab(-1.8, 5.5, 0, 1.8, 6.4, 0.34),
    plain: (m) => m.at(1.08).slab(-1.78, 0, 0, 1.78, 6.4, 0.24).at(0.16).quad([-1.1, 0.7, 0.3], [1.1, 0.7, 0.3], [1.1, 5.5, 0.3], [-1.1, 5.5, 0.3]),
  },
  /** Plain white cloth in that opening, stirred by the wind. */
  curtain: {
    size: [1.9, 4.6, 0.3], stretch: 1.4,
    fine: (m) => { const n = 7, z = (i: number, v: number) => 0.14 + 0.1 * Math.sin(i * 2.2) * (1.2 - v); for (let i = 0; i < n; i++) { const a = -0.95 + (1.9 * i) / n, b = a + 1.9 / n; m.at(0.92 + 0.12 * (i % 2)).quad([a, 0, z(i, 0)], [b, 0, z(i + 1, 0)], [b, 4.6, z(i + 1, 1)], [a, 4.6, z(i, 1)]); } },
    plain: (m) => m.at(0.97).quad([-0.95, 0, 0.16], [0.95, 0, 0.16], [0.95, 4.6, 0.16], [-0.95, 4.6, 0.16]),
  },
  'door-jambs': {
    size: [6.4, 8.6, 0.9], stretch: 1.4,
    fine: (m) => { for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { const w = 1 + 0.3 * chance(j, s + 160), a = s > 0 ? 2.05 : -2.05 - w; m.at(0.96 + 0.16 * chance(j, s + 161)).slab(a, j * 1.48 + 0.04, 0, a + w, (j + 1) * 1.48 - 0.04, 0.55 + 0.15 * chance(j, 162)); } m.at(1.1).slab(-3.2, 7.4, 0, 3.2, 8.6, 0.9); },
    plain: (m) => { for (const s of [-1, 1]) m.at(1.02).slab(s > 0 ? 2.05 : -3.2, 0, 0, s > 0 ? 3.2 : -2.05, 7.4, 0.6); m.at(1.08).slab(-3.2, 7.4, 0, 3.2, 8.6, 0.8); },
  },
  /** Wood is scarce: a door pieced together out of short narrow planks. */
  'pieced-door': {
    size: [4.1, 7.4, 0.45], stretch: 1.4,
    fine: (m) => { m.at(0.5).slab(-2.05, 0, 0, 2.05, 7.4, 0.12); for (let i = 0; i < 7; i++) { let y = 0.05; for (let k = 0; y < 7.3; k++) { const h = Math.min(7.35 - y, 1.2 + 1.9 * chance(i, k + 170)), x = -2.02 + i * 0.578; m.at(0.8 + 0.4 * chance(i, k + 171)).slab(x + 0.02, y + 0.02, 0.12, x + 0.55, y + h - 0.02, 0.24 + 0.05 * chance(k, i)); y += h; } } for (const y of [1, 3.5, 6]) m.at(0.72).slab(-1.95, y, 0.2, 1.95, y + 0.5, 0.42); m.at(0.4).slab(1.3, 3.1, 0.3, 1.5, 4.3, 0.45); },
    plain: (m) => m.at(0.94).slab(-2.05, 0, 0, 2.05, 7.4, 0.28),
  },

  /** A patch of roof garden: small sunk cells with rims of clay, so that water stays where it is poured. */
  'bed-cells': { size: [10, 0.6, 10], stretch: [1.6, 1.6, 1.6], fine: waffle, plain: (m) => m.at(0.8).box(-5, 0, -5, 5, 0.4, 5, 'b') },
  'crop-squash': { size: [10, 1.5, 10], stretch: 1.6, fine: squash, plain: patch(1.1, 0.25, 0.98) },
  'crop-bushes': { size: [10, 2.5, 10], stretch: 1.6, fine: bushes, plain: patch(1.7, 0.3, 0.98) },
  'crop-beans': { size: [10, 6.5, 10], stretch: 1.6, fine: beans, plain: beansFar },
  'crop-zemai': { size: [10, 6.6, 10], stretch: 1.6, fine: zemai, plain: (m) => { for (let i = 0; i < 5; i++) m.at(0.98).box(-4.9, 0, -4.4 + i * 2, 4.9, 5.6, -3.6 + i * 2, 'b'); } },
  'zemai-ears': { size: [10, 7.3, 10], stretch: 1.6, keep: 0.3, plain: 'bare', fine: ears },
  'fruit-small': { size: [10, 2, 10], stretch: 1.6, keep: 0.3, plain: 'bare', fine: (m) => fruit(m, 0.22, 1.9) },
  'fruit-large': { size: [10, 1.4, 10], stretch: 1.6, keep: 0.8, plain: 'bare', fine: (m) => fruit(m, 0.55, 0.25) },

  'terrace-cliff': { size: [CW, CH, CD], stretch: [2, 2.2, 2], fine: (m) => cliff(m, 20, 1), plain: (m) => cliff(m, 5, 3) },
  'terrace-butte': { size: [BW, BH, BD], stretch: [2, 3, 2.2], fine: (m) => butte(m, 42, 12, 1), plain: (m) => butte(m, 16, 12, 3) },
  /** Solid rock of any size behind a cliff or under its steps. */
  'terrace-rock': { ...walls.terrace, fine: (m) => m.box(-0.5, -0.2, -0.5, 0.5, 1, 0.5), plain: (m) => m.box(-0.5, -0.2, -0.5, 0.5, 1, 0.5) },
  boulder: { size: [12, 6, 9], stretch: 3, fine: (m) => boulder(m, 18), plain: (m) => boulder(m, 8) },
  'steps-carved': { size: [5, 13, 13], stretch: [1.6, 1.6, 1.8], fine: (m) => carved(m, 14), plain: (m) => carved(m, 7) },
  /** A round pool under two paces across, in the rock. Its water is apart. */
  tank: { size: [7, 0.8, 7], stretch: 1.4, fine: (m) => m.at(1).lathe([[3.5, -0.3], [3.3, 0.6], [2.9, 0.8], [2.75, 0.4], [0, 0.35]], 16, [0.9, 1.05, 0.8, 0.6]), plain: (m) => m.at(0.9).lathe([[3.4, -0.3], [3, 0.8], [2.75, 0.4], [0, 0.35]], 8, [1, 0.9, 0.6]) },
  'tank-water': { size: [5.5, 0.1, 5.5], stretch: 1.4, fine: (m) => m.lathe([[2.75, 0], [0, 0.05]], 16), plain: (m) => m.lathe([[2.75, 0], [0, 0.05]], 8) },
  flags: { size: [10, 0.3, 4], stretch: [1.6, 1.6, 1.5], fine: flags, plain: (m) => m.at(0.98).box(-4.9, 0, -1.9, 4.9, 0.24, 1.9, 'b') },
  'roof-dirt': { size: [12, 1.7, 16], stretch: [1.5, 1.5, 1.5], fine: (m) => dirt(m, 8), plain: (m) => dirt(m, 2) },
  thornbush: { size: [5, 4.2, 5], stretch: 1.8, fine: thorn, plain: (m) => m.at(0.85).lathe([[0.15, 0], [1.1, 1.3], [1.9, 2.8], [1.2, 3.5], [0, 3]], 7, [0.6, 0.85, 1, 1]) },
  /** A hole for the smoke, ringed with stones. */
  'smoke-hole': { size: [3.6, 1.2, 3.6], stretch: 1.4, fine: (m) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, c = 1.35 * Math.cos(a), s = 1.35 * Math.sin(a); m.at(0.85 + 0.25 * chance(i, 180)).lathe([[0.48, 0], [0.45, 0.7], [0, 0.95 + 0.25 * chance(i, 181)]], 5, undefined, c, s); } m.at(0.12).lathe([[1.1, 0.35], [0, 0.35]], 9); }, plain: (m) => m.at(0.9).lathe([[1.8, 0], [1.6, 0.9], [1, 0.9], [0.95, 0.35], [0, 0.35]], 7, [0.9, 1.05, 0.5, 0.12]) },

  /** The square bronze gong by the roofmistress's door, on its arm. */
  gong: {
    size: [2.8, 3.8, 1.3], stretch: 1.3,
    fine: (m) => { m.at(0.5).beam([-1.35, 3.6, 0], [-1.35, 3.6, 0.9], 0.14).beam([1.35, 3.6, 0], [1.35, 3.6, 0.9], 0.14).beam([-1.4, 3.6, 0.8], [1.4, 3.6, 0.8], 0.14); for (const x of [-0.8, 0.8]) m.beam([x, 2.8, 0.8], [x, 3.6, 0.8], 0.06, 0.06, false); m.at(1).box(-1.35, 0.1, 0.72, 1.35, 2.8, 0.88).at(1.2).box(-1.35, 0.1, 0.88, 1.35, 0.3, 0.96, 'k').box(-1.35, 2.6, 0.88, 1.35, 2.8, 0.96, 'k').box(-1.35, 0.3, 0.88, -1.15, 2.6, 0.96, 'k').box(1.15, 0.3, 0.88, 1.35, 2.6, 0.96, 'k'); for (const [r, t, z] of [[0.75, 0.85, 0.9], [0.55, 1.15, 0.97], [0.28, 1.3, 1.1]]) { const pts = Array.from({ length: 14 }, (_, i) => [r * Math.cos((i / 14) * TAU), 1.45 + r * Math.sin((i / 14) * TAU)] as const); m.at(t).plate(pts, 0.86, z); } },
    plain: (m) => m.at(1.02).box(-1.35, 0.1, 0.72, 1.35, 2.8, 0.94).at(0.5).beam([-1.4, 3.6, 0.8], [1.4, 3.6, 0.8], 0.14).beam([-1.35, 3.6, 0], [-1.35, 3.6, 0.9], 0.14, 0.14, false).beam([1.35, 3.6, 0], [1.35, 3.6, 0.9], 0.14, 0.14, false),
  },
  /** Two posts and a line to beat carpets on. */
  'carpet-line': { size: [16, 7, 2], stretch: 1.3, keep: 0.25, fine: (m) => { for (const x of [-7.6, 7.6]) m.at(0.9).beam([x, -0.5, 0], [x, 6.8, 0], 0.3).beam([x, 5.2, 0], [x + Math.sign(x) * 0.3, 0, 0.95], 0.16); m.at(1.2).beam([-7.6, 6.45, 0], [0, 6.3, 0], 0.07, 0.07, false).beam([0, 6.3, 0], [7.6, 6.45, 0], 0.07, 0.07, false); }, plain: (m) => { for (const x of [-7.6, 7.6]) m.at(0.9).beam([x, -0.5, 0], [x, 6.8, 0], 0.3); m.at(1.1).beam([-7.6, 6.4, 0], [7.6, 6.4, 0], 0.1, 0.1, false); } },
  carpet: { size: [6, 6.4, 0.5], stretch: 1.4, keep: 0.3, fine: (m) => hanging(m, 10, [[0.8, 6.4, 0.97]], 0, true), plain: (m) => hanging(m, 2, [[0.6, 6.4, 0.97]]) },
  'carpet-stripes': { size: [6, 6.4, 0.6], stretch: 1.4, keep: 0.3, fine: (m) => hanging(m, 10, [[1.2, 1.9, 1.05], [2.5, 3, 0.95], [3.6, 4.1, 0.95], [4.7, 5.4, 1.05]], 0.05), plain: (m) => hanging(m, 2, [[1.2, 1.9, 1.05], [2.5, 3, 0.95], [3.6, 4.1, 0.95], [4.7, 5.4, 1.05]], 0.14) },
  /** An upright loom. Its web is apart. */
  loom: { size: [7.4, 7, 2.4], stretch: 1.3, fine: (m) => { for (const s of [-1, 1]) m.at(0.9).beam([s * 3.4, -0.3, 0], [s * 3.4, 7, 0], 0.34).beam([s * 3.4, 0.2, -1.2], [s * 3.4, 0.2, 1.2], 0.3).beam([s * 3.4, 2, 0], [s * 3.4, 0.2, 1], 0.2); for (const [y, r] of [[6.5, 0.36], [1, 0.36], [3.9, 0.16], [4.5, 0.12]]) m.at(1.08).beam([-3.6, y, y > 2 && y < 5 ? 0.25 : 0], [3.6, y, y > 2 && y < 5 ? 0.25 : 0], r); }, plain: (m) => { for (const s of [-1, 1]) m.at(0.9).beam([s * 3.4, -0.3, 0], [s * 3.4, 7, 0], 0.34, 0.34, false).beam([s * 3.4, 0.2, -1.2], [s * 3.4, 0.2, 1.2], 0.3, 0.3, false); for (const y of [6.5, 1, 4.2]) m.at(1.05).beam([-3.6, y, 0.05], [3.6, y, 0.05], 0.34, 0.34, false); } },
  web: { size: [6, 5.3, 0.2], stretch: 1.3, keep: 0.25, fine: (m) => { for (let j = 0; j < 7; j++) sheet(m.at([1, 0.6, 0.95, 0.5, 1.05, 0.7, 1][j]), [-2.9, j * 0.42, 0.05], [2.9, j * 0.42, 0.05], [2.9, (j + 1) * 0.42, 0.05], [-2.9, (j + 1) * 0.42, 0.05]); for (let i = 0; i < 22; i++) { const x = -2.85 + i * 0.27; sheet(m.at(1.05), [x - 0.03, 2.94, 0.05], [x + 0.03, 2.94, 0.05], [x + 0.03, 5.3, 0.05], [x - 0.03, 5.3, 0.05]); } }, plain: (m) => { sheet(m.at(0.83), [-2.9, 0, 0.05], [2.9, 0, 0.05], [2.9, 2.94, 0.05], [-2.9, 2.94, 0.05]); sheet(m.at(1), [-2.9, 2.94, 0.05], [2.9, 2.94, 0.05], [2.9, 5.3, 0.05], [-2.9, 5.3, 0.05]); } },
  kiln: { size: [6.8, 6.5, 7.3], stretch: 1.4, fine: (m) => kiln(m, 18), plain: (m) => kiln(m, 7) },
};
const pick = (from: Forms, ...names: string[]): Forms => Object.fromEntries(names.map((n): [string, Form] => [n, from[n]]));
export const parts: Forms = { ...pick(headland, 'rubblework'), ...pick(coast, 'jar', 'basin', 'pedestal'), statue: { ...coast.statue, stretch: 4 }, ...pick(ghealdan, 'goat'), ...pick(murandy, 'ladder', 'wagon', 'wagon-canvas'), ...rhuidean, ...palaces, ...plaza, ...own };
