// Puts the ships of hulls.ts together. (x, z) is the ship's middle on the water at y, and `turn` the way its bow looks.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';

const CANVAS: Mat = `sail|${Biome.Snow}`, TARRED: Mat = `wood|${Biome.BlastedLands}`, SPAR: Mat = `wood|${Biome.City}`, PLANK: Mat = `wood|${Biome.Rock}`;
interface Berth { y?: number; turn?: number; hull?: Mat; shade?: number }

/** A Sea Folk raker with its sails rolled: three tall masts amidships, and a shorter one on the stern deck. */
export function raker(b: Raise, x: number, z: number, { y = 0, turn = 0, hull = PLANK, shade = 1 }: Berth = {}) {
  const s = b.from(x, y, z, turn);
  s.put('raker-hull', hull, 0, 0, 0, { seen: 0, shade });
  for (const [at, k, foot] of [[-62, 0.96, 11], [-4, 1.06, 11], [58, 0.94, 12], [-120, 0.64, 23]] as const) for (const [part, mat] of [['mast-square', SPAR], ['canvas-rolled', CANVAS], ['mast-shrouds', DARK]] as const) {
    const [w, h, d] = s.sizeOf(part); s.put(part, mat, at, foot, 0, { size: [Math.max(w * 0.65, w * k), h * k, d * k * (k > 0.7 ? 1 : 1)], seen: part === 'mast-square' ? 0 : 4 });
  }
}
/** A Seanchan greatship: bluff bows, a tower at each end, and ribbed sails. The one in the middle is hoisted to dry. */
export function greatship(b: Raise, x: number, z: number, { y = 0, turn = 0, hull = TARRED, shade = 1.3 }: Berth = {}) {
  const s = b.from(x, y, z, turn);
  s.put('greatship-hull', hull, 0, 0, 0, { seen: 0, shade }).put('greatship-tower', hull, -97, 22, 0, { seen: 0, shade: shade * 1.1 }).put('greatship-tower', hull, 88, 21.5, 0, { size: [32, 23, 52], seen: 0, shade: shade * 1.1 });
  for (const [at, high, hoist] of [[-52, 100, 0], [4, 122, 1], [58, 96, 0]] as const) {
    s.put('mast-plain', SPAR, at, 20, 0, { size: [3.4, high, 3.4], seen: 0 });
    for (const [part, mat] of [['sail-ribbed', CANVAS], ['sail-ribs', SPAR]] as const) { const [w, h] = s.sizeOf(part); if (hoist) s.put(part, mat, at + 2, 46, 2.4, { size: [w * 1.25, h * 1.25, undefined], seen: 0 }); }
    if (!hoist) for (let i = 0; i < 5; i++) s.put('box', i % 2 ? SPAR : CANVAS, at + 3, 31 + i * 1.3, 2.4, { size: [56 - i, 1.3, 3.6 - (i % 2)], seen: 2, shade: 0.95 + 0.05 * (i % 2) }); // lowered, rib upon rib
  }
}
/** A small craft with a sharp bow and a slanting yard. */
export function smack(b: Raise, x: number, z: number, { y = 0, turn = 0, hull = PLANK, shade = 1 }: Berth = {}) {
  const s = b.from(x, y, z, turn);
  s.put('smack-hull', hull, 0, 0, 0, { seen: 0, shade }).put('mast-slant', SPAR, 2, 2.6, 0, { seen: 0 }).put('canvas-slant', CANVAS, 2, 2.6, 0, { seen: 1 });
}
