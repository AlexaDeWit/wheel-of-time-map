// How Tarabon's buildings are put together: flat-roofed blocks, domes with their gold, towers in their lace.
import type { Mat } from '../../layers/settlements/kits';
import type { Source } from '../../contracts';
import { signs, type Plot, type Raise, type Say } from '../format';
import { BOARD, BRICK, BRONZE, DARK, GOLD, PLASTER, tone } from './stuffs';

export type Sides = ReturnType<Raise['walls']>;
export type Side = keyof Sides;
export const SIDES: readonly Side[] = ['front', 'back', 'left', 'right'];
export const book = (...at: [string, number | string][]): Source[] => at.map(([b, ch]) => ({ book: b, ch }) as Source);

export const WHITE: Say = { what: 'White plaster, chipped and cracked, often down to weathered wood or pale brown brick.', basis: 'book', src: book(['TSR', 11]) };
export const TWIN: Say = { what: 'Doors and windows under a double point, like two arches side by side with no post between them.', basis: 'inferred', src: book(['TSR', 11], ['TSR', 38], ['TSR', 54]), why: 'Told of the doorways in the Panarch’s Palace, and of a double arch in a merchant’s house. We take it for the custom of the country.' };
export const LACE: Say = { what: 'Balconies screened by stone carved like lace.', basis: 'book', src: book(['TSR', 11], ['TSR', 54]) };
export const OURS: Say = { what: 'All sizes, and what stands where.', basis: 'guess', why: 'The books give no measures.' };

/** Which walls of a house stand free, and how long each is. */
export const free = (p: Plot, s: Sides): [Raise, number, Side][] => ([['front', p.w, true], ['back', p.w, true], ['left', p.deep, p.place === 'alone' || p.place === 'left'], ['right', p.deep, p.place === 'alone' || p.place === 'right']] as const).filter((x) => x[2]).map(([k, wide]) => [s[k], wide, k]);
/** Tiles over a flat roof, a court or a floor. `part` may be `checks`, for every other tile. */
export function paved(b: Raise, mat: Mat, w: number, d: number, y: number, shade = 1, x = 0, z = 0, part = 'rooftop') {
  const n = Math.ceil(w / 40), m = Math.ceil(d / 40);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.put(part, mat, x + ((i + 0.5) / n - 0.5) * w, y, z + ((j + 0.5) / m - 0.5) * d, { size: [w / n, undefined, d / m], seen: 0, shade });
}
/** As many of a part side by side as fill a length, always there. */
export function line(wall: Raise, part: string, mat: Mat, wide: number, y: number, { z = 0, high, shade, seen = 0, skip }: { z?: number; high?: number; shade?: number; seen?: number; skip?: (x: number) => boolean } = {}) {
  const n = Math.max(1, Math.round(wide / wall.sizeOf(part)[0])), one = wide / n;
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * one - wide / 2; if (!skip?.(x)) wall.put(part, mat, x, y, z, { size: [one, high, undefined], seen, shade }); }
}
/** A block with a flat roof behind its parapet. Everything else hangs on the walls it returns. */
export function mass(b: Raise, w: number, d: number, h: number, { crest = 3, mat = PLASTER, y = 0, sides = SIDES }: { crest?: number; mat?: Mat; y?: number; sides?: readonly Side[] } = {}): Sides {
  const s = b.walls(w, d);
  b.put('block', mat, 0, y, 0, { size: [w, h, d], seen: 0 });
  paved(b, PLASTER, w - 0.6, d - 0.6, y + h, 0.9);
  if (crest) for (const k of sides) line(s[k], 'parapet', mat, k === 'front' || k === 'back' ? w : d, y + h, { z: -1.1, high: crest });
  return s;
}
/** Where n things stand along a wall. */
export const spread = (n: number, wide: number) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * wide);

