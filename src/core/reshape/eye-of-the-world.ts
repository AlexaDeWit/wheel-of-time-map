// The Green Man's garden. Feet from the middle of the clearing before the arch, x east and z south.
//
// From the book: between one hill slope and the next the Blight is gone, and everything is green (EotW 49). In the
// heart of the wood a white arch opens in a hillside (EotW 50). Where Rand runs the land climbs through flowering bushes, ever steeper, to a
// hilltop that ends ten paces on, in a smooth drop of about a hundred feet (EotW 51). By the last chapter the garden is dying,
// and only the little ground round the oak is safe for good (EotW 53). Nobody in the book walks round it: that this is the hill with the arch in it, how wide it is, how
// high the hill, and which way the arch looks are ours, and so is that the land keeps its shape once the Blight has it back.
import { Biome } from '../../contracts';
import { noise } from '../noise';
import type { State } from '../../story/when';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** The garden ends about this far out, and its land has faded into the hills round it by `FAR`. */
export const GARDEN = 2650;
const FAR = 5200;
/** The land is level in the clearing. North of it the hill begins, and its edge is here. */
const LEVEL = 165, FOOT = -140;
export const EDGE = -868, CREST_FT = 196;
/** What the oak keeps, once all else has gone. */
export const KEPT = { x: -34, z: 24, r: 74 } as const;

/** Feet from the clearing to the land. */
export function gardenFt(x: number, z: number): number {
  const r = Math.hypot(x, z), wide = 1 - ss((Math.abs(x) - 420) / 1150);
  // Gentle knolls, which leave the clearing and the way up the hill alone.
  const knolls = 34 * noise(x / 760, z / 760, 71) + 9 * noise(x / 260, z / 260, 72), calm = ss((r - LEVEL) / 420) * (1 - 0.85 * wide * ss((-z - 60) / 120) * (1 - ss((-z - 1300) / 700)));
  const up = -z + FOOT; // beyond the foot of the hill, which stands up steeply where the arch is
  const t = Math.min(1, Math.max(0, up / (FOOT - EDGE - 40))), bank = 27 * ss(up / 95) * Math.exp(-((x / 190) ** 2));
  let hill = Math.max(bank, CREST_FT * (0.3 * t + 0.7 * ss(t) ** 1.25) + bank * (1 - t));
  if (z < EDGE) hill = CREST_FT - 104 * ss((EDGE - z) / 46) - (CREST_FT - 104) * ss((EDGE - 46 - z) / 1500);
  return knolls * calm + hill * wide;
}
/** Is the garden alive at a point? 1 well inside it, and 0 in the Blight. */
export function alive(x: number, z: number, state: State): number {
  if (state === 'lost') return 1 - ss((Math.hypot(x - KEPT.x, z - KEPT.z) - KEPT.r + 14) / 30);
  return 1 - ss((Math.hypot(x, z) - GARDEN + 420 + 1000 * noise(x / 1300, z / 1300, 73) + 300 * noise(x / 380, z / 380, 74)) / 240);
}

export const eyeOfTheWorld: Form = {
  reach: FAR, subject: 'green-mans-garden',
  shape(x, z, state, baseFt, out) {
    const r = Math.hypot(x, z), own = 1 - ss((r - GARDEN * 0.8) / (FAR - GARDEN * 0.8));
    if (own <= 0) return;
    out.ft += (baseFt + gardenFt(x, z) - out.ft) * own;
    if (alive(x, z, state) < 0.5) return;
    // Open grass in the clearing, on the hilltop and in glades here and there, and a light wood with the same grass under it everywhere else.
    const top = Math.abs(x) < 380 && z < EDGE + 150 && z > EDGE - 60, glade = noise(x / 520, z / 520, 75) > 0.2, open = state === 'lost' || r < 205 || top || glade;
    out.biome = Biome.Grassland;
    out.trees = open ? (r < 205 || state === 'lost' || top ? 0 : 0.14) : 0.72;
  },
};

/** What stands in the garden where the Blight's own plants can't take root: [x, z, feet round it]. */
const STONES = [[0, -165, 56], [92, -62, 32]] as const;
/** May something of the Blight grow at this point? Nothing of it comes into the garden while that lives (EotW 49). */
export const overrun = (x: number, z: number, state: State) => alive(x, z, state) < 0.5 && !STONES.some(([u, v, r]) => Math.hypot(x - u, z - v) < r);
