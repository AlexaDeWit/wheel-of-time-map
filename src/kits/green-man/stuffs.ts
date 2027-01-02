// What grows in the Green Man's garden is made of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';

export const WHITE: Mat = `whitestone|${Biome.Snow}`, ROCK: Mat = `stone|${Biome.Ice}`, CRAG: Mat = `stone|${Biome.Rock}`, CHAR: Mat = `stone|${Biome.BlastedLands}`;
export const TURF: Mat = `leaf|${Biome.Grassland}`, BARK: Mat = 'trunk', NUT: Mat = 'wood';
/** Fallen leaves, in two dyes. */
export const GOLDEN: Mat = `leaf|${Biome.Beach}`, RUSSET: Mat = `leaf|${Biome.Hills}`;
/** Blossoms: wildrose, morningstar, yellowbell, loversknot. */
export const ROSE: Mat = `sail|${Biome.Desert}`, STAR: Mat = 'sail|white', BELL: Mat = 'sail|gold', CRIMSON: Mat = 'sail|red', FUNGUS: Mat = `wall|${Biome.Blight}`;
