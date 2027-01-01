// How the Two Rivers put a larger building together: stone below if there is any, a white frame above, thatch or tile over it.
import { THATCH, TILE, type Mat } from '../../layers/settlements/kits';
import type { Raise, Say } from '../format';

export const SIDES = ['front', 'back', 'left', 'right'] as const;
export type Side = (typeof SIDES)[number];
export type Walls = ReturnType<Raise['walls']>;
export const book = (b: string, ch: number | string, ...more: [string, number | string][]) => [[b, ch], ...more].map(([name, at]) => ({ book: String(name), ch: at }));
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };
export const unsigned = (what: string): Say => ({ what, basis: 'guess', why: 'The books never describe this sign, so the picture is ours and comes from the name.' });

export interface Frame {
  w: number; deep: number; h: number; rise: number;
  /** How much of the height is stone. */
  low?: number;
  /** How many floors there are above the stone. */
  floors?: number;
  cover?: 'thatch' | 'tiles' | 'tiles-broad';
  /** What the stone is laid as, and what covers the walls above it. */
  stone?: 'cobble' | 'ashlar'; skin?: 'timber' | 'boards'; body?: Mat;
  /** The beams of a timber frame, if they are left bare. */
  beams?: Mat; roof?: Mat; tone?: number;
}
/** Walls and roof, with the ridge along the front. */
export function raise(b: Raise, f: Frame): Walls {
  const { w, deep, h, rise, low = 0, floors = 1, cover = 'thatch', stone = 'cobble', skin = 'timber' } = f, body: Mat = f.body ?? (skin === 'boards' ? 'wood' : 'whitestone'), s = b.walls(w, deep), one = floors ? (h - low) / floors : 0;
  if (low) b.put('body', 'stone', 0, 0, 0, { size: [w, low, deep], seen: 0 });
  if (h > low) b.put(low ? 'box' : 'body', body, 0, low, 0, { size: [w, h - low, deep], seen: 0 });
  for (const k of SIDES) {
    const wide = k === 'front' || k === 'back' ? w : deep, great = stone === 'ashlar' && wide > 60 && low > 20, rows = great ? 1 : Math.max(1, Math.round(low / 10.4));
    if (low) for (let r = 0; r < rows; r++) s[k].bays(great ? 'ashlar-great' : stone, 'stone', wide, (r * low) / rows, { size: [undefined, low / rows], seen: 0 });
    s[k].bays('footing', 'stone', wide + (low ? 0.8 : 0), 0, { size: [undefined, 1.8], seen: low ? undefined : 0, shade: low ? 0.85 : 1 });
    if (h > low) for (let i = 0; i < floors; i++) { const from = low || i ? 0 : 1.6; s[k].bays(skin, f.beams ?? body, wide, low + i * one + from, { size: [undefined, one - from], seen: 0 }); }
  }
  const r = { w, deep, rise, up: h };
  b.roof(cover, f.roof ?? (cover === 'thatch' ? THATCH : TILE), { ...r, shade: f.tone ?? (cover === 'thatch' ? 1 : 1.7) }).gables(h > low ? body : 'stone', r);
  return s;
}
/** Windows along a wall, each at one of `xs`, their sills at y. */
export const lights = (wall: Raise, xs: readonly number[], y: number, high = 4.8, wide = 6) => { for (const x of xs) wall.put('window', 'wood', x, y, 0.3, { size: [wide, high, undefined] }); };
/** Evenly along a wall. */
export const spread = (n: number, wide: number) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * wide);
export function doorway(wall: Raise, x: number, { wide = 5, high = 7.8, up = 1 } = {}) { wall.put('door', 'wood', x, up, 0.3, { size: [wide, high, undefined], shade: 1.15 }).put('steps', 'stone', x, up - 1.2, 0.4, { size: [wide + 0.9, 1.2, 2.6] }); }
export const lamp = (wall: Raise, x: number, y = 6) => { wall.put('lantern', 'metal', x, y, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x, y + 0.15, 1.3, { seen: 1 }); };
/** A chimney through the roof, `z` off the ridge, that ends `over` above it. */
export function chimney(b: Raise, f: Frame, x: number, z: number, over = 5, size = 4.4) {
  const at = f.h + f.rise * (1 - Math.abs(z) / (f.deep / 2)) - 2.5;
  b.put('chimney', 'stone', x, at, z, { size: [size, Math.max(8, Math.min(23, f.h + f.rise + over - at)), undefined], seen: 0, shade: b.between(0.93, 1.05) });
}
