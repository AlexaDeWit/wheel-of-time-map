// Helpers for shapes that no lathe or saw can make: skins laid over rings of points.
import type { Form } from '../format';
import type { Model, V } from '../model';

export const TAU = Math.PI * 2;
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A part whose two forms come from one drawing. */
export const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 2, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

/** A skin over rings, each with as many points and wound anticlockwise as seen from the far end of the row. `tone` may shade each face. */
export function skin(m: Model, rings: readonly (readonly V[])[], { ends = 'both', tone }: { ends?: 'both' | 'none' | 'first' | 'last'; tone?: (i: number, k: number) => number } = {}): Model {
  const n = rings[0].length, was = m.tone;
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (tone) m.at(tone(i, k)); m.quad(rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i]); }
  const lid = (ring: readonly V[], up: boolean) => { const mid = ring.reduce((s, p) => add(s, p, 1 / n), [0, 0, 0] as V); for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (up) m.tri(mid, ring[i], ring[j]); else m.tri(mid, ring[j], ring[i]); } };
  m.at(was);
  if (ends === 'both' || ends === 'first') lid(rings[0], false);
  if (ends === 'both' || ends === 'last') lid(rings.at(-1)!, true);
  return m;
}
/** A ring across a path: its points at the corners `shape` of a flat figure, x to the right of the way and y over it. */
export function across(at: V, way: V, shape: readonly (readonly [number, number])[], over: V = [0, 1, 0], turn = 0): V[] {
  const unit = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const w = unit(way), side = unit(cross(Math.abs(w[1]) > 0.98 && Math.abs(over[1]) > 0.98 ? [0, 0, 1] : over, w)), up = cross(w, side), c = Math.cos(turn), s = Math.sin(turn);
  return shape.map(([x, y]) => { const u = x * c - y * s, v = x * s + y * c; return add(add(at, side, u), up, v); });
}
export const round = (n: number, r: number, r2 = r, from = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * TAU; return [r * Math.cos(a), r2 * Math.sin(a)]; });
