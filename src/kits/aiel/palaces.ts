// The great buildings of Rhuidean that nobody in the story has a name for. Nothing in that city is small, and hundreds of
// them line its streets (TSR 24, 58; TFoH 2), so each is two shapes here: its walls, and the cut glass that fills them.
import type { Mat } from '../../layers/settlements/kits';
import { common } from '../common';
import { Raise, type Form, type Forms, type Placed } from '../format';
import { chance, type Model, type V } from '../model';
import { CRYSTAL, MARBLE, RED, SEA } from './mats';
import { great } from './windows';

const TAU = Math.PI * 2;
/** Feet: a bay along a wall, and two storeys up it. */
const BAY = 44, ROW = 56;
/** How far the glass stands back from the face of the wall, and how thick a wall is that has lost its building. */
const IN = 1.8, THICK = 5;
interface Mass { nx: number; nz: number; rows: number; seed: number; /** How much of it still stands, 0 to 1. Without it, all. */ left?: number }

/** A wall seen from outside: `at` takes feet along it, up, and out of it. */
type Wall = (x: number, y: number, z: number) => V;
const sides = ({ nx, nz }: Mass): [Wall, number, number][] => {
  const w = nx * BAY, d = nz * BAY;
  return ([[0, d / 2, 0, nx], [0, -d / 2, Math.PI, nx], [-w / 2, 0, Math.PI / 2, nz], [w / 2, 0, -Math.PI / 2, nz]] as const).map(([dx, dz, turn, n], k) => { const c = Math.cos(turn), s = Math.sin(turn); return [(x, y, z) => [dx + x * c - z * s, y, dz + x * s + z * c], n, k]; });
};
/** The opening of a bay: half its width, its sill and its head over the foot of its row. One in six has no glass. */
const open = (k: number, i: number, r: number, seed: number) => ({ a: 13.5, lo: r ? 6 : 8, hi: 48, glass: chance(i * 7 + r * 3 + k, seed + 400) > 0.17 });
/** Fills the corners over an opening, so that it has a round head. */
const arch = (m: Model, at: Wall, x: number, a: number, hi: number, z: number, n: number) => {
  if (n === 1) { for (const s of [-1, 1]) { const c = at(x + s * a, hi, z), p = at(x + s * a, hi - 9, z), q = at(x + s * (a - 8), hi, z); if (s < 0) m.tri(c, p, q); else m.tri(c, q, p); } return; }
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const p = (j: number) => { const t = (j / n) * (Math.PI / 2); return at(x + s * a * Math.cos(t), hi - 14 + 14 * Math.sin(t), z); }, c = at(x + s * a, hi, z); if (s < 0) m.tri(c, p(i), p(i + 1)); else m.tri(c, p(i + 1), p(i)); }
};
const both = (m: Model, a: V, b: V, c: V, d: V) => m.quad(a, b, c, d).quad(d, c, b, a);

