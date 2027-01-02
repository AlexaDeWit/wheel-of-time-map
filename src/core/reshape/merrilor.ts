// The Field of Merrilor. Feet from the middle of the field, where the pavilion is, x east and z south.
//
// From the book (AMoL 36, 37): Polov Heights, a plateau some forty feet high on the Arafellin side of the Mora, steep towards
// the river and easy on its other sides; Dashar Knob, a hundred feet of cliff near the middle of the field on the other bank,
// with a deep cleft at its foot on the south; and bogs south-west of the Heights, beside the way down to the ford. The battle
// tears up the western slope and breaks off part of the Knob's top, and when it is over the whole plateau falls in (AMoL 48).
// Outlines, and every measure but those two heights, are made up.
import { Biome } from '../../contracts';
import { hash, noise } from '../noise';
import type { Form } from '.';

export const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** The edge of the top of Polov Heights, and over how many feet the land falls from each side of it to its foot. */
const RIM: readonly (readonly [x: number, z: number, fall: number])[] = [
  [-10_900, -8900, 110], [-7700, -10_500, 90], [-4300, -13_300, 90], [-1000, -16_500, 120], // over the river
  [300, -19_600, 1100], [-2700, -22_600, 1500], [-8300, -22_300, 1600], [-13_100, -19_000, 1500], [-15_000, -14_600, 1500], [-13_900, -10_700, 1000],
];
export const HEIGHTS_FT = 40, KNOB_FT = 100;
/** The middle of Dashar Knob, half its length and half its width, and the cleft: how wide, and how far in from the south. */
export const KNOB = { x: 1020, z: -9020, long: 720, deep: 560, cleft: 150, far: 430 } as const;
/** The middle of the bogs, and how far they reach east and south. */
export const BOGS = { x: -19_400, z: -6700, long: 2700, deep: 2600 } as const;

/** Feet out from the rim of the Heights, less than 0 on top, and how long the fall is there. */
function rim(x: number, z: number): { off: number; fall: number } {
  let best = Infinity, fall = 0, weight = 0, inside = false;
  for (let i = 0, j = RIM.length - 1; i < RIM.length; j = i++) {
    const [ax, az, f] = RIM[j], [bx, bz] = RIM[i], ux = bx - ax, uz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), d = Math.hypot(x - ax - t * ux, z - az - t * uz);
    if (az > z !== bz > z && x < ax + ((z - az) / uz) * ux) inside = !inside;
    const w = 1 / (d * d + 2500); // near a corner one slope passes into the next
    fall += f * w; weight += w;
    if (d < best) best = d;
  }
  return { off: inside ? -best : best, fall: fall / weight };
}
/** Pits where the One Power and the dragons struck: feet below the ground, and above it round their edges. */
export function pits(x: number, z: number, wide: number, seed: number, share: (x: number, z: number) => number): number {
  let ft = 0;
  const cx = Math.floor(x / wide), cz = Math.floor(z / wide);
  for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
    const px = (i + hash(i, j, seed)) * wide, pz = (j + hash(i, j, seed + 1)) * wide;
    if (hash(i, j, seed + 2) > share(px, pz)) continue;
    const r = wide * (0.14 + 0.24 * hash(i, j, seed + 3)), d = Math.hypot(x - px, z - pz) / r;
    if (d < 1.7) ft += r * (d < 1 ? -0.2 * (1 - d * d) : 0) + r * 0.07 * Math.max(0, 1 - Math.abs(d - 1.05) / 0.6);
  }
  return ft;
}
/** Where the fighting went on longest: the western slope, the corridor below it, and both banks by the ford. */
export const fought = (x: number, z: number) => Math.max(1 - Math.hypot((x + 14_600) / 3600, (z + 12_600) / 5200), 1 - Math.hypot((x + 11_500) / 3600, (z + 5600) / 3200));

