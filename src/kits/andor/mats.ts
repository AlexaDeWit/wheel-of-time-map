// What Andor builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, THATCH, TILE, type Mat } from '../../layers/settlements/kits';

export { DARK, THATCH, TILE };
/** Blue-gray slate. The towns' own is dyed with the colour of rock, which comes out red. Shade it to SLATED. */
export const SLATE: Mat = `stone|${Biome.Ice}`, SLATED = 0.55;
/** Red brick. The towns' own brick is dyed orange: see "Joining the towns" in docs/KITS.md. */
export const BRICK: Mat = `wall|${Biome.Rock}`;
/** Boards gone gray with age. */
export const OLD: Mat = `wood|${Biome.Ice}`;
/** Purple tile, as on the market roofs outside Caemlyn. */
export const PURPLE: Mat = `roof|${Biome.Blight}`;
/** Paint on boards. */
export const YELLOW: Mat = `wall|${Biome.Beach}`, GREEN: Mat = `wall|${Biome.Grassland}`, RED: Mat = `roof|${Biome.Rock}`;
