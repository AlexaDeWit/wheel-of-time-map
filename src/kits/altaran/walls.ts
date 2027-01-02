// What hangs on the walls of Ebou Dar's houses, and stands on their flat roofs. From the books: white plaster over
// brick, arched windows behind louvered shutters, balconies caged in white-painted iron, canal bridges, washing in the
// Rahad. How each is put together is ours.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { arch, band, halfAt, lace } from './curves';

const WALL = (u: number, v: number, o: number): V => [u, v, o];
/** A dark pointed opening in a moulded frame. */
const opening = (w: number, spring: number, rise: number, edge: number, out: number) => ({
  fine: (m: Model, n = 6) => band(m.at(0.2).plate(arch(w, spring, rise, n), 0.05, 0.05).at(1.02), arch(w, spring, rise, n), arch(w + edge * 2, spring, rise + edge * 1.3, n), -0.35, out),
  plain: (m: Model, tone = 0.36) => m.at(1).plate(arch(w + edge * 2, spring, rise + edge * 1.3, 2), 0, out * 0.4).at(tone).plate(arch(w, spring, rise, 2), out * 0.4, out * 0.4 + 0.08),
});

/** Two poles for a washing line, with a cleat each. */
const poles = (m: Model, rich: boolean) => { for (const x of [-3.5, 3.5]) { m.at(0.6).beam([x, -2.6, 1.92], [x, 4.25, 1.92], 0.24, 0.24, rich); if (rich) m.at(0.5).beam([x, 3.2, 1.6], [x, 3.2, 2.24], 0.12); } };

/** Louvered shutters, closed against the sun, in two leaves. */
const window: Form = {
  size: [4.6, 8.3, 0.6], stretch: [1.35, 2.1, 1.3],
  fine: (m) => {
    const w = 3.3, spring = 5.2, rise = 2.3, half = halfAt(w, spring, rise), n = 19, one = (spring + rise) / n;
    const mark = m.pos.length;
    opening(w, spring, rise, 0.45, 0.42).fine(m);
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const y = i * one, h = Math.min(half(y), half(y + one * 0.8)) - 0.2;
      if (h < 0.15) continue;
      const [a, b] = s < 0 ? [-h, -0.09] : [0.09, h];
      m.at(0.7 + 0.07 * chance(i, s + 2)).quad([a, y + 0.06, 0.3], [b, y + 0.06, 0.3], [b, y + one * 0.82, 0.14], [a, y + one * 0.82, 0.14]);
    }
    for (const s of [-1, 1]) m.at(0.94).slab(s < 0 ? -1.65 : 1.43, 0, 0, s < 0 ? -1.43 : 1.65, spring, 0.33).slab(s < 0 ? -0.1 : 0.01, 0, 0, s < 0 ? -0.01 : 0.1, spring + rise - 0.25, 0.33).slab(s < 0 ? -1.5 : 0.1, 2.5, 0, s < 0 ? -0.1 : 1.5, 2.72, 0.34);
    for (let i = mark + 1; i < m.pos.length; i += 3) m.pos[i] += 0.45;
    m.at(1.06).slab(-2.3, 0, 0, 2.3, 0.45, 0.6);
  },
  plain: (m) => { opening(3.3, 5.65, 2.3, 0.45, 0.42).plain(m, 0.58); m.at(1).slab(-2.3, 0, 0, 2.3, 0.45, 0.5); },
};

