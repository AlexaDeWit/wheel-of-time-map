// What Arafel builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GRASS, GROUND, LANE, PAVING, type Mat } from '../../layers/settlements/kits';

export { DARK, GRASS, GROUND, LANE, PAVING };
/** Gray stone from the fields, and slate, which is the same laid darker. */
export const STONE: Mat = `stone|${Biome.Ice}`, SLATE = STONE;
export const FIELD = 0.72, ROOF = 0.34, KEEP = 0.94;
/** The yellow brick of Arafel. */
export const YELLOW: Mat = `wall|${Biome.Beach}`;
/** The rock of a pass. */
export const ROCK: Mat = STONE;
export const SILVER: Mat = `metal|${Biome.Ice}`, IRON = DARK;
/** Roses, red and white, and the cloth of their banner. */
export const ROSE: Mat = `wall|${Biome.Rock}`, WHITE: Mat = `wall|${Biome.Snow}`, SCARLET: Mat = `sail|${Biome.Rock}`, LINEN: Mat = `sail|${Biome.Snow}`;
/** Paint for doors and shutters. */
export const PINE: Mat = `wall|${Biome.Forest}`, SEA: Mat = `wall|${Biome.Shallows}`;
/** Flowers of a garden, beside the roses. */
export const BLUE: Mat = `wall|${Biome.Ocean}`;
