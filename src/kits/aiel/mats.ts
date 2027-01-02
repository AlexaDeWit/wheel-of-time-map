// What the Aiel build of, and what Rhuidean was built of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';

/** Yellow clay brick, and the gray rock of the canyons. The pack's own stone is warm, so the gray is a dye laid darker: see TONE. */
export const CLAY: Mat = `wall|${Biome.Beach}`, ROCK: Mat = `stone|${Biome.Snow}`;
/** Tilled earth and the dirt on a stand's roof. */
export const EARTH: Mat = `leaf|${Biome.Hills}`, DUST: Mat = `road|${Biome.City}`;
export const WOOD: Mat = `wood|${Biome.City}`, LINEN: Mat = `sail|${Biome.Snow}`, BRONZE: Mat = `metal|${Biome.Desert}`, POT: Mat = `wall|${Biome.Rock}`;
/** What grows. */
export const GREEN: Mat = `leaf|${Biome.Grassland}`, DEEP: Mat = `leaf|${Biome.Jungle}`, PALE: Mat = `leaf|${Biome.Swamp}`, THORN: Mat = `leaf|${Biome.Steppe}`;
export const SCARLET: Mat = `sail|${Biome.Rock}`, GOLD: Mat = `sail|${Biome.Beach}`, BLUE: Mat = `sail|${Biome.Ocean}`, BROWN: Mat = `sail|${Biome.Hills}`;
const TONE: Partial<Record<Mat, number>> = { [ROCK]: 0.6, [EARTH]: 0.9 };
export const tone = (m: Mat) => TONE[m] ?? 1;

/** Rhuidean: marble in three colours, glazed tile, crystal and coloured glass. */
export const MARBLE: Mat = `whitestone|${Biome.Snow}`, RED: Mat = `stone|${Biome.Rock}`, SEA: Mat = `roof|${Biome.Ocean}`, CRYSTAL: Mat = 'crystal', SILVER: Mat = `metal|${Biome.Ice}`;
export const NIGHT: Mat = `sail|${Biome.BlastedLands}`, SKY: Mat = `sail|${Biome.Shallows}`, SKIN: Mat = `sail|${Biome.City}`, ROSE: Mat = SCARLET, IRON: Mat = `stone|${Biome.BlastedLands}`;
