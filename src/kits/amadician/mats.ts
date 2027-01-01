// What Amadicia builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';

export { BRICK, DARK, GREEN, RED, SLATE, SLATED, THATCH, TILE, YELLOW } from '../andor/mats';
/** Paint and tiles of the country lodges: blue and dark green. */
export const BLUE: Mat = `roof|${Biome.Ocean}`, GREEN_TILE: Mat = `roof|${Biome.Forest}`;
/** Bolts of cloth in a shop's window. */
export const CLOTHS: readonly Mat[] = [`roof|${Biome.Ocean}`, `roof|${Biome.Rock}`, `wall|${Biome.Beach}`, `roof|${Biome.Blight}`, `roof|${Biome.Forest}`];
