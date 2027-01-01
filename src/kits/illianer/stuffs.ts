// What Illian builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GROUND, PAVING, TILE, WATER, type Mat } from '../../layers/settlements/kits';

export { DARK, GROUND, PAVING, WATER };
/** The city's pale stones: white, gray, reddish, faintly green. Dyes all, since those cost one kind of part between them. The palaces' marble, and white plaster. */
export const WHITE: Mat = `stone|${Biome.Snow}`, MARBLE: Mat = 'whitestone', GRAY: Mat = `stone|${Biome.Ice}`, ROSY: Mat = `stone|${Biome.City}`, GREENISH: Mat = `stone|${Biome.Drowned}`, PLASTER: Mat = `wall|${Biome.Snow}`;
/** Green veins in the stone of the Badger. */
export const VEIN: Mat = `stone|${Biome.Forest}`;
/** Red stone, round the top of the King's tower. */
export const RED_STONE: Mat = `stone|${Biome.Rock}`;
export const RED: Mat = TILE, GREEN: Mat = `roof|${Biome.Forest}`, BLUE: Mat = `roof|${Biome.Ocean}`, TEAL: Mat = `roof|${Biome.Shallows}`, GOLD: Mat = `roof|${Biome.Beach}`, ORANGE: Mat = `roof|${Biome.Desert}`, ROSE: Mat = `roof|${Biome.Rock}`, PALE_GREEN: Mat = `roof|${Biome.Drowned}`, /** The pack has no purple. Its darkest plum comes out as one when it is lit up. */ PURPLE: Mat = `roof|${Biome.BlastedLands}`;
/** Any of them may lie on any house. Purple is kept for the two palaces. */
export const ROOFS: readonly Mat[] = [RED, RED, GREEN, BLUE, TEAL, GOLD, ORANGE, ROSE, PALE_GREEN];
/** Wood and paint. All are dyes, which cost one kind of part between them. */
export const WOOD: Mat = `wood|${Biome.City}`, PAINT: readonly Mat[] = [`wood|${Biome.City}`, `wall|${Biome.Ocean}`, `wall|${Biome.Shallows}`, `wall|${Biome.Forest}`, `wall|${Biome.Rock}`];
export const SILVER: Mat = `metal|${Biome.Ice}`, BROWN: Mat = `wall|${Biome.Rock}`, OLIVE: Mat = `leaf|${Biome.Grassland}`, GREEN_CLOTH: Mat = `sail|${Biome.Forest}`;
/** Each dye needs a brightness of its own. */
const TONE: Partial<Record<Mat, number>> = { [WHITE]: 1.1, [RED]: 1.5, [GREEN]: 1.6, [BLUE]: 1.5, [TEAL]: 1.35, [ROSE]: 1.25, [PALE_GREEN]: 3.4, [PURPLE]: 3.3, [GRAY]: 0.78, [ROSY]: 1.3, [GREENISH]: 4.3, [PLASTER]: 1.04, [RED_STONE]: 1.15, [VEIN]: 1.15 };
export const tone = (mat: Mat) => TONE[mat] ?? 1;
