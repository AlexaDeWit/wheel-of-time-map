// The ground round Emond's Field. Its height never changes. The fight for the village cuts the Westwood back to 500 paces from the
// houses, with the hedges and fences (TSR 42), and the town that comes after stands where fields were (WH 26).
import { Biome } from '../../contracts';
import type { Form } from '.';

/** Feet from the Wagon Bridge, in rings round the middle of the village. */
const MIDDLE = -400;
export const emondsField: Form = {
  reach: 3100,
  subject: 'emonds-field-town',
  shape(x, z, state, _base, out) {
    if (state === 'as-drawn' || x > MIDDLE) return;
    const a = Math.atan2(z, x - MIDDLE), edge = 2560 + 90 * Math.sin(a * 9) + 60 * Math.sin(a * 23 + 1); // as axes leave it
    if (Math.hypot(x - MIDDLE, z) < edge) out.biome = Biome.Grassland;
  },
  bare: (state) => (state === 'as-drawn' ? [] : [[MIDDLE, 0, state === 'staked' ? 2450 : state === 'growing' ? 1560 : 1700]]),
};
