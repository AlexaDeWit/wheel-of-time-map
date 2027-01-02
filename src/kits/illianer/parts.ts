// Illian's own parts. From the books: pale stone, polished or rough, bright tile, slatted doors, low stone bridges over
// canals, mounting blocks, columned walks and high balconies, slender towers, great columns with wreaths of olive. How
// each is put together is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, hipped, pitched, pitchedSize } from '../roofs';
import { parts as altaran } from '../altaran/parts';
import { arch, band, type P } from '../altaran/curves';
import { parts as andor } from '../andor/parts';
import { parts as rivers } from '../two-rivers/parts';
import { parts as tairen } from '../tear/parts';
import { emblems } from './emblems';

const TAU = Math.PI * 2;
const dome = (w: number, spring: number, n: number, y = 0): P[] => arch(w, spring, w / 2, n).map(([a, b]): P => [a, b + y]);
/** A round arch in a frame of cut stone, with the dark behind it. y is the foot of the opening. */
const framed = (m: Model, w: number, spring: number, y: number, edge: number, out: number, rich: boolean, dark = 0.2) => {
  const n = rich ? 7 : 2, a = dome(w, spring, n, y), b = dome(w + 2 * edge, spring, n, y);
  m.at(rich ? dark : dark + 0.1).plate(a, 0, rich ? 0.05 : 0.12);
  band(m.at(1.03), a, b, 0, rich ? out : out * 0.6);
  if (rich) { const top = y + spring + w / 2; m.at(1.1).plate([[-0.28, top - 0.12], [0.28, top - 0.12], [0.42, top + edge + 0.25], [-0.42, top + edge + 0.25]], 0, out + 0.14); }
};
/** Slats in a frame, from x0 to x1 and y0 to y1. */
const slats = (m: Model, x0: number, x1: number, y0: number, y1: number, rich: boolean, z = 0) => {
  if (!rich) { m.at(0.84).slab(x0, y0, 0, x1, y1, z + 0.18); return; }
  m.at(0.95).slab(x0, y0, 0, x0 + 0.17, y1, z + 0.28).slab(x1 - 0.17, y0, 0, x1, y1, z + 0.28).slab(x0 + 0.17, y0, 0, x1 - 0.17, y0 + 0.2, z + 0.26).slab(x0 + 0.17, y1 - 0.2, 0, x1 - 0.17, y1, z + 0.26);
  const n = Math.max(3, Math.round((y1 - y0) / 0.42)), one = (y1 - y0 - 0.4) / n;
  for (let i = 0; i < n; i++) { const y = y0 + 0.2 + i * one; m.at(0.78 + 0.1 * (i % 2)).quad([x0 + 0.17, y, z + 0.24], [x1 - 0.17, y, z + 0.24], [x1 - 0.17, y + one, z + 0.06], [x0 + 0.17, y + one, z + 0.06]); }
};
/** A turned stone baluster, rail and foot between two ends. */
const rail = (m: Model, x0: number, x1: number, y: number, h: number, z: number, rich: boolean, many: number) => {
  m.at(1.05).box(x0, y + h - 0.45, z - 0.35, x1, y + h, z + 0.35).at(1).box(x0, y, z - 0.3, x1, y + 0.3, z + 0.3, 'b');
  if (!rich) { m.at(0.72).quad([x0, y + 0.3, z], [x1, y + 0.3, z], [x1, y + h - 0.45, z], [x0, y + h - 0.45, z]).quad([x1, y + 0.3, z], [x0, y + 0.3, z], [x0, y + h - 0.45, z], [x1, y + h - 0.45, z]); return; }
  const H = h - 0.75; for (let i = 0; i < many; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / many; m.at(1).lathe([[0.13, y + 0.3], [0.27, y + 0.3 + H * 0.3], [0.11, y + 0.3 + H * 0.68], [0.2, y + 0.3 + H]], 6, [0.95, 1.04, 0.95], x, z); }
};

