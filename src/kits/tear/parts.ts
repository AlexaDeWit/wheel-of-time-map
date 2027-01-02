// Tear's own parts. From the books: roofs of tile or slate whose sharp corners turn up, some rising to a point, wood and
// rough stone, platform clogs for the mud, herbs in a wise woman's windows, painted columns. How they are put together is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, SLATES, hipped, pitched, pitchedSize } from '../roofs';
import { parts as rivers } from '../two-rivers/parts';

/** A corner that turns up. `corners()` in build.ts lays these over the foot of a hip roof: `sweep-r` and `sweep-l` carry the
 *  two slopes up to it, and `horn` rides the seam between them. All three follow the same curve, each stretched to the
 *  roof's own slopes, so that they meet on a roof of any shape. */
export const SWEEP = { long: 12, high: 4.4, run: 4, /** How far the corner moves along the eaves on the way up. */ inset: 3.75, /** Shares of run and height. */ out: 0.24, lift: 0.48 };
const PROUD = 0.55;
/** How far up and out a corner is bent, v from 0 at the top of the piece to 1 at the eaves. */
const bend = (v: number) => v ** 1.6;

function sweep(m: Model, s: 1 | -1, rich: boolean) {
  const { long: L, high: H, run: D, inset: I, out, lift } = SWEEP, N = rich ? 9 : 3, M = rich ? 3 : 1;
  const at = (u: number, v: number, more = 0): V => {
    const k = u ** 1.9 * bend(v), x = -L / 2 + u * (L - I * (1 - v)) + I * out * k;
    return [s * x, H * (1 - v) + H * lift * k - 0.2 + (PROUD + 0.2) * Math.min(1, u * 1.6) + more, D * v + D * out * k];
  };
  const q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(b, a, d, c));
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N, c = a + 0.6 / N;
    for (let k = 0; k < M; k++) {
      const v = k / M, w = (k + 1) / M, lip = rich ? 0.16 : 0, tone = rich ? 1 + 0.05 * (chance(i, k) - 0.5) : 0.93;
      if (!rich) { m.at(tone); q(at(a, w), at(b, w), at(b, v), at(a, v)); continue; }
      m.at(tone); q(at(a, w, lip), at(c, w, lip + 0.18), at(c, v, 0.1), at(a, v));
      m.at(tone * 0.82); q(at(c, w, lip + 0.18), at(b, w, lip), at(b, v), at(c, v, 0.1));
      m.at(0.5); q(at(a, w, -0.05), at(b, w, -0.05), at(b, w, lip), at(a, w, lip));
    }
    m.at(0.55); q(at(a, 1, -0.6), at(b, 1, -0.6), at(b, 1), at(a, 1));
    m.at(0.5); q(at(b, 1, -0.6), at(a, 1, -0.6), at(a, 0, -0.6), at(b, 0, -0.6));
  }
}
/** The ridge down a corner, ending in a curl. Its run is the whole way from the top of the sweep out to the corner. */
function horn(m: Model, rich: boolean) {
  const { high: H, out, lift } = SWEEP, D = 5.5, n = rich ? 8 : 3, r = 0.62, pts: V[] = [];
  for (let i = 0; i <= n; i++) { const v = i / n; pts.push([0, H * (1 - v) + H * lift * bend(v) + PROUD + 0.15, D * v + D * out * bend(v)]); }
  const [, y, z] = pts[n];
  pts.push([0, y + 0.75, z + 0.75], ...(rich ? [[0, y + 1.5, z + 1] as V] : []));
  for (let i = 1; i < pts.length; i++) { const thin = i > n ? 0.66 : 1; m.at(i % 2 || !rich ? 0.9 : 0.82).beam(pts[i - 1], pts[i], r * thin, r * 1.25 * thin, i === 1 || i === pts.length - 1); }
}
/** A tiled pyramid whose sides hollow in as they rise to a point, its corners turned up. */
function peak(m: Model, rich: boolean) {
  const S = 10, H = 17, rows = rich ? 9 : 3, cols = rich ? 7 : 2;
  const half = (t: number) => S * (0.03 + 0.97 * t ** 1.35);
  for (let f = 0; f < 4; f++) {
    const c = [1, 0, -1, 0][f], s = [0, 1, 0, -1][f];
    const at = (u: number, t: number, more = 0): V => { const k = Math.abs(u) ** 3 * Math.max(0, (t - 0.7) / 0.3) ** 1.5, h = half(t) * (1 + 0.1 * k), x = u * h, y = H * (1 - t) + 2.2 * k + more; return [x * c + h * s, y, -x * s + h * c]; };
    for (let k = 0; k < rows; k++) for (let i = 0; i < cols; i++) {
      const a = -1 + (2 * i) / cols, b = a + 2 / cols, v = k / rows, w = (k + 1) / rows, lip = rich ? 0.24 : 0;
      m.at(rich ? 0.97 + 0.12 * (chance(i + f * 9, k) - 0.5) : 0.93).quad(at(a, w, lip), at(b, w, lip), at(b, v, 0.02), at(a, v, 0.02));
      if (rich) m.at(0.5).quad(at(a, w, -0.05), at(b, w, -0.05), at(b, w, lip), at(a, w, lip));
      if (k === rows - 1) m.at(0.5).quad(at(b, 1, -0.45), at(a, 1, -0.45), [0, 1, 0], [0, 1, 0]).quad(at(a, 1, -0.45), at(b, 1, -0.45), at(b, 1), at(a, 1));
    }
    if (rich) for (let k = 0; k < rows; k++) m.at(k % 2 ? 0.86 : 0.8).beam(at(1, k / rows, 0.25), at(1, (k + 1) / rows, 0.35), 0.5, 0.6, k === rows - 1);
  }
  m.at(0.85).lathe([[0.55, H - 0.6], [0.5, H + 0.2], [0.8, H + 0.7], [0.5, H + 1.2], [0.16, H + 1.6], [0, H + 3]], rich ? 8 : 4);
}
const arc = (r: number, a: number, x = 0, y = 1.15): [number, number] => [x + r * Math.cos(a), y + r * Math.sin(a)];
/** A moon as far as `k`: 0 is new, 1 is full. */
const moon = (m: Model, r: number, k: number, x: number, y: number, n: number) => { for (let i = 0; i < n; i++) { const p = (j: number, f: number): V => { const a = -Math.PI / 2 + (j / n) * Math.PI; return [x + r * Math.cos(a) * f, y + r * Math.sin(a), 0.1]; }, f = 1 - 2 * k; m.quad(p(i, f), p(i, 1), p(i + 1, 1), p(i + 1, f)); } };
const emblem = (fine: (m: Model, rich: boolean) => void): Form => ({ size: [2.6, 2.2, 0.16], stretch: 1.3, fine: (m) => fine(m, true), plain: (m) => fine(m, false) });
const star = (m: Model) => { for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * Math.PI * 2) / 5, d = Math.PI / 5, [x, y] = arc(1.05, a), [p, q] = arc(0.44, a - d), [r, s] = arc(0.44, a + d), c: V = [0, 1.15, 0.16]; m.at(1.1).tri(c, [p, q, 0.05], [x, y, 0.05]).at(0.85).tri(c, [x, y, 0.05], [r, s, 0.05]); } };
/** Reeds or canes, leaning a little. */
const canes = (m: Model, n: number, w: number, h: number, sides: number) => { for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n, top = h * (0.93 + 0.07 * chance(i, 3)), r = w / n / 2.15; m.at(0.92 + 0.2 * chance(i, 4)); if (sides) { m.lathe([[r, -0.6], [r, top * 0.33], [r * 1.25, top * 0.34], [r, top * 0.35], [r, top * 0.68], [r * 1.25, top * 0.69], [r, top * 0.7], [r, top], [0, top]], sides, undefined, x, 0); } } };

