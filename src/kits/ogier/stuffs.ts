// What the Ogier live among, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GRASS, type Mat } from '../../layers/settlements/kits';

export { DARK, GRASS };
/** Bare earth, trodden. */
export const LANE: Mat = `road|${Biome.Hills}`;
/** How bright a trodden path is laid. */
export const TROD = 0.74;
/** Gray stone that looks as if wind and water had shaped it. */
export const STONE: Mat = `stone|${Biome.Ice}`, GRAY = 0.5;
/** Leaves of the Great Trees, and of the oaks, beeches and pines between them. */
export const GREAT: Mat = `leaf|${Biome.Forest}`, OAK: Mat = GRASS, BEECH: Mat = 'leaf', PINE: Mat = `leaf|${Biome.Conifer}`;
/** Wood that was sung into shape, and the pale top of a stump. */
export const SUNG: Mat = 'wood', POLISHED: Mat = `wall|${Biome.Beach}`;
export const WHITE: Mat = `wall|${Biome.Snow}`, ROSE: Mat = `wall|${Biome.Rock}`, BLUE: Mat = `wall|${Biome.Ocean}`, YELLOW: Mat = `wall|${Biome.Beach}`;
export const FLOWERS: readonly Mat[] = [WHITE, YELLOW, BLUE, ROSE];