// ---------- The bridge ----------
/** Half its length and half the water under it, in feet. y = 0 is the street, and the water is WATER_DOWN below. */
export const REACH = 50, WIDE = 30, WATER_DOWN = 5;
export const deck = (x: number): number => { const t = Math.min(1, Math.abs(x) / REACH); return 0.1 + 5.6 * (1 - t * t * (3 - 2 * t)); };
const under = (x: number): number => (Math.abs(x) >= WIDE ? -WATER_DOWN : -WATER_DOWN + 8.9 * Math.sqrt(1 - (x / WIDE) ** 2));
const span = (m: Model, n: number, rich: boolean) => {
  const D = 12, X = (i: number) => -REACH + (2 * REACH * i) / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1), low = (x: number, other: number) => (Math.abs(x) >= WIDE - 0.01 && Math.abs(other) >= WIDE - 0.01 ? -1 : under(x)); // the ends rest in the street
    for (let k = 0, K = rich ? 6 : 1; k < K; k++) { const z0 = -D + (k * 2 * D) / K, z1 = z0 + (2 * D) / K; m.at(rich ? 0.92 + 0.12 * chance(i, k) : 0.98).quad([a, deck(a), z1], [b, deck(b), z1], [b, deck(b), z0], [a, deck(a), z0]); }
    for (const s of [1, -1]) {
      const [l, r] = s > 0 ? [a, b] : [b, a], f = low(l, r), g = low(r, l), K = rich ? 3 : 1;
      for (let k = 0; k < K; k++) { const y = (x: number, e: number, j: number) => e + ((deck(x) - e) * j) / K; m.at(0.95 + (rich ? 0.09 * chance(i, k + 9 + s) : 0.03)).quad([l, y(l, f, k), s * D], [r, y(r, g, k), s * D], [r, y(r, g, k + 1), s * D], [l, y(l, f, k + 1), s * D]); }
      if (rich && Math.abs(a + b) < 2 * WIDE) { // the stones of the arch
        const o = s * (D + 0.3), up = (x: number): P => { const v = 1.5, c = x / WIDE, k = Math.hypot(c * 8.9 / WIDE, Math.sqrt(Math.max(0.02, 1 - c * c))) || 1; return [x + (v * c * 8.9) / WIDE / k, Math.min(deck(x) - 0.1, under(x) + (v * Math.sqrt(Math.max(0, 1 - c * c))) / k)]; }, p = up(l), q = up(r);
        m.at(i % 2 ? 1.08 : 1).quad([l, under(l), o], [r, under(r), o], [q[0], q[1], o], [p[0], p[1], o]).at(0.8).quad([p[0], p[1], o], [q[0], q[1], o], [q[0], q[1], s * D], [p[0], p[1], s * D]);
      }
    }
    if (Math.abs(a + b) < 2 * WIDE) m.at(0.5).quad([b, under(b), D], [a, under(a), D], [a, under(a), -D], [b, under(b), -D]);
  }
};
const parapet = (m: Model, n: number, broken: boolean) => {
  for (let i = 0; i < n; i++) {
    const a = -REACH + (2 * REACH * i) / n, b = a + (2 * REACH) / n, g = broken ? chance(Math.floor((i * 16) / n), 77) : 1, h = g < 0.35 ? 0.3 : g < 0.6 ? 1.5 : 2.8, t = 0.7;
    for (const s of [1, -1]) { const [l, r] = s > 0 ? [a, b] : [b, a]; m.at(0.97).quad([l, deck(l) - 0.4, s * t], [r, deck(r) - 0.4, s * t], [r, deck(r) + h, s * t], [l, deck(l) + h, s * t]); if (!broken) m.at(1.06).quad([l, deck(l) + h - 0.5, s * (t + 0.2)], [r, deck(r) + h - 0.5, s * (t + 0.2)], [r, deck(r) + h, s * (t + 0.2)], [l, deck(l) + h, s * (t + 0.2)]); }
    const c = broken ? t : t + 0.2; m.at(1.08).quad([a, deck(a) + h, c], [b, deck(b) + h, c], [b, deck(b) + h, -c], [a, deck(a) + h, -c]);
    if (broken || i === 0) m.at(0.88).quad([a, deck(a) - 0.4, -c], [a, deck(a) - 0.4, c], [a, deck(a) + h, c], [a, deck(a) + h, -c]);
    if (broken || i === n - 1) m.at(0.88).quad([b, deck(b) - 0.4, c], [b, deck(b) - 0.4, -c], [b, deck(b) + h, -c], [b, deck(b) + h, c]);
  }
};