const { thatch, 'thatch-end': thatchEnd, 'barn-door': barnDoor, 'window-small': small, chimney } = rivers;
const tile = pitched(PANTILE, pitchedSize(8, 30, 17)), slate = pitched(SLATES, pitchedSize(9, 32, 17)), low = pitched({ ...PANTILE, shows: 1.5 }, [8, 4.4, 15]);

export const parts: Forms = {
  // Plain work that looks the same in any country.
  thatch, 'thatch-end': thatchEnd, 'barn-door': barnDoor, 'window-small': small, chimney,

  // ---------- Roofs ----------
  'hip-tile': hipped(PANTILE, [38, 17, 31]), 'hip-slate': hipped(SLATES, [38, 17, 31]),
  'hip-great': hipped(PANTILE, [74, 21, 42]), 'hip-great-slate': hipped(SLATES, [74, 21, 38]),
  tile: tile.bay, 'tile-end': tile.end, slate: slate.bay, 'slate-end': slate.end,
  /** For a covered walk. */
  low: low.bay, 'low-end': low.end,
  'sweep-r': { size: [SWEEP.long, SWEEP.high, SWEEP.run], stretch: 1.9, fine: (m) => sweep(m, 1, true), plain: (m) => sweep(m, 1, false) },
  'sweep-l': { size: [SWEEP.long, SWEEP.high, SWEEP.run], stretch: 1.9, fine: (m) => sweep(m, -1, true), plain: (m) => sweep(m, -1, false) },
  horn: { size: [0.8, SWEEP.high, 5.5], stretch: [2, 2, 2.2], fine: (m) => horn(m, true), plain: (m) => horn(m, false) },
  /** The curl at the end of a ridge. It points along +z. */
  finial: {
    size: [1, 2.6, 4], stretch: 1.4,
    fine: (m) => { const p: V[] = [[0, 0.1, -2], [0, 0.35, -0.4], [0, 0.95, 0.8], [0, 1.9, 1.5], [0, 2.7, 1.4]]; for (let i = 1; i < p.length; i++) m.at(i % 2 ? 0.9 : 0.82).beam(p[i - 1], p[i], 0.85 - i * 0.12, 0.95 - i * 0.14, i === 1 || i === 4); },
    plain: (m) => m.at(0.88).beam([0, 0.1, -2], [0, 0.7, 0.6], 0.7, 0.75).beam([0, 0.7, 0.6], [0, 2.6, 1.5], 0.45, 0.45),
  },
  peak: { size: [20, 17, 20], stretch: 1.7, fine: (m) => peak(m, true), plain: (m) => peak(m, false) },
  /** A shelf of roof between two floors, to keep the rain off whoever is below. y = 0 is its lower edge. */
  pent: {
    size: [8, 2.9, 4], stretch: [1.45, 1.3, 1.3],
    fine: (m) => {
      const n = 6, on = (x: number, t: number, l: number): V => [x, 2.9 - 2.5 * t + l, 0.05 + 3.95 * t];
      for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
        const a = k / 3, b = (k + 1) / 3, x = -4 + (i * 8) / n, c = x + 0.8, e = x + 8 / n; m.at(0.97 + 0.12 * (chance(i, k) - 0.5)).quad(on(x, b, 0.16), on(c, b, 0.34), on(c, a, 0.1), on(x, a, 0)).at(0.82).quad(on(c, b, 0.34), on(e, b, 0.16), on(e, a, 0), on(c, a, 0.1)).at(0.5).quad(on(x, b, -0.02), on(e, b, -0.02), on(e, b, 0.16), on(x, b, 0.16));
      }
      m.at(0.5).quad(on(-4, 1, -0.02), on(-4, 0, -0.3), on(4, 0, -0.3), on(4, 1, -0.02));
      for (const s of [-1, 1]) { const t = [on(s * 4, 1, 0.16), on(s * 4, 0, 0), on(s * 4, 0, -2.9)] as const; m.at(0.6); if (s > 0) m.tri(t[0], t[2], t[1]); else m.tri(t[0], t[1], t[2]); }
      for (const x of [-2.6, 2.6]) m.at(0.45).beam([x, -1.9, 0.1], [x, 0.3, 3.2], 0.28);
    },
    plain: (m) => m.at(0.92).quad([-4, 0.5, 4], [4, 0.5, 4], [4, 2.9, 0.05], [-4, 2.9, 0.05]).at(0.5).quad([-4, 0.4, 4], [-4, 2.5, 0.05], [4, 2.5, 0.05], [4, 0.4, 4]).at(0.6).tri([4, 0.5, 4], [4, 0, 0.05], [4, 2.9, 0.05]).tri([-4, 0.5, 4], [-4, 2.9, 0.05], [-4, 0, 0.05]).at(0.45).beam([-2.6, -1.9, 0.1], [-2.6, 0.3, 3.2], 0.28, 0.28, false).beam([2.6, -1.9, 0.1], [2.6, 0.3, 3.2], 0.28, 0.28, false),
  },
  /** Where tiles are gone and the battens show. It lies on a slope that falls towards +z: give it a height and a depth that fit. */
  'lost-tiles': {
    size: [5, 3.4, 4], stretch: 1.9, plain: 'bare', keep: 3,
    fine: (m) => {
      const on = (x: number, t: number, l: number): V => [x, 3.4 * (1 - t) + l, 4 * t];
      const edge: [number, number][] = [[-2.5, 0.35], [-1.7, 0.95], [-0.2, 0.8], [0.6, 1], [2.1, 0.7], [2.5, 0.25], [1.1, 0], [-1.2, 0.05]];
      for (let i = 0; i < 8; i++) { const [a, t] = edge[i], [b, u] = edge[(i + 1) % 8]; m.at(0.3).tri(on(0, 0.5, 0.62), on(a, t, 0.58), on(b, u, 0.58)); }
      for (const t of [0.22, 0.5, 0.76]) m.at(0.75).beam(on(-1.9, t, 0.68), on(1.9, t, 0.68), 0.14, 0.2);
      for (const [x, t, r] of [[-1.2, 0.62, 0.25], [1, 0.34, -0.2]]) m.at(1.05).quad(on(x - 0.5, t + 0.2, 0.85), on(x + 0.5, t + 0.2 + r * 0.3, 0.85), on(x + 0.5 + r, t, 0.8), on(x - 0.5 + r, t - r * 0.3, 0.8));
    },
  },
  /** A small window that stands up out of a roof, and its own roof. Both have their front at z = 0. */
  dormer: {
    size: [4.6, 4.4, 8], stretch: 1.4,
    fine: (m) => {
      m.at(0.95).box(-2.3, 0, -8, 2.3, 4.4, 0, 'kb').at(0.2).quad([-1.3, 0.9, 0.04], [1.3, 0.9, 0.04], [1.3, 3.7, 0.04], [-1.3, 3.7, 0.04]);
      m.at(0.75).slab(-1.65, 0.6, 0, -1.3, 4, 0.25).slab(1.3, 0.6, 0, 1.65, 4, 0.25).slab(-1.8, 3.7, 0, 1.8, 4.1, 0.32).slab(-1.9, 0.5, 0, 1.9, 0.9, 0.42).at(1.05).slab(-0.08, 0.9, 0.04, 0.08, 3.7, 0.18).slab(-1.3, 2.25, 0.04, 1.3, 2.4, 0.16);
    },
    plain: (m) => m.at(0.95).box(-2.3, 0, -8, 2.3, 4.4, 0, 'kb').at(0.4).quad([-1.5, 0.8, 0.1], [1.5, 0.8, 0.1], [1.5, 3.8, 0.1], [-1.5, 3.8, 0.1]),
  },
  'dormer-roof': {
    size: [6.6, 3.2, 10], stretch: 1.4,
    fine: (m) => {
      const on = (s: number, z: number, t: number, l: number): V => [s * 3.3 * t, 3.2 * (1 - t) + 0.8 * Math.max(0, t - 0.7) * Math.max(0, z) + l, z];
      for (const s of [1, -1]) for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) {
        const z0 = -9 + i * (10 / 6), z1 = z0 + 10 / 6, a = k / 3, b = (k + 1) / 3, q = (c: V, d: V, e: V, f: V) => (s > 0 ? m.quad(c, d, e, f) : m.quad(d, c, f, e));
        m.at(0.95 + 0.1 * chance(i, k)); q(on(s, z1, b, 0.16), on(s, z0, b, 0.16), on(s, z0, a, 0), on(s, z1, a, 0)); m.at(0.5); q(on(s, z1, b, -0.1), on(s, z0, b, -0.1), on(s, z0, b, 0.16), on(s, z1, b, 0.16));
      }
      m.at(0.7).tri([-3.1, 0.1, 0.2], [3.1, 0.1, 0.2], [0, 3.1, 0.2]).at(0.5).quad([-3.3, 0, 1], [-3.3, 0, -9], [3.3, 0, -9], [3.3, 0, 1]).at(0.85).beam([0, 3.3, -9], [0, 3.35, 0.9], 0.45, 0.6).beam([0, 3.35, 0.9], [0, 4, 1.6], 0.35, 0.4);
    },
    plain: (m) => m.at(0.95).quad([3.3, 0, 1], [3.3, 0, -9], [0, 3.3, -9], [0, 3.3, 1]).quad([-3.3, 0, -9], [-3.3, 0, 1], [0, 3.3, 1], [0, 3.3, -9]).at(0.7).tri([-3.3, 0, 1], [3.3, 0, 1], [0, 3.3, 1]).at(0.5).quad([-3.3, 0, 1], [-3.3, 0, -9], [3.3, 0, -9], [3.3, 0, 1]),
  },

  // ---------- Walls ----------
  /** Long flat stones at the foot of a wall. */
  footing: {
    size: [14, 2, 0.5], stretch: [1.5, 1.6, 1.4], plain: (m) => m.at(0.84).slab(-7, -1, 0, 7, 2, 0.38),
    fine: (m) => { m.at(0.55).slab(-7, -1, 0, 7, 1.9, 0.25); for (let j = 0; j < 3; j++) { const n = 5 + (j % 2), w = 14 / n; for (let i = 0; i < n; i++) { const x = -7 + i * w; m.at(0.84 + 0.14 * chance(i, j + 3)).slab(x + 0.05, -0.95 + j, 0.1, x + w - 0.05, j - 0.05, 0.34 + 0.14 * chance(i, j)); } } },
  },
  /** Undressed stone, as it came out of the field, in rough courses. */
  fieldstone: {
    size: [16, 10, 0.4], stretch: [1.5, 1.4, 1.5], plain: 'bare',
    fine: (m) => {
      m.at(0.74).quad([-8, 0, 0.05], [8, 0, 0.05], [8, 10, 0.05], [-8, 10, 0.05]);
      for (let j = 0; j < 7; j++) { const n = 8 + Math.floor(chance(j, 101) * 3), w = 16 / n; for (let i = 0; i < n; i++) { const k = 0.8 + 0.2 * chance(i, j + 102); m.at(0.9 + 0.2 * chance(i, j + 120)).stone(-8 + (i + 0.5) * w, 0.72 + j * 1.42, w * 0.5 * k, 0.7 * (0.85 + 0.15 * chance(j, i + 140)), 0.16 + 0.18 * chance(i + 5, j), 5, 0.5 * chance(i, j + 160)); } }
    },
  },
  /** Upright planks with a narrow strip over each joint, and a beam at the foot and the head. */
  planks: {
    size: [12, 9.5, 0.35], stretch: [1.5, 1.5, 1.5], plain: 'bare',
    fine: (m) => { for (let i = 0; i < 12; i++) { m.at(0.92 + 0.15 * chance(i, 41)).quad([-6 + i, 0, 0.06], [-5 + i, 0, 0.06], [-5 + i, 9.5, 0.06], [-6 + i, 9.5, 0.06]).at(0.82).slab(-6 + i + 0.38, 0.5, 0.06, -6 + i + 0.62, 9.1, 0.2); } m.at(0.72).slab(-6, 0, 0, 6, 0.5, 0.32).slab(-6, 9.05, 0, 6, 9.5, 0.32); },
  },
  /** A narrow pair of casements under a carved head, their slatted shutters folded back. y = 0 is the underside of the sill. */
  window: {
    size: [5.6, 5, 0.6], stretch: 1.35,
    fine: (m) => {
      m.at(0.2).quad([-1.25, 0.4, 0.08], [1.25, 0.4, 0.08], [1.25, 4.3, 0.08], [-1.25, 4.3, 0.08]);
      m.at(0.75).slab(-1.6, 0.3, -0.35, -1.25, 4.4, 0.42).slab(1.25, 0.3, -0.35, 1.6, 4.4, 0.42).slab(-1.9, 0, -0.35, 1.9, 0.38, 0.6);
      m.at(0.8).plate([[-2, 4.3], [2, 4.3], [2.15, 4.75], [1.2, 4.62], [0, 5], [-1.2, 4.62], [-2.15, 4.75]], 0, 0.48); // a little roof line of its own
      m.at(1.06).slab(-0.13, 0.4, 0.08, 0.13, 4.3, 0.28);
      for (const x of [-0.66, 0.66]) m.slab(x - 0.04, 0.4, 0.08, x + 0.04, 4.3, 0.2);
      for (let k = 1; k < 5; k++) m.slab(-1.25, 0.4 + k * 0.78 - 0.04, 0.08, 1.25, 0.4 + k * 0.78 + 0.04, 0.2);
      for (const s of [-1, 1]) { const a = s < 0 ? -2.8 : 1.68, b = a + 1.12; m.at(0.88).slab(a, 0.5, 0, a + 0.16, 4.3, 0.22).slab(b - 0.16, 0.5, 0, b, 4.3, 0.22); for (let k = 0; k < 9; k++) { const y = 0.55 + k * 0.415; m.at(0.96 + 0.08 * (k % 2)).quad([a + 0.16, y, 0.2], [b - 0.16, y, 0.2], [b - 0.16, y + 0.4, 0.05], [a + 0.16, y + 0.4, 0.05]); } }
    },
    plain: (m) => m.at(0.95).slab(-2.8, 0.5, -0.35, -1.68, 4.3, 0.15).slab(1.68, 0.5, -0.35, 2.8, 4.3, 0.15).at(0.8).slab(-1.9, 0.02, -0.35, 1.9, 4.85, 0.1).at(0.36).quad([-1.25, 0.4, 0.17], [1.25, 0.4, 0.17], [1.25, 4.3, 0.17], [-1.25, 4.3, 0.17]),
  },
  /** A wide window of four lights. The frame and the sashes apart from the glass are all one colour. */
  'window-wide': {
    size: [9, 5.6, 0.6], stretch: 1.35,
    fine: (m) => {
      m.at(0.2).quad([-4, 0.4, 0.08], [4, 0.4, 0.08], [4, 5.1, 0.08], [-4, 5.1, 0.08]).at(0.8).slab(-4.4, 0, 0, 4.4, 0.4, 0.6).slab(-4.5, 5.1, 0, 4.5, 5.6, 0.5);
      for (let i = 0; i < 5; i++) m.at(0.85).slab(-4.2 + i * 2.03, 0.4, 0, -3.92 + i * 2.03, 5.1, 0.42);
      for (let i = 0; i < 4; i++) { const c = -3.05 + i * 2.03; m.at(1.05).slab(c - 0.04, 0.4, 0.08, c + 0.04, 5.1, 0.2); for (let k = 1; k < 5; k++) m.slab(c - 0.88, 0.4 + k * 0.94 - 0.04, 0.08, c + 0.88, 0.4 + k * 0.94 + 0.04, 0.2); }
    },
    plain: (m) => { m.at(0.85).slab(-4.45, 0, 0, 4.45, 5.6, 0.1); for (let i = 0; i < 4; i++) { const c = -3.05 + i * 2.03; m.at(0.38).quad([c - 0.86, 0.4, 0.17], [c + 0.86, 0.4, 0.17], [c + 0.86, 5.1, 0.17], [c - 0.86, 5.1, 0.17]); } },
  },
  /** A plank door behind a high sill that keeps the street out, tall grass carved across its upper half. */
  door: {
    size: [4.8, 8, 0.7], stretch: 1.3,
    fine: (m) => {
      m.at(0.62).slab(-2.3, 0, 0, -1.8, 7.3, 0.5).slab(1.8, 0, 0, 2.3, 7.3, 0.5).slab(-2.1, 0, 0, 2.1, 0.75, 0.66).plate([[-2.6, 7.1], [2.6, 7.1], [2.75, 7.7], [1.5, 7.55], [0, 8], [-1.5, 7.55], [-2.75, 7.7]], 0, 0.58);
      for (let i = 0; i < 4; i++) m.at(0.96 + 0.1 * chance(i, 51)).slab(-1.8 + i * 0.9 + 0.02, 0.75, 0, -0.9 + i * 0.9 - 0.02, 7.1, 0.16);
      m.at(0.78).slab(-1.8, 3.4, 0.16, 1.8, 3.8, 0.28).slab(-1.8, 6.75, 0.16, 1.8, 7.1, 0.28);
      for (let i = 0; i < 9; i++) { const x = -1.5 + i * 0.375, lean = 0.5 * (chance(i, 52) - 0.5), top = 5.5 + chance(i, 53); m.at(1.16).tri([x - 0.08, 3.8, 0.2], [x + 0.08, 3.8, 0.2], [x + lean, top, 0.24]); if (i % 2) m.at(1.22).plate([[x + lean - 0.07, top - 0.15], [x + lean, top - 0.35], [x + lean + 0.07, top - 0.15], [x + lean, top + 0.3]], 0.16, 0.25); }
      m.at(0.35).slab(1.3, 2.9, 0.16, 1.55, 3.3, 0.34);
    },
    plain: (m) => m.at(0.62).slab(-2.35, 0, 0, 2.35, 7.75, 0.12).at(0.98).quad([-1.8, 0.75, 0.18], [1.8, 0.75, 0.18], [1.8, 7.1, 0.18], [-1.8, 7.1, 0.18]),
  },
  /** Bunches of herbs hung up to dry across a window. */
  herbs: {
    size: [3, 2.3, 0.45], stretch: 1.4,
    fine: (m) => { m.at(0.5).beam([-1.5, 2.25, 0.2], [1.5, 2.2, 0.2], 0.07); for (let i = 0; i < 5; i++) { const x = -1.15 + i * 0.57, h = 1 + 0.7 * chance(i, 61); m.at(0.6).beam([x, 2.2, 0.2], [x, 1.9, 0.2], 0.06); for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.13; m.at(0.75 + 0.5 * chance(i, k + 62)).plate([[x + a * 0.3 - 0.06, 1.95], [x + a * 1.3 - 0.1, 1.95 - h * 0.6], [x + a * 1.5, 1.95 - h], [x + a * 1.3 + 0.1, 1.95 - h * 0.6], [x + a * 0.3 + 0.06, 1.95]], 0.12 + 0.05 * (k % 3), 0.18 + 0.05 * (k % 3)); } } },
    plain: (m) => { for (let i = 0; i < 5; i++) { const x = -1.15 + i * 0.57, h = 1 + 0.7 * chance(i, 61); m.at(0.95).tri([x - 0.05, 1.95, 0.2], [x - 0.24, 1.95 - h, 0.24], [x + 0.24, 1.95 - h, 0.24]); } },
  },

  // ---------- Living with mud ----------
  /** Clogs with high platforms, left at the door in pairs. */
  clogs: {
    size: [3.4, 0.9, 1.1], stretch: 1.25,
    fine: (m) => { for (let i = 0; i < 6; i++) { const x = -1.4 + Math.floor(i / 2) * 1.15 + (i % 2) * 0.42, z = 0.1 * (chance(i, 71) - 0.5); m.at(0.9 + 0.2 * chance(i, 72)).box(x - 0.16, 0.6, z - 0.5, x + 0.16, 0.74, z + 0.5); for (const e of [-0.3, 0.25]) m.at(0.72).box(x - 0.15, 0, z + e - 0.09, x + 0.15, 0.6, z + e + 0.09, 't'); m.at(0.45).beam([x - 0.15, 0.74, z + 0.1], [x, 0.9, z + 0.18], 0.05, 0.14, false).beam([x, 0.9, z + 0.18], [x + 0.15, 0.74, z + 0.1], 0.05, 0.14, false); } },
    plain: (m) => { for (let i = 0; i < 3; i++) m.at(0.85).box(-1.55 + i * 1.15, 0, -0.45, -0.85 + i * 1.15, 0.74, 0.45, 'bk'); },
  },
  /** A bay of boardwalk on short posts. */
  walk: {
    size: [8, 1.3, 4.4], stretch: [1.45, 1.3, 1.3],
    fine: (m) => { for (let i = 0; i < 11; i++) { const x = -4 + (i * 8) / 11; m.at(0.9 + 0.2 * chance(i, 81)).box(x + 0.03, 1.1, -2.2 + 0.12 * chance(i, 82), x + 8 / 11 - 0.03, 1.3, 2.2 - 0.12 * chance(i, 83)); } for (const z of [-1.6, 1.6]) { m.at(0.65).box(-4, 0.8, z - 0.15, 4, 1.1, z + 0.15, 't'); for (const x of [-3, 1]) m.at(0.55).box(x - 0.2, -1, z - 0.2, x + 0.2, 0.8, z + 0.2, 'tb'); } },
    plain: (m) => m.at(0.97).box(-4, 1, -2.15, 4, 1.3, 2.15, 'b').at(0.5).box(-4, -0.5, -1.7, 4, 1, 1.7, 'bt'),
  },
  /** A bay of fence of the pale ridged cane that Tairen staves and goads are cut from. */
  'cane-fence': {
    size: [8, 5.6, 0.5], stretch: [1.4, 1.3, 1.4],
    fine: (m) => { canes(m, 20, 8, 5.4, 5); for (const y of [1.5, 4.2]) for (const z of [-0.22, 0.22]) m.at(0.7).beam([-4, y, z], [4, y, z], 0.2, 0.12); },
    plain: (m) => m.at(0.98).box(-4, -0.6, -0.12, 4, 5.2, 0.12, 'b'),
  },
  /** Flat stones laid as a path across wet ground, along z. */
  stepping: {
    size: [3, 0.25, 12], stretch: 1.6,
    fine: (m) => { for (let i = 0; i < 6; i++) m.at(0.92 + 0.16 * chance(i, 91)).lathe([[0.95, -0.2], [0.9, 0.2], [0.8, 0.25], [0, 0.25]], 7, undefined, 0.5 * (chance(i, 92) - 0.5), -5 + i * 2); },
    plain: (m) => { for (let i = 0; i < 6; i++) m.at(0.98).lathe([[0.9, 0.24], [0, 0.25]], 5, undefined, 0.5 * (chance(i, 92) - 0.5), -5 + i * 2); },
  },
  /** A row of something green to eat. */
  greens: {
    size: [9, 1.3, 1.6], stretch: [1.5, 1.4, 1.3],
    fine: (m) => { for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) { const a = k * 0.9 + chance(i, k) * 0.5, x = -4.1 + i * 1.02, c = Math.cos(a), s = Math.sin(a), h = 0.7 + 0.6 * chance(i, k + 9); m.at(0.85 + 0.3 * chance(k, i)).tri([x - 0.2 * s, 0, 0.2 * c], [x + 0.2 * s, 0, -0.2 * c], [x + 0.6 * c, h, 0.6 * s]).tri([x + 0.2 * s, 0, -0.2 * c], [x - 0.2 * s, 0, 0.2 * c], [x + 0.6 * c, h, 0.6 * s]); } },
    plain: (m) => m.at(0.95).quad([-4.5, 0, 0.6], [4.5, 0, 0.6], [4.5, 0.9, 0], [-4.5, 0.9, 0]).quad([4.5, 0, -0.6], [-4.5, 0, -0.6], [-4.5, 0.9, 0], [4.5, 0.9, 0]),
  },

  // ---------- A lord's house ----------
  /** Two stout wooden columns with carved heads, a beam over them and a rail between. Painted all one colour. */
  colonnade: {
    size: [10, 9, 1.6], stretch: [1.35, 1.25, 1.3],
    fine: (m) => {
      for (const x of [-2.5, 2.5]) m.at(1).lathe([[0.72, 0], [0.72, 0.5], [0.55, 0.7], [0.66, 2.6], [0.6, 5.5], [0.48, 7], [0.62, 7.1], [0.5, 7.25], [0.8, 7.9], [0.8, 8.1]], 9, [0.85, 0.8, 1, 1.04, 1.02, 0.75, 1.1, 0.85, 1.05], x, 0);
      m.at(0.9).box(-5, 8.1, -0.55, 5, 9, 0.55).at(1.08); for (let i = 0; i < 10; i++) m.slab(-4.85 + i, 8.3, 0.5, -4.15 + i, 8.8, 0.68);
      for (const y of [1, 2.9]) m.at(0.95).box(-5, y, -0.14, 5, y + 0.25, 0.14); for (let i = 0; i < 14; i++) { const x = -4.65 + i * 0.715; if (Math.abs(Math.abs(x) - 2.5) > 0.6) m.at(1).box(x - 0.1, 1.25, -0.1, x + 0.1, 2.9, 0.1, 'tb'); }
    },
    plain: (m) => { for (const x of [-2.5, 2.5]) m.at(0.98).lathe([[0.64, 0], [0.56, 7.2], [0.78, 8.1]], 6, undefined, x, 0); m.at(0.92).box(-5, 8.1, -0.58, 5, 9, 0.58).at(0.95).box(-5, 1, -0.12, 5, 1.25, 0.12).box(-5, 2.9, -0.12, 5, 3.15, 0.12); },
  },
  /** A carved board under the eaves. y = 0 is its foot. */
  cornice: {
    size: [18, 1.5, 0.9], stretch: [1.5, 1.3, 1.3],
    fine: (m) => { m.at(0.9).slab(-9, 0.9, 0, 9, 1.5, 0.85).at(1).slab(-9, 0.35, 0, 9, 0.9, 0.5); for (let i = 0; i < 14; i++) { const x = -8.36 + i * (18 / 14); m.at(1.1).plate([[x - 0.45, 0.85], [x - 0.34, 0.3], [x, 0], [x + 0.34, 0.3], [x + 0.45, 0.85]], 0, 0.62); } },
    plain: (m) => m.at(0.95).slab(-9, 0.25, 0, 9, 1.5, 0.66),
  },

  // ---------- The smith ----------
  /** A frame of heavy posts with belts that take an ox's weight while it is shod. */
  'ox-sling': {
    size: [6, 8.6, 9.4], stretch: 1.2,
    fine: (m) => {
      for (const x of [-2.6, 2.6]) { for (const z of [-4, 4]) m.at(0.8).box(x - 0.35, -1, z - 0.35, x + 0.35, 8, z + 0.35, 'b').at(0.7).beam([x, 6, z * 0.95], [x, 7.9, z * 0.55], 0.4); m.at(0.95).box(x - 0.3, 7.9, -4.7, x + 0.3, 8.5, 4.7).at(0.9).beam([x, 2, -4], [x, 2, 4], 0.4).at(1).lathe([[0.2, 2.1], [0.2, 4.6], [0.35, 4.6], [0.35, 4.9], [0.2, 4.9], [0.2, 7.95]], 8, undefined, x, 0); }
      for (const z of [-4, 4]) m.at(0.9).box(-2.9, 7.3, z - 0.28, 2.9, 7.85, z + 0.28);
      for (const z of [-1.5, 1.5]) for (let k = 0; k < 6; k++) { const p = (i: number): V => { const a = (i / 6) * Math.PI; return [2.4 * Math.cos(a), 7.9 - 5 * Math.sin(a) ** 0.6, z]; }; m.at(0.42).beam(p(k), p(k + 1), 0.12, 0.95, false); }
    },
    plain: (m) => { for (const x of [-2.6, 2.6]) { for (const z of [-4, 4]) m.at(0.8).box(x - 0.35, -1, z - 0.35, x + 0.35, 8, z + 0.35, 'bt'); m.at(0.95).box(x - 0.3, 7.9, -4.7, x + 0.3, 8.5, 4.7).box(x - 0.2, 0, -0.2, x + 0.2, 7.9, 0.2, 'tb'); } m.at(0.42).beam([-2.3, 7.9, 0], [-1.5, 3.6, 0], 0.12, 3.9, false).beam([-1.5, 3.6, 0], [1.5, 3.6, 0], 0.12, 3.9, false).beam([1.5, 3.6, 0], [2.3, 7.9, 0], 0.12, 3.9, false); },
  },

  // ---------- What the signs show ----------
  'emblem-star': emblem(star),
  'emblem-crescent': emblem((m, rich) => { const n = rich ? 12 : 6, o = (i: number, r: number, x: number): V => { const a = 0.95 + (i / n) * (Math.PI * 2 - 1.9); return [x + r * Math.cos(a), 1.15 + r * Math.sin(a), 0.1]; }; for (let i = 0; i < n; i++) m.at(1).quad(o(i, 1, 0), o(i + 1, 1, 0), o(i + 1, 0.82, 0.2), o(i, 0.82, 0.2)); }),
  'emblem-moons': emblem((m, rich) => { const n = rich ? 10 : 5; m.at(1); moon(m, 0.5, 0.18, -1, 0.75, n); moon(m, 0.5, 0.5, -0.1, 1.5, n); moon(m, 0.48, 1, 0.75, 0.75, n); }),
  'emblem-cup': emblem((m) => { for (const [a, b, c, d, t] of [[0.25, 0.1, 0.75, 0.2, 0.85], [0.6, 0.2, 0.14, 0.4, 1], [0.14, 0.4, 0.14, 0.8, 0.9], [0.14, 0.8, 0.7, 1.2, 0.85], [0.7, 1.2, 0.82, 1.9, 1.05], [0.9, 1.9, 0.9, 2.05, 1.2]]) m.at(t).quad([-a, b, 0.1], [a, b, 0.1], [c, d, 0.1], [-c, d, 0.1]); m.at(1.2).plate([[-0.28, 1.5], [0, 1.25], [0.28, 1.5], [0, 1.75]], 0.1, 0.14); }),
  'emblem-dragon': emblem((m, rich) => {
    const n = rich ? 16 : 6, at = (t: number): [number, number] => [-1.15 + 2.1 * t, 0.75 + 0.42 * Math.sin(t * 8.2 + 0.4)], w = (t: number) => 0.05 + 0.17 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.08));
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, [x, y] = at(a), [p, q] = at(b); m.at(0.95 + 0.15 * (i % 2)).quad([x, y - w(a), 0.09], [p, q - w(b), 0.09], [p, q + w(b), 0.09], [x, y + w(a), 0.09]); }
    m.at(1.15).plate([[0.85, 0.85], [1.22, 0.62], [1.25, 0.78], [1.1, 0.9], [1.28, 1], [0.95, 1.25], [0.8, 1.1]], 0.05, 0.13); // jaws
    if (rich) for (const [x, y, d] of [[1.14, 0.72, 1], [1.02, 0.78, 1], [1.16, 0.97, -1], [1.06, 1, -1]]) { const p: V[] = [[x - 0.05, y, 0.15], [x + 0.05, y, 0.15], [x, y + d * 0.13, 0.15]]; m.at(1.5); if (d > 0) m.tri(p[0], p[1], p[2]); else m.tri(p[1], p[0], p[2]); }
    for (const [x, s] of [[-0.25, -1], [0.15, 1]]) { const tips: [number, number][] = [[x + s * 0.95, 1.6], [x + s * 0.6, 2.1], [x + s * 0.1, 2.05], [x - s * 0.25, 1.75]]; for (let i = 0; i < 3; i++) { const a: V = [x, 0.95, 0.06], b: V = [...tips[i], 0.06], c: V = [...tips[i + 1], 0.06]; m.at(0.8 + 0.08 * i); if (s > 0) m.tri(a, b, c); else m.tri(a, c, b); } if (rich) for (const t of tips) m.at(1.15).beam([x, 0.95, 0.09], [...t, 0.09], 0.06, 0.06, false); }
  }),
  'emblem-bowls': emblem((m, rich) => { for (const [x, y, r] of [[-0.55, 0.3, 0.6], [0.65, 0.35, 0.5]]) m.at(1).plate([[x - r * 0.35, y], [x + r * 0.35, y], [x + r * 0.85, y + r * 0.45], [x + r, y + r * 0.85], [x - r, y + r * 0.85], [x - r * 0.85, y + r * 0.45]], 0, 0.1); m.at(0.9).plate(Array.from({ length: rich ? 14 : 7 }, (_, i) => arc(0.5, (i / (rich ? 14 : 7)) * Math.PI * 2, 0, 1.55)), 0, 0.08); if (rich) m.at(1.15).plate(Array.from({ length: 12 }, (_, i) => arc(0.32, (i / 12) * Math.PI * 2, 0, 1.55)), 0.08, 0.1); }),
  'emblem-hammer': emblem((m) => m.at(0.95).plate([[-0.12, 0.1], [0.12, 0.1], [0.1, 1.35], [-0.1, 1.35]], 0, 0.1).at(1.1).plate([[-0.75, 1.3], [0.55, 1.3], [0.95, 1.5], [0.95, 1.62], [0.55, 1.85], [-0.75, 1.85]], 0, 0.14)),
  'emblem-shears': emblem((m, rich) => { for (const s of [-1, 1]) { const q = (a: V, b: V, c: V) => (s > 0 ? m.tri(a, b, c) : m.tri(b, a, c)); m.at(1.1); q([s * -0.1, 1, 0.1], [s * 0.12, 0.95, 0.1], [s * 0.55, 2.1, 0.1]); m.at(0.85).quad([s * -0.1 - 0.06, 1, 0.1], [s * -0.35 - 0.06, 0.55, 0.1], [s * -0.35 + 0.06, 0.55, 0.1], [s * -0.1 + 0.06, 1, 0.1]); const n = rich ? 10 : 5; for (let i = 0; i < n; i++) { const a = arc(0.34, (i / n) * 6.2832, s * -0.5, 0.42), b = arc(0.34, ((i + 1) / n) * 6.2832, s * -0.5, 0.42), c = arc(0.2, ((i + 1) / n) * 6.2832, s * -0.5, 0.42), d = arc(0.2, (i / n) * 6.2832, s * -0.5, 0.42); m.quad([...a, 0.1], [...b, 0.1], [...c, 0.1], [...d, 0.1]); } } }),
};
