// What Mayene builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GROUND, PAVING, WATER, type Mat } from '../../layers/settlements/kits';

export { DARK, GROUND, PAVING, WATER };
/** Pale stone for the palace and for cut work, white plaster, and plaster with a little shell pink or sand in it. */
export const STONE: Mat = `stone|${Biome.Snow}`, PLASTER: Mat = `wall|${Biome.Snow}`, PINK: Mat = `wall|${Biome.Rock}`, SAND: Mat = `wall|${Biome.City}`;
/** The rock of the headland. */
export const ROCK: Mat = `stone|${Biome.City}`;
/** Roof tiles in the greens and blues of the sea. */
export const TEAL: Mat = `roof|${Biome.Shallows}`, BLUE: Mat = `roof|${Biome.Ocean}`, GREEN: Mat = `roof|${Biome.Drowned}`;
/** Painted joinery, plain wood, and glass seen from outside. */
export const WHITE_PAINT: Mat = `wall|${Biome.Ice}`, WOOD: Mat = `wood|${Biome.City}`, TIMBER: Mat = `wood|${Biome.Hills}`, GLASS: Mat = `wall|${Biome.Ocean}`;
export const PAINTS: readonly Mat[] = [`wall|${Biome.Shallows}`, `wall|${Biome.Ocean}`, `wall|${Biome.Forest}`, WOOD];
export const GOLD: Mat = 'metal', BRONZE: Mat = `metal|${Biome.City}`, GLOW: Mat = 'glow';
export const BLUE_CLOTH: Mat = `sail|${Biome.Ocean}`, GOLD_CLOTH: Mat = `sail|${Biome.Beach}`, CANVAS: Mat = `sail|${Biome.Snow}`, NET: Mat = `sail|${Biome.Hills}`, RUG: Mat = `sail|${Biome.Rock}`;
/** The colours that play in mother-of-pearl. */
export const PEARL: readonly Mat[] = [`wall|${Biome.Ice}`, `wall|${Biome.Shallows}`, `wall|${Biome.Rock}`];
export const FIG: Mat = `leaf|${Biome.Forest}`, OLIVE: Mat = `leaf|${Biome.Grassland}`, FISH: Mat = `metal|${Biome.Ice}`;
/** Each dye needs a brightness of its own. */
const TONE: Partial<Record<Mat, number>> = { [STONE]: 1.08, [PLASTER]: 1.04, [PINK]: 2.9, [SAND]: 1.25, [ROCK]: 0.8, [TEAL]: 1.35, [BLUE]: 1.5, [GREEN]: 2.6, [GLASS]: 1.15, [BLUE_CLOTH]: 1.4, [BRONZE]: 0.8 };
export const tone = (mat: Mat) => TONE[mat] ?? 1;
