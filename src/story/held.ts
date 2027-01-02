// What a card says of a place until the story has been there. Most descriptions give nothing away. A few tell what somebody
// only finds out in a novel, and for those a plainer one stands here, true as well. The full one is in research/.
// A place whose very name is a secret goes in `NAMED` in changes.ts instead.
import { at, type When } from './when';

const HELD: Record<string, { until: When; look: string }> = {
  'caemlyn-waygate': { until: at('EotW', 44), look: 'There was an Ogier grove here once, outside Caemlyn. The New City has long since been built over it.' },
  chaendaer: { until: at('TSR', 23), look: 'The slopes are wide and barren, and from them one looks steeply down on the fog.' },
  rhuidean: { until: at('TSR', 24), look: 'A bank of fog fills the middle of the valley, as high as a cliff and more than a mile across. The tops of towers stick out of it.' },
};
export const HELD_PLACES: readonly string[] = Object.keys(HELD);
/** The plainer description, for someone who may see the story up to this date. Null if they may read the full one. */
export const heldOf = (place: string, limit: When): string | null => (HELD[place] && limit < HELD[place].until ? HELD[place].look : null);