// ---------- The palaces ----------
/** One bay of a columned walk under round arches, 10 ft deep. Its roof is a floor to walk on. */
const BAY = 14, HIGH = 18, OUT = 10;
const walk = (m: Model, rich: boolean) => {
  const spring = 10.2, top = HIGH - 1.5, front = OUT, back = OUT - 1.7, w = BAY - 1.7, half = dome(w, spring, rich ? 7 : 2).slice(1, rich ? 9 : 4);
  m.at(1).box(-BAY / 2, -0.5, 0, BAY / 2, 0.6, OUT + 0.4, 'lrkb');
  for (const s of [-1, 1]) {
    const pts = half.map(([x, y]): P => [s * (BAY / 2 - x), y]);
    for (let i = 1; i < pts.length; i++) { const [a, b] = s > 0 ? [pts[i - 1], pts[i]] : [pts[i], pts[i - 1]]; m.at(0.98).quad([...a, front], [...b, front], [b[0], top, front], [a[0], top, front]).at(0.68).quad([...b, back], [...a, back], [a[0], top, back], [b[0], top, back]).at(0.7).quad([...a, back], [...b, back], [...b, front], [...a, front]); }
    const [a, b] = s > 0 ? [0, pts[0][0]] : [pts[0][0], 0]; m.at(0.98).quad([a, spring, front], [b, spring, front], [b, top, front], [a, top, front]).at(0.68).quad([b, spring, back], [a, spring, back], [a, top, back], [b, top, back]);
  }
  m.at(0.42).quad([-BAY / 2, 0.6, 0.45], [BAY / 2, 0.6, 0.45], [BAY / 2, top, 0.45], [-BAY / 2, top, 0.45]).at(0.4).quad([-BAY / 2, top, 0], [BAY / 2, top, 0], [BAY / 2, top, back], [-BAY / 2, top, back]);
  m.at(1.05).box(-BAY / 2, top, 0, BAY / 2, HIGH, OUT + 0.7, 'lrk');
  const z = OUT - 0.85;
  if (!rich) { m.at(1).lathe([[0.95, 0.6], [0.75, spring - 1], [1.1, spring]], 6, undefined, 0, z); return; }
  m.lathe([[1.15, 0.6], [1.15, 1.1], [0.86, 1.5], [0.82, 2], [0.7, 8.7], [0.8, 8.9], [0.74, 9.1], [1.15, 9.9], [1.2, spring]], 12, [1.05, 1.02, 0.9, 1.02, 0.85, 1, 0.95, 1.06], 0, z);
  for (let i = 0; i < 12; i++) m.at(1.06).slab(-BAY / 2 + 0.2 + i * (BAY / 12), HIGH - 2.1, front, -BAY / 2 + 0.75 + i * (BAY / 12), HIGH - 1.5, front + 0.5);
  for (const s of [-1, 1]) { const r = 0.75, c: P = [s * 3.4, 15], k = 10; for (let i = 0; i < k; i++) { const a = (i / k) * TAU, b = ((i + 1) / k) * TAU; m.at(0.82).tri([c[0], c[1], front + 0.04], [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), front + 0.04], [c[0] + r * Math.cos(b), c[1] + r * Math.sin(b), front + 0.04]); } }
};
const SH = 100;
/** A slender round tower with slits that climb round it. Its top is flat: a parapet, or a cone of tile, goes on it. */
const shaft = (m: Model, sides: number, rich: boolean) => {
  const r = (y: number) => 9 - 2 * (y / SH);
  if (!rich) { m.at(0.98).lathe([[9.6, -1], [9, 4], [r(96), 96], [8.6, SH], [0, SH]], sides, [1, 0.98, 1.02, 0.9]); return; }
  m.lathe([[9.9, -1], [9.9, 2], [9.1, 4], [r(32), 32], [r(32) + 0.5, 32.5], [r(32) + 0.5, 33.5], [r(34), 34], [r(65), 65], [r(65) + 0.5, 65.5], [r(65) + 0.5, 66.5], [r(67), 67], [r(94), 94], [8.4, 97.4], [8.8, 98], [8.8, SH], [0, SH]], sides, [1, 1.05, 0.98, 0.9, 1.07, 1.05, 0.99, 0.9, 1.07, 1.05, 0.98, 0.84, 0.95, 1.07, 0.9]);
  for (let k = 0; k < 18; k++) { const y = 9 + k * 4.9, a = k * 1.05, R = r(y) + 0.16, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): V => [R * c + u * s, v, R * s - u * c]; if (Math.abs(y - 33) < 4 || Math.abs(y - 66) < 4) continue; m.at(0.24).quad(at(-0.6, y), at(0.6, y), at(0.6, y + 3), at(-0.6, y + 3)).tri(at(-0.6, y + 3), at(0.6, y + 3), at(0, y + 3.7)); }
};
const stump = (m: Model, sides: number) => { const top = (i: number) => 30 + 9 * Math.sin((i / sides) * TAU + 1) + (sides > 9 ? 3 * (chance(i % sides, 5) - 0.5) : 0), at = (i: number, y: number, o = 0): V => { const a = ((i % sides) / sides) * TAU, r = 9.2 - y * 0.02 - o; return [r * Math.cos(a), y, r * Math.sin(a)]; }; for (let i = 0; i < sides; i++) m.at(0.96).quad(at(i + 1, -1), at(i, -1), at(i, top(i)), at(i + 1, top(i + 1))).at(1.05).quad(at(i + 1, top(i + 1)), at(i, top(i)), at(i, top(i), 1.8), at(i + 1, top(i + 1), 1.8)).at(0.5).quad(at(i, 2, 1.8), at(i + 1, 2, 1.8), at(i + 1, top(i + 1), 1.8), at(i, top(i), 1.8)); };
/** Tiles in rings up a cone with a ball on its point. */
const cone = (m: Model, sides: number, rich: boolean) => {
  const H = 34, R = 10.6, rows = rich ? 13 : 1;
  m.at(0.5).lathe([[0, 0.2], [R, 0]], sides);
  for (let k = 0; k < rows; k++) { const f = (t: number) => R * (1 - t) ** 1.12 + 0.3, a = k / rows, b = (k + 1) / rows; for (let i = 0; i < sides; i++) { const p = (j: number, t: number, o: number): V => { const g = ((j % sides) / sides) * TAU; return [(f(t) + o) * Math.cos(g), t * H, (f(t) + o) * Math.sin(g)]; }; m.at(rich ? 0.94 + 0.12 * chance(i, k) : 0.96).quad(p(i + 1, a, rich ? 0.3 : 0), p(i, a, rich ? 0.3 : 0), p(i, b, 0), p(i + 1, b, 0)); if (rich) m.at(0.5).quad(p(i, a, 0.3), p(i + 1, a, 0.3), p(i + 1, a, -0.2), p(i, a, -0.2)); } }
  m.at(0.95).lathe([[0.3, H], [0.9, H + 0.8], [0.3, H + 1.7], [0.16, H + 3], [0, H + 4.5]], rich ? 8 : 4);
};
/** A balcony all the way round a tower, or the parapet on its head. `solid` is a plain wall not quite chest high. */
const ring = (m: Model, rich: boolean, solid: boolean) => {
  const n = rich ? 20 : 6;
  m.at(1).lathe(solid ? [[8.6, 0], [9.3, 0.6], [9.3, 4.4], [8.1, 4.4], [8.1, 0.5], [0, 0.5]] : [[7.2, 0], [8.6, 1.3], [10.4, 2.6], [10.6, 2.7], [10.6, 3.3], [6.6, 3.3]], n, solid ? [0.9, 1, 1.08, 0.7, 0.95] : [0.8, 0.86, 1, 1.05, 1]);
  if (solid) return;
  m.at(1.05).lathe([[9.9, 6.2], [10.6, 6.2], [10.6, 6.7], [9.9, 6.7]], n, [0.7, 1, 1.08]);
  if (rich) for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, x = 10.25 * Math.cos(a), z = 10.25 * Math.sin(a); m.at(1).lathe([[0.16, 3.3], [0.32, 4.2], [0.16, 6.2]], 5, undefined, x, z); } else m.at(0.74).lathe([[10.2, 3.3], [10.2, 6.2]], n);
};
/** Fluted, twelve feet thick. */
const greatColumn = (m: Model, rich: boolean) => {
  const H = 90, n = rich ? 32 : 9;
  m.at(1).box(-7.5, -1, -7.5, 7.5, 2.5, 7.5, 'b');
  if (!rich) { m.at(0.97).lathe([[6.7, 2.5], [5.9, 5], [5.2, 83], [7.4, 88]], n).at(1.02).box(-7.2, 88, -7.2, 7.2, H, 7.2); return; }
  m.lathe([[7.2, 2.5], [7.3, 3.3], [6.4, 4.2], [6.6, 4.8], [6.05, 5.4]], n, [1, 1.05, 0.88, 1.02]);
  const at = (i: number, r: number, y: number): V => { const a = ((i % n) / n) * TAU, k = r * (i % 2 ? 0.92 : 1); return [k * Math.cos(a), y, k * Math.sin(a)]; };
  for (let i = 0; i < n; i++) for (const [y, z, r, s] of [[5.4, 30, 6, 5.95], [30, 58, 5.95, 5.6], [58, 82, 5.6, 5.1]]) m.at(i % 2 ? 1.03 : 0.9).quad(at(i + 1, r, y), at(i, r, y), at(i, s, z), at(i + 1, s, z));
  m.lathe([[5.2, 82], [5.7, 82.5], [5.3, 83.2], [5.6, 84.4], [7.2, 87], [7.2, 88]], n, [1.05, 0.9, 0.98, 0.92, 1.05]).at(1.05).box(-7.2, 88, -7.2, 7.2, H, 7.2);
};
/** Olive branches bound in a ring, lying on the head of a column. */
const wreath = (m: Model, rich: boolean) => {
  const R = 5.2, n = rich ? 18 : 7, lie = (a: number, r: number, y: number): V => [r * Math.cos(a), y, r * Math.sin(a)];
  if (rich) m.at(0.94).lathe([[R - 1.1, 0.2], [R, -0.1], [R + 1.1, 0.2], [R + 1.2, 1.9], [R, 2.9], [R - 1.2, 1.9], [R - 1.1, 0.2]], n, [0.7, 0.8, 1, 1.05, 0.9, 0.7]);
  if (rich) for (let i = 0; i < 44; i++) for (const [o, y, up] of [[1.25, 0.7, 0.7], [1.15, 1.9, 1.5], [0.1, 2.9, 1.5], [-1.1, 1.9, 1.2]]) { const a = (i / 44) * TAU + y, b = a + 0.24, s = o < 0 ? -1 : 1; m.at(0.9 + 0.25 * chance(i, Math.round(y * 10))); const p = lie(a, R + o, y - 0.25), q = lie((a + b) / 2, R + o + 0.1 * s, y - 0.4 + 0.05), t = lie(b, R + o + s * 0.75, y + up * 0.55), u = lie((a + b) / 2, R + o + 0.3 * s, y + 0.75); m.tri(p, q, t).tri(p, t, u).tri(q, p, t).tri(t, p, u); }
  else m.at(1).lathe([[R + 1, 0], [R + 1.5, 2.4], [R, 3.5], [R - 1.4, 2.4], [R - 1, 0]], n);
};

