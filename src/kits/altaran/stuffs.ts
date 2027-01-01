// The materials Altara builds with, by the towns' own names for them.
import { Biome } from '../../contracts';
import { BRICK, PLASTER, TILE, WATER, type Mat } from '../../layers/settlements/kits';

const dyed = (role: 'roof', b: Biome): Mat => `${role}|${b}`;
export { BRICK, PLASTER, TILE, WATER };
export const BLUE = dyed('roof', Biome.Ocean), TEAL = dyed('roof', Biome.Shallows), GREEN = dyed('roof', Biome.Forest);
