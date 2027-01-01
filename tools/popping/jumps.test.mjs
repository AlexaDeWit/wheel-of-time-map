import { expect, it } from 'vitest';
import { drift, jumps, summary } from './jumps.mjs';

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

it('tells a thing that moves with height from one that only looks smaller', () => {
  const side = 192, half = side / 2;
  // Dots on the ground, seen from a height. `grow` swells the ground round the middle.
  const view = (up, grow) => {
    const out = new Uint8ClampedArray(side * side * 4).fill(255);
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const at = (v) => Math.floor(((v + 0.5 - half) * up) / grow / 12), h = Math.sin(at(x) * 12.9898 + at(y) * 78.233) * 43758.5453;
      out.fill((h - Math.floor(h)) * 255, (y * side + x) * 4, (y * side + x) * 4 + 3);
    }
    return out;
  };
  expect(drift(view(1, 1), view(1.5, 1), side, 1.5)).toMatchObject({ share: 0 });
  expect(drift(view(1, 1), view(1.5, 1), side, 1.5).clear).toBeGreaterThan(30);
  expect(drift(view(1, 1), view(1.5, 1.12), side, 1.5).share).toBeGreaterThan(0.2);
});
