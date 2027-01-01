// What Saldaea builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, GRASS, GROUND, LANE, PAVING, WATER, type Mat } from '../../layers/settlements/kits';

export { DARK, GRASS, GROUND, LANE, PAVING, WATER };
/** The dark stone of Maradon, and slate. They are one material at two brightnesses, so the eye tells them apart by those alone. */
export const STONE: Mat = `stone|${Biome.Ice}`, SLATE = STONE;
/** Walls, what is carved on them, slate, and the paler stone of a palace. */
export const DIM = 0.5, TRIM = 0.74, ROOF = 0.3, PALE = 0.86;
/** Copper that has stood in the rain. */
export const COPPER: Mat = `roof|${Biome.Shallows}`;
/** Saldaea mines silver, and works iron. */
export const SILVER: Mat = `metal|${Biome.Ice}`, IRON = DARK;
/** Paint: few colours and deep ones. */
export const OXBLOOD: Mat = `wall|${Biome.Rock}`, OCHRE: Mat = `wall|${Biome.Beach}`, PINE: Mat = `wall|${Biome.Forest}`, WHITE: Mat = `wall|${Biome.Snow}`;
/** Cloth. The Silver Fish swims on dark blue. */
export const BLUE: Mat = `sail|${Biome.Ocean}`, LINEN: Mat = `sail|${Biome.Snow}`, RED: Mat = `sail|${Biome.Rock}`;