const veins: Form = { // Cracks that wander across rough stone. Thin sheets, so that they lie on whatever is under them.
  size: [16, 10, 0.55], stretch: [1.5, 1.6, 1.5], plain: 'bare', keep: 1.2,
  fine: (m) => {
    for (let k = 0; k < 7; k++) {
      let x = -7.6 + 2.15 * k + 1.2 * chance(k, 1), y = 0.15; const lean = 1.1 * (chance(k, 2) - 0.35);
      for (let i = 0; i < 9 && y < 9.7; i++) {
        const nx = Math.max(-7.8, Math.min(7.8, x + lean + 1.5 * (chance(i, k + 3) - 0.5))), ny = Math.min(9.85, y + 0.8 + 0.7 * chance(i, k + 20)), w = 0.05 + 0.13 * chance(i, k + 40);
        m.at(0.9 + 0.3 * chance(i, k + 60)).quad([x - w, y, 0.38], [x + w, y, 0.38], [nx + w, ny, 0.38], [nx - w, ny, 0.38]);
        if (chance(i, k + 80) < 0.35) { const d = chance(i, k + 90) < 0.5 ? -1 : 1, ex = Math.max(-7.8, Math.min(7.8, nx + d * 1.4)); const a: V = [nx, ny - 0.14, 0.38], b: V = [ex, Math.min(9.9, ny + 0.5), 0.38], c: V = [nx, ny + 0.1, 0.38]; if (d > 0) m.tri(a, b, c); else m.tri(a, c, b); }
        x = nx; y = ny;
      }
    }
  },
};
const tile = pitched(PANTILE, pitchedSize(9, 31, 13)), low = pitched(PANTILE, pitchedSize(9, 20, 7));
const turret = (m: Model, rich: boolean) => {
  m.at(1).box(-4, -6, -4, 4, 2.6, 4, 'bt').at(1.05).box(-4.4, 2.6, -4.4, 4.4, 3.1, 4.4);
  if (!rich) { m.at(0.98).box(-3.8, 3.1, -3.8, 3.8, 9.4, 3.8, 'bt'); for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], at = (u: number, v: number): V => [u * c + 3.9 * s, v, -u * s + 3.9 * c]; for (const x of [-1.75, 1.75]) m.at(0.3).quad(at(x - 1.1, 3.2), at(x + 1.1, 3.2), at(x + 1.1, 6.9), at(x - 1.1, 6.9)); } m.at(1.06).box(-4.5, 9.4, -4.5, 4.5, 10.2, 4.5); return; }
  m.at(0.25).box(-2.9, 3.1, -2.9, 2.9, 9.4, 2.9, 'bt').at(1);
  for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], at = (u: number, v: number, o: number): V => [u * c + o * s, v, -u * s + o * c];
    const pts = dome(2.5, 2.9, 6, 3.1);
    for (const mid of [-1.75, 1.75]) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; if (Math.abs(a[0] - b[0]) < 1e-6) continue; m.at(0.98).quad(at(b[0] + mid, b[1], 3.8), at(a[0] + mid, a[1], 3.8), at(a[0] + mid, 9.4, 3.8), at(b[0] + mid, 9.4, 3.8)); }
    for (const [a, b] of [[-3.8, -3], [-0.5, 0.5], [3, 3.8]]) m.at(1.03).quad(at(a, 3.1, 3.8), at(b, 3.1, 3.8), at(b, 9.4, 3.8), at(a, 9.4, 3.8));
  }
  m.at(1.06).box(-4.5, 9.4, -4.5, 4.5, 10.2, 4.5);
};
const turretRoof = (m: Model, rich: boolean) => {
  const R = 5.3, H = 5.5, rows = rich ? 5 : 1;
  for (let q = 0; q < 4; q++) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], at = (u: number, t: number, o: number): V => { const r = R * (1 - t); return [u * r * c + (r + o) * s, H * t + o, -u * r * s + (r + o) * c]; };
    for (let k = 0; k < rows; k++) { const a = k / rows, b = (k + 1) / rows, cols = rich ? 7 - k : 1; for (let i = 0; i < cols; i++) m.at(rich ? 0.95 + 0.12 * (chance(i + q * 9, k) - 0.5) : 0.93).quad(at(-1 + (2 * i) / cols, a, rich ? 0.2 : 0), at(-1 + (2 * (i + 1)) / cols, a, rich ? 0.2 : 0), at(-1 + (2 * (i + 1)) / cols, b, 0), at(-1 + (2 * i) / cols, b, 0)); if (rich) m.at(0.5).quad(at(-1, a, -0.1), at(1, a, -0.1), at(1, a, 0.2), at(-1, a, 0.2)); } }
  m.at(0.5).quad([-R, 0, -R], [R, 0, -R], [R, 0, R], [-R, 0, R]).at(0.95).lathe([[0.25, H - 0.3], [0.5, H + 0.4], [0.14, H + 1], [0, H + 2.5]], rich ? 8 : 4);
};

