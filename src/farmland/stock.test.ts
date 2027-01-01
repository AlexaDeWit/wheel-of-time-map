import { describe, expect, it } from 'vitest';
import { add, cross, type Level, type V } from '../trees/sheets';
import { cutStock, sizeOfStock, STOCK } from './stock';

const corners = (from: Float32Array, wide: number): V[] => Array.from({ length: from.length / wide }, (_, i) => [from[i * wide], from[i * wide + 1], from[i * wide + 2]]);
/** The area of its triangles, and the middle of them all, weighed by area. */
function mass(p: V[]) {
  let sum = 0, mid: V = [0, 0, 0];
  for (let i = 0; i < p.length; i += 3) { const n = Math.hypot(...cross(add(p[i + 1], p[i], -1), add(p[i + 2], p[i], -1))) / 2; sum += n; for (let k = 0; k < 3; k++) mid = add(mid, p[i + k], n / 3); }
  return [sum, ...mid.map((v) => v / sum)];
}
describe('what stands in a field', () => {
  it.each(STOCK)('%s comes near without a jump, and is as large as it says', (k) => {
    const all = ([0, 1, 2] as Level[]).map((l) => cutStock(k, l)), count = all.map((p) => p.tone.length / 3), [, tall] = sizeOfStock(k);
    expect(count[0]).toBeLessThan(420); expect(count[2]).toBeLessThan(5000);
    for (const p of all) {
      expect([...p.at, ...p.from, ...p.out, ...p.tone].every(Number.isFinite)).toBe(true);
      const at = corners(p.at, 3), high = Math.max(...at.map((c) => c[1]));
      expect(high).toBeGreaterThan(0.85); expect(high).toBeLessThan(1.3); expect(Math.min(...at.map((c) => c[1])) * tall).toBeGreaterThan(-0.9);
      for (const [x] of at) expect(Math.abs(x)).toBeLessThan(0.62);
    }
    for (const l of [1, 2]) { const coarse = mass(corners(all[l - 1].at, 3)), fine = mass(corners(all[l].from, 4)); fine.forEach((v, i) => expect(Math.abs(v - coarse[i]), `level ${l}`).toBeLessThan(0.03 * (i ? 1 : coarse[0]))); }
  });
  it.each(STOCK)('%s faces outwards', (k) => {
    const p = cutStock(k, 0), at = corners(p.at, 3), out = corners(p.out, 3);
    let right = 0;
    for (let i = 0; i < at.length; i += 3) { const n = cross(add(at[i + 1], at[i], -1), add(at[i + 2], at[i], -1)), o = add(add(out[i], out[i + 1]), out[i + 2]); right += +(n[0] * o[0] + n[1] * o[1] + n[2] * o[2] > 0); }
    expect(right / (at.length / 3)).toBeGreaterThan(k === 'hedge' ? 0.55 : 0.9); // leaves are seen from both sides
  });
});
