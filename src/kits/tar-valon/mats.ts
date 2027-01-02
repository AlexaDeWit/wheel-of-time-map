// What Tar Valon and the towns at its bridges build of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { PAVING, THATCH, TILE, type Mat } from '../../layers/settlements/kits';
import { BRICK, DARK, SLATE, SLATED } from '../andor/mats';

export { BRICK, DARK, PAVING, SLATE, SLATED, THATCH, TILE };
/** The city's stone. */
export const WHITE: Mat = 'whitestone';
/** Brown brick, which Darein mixes with red. */
export const BROWN: Mat = `wall|${Biome.Blight}`;
/** Gray stone, as at Dorlan. It is the dye of slate, laid brighter. */
export const GRAY: Mat = SLATE, GRAYED = 0.78;
/** Blue tile, as on the roofs of Alindaer. */
export const BLUE: Mat = `roof|${Biome.Ocean}`;
/** The blue stone of the Blue Cat, and a paler one for its paws and face. */
export const CAT: Mat = `stone|${Biome.Lake}`, CREAM: Mat = `stone|${Biome.Ice}`;
/** Polished redstone, as in the arch at Southharbor. */
export const REDSTONE: Mat = `stone|${Biome.Rock}`;
export const GOLD: Mat = `roof|${Biome.Desert}`, OLIVE: Mat = `leaf|${Biome.Forest}`, RED: Mat = `roof|${Biome.Rock}`, SKIN: Mat = `wall|${Biome.City}`, CHEESE: Mat = `wall|${Biome.Beach}`, SACK: Mat = `sail|${Biome.Steppe}`;
export const POOL: Mat = `metal|${Biome.Shallows}`;
/** How bright each roof is laid, so that they sit well beside each other. */
export const sheen = (roof: Mat) => (roof === TILE ? 1.55 : roof === SLATE ? SLATED : roof === BLUE ? 1.5 : 1);
/** The streaks in the Shining Walls, and the bronze on their gates, which Woven's metal is as it stands. */
export const SILVER: Mat = `metal|${Biome.Ice}`, BRONZE: Mat = 'metal';
/** The seven colors of the Ajahs, as cloth, with how bright each is laid. */
export const SEVEN: readonly (readonly [Mat, number])[] = [[`sail|${Biome.Ocean}`, 1], [`sail|${Biome.Forest}`, 1], [`sail|${Biome.Desert}`, 1.15], [`sail|${Biome.Rock}`, 0.95], [`sail|${Biome.Snow}`, 1.1], [`sail|${Biome.Hills}`, 0.6], [`sail|${Biome.Rock}`, 0.5]];