/** A great patch where plaster has come away and shows the brick, with a small one beside it. It goes by the brick's courses. */
const peel: Form = {
  size: [15, 14, 0.3], stretch: [1.7, 1.7, 1.5], plain: 'bare', keep: 5,
  fine: (m) => {
    const row = 0.45, brick = 1.15;
    const edge = (y: number, k: number) => 1.5 * Math.sin(y * 0.75 + k) + 0.8 * Math.sin(y * 1.9 + k * 2.1) + 0.7 * (chance(Math.round(y / row), k * 7) - 0.5); // frayed, yet all of one piece
    for (const [cx, cy, rx, ry, k] of [[-0.5, 7.4, 5, 6.6, 1], [5.4, 2, 1.7, 1.1, 2]]) for (let j = Math.ceil((cy - ry) / row); j * row < cy + ry - row * 0.5; j++) {
      const y = j * row, t = (y + row / 2 - cy) / ry, h = rx * Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.4)), fray = Math.min(1, rx / 3), x0 = Math.max(-7.4, cx - h + fray * edge(y, k)), x1 = Math.min(7.4, cx + h + fray * edge(y, k + 5));
      if (x1 - x0 < 0.4) continue;
      m.at(0.6).quad([x0, y, 0.05], [x1, y, 0.05], [x1, y + row, 0.05], [x0, y + row, 0.05]);
      for (let i = Math.floor(x0 / brick) - 1; i * brick < x1; i++) {
        const c = i * brick + (j % 2) * 0.55, u = Math.max(x0, c + 0.04), v = Math.min(x1, c + brick - 0.04);
        if (v - u > 0.15) m.at(0.9 + 0.16 * chance(i, j + 40) + 0.08 * Math.sin(y * 0.8)).quad([u, y + 0.05, 0.1], [v, y + 0.05, 0.1], [v, y + row - 0.02, 0.1], [u, y + row - 0.02, 0.1]);
      }
    }
  },
};

/** A balcony shut in by scrolled iron: whoever stands there sees out and is not seen. y = 0 is the foot of its brackets. */
const cage = (rails: boolean): Form => {
  const W = 9, D = 3.6, FLOOR = 1.5, H = rails ? 5 : 9.4;
  return {
    size: [W, H, D + 0.2], stretch: [1.7, 1.3, 1.35], keep: 0.9,
    fine: (m) => {
      const a = FLOOR + 0.35, b = H - 0.25;
      m.at(1.04).box(-W / 2, FLOOR, 0, W / 2, FLOOR + 0.35, D + 0.2, 'k').at(0.96);
      for (const x of [-3.4, 0, 3.4]) m.beam([x, 0.15, 0.12], [x, 0.85, 1.5], 0.2, 0.2, false).beam([x, 0.85, 1.5], [x, FLOOR, 2.9], 0.2, 0.2, false).slab(x - 0.14, 0, 0, x + 0.14, FLOOR, 0.16);
      m.at(0.42).quad([-W / 2, a, 0.06], [W / 2, a, 0.06], [W / 2, b, 0.06], [-W / 2, b, 0.06]); // the shade inside
      lace(m.at(1.05), (u, v, o) => [u, v, D + o], [-W / 2, W / 2], [a, b], 1.75);
      lace(m.at(1), (u, v, o) => [-W / 2 - o, v, u], [0, D], [a, b], 1.75);
      lace(m, (u, v, o) => [W / 2 + o, v, D - u], [0, D], [a, b], 1.75);
      for (const x of [-W / 2, -W / 6, W / 6, W / 2]) m.at(1.05).box(x - 0.09, a, D - 0.07, x + 0.09, b, D + 0.12, 'tb');
      m.at(1.06).box(-W / 2 - 0.1, b, rails ? D - 0.12 : 0, W / 2 + 0.1, H, D + 0.2, 'k');
      if (rails) for (const s of [-1, 1]) m.box(s * (W / 2) - 0.1, b, 0, s * (W / 2) + 0.1, H, D, 'kf');
    },
    plain: (m) => m.at(1.04).box(-W / 2, FLOOR, 0, W / 2, FLOOR + 0.35, D + 0.2, 'k').at(0.8).box(-W / 2, FLOOR + 0.35, 0, W / 2, H - 0.25, D, 'kbt').at(1.06).box(-W / 2 - 0.1, H - 0.25, 0, W / 2 + 0.1, H, D + 0.2, 'k'),
  };
};

