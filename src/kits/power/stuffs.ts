// What the things of the One Power are made of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';

/** Clear as air. From a shade of 1.2 up it holds light of its own, and at 3 it blazes. */
export const CRYSTAL: Mat = 'crystal', RED_CRYSTAL: Mat = 'crystal|red';
/** Crystal with the sky or a sea in it. */
export const SKY: Mat = 'crystal|sky', SEA: Mat = `crystal|${Biome.Drowned}`, CLOUDED: Mat = `crystal|${Biome.Ice}`, LEAF: Mat = `crystal|${Biome.Farmland}`, ROSE: Mat = `crystal|${Biome.Desert}`;
/** Shiny white stone, and the pale floorstones of Tear. */
export const IVORY: Mat = `whitestone|${Biome.Snow}`, FLOOR: Mat = `stone|${Biome.Snow}`;
export const REDSTONE: Mat = `stone|${Biome.Rock}`, GRAY: Mat = `metal|${Biome.BlastedLands}`, GOLD: Mat = 'metal', GILT: Mat = `metal|${Biome.Beach}`, WOOD: Mat = 'trunk', LEATHER: Mat = 'wood', LINEN: Mat = 'sail';
export const ROCK: Mat = `stone|${Biome.Ice}`, TURF: Mat = `leaf|${Biome.Grassland}`, EARTH: Mat = `road|${Biome.Hills}`;
export const BLUE: Mat = 'sail|blue', WHITE: Mat = 'sail|white', SCARLET: Mat = 'sail|red', YELLOW: Mat = 'sail|gold';
