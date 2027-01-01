// Numbers that plans share with code that runs in a worker, where three.js must not come along.
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 to 1, the same row of them for the same seed. */
export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
