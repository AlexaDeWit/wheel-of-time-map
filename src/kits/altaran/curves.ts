// Curves that Ebou Dar's parts share: pointed arches, pierced screens, and what is turned on a lathe.
import type { Model, V } from '../model';

export type P = readonly [number, number];
/** The outline of a pointed arch, anticlockwise: from its right foot at y = 0, over the point, to its left foot. */
export function arch(w: number, spring: number, rise: number, n: number): P[] {
  const r = (w * w) / 4 / w + (rise * rise) / w, c = r - w / 2, end = Math.acos(c / r), half: P[] = [[w / 2, 0]];
  for (let i = 0; i <= n; i++) { const a = (end * i) / n; half.push([i === n ? 0 : r * Math.cos(a) - c, spring + r * Math.sin(a)]); }
  return [...half, ...half.slice(0, -1).reverse().map(([x, y]): P => [-x, y])];
}
/** Half the width of such an arch at a height. */
export const halfAt = (w: number, spring: number, rise: number) => (y: number): number => {
  const r = w / 4 + (rise * rise) / w;
  return y <= spring ? w / 2 : y >= spring + rise ? 0 : Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)) - (r - w / 2);
};
/** A moulding between two outlines with as many corners each: its face at z1, and both its edges. */
export function band(m: Model, inner: readonly P[], outer: readonly P[], z0: number, z1: number): Model {
  for (let i = 1; i < inner.length; i++) {
    const [a, b, c, d] = [outer[i - 1], outer[i], inner[i], inner[i - 1]], at = ([x, y]: P, z: number): V => [x, y, z];
    m.quad(at(a, z1), at(b, z1), at(c, z1), at(d, z1)).quad(at(a, z1), at(a, z0), at(b, z0), at(b, z1)).quad(at(d, z0), at(d, z1), at(c, z1), at(c, z0));
  }
  return m;
}
/** Ironwork or pierced wood: rings that link with all their neighbours, so that there is more hole than screen.
 *  `at` lays it on a surface: u to the right as one faces it, v up, o out of it. */
export function lace(m: Model, at: (u: number, v: number, o: number) => V, [u0, u1]: P, [v0, v1]: P, cell: number, half?: (v: number) => number, thick = 0.24): Model {
  const nu = Math.max(1, Math.round((u1 - u0) / cell)), nv = Math.max(1, Math.round((v1 - v0) / cell)), cu = (u1 - u0) / nu, cv = (v1 - v0) / nv, K = 8;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = u0 + (i + 0.5) * cu, v = v0 + (j + 0.5) * cv, o = ((i + j) % 2) * 0.05;
    if (half && Math.abs(u) > half(v)) continue;
    const p = (k: number, s: number): V => {
      const a = (k / K) * Math.PI * 2, y = Math.min(v1, Math.max(v0, v + cv * 0.72 * s * Math.sin(a))), x = Math.min(u1, Math.max(u0, u + cu * 0.72 * s * Math.cos(a))), h = half?.(y) ?? Infinity;
      return at(Math.min(h, Math.max(-h, x)), y, o);
    };
    for (let k = 0; k < K; k++) m.quad(p(k, 1), p(k + 1, 1), p(k + 1, 1 - thick), p(k, 1 - thick));
  }
  return m;
}
/** The same outline in fewer corners, for a plain form. */
export const thin = (profile: readonly P[], keep: readonly number[]): P[] => keep.map((i) => profile[i]);
