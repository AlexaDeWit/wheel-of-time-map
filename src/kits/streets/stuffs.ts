// What paving and street furniture are made of, by the names of the towns' materials. A dye needs its own brightness.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';

export type Dye = readonly [mat: Mat, shade: number];
/** Stone. The pack's own is warm, so grays are dyed cooler, as in Murandy's kit. */
export const GRAY: Dye = [`stone|${Biome.Ice}`, 0.5], PALE: Dye = [`stone|${Biome.Ice}`, 0.74], DARK: Dye = [`stone|${Biome.Ice}`, 0.4], GRANITE: Dye = [`stone|${Biome.Ice}`, 0.42], WHITE: Dye = ['whitestone', 0.94], WARM: Dye = ['stone', 0.95], BROWNSTONE: Dye = [`stone|${Biome.Hills}`, 0.95], YELLOW: Dye = [`stone|${Biome.Desert}`, 0.95], BRICK: Dye = [`wall|${Biome.Rock}`, 1.05], SLATE: Dye = [`stone|${Biome.Rock}`, 0.85];
export const OAK: Dye = [`wood|${Biome.City}`, 0.7], ASH: Dye = [`wood|${Biome.City}`, 0.92], OLD: Dye = [`wood|${Biome.City}`, 0.55], IRON: Dye = [`metal|${Biome.BlastedLands}`, 0.8], BRONZE: Dye = [`metal|${Biome.Hills}`, 1.1], COPPER: Dye = [`metal|${Biome.Desert}`, 1.15], STEEL: Dye = [`metal|${Biome.Ice}`, 0.7], GOLD: Dye = ['metal', 1.15];
export const LINEN: Dye = [`sail|${Biome.Snow}`, 0.92], SAND: Dye = [`sail|${Biome.Beach}`, 1], HEMP: Dye = [`wood|${Biome.City}`, 0.95];
const roof = (b: Biome, shade: number): Dye => [`roof|${b}`, shade];
export const RED = roof(Biome.Rock, 1.5), BLUE = roof(Biome.Ocean, 1.8), GREEN = roof(Biome.Jungle, 1.8), TEAL = roof(Biome.Shallows, 1.6), OCHRE = roof(Biome.Beach, 1.15), ORANGE = roof(Biome.Desert, 1.2), PURPLE = roof(Biome.BlastedLands, 2.6), LEAF = roof(Biome.Grassland, 1.5), SNOW = roof(Biome.Snow, 1), SOOT = roof(Biome.BlastedLands, 0.4), CREAM = roof(Biome.Steppe, 1.3);
export const WATER: Dye = [`metal|${Biome.Shallows}`, 1], MUD: Dye = [`road|${Biome.Hills}`, 0.75], EARTH: Dye = [`road|${Biome.City}`, 1];
