// What Toman Head builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { GROUND, type Mat } from '../../layers/settlements/kits';

/** The dark stone of the headland: a warm gray, laid as dark as WALL in build.ts. The towns' DARK comes out the colour of wine. */
export const STONE: Mat = `stone|${Biome.Snow}`;
/** The same gray quarried paler, for what is cut with care: lintels, steps, chimneys. Shade it to CUT. */
export const PALE: Mat = `stone|${Biome.Ice}`, CUT = 0.5;
/** Slate is the same dye laid darker. */
export const SLATE: Mat = PALE, SLATED = 0.34;
/** Clay rolled hard on a flat roof. */
export const CLAY: Mat = `road|${Biome.Hills}`;
export const DIRT = GROUND, SOIL: Mat = `leaf|${Biome.Hills}`;
export const WOOD: Mat = `wood|${Biome.Rock}`, DRIFT: Mat = `wood|${Biome.City}`, BLUE: Mat = `wood|${Biome.Ocean}`;
/** Cloth and paint. */
export const WHITE: Mat = `sail|${Biome.Snow}`, SEA: Mat = `sail|${Biome.Ocean}`, GOLD: Mat = `sail|${Biome.Beach}`, ROSE: Mat = `sail|${Biome.Rock}`, SKIN: Mat = `sail|${Biome.Desert}`, INK: Mat = `sail|${Biome.BlastedLands}`;
export const EVERGREEN: Mat = `leaf|${Biome.Conifer}`;
