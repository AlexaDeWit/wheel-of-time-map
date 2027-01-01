// Puts a ship or a boat on the water, whole: hull, painted strake, masts, sails and oars.
import { Biome } from '../../contracts';
import { WATER, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { SHIPS, type Name, type Ship } from './vessels';

export const TARRED: Mat = `wood|${Biome.BlastedLands}`, BROWN: Mat = `wood|${Biome.City}`, OAK: Mat = `wood|${Biome.Hills}`, GRAY: Mat = `wood|${Biome.Rock}`, PINE: Mat = `wood|${Biome.Steppe}`;
/** Woods a hull may be of. A kit that wants wrecks lists them in `lasts`. */
export const WOODS: readonly Mat[] = ['wood', TARRED, BROWN, OAK, GRAY, PINE];
export const CANVAS: Mat = `sail|${Biome.Snow}`, FLAX: Mat = 'sail';
export const PAINT = { blue: `wall|${Biome.Ocean}`, teal: `wall|${Biome.Shallows}`, green: `wall|${Biome.Forest}`, red: `wall|${Biome.Rock}`, white: `wall|${Biome.Ice}` } satisfies Record<string, Mat>;
export const SEA = 0.3;
export interface Look { wood?: Mat; shade?: number; band?: Mat; bandShade?: number; sails?: 'set' | 'furled' | 'down'; cloth?: Mat; oars?: boolean; spars?: Mat }
/** The bow is to the right of its frame, and `turn` a quarter brings it to the back. Its water is at `y`. */
export function afloat(b: Raise, name: Name, x: number, z: number, turn: number, { wood = 'wood', shade = 1, band, bandShade = 1, sails = 'furled', cloth = CANVAS, oars = false, spars = 'wood' }: Look = {}, y = SEA): Raise {
  const at = b.from(x, y, z, turn), ship: Ship = SHIPS[name]; at.put(`${name}-hull`, wood, 0, 0, 0, { seen: 0, shade });
  if (band) at.put(`${name}-band`, band, 0, 0, 0, { seen: 0, shade: bandShade });
  if (ship.rig) { at.put(`${name}-rig`, spars, 0, 0, 0, { seen: 0, shade: 1.1 }); if (sails !== 'down') at.put(`${name}-${sails === 'set' ? 'sails' : 'furled'}`, cloth, 0, 0, 0, { seen: 0 }); }
  if (oars && ship.oars) at.put(`${name}-oars`, PINE, 0, 0, 0, { seen: 2, shade: 1.1 });
  return at;
}
export const water = (b: Raise, w: number, d: number, shade = 1) => b.put('strip', WATER, 0, 0, 0, { size: [w, SEA, d], seen: 0, shade });
