// Chance and waves that depend on a place alone, for ground that is made in a worker and asked for on the page.

/** 0..1 from a lattice point. */
export function hash(i: number, j: number, seed: number): number {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
function corner(i: number, j: number, seed: number, x: number, y: number): number {
  const a = hash(i, j, seed) * 2 * Math.PI;
  return Math.cos(a) * x + Math.sin(a) * y;
}
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** Gradient noise, about -0.7..0.7. */
export function noise(x: number, y: number, seed: number): number {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = ease(fx), v = ease(fy);
  const a = corner(i, j, seed, fx, fy), b = corner(i + 1, j, seed, fx - 1, fy);
  const c = corner(i, j + 1, seed, fx, fy - 1), d = corner(i + 1, j + 1, seed, fx - 1, fy - 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
