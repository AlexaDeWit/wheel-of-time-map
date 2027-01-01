import { expect, it } from 'vitest';
import { jumps, summary } from './jumps.mjs';

const still = (frames, blocks, by) => Array.from({ length: frames }, () => Array(blocks).fill(by));

it('finds a block that changes once, and where', () => {
  const diffs = still(20, 12, 3);
  diffs[9][5] = 60;
  expect(jumps(diffs, 4)).toEqual([{ frame: 9, share: 1 / 12, by: 57, box: [1, 1, 1, 1] }]);
});
it('leaves steady motion, fast motion and flicker alone', () => {
  expect(jumps(still(20, 4, 50), 2)).toEqual([]);
  expect(jumps(Array.from({ length: 20 }, (_, i) => [i * 3]), 1)).toEqual([]); // speeding up
  expect(jumps(Array.from({ length: 20 }, (_, i) => [i % 2 ? 40 : 2]), 1)).toEqual([]);
});
it('sums up by the second', () => {
  const diffs = still(121, 10, 0);
  diffs[60].fill(30);
  expect(summary(jumps(diffs, 5), 120).share).toBeCloseTo(50);
});
