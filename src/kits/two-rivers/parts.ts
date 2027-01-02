// The Two Rivers' own parts. From the books: frame houses under high-peaked thatch, doors and shutters well hung,
// sash windows, river rock and red tile at the inn, and tall tight-walled curing sheds.
// How thatch, tile and timber are put together follows common old practice. The rest is ours.
import { foundationParts } from './foundation';
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { inside, shutEaves } from '../roofs';
import { belTineParts } from './bel-tine-parts';
import { laterParts } from './later-parts';
import { villageParts } from './village-parts';
import { ferryParts } from './ferry-parts';
import { townParts } from './town-parts';

/** Both slopes of a roof in the simple form: what the town's plain roof covers, one bay of it. */
const slopes = (m: Model, w: number, h: number, d: number) => m.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, h, 0], [-w / 2, h, 0]).quad([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2, h, 0], [w / 2, h, 0]);

/** Closes a roof from below, level with its eaves, so that nobody looks in over the walls. */
const soffit = (m: Model, w: number, d: number) => m.at(0.5).quad([-w / 2, 0.02, -d / 2], [w / 2, 0.02, -d / 2], [w / 2, 0.02, d / 2], [-w / 2, 0.02, d / 2]);

const TW = 10, TH = 20, TD = 29;
/** A bay of thatch: thick, in soft layers, cut round at the eaves, with a scalloped cap along the ridge. */
const thatch = (m: Model, end: boolean) => {
  shutEaves(soffit(m, TW, TD), TW, TH, TD);
  const COURSES = 6, N = 5, x0 = -TW / 2, x1 = TW / 2 + (end ? 0.9 : 0), run = Math.hypot(TH, TD / 2), nz = TH / run, ny = TD / 2 / run; // out of the slope
  const on = (x: number, t: number, lift: number, s: number): V => [s * x, TH * (1 - t) + lift * ny, s * ((TD / 2) * t + lift * nz)];
  for (const s of [1, -1]) {
    // A turned bay must meet its neighbour, so nothing wavers at the edges.
    const from = s > 0 ? x0 : -x1, X = (i: number) => from + ((x1 - x0) * i) / N, soft = (i: number, k: number) => (i === 0 || i === N ? 0 : 0.2 * (chance(i * 3 + k, k) - 0.5));
    for (let k = 0; k < COURSES; k++) for (let i = 0; i < N; i++) {
      const a = k / COURSES, b = (k + 1) / COURSES, top = 0.28, low = 0.5, e = (j: number, t: number) => t + (k === COURSES - 1 ? 0 : soft(j, k) * 0.12), f = (j: number) => a + (k ? soft(j, k - 1) * 0.12 : 0);
      const [xa, xb] = s > 0 ? [X(i), X(i + 1)] : [X(i), X(i + 1)];
      m.at(0.93 + 0.13 * (k / (COURSES - 1)) + 0.05 * (chance(i, k * 5) - 0.5));
      m.quad(on(xa, e(i, b), low, s), on(xb, e(i + 1, b), low, s), on(xb, f(i + 1), top, s), on(xa, f(i), top, s));
      if (k < COURSES - 1) m.at(0.7).quad(on(xa, e(i, b), top, s), on(xb, e(i + 1, b), top, s), on(xb, e(i + 1, b), low, s), on(xa, e(i, b), low, s)); // the step down to the next
      else { // the eaves, rounded off and cut back under
        m.at(0.86).quad(on(xa, 1.035, 0.1, s), on(xb, 1.035, 0.1, s), on(xb, 1, low, s), on(xa, 1, low, s));
        m.at(0.55).quad(on(xa, 1.01, -0.55, s), on(xb, 1.01, -0.55, s), on(xb, 1.035, 0.1, s), on(xa, 1.035, 0.1, s)).quad(on(xa, 0.86, -0.5, s), on(xb, 0.86, -0.5, s), on(xb, 1.01, -0.55, s), on(xa, 1.01, -0.55, s));
      }
    }
    // The cap, with points cut along its lower edge.
    const deep = 0.15, points = 4, w = (x1 - x0) / points;
    for (let i = 0; i < points; i++) {
      const a = from + i * w, c = a + w / 2, b = a + w, up = 0.72;
      m.at(0.8).quad(on(a, deep, up, s), on(b, deep, up, s), on(b, 0, up, s), on(a, 0, up, s)).at(0.76).tri(on(a, deep, up, s), on(c, deep + 0.07, up, s), on(b, deep, up, s));
      m.at(0.5).quad(on(a, deep, 0.3, s), on(c, deep + 0.07, 0.3, s), on(c, deep + 0.07, up, s), on(a, deep, up, s)).quad(on(c, deep + 0.07, 0.3, s), on(b, deep, 0.3, s), on(b, deep, up, s), on(c, deep + 0.07, up, s));
      for (const t of [0.05, 0.1]) m.at(0.6).quad(on(a, t + 0.008, up + 0.05, s), on(b, t + 0.008, up + 0.05, s), on(b, t, up + 0.05, s), on(a, t, up + 0.05, s)); // hazel rods
    }
  }
  const top = (x: number, s: number, l: number): V => [x, TH + l * ny, s * l * nz]; // where the two slopes of the cap meet, and its ends
  m.at(0.82).quad(top(x0, 1, 0.72), top(x1, 1, 0.72), top(x1, -1, 0.72), top(x0, -1, 0.72));
  for (const x of [x0, x1]) for (const s of [1, -1]) { const q = [on(s * x, 0.15, 0, s), on(s * x, 0, 0, s), on(s * x, 0, 0.72, s), on(s * x, 0.15, 0.72, s)], r: V[] = [[x, TH, 0], top(x, s, 0.72), [x, TH + 0.72 * ny, 0]]; m.at(0.7); if ((x === x1) === (s > 0)) m.quad(q[0], q[1], q[2], q[3]).tri(r[0], r[2], r[1]); else m.quad(q[2], q[1], q[0], q[3]).tri(r[0], r[1], r[2]); }
  if (end) for (const s of [1, -1]) {
    const at = (x: number, t: number, l: number): V => [x, TH * (1 - t) + l * ny, s * ((TD / 2) * t + l * nz)], e = TW / 2 + 0.9, i = TW / 2 - 0.3;
    const q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(c, b, a, d));
    for (let k = 0; k < COURSES; k++) { const a = k / COURSES, b = (k + 1) / COURSES; m.at(0.72 + 0.025 * k); q(at(e, b, -0.55), at(e, a, -0.55), at(e, a, 0.28), at(e, b, 0.5)); } q(at(e, 1.01, -0.55), at(e, 1, -0.55), at(e, 1, 0.5), at(e, 1.035, 0.1));
    m.at(0.5); q(at(i, 1, -0.55), at(i, 0, -0.55), at(e, 0, -0.55), at(e, 1, -0.55));
  }
};

