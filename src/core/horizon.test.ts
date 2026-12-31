import { describe, expect, it } from 'vitest';
import type { Terrain } from '../contracts';
import { GroundCache } from './groundcache';
import { BINS, Horizon } from './horizon';

// Mountains and a town on them, all invented. Heights in miles.
const land = (x: number, y: number) =>
  0.25 + 0.2 * Math.sin(x * 0.9) * Math.cos(y * 0.7) + 0.05 * Math.sin(x * 3.1 + y * 2.3) + Math.max(0, Math.hypot(x, y) - 6) * 0.06;
const terrain = { elevFt: ([x, y]: readonly [number, number]) => land(x, y) * 6000, onRefine: () => () => {} } as unknown as Terrain;
let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
interface Box { x: number; y: number; w: number; d: number; turn: number; top: number }

/** Marches from the camera to a point and says whether ground or a box is in the way. */
function blocked(cam: number[], to: number[], boxes: Box[]) {
  const n = 900, d = to.map((v, i) => v - cam[i]);
  for (let i = 1; i < n; i++) {
    const [x, y, h] = cam.map((c, k) => c + (d[k] * i) / n);
    if (h < land(x, y)) return true;
    for (const b of boxes) {
      const dx = x - b.x, dy = y - b.y, c = Math.cos(b.turn), s = Math.sin(b.turn);
      // Scene z is -y, as in the map.
      if (h < b.top && Math.abs(dx * c + dy * s) < b.w && Math.abs(-dx * s + dy * c) < b.d) return true;
    }
  }
  return false;
}

function scene(cam: number[], boxes: Box[]) {
  const cache = new GroundCache(terrain), horizon = new Horizon();
  for (let i = 0; i < 40; i++) cache.update([cam[0], cam[1]], 1000);
  horizon.begin(0.002, 60, 0, BINS, { at: (d) => cache.at(d), low: (x, z) => cache.low(x, z) - cam[2] });
  for (const b of boxes) horizon.box(b.x - cam[0], cam[1] - b.y, b.w, b.d, b.turn, b.top - cam[2]);
  horizon.finish();
  return horizon;
}

describe('the skyline', () => {
  const boxes: Box[] = Array.from({ length: 150 }, () => {
    const x = random() * 2 - 1, y = random() * 2 - 1;
    return { x, y, w: 0.01 + random() * 0.03, d: 0.01 + random() * 0.03, turn: random() * 3, top: land(x, y) + 0.008 + random() * 0.01 };
  });

  it.each([['street level', 0.004, 0.7], ['above the roofs', 0.05, 0.6], ['high up', 1.5, 0]])('never hides what a straight look from %s can see', (_, up, share) => {
    let hidden = 0, wrong = 0, reallyHidden = 0;
    for (let c = 0; c < 4; c++) {
      let cx = 0, cy = 0;
      do { cx = random() * 2 - 1; cy = random() * 2 - 1; } while (boxes.some((b) => Math.hypot(b.x - cx, b.y - cy) < Math.max(b.w, b.d) * 0.7 + 0.003));
      const cam = [cx, cy, land(cx, cy) + (up as number)], horizon = scene(cam, boxes);
      for (let i = 0; i < 150; i++) {
        const far = i % 2 ? 1.5 : 12, r = i % 2 ? 0.01 : 0.2, a = random() * 7, m = 0.05 + r + random() * far;
        const x = cx + Math.cos(a) * m, y = cy + Math.sin(a) * m;
        let high = 0;
        for (let k = 0; k < 9; k++) high = Math.max(high, land(x + Math.cos(k) * r, y + Math.sin(k) * r));
        const top = high + 0.01, says = horizon.hides(x - cx, cy - y, r, top - cam[2]);
        const seen = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => !blocked(cam, [x + Math.cos(k * 0.785) * r, y + Math.sin(k * 0.785) * r, top], boxes));
        if (says) { hidden++; if (seen) wrong++; }
        if (!seen) reallyHidden++;
      }
    }
    expect(wrong).toBe(0);
    expect(hidden).toBeGreaterThanOrEqual(reallyHidden * (share as number));
  });

  it('hides nothing where the ground is not known yet', () => {
    const cache = new GroundCache(terrain), low = () => (cache.at(1.5), cache.low(1, -1));
    expect(low()).toBe(-Infinity);
    cache.update([0, 0], 1e6);
    expect(low()).toBeGreaterThan(0);
    cache.forget(-2, -2, 2, 2);
    expect(low()).toBe(-Infinity);
  });
});