/** A window, with its iron if it has any. */
export function window(wall: Raise, x: number, y: number, { w = 4.8, h = 8.2, iron = true, z = 0.1 } = {}) {
  wall.put('window', PLASTER, x, y, z, { size: [w, h, undefined] });
  if (iron) wall.put('grille', DARK, x, y + h * 0.055, z + 0.25, { size: [w * 0.9, h * 0.82, undefined], shade: 0.8 });
}
/** Age: patches of brick and board, and cracks. `much` is how many there are for each 20 ft of wall. */
export function worn(b: Raise, wall: Raise, wide: number, high: number, much: number, y = 0) {
  for (let i = b.rng() < (wide / 20) * much % 1 ? -1 : 0; i < Math.floor((wide / 20) * much); i++) {
    const t = b.rng(), w = b.between(7.5, 12), h = Math.min(high - 1, b.between(7.5, 11)), x = b.between(-0.5, 0.5) * (wide - w - 1), up = y + b.rng() * (high - h);
    if (t < 0.45) wall.put('peel', BRICK, x, Math.max(y - 1, up - 2), 0.02, { size: [Math.max(9, w), Math.max(8.4, h), undefined], shade: b.between(0.95, 1.1) });
    else if (t < 0.7) wall.put('lath', BOARD, x, up, 0.02, { size: [w, h, undefined], shade: b.between(0.85, 1) });
    else wall.put('crack', PLASTER, x, up, 0.02, { size: [b.between(4, 8), h, undefined], shade: 0.9 });
  }
}
/** A dome on its drum. Gold over its upper part, and a spike or a weathervane on top. */
export function domed(b: Raise, x: number, y: number, z: number, wide: number, { gold = true, top = 'spike', drum = true }: { gold?: boolean; top?: 'spike' | 'vane'; drum?: boolean } = {}) {
  const k = wide / 40, high = drum ? 12 * (wide * 0.96 / 36) : 0, up = y + high, size: [number, number, number] = [wide, 33 * k, wide];
  if (drum) b.put('drum', PLASTER, x, y, z, { size: [wide * 0.96, high, wide * 0.96], seen: 0 });
  b.put('dome', PLASTER, x, up, z, { size, seen: 0 });
  if (gold) b.put('dome-cap', GOLD, x, up, z, { size, seen: 0 });
  crown(b, x, up + 32.6 * k, z, Math.min(1.75, Math.max(0.56, k)), top);
}
export function crown(b: Raise, x: number, y: number, z: number, k: number, top: 'spike' | 'vane') {
  if (top === 'spike') b.put('spike', GOLD, x, y, z, { size: [2.4 * k, 14 * k, 2.4 * k] });
  else b.put('vane', GOLD, x, y, z, { size: [6 * k, 10 * k, undefined], shade: BRONZE, turn: 0.5 });
}
/** A slender tower from y up, in bands of lace, with a balcony round it. */
export function towered(b: Raise, x: number, z: number, high: number, wide: number, { y = 0, top = 'spike', rings = 1 }: { y?: number; top?: 'spike' | 'vane'; rings?: number } = {}) {
  const k = high / 97, by = wide / 12.8;
  b.put('tower', PLASTER, x, y, z, { size: [wide, high, wide], seen: 0 });
  const at = (v: number) => (5.5 - ((v - 4.4) / 61.6) * 0.8) * by;
  for (const v of [10, 27, 44, 59]) b.put('lacing', PLASTER, x, y + v * k, z, { size: [at(v) * 2.16, Math.min(9, 6 * k), at(v) * 2.16], seen: 3 });
  for (let i = 0; i < rings; i++) { const v = [52, 36][i], w = Math.min(25, Math.max(11.5, at(v) * 3)); b.put('ring', PLASTER, x, y + v * k, z, { size: [w, undefined, w], seen: 3 }); }
  crown(b, x, y + high - 0.4, z, Math.min(1.7, Math.max(0.6, by)), top);
}
/** A wall round a court, from a to b as one walks with the court on one's left. */
export function court(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 13, shade = 1) {
  const wide = Math.hypot(bx - ax, bz - az);
  line(b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)), 'court-wall', PLASTER, wide, 0, { high, shade });
}
/** The gate of a court, standing open. */
export function gateway(b: Raise, x: number, z: number, turn = 0): Raise {
  const g = b.from(x, 0, z, turn);
  g.put('court-arch', PLASTER, 0, 0, 0, { seen: 0 });
  for (const s of [-1, 1]) g.put('box', 'wood', s * 5.1, 0.2, -4, { size: [0.4, 9.2, 5], shade: 0.9 });
  return g;
}
export const tree = (b: Raise, x: number, z: number, high: number, shade = 1, y = 0) => b.put('trunk', 'trunk', x, y, z, { size: [high * 0.06, high * 0.5, high * 0.06], seen: 0 }).put('crown', 'leaf', x, y + high * 0.32, z, { size: [high * 0.72, high * 0.7, high * 0.72], seen: 0, shade });
export function fountain(b: Raise, x: number, z: number, wide: number, water: Mat, { y = 0, lilies = true } = {}) {
  const k = wide / 30, pads = Math.min(25, Math.max(8, 20 * k));
  b.put('basin', PLASTER, x, y, z, { size: [wide, undefined, wide], seen: 0 }).put('water', water, x, y + 1.9, z, { size: [25.8 * k, undefined, 25.8 * k], seen: 3 });
  b.put('column', PLASTER, x, y + 0.6, z, { size: [undefined, 10, undefined] });
  if (lilies) b.put('lilies', 'leaf', x, y + 2, z, { size: [pads, undefined, pads] }).put('lily-flowers', PLASTER, x, y + 2, z, { size: [pads, undefined, pads] });
}
export function rug(wall: Raise, x: number, y: number, cloth: Mat, figure: Mat, z = 0.1, k = 1) { const size = [5 * k, 8 * k, undefined] as const; wall.put('rug', cloth, x, y, z, { size }).put('rug-figure', figure, x, y, z, { size, shade: 1.1 }); }
export const lamp = (wall: Raise, x: number, y: number, z = 0.2, mat: Mat = DARK) => wall.put('lantern', mat, x, y, z).put('lamplight', 'glow', x, y + 0.15, z + 1, { seen: 1 });
/** A sedan chair set down. */
export const sedan = (b: Raise, x: number, z: number, turn: number, cloth: Mat) => b.from(x, 0, z, turn).put('sedan', 'wood', 0, 0, 0, { shade: 0.8 }).put('sedan-curtain', cloth, 0, 2.9, 0);

/** A low stable with a flat roof. Its doors stand open. */
export function stable(b: Raise, w: number, d: number, doors: number): Sides {
  const s = mass(b, w, d, 14, { crest: 2.4 }), one = w / doors;
  for (const x of spread(doors, w)) { s.front.put('opening', PLASTER, x, 0, 0.1, { size: [Math.min(11, one - 3), 11, undefined], seen: 0 }); for (const e of [-1, 1]) s.front.put('box', 'wood', x + e * Math.min(6.2, one / 2 - 0.9), 0.2, 2.9, { size: [0.35, 8.6, 5], shade: 1 }); }
  worn(b, s.left, d, 13, 1.2); worn(b, s.right, d, 13, 1.2); worn(b, s.back, w, 13, 0.8);
  return s;
}
export { signs };
/** A tiled gable roof over board walls, as in the country. */
export function gabled(b: Raise, { w, deep, h, rise }: { w: number; deep: number; h: number; rise: number }, roof: Mat, walls: Mat, as?: 'roof', place?: Plot['place']) {
  const t = { w, deep, rise, up: h, as, place };
  b.roof('tiles', roof, { ...t, shade: tone(roof) }).gables(walls, t);
}
