// The colours of coats and hides, by the towns' materials. Gray and white are the undyed canvas, darker or lighter: the dyed ones
// turn blue or mauve on something as large as a cow. Undyed canvas is now and then golden by its seed, so `place` in herd.ts
// gives every animal the seed for white.
import { Biome } from '../../contracts';
import type { Paint } from '../travelers/stuffs';

export { BAY, BRINDLE, BROWN, DUN, IRON, LEATHER, LION, MANE, PURPLE, TAN, type Paint } from '../travelers/stuffs';
export const CREAM: Paint = ['sail', 0.92], GRAY: Paint = ['sail', 0.44], HIDE: Paint = ['sail', 0.34], PALLID: Paint = ['sail', 1.04];
export const BLACKS: Paint = [`metal|${Biome.BlastedLands}`, 0.75], LEATHER_BROWN: Paint = [`wood|${Biome.Blight}`, 0.75];
