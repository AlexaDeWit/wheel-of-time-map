// The double-pointed arch, which is Tarabon's own: two points side by side, with a cusp hanging between them.
import type { Model } from '../model';
import { band, type P } from '../altaran/curves';

/** How far up from its spring to its points the cusp hangs. */
const DIP = 0.42;
/** The outline, anticlockwise: from its right foot at y = 0, over both points, to its left foot. */
export function twin(w: number, spring: number, rise: number, n: number): P[] {
  const a = w / 4, half: P[] = [[w / 2, 0]];
  for (let i = 0; i <= n; i++) { const t = i / n; half.push([a + a * (1 - t * t), spring + rise * t]); }
  for (let i = 1; i <= n; i++) { const t = 1 - i / n; half.push([i === n ? 0 : a * t * t, spring + rise * (DIP + (1 - DIP) * t)]); }
  return [...half, ...half.slice(0, -1).reverse().map(([x, y]): P => [-x, y])];
}
/** How high such an arch is over a point of its foot. */
export const over = (w: number, spring: number, rise: number) => (x: number): number => {
  const a = w / 4, u = Math.abs(x) - a;
  return u > a ? 0 : u >= 0 ? spring + rise * Math.sqrt(1 - u / a) : spring + rise * (DIP + (1 - DIP) * Math.sqrt(Math.max(0, 1 + u / a)));
};
const raise = (ps: P[], x: number, y: number): P[] => ps.map(([a, b]) => [a + x, b + y]);
/** A dark opening in a moulded frame, its foot at (x, y). */
export function opening(m: Model, w: number, spring: number, rise: number, edge: number, out: number, rich: boolean, { dark = 0.2, x = 0, y = 0, tone = 1.02, few = 2 } = {}): Model {
  const n = rich ? 5 : few, inner = raise(twin(w, spring, rise, n), x, y), outer = raise(twin(w + edge * 2, spring, rise + edge * 1.2, n), x, y);
  if (!rich) return m.at(tone * 0.97).plate(outer, 0, out * 0.45).at(dark + 0.08).plate(inner, out * 0.45 + 0.1, out * 0.45 + 0.1);
  band(m.at(dark).plate(inner, 0.08, 0.08).at(tone), inner, outer, 0, out);
  const mid = raise(twin(w + edge * 0.9, spring, rise + edge * 0.5, n), x, y);
  return band(m.at(tone * 0.84), inner, mid, out - 0.02, out + 0.06);
}
/** A flat strip that faces out of the wall, along a line of points. */
export function strip(m: Model, pts: readonly (readonly [number, number, number])[], wide: number): Model {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = (dy / l) * wide / 2, uy = (-dx / l) * wide / 2;
    m.quad([a[0] + ux, a[1] + uy, a[2]], [b[0] + ux, b[1] + uy, b[2]], [b[0] - ux, b[1] - uy, b[2]], [a[0] - ux, a[1] - uy, a[2]]);
  }
  return m;
}
/** A scroll: a spiral of `turns` round (x, y), starting on its outside. */
export const scroll = (x: number, y: number, r: number, z: (y: number) => number, turns = 1.4, from = 0, hand = 1, n = 11): [number, number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = from + hand * turns * Math.PI * 2 * t, k = r * (1 - 0.78 * t), v = y + k * Math.sin(a); return [x + k * Math.cos(a), v, z(v)]; });
