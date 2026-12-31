import { describe, expect, it } from 'vitest';
import { dice, rankOf } from './index';

describe('the tree lattice', () => {
  it('halves with every rank, so coarse chunks hold a subset of fine ones', () => {
    const count = (step: number) => { let n = 0; for (let i = -32; i < 32; i++) for (let j = -32; j < 32; j++) if (rankOf(i, j) >= step) n++; return n; };
    expect(count(0)).toBe(64 * 64);
    expect(count(1)).toBe(32 * 32);
    expect(count(3)).toBe(8 * 8);
  });
  it('rolls even dice', () => {
    let sum = 0;
    for (let i = -50; i < 50; i++) for (let j = -50; j < 50; j++) sum += dice(i, j, 1);
    expect(sum / 10_000).toBeCloseTo(0.5, 1);
    expect(dice(3, 4, 1)).toBe(dice(3, 4, 1));
  });
});
