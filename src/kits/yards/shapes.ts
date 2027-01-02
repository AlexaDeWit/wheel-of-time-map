// Board work that small buildings share.
import { chance, type Model, type V } from '../model';

/** Boards side by side from a to b along x, each with its own top, both faces. */
export function boards(m: Model, a: number, b: number, y0: number, y1: number, z: number, rich: boolean, { thick = 0.14, wide = 0.75, salt = 0, rough = 0.12 } = {}) {
  if (!rich) { m.at(0.94).box(a, y0, z - thick / 2, b, y1, z + thick / 2, 'b'); return; }
  const n = Math.max(1, Math.round((b - a) / wide)), one = (b - a) / n;
  for (let i = 0; i < n; i++) m.at(0.86 + 0.2 * chance(i, salt)).box(a + i * one + 0.02, y0, z - thick / 2, a + (i + 1) * one - 0.02, y1 - rough * chance(i, salt + 1), z + thick / 2, 'b');
}
/** The same along z, at one x. */
export function side(m: Model, x: number, z0: number, z1: number, y0: number, top: (z: number) => number, rich: boolean, salt = 0) {
  const n = rich ? Math.max(1, Math.round((z1 - z0) / 0.75)) : 1, one = (z1 - z0) / n, t = 0.07;
  for (let i = 0; i < n; i++) {
    const a = z0 + i * one + (rich ? 0.02 : 0), b = z0 + (i + 1) * one - (rich ? 0.02 : 0), ya = top(a), yb = top(b);
    m.at(rich ? 0.84 + 0.2 * chance(i, salt) : 0.92).quad([x + t, y0, b], [x + t, y0, a], [x + t, ya, a], [x + t, yb, b]).quad([x - t, y0, a], [x - t, y0, b], [x - t, yb, b], [x - t, ya, a]);
    m.at(0.75).quad([x - t, y0, b], [x + t, y0, b], [x + t, yb, b], [x - t, yb, b]).quad([x + t, y0, a], [x - t, y0, a], [x - t, ya, a], [x + t, ya, a]).at(1.05).quad([x - t, yb, b], [x + t, yb, b], [x + t, ya, a], [x - t, ya, a]);
  }
}
/** A roof of boards that slopes one way, from high at z0 to low at z1, either way. */
export function slope(m: Model, x0: number, x1: number, z0: number, y0: number, z1: number, y1: number, rich: boolean, salt = 0) {
  const n = rich ? Math.round((x1 - x0) / 0.85) : 1, one = (x1 - x0) / n, t = 0.16;
  for (let i = 0; i < n; i++) {
    const lo = x0 + i * one + (rich ? 0.02 : 0), hi = x0 + (i + 1) * one - (rich ? 0.02 : 0), [a, b] = z1 > z0 ? [lo, hi] : [hi, lo], d = rich ? 0.05 * (i % 2) : 0, k = rich ? 0.2 * Math.sign(z1 - z0) * chance(i, salt) : 0;
    const P = (x: number, z: number, y: number): V => [x, y + d, z];
    m.at(rich ? 0.92 + 0.2 * chance(i, salt + 1) : 1.02).quad(P(a, z1 + k, y1), P(b, z1 + k, y1), P(b, z0, y0), P(a, z0, y0));
    const edge = 0.02 * Math.sign(b - a), A = a - edge, B = b + edge, U = (x: number, z: number, y: number): V => [x, y, z]; // the underside leaves no slit between two boards
    m.at(0.6).quad(U(B, z1 + k, y1 - t), U(A, z1 + k, y1 - t), U(A, z0, y0 - t), U(B, z0, y0 - t));
    m.at(0.78).quad(P(a, z1 + k, y1 - t), P(b, z1 + k, y1 - t), P(b, z1 + k, y1), P(a, z1 + k, y1)).quad(P(b, z0, y0 - t), P(a, z0, y0 - t), P(a, z0, y0), P(b, z0, y0))
      .quad(P(b, z1 + k, y1 - t), P(b, z0, y0 - t), P(b, z0, y0), P(b, z1 + k, y1)).quad(P(a, z0, y0 - t), P(a, z1 + k, y1 - t), P(a, z1 + k, y1), P(a, z0, y0));
  }
}
export const post = (m: Model, x: number, z: number, y0: number, y1: number, w = 0.3) => m.at(0.78).box(x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2, 'b');
