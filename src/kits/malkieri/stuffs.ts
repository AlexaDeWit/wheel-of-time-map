// What Malkier built of, by the names of the towns' materials. All of it is our choice: no book tells of its stone.
import { Biome } from '../../contracts';
import { DARK, GRASS, GROUND, PAVING, WATER, type Mat } from '../../layers/settlements/kits';

export { DARK, GRASS, GROUND, PAVING, WATER };
/** A pale gray stone, and slate. They are one material at two brightnesses. */
export const STONE: Mat = `stone|${Biome.Ice}`, SLATE = STONE, PALE = 0.84, TRIM = 0.98, ROOF = 0.34;
/** What the Blight has left of them: the same stone, stained. */
export const STAINED = 0.52;
/** The Golden Crane, on white. The pack's metal is gold. */
export const GOLD: Mat = 'metal', WHITE: Mat = `sail|${Biome.Snow}`;
/** What grows in the Blight, and its water. */
export const ILL: Mat = 'blighted', BARK: Mat = `trunk|${Biome.BlastedLands}`, ROT: Mat = `leaf|${Biome.Blight}`, FOUL: Mat = `metal|${Biome.Ocean}`, SICK: Mat = `road|${Biome.Blight}`;
/** Paint, and the dyes of the Great Lords' rods. */
export const TEAL: Mat = `wall|${Biome.Shallows}`, DEEP: Mat = `wall|${Biome.Ocean}`, RODS: readonly Mat[] = [`sail|${Biome.Rock}`, `sail|${Biome.Ocean}`, `sail|${Biome.Beach}`, `sail|${Biome.Forest}`];
