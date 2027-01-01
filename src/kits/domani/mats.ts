// What Arad Doman builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, THATCH, type Mat } from '../../layers/settlements/kits';

export { DARK, THATCH };
/** Boards that have kept the colour of pine. The bare role is darker. */
export const PINE: Mat = `wood|${Biome.City}`;
/** The same for what has weathered darker. Every wood and wash of an ordinary house is a dye, because all dyes cost one kind of part. */
export const WOOD: Mat = `wood|${Biome.Rock}`, WASH: Mat = `wall|${Biome.Snow}`;
/** Banner cloth, which the sun shines through from both sides. */
export const GOLD: Mat = `sail|${Biome.Beach}`, WHITE: Mat = `sail|${Biome.Snow}`, BLUE: Mat = `sail|${Biome.Ocean}`, TEAL: Mat = `sail|${Biome.Shallows}`,
  GREEN: Mat = `sail|${Biome.Forest}`, ORANGE: Mat = `sail|${Biome.Desert}`, ROSE: Mat = `sail|${Biome.Rock}`, BLACK: Mat = `sail|${Biome.BlastedLands}`;
/** Yellow paint. */
export const YELLOW: Mat = `wall|${Biome.Beach}`;
export const NEEDLES: Mat = `leaf|${Biome.Conifer}`;
export const YEW: Mat = `leaf|${Biome.Forest}`;