/** A building that is whole as far as it goes: a flat top at the height where the work stopped. */
function whole(m: Model, rich: boolean, M: Mass) {
  const H = M.rows * ROW, w = M.nx * BAY, d = M.nz * BAY;
  for (const [at, n, k] of sides(M)) {
    if (!rich) { // from afar: a wall, its bands, and a dark hole where there is no glass
      const e = (n * BAY) / 2;
      m.at(0.97).quad(at(-e, -10, 0), at(e, -10, 0), at(e, H, 0), at(-e, H, 0));
      for (let r = 0; r < M.rows; r++) {
        const y = r * ROW;
        m.at(1.05).quad(at(-e - 1.6, y + 50.5, 1.6), at(e + 1.6, y + 50.5, 1.6), at(e + 1.6, y + ROW, 1.6), at(-e - 1.6, y + ROW, 1.6)).at(1.1).quad(at(-e - 1.6, y + ROW, 1.6), at(e + 1.6, y + ROW, 1.6), at(e, y + ROW, 0), at(-e, y + ROW, 0));
        for (let i = 0; i < n; i++) { const { a, lo, hi, glass } = open(k, i, r, M.seed), x = (i - (n - 1) / 2) * BAY; if (!glass) m.at(0.22).quad(at(x - a, y + lo, 0.4), at(x + a, y + lo, 0.4), at(x + a, y + hi, 0.4), at(x - a, y + hi, 0.4)); arch(m.at(0.97), at, x, a, y + hi, 0.7, 1); }
      }
      continue;
    }
    const face = (x0: number, y0: number, x1: number, y1: number, z = 0) => m.quad(at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)), end = (n * BAY) / 2;
    for (let r = 0; r < M.rows; r++) {
      const y = r * ROW, { a, lo, hi } = open(k, 0, r, M.seed);
      m.at(0.97).quad(at(-end, y - (r ? 0 : 10), 0), at(end, y - (r ? 0 : 10), 0), at(end, y + lo, 0), at(-end, y + lo, 0)); face(-end, y + hi, end, y + ROW);
      for (let i = 0; i <= n; i++) m.at(0.94 + 0.1 * chance(i + r * 5, M.seed + k)).quad(at(Math.max(-end, (i - n / 2) * BAY - BAY / 2 + a), y + lo, 0), at(Math.min(end, (i - n / 2) * BAY + BAY / 2 - a), y + lo, 0), at(Math.min(end, (i - n / 2) * BAY + BAY / 2 - a), y + hi, 0), at(Math.max(-end, (i - n / 2) * BAY - BAY / 2 + a), y + hi, 0));
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * BAY;
        arch(m.at(1.02), at, x, a, y + hi, 0, 4);
        if (!open(k, i, r, M.seed).glass) m.at(0.2).quad(at(x - a, y + lo, -IN), at(x + a, y + lo, -IN), at(x + a, y + hi, -IN), at(x - a, y + hi, -IN));
        m.at(0.8).quad(at(x - a, y + lo, 0), at(x - a, y + lo, -IN), at(x - a, y + hi, -IN), at(x - a, y + hi, 0)).at(0.72).quad(at(x + a, y + lo, -IN), at(x + a, y + lo, 0), at(x + a, y + hi, 0), at(x + a, y + hi, -IN));
        m.at(1.08).quad(at(x - a, y + lo, 0), at(x + a, y + lo, 0), at(x + a, y + lo, -IN), at(x - a, y + lo, -IN)).at(0.5).quad(at(x - a, y + hi, -IN), at(x + a, y + hi, -IN), at(x + a, y + hi, 0), at(x - a, y + hi, 0));
      }
      // A band round the building at every second storey, and a shaft up each pier.
      const band = (y0: number, y1: number, z: number, t: number) => { m.at(t).quad(at(-end - z, y0, z), at(end + z, y0, z), at(end + z, y1, z), at(-end - z, y1, z)); m.at(t * 1.06).quad(at(-end - z, y1, z), at(end + z, y1, z), at(end, y1, 0), at(-end, y1, 0)); m.at(t * 0.6).quad(at(-end, y0, 0), at(end, y0, 0), at(end + z, y0, z), at(-end - z, y0, z)); };
      band(y + 50, y + 52.5, 1, 1); band(y + 52.5, y + ROW, 2, 1.05);
      for (let i = 1; i < n; i++) { const x = (i - n / 2) * BAY; m.at(1.04).quad(at(x - 2.6, y, 1), at(x + 2.6, y, 1), at(x + 2.6, y + 50, 1), at(x - 2.6, y + 50, 1)).at(0.86).quad(at(x - 2.6, y, 0), at(x - 2.6, y, 1), at(x - 2.6, y + 50, 1), at(x - 2.6, y + 50, 0)).at(0.8).quad(at(x + 2.6, y, 1), at(x + 2.6, y, 0), at(x + 2.6, y + 50, 0), at(x + 2.6, y + 50, 1)); }
    }
  }
  m.at(0.9).quad([-w / 2, H, d / 2], [w / 2, H, d / 2], [w / 2, H, -d / 2], [-w / 2, H, -d / 2]);
}
/** The cut glass of the same building. Each pane catches the light its own way. */
function panes(m: Model, rich: boolean, M: Mass) {
  for (const [at, n, k] of sides(M)) for (let r = 0; r < M.rows; r++) for (let i = 0; i < n; i++) {
    const { a, lo, hi, glass } = open(k, i, r, M.seed), x = (i - (n - 1) / 2) * BAY, y = r * ROW, z = rich ? -IN : 0.5; // from afar the walls have no openings to stand back in
    if (!glass) continue;
    if (!rich) { m.at(0.84 + 0.3 * chance(i + 9 * r, M.seed + k)).quad(at(x - a, y + lo, z), at(x + a, y + lo, z), at(x + a, y + hi, z), at(x - a, y + hi, z)); continue; }
    for (let u = 0; u < 2; u++) for (let v = 0; v < 3; v++) { // facets, each raised to a point
      const x0 = x - a + u * a, x1 = x0 + a, y0 = y + lo + (v * (hi - lo)) / 3, y1 = y0 + (hi - lo) / 3, s = i * 31 + r * 7 + u * 3 + v, c = at(x0 + a * (0.35 + 0.3 * chance(s, M.seed + 1)), y0 + ((hi - lo) / 3) * (0.35 + 0.3 * chance(s, M.seed + 2)), z + 1.1);
      const q = [at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)];
      for (let e = 0; e < 4; e++) m.at([0.72, 0.95, 1.28, 0.86][e] * (0.88 + 0.26 * chance(s + e, M.seed + 3))).tri(q[e], q[(e + 1) % 4], c);
    }
  }
}
/** What the fight left of such a building: walls that slope down to where it was struck, with empty gaps, over the heap inside. */
function wreck(m: Model, rich: boolean, M: Mass) {
  const H = M.rows * ROW, w = M.nx * BAY, d = M.nz * BAY, a = chance(M.seed, 410) * TAU, c = Math.cos(a), s = Math.sin(a), left = M.left ?? 0.5;
  /** Height that stands at a point: full on the far side from the blow. */
  const top = (x: number, z: number, j: number) => { const t = (x * c) / (w / 2) + (z * s) / (d / 2); return Math.max(5, Math.min(H, H * (left + 0.42 * t) + (rich ? 20 : 12) * (chance(j, M.seed + 5) - 0.5) + 16 * Math.sin(j * 1.7 + M.seed))); };
  if (!rich) { // from afar: broken walls of one sheet a bay, seen from both sides, with dark holes, and the heap
    for (const [at, n, k] of sides(M)) for (let i = 0; i < n; i++) {
      const l = (i - n / 2) * BAY, e = l + BAY, y = (x: number) => { const p = at(x, 0, 0); return top(p[0], p[2], 900 + Math.round(p[0]) + Math.round(p[2])); }, a = y(l), b = y(e);
      both(m.at(0.95), at(l, -10, 0), at(e, -10, 0), at(e, b, 0), at(l, a, 0));
      for (let r = 0; r < M.rows; r++) { const { lo, hi } = open(k, i, r, M.seed), v = r * ROW; if (Math.min(a, b) > v + hi - 6) m.at(0.3).quad(at(l + 8.5, v + lo, 0.6), at(e - 8.5, v + lo, 0.6), at(e - 8.5, v + hi, 0.6), at(l + 8.5, v + hi, 0.6)); }
    }
    const sx = w / M.nx, sz = d / M.nz;
    for (let r = 1; r < M.rows; r++) for (let i = 0; i < M.nx; i++) for (let j = 0; j < M.nz; j++) { const x = (i - (M.nx - 1) / 2) * sx, z = (j - (M.nz - 1) / 2) * sz, y = r * ROW; if (top(x, z, 3) > y + 42) both(m.at(0.86), [x - sx / 2, y, z + sz / 2], [x + sx / 2, y, z + sz / 2], [x + sx / 2, y, z - sz / 2], [x - sx / 2, y, z - sz / 2]); }
    mound(m, rich, w - 2 * THICK, d - 2 * THICK, 0.16 * H + 10, M.seed, 4);
    return;
  }
  for (const [at, n, k] of sides(M)) {
    const half = (n * BAY) / 2, tops = Array.from({ length: n * 4 + 1 }, (_, j) => { const p = at(-half + (j * BAY) / 4, 0, 0); return top(p[0], p[2], j % (n * 4) ? j + k * 40 : 900 + Math.round(p[0]) + Math.round(p[2])); });
    const on = (x: number) => { const u = Math.min(n * 4 - 0.001, Math.max(0, ((x + half) / BAY) * 4)), j = Math.floor(u); return tops[j] + (tops[j + 1] - tops[j]) * (u - j); };
    /** A piece of wall with its broken top, both faces of it. */
    const piece = (x0: number, x1: number, y0: number, y1: number, tone: number) => {
      const t0 = Math.min(y1, on(x0)), t1 = Math.min(y1, on(x1));
      if (t0 <= y0 && t1 <= y0) return;
      const u0 = Math.max(y0, t0), u1 = Math.max(y0, t1);
      m.at(tone).quad(at(x0, y0, 0), at(x1, y0, 0), at(x1, u1, 0), at(x0, u0, 0)).at(tone * 0.78).quad(at(x1, y0, -THICK), at(x0, y0, -THICK), at(x0, u0, -THICK), at(x1, u1, -THICK));
      if (t0 < y1 || t1 < y1) m.at(1.1).quad(at(x0, u0, 0), at(x1, u1, 0), at(x1, u1, -THICK), at(x0, u0, -THICK));
    };
    for (let r = 0; r < M.rows; r++) for (let i = 0; i < n; i++) {
      const y = r * ROW, x = (i - (n - 1) / 2) * BAY, { a: A, lo, hi } = open(k, i, r, M.seed), l = x - BAY / 2, e = x + BAY / 2, t = (v: number) => (rich ? 0.9 + 0.14 * chance(i * 5 + r * 3 + v, M.seed + k) : 0.96), foot = r ? y : -10;
      piece(l, x - A, foot, y + ROW, t(0)); piece(x + A, e, foot, y + ROW, t(1)); piece(x - A, x + A, foot, y + lo, t(2));
      if (on(x) > y + hi) { arch(m.at(t(3)), at, x, A, y + hi, 0, 2); piece(x - A, x, y + hi, y + ROW, t(3)); piece(x, x + A, y + hi, y + ROW, t(3)); m.at(0.5).quad(at(x - A, y + hi, -THICK), at(x + A, y + hi, -THICK), at(x + A, y + hi, 0), at(x - A, y + hi, 0)); }
      for (const u of [-1, 1]) { const q = Math.min(y + hi, on(x + u * A)); if (q <= y + lo) continue; const p = [at(x + u * A, y + lo, 0), at(x + u * A, y + lo, -THICK), at(x + u * A, q, -THICK), at(x + u * A, q, 0)] as const; m.at(0.68); if (u < 0) m.quad(p[0], p[1], p[2], p[3]); else m.quad(p[1], p[0], p[3], p[2]); }
      if (on(x) > y + lo) m.at(1.05).quad(at(x - A, y + lo, 0), at(x + A, y + lo, 0), at(x + A, y + lo, -THICK), at(x - A, y + lo, -THICK));
      if (rich && on(x) > y + ROW) m.at(1.05).quad(at(l, y + 52, 1.6), at(e, y + 52, 1.6), at(e, y + ROW, 1.6), at(l, y + ROW, 1.6)).at(1.1).quad(at(l, y + ROW, 1.6), at(e, y + ROW, 1.6), at(e, y + ROW, 0), at(l, y + ROW, 0)).at(0.55).quad(at(l, y + 52, 0), at(e, y + 52, 0), at(e, y + 52, 1.6), at(l, y + 52, 1.6));
    }
    // The ends of a wall, where the next one has fallen lower.
    for (const u of [-1, 1]) { const x = u * half, t = on(x), q = [at(x, -10, 0), at(x, -10, -THICK), at(x, t, -THICK), at(x, t, 0)] as const; m.at(0.85); both(m, q[0], q[1], q[2], q[3]); }
  }
  // Pieces of its floors still hang on to the side that stands.
  const nx = M.nx, nz = M.nz, sx = (w - 2 * THICK) / nx, sz = (d - 2 * THICK) / nz;
  for (let r = 1; r < M.rows; r++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = (i - (nx - 1) / 2) * sx, z = (j - (nz - 1) / 2) * sz;
    if (top(x, z, 3) < r * ROW + 34 + (rich ? 20 * (chance(i, j + M.seed) - 0.5) : 0)) continue;
    m.at(0.86).box(x - sx / 2, r * ROW - 2, z - sz / 2, x + sx / 2, r * ROW, z + sz / 2, rich ? '' : 'lrkf');
  }
  mound(m, rich, w - 2 * THICK, d - 2 * THICK, 0.16 * H + 10, M.seed, 38);
}
/** A heap of broken stone: a hill of it, with blocks and slabs that stick out. */
function mound(m: Model, rich: boolean, w: number, d: number, h: number, seed: number, stones = rich ? 46 : 5) {
  const gx = rich ? 16 : 6, gz = rich ? 12 : 5, H = (i: number, j: number): V => {
    const u = (i / gx) * 2 - 1, v = (j / gz) * 2 - 1, r = Math.max(Math.abs(u), Math.abs(v)) * 0.55 + Math.hypot(u, v) * 0.45, lump = 0.7 + 0.3 * Math.sin(u * 4 + seed) * Math.cos(v * 3.4 + seed * 2);
    return [(u * w) / 2, r >= 1 || !i || !j || i === gx || j === gz ? -3 : h * Math.max(0, 1 - r) ** 0.8 * lump + (rich ? 0.16 * h * (chance(i, j + seed) - 0.5) : 0), (v * d) / 2];
  };
  for (let i = 0; i < gx; i++) for (let j = 0; j < gz; j++) { const a = H(i, j + 1), b = H(i + 1, j + 1), c = H(i + 1, j), e = H(i, j); m.at(rich ? 0.7 + 0.34 * chance(i + 7, j + seed) : 0.84).tri(a, b, c).at(rich ? 0.7 + 0.34 * chance(i + 70, j + seed) : 0.88).tri(a, c, e); }
  const n = stones;
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + seed, r = Math.sqrt((k + 0.4) / 46) * (rich ? 0.94 : 2), x = (r * Math.cos(a) * w) / 2, z = (r * Math.sin(a) * d) / 2, y = h * Math.max(0, 1 - r) ** 0.8 * 0.72, big = (rich ? 1 : 1.15) * (4 + 15 * chance(k, seed + 20) ** 2), t = chance(k, seed + 21) * TAU, tilt = (chance(k, seed + 22) - 0.5) * 1.3, c = Math.cos(t), s = Math.sin(t);
    // A slab on its side: a beam from one end to the other, which leans.
    m.at(0.86 + 0.26 * chance(k, seed + 23)).beam([x - c * big, y - tilt * big, z - s * big], [x + c * big, y + tilt * big, z + s * big], big * (0.5 + 0.5 * chance(k, seed + 24)), big * (0.6 + 0.7 * chance(k, seed + 25)));
  }
}
const size = ({ nx, nz, rows }: Mass) => [nx * BAY, rows * ROW, nz * BAY] as const;
const form = (M: Mass, draw: (m: Model, rich: boolean, M: Mass) => void, keep = 2.4): Form => ({ size: size(M), stretch: [1.6, 1.5, 1.6], keep, fine: (m) => draw(m, true, M), plain: (m) => draw(m, false, M) });