/** One bay of an arched screen of carved wood or stone, set in a wide window. */
const screen: Form = {
  size: [8, 9, 0.6], stretch: [1.4, 1.4, 1.3], keep: 0.7,
  fine: (m) => {
    const w = 6.4, spring = 4.6, rise = 3.2, half = halfAt(w, spring, rise), mark = m.pos.length;
    opening(w, spring, rise, 0.55, 0.5).fine(m, 7);
    lace(m.at(0.98), WALL, [-w / 2, w / 2], [0, spring + rise - 0.3], 0.8, half, 0.2);
    for (const x of [-1.07, 1.07]) m.at(1.03).slab(x - 0.1, 0, 0, x + 0.1, half(7) < 1.07 ? 7 : 7.2, 0.26);
    for (let i = mark; i < m.pos.length; i += 3) { m.pos[i + 1] += 0.45; if (m.pos[i + 2] > 0 && m.pos[i + 2] < 0.051 && m.shade[i / 3] > 0.9) m.pos[i + 2] += 0.16; }
    for (let i = mark; i < m.pos.length; i += 3) if (m.pos[i + 2] === 0 && m.shade[i / 3] === 0.98) m.pos[i + 2] = 0.16;
    m.at(1.06).slab(-4, 0, 0, 4, 0.45, 0.6);
  },
  plain: (m) => { const mark = m.pos.length; opening(6.4, 4.6, 3.2, 0.55, 0.5).plain(m, 0.66); for (let i = mark + 1; i < m.pos.length; i += 3) m.pos[i] += 0.45; m.at(1).slab(-4, 0, 0, 4, 0.45, 0.5); },
};

/** The same opening when its shutters are gone. */
const empty = (size: Form['size'], w: number, spring: number, rise: number, edge: number, foot: number): Form => ({
  size, stretch: [1.5, 2.2, 1.5],
  fine: (m) => { const mark = m.pos.length; opening(w, spring, rise, edge, 0.42).fine(m); for (let i = mark + 1; i < m.pos.length; i += 3) m.pos[i] += foot; },
  plain: (m) => { const mark = m.pos.length; opening(w, spring, rise, edge, 0.42).plain(m, 0.24); for (let i = mark + 1; i < m.pos.length; i += 3) m.pos[i] += foot; },
});