const pick = <T extends Forms>(from: T, ...names: string[]): Forms => Object.fromEntries(names.map((n) => [n, from[n]]));
export const parts: Forms = {
  ...pick(rivers, 'barn-door', 'window-small'), ...pick(tairen, 'fieldstone', 'footing'), ...pick(andor, 'hoist', 'shopfront'),
  ...pick(altaran, 'quay', 'barge', 'landing', 'flight', 'flag', 'pole', 'arcade-broken', 'jar'), ...emblems,

  // ---------- Roofs ----------
  'hip-tile': hipped(PANTILE, [38, 13, 31]), 'hip-inn': hipped(PANTILE, [62, 16, 38]), 'hip-great': hipped(PANTILE, [120, 25, 78]),
  tile: tile.bay, 'tile-end': tile.end, low: low.bay, 'low-end': low.end,
  /** A chimney that opens out like a funnel, so that sparks die in it. */
  'chimney-funnel': {
    size: [4.6, 10, 4.6], stretch: [1.3, 2.4, 1.3],
    fine: (m) => m.lathe([[1.25, 0], [1.25, 5.6], [1.55, 5.8], [1.55, 6.2], [1.3, 6.4], [2.25, 8.9], [2.3, 9.5], [1.9, 9.6], [1.6, 9.2], [0, 9.2]], 12, [0.98, 0.85, 1.05, 0.9, 1, 1.07, 0.8, 0.5, 0.3]),
    plain: (m) => m.lathe([[1.25, 0], [1.3, 6.3], [2.3, 9.5], [0, 9.4]], 6, [0.97, 0.98, 0.6]),
  },
  /** A small open turret on the ridge, to sit in the breeze from the sea, and its roof. */
  turret: { size: [9, 16, 9], stretch: 1.4, fine: (m) => turret(m, true), plain: (m) => turret(m, false) },
  'turret-roof': { size: [10.6, 8, 10.6], stretch: 1.4, fine: (m) => turretRoof(m, true), plain: (m) => turretRoof(m, false) },

  // ---------- Walls ----------
  veins,
  /** A round-headed opening framed in cut stone. y = 0 is the underside of its sill. */
  surround: { size: [4.8, 7.4, 0.7], stretch: [1.7, 1.75, 1.4], fine: (m) => { framed(m, 3, 4.5, 0.45, 0.5, 0.45, true); m.at(1.07).slab(-2.4, 0, 0, 2.4, 0.45, 0.7); }, plain: (m) => { framed(m, 3, 4.5, 0.45, 0.5, 0.45, false); m.at(1.03).slab(-2.4, 0, 0, 2.4, 0.45, 0.5); } },
  /** What goes with it in wood: the bars of its glass, and slatted shutters folded back to the sides. */
  shutters: {
    size: [7.8, 6.6, 0.5], stretch: [1.35, 1.75, 1.4],
    fine: (m) => { for (const s of [-1, 1]) slats(m, s > 0 ? 2.1 : -3.8, s > 0 ? 3.8 : -2.1, 0.5, 5.3, true); m.at(1.05).slab(-0.11, 0.45, 0.05, 0.11, 6.4, 0.22); for (const y of [1.9, 3.4, 4.9]) m.slab(-1.5, y, 0.05, 1.5, y + 0.14, 0.18); },
    plain: (m) => { for (const s of [-1, 1]) slats(m, s > 0 ? 2.1 : -3.8, s > 0 ? 3.8 : -2.1, 0.5, 5.3, false); m.at(1).slab(-0.11, 0.45, 0.05, 0.11, 6.3, 0.22); },
  },
  /** The same shutters closed against the heat. */
  'shutters-shut': {
    size: [3, 6.6, 0.5], stretch: [1.35, 1.75, 1.4],
    fine: (m) => { slats(m, -1.5, -0.03, 0.45, 5, true, 0.06); slats(m, 0.03, 1.5, 0.45, 5, true, 0.06); m.at(0.84).plate(dome(3, 0.02, 6, 5), 0, 0.16); },
    plain: (m) => m.at(0.86).slab(-1.5, 0.45, 0, 1.5, 5, 0.24).plate(dome(3, 0.02, 2, 5), 0, 0.2),
  },
  /** A plain square window, its frame and slatted shutters all of wood. */
  window: {
    size: [6.2, 5, 0.6], stretch: [1.35, 1.4, 1.4],
    fine: (m) => { m.at(0.2).quad([-1.4, 0.4, 0.06], [1.4, 0.4, 0.06], [1.4, 4.7, 0.06], [-1.4, 4.7, 0.06]).at(0.95).slab(-1.7, 0.3, 0, -1.4, 5, 0.4).slab(1.4, 0.3, 0, 1.7, 5, 0.4).slab(-1.4, 4.7, 0, 1.4, 5, 0.4).at(1.05).slab(-1.9, 0, 0, 1.9, 0.38, 0.6).slab(-0.09, 0.4, 0.06, 0.09, 4.7, 0.22).slab(-1.4, 2.5, 0.06, 1.4, 2.65, 0.2); for (const s of [-1, 1]) slats(m, s > 0 ? 1.75 : -3.1, s > 0 ? 3.1 : -1.75, 0.5, 4.8, true); },
    plain: (m) => { m.at(0.95).slab(-1.7, 0, 0, 1.7, 5, 0.2).at(0.3).quad([-1.4, 0.4, 0.3], [1.4, 0.4, 0.3], [1.4, 4.7, 0.3], [-1.4, 4.7, 0.3]); for (const s of [-1, 1]) slats(m, s > 0 ? 1.75 : -3.1, s > 0 ? 3.1 : -1.75, 0.5, 4.8, false); },
  },
  doorway: { size: [6.6, 9.8, 1], stretch: [1.4, 1.35, 1.4], fine: (m) => { framed(m, 4.4, 6.2, 0, 0.9, 0.8, true); for (const s of [-1, 1]) m.at(1.08).slab(s > 0 ? 2.05 : -3.3, 6, 0, s > 0 ? 3.3 : -2.05, 6.5, 1); }, plain: (m) => framed(m, 4.4, 6.2, 0, 0.9, 0.8, false) },
  /** A door of tilted slats, so that the breeze comes through it. */
  door: {
    size: [4.4, 8.4, 0.6], stretch: [1.4, 1.35, 1.4],
    fine: (m) => { m.at(0.9).plate(dome(4.4, 6.2, 7), 0, 0.14); for (const s of [-1, 1]) { const a = s > 0 ? 0.05 : -2.15, b = s > 0 ? 2.15 : -0.05; slats(m, a, b, 2.6, 6.2, true, 0.1); m.at(1).slab(a, 0.1, 0.1, b, 2.5, 0.28).at(0.8).slab(a + 0.35, 0.5, 0.2, b - 0.35, 2.1, 0.34); } m.at(1.05).slab(-2.2, 6.2, 0, 2.2, 6.5, 0.5).at(0.4).slab(0.3, 3.9, 0.3, 0.6, 4.3, 0.6); },
    plain: (m) => m.at(0.9).plate(dome(4.4, 6.2, 2), 0, 0.3),
  },
  /** Where a house opens on the water. y = 0 is the foot of the arch. */
  watergate: { size: [10.4, 9, 0.9], stretch: 1.35, fine: (m) => framed(m, 8, 3.6, 0, 1.1, 0.75, true, 0.14), plain: (m) => framed(m, 8, 3.6, 0, 1.1, 0.75, false, 0.08) },
  grille: {
    size: [8, 7.6, 0.5], stretch: 1.35,
    fine: (m) => { for (let i = -5; i <= 5; i++) { const x = i * 0.68; m.at(0.9).slab(x - 0.07, 0, 0.12, x + 0.07, 3.6 + Math.sqrt(Math.max(0, 16 - x * x)) - 0.06, 0.3); } for (const y of [1.2, 3.6]) m.at(1.05).slab(-3.95, y, 0.1, 3.95, y + 0.2, 0.42); },
    plain: (m) => { for (const x of [-2.72, -1.36, 0, 1.36, 2.72]) m.at(0.92).quad([x - 0.1, 0, 0.3], [x + 0.1, 0, 0.3], [x + 0.1, 3.5 + Math.sqrt(16 - x * x), 0.3], [x - 0.1, 3.5 + Math.sqrt(16 - x * x), 0.3]); for (const y of [1.2, 3.6]) m.at(1).quad([-3.95, y, 0.36], [3.95, y, 0.36], [3.95, y + 0.2, 0.36], [-3.95, y + 0.2, 0.36]); },
  },
  /** A stone balcony on brackets, with turned balusters. Its floor is at y = 1.5. */
  balcony: {
    size: [9, 4.6, 3.4], stretch: [1.8, 1.4, 1.4],
    fine: (m) => { for (const x of [-3.3, 0, 3.3]) m.at(0.92).beam([x, 0.1, 0.1], [x, 1, 2], 0.7, 0.6).box(x - 0.35, 0.5, 0, x + 0.35, 1.1, 2.4, 'k'); m.at(1.06).box(-4.5, 1.05, 0, 4.5, 1.5, 3.4, 'k'); rail(m, -4.3, 4.3, 1.5, 3.1, 3, true, 11); for (const s of [-1, 1]) { m.at(1).box(s * 4.1 - 0.3, 1.5, 2.65, s * 4.1 + 0.3, 4.6, 3.35, 'b').at(1.04).box(s * 4.1 - 0.28, 4.15, 0, s * 4.1 + 0.28, 4.6, 2.65, 'k'); for (const z of [0.5, 1.2, 1.9]) m.lathe([[0.13, 1.5], [0.27, 2.4], [0.11, 3.4], [0.2, 4.2]], 6, undefined, s * 4.1, z); } },
    plain: (m) => { m.at(0.9).box(-3.5, 0.3, 0, 3.5, 1.05, 1.8, 'k').at(1.04).box(-4.5, 1.05, 0, 4.5, 1.5, 3.4, 'k'); rail(m, -4.3, 4.3, 1.5, 3.1, 3, false, 0); for (const s of [-1, 1]) m.at(0.85).box(s * 4.1 - 0.2, 1.5, 0, s * 4.1 + 0.2, 4.6, 3, 'kb'); },
  },
  balustrade: { size: [14, 3.6, 0.8], stretch: [1.4, 1.3, 1.3], fine: (m) => { rail(m, -7, 7, 0, 3.4, 0, true, 15); m.at(1.03).box(-0.5, 0, -0.4, 0.5, 3.6, 0.4, 'b'); }, plain: (m) => rail(m, -7, 7, 0, 3.4, 0, false, 0) },
  /** A moulding between two floors, and the one under the eaves with its row of blocks. */
  course: { size: [18, 0.9, 0.6], stretch: [1.7, 1.5, 1.5], plain: (m) => m.at(1.04).slab(-9, 0, 0, 9, 0.9, 0.45), fine: (m) => m.at(0.95).slab(-9, 0, 0, 9, 0.35, 0.35).at(1.07).slab(-9, 0.35, 0, 9, 0.9, 0.6) },
  cornice: { size: [16, 1.9, 1.3], stretch: [1.6, 1.7, 1.5], plain: (m) => m.at(0.98).slab(-8, 0.5, 0, 8, 1.9, 0.95), fine: (m) => { m.at(0.96).slab(-8, 0, 0, 8, 0.5, 0.4).at(1.07).slab(-8, 1.3, 0, 8, 1.9, 1.3).at(0.7).slab(-8, 0.5, 0, 8, 1.3, 0.3); for (let i = 0; i < 16; i++) m.at(1.03).slab(-7.8 + i, 0.55, 0.3, -7.2 + i, 1.3, 0.95); } },
  /** Cut stones up the edge of a wall: long and short by turns. Its edge is at +x. */
  quoins: { size: [3, 10, 0.5], stretch: [1.3, 1.5, 1.4], fine: (m) => { for (let i = 0; i < 8; i++) m.at(1 + 0.08 * chance(i, 5)).slab(i % 2 ? -0.5 : -1.5, i * 1.25 + 0.04, 0, 1.55, (i + 1) * 1.25 - 0.04, 0.45); }, plain: (m) => m.at(1.03).slab(-0.9, 0, 0, 1.5, 10, 0.3) },

  // ---------- The water ----------
  span: { size: [2 * REACH, 11, 24.6], stretch: [1.15, 1.15, 1.8], fine: (m) => span(m, 30, true), plain: (m) => span(m, 10, false) },
  parapet: { size: [2 * REACH, 9, 1.8], stretch: [1.15, 1.15, 1.4], fine: (m) => parapet(m, 30, false), plain: (m) => parapet(m, 8, false) },
  'parapet-broken': { size: [2 * REACH, 9, 1.8], stretch: [1.15, 1.15, 1.4], fine: (m) => parapet(m, 32, true), plain: (m) => parapet(m, 8, true) },
  /** Three posts driven in side by side and bound with rope. */
  mooring: {
    size: [2.6, 11, 2.4], stretch: 1.5,
    fine: (m) => { for (const [x, z, h, a] of [[-0.6, -0.4, 10, 0.1], [0.6, -0.4, 11, -0.1], [0, 0.65, 9.2, 0]]) m.at(0.9 + 0.1 * h / 10).beam([x * 1.5, -3, z * 1.5], [x + a, h, z], 0.75, 0.75); m.at(1.35).lathe([[1.25, 6], [1.45, 6.2], [1.25, 6.5], [1.45, 6.8], [1.2, 7.1]], 9); },
    plain: (m) => { for (const [x, z, h] of [[-0.6, -0.4, 10], [0.6, -0.4, 11], [0, 0.65, 9.2]]) m.at(1).beam([x * 1.5, -3, z * 1.5], [x, h, z], 0.75, 0.75); },
  },
  /** Two steps of gray stone beside an inn door, to get on a horse from. */
  'mounting-block': {
    size: [4.4, 2.6, 2.8], stretch: 1.3,
    fine: (m) => { m.at(0.98).box(-2.2, -1, -1.3, 0.7, 2.4, 1.3, 'b').at(1.07).box(-2.25, 2.4, -1.4, 0.75, 2.6, 1.4).at(0.94).box(0.7, -1, -1.1, 2.1, 1.15, 1.1, 'bl').at(1.04).box(0.7, 1.15, -1.2, 2.2, 1.35, 1.2, 'l'); },
    plain: (m) => m.at(1).box(-2.25, -1, -1.35, 0.75, 2.6, 1.35, 'b').box(0.75, -1, -1.15, 2.15, 1.35, 1.15, 'bl'),
  },

  // ---------- The square and its palaces ----------
  colonnade: { size: [BAY, HIGH, OUT + 0.7], stretch: 1.3, keep: 0.6, fine: (m) => walk(m, true), plain: (m) => walk(m, false) },
  'colonnade-broken': altaran['arcade-broken'],
  shaft: { size: [18, SH, 18], stretch: [1.8, 2, 1.8], keep: 0.9, fine: (m) => shaft(m, 20, true), plain: (m) => shaft(m, 9, false) },
  'shaft-broken': { size: [18, 42, 18], stretch: [1.8, 2, 1.8], fine: (m) => stump(m, 20), plain: (m) => stump(m, 8) },
  'tower-cone': { size: [21.2, 38, 21.2], stretch: [1.8, 1.7, 1.8], fine: (m) => cone(m, 20, true), plain: (m) => cone(m, 9, false) },
  'tower-ring': { size: [21.2, 6.7, 21.2], stretch: [1.8, 1.4, 1.8], keep: 0.7, fine: (m) => ring(m, true, false), plain: (m) => ring(m, false, false) },
  'tower-wall': { size: [18.6, 4.4, 18.6], stretch: [1.5, 1.4, 1.5], fine: (m) => ring(m, true, true), plain: (m) => ring(m, false, true) },
  'great-column': { size: [15, 90, 15], stretch: 1.2, keep: 0.9, fine: (m) => greatColumn(m, true), plain: (m) => greatColumn(m, false) },
  'great-column-broken': { size: [15, 40, 15], stretch: 1.2, fine: (m) => m.at(1).box(-7.5, -1, -7.5, 7.5, 2.5, 7.5, 'b').lathe([[7.2, 2.5], [6.4, 4.2], [6, 5.4], [5.8, 32], [3.4, 40], [0, 37]], 20, [1.03, 0.9, 0.97, 0.9, 1.05]), plain: (m) => m.at(0.98).box(-7.5, -1, -7.5, 7.5, 2.5, 7.5, 'b').lathe([[6.6, 2.5], [5.8, 32], [0, 39]], 9) },
  wreath: { size: [14, 4.2, 14], stretch: 1.3, fine: (m) => wreath(m, true), plain: (m) => wreath(m, false) },
};