/** The plans that the city is made of, and how high two storeys are in all of them. */
export const MASSES: Record<'broad' | 'tall' | 'low' | 'slab' | 'keep', Mass> = {
  broad: { nx: 7, nz: 4, rows: 3, seed: 3 }, tall: { nx: 4, nz: 3, rows: 5, seed: 8 }, low: { nx: 5, nz: 4, rows: 2, seed: 12 }, slab: { nx: 6, nz: 2, rows: 4, seed: 17 }, keep: { nx: 3, nz: 3, rows: 3, seed: 21 },
};
const LEFT = { broad: 0.5, tall: 0.46, low: 0.6, slab: 0.52, keep: 0.5 };

/** Courses that step up and down where the masons stopped, all round the top of a building 200 by 140. */
const rim = (m: Model, rich: boolean) => {
  const W = 200, D = 140, t = 6, step = rich ? 10 : 28;
  for (const [dx, dz, turn, run] of [[0, D / 2, 0, W], [0, -D / 2, Math.PI, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D]] as const) {
    const c = Math.cos(turn), s = Math.sin(turn), n = Math.round(run / step);
    const high = (i: number) => { const u = ((i + 0.5) / n) * (run / 20), k = Math.floor(u); return Math.max(0, Math.round(7 * chance(k + run, 420 + Math.round(turn * 9)) - 0.6 + (rich ? 1.4 * chance(i, 421) : 0))) * 5.6; };
    for (let i = 0; i < n; i++) {
      const y = high(i), a = -run / 2 + (i * run) / n, b = a + run / n;
      if (!y) continue;
      const at = (x: number, h: number, z: number): V => [dx + x * c - z * s, h, dz + x * s + z * c];
      if (!rich) { m.at(1).quad(at(a, 0, 0), at(b, 0, 0), at(b, y, 0), at(a, y, 0)).at(0.92).quad(at(a, y, 0), at(b, y, 0), at(b, 0, -2 * t), at(a, 0, -2 * t)); continue; }
      m.at(0.97 + 0.06 * chance(i, 422)).quad(at(a, 0, 0), at(b, 0, 0), at(b, y, 0), at(a, y, 0)).at(0.8).quad(at(b, 0, -t), at(a, 0, -t), at(a, y, -t), at(b, y, -t)).at(1.1).quad(at(a, y, 0), at(b, y, 0), at(b, y, -t), at(a, y, -t));
      for (const [x, j, l] of [[a, i - 1, true], [b, i + 1, false]] as const) { const low = j < 0 || j >= n ? 0 : Math.min(y, high(j)); if (low >= y) continue; m.at(0.86); if (l) m.quad(at(x, low, -t), at(x, low, 0), at(x, y, 0), at(x, y, -t)); else m.quad(at(x, low, 0), at(x, low, -t), at(x, y, -t), at(x, y, 0)); }
    }
  }
  // Piers of the storey that was begun, and blocks that were never set.
  if (rich) for (let i = 0; i < 12; i++) { const x = ((i % 4) - 1.5) * 44, z = (Math.floor(i / 4) - 1) * 40; m.at(1).box(x - 4, 0, z - 4, x + 4, 5.6 * Math.floor(1 + 4 * chance(i, 423)), z + 4, 'b'); m.at(1.05).box(x + 12, 0, z + 6, x + 17, 3, z + 9, 'b'); }
  else for (const i of [4, 9, 2, 7]) { const x = ((i % 4) - 1.5) * 44, z = (Math.floor(i / 4) - 1) * 40; m.at(1).box(x - 5, 0, z - 5, x + 5, 20, z + 5, 'b'); }
};
/** One of the great columns, which came down whole and broke into drums across the street. */
const drums = (m: Model, rich: boolean) => {
  const n = rich ? 24 : 8, R = 24;
  let x = -150;
  for (let k = 0; k < (rich ? 7 : 3); k++) {
    const long = rich ? 30 + 16 * chance(k, 430) : 90, z = 9 * (chance(k, 431) - 0.5), sink = 2 + 3 * chance(k, 432), t = (chance(k, 433) - 0.5) * 0.34, c = Math.cos(t), s = Math.sin(t), r = R * (1 - k * 0.018);
    const at = (u: number, a: number, q: number): V => { const p = q * Math.cos(a), h = r - sink + q * Math.sin(a), l = u + (rich && Math.abs(u) > 1 ? Math.sign(u) * 4 * (chance(Math.round(a * 50), k + 434) - 0.5) : 0); return [x + long / 2 + l * c - p * s, Math.max(-1, h), z + l * s + p * c]; };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, h = long / 2 - 1.5;
      m.at(rich ? (i % 2 ? 1.05 : 0.94) : 1).quad(at(-h, a, r), at(h, a, r), at(h, b, r), at(-h, b, r)).at(1.08).tri(at(h, a, r), at(h, 0, 0), at(h, b, r)).at(0.9).tri(at(-h, 0, 0), at(-h, a, r), at(-h, b, r));
    }
    x += long + 3 + 6 * chance(k, 435);
  }
};
/** What the lightning jumbled together on the plaza: rods, rings, blocks and sheets, end over end. */
const tangle = (m: Model, n: number, seed: number) => {
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996, r = Math.sqrt((k + 0.5) / n), x = 11 * r * Math.cos(a), z = 11 * r * Math.sin(a), y = 6.5 * (1 - r) * (0.6 + 0.4 * chance(k, seed)) + 0.5, kind = chance(k, seed + 1) * (n < 30 ? 0.7 : 1), t = chance(k, seed + 2) * TAU, e = (chance(k, seed + 3) - 0.35) * 1.6, l = 1.2 + 2.6 * chance(k, seed + 4), d: V = [Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e)];
    m.at(0.78 + 0.4 * chance(k, seed + 5));
    if (kind < 0.72) m.beam([x - d[0] * l, Math.max(0, y - d[1] * l), z - d[2] * l], [x + d[0] * l, y + d[1] * l, z + d[2] * l], kind < 0.35 ? 0.35 : 1.5, kind < 0.35 ? 0.35 : kind < 0.55 ? 0.3 : 1.3);
    else { const s = 6, R = l * 0.8, u: V = [-Math.sin(t), 0, Math.cos(t)], p = (i: number): V => { const b = (i / s) * TAU; return [x + R * (Math.cos(b) * u[0] + Math.sin(b) * d[0]), Math.max(0.1, y + R * Math.sin(b) * (d[1] + 0.35)), z + R * (Math.cos(b) * u[2] + Math.sin(b) * d[2])]; }; for (let i = 0; i < s; i++) m.beam(p(i), p(i + 1), 0.3, 0.3, false); }
  }
};