const LW = 8, LH = 27, LD = 55;
/** A bay of clay tile: each course overlaps the next, and each tile is a shallow wave. */
const tiles = (m: Model, end: boolean) => {
  shutEaves(soffit(m, LW, LD), LW, LH, LD);
  const COURSES = 20, EACH = 7, run = Math.hypot(LH, LD / 2), nz = LH / run, ny = LD / 2 / run, tile = LW / EACH;
  const on = (x: number, t: number, lift: number, s: number): V => [s * x, LH * (1 - t) + lift * ny, s * ((LD / 2) * t + lift * nz)];
  for (const s of [1, -1]) {
    for (let k = 0; k < COURSES; k++) for (let i = 0; i < EACH; i++) {
      const a = k / COURSES, b = (k + 1) / COURSES + 0.006, xa = -LW / 2 + i * tile, xc = xa + tile * 0.6, xb = xa + tile, low = 0.2, wave = 0.16;
      // Broad bands that drift along the slope, and only a breath of difference between neighbours.
      m.at(0.98 + 0.07 * Math.sin(k * 0.9) + 0.05 * (chance(i, k) - 0.5));
      m.quad(on(xa, b, low, s), on(xc, b, low + wave, s), on(xc, a, wave, s), on(xa, a, 0, s));
      m.at(0.8 + 0.06 * Math.sin(k * 0.9)).quad(on(xc, b, low + wave, s), on(xb, b, low, s), on(xb, a, 0, s), on(xc, a, wave, s));
      m.at(0.5).quad(on(xa, b, 0, s), on(xc, b, 0.05, s), on(xc, b, low + wave, s), on(xa, b, low, s)).quad(on(xc, b, 0.05, s), on(xb, b, 0, s), on(xb, b, low, s), on(xc, b, low + wave, s));
    }
    m.at(0.45).quad(on(-LW / 2, 0.9, -0.4, s), on(LW / 2, 0.9, -0.4, s), on(LW / 2, 1, -0.15, s), on(-LW / 2, 1, -0.15, s)); // under the eaves
  }
  for (let i = 0; i < 4; i++) { // ridge tiles, each lapping the next
    const a = -LW / 2 + i * 2, b = a + 2, h = (u: number, v: number, o: number): V => [u, LH + 0.5 + o - Math.abs(v) * 0.75, v];
    for (const s of [1, -1]) { m.at(0.88 + 0.08 * (i % 2)); const q = [h(a, 0.75 * s, 0), h(b, 0.75 * s, 0.1), h(b, 0, 0.1), h(a, 0, 0)]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
  }
  if (end) for (const s of [1, -1]) { // boards along the gable's edge
    const a: V = [LW / 2 + 0.25, LH + 0.1, 0], b: V = [LW / 2 + 0.25, -0.2, s * (LD / 2 + 0.1)];
    m.at(0.55).beam(a, b, 0.9, 0.3);
  }
};

/** River rock, but for a doorway from the ground up in its middle, `half` to each side and `high`. */
function cobbles(m: Model, half = 0, high = 0) {
  m.at(0.74).quad([-4, 0, 0.05], [4, 0, 0.05], [4, 10, 0.05], [-4, 10, 0.05]);
  let y = 0;
  for (let j = 0; y < 9.8; j++) {
    const h = Math.min(10 - y, 0.9 + 0.6 * chance(j, 11)), n = Math.round(8 / (h * 1.3)), wide = 8 / n;
    for (let i = -(j % 2) / 2; i < n; i++) { // every second row starts with half a stone, and its other half closes it
      let a = Math.max(-4, -4 + i * wide), b = Math.min(4, a === -4 && i < 0 ? -4 + wide / 2 : -4 + (i + 1) * wide);
      if (y < high) { if (a + b < 0) b = Math.min(b, -half); else a = Math.max(a, half); }
      const r = (b - a) / 2;
      if (r < 0.2) continue;
      m.at(0.98 + 0.14 * chance(Math.floor(i) + j, j)).stone((a + b) / 2, y + h / 2, r * 1.04, h * 0.52, 0.16 + 0.12 * chance(Math.floor(i), j + 40), 8, 0.39 + 0.3 * (chance(j, Math.floor(i) + 9) - 0.5));
    }
    y += h;
  }
}
const plank = (i: number) => 0.9 + 0.2 * chance(i, 2);

export const parts: Forms = {
  ...villageParts, ...belTineParts, ...laterParts, ...foundationParts,
  ...ferryParts, ...townParts,
  thatch: { size: [TW, TH, TD], stretch: [1.7, 2.2, 2.3], fine: (m) => thatch(m, false), plain: (m) => shutEaves(soffit(slopes(m, TW, TH, TD), TW, TD), TW, TH, TD) },
  'thatch-end': { size: [TW, TH, TD], stretch: [1.7, 2.2, 2.3], fine: (m) => thatch(m, true), plain: (m) => inside(shutEaves(soffit(slopes(m, TW, TH, TD), TW, TD), TW, TH, TD), TW, TH, TD) },
  tiles: { size: [LW, LH, LD], stretch: [1.3, 1.5, 1.5], fine: (m) => tiles(m, false), plain: (m) => shutEaves(soffit(slopes(m.at(0.9), LW, LH, LD), LW, LD), LW, LH, LD) },
  'tiles-end': { size: [LW, LH, LD], stretch: [1.3, 1.5, 1.5], fine: (m) => tiles(m, true), plain: (m) => inside(shutEaves(soffit(slopes(m.at(0.9), LW, LH, LD), LW, LD), LW, LH, LD), LW, LH, LD) },

  /** A face of river rock: round stones of all sizes, laid in rough courses in deep mortar. */
  cobble: { size: [8, 10, 0.4], stretch: [1.3, 1.25, 1.5], plain: 'bare', fine: (m) => cobbles(m) },
  /** The same round a `door-to-rooms`, with no stones behind it, or one would see them from within. */
  'cobble-door': { size: [8, 10, 0.4], stretch: [1.1, 1.25, 1.5], plain: 'bare', fine: (m) => cobbles(m, 2.25, 6.9) },
  /** Posts, rails and braces of a frame wall, standing a little out of its plaster. */
  timber: {
    size: [9, 9, 0.35], stretch: [1.4, 1.35, 1.5], plain: 'bare', keep: 0.75,
    fine: (m) => {
      const o = 0.25;
      m.at(1).slab(-4.5, 0, 0, -4.05, 9, o).slab(4.05, 0, 0, 4.5, 9, o).at(1.05).slab(-4.5, 8.35, 0, 4.5, 9, o + 0.08).slab(-4.5, 0, 0, 4.5, 0.6, o + 0.08).at(0.95).slab(-4.05, 4.2, 0, 4.05, 4.75, o - 0.04);
      for (const s of [-1, 1]) { // a curved brace, out of a naturally bent tree
        const pts: V[] = [[s * 4, 2.1, 0.1], [s * 3.3, 3.6, 0.1], [s * 2.3, 4.5, 0.1]], more: V[] = [[s * 4, 6.2, 0.1], [s * 3.2, 7.5, 0.1], [s * 2.1, 8.4, 0.1]];
        for (const p of [pts, more]) for (let i = 1; i < 3; i++) m.at(0.92).beam(p[i - 1], p[i], 0.5, 0.24, false);
      }
      for (const [x, y] of [[-4.25, 4.5], [4.25, 4.5], [-4.25, 8.65], [4.25, 8.65], [-4.25, 0.35], [4.25, 0.35]]) m.at(0.6).slab(x - 0.07, y - 0.07, 0, x + 0.07, y + 0.07, o + 0.14); // pegs
    },
  },
  /** Boards laid over one another, for barns and plain houses. */
  boards: {
    size: [8, 9, 0.3], stretch: [1.5, 1.4, 1.5], plain: 'bare',
    fine: (m) => { for (let k = 0; k < 10; k++) { const y = k * 0.9, t = plank(k); m.at(t).quad([-4, y, 0.24], [4, y, 0.24], [4, y + 0.9, 0.06], [-4, y + 0.9, 0.06]).at(0.5).quad([-4, y, 0], [4, y, 0], [4, y, 0.24], [-4, y, 0.24]); } for (const x of [-4, 3.8]) m.at(0.85).slab(x, 0, 0, x + 0.2, 9, 0.28); },
  },
  /** Old squared stones at the foot of a wall. */
  footing: {
    size: [8, 2, 0.5], stretch: [1.4, 1.6, 1.4], plain: (m) => m.at(0.84).slab(-4, -1, 0, 4, 2, 0.38),
    fine: (m) => { m.at(0.55).slab(-4, -1, 0, 4, 1.9, 0.25); for (let j = 0; j < 3; j++) { const n = 4 + (j % 2); for (let i = 0; i < n; i++) { const w = 8 / n, x = -4 + i * w, o = 0.34 + 0.14 * chance(i, j); m.at(0.84 + 0.14 * chance(i, j + 3)).slab(x + 0.05, -1 + j + 0.05, 0.1, x + w - 0.05, j - 0.05, o); } } },
  },

  /** A door of broad planks on long iron hinges, in a pegged frame. Its foot is at y = 0. */
  door: {
    size: [4.6, 7.6, 0.55], stretch: 1.25,
    fine: (m) => {
      m.at(0.8).quad([2.3, 0, 0], [-2.3, 0, 0], [-2.3, 7.6, 0], [2.3, 7.6, 0]).at(0.62).slab(-2.3, 0, -0.35, -1.75, 7.1, 0.4).slab(1.75, 0, -0.35, 2.3, 7.1, 0.4).slab(-2.45, 7, -0.35, 2.45, 7.6, 0.5).slab(-1.9, -0.15, 0, 1.9, 0.12, 0.55);
      for (let i = 0; i < 5; i++) m.at(0.95 + 0.14 * chance(i, 8)).slab(-1.75 + i * 0.7 + 0.02, 0.1, 0, -1.05 + i * 0.7 - 0.02, 7, 0.17);
      for (const y of [1.3, 5.6]) m.at(0.38).plate([[-1.7, y - 0.13], [0.9, y - 0.07], [1.2, y - 0.2], [1.5, y], [1.2, y + 0.2], [0.9, y + 0.07], [-1.7, y + 0.13]], 0.17, 0.23);
      m.at(0.35).slab(1.15, 3.3, 0.17, 1.45, 3.9, 0.22).beam([1.3, 3.55, 0.22], [1.3, 3.2, 0.4], 0.07).at(0.5).slab(-1.75, 3.35, 0.17, 1, 3.65, 0.24);
    },
    plain: (m) => m.at(0.62).box(-2.35, 0, 0, 2.35, 7.6, 0.12).at(0.96).quad([-1.75, 0.1, 0.17], [1.75, 0.1, 0.17], [1.75, 7, 0.17], [-1.75, 7, 0.17]),
  },
  /** The same where one can walk in: see docs/ROOMS.md. Its leaf is painted flat, as the one that opens is hung by layers/rooms
   *  as soon as somebody is near, and from inside nothing of this one may show. */
  'door-to-rooms': {
    size: [4.6, 7.6, 0.55], stretch: 1.25,
    fine: (m) => {
      const flat = (x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
      m.at(0.62).slab(-2.3, 0, 0, -1.75, 7.1, 0.4).slab(1.75, 0, 0, 2.3, 7.1, 0.4).slab(-2.45, 7, 0, 2.45, 7.6, 0.5);
      for (let i = 0; i < 5; i++) { m.at(0.95 + 0.14 * chance(i, 8)); flat(-1.75 + i * 0.7 + 0.02, 0, -1.05 + i * 0.7 - 0.02, 7, 0.17); m.at(0.7); flat(-1.05 + i * 0.7 - 0.02, 0, -1.05 + i * 0.7 + (i < 4 ? 0.02 : 0), 7, 0.17); }
      for (const y of [1.3, 5.6]) { m.at(0.38); flat(-1.7, y - 0.1, 1, y + 0.1, 0.22); m.tri([1, y - 0.18, 0.22], [1.5, y, 0.22], [1, y + 0.18, 0.22]); }
      m.at(0.35); flat(1.15, 3.3, 1.45, 3.9, 0.23); m.at(0.5); flat(-1.75, 3.35, 1, 3.65, 0.24);
    },
    plain: (m) => m.at(0.62).slab(-2.35, 0, 0, -1.75, 7.6, 0.12).slab(1.75, 0, 0, 2.35, 7.6, 0.12).slab(-1.75, 7, 0, 1.75, 7.6, 0.12).at(0.96).quad([-1.75, 0, 0.17], [1.75, 0, 0.17], [1.75, 7, 0.17], [-1.75, 7, 0.17]),
  },
  /** Double doors high enough for a cart, each with a cross of braces. */
  'barn-door': {
    size: [10, 9.6, 0.6], stretch: 1.3,
    fine: (m) => {
      m.at(0.62).slab(-5, 0, 0, -4.5, 9.2, 0.45).slab(4.5, 0, 0, 5, 9.2, 0.45).slab(-5.3, 9, 0, 5.3, 9.6, 0.55);
      for (let i = 0; i < 10; i++) m.at(0.92 + 0.16 * chance(i, 14)).slab(-4.5 + i * 0.9 + 0.02, 0.15, 0, -3.6 + i * 0.9 - 0.02, 9, 0.16);
      for (const s of [-1, 1]) { const a = s < 0 ? -4.4 : 0.1, b = a + 4.3; for (const y of [0.4, 4.4, 8.3]) m.at(0.72).slab(a, y, 0.16, b, y + 0.5, 0.3); m.at(0.78).beam([a + 0.1, 0.9, 0.22], [b - 0.1, 4.4, 0.22], 0.42, 0.14, false).beam([b - 0.1, 4.9, 0.22], [a + 0.1, 8.3, 0.22], 0.42, 0.14, false); }
      m.at(0.35).slab(-0.9, 4.45, 0.3, 0.9, 4.75, 0.42).at(0.7).quad([5, 0, 0], [-5, 0, 0], [-5, 9.6, 0], [5, 9.6, 0]);
    },
    plain: (m) => m.at(0.62).box(-5.1, 0, 0, 5.1, 9.6, 0.12).at(0.9).quad([-4.5, 0.15, 0.18], [4.5, 0.15, 0.18], [4.5, 9, 0.18], [-4.5, 9, 0.18]),
  },
  /** A sash window in a wooden frame, its shutters open against the wall. y = 0 is the underside of the sill. */
  window: {
    size: [6, 4.8, 0.55], stretch: 1.3,
    fine: (m) => {
      m.at(0.2).quad([-1.3, 0.4, 0.06], [1.3, 0.4, 0.06], [1.3, 4.4, 0.06], [-1.3, 4.4, 0.06]);
      m.at(0.8).slab(-1.6, 0.3, -0.35, -1.3, 4.5, 0.32).slab(1.3, 0.3, -0.35, 1.6, 4.5, 0.32).slab(-1.75, 4.4, -0.35, 1.75, 4.8, 0.4).slab(-1.85, 0, -0.35, 1.85, 0.35, 0.55);
      m.at(1.05).slab(-1.3, 2.3, 0.06, 1.3, 2.55, 0.24); // the sashes, the upper one in front
      for (const x of [-0.45, 0.45]) m.slab(x - 0.05, 0.35, 0.06, x + 0.05, 2.3, 0.14).slab(x - 0.05, 2.55, 0.06, x + 0.05, 4.4, 0.2);
      for (const [y, o] of [[1.35, 0.14], [3.5, 0.2]]) m.slab(-1.3, y - 0.05, 0.06, 1.3, y + 0.05, o);
      for (const s of [-1, 1]) {
        const a = s < 0 ? -3 : 1.72;
        for (let i = 0; i < 3; i++) m.at(0.98 + 0.12 * chance(i, 21 + s)).slab(a + i * 0.43 + 0.015, 0.4, 0, a + (i + 1) * 0.43 - 0.015, 4.4, 0.14);
        for (const y of [0.85, 3.6]) m.at(0.85).slab(a + 0.05, y, 0.14, a + 1.24, y + 0.3, 0.22);
        m.at(0.4).slab(s < 0 ? -1.85 : 1.6, 1, 0, s < 0 ? -1.6 : 1.85, 1.15, 0.24);
      }
    },
    plain: (m) => m.at(1).slab(-3, 0.4, -0.35, -1.72, 4.4, 0.16).slab(1.72, 0.4, -0.35, 3, 4.4, 0.16).at(0.82).slab(-1.7, 0.05, -0.35, 1.7, 4.75, 0.08).at(0.34).quad([-1.3, 0.4, 0.14], [1.3, 0.4, 0.14], [1.3, 4.4, 0.14], [-1.3, 4.4, 0.14]),
  },
  /** A small square light, for lofts and stables. */
  'window-small': {
    size: [2.4, 2.4, 0.35], stretch: 1.3,
    fine: (m) => { m.at(0.2).quad([-0.9, 0.3, 0.05], [0.9, 0.3, 0.05], [0.9, 2.1, 0.05], [-0.9, 2.1, 0.05]).at(0.85).slab(-1.15, 0.2, -0.35, -0.9, 2.2, 0.25).slab(0.9, 0.2, -0.35, 1.15, 2.2, 0.25).slab(-1.2, 2.1, -0.35, 1.2, 2.4, 0.3).slab(-1.2, 0, -0.35, 1.2, 0.3, 0.35).at(1).slab(-0.05, 0.3, 0.05, 0.05, 2.1, 0.15).slab(-0.9, 1.15, 0.05, 0.9, 1.25, 0.15); },
    plain: (m) => m.at(0.85).slab(-1.18, 0, -0.35, 1.18, 2.4, 0.08).at(0.3).quad([-0.9, 0.3, 0.13], [0.9, 0.3, 0.13], [0.9, 2.1, 0.13], [-0.9, 2.1, 0.13]),
  },

  /** A chimney of river rock with a stone cap and a clay pot. Its foot goes down inside the roof. */
  chimney: {
    size: [4, 13, 3.6], stretch: [1.4, 1.8, 1.4],
    fine: (m) => {
      const n = 10;
      for (let k = 0; k < n; k++) {
        const a = (k * 11) / n, b = ((k + 1) * 11) / n, i = 0.1 * (k % 2), x = 1.7 - i, z = 1.5 - i;
        m.at(0.62).box(-1.62, a, -1.42, 1.62, b, 1.42, 'tb');
        for (const s of [-1, 1]) for (let j = 0; j < 3; j++) { // stones on all four faces
          const u = (w: number) => -w + (j + 0.5) * ((2 * w) / 3), t = 0.94 + 0.16 * chance(j + k, s + 5), h = (b - a) / 2 - 0.05, c = (a + b) / 2, q = (f: (p: number, y: number, o: number) => V, w: number) => { const r = w / 3 - 0.05, x = u(w); m.at(t).quad(f(x - r * 0.8, c - h * 0.75, 0.16), f(x + r * 0.8, c - h * 0.75, 0.16), f(x + r * 0.8, c + h * 0.75, 0.16), f(x - r * 0.8, c + h * 0.75, 0.16)); const o = [[-r, -h], [r, -h], [r, h], [-r, h]], e = [[-r * 0.8, -h * 0.75], [r * 0.8, -h * 0.75], [r * 0.8, h * 0.75], [-r * 0.8, h * 0.75]]; for (let g = 0; g < 4; g++) { const l = (g + 1) % 4; m.quad(f(x + o[g][0], c + o[g][1], 0), f(x + o[l][0], c + o[l][1], 0), f(x + e[l][0], c + e[l][1], 0.16), f(x + e[g][0], c + e[g][1], 0.16)); } };
          q((p, y, o) => [s * p, y, s * (z + o)], x); q((p, y, o) => [s * (x + o), y, -s * p], z);
        }
      }
      m.at(1.04).box(-2, 11, -1.8, 2, 11.5, 1.8).at(0.95).box(-1.75, 11.5, -1.55, 1.75, 11.8, 1.55, 'b').at(0.8).lathe([[0.62, 11.8], [0.5, 12.8], [0.62, 12.85], [0.62, 13], [0.42, 13], [0.42, 12.5], [0, 12.5]], 9, [0.8, 0.8, 0.85, 0.6, 0.3, 0.2]);
    },
    plain: (m) => m.at(0.92).box(-1.75, 0, -1.55, 1.75, 11, 1.55, 'tb').at(1).box(-1.95, 11, -1.75, 1.95, 11.7, 1.75).at(0.75).lathe([[0.6, 11.7], [0.55, 13], [0, 13]], 5, [0.78, 0.4]),
  },
  /** A brick chimney, its last courses stepping out. */
  'chimney-brick': {
    size: [3.4, 12, 2.8], stretch: [1.4, 1.9, 1.4],
    fine: (m) => {
      const n = 26, step = (k: number) => (k > n - 5 ? 0.11 * (k - n + 5) : k % 2 ? 0.02 : 0);
      for (let k = 0; k < n; k++) { const a = (k * 11) / n, o = step(k); m.at(0.97 + 0.07 * Math.sin(k * 1.7)).box(-1.4 - o, a, -1.1 - o, 1.4 + o, a + 0.36, 1.1 + o).at(0.66).box(-1.36 - o, a + 0.36, -1.06 - o, 1.36 + o, a + 11 / n, 1.06 + o, 'tb'); }
      m.at(0.8).box(-1.5, 11, -1.2, 1.5, 11.2, 1.2, 'b').lathe([[0.55, 11.2], [0.45, 11.9], [0.55, 12], [0.4, 12], [0.4, 11.6], [0, 11.6]], 9, [0.9, 0.95, 0.7, 0.3, 0.2]);
    },
    plain: (m) => m.at(0.9).box(-1.42, 0, -1.12, 1.42, 10.2, 1.12, 'tb').at(0.95).box(-1.7, 10.2, -1.4, 1.7, 11.1, 1.4).at(0.75).lathe([[0.52, 11.1], [0.5, 12], [0, 12]], 5, [0.85, 0.4]),
  },
  /** The ends of floor beams under an upper storey that hangs over, with a bracket to each. y = 0 is the foot of the brackets,
   *  z = 0 the lower wall. */
  jetty: {
    size: [8, 3.4, 4], stretch: [1.35, 1.3, 1.3],
    fine: (m) => {
      for (let i = 0; i < 4; i++) {
        const x = -3 + i * 2;
        m.at(0.9).box(x - 0.3, 2.6, 0, x + 0.3, 3.4, 4.15, 'k');
        if (i % 2) for (const [a, b] of [[[0.15, 0.2], [0.9, 1.5]], [[0.9, 1.5], [2.6, 2.7]]]) m.at(0.8).beam([x, a[1], a[0]], [x, b[1], b[0]], 0.42, 0.42, false);
      }
      m.at(1.02).box(-4, 3.15, 3.75, 4, 3.75, 4.2, 'lr').at(0.7).slab(-4, 2.3, 0, 4, 2.7, 0.3);
    },
    plain: (m) => { for (let i = 0; i < 4; i++) { const x = -3 + i * 2; m.at(0.9).box(x - 0.3, 2.6, 0, x + 0.3, 3.4, 4.1, 'kt'); if (i % 2) m.at(0.8).beam([x, 0.2, 0.15], [x, 2.7, 2.3], 0.42, 0.42, false); } m.at(1).box(-4, 3.15, 3.75, 4, 3.75, 4.2, 'lrk'); },
  },

  /** What the inn's sign shows, for its stone and its water: a spring that leaps out of a rock. y = 0 is the foot of the board. */
  'emblem-rock': {
    size: [2.6, 1.3, 0.16], stretch: 1.2,
    fine: (m) => m.at(1).plate([[-1.25, 0.05], [0.35, 0.05], [0.3, 0.6], [-0.05, 1.05], [-0.5, 1.25], [-0.95, 0.95], [-1.2, 0.5]], 0, 0.1).at(1.15).plate([[-0.95, 0.3], [-0.45, 0.25], [-0.4, 0.95], [-0.75, 0.85]], 0.1, 0.15).at(0.8).plate([[-0.3, 0.2], [0.2, 0.2], [0.1, 0.55], [-0.25, 0.75]], 0.1, 0.14),
    plain: (m) => m.at(1).plate([[-1.25, 0.05], [0.35, 0.05], [-0.05, 1.05], [-0.6, 1.2], [-1.2, 0.5]], 0, 0.1),
  },
  'emblem-spring': {
    size: [2.6, 2.1, 0.16], stretch: 1.2,
    fine: (m) => {
      const jet: [number, number][] = [[-0.3, 1.1], [0.05, 1.75], [0.5, 1.9], [0.9, 1.5], [1.05, 0.55]];
      for (let i = 1; i < jet.length; i++) for (const [o, t, z] of [[0, 1.15, 0.14], [-0.2, 0.85, 0.11]]) { const [ax, ay] = jet[i - 1], [bx, by] = jet[i]; m.at(t).quad([ax + o * 0.5, ay - 0.13 + o, z], [bx + o * 0.5, by - 0.13 + o, z], [bx, by + 0.11, z], [ax, ay + 0.11, z]); }
      for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const x = -1.2 + i * 0.62, y = 0.06 + k * 0.14; if (k && x < 0.3) continue; m.at(1.1 - 0.15 * k).quad([x, y, 0.12 + 0.01 * (3 - k)], [x + 0.6, y, 0.12 + 0.01 * (3 - k)], [x + 0.6, y + 0.1, 0.12 + 0.01 * (3 - k)], [x + 0.15, y + 0.17, 0.12 + 0.01 * (3 - k)]); }
      for (const [x, y] of [[1.2, 1.35], [0.75, 2.05], [1.18, 0.95]]) m.at(1.25).plate([[x - 0.07, y], [x, y - 0.09], [x + 0.07, y], [x, y + 0.13]], 0.1, 0.13);
    },
    plain: (m) => m.at(1).quad([-0.3, 0.95, 0.12], [0.5, 1.6, 0.12], [0.5, 2, 0.12], [-0.1, 1.5, 0.12]).quad([0.5, 1.6, 0.12], [0.9, 0.5, 0.12], [1.15, 0.6, 0.12], [0.5, 2, 0.12]).quad([-1.2, 0.05, 0.12], [1.25, 0.05, 0.12], [1.25, 0.35, 0.12], [-1.2, 0.2, 0.12]),
  },

  /** A curing shed for tabac: a tall tight cone of boards with a vent at the top. */
  'curing-shed': {
    size: [20, 34, 20], stretch: 1.3,
    fine: (m) => {
      const n = 28, at = (i: number, r: number, y: number): V => [r * Math.cos((i / n) * 6.28319), y, r * Math.sin((i / n) * 6.28319)];
      for (let i = 0; i < n; i++) { for (const [r, y, q, u] of [[10, -1, 7, 11], [7, 11, 4, 22], [4, 22, 1.8, 30]]) m.at((i % 2 ? 0.9 : 1.02) + 0.08 * chance(i, 6)).quad(at(i + 1, r, y), at(i, r, y), at(i, q, u), at(i + 1, q, u)); }
      for (const [r, y] of [[7.15, 11], [4.15, 22]]) m.lathe([[r, y - 0.35], [r + 0.22, y - 0.35], [r + 0.16, y + 0.35], [r - 0.1, y + 0.35]], 18, [0.6, 0.7, 0.8]);
      for (let i = 0; i < 6; i++) m.at(0.6).beam(at(i * (n / 6), 1.6, 29.6), at(i * (n / 6), 1.6, 31.6), 0.25);
      m.lathe([[1, 29.9], [1, 31.5]], 8, [0.25]).lathe([[2.6, 31.3], [1.2, 33], [0, 34]], 12, [0.85, 0.95]).at(0.4).lathe([[0, 31.25], [2.6, 31.3]], 12);
    },
    plain: (m) => m.at(0.97).lathe([[10.05, -1], [1.9, 30]], 12).lathe([[1.6, 30], [1.6, 31.4]], 6, [0.45]).lathe([[2.6, 31.3], [0, 34]], 8, [0.9]),
  },
};
