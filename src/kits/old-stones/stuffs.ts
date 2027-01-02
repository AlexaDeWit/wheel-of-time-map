// What the old stones of the roads are made of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';

/** Gray stone, out in the weather for a thousand years or three. */
export const STONE: Mat = `stone|${Biome.Ice}`, GRAY = 0.56, LIGHT = 0.68;
export const MOSS: Mat = `stone|${Biome.Grassland}`;
/** The Tower of Ghenjei: like burnished steel. */
export const STEEL: Mat = `metal|${Biome.Ice}`, GOLD: Mat = 'metal';
/** Rock that the Power melted. It glitters like glass. */
export const GLAZED: Mat = `metal|${Biome.Ice}`, BARE: Mat = 'stone';
export const CRYSTAL: Mat = `metal|${Biome.Ice}`;
export const TURF: Mat = `leaf|${Biome.Grassland}`, MEADOW: Mat = `leaf|${Biome.Hills}`, EARTH: Mat = `road|${Biome.Hills}`, DUST: Mat = `road|${Biome.Desert}`, SNOW: Mat = `whitestone|${Biome.Snow}`, VINE: Mat = 'leaf', BRUSH: Mat = `leaf|${Biome.Steppe}`, WOOD: Mat = `trunk|${Biome.Hills}`;
export const PLASTER: Mat = 'whitestone', BRICK: Mat = `wall|${Biome.Desert}`, TILE: Mat = `roof|${Biome.BlastedLands}`, RIVER: Mat = `metal|${Biome.Shallows}`;
