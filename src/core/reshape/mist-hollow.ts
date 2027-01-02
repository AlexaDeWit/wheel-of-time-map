// The hollow in the Mountains of Mist where Rand's first followers sat out a winter. Feet from its middle, x east and z south.
//
// From The Dragon Reborn 1, 2 and 6: a deep oval bowl with steep sides, a gorge at one end that is steeper still and just wide enough for
// the stream and a line of riders, a small spring at the other end, and a sheer rock wall beyond the highest hut. Every measure is ours,
// and so is which way it faces.
import { Biome } from '../../contracts';
import { noise } from '../noise';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** Half the length and the width of its floor, and how far out the mountains round it are ours. */
export const LONG = 860, WIDE = 430, FAR = 9000;
/** How high the rock wall is: fifty paces. It lies across the slope at the east end, so far up from the floor. */
export const CLIFF_FT = 150, CLIFF_AT = 560;
/** Where the spring comes up. From there the stream runs west. */
export const SPRING: readonly [number, number] = [690, -20];
/** The line of the stream, and of the gorge it leaves by. */
export const streamZ = (x: number) => 46 * Math.sin(x / 260) * ss((690 - x) / 300) - 20 + (x < -LONG ? 120 * Math.sin((x + LONG) / 700) : 0);
/** Feet out from the floor's edge, less than 0 on it. */
const outside = (x: number, z: number) => { const e = Math.hypot(x / LONG, z / WIDE), r = Math.hypot(x, z); return e < 1e-6 ? -WIDE : (r * (e - 1)) / e; };
/** Height over the middle of the floor. */
export function hollowFt(x: number, z: number): { ft: number; rock: boolean } {
  const d = outside(x, z), fall = 0.05 * Math.max(-7000, Math.min(x, 900)), rough = 110 * noise(x / 1300, z / 1300, 81) + 34 * noise(x / 420, z / 420, 82);
  const up = d <= 0 ? 0 : 1350 * (1 - Math.exp(-d / 1900)) + rough * ss(d / 700), a = Math.atan2(z, x), wall = 1 - ss((Math.abs(a) - 0.34) / 0.2);
  const line = CLIFF_AT + 40 * noise(z / 130, 3, 83), cliff = CLIFF_FT * wall * ss((d - line) / 26), side = Math.abs(z - streamZ(x)) - 17;
  let ft = fall + up + cliff - 3 * (1 - ss((side + 12) / 16)), rock = wall > 0.3 && d > line - 14 && d < line + 46;
  if (x < -LONG * 0.7) { const gorge = fall - 2 + Math.max(0, side) * (1.75 + 0.3 * noise(x / 90, z / 90, 84)); if (gorge < ft) { ft = gorge; rock = side > 30 && noise(x / 60, z / 60, 85) > 0.1; } }
  return { ft, rock };
}

export const mistHollow: Form = {
  reach: FAR,
  bare: () => [[0, 0, 7000]],
  shape(x, z, _state, baseFt, out) {
    const r = Math.hypot(x, z); if (r >= FAR) return;
    const own = 1 - ss((r - 3200) / (FAR - 3200)), { ft, rock } = hollowFt(x, z); out.ft += (baseFt + ft - out.ft) * own;
    if (r > 5200) return;
    out.biome = rock ? Biome.Rock : Biome.Conifer;
    out.trees = rock ? 0 : outside(x, z) < 0 ? 0.4 : 0.7 + 0.16 * noise(x / 500, z / 500, 86);
  },
};
