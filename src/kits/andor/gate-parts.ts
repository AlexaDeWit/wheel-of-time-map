// What only the gates in Caemlyn's great wall need: a low vault for ten giants side by side, streaked stone, the Lion banner.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { arched } from './arch';
import { lion } from './emblems';

export const W = 86, H = 50, D = 30;
/** Half the way through, how high its curve rises, and where that starts: 20 high in all, as the books say. */
const R = 30, RISE = 12, SPRING = 8;

const LEAF = R, TOP = SPRING + RISE, curve = (x: number) => SPRING + RISE * Math.sqrt(Math.max(0, 1 - ((R - x) / R) ** 2));
/** One leaf of the gates, hinged at its left edge: its top follows the arch. Strapped with iron on both faces. */
function leaf(m: Model, n: number, rich: boolean) {
  const top = (k: number) => curve((k / n) * LEAF);
  for (const s of [1, -1]) {
    const q = (a: V, b: V, c: V, d: V) => (s > 0 ? m.quad(a, b, c, d) : m.quad(d, c, b, a)), z = s * 0.5;
    for (let i = 0; i < n; i++) { const a = -LEAF / 2 + (i * LEAF) / n, b = a + LEAF / n, e = rich ? 0.06 : 0; m.at(0.98 + 0.14 * (rich ? i % 2 : 0.5)); q([a + e, 0.4, z], [b - e, 0.4, z], [b - e, top(i + 1), z], [a + e, top(i), z]); }
    for (let j = 0; j < 5; j++) {
      const y = 1.8 + j * 3.9, x0 = y + 1 < SPRING ? -LEAF / 2 : LEAF / 2 - R * Math.sqrt(1 - ((y + 1 - SPRING) / RISE) ** 2), o = s * 0.75;
      m.at(1.45); q([x0, y, o], [LEAF / 2, y, o], [LEAF / 2, y + 1, o], [x0, y + 1, o]);
      if (rich) for (let i = 0; i < 9; i++) { const x = x0 + 1 + (i * (LEAF / 2 - x0 - 2)) / 8; m.at(1.9); q([x - 0.25, y + 0.28, s * 0.95], [x + 0.25, y + 0.28, s * 0.95], [x + 0.25, y + 0.72, s * 0.95], [x - 0.25, y + 0.72, s * 0.95]); }
    }
  }
  m.at(0.8).quad([LEAF / 2, 0.4, 0.5], [LEAF / 2, 0.4, -0.5], [LEAF / 2, TOP, -0.5], [LEAF / 2, TOP, 0.5]);
  for (let i = 0; i < n; i++) { const a = -LEAF / 2 + (i * LEAF) / n, b = a + LEAF / n; m.at(1).quad([a, top(i), 0.5], [b, top(i + 1), 0.5], [b, top(i + 1), -0.5], [a, top(i), -0.5]); }
}

/** Thin veins of pale stone, slanting and forking across a wall. `at` puts a point of the wall, x along and y up, in its place. */
function veins(m: Model, count: number, wide: number, steps: number, at: (x: number, y: number) => V) {
  const top = H - 0.5;
  for (let i = 0; i < count; i++) {
    const long = 14 + 30 * chance(i, 81), from = (top - long) * chance(i, 82), lean = long * (0.28 + 0.34 * chance(i, 83)) * (chance(i, 86) < 0.75 ? 1 : -0.6), thick = 0.16 + 0.34 * chance(i, 85) ** 2;
    const room = wide / 2 - Math.abs(lean) / 2 - 1.2, x0 = room * (2 * (((i + 0.2 + 0.6 * chance(i, 84)) * 0.618) % 1) - 1);
    const mid = (k: number) => x0 + lean * (k - 0.5) + 0.8 * Math.sin(k * 9 + i * 2), half = (k: number) => thick * (0.2 + Math.sin(k * Math.PI)) * (1 + 0.5 * Math.sin(k * 17 + i * 3));
    for (let j = 0; j < steps; j++) {
      const a = j / steps, b = (j + 1) / steps, ya = from + long * a, yb = from + long * b;
      m.at(1.04).quad(at(mid(a) - half(a), ya), at(mid(a) + half(a), ya), at(mid(b) + half(b), yb), at(mid(b) - half(b), yb));
    }
  }
}
const ROUND = 16; // a common `drum`'s shaft, which is 2 wider at its foot
const roundAt = (x: number, y: number): V => { const r = ROUND + Math.max(0, 2 - y / 4) + 0.36, a = (x / 100) * Math.PI * 2; return [r * Math.cos(a), y, -r * Math.sin(a)]; };

/** The cloth of a banner, flying from its pole at x = 0 towards +x. Flat where the Lion is, and rippling behind. */
function cloth(m: Model, n: number) {
  const z = (x: number) => (x < 9 ? 0 : 0.9 * Math.sin((x - 9) * 0.75)), y = (x: number, t: number) => t - (x > 9 ? (x - 9) * 0.12 : 0);
  for (let i = 0; i < n; i++) {
    const a = (i * 18) / n, b = ((i + 1) * 18) / n, t = (x: number) => z(x) + 0.06, u = (x: number) => z(x) - 0.06;
    m.at(1 + (i >= n / 2 ? 0.14 * Math.cos((a - 9) * 0.75) : 0)).quad([a, y(a, 0), t(a)], [b, y(b, 0), t(b)], [b, y(b, 10), t(b)], [a, y(a, 10), t(a)]).quad([b, y(b, 0), u(b)], [a, y(a, 0), u(a)], [a, y(a, 10), u(a)], [b, y(b, 10), u(b)]);
  }
}

const GATE = { W, H, D, R, RISE, SPRING };

export const gateParts: Forms = {
  /** Like the common one, a slab with an open way through, but 30 deep, with a way 60 wide and 20 high. z = 0 is its middle. */
  archway: { size: [W, H, D], stretch: 1.2, fine: (m) => arched(m, 23, true, GATE), plain: (m) => arched(m, 8, false, GATE) },
  'great-leaf': { size: [LEAF, TOP, 1.5], stretch: 1.3, fine: (m) => leaf(m, 14, true), plain: (m) => leaf(m, 4, false) },
  /** Streaks on a wall 50 high, to lay over `ashlar-great`, and on the shaft of a common `drum`. */
  streaks: { size: [40, 50, 0.1], stretch: [1.5, 1.2, 1.5], fine: (m) => veins(m, 14, 40, 10, (x, y) => [x, y, 0.58]), plain: (m) => veins(m, 14, 40, 3, (x, y) => [x, y, 0.58]) },
  'streaks-round': { size: [36, 50, 36], stretch: [2, 2.6, 2], fine: (m) => veins(m, 30, 100, 10, roundAt), plain: (m) => veins(m, 30, 100, 1, roundAt) },
  /** A pole 34 high, its banner, and the Lion for either side of it: its foot at the foot of the cloth. */
  flagpole: { size: [1, 34, 1], stretch: 1.3, plain: 'bare', keep: 1.5, fine: (m) => m.lathe([[0.3, 0], [0.16, 33], [0.42, 33.4], [0, 34]], 6) },
  banner: { size: [18, 10, 1.8], stretch: 1.3, fine: (m) => cloth(m, 16), plain: (m) => cloth(m, 8) },
  'lion-great': { size: [9, 9, 0.5], stretch: 1.4, fine: (m) => lion(m, 4.3), plain: (m) => lion(m, 4.3, true) },
};
