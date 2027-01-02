// What the rooms in Salidar share: lamps and candles of every sort, cold hearths, cracked plaster, beds and bare boards.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import type { Finish, Rooms, Span } from '../rooms';

export const IRON: Mat = `metal|${Biome.BlastedLands}`, PEWTER: Mat = `metal|${Biome.Ice}`, LINEN: Mat = 'sail|white', CLAY: Mat = `wood|${Biome.Desert}`, Q = Math.PI / 2;
/** Which way a thing looks whose back is to that wall. */
export const TO = { back: 0, front: Math.PI, east: Q, west: -Q } as const;
export const plaster: Finish = { mat: 'whitestone', shade: 0.82 }, overhead: Finish = { mat: 'whitestone', shade: 0.7 }, boards: Finish = { mat: 'wood', lay: 'boards', shade: 1 }, rough: Finish = { mat: 'wood', lay: 'boards', shade: 0.82, size: 0.8 }, bare: Finish = { mat: 'wood', lay: 'boards', across: true, shade: 1.1, size: 0.9 }, flags: Finish = { mat: 'stone', lay: 'slabs', shade: 0.84 };

/** `lit` is whether anybody is there to burn it. */
export const candle = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, lit = true, strength = 0.35) => { b.put('candlestick', lit ? 'metal' : IRON, x, y, z, { shade: 0.8, size: [undefined, 0.8] }); if (lit) { b.put('candle-flame', 'glow', x, y + 0.8, z); r.light(x, floor + y + 1.2, z, strength); } };
export const lamp = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, { lit = true, mat = 'metal' as Mat, k = 1, strength = 0.7 } = {}) => { b.put('oil-lamp', mat, x, y, z, { shade: 0.9, size: [0.7 * k, 0.72 * k, 0.7 * k] }); if (lit) { b.put('lamp-glass', 'glow', x, y + 0.66 * k, z, { size: [0.36 * k, 0.72 * k, 0.36 * k] }); r.light(x, floor + y + 1.5, z, strength); } };
export const fire = (r: Rooms, at: Raise, [x, y, z]: readonly [number, number, number], strength: number) => {
  at.put('fire-logs', 'wood', 0, 0.3, 1, { size: [3.6, 1.2, 1.3], shade: 0.8 }).put('flames', 'glow', 0, 1, 1.1, { size: [3, 1.8, 0.95] }).put('flames', 'glow', 0.2, 0.9, 0.8, { size: [2.6, 1.7, 0.85], turn: Math.PI, shade: 0.8 });
  r.light(x, y, z, strength);
};
/** Holes in plaster: on a wall, or over one's head if `up` is how high the ceiling is. */
export const holed = (wall: Raise, at: readonly (readonly [x: number, y: number, k: number])[]) => { for (const [x, y, k] of at) wall.put('lath-hole', 'wood', x, y, 0, { size: [3 * k, 2.2 * k] }); };
export const holedAbove = (b: Raise, up: number, at: readonly (readonly [x: number, z: number, k: number])[]) => { for (const [x, z, k] of at) b.put('lath-overhead', 'wood', x, up - 0.1, z, { size: [3 * k, undefined, 2.4 * k], turn: x }); };
/** A casement as the houses have it. `y` is the foot of the one outside. */
export const casement = (r: Rooms, x: number, z: number, turn: number, y: number) => r.window({ at: [x, z], turn, w: 2.15, h: 3.8, y: y + 0.4, out: 0.35, mat: 'whitestone', shade: 0.85, trim: 'wood', panes: [3, 4] });
export const shut = (b: Raise, x: number, z: number, turn: number) => b.from(x, 0, z, turn).put('door', 'wood', 0, 0, 0, { size: [4, 7.1], shade: 1.1 });
/** A narrow bed along z, its head at the side that `turn` leaves behind it. */
export const bed = (b: Raise, x: number, z: number, turn: number, dye: Mat, wide = 2.9) => {
  const at = b.from(x, 0, z, turn);
  for (const v of [-3, 3]) at.put('box', 'wood', 0, 0, v, { size: [wide, v < 0 ? 2.7 : 1.7, 0.25], shade: 1.05 });
  at.put('box', 'wood', 0, 0.7, 0, { size: [wide - 0.1, 0.45, 5.8], shade: 0.9 }).put('bedding', LINEN, 0, 0.95, 0, { size: [wide - 0.1, 0.9, 5.7], shade: 0.9 }).put('comforter', dye, 0, 0.95, 0.85, { size: [wide, 1, 3.9], shade: 0.8 });
};
/** A washstand with what stands on it, one leg on a brick. */
export const wash = (wall: Raise, x: number) => wall.put('washstand', 'wood', x, 0.1, 0.85, { shade: 0.95 }).put('box', CLAY, x + 0.95, 0, 1.4, { size: [0.5, 0.25, 0.4], shade: 0.8 }).put('pitcher-and-basin', 'whitestone', x, 2.66, 0.85, { shade: 0.9 });
/** Sheets of paper in untidy heaps, as on every table of those who rule. */
export const papers = (b: Raise, x: number, y: number, z: number, n = 2) => { for (let i = 0; i < n; i++) b.put('box', 'sail|white', x + b.between(-1, 1), y, z + b.between(-0.5, 0.5), { size: [0.75, 0.04 + 0.14 * b.rng(), 1], turn: b.between(-0.5, 0.5), shade: b.between(0.85, 1.05) }); };
export const mid = ([a, b]: Span) => (a + b) / 2;