export const palaces: Forms = {
  ...Object.fromEntries(Object.entries(MASSES).flatMap(([id, M]) => [[`mass-${id}`, form(M, whole, 3.2)], [`mass-${id}-glass`, form(M, panes, 1.6)], [`wreck-${id}`, form({ ...M, left: LEFT[id as keyof typeof LEFT] }, wreck, 3)]])),
  /** The ragged edge of a storey that was never finished, for the top of any of them. */
  'rim-ragged': { size: [200, 44, 140], stretch: 3, keep: 2, fine: (m) => rim(m, true), plain: (m) => rim(m, false) },
  'heap-great': { size: [260, 52, 200], stretch: 2, keep: 3, fine: (m) => mound(m, true, 260, 200, 52, 5), plain: (m) => mound(m, false, 260, 200, 52, 5) },
  'heap-spilt': { size: [150, 26, 110], stretch: 2.2, keep: 2, fine: (m) => mound(m, true, 150, 110, 26, 9), plain: (m) => mound(m, false, 150, 110, 26, 9) },
  'column-toppled': { size: [320, 48, 58], stretch: 1.4, keep: 2, fine: (m) => drums(m, true), plain: (m) => drums(m, false) },
  tangle: { size: [24, 9, 24], stretch: 2, keep: 0.5, fine: (m) => tangle(m, 90, 440), plain: (m) => tangle(m, 19, 440) },
};

