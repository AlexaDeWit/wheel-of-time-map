import { describe, expect, it } from 'vitest';
import { furthest } from './shapes';

/** Distance to a triangle by trying a great many points of it. */
function slow(p: number[], v: number[], t: number): number {
  let least = Infinity;
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60 - i; j++) {
    const a = i / 60, b = j / 60, c = 1 - a - b;
    least = Math.min(least, Math.hypot(...[0, 1, 2].map((k) => p[k] - (v[t + k] * a + v[t + 3 + k] * b + v[t + 6 + k] * c))));
  }
  return least;
}
/** The same numbers every time. */
const some = (n: number, seed: number) => Array.from({ length: n }, (_, i) => { const s = Math.sin((i + 1) * 12.9898 + seed) * 43758.5453; return (s - Math.floor(s)) * 10; });

describe('how far a rich form is from its plain one', () => {
  it('is the distance of the corner that lies furthest off', () => {
    for (let seed = 0; seed < 6; seed++) {
      const from = some(45, seed), to = some(72, seed + 50), mine = Math.hypot(...furthest(from, to));
      let worst = 0;
      for (let i = 0; i < from.length; i += 3) { let least = Infinity; for (let t = 0; t < to.length; t += 9) least = Math.min(least, slow(from.slice(i, i + 3), to, t)); worst = Math.max(worst, least); }
      expect(mine).toBeLessThanOrEqual(worst + 1e-9);
      expect(mine).toBeGreaterThan(worst - 0.15);
    }
  });
  it('is nothing for a form that is the same, and takes no notice of a triangle without a surface', () => {
    const one = some(90, 3);
    expect(Math.hypot(...furthest(one, one))).toBeLessThan(1e-9);
    expect(furthest([0, 3, 0], [5, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 1, 0, 0, 0, 0, 1])).toEqual([0, 3, 0]);
  });
});
