// What Murandy builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GROUND, LANE, TILE, type Mat } from '../../layers/settlements/kits';

export { DARK, GROUND, LANE };
/** Lugard's tiles come in four colours. Each dye needs its own brightness to show on a roof. */
export const BLUE: Mat = `roof|${Biome.Ocean}`, RED: Mat = TILE, /** The pack has no purple. Its darkest plum comes out as one when it is lit up. */ PURPLE: Mat = `roof|${Biome.BlastedLands}`, GREEN: Mat = `roof|${Biome.Forest}`;
/** The tan tile of Hinderstap. */
export const TAN: Mat = `roof|${Biome.Steppe}`;
export const TONE: Partial<Record<Mat, number>> = { [BLUE]: 1.45, [RED]: 1.5, [PURPLE]: 2.1, [GREEN]: 1.5, [TAN]: 1.1 };
/** Gray stone. The pack's own stone is warm, so Murandy's is dyed cooler. */
export const STONE: Mat = `stone|${Biome.Ice}`;
/** Its brightness in Lugard, and in the hills, where it is a deeper gray. */
export const GRAY = 0.58, DEEP = 0.42;
/** Paint, and what the signs are coloured with. */
export const YELLOW: Mat = `wall|${Biome.Beach}`, COPPER: Mat = `wall|${Biome.Desert}`, BROWN: Mat = `wall|${Biome.Rock}`, LEAFY: Mat = `wall|${Biome.Grassland}`;
/** The pack's metal is gold. */
export const SILVER: Mat = `metal|${Biome.Ice}`;
