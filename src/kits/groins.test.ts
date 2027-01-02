import { expect, it } from 'vitest';
import { groinAt, groinPieces, groinsRise, type Groins } from './groins';

const g: Groins = { bay: 22, high: 11, open: 55, drum: 8, dome: 43 };
it('vaults a hall from column to column, with a dome over the middle', () => {
  expect(groinsRise(g)).toBe(106);
  expect(groinAt(g, 77, 77)).toBeCloseTo(0); // over a column
  expect(groinAt(g, 88, 88)).toBeCloseTo(11); // in the middle of a bay
  expect(groinAt(g, 77, 88)).toBeCloseTo(11); // and under the arch between two
  expect(groinAt(g, 0, 0)).toBe(106);
});
it('draws what it says, facing down and inwards', () => {
  let n = 0;
  for (const { at, out, wall } of groinPieces(g, 121)) {
    n++;
    const [a, b, c] = at, u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), turn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    expect(turn.reduce((s, t, i) => s + t * out[0][i], 0)).toBeGreaterThan(0);
    if (!wall) for (const [x, y, z] of at) if (Math.hypot(x, z) < 54.9 || Math.max(Math.abs(x), Math.abs(z)) > 55.1) expect(Math.abs(y - groinAt(g, x * 0.9999, z * 0.9999))).toBeLessThan(0.7); // flat pieces cut the curve a little short
  }
  expect(n).toBeGreaterThan(1000);
});
