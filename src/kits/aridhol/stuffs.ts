// What Shadar Logoth is made of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Say } from '../format';

/** Pale marble, dulled: even in the morning sun the domes don't gleam (WH 35). */
export const MARBLE: Mat = 'whitestone', PALE = 0.9, DULL = 0.8, BRIGHT = 1;
/** The bricks behind the marble, which show wherever it broke. */
export const BRICK: Mat = `wall|${Biome.Desert}`, BARE = 0.95;
/** Old bronze, gone green. Whole, it is bronze still. */
export const PATINA: Mat = `metal|${Biome.Hills}`, BRONZE: Mat = 'metal';
export const GOLD: Mat = 'metal', GEMS: readonly Mat[] = [`metal|${Biome.Rock}`, `metal|${Biome.Ocean}`, `metal|${Biome.Forest}`];
/** Metal made with the One Power: not a spot on it. */
export const SHINING: Mat = `metal|${Biome.Ice}`;
export const PAVING: Mat = 'stone', FLOOR: Mat = 'stone', EARTH: Mat = `road|${Biome.Hills}`, DEAD: Mat = `leaf|${Biome.Steppe}`, VINE: Mat = 'leaf', SNAG: Mat = `trunk|${Biome.BlastedLands}`;
export const WATER: Mat = `metal|${Biome.Shallows}`, TREES: Mat = `leaf|${Biome.Forest}`;
/** Mashadar: fog with a light of its own, like a full moon. */
export const FOG: Mat = `glow|${Biome.Ice}`;

type From = readonly [book: string, ch: number | string];
export const src = (...from: readonly From[]): NonNullable<Say['src']> => from.map(([book, ch]) => ({ book, ch }) as NonNullable<Say['src']>[number]);