/** Feet from the natural land to the Heights. */
function heights(x: number, z: number, state: string): { ft: number; rock: boolean } {
  const { off: o, fall } = rim(x, z);
  if (o > 2200) return { ft: 0, rock: false };
  const rough = 110 * noise(x / 900, z / 900, 61) + 40 * noise(x / 260, z / 260, 62), off = o + (fall > 300 ? rough * 1.6 : rough * 0.55), up = 1 - ss(off / fall);
  if (state !== 'fallen') return { ft: up * (HEIGHTS_FT + 5 * noise(x / 2400, z / 2400, 63)), rock: fall < 300 && off > 8 && off < fall - 6 };
  // The top has gone down into what was under it. Its outer slopes still stand here and there, as a broken edge.
  const in_ = ss((-off - 60 - 260 * (0.5 + noise(x / 1300, z / 1300, 64))) / 110), cx = Math.round((x + 60 * noise(z / 300, 1, 65)) / 210), cz = Math.round((z + 60 * noise(x / 300, 2, 65)) / 170);
  const slab = 15 * hash(cx, cz, 66) + 0.045 * ((x / 210 - cx) * (hash(cx, cz, 67) - 0.5) + (z / 170 - cz) * (hash(cx, cz, 68) - 0.5)) * 210;
  const rubble = -3 + slab + 7 * noise(x / 620, z / 620, 69) + 3.5 * noise(x / 75, z / 75, 70);
  return { ft: up * HEIGHTS_FT * (1 - in_) + Math.max(-7, rubble) * in_, rock: in_ > 0.25 && in_ * hash(cx, cz, 71) > 0.2 };
}
/** Feet from the natural land to the top of Dashar Knob, and whether a cliff is there. */
export function knob(x: number, z: number, broken: boolean): { ft: number; rock: boolean } {
  const u = x - KNOB.x, v = z - KNOB.z, r = Math.hypot(u / KNOB.long, v / KNOB.deep);
  if (r > 1.5) return { ft: 0, rock: false };
  const a = Math.atan2(v, u), edge = 1 + 0.1 * Math.sin(3 * a + 1) + 0.06 * Math.sin(7 * a + 2) + 0.05 * noise(x / 90, z / 90, 72), off = (r - edge) * KNOB.deep;
  // The cleft widens a little inside, so that a house has room in it.
  const in_ = KNOB.deep - v, half = KNOB.cleft / 2 + 26 * ss((in_ - 120) / 160) + 10 * noise(x / 60, z / 60, 73), cut = Math.max(Math.abs(u + 30) - half, in_ - KNOB.far - 90);
  const face = Math.max(off, v > 0 ? -cut : -1e9), up = 1 - ss(face / 34 + 1);
  let top = KNOB_FT + 7 * noise(x / 210, z / 210, 74) + 4 * noise(x / 60, z / 60, 75);
  if (broken) top -= 46 * ss((u * 0.55 - v * 0.85 - 250 + 50 * noise(x / 70, z / 70, 76)) / 60); // its north-east shoulder is gone
  return { ft: up * top, rock: up > 0.02 && (up < 0.97 || (broken && top < 80)) || r < 1.25 && up <= 0.02 && off > -10 && off < 26 };
}

export const merrilor: Form = {
  reach: 27_500, subject: 'merrilor-heights',
  shape(x, z, state, _baseFt, out) {
    const h = heights(x, z, state), k = knob(x, z, state !== 'as-drawn');
    let ft = h.ft + k.ft, biome = k.rock || h.rock ? Biome.Rock : -1;
    const bog = ss((1.15 - Math.hypot((x - BOGS.x) / BOGS.long, (z - BOGS.z) / BOGS.deep) + 0.3 * noise(x / 1300, z / 1300, 77)) / 0.3);
    if (bog > 0) { ft -= bog * (4 + 2.5 * noise(x / 160, z / 160, 78)); if (bog > 0.45) biome = Biome.Swamp; }
    if (state !== 'as-drawn') ft += pits(x, z, 190, 80, (px, pz) => 1.1 * fought(px, pz)) + pits(x, z, 70, 84, (px, pz) => 0.8 * fought(px, pz));
    out.ft += ft;
    if (biome >= 0) out.biome = biome;
  },
};
