// A lake in the north of Murandy. Feet from its middle, x east and z south.
//
// From The Path of Daggers 17: a flat and roughly oval stretch, so deep under snow that it looks like a meadow, with a broad rim of reeds.
// When the winter lets go it is water again, and that is inferred. Its size is ours: the book has the trees a mile off.
import { Biome } from '../../contracts';
import { noise } from '../noise';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** Half its length and its width, and how far out the land round it is evened. */
export const LONG = 2100, WIDE = 1450, FAR = 7600;
/** The ice and the water lie this far under the height of the place. */
export const LEVEL_FT = -4;
export const BED = -26;
/** 1 on the shore, less inside it. */
export const fromShore = (x: number, z: number) => Math.hypot(x / LONG, z / WIDE) * (1 + 0.09 * noise(x / 1400, z / 1400, 71) + 0.03 * noise(x / 420, z / 420, 72));
/** The shore at a heading, 0 east and a quarter turn south. `at` is how far out, where 1 is the shore. */
export function shoreAt(a: number, at = 1): [x: number, z: number] {
  let lo = 0, hi = 2 * LONG * at;
  while (hi - lo > 2) { const r = (lo + hi) / 2; if (fromShore(r * Math.cos(a), r * Math.sin(a)) < at) lo = r; else hi = r; }
  return [hi * Math.cos(a), hi * Math.sin(a)];
}
const landFt = (q: number, ice: boolean) => (q < 1 ? (ice ? LEVEL_FT : LEVEL_FT + (BED - LEVEL_FT) * ss((1 - q) / 0.4)) : LEVEL_FT + 7 * ss((q - 1) / 0.35));

export const rebelLake: Form = {
  reach: FAR, subject: 'rebel-lake',
  lake: { ring: () => Array.from({ length: 96 }, (_, i) => shoreAt((i / 96) * 2 * Math.PI, 1.015)), levelFt: LEVEL_FT, bedFt: BED, full: (state) => state === 'as-drawn' },
  shape(x, z, state, baseFt, out) {
    const r = Math.hypot(x, z * 1.15);
    if (r >= FAR) return;
    const q = fromShore(x, z), ice = state !== 'as-drawn', own = 1 - ss((r - 3100) / (FAR - 3100));
    out.ft += (baseFt + landFt(q, ice) - out.ft) * own;
    if (q < 1) out.biome = ice ? Biome.Snow : Biome.Lake;
  },
};
