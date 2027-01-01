// What Andor's houses and inns have in common: walls with a skin of brick or dressed stone, and rows of windows.
import type { Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { DARK } from './mats';

export type Side = 'front' | 'back' | 'left' | 'right';
export const SIDES: readonly Side[] = ['front', 'back', 'left', 'right'];
export type Walls = ReturnType<Raise['walls']>;
export interface Box { w: number; deep: number; h: number }
export const along = (k: Side, { w, deep }: Pick<Box, 'w' | 'deep'>) => (k === 'front' || k === 'back' ? w : deep);

/** Covers walls with `brick` or `ashlar` from `from` up to their top. */
export function clad(walls: Walls, box: Box, part: 'brick' | 'ashlar' | 'boards', mat: Mat, sides: readonly Side[] = SIDES, from = 0, shade = 1) {
  const high = part !== 'boards' && box.h - from > 24, rows = Math.ceil((box.h - from) / (high ? 23.5 : part === 'boards' ? 11.5 : 17.5)), one = (box.h - from) / rows;
  for (const k of sides) for (let r = 0; r < rows; r++) walls[k].bays(high ? `${part}-high` : part, mat, along(k, box), from + r * one, { size: [undefined, one], seen: 0, shade });
}
/** Cut stones up both edges of each wall. */
export function corners(walls: Walls, box: Box, mat: Mat, sides: readonly Side[] = SIDES, shade = 1) {
  const rows = Math.max(1, Math.round(box.h / 15)), one = box.h / rows;
  for (const k of sides) for (const s of [-1, 1]) for (let r = 0; r < rows; r++) walls[k].put('quoins', mat, s * (along(k, box) / 2 - 1.2), r * one, 0.03, { size: [undefined, one, undefined], seen: 3, shade });
}
export const line = (walls: Walls, box: Pick<Box, 'w' | 'deep'>, part: 'band' | 'cornice' | 'footing', mat: Mat, y: number, sides: readonly Side[] = SIDES, high?: number) => { for (const k of sides) walls[k].bays(part, mat, along(k, box) + (part === 'footing' ? 0 : 0.6), y, { size: [undefined, high], seen: part === 'cornice' ? 0 : undefined }); };
/** A tall window in dressed stone. `y` is the underside of its sill. */
export function tall(wall: Raise, x: number, y: number, trim: Mat, high = 8.2, wide = 5.2) {
  const k = high / 8.2, u = wide / 5.2;
  wall.put('surround', trim, x, y, 0.15, { size: [wide, high, undefined] }).put('casement', 'wood', x, y + 0.66 * k, 0.22, { size: [3.4 * u, 6.1 * k, undefined] });
}
/** The main door of a fine house, under a round arch. */
export function entrance(wall: Raise, x: number, trim: Mat, high = 11.2, shade = 1.1) {
  const k = high / 11.2;
  wall.put('portal', trim, x, 0.6, 0.1, { size: [undefined, high, undefined] }).put('door-arched', 'wood', x, 0.6, 0.22, { size: [undefined, 9.8 * k, undefined], shade }).put('steps', trim, x, -0.4, 0.3, { size: [6.6, 1.1, 2.9] });
}
/** A lit lamp beside a door. */
export const lamp = (wall: Raise, x: number, y: number) => { wall.put('lantern', DARK, x, y, 0.2).put('lamplight', 'glow', x, y + 0.14, 1.2, { seen: 1 }); };
/** A window in a pitched roof, `t` of the way up the slope. The roof rises from `up` over walls `deep`. */
export function dormer(b: Raise, x: number, t: number, { deep, up, rise }: { deep: number; up: number; rise: number }, roof: Mat, tone = 1, side: 1 | -1 = 1, small = 1) {
  const z = (deep / 2) * (1 - t), y = up + rise * t, at = b.from(x * side, 0, 0, side > 0 ? 0 : Math.PI);
  at.put('dormer', 'wood', 0, y - 0.4, z - 2.4, { size: [5 * small, 6 * small, undefined] }).put('dormer-roof', roof, 0, y - 0.4 + 4.3 * small, z - 2.2, { size: [6 * small, 2.4 * small, undefined], shade: tone });
}
/** Vines up a wall, thin in places. */
export function vines(b: Raise, wall: Raise, wide: number, high: number, share = 0.7) {
  const n = Math.max(1, Math.round(wide / 9)), one = wide / n;
  for (let i = 0; i < n; i++) if (b.rng() < share) wall.put('creeper', 'leaf', (i + 0.5) * one - wide / 2, 0, 0.1, { size: [one, Math.max(5.2, Math.min(high, 16) * b.between(0.55, 1)), undefined], shade: b.between(0.85, 1.1) });
}
