// The dyes of wagons and riders. Apart from rigs.ts, which the bake uses too: a new dye must not lay every road again.
import { DYES } from '../../people/dyes';

/** Paints that no land has, by the names of what people wear. They stand in a `Cut` after all the biomes. The first ten are those of the
 *  Tuatha'an's wagons. */
const BRIGHT = ['red', 'yellow', 'green', 'blue', 'sky', 'purple', 'rust', 'teal', 'rose', 'white'] as const;
export const INKS = [...BRIGHT, ...DYES.filter((d) => !(BRIGHT as readonly string[]).includes(d))], INK = 190;
