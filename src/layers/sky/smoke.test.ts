import { describe, expect, it } from 'vitest';
import { Vector4 } from 'three/webgpu';
import { PUFFS, puffAt } from './smoke';

describe('smoke', () => {
  it('stays in one piece from the vent to the end of its tail', () => {
    for (let n = 0; n < 2000; n++) {
      const turn = (n * 0.137) % 1, born = n * 7;
      let last = new Vector4(0, 0, 0, 1); // the vent itself
      for (let i = 0; i < PUFFS; i++) {
        const puff = puffAt((turn + i) / PUFFS, born - i, new Vector4());
        const apart = Math.hypot(puff.x - last.x, puff.y - last.y, puff.z - last.z);
        // Styles ruffle the edges by up to 15%.
        if (puff.w > 0.05) expect(apart, `puff ${i} at ${turn}`).toBeLessThan((puff.w + last.w) * 0.85);
        if (puff.w > 0.05) last = puff;
      }
    }
  });
  it('lets puffs come and go without a jump', () => {
    expect(puffAt(0, 3, new Vector4()).w).toBe(0);
    expect(puffAt(1, 3, new Vector4()).w).toBeCloseTo(0, 6);
  });
});