export const walls: Forms = {
  'window-broken': empty([4.6, 8.3, 0.6], 3.3, 5.2, 2.3, 0.45, 0.2), 'screen-broken': empty([8, 9, 0.6], 6.4, 4.6, 3.2, 0.55, 0.2), 'opening-broken': empty([9.4, 9.6, 0.6], 7.8, 5, 3.6, 0.7, 0),
  window, screen, peel, balcony: cage(false), 'balcony-low': cage(true),

  /** A door of planks under a pointed arch, with a row of studs. */
  door: {
    size: [5.2, 9, 0.6], stretch: 1.35,
    fine: (m) => {
      const w = 3.9, spring = 5.6, rise = 2.5, half = halfAt(w, spring, rise);
      opening(w, spring, rise, 0.6, 0.55).fine(m, 7);
      m.at(0.7).plate(arch(w + 1.2, spring, rise + 0.78, 7), 0, 0, true); // its back, for where it stands open
      for (let i = 0; i < 6; i++) { // planks, cut to the arch
        const a = -w / 2 + (i * w) / 6 + 0.025, b = a + w / 6 - 0.05, top = (x: number) => { let y = spring; while (y < spring + rise && half(y) > Math.abs(x)) y += 0.05; return y; };
        m.at(0.9 + 0.14 * chance(i, 3)).quad([a, 0.1, 0.2], [b, 0.1, 0.2], [b, top(b), 0.2], [a, top(a), 0.2]);
      }
      for (const y of [1.2, 3.3, 5.4]) { m.at(0.72).slab(-w / 2, y, 0.2, w / 2, y + 0.3, 0.27); for (let i = 0; i < 6; i++) m.at(0.45).slab(-1.7 + i * 0.66, y + 0.09, 0.27, -1.58 + i * 0.66, y + 0.21, 0.33); }
      m.at(0.4).slab(0.2, 3.9, 0.2, 0.42, 4.4, 0.38);
    },
    plain: (m) => opening(3.9, 5.6, 2.5, 0.6, 0.55).plain(m.at(0.7).plate(arch(5.1, 5.6, 3.28, 2), 0, 0, true), 0.8),
  },
  /** An open arch wide enough for a counter or a cart, dark inside. */
  opening: {
    size: [9.4, 9.6, 0.6], stretch: [1.5, 1.3, 1.3],
    fine: (m) => { opening(7.8, 5, 3.6, 0.7, 0.55).fine(m, 8); m.at(0.34).quad([-3.9, 0.02, 0.07], [3.9, 0.02, 0.07], [3.9, 1.6, 0.07], [-3.9, 1.6, 0.07]); },
    plain: (m) => opening(7.8, 5, 3.6, 0.7, 0.55).plain(m, 0.24),
  },
  /** A bare square hole with a worn sill, as in the Rahad. */
  gap: {
    size: [3.4, 5, 0.4], stretch: 1.35,
    fine: (m) => { m.at(0.18).quad([-1.3, 0.35, 0.05], [1.3, 0.35, 0.05], [1.3, 4.5, 0.05], [-1.3, 4.5, 0.05]).at(0.95).slab(-1.7, 0, 0, 1.7, 0.35, 0.4).at(0.82).slab(-1.5, 0.35, 0, -1.3, 4.6, 0.16).slab(1.3, 0.35, 0, 1.5, 4.6, 0.16).slab(-1.7, 4.5, 0, 1.7, 5, 0.2).at(0.6).beam([-1.3, 2.5, 0.1], [0.2, 2.7, 0.1], 0.12, 0.1).slab(-0.05, 0.35, 0.05, 0.07, 4.5, 0.12); },
    plain: (m) => m.at(0.85).slab(-1.6, 0, 0, 1.6, 5, 0.1).at(0.22).quad([-1.3, 0.35, 0.15], [1.3, 0.35, 0.15], [1.3, 4.5, 0.15], [-1.3, 4.5, 0.15]),
  },
  'gap-broken': { size: [3.4, 5, 0.4], stretch: 1.35, fine: (m) => hole(m), plain: (m) => hole(m) },
  /** The moulding that marks a floor. */
  course: {
    size: [8, 0.9, 0.7], stretch: [1.5, 1.4, 1.5],
    fine: (m) => { m.at(1).slab(-4, 0.5, 0, 4, 0.9, 0.7).at(0.9).slab(-4, 0.22, 0, 4, 0.5, 0.42).at(0.8).slab(-4, 0, 0, 4, 0.22, 0.2); },
    plain: (m) => m.at(0.97).slab(-4, 0.2, 0, 4, 0.9, 0.55),
  },
  /** The low wall round a flat roof, on its edge: its back is the side towards the roof. */
  parapet: {
    size: [8, 3.4, 1.2], stretch: [1.5, 1.5, 1.3], keep: 0.35,
    fine: (m) => {
      m.at(0.98).box(-4, 0, 0.1, 4, 2.9, 0.95, 'tb').at(1.06).box(-4, 2.9, 0, 4, 3.4, 1.2).at(0.96).box(-4, 0, 0.1, 4, 0.5, 1.15, 'kb');
      for (let i = 0; i < 4; i++) { const x = -3 + i * 2; m.at(0.55).plate(arch(0.9, 0.9, 0.65, 3).map(([a, b]) => [a + x, b + 0.9]), 0.95, 0.97).at(0.5).quad([x + 0.45, 0.9, 0.09], [x - 0.45, 0.9, 0.09], [x - 0.45, 2.1, 0.09], [x + 0.45, 2.1, 0.09]); }
    },
    plain: (m) => m.at(0.96).box(-4, 0, 0.1, 4, 2.9, 1, 'tb').at(1.06).box(-4, 2.9, 0, 4, 3.4, 1.2),
  },
  /** The tiled floor of a flat roof. Its top is at y = 0.25. */
  rooftop: {
    size: [12, 0.25, 12], stretch: [3.5, 1.5, 3.5], keep: 0.6,
    fine: (m) => { m.at(0.6).quad([-6, 0, -6], [6, 0, -6], [6, 0, 6], [-6, 0, 6]); m.at(0.8).quad([-6, 0.2, 6], [6, 0.2, 6], [6, 0.2, -6], [-6, 0.2, -6]); const n = 12; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -6 + i, z = -6 + j; m.at(0.95 + 0.1 * chance(i, j) + 0.05 * Math.sin(i * 0.9 + j * 0.6)).quad([x + 0.05, 0.25, z + 0.95], [x + 0.95, 0.25, z + 0.95], [x + 0.95, 0.25, z + 0.05], [x + 0.05, 0.25, z + 0.05]); } },
    plain: (m) => m.at(0.97).quad([-6, 0.25, 6], [6, 0.25, 6], [6, 0.25, -6], [-6, 0.25, -6]).at(0.6).quad([-6, 0, -6], [6, 0, -6], [6, 0, 6], [-6, 0, 6]),
  },
  /** The trap door that roofs are reached by, let down on its kerb. */
  hatch: {
    size: [4.4, 1.1, 5], stretch: 1.3,
    fine: (m) => { m.at(0.7).box(-2.2, 0, -2.5, 2.2, 0.8, 2.5, 'tb'); for (let i = 0; i < 5; i++) m.at(0.92 + 0.15 * chance(i, 6)).box(-2.1 + i * 0.84, 0.8, -2.4, -1.3 + i * 0.84, 1, 2.4, 'b'); for (const z of [-1.6, 1.5]) m.at(0.7).box(-2.1, 1, z - 0.2, 2.1, 1.1, z + 0.2, 'b'); },
    plain: (m) => m.at(0.8).box(-2.2, 0, -2.5, 2.2, 1.05, 2.5, 'b'),
  },
  /** Cloth stretched over a shop's front on two poles. y = 0 is the street. */
  awning: {
    size: [10, 9.4, 6.4], stretch: [1.5, 1.2, 1.3],
    fine: (m) => {
      const n = 10, at = (x: number, t: number): V => [x, 9.4 - 2.2 * t - 0.5 * Math.sin(t * Math.PI), 6.2 * t];
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
        const a = -5 + i, b = a + 1, s = k / 4, t = (k + 1) / 4;
        m.at(i % 2 ? 1.06 : 0.84).quad(at(a, t), at(b, t), at(b, s), at(a, s)).at(0.6).quad(at(b, s), at(b, t), at(a, t), at(a, s));
        if (k === 3) { const [, y, z] = at(0, 1); m.at(i % 2 ? 1 : 0.8).tri([a, y, z], [a + 0.5, y - 0.9, z + 0.02], [b, y, z]).tri([b, y, z], [a + 0.5, y - 0.9, z + 0.02], [a, y, z]); }
      }
      for (const x of [-4.8, 4.8]) m.at(0.5).box(x - 0.1, -1.7, 5.9, x + 0.1, 7.2, 6.1, 'b');
    },
    plain: (m) => { m.at(0.95).quad([-5, 7.2, 6.2], [5, 7.2, 6.2], [5, 9.4, 0], [-5, 9.4, 0]).at(0.6).quad([5, 9.4, 0], [5, 7.2, 6.2], [-5, 7.2, 6.2], [-5, 9.4, 0]); for (const x of [-4.8, 4.8]) m.at(0.5).box(x - 0.1, -1.7, 5.9, x + 0.1, 7.2, 6.1, 'tb'); },
  },
  /** Washing on a pole out of a window. */
  laundry: {
    size: [7, 4.4, 2.4], stretch: 1.4,
    fine: (m) => {
      m.at(0.5).beam([-3.5, 4, 1.9], [3.5, 4, 1.9], 0.1).beam([-3, 3.4, -0.6], [-3, 4, 2], 0.1).beam([3, 3.4, -0.6], [3, 4, 2], 0.1);
      const things = [[-3.2, 1.5, 3.3], [-1.55, 1.1, 2.1], [-0.3, 1.8, 3.8], [1.7, 1.5, 2.6]];
      things.forEach(([x, w, h], k) => { const n = 3; for (let i = 0; i < n; i++) { const a = x + (i * w) / n, b = a + w / n, z = (c: number) => 1.9 + 0.22 * Math.sin(c * 5 + k), low = 4 - h + 0.2 * chance(k, i), t = 0.82 + 0.3 * chance(k, 7) + 0.07 * (i % 2); m.at(t).quad([a, low, z(a)], [b, low, z(b)], [b, 4, 1.96], [a, 4, 1.96]).at(t * 0.85).quad([b, low, z(b) - 0.02], [a, low, z(a) - 0.02], [a, 4, 1.94], [b, 4, 1.94]); } });
    },
    plain: (m) => { for (const [x, w, h] of [[-3.2, 1.5, 3.3], [-1.55, 1.1, 2.1], [-0.3, 1.8, 3.8], [1.7, 1.5, 2.6]]) m.at(0.96).quad([x, 4 - h, 1.9], [x + w, 4 - h, 1.9], [x + w, 4, 1.95], [x, 4, 1.95]).at(0.84).quad([x + w, 4 - h, 1.88], [x, 4 - h, 1.88], [x, 4, 1.93], [x + w, 4, 1.93]); m.at(0.5).beam([-3.5, 4, 1.9], [3.5, 4, 1.9], 0.1).beam([-3, 3.4, -0.6], [-3, 4, 2], 0.1, 0.1, false).beam([3, 3.4, -0.6], [3, 4, 2], 0.1, 0.1, false); },
  },
  /** Poles for such a line where no wall is near. They go down far enough for a line that is hung higher. */
  'laundry-poles': { size: [7, 6.4, 2.4], stretch: [1.4, 1.2, 1.4], keep: 0.8, fine: (m) => poles(m, true), plain: (m) => poles(m, false) },
  /** A stair of solid masonry up the side of a house to its roof, rising towards +x. */
  stair: {
    size: [17, 10, 3.4], stretch: [1.4, 1.5, 1.3],
    fine: (m) => { const n = 15; for (let i = 0; i < n; i++) { const a = -8 + (i * 14) / n, y = ((i + 1) * 10) / n; m.at(0.96).box(a, i ? 0 : -1, 0, a + 14 / n + (i === n - 1 ? 2 : 0), y - 0.08, 3.3, 'kbr').at(1.08).box(a - 0.06, y - 0.08, 0, a + 14 / n + (i === n - 1 ? 2 : 0), y, 3.4, 'kb'); } m.at(0.9).quad([8, 0, 3.3], [8, 0, 0], [8, 10, 0], [8, 10, 3.3]); },
    plain: (m) => m.at(0.96).quad([-8, 0, 3.3], [6, 0, 3.3], [6, 10, 3.3], [-8, 0.5, 3.3]).quad([6, 0, 3.3], [8, 0, 3.3], [8, 10, 3.3], [6, 10, 3.3]).at(1.02).quad([-8, 0.5, 3.3], [6, 10, 3.3], [6, 10, 0], [-8, 0.5, 0]).quad([6, 10, 3.3], [8, 10, 3.3], [8, 10, 0], [6, 10, 0]).at(0.9).quad([8, 0, 3.3], [8, 0, 0], [8, 10, 0], [8, 10, 3.3]).quad([-8, 0, 0], [-8, 0, 3.3], [-8, 0.5, 3.3], [-8, 0.5, 0]),
  },
  /** A tall clay jar for oil or water. */
  /** A plastered chimney with a cap on four short posts. */
  chimney: {
    size: [4, 9, 4], stretch: [1.5, 3, 1.5],
    fine: (m) => { m.box(-1.7, -1, -1.7, 1.7, 7.4, 1.7, 'bt').at(1.06).box(-1.95, 7.1, -1.95, 1.95, 7.6, 1.95).at(0.2).box(-1.1, 7.6, -1.1, 1.1, 7.7, 1.1, 'b').at(1); for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) m.box(x - 0.25, 7.6, z - 0.25, x + 0.25, 8.5, z + 0.25, 'tb'); m.at(1.05).box(-2, 8.5, -2, 2, 9, 2); },
    plain: (m) => m.box(-1.8, -1, -1.8, 1.8, 7.6, 1.8, 'bt').at(0.6).box(-1.5, 7.6, -1.5, 1.5, 8.5, 1.5, 'bt').at(1.05).box(-2, 8.5, -2, 2, 9, 2),
  },
  jar: {
    size: [2.4, 3.6, 2.4], stretch: 1.5,
    fine: (m) => m.lathe([[0.5, 0], [0.85, 0.6], [1.18, 1.7], [1.05, 2.6], [0.55, 3.1], [0.5, 3.3], [0.7, 3.45], [0.7, 3.6], [0.45, 3.6], [0.4, 3], [0, 3]], 14, [0.85, 0.95, 1, 1.05, 0.9, 0.8, 1, 1.1, 0.4, 0.25]),
    plain: (m) => m.lathe([[0.5, 0], [1.16, 1.7], [0.6, 3.1], [0.66, 3.6], [0, 3.55]], 7, [0.95, 1.02, 0.95, 0.5]),
  },
};
function hole(m: Model) { m.at(0.18).quad([-1.3, 0.35, 0.05], [1.3, 0.35, 0.05], [1.3, 4.5, 0.05], [-1.3, 4.5, 0.05]).at(0.9).slab(-1.7, 0, 0, 1.7, 0.35, 0.3); }
