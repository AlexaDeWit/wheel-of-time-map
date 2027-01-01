// What Andor builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { DARK, SLATE, THATCH, TILE, type Mat } from '../../layers/settlements/kits';

export { DARK, SLATE, THATCH, TILE };
/** Red brick. The towns' own brick is dyed orange: see "Joining the towns" in docs/KITS.md. */
export const BRICK: Mat = `wall|${Biome.Rock}`;
/** Purple tile, as on the market roofs outside Caemlyn. */
export const PURPLE: Mat = `roof|${Biome.Blight}`;
/** Paint on boards. */
export const YELLOW: Mat = `wall|${Biome.Beach}`, GREEN: Mat = `wall|${Biome.Grassland}`, RED: Mat = `roof|${Biome.Rock}`;
