// The materials Tarabon builds with, by the towns' own names for them.
import { Biome } from '../../contracts';
import { DARK, GROUND, LANE, PAVING, PLASTER, TILE, WATER, type Mat } from '../../layers/settlements/kits';

export { DARK, GROUND, LANE, PAVING, PLASTER, WATER };
/** Pale brown brick, as it shows where the plaster has gone. */
export const BRICK: Mat = `wall|${Biome.Desert}`;
/** Bare weathered boards: under the plaster in Tanchico, and the walls of the inland villages. */
export const BOARD: Mat = `wood|${Biome.City}`;
/** Glazed tile, each with the brightness that makes it look its colour. */
export const RED: Mat = TILE, GREEN: Mat = `roof|${Biome.Forest}`, BLUE: Mat = `roof|${Biome.Ocean}`, AMBER: Mat = `roof|${Biome.Beach}`;
const TONE: Partial<Record<Mat, number>> = { [RED]: 1.5, [GREEN]: 1.55, [BLUE]: 1.45 };
export const tone = (m: Mat) => TONE[m] ?? 1;
/** Cloth: the golden curtains, and the dyes that Tarabon is known for. */
export const SILK: Mat = `sail|${Biome.Beach}`, CRIMSON: Mat = `sail|${Biome.Rock}`, INDIGO: Mat = `sail|${Biome.Ocean}`, CREAM: Mat = `sail|${Biome.Snow}`;
/** The green in the marble of the Garden of Silver Breezes. */
export const VEIN: Mat = `stone|${Biome.Forest}`;
/** Gold leaf, and the same metal dulled to bronze. */
export const GOLD: Mat = 'metal', BRONZE = 0.5, SILVER: Mat = `metal|${Biome.Ice}`;
/** Pale stone for the foot of a house, and the purple of ripe plums, which the pack gives when it is lit up. */
export const STONE: Mat = `stone|${Biome.Snow}`, PLUM: Mat = `roof|${Biome.BlastedLands}`;
