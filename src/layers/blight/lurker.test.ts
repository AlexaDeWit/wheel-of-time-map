import { describe, expect, it } from 'vitest';
import type { XY } from '../../contracts';
import { offShore, pose, showing } from './lurker';

describe('the creature of the Thousand Lakes', () => {
  it('knows how far from land a spot is', () => {
    const lake: XY[] = [[0, 0], [4, 0], [4, 2], [0, 2]];
    expect(offShore(lake, [2, 1])).toBeCloseTo(1);
    expect(offShore(lake, [3.9, 1])).toBeCloseTo(0.1);
    expect(offShore(lake, [5, 1])).toBeCloseTo(-1);
  });
  it('rises and sinks without a leap, and lies under water when it does not show', () => {
    const verts = new Float32Array(20_000), top = (t: number, up: number) => { verts.fill(-1e3); pose(verts, t, up); let y = -Infinity; for (let i = 1; i < verts.length; i += 3) y = Math.max(y, verts[i]); return y; };
    for (let t = 0; t < 200; t += 0.05) expect(Math.abs(showing(t + 0.05).up - showing(t).up)).toBeLessThan(0.02);
    for (let t = 0; t < 60; t += 3) {
      expect(top(t, 0)).toBeLessThan(-5);
      expect(top(t, 1)).toBeGreaterThan(20);
      expect(verts.every(Number.isFinite)).toBe(true);
    }
  });
});