/** Feet that a palace takes, and what the fight left of it. */
export type Fate = 'whole' | 'marred' | 'heap';
type Plan = keyof typeof MASSES;
const PLANS: readonly (readonly [Plan, number])[] = [['broad', 30], ['tall', 17], ['low', 15], ['slab', 20], ['keep', 18]];
const GLASS: readonly (readonly [Mat, number, number])[] = [[CRYSTAL, 0.95, 50], ['crystal|sky', 1, 18], ['crystal|blue', 1.1, 14], ['crystal|red', 0.9, 7], ['crystal|gold', 1, 7]];
const drawn = <T extends readonly unknown[]>(list: readonly T[], v: number): T => { const of = (t: T) => t[t.length - 1] as number; let left = v * list.reduce((s, t) => s + of(t), 0); return list.find((t) => (left -= of(t)) < 0) ?? list[0]; };

/** One of the palaces that nobody in the story stops at, its front to +z. All chance comes from `seed`, so that it is the same building before the fight and after it. */
export function nameless(parts: Forms, seed: number, fate: Fate): { parts: Placed[]; ground: readonly [number, number] } {
  const b = Raise.from('aiel', parts, common, seed), r = Array.from({ length: 16 }, () => b.rng()), plan = drawn(PLANS, r[0])[0], M = MASSES[plan], [W, H, D] = size(M);
  const w = W * (0.96 + 0.42 * r[1]), d = D * (1.05 + 0.38 * r[2]), h = H * (0.92 + 0.38 * r[3]), shade = 0.94 + 0.12 * r[4], [glass, light] = drawn(GLASS, r[5]), top = r[6], ground = [w + 30, d + 40] as const;
  const body = r[15] < 0.07 ? CRYSTAL : MARBLE, tower = r[7] < 0.3, columns = r[8] < 0.24 && plan !== 'keep' ? (r[8] < 0.1 ? 2 : 1) : 0, hue = [RED, MARBLE, SEA][Math.floor(r[9] * 3)], bright = hue === RED ? 1.3 : hue === SEA ? 1.6 : 1, tall = 400 + 400 * r[10] ** 1.3;
  const mass = (name: Plan, y: number, size: [number, number, number], z = 0) => b.put(`mass-${name}`, body, 0, y, z, { size, seen: 0, shade }).put(`mass-${name}-glass`, glass, 0, y, z, { size, seen: 0, shade: light });
  const front = b.from(0, 0, d / 2), post = (x: number) => front.put('column-colossal', hue, x, 0, -6, { size: [52, Math.min(330, h * 1.25), 52], seen: 0, shade: bright });
  if (fate === 'heap') {
    b.put('heap-great', MARBLE, 0, 0, 0, { size: [w * 1.15, 22 + h * 0.16, d * 1.2], turn: r[11] < 0.5 ? 0 : Math.PI, seen: 0, shade: shade * 0.97 });
    if (r[12] < 0.55) b.put('wreck-keep', MARBLE, (r[13] - 0.5) * w * 0.5, 0, (r[14] - 0.5) * d * 0.3, { size: [132 * 0.9, h * 0.62, 132 * 0.9], turn: r[13] * 6, seen: 0, shade });
    front.put('heap-spilt', r[9] < 0.3 ? hue : MARBLE, (r[13] - 0.5) * w * 0.7, 0, 26, { turn: 0.3 * (r[12] - 0.5), seen: 0, shade: r[9] < 0.3 ? bright * 0.95 : shade }).put('heap-spilt', CRYSTAL, (r[14] - 0.5) * w * 0.5, 0.5, -d * 0.2, { size: [90, 22, 70], turn: 1 + r[12], seen: 20, shade: 0.9 });
    return { parts: b.parts, ground };
  }
  if (fate === 'marred') {
    b.put(`wreck-${plan}`, body, 0, 0, 0, { size: [w, h, d], turn: r[11] < 0.5 ? 0 : Math.PI, seen: 0, shade });
    front.put('heap-spilt', MARBLE, (r[13] - 0.5) * w * 0.6, 0, 14, { size: [Math.min(w, 190), 24, 90], seen: 0, shade: shade * 0.97 });
    if (columns) { for (const s of columns === 2 ? [-1, 1] : [1]) if (r[12] < 0.4) post(s * (w / 2 - 10)); else front.put('column-toppled', hue, s * w * 0.2, 0, 44 + 30 * r[13], { turn: 0.5 * (r[14] - 0.5), seen: 0, shade: bright }); }
    if (tower) b.put('tower-spiral', MARBLE, (r[13] < 0.5 ? -1 : 1) * (w / 2 - 16), 0, -d / 2 + 16, { size: [44, tall * (0.3 + 0.4 * r[12]), 44], seen: 0, shade });
    return { parts: b.parts, ground };
  }
  mass(plan, 0, [w, h, d]);
  let high = h;
  if (top > 0.72 && plan !== 'slab') { const k = 0.6 + 0.12 * r[11], up = 112 * (0.8 + 0.5 * r[12]); mass(plan === 'tall' ? 'keep' : 'low', h, [w * k, up, d * k], -d * (1 - k) * 0.3); high = h + up; if (r[13] < 0.5) b.put('rim-ragged', body, 0, high, -d * (1 - k) * 0.3, { size: [w * k, 34, d * k], seen: 0, shade }); }
  else if (top < 0.55) b.put('rim-ragged', body, 0, h, 0, { size: [w, 30 + 26 * r[11], d], turn: r[12] < 0.5 ? 0 : Math.PI, seen: 0, shade }); // never finished
  else if (top < 0.64) b.put('dome-low', body, 0, h, 0, { size: [Math.min(w, 140) * 0.9, 20, Math.min(d, 140) * 0.9], seen: 0, shade });
  if (tower) for (const s of r[7] < 0.08 ? [-1, 1] : [r[13] < 0.5 ? -1 : 1]) b.put('tower-spiral', body, s * (w / 2 - 16), 0, -d / 2 + 16, { size: [42 + 18 * r[14], tall, 42 + 18 * r[14]], turn: r[12] * 6, seen: 0, shade });
  // Some towers were given their spires, and some look broken off.
  if (tower && r[10] > 0.45 && r[11] < 0.6) for (const s of r[7] < 0.08 ? [-1, 1] : [r[13] < 0.5 ? -1 : 1]) b.put('tower-spire', body, s * (w / 2 - 16), tall - 4, -d / 2 + 16, { size: [42 + 18 * r[14], 90 + 50 * r[12], 42 + 18 * r[14]], turn: r[12] * 6, seen: 0, shade });
  if (columns) for (const s of columns === 2 ? [-1, 1] : [1]) post(s * (w / 2 - 12));
  // A great window over the door, in a field of bare wall.
  if (r[14] < 0.42) { const k = Math.min(2.4, (w / 2 - 20) / 20), y = 50 + 12 * r[11]; front.put('box', body, 0, y - 6, 0.5, { size: [20 * k + 14, 25 * k + 14, 5], seen: 0, shade }); great(front, 0, y, k, (['blue', 'red', 'dawn', 'night'] as const)[Math.floor(r[13] * 4)], 3.2); }
  front.put('box', body, 0, 0, 1.5, { size: [38, 46, 6], seen: 20, shade }).put('arch-open', body, 0, 2, 4.6, { size: [24, 38, 2.4], seen: 12, shade: 1 }).put('box', body, 0, -2, 12, { size: [64, 4, 24], seen: 14, shade: 0.98 }).put('box', body, 0, 2, 8, { size: [52, 2.2, 14], seen: 12, shade: 1 });
  return { parts: b.parts, ground };
}
/** Where one was begun and left: the first courses of its walls, and blocks that were never set. */
export function begun(parts: Forms, seed: number): Placed[] {
  const b = Raise.from('aiel', parts, common, seed), w = b.between(200, 300), d = b.between(130, 190);
  return b.put('rim-ragged', MARBLE, 0, 0, 0, { size: [w, b.between(40, 70), d], seen: 0, shade: b.between(0.92, 1.03) }).parts;
}
