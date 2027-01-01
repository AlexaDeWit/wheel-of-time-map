// Paint, canvas and hide, by the names of the towns' materials. Each dye needs its own brightness to come out loud.
import { Biome } from '../../contracts';
import { GROUND, LANE, type Mat } from '../../layers/settlements/kits';
import type { Placed } from '../format';

export { GROUND, LANE };
export type Paint = readonly [mat: Mat, shade: number];
/** The pack has no red dye, only the red of its roofs, which shares that role with a blue: see `settle`. */
export const RED: Paint = ['roof', 1.25];
export const BLUE: Paint = [`roof|${Biome.Ocean}`, 1.9], SKY: Paint = [`roof|${Biome.Lake}`, 2.6], GREEN: Paint = [`roof|${Biome.Jungle}`, 1.9], LIME: Paint = [`roof|${Biome.Grassland}`, 1.7], TEAL: Paint = [`roof|${Biome.Shallows}`, 1.7],
  YELLOW: Paint = [`roof|${Biome.Beach}`, 1.25], ORANGE: Paint = [`roof|${Biome.Desert}`, 1.2], PURPLE: Paint = [`roof|${Biome.BlastedLands}`, 3], ROSE: Paint = [`roof|${Biome.Rock}`, 2.1], WHITE: Paint = [`roof|${Biome.Snow}`, 1.02], FADED: Paint = [`roof|${Biome.BlastedLands}`, 2.2], BLACK: Paint = [`roof|${Biome.BlastedLands}`, 0.35];
/** Canvas, plain and dyed. */
export const CANVAS: Paint = [`sail|${Biome.Snow}`, 0.9], PALE: Paint = [`sail|${Biome.Ice}`, 0.85], TAN: Paint = [`sail|${Biome.City}`, 1.1], PINK: Paint = [`sail|${Biome.Rock}`, 2.9];
/** Bare wood, iron, tin, rope. */
export const OAK: Paint = [`wood|${Biome.Rock}`, 0.75], ASH: Paint = [`wood|${Biome.City}`, 0.8], IRON: Paint = [`metal|${Biome.BlastedLands}`, 0.8], TIN: Paint = [`metal|${Biome.Ice}`, 0.6], HEMP: Paint = [`wood|${Biome.City}`, 0.9], GOLD: Paint = ['metal', 1.15], SILVER: Paint = [`metal|${Biome.Ice}`, 1];
export const STONE: Paint = [`stone|${Biome.Ice}`, 0.5], SOOT: Paint = [`road|${Biome.BlastedLands}`, 0.7], STRAW: Paint = [`roof|${Biome.Steppe}`, 1.25], EARTH: Paint = [`road|${Biome.Hills}`, 0.9];
/** Coats and hides. */
export const BAY: Paint = [`wood|${Biome.Rock}`, 0.55], DUN: Paint = [`wood|${Biome.City}`, 0.85], BROWN: Paint = [`wood|${Biome.Blight}`, 1.1], GRAY: Paint = [`wood|${Biome.Ice}`, 0.55], HIDE: Paint = [`stone|${Biome.Ice}`, 0.34], LEATHER: Paint = [`stone|${Biome.Ice}`, 0.42], LION: Paint = [`wood|${Biome.Steppe}`, 1.15], MANE: Paint = [`wood|${Biome.BlastedLands}`, 0.4], BRINDLE: Paint = [`wood|${Biome.Hills}`, 0.9];
export const HORSES = [BAY, BAY, DUN, BROWN, BROWN, GRAY] as const;

/** Undyed roofs come in red or blue by their seed. Paint is meant, so make it the red. Call it at the end of a recipe. */
export function settle(parts: readonly Placed[]) { for (const p of parts) if (p.mat === 'roof') p.seed = 0.2; }
