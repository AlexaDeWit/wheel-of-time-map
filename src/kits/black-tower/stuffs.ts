// What the Black Tower builds of, by the names of the towns' materials.
import { Biome } from '../../contracts';
import { BRICK, DARK, GRASS, GROUND, LANE, THATCH, WORN, type Mat } from '../../layers/settlements/kits';
import type { Placed, Raise, Say } from '../format';

export { BRICK, DARK, GRASS, GROUND, LANE, THATCH, WORN };
/** The black stone of the wall, the gate and the Stone. It is white stone laid nearly without light: the towns' DARK comes out the colour of wine. */
export const BLACK: Mat = `stone|${Biome.Snow}`, INK = 0.075;
/** The plain stone of the barracks. */
export const GRAY: Mat = `stone|${Biome.Ice}`, DULL = 0.62;
export const MARBLE: Mat = 'whitestone', GOLD: Mat = 'metal';
/** Taim's two colours. */
export const RED: Mat = `roof|${Biome.Rock}`, SOOT: Mat = `roof|${Biome.BlastedLands}`, JET = 0.25;
/** Boards bleached white by sun and rain. */
export const BLEACHED: Mat = `wood|${Biome.Snow}`, /** Logain's paint. */ PAINT: Mat = 'roof', /** Plain boards, pale when new. */ DEAL: Mat = `wood|${Biome.City}`, OAK: Mat = `wood|${Biome.Rock}`;
export const CANVAS: Mat = `sail|${Biome.Snow}`, MUD: Mat = `road|${Biome.Hills}`, EARTH: Mat = `leaf|${Biome.Hills}`;

/** What `build` makes of plain stone comes out in black. */
export function blackened(b: Raise, build: () => void, shade = INK) {
  const from = b.parts.length; build();
  for (const p of b.parts.slice(from) as Placed[]) if (p.mat === 'stone') { p.mat = BLACK; p.shade *= shade; }
}
export const book = (id: string, ch: number | string, ...more: readonly (readonly [string, number | string])[]): NonNullable<Say['src']> => [[id, ch] as const, ...more].map(([name, c]) => ({ book: name, ch: c }) as NonNullable<Say['src']>[number]);
