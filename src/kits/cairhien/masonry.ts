// How the larger buildings of Cairhien go up: blocks faced with bays, towers of storeys each narrower than the last, and
// square houses of some size. Every number is feet.
import { DARK, PAVING, SLATE, type Mat } from '../../layers/settlements/kits';
import type { How, Plot, Raise, Say } from '../format';
import { stonework } from './houses';

export const SIDES = ['front', 'back', 'left', 'right'] as const;
export type Side = (typeof SIDES)[number];

/** Fills a length with as few bays as may be, each no longer than `most`. */
export function lay(wall: Raise, part: string, mat: Mat, long: number, y: number, most: number, { size, ...how }: How = {}) {
  const n = Math.ceil(long / most - 0.01);
  for (let i = 0; i < n; i++) wall.put(part, mat, ((i + 0.5) / n - 0.5) * long, y, 0, { seen: 0, ...how, size: [long / n, size?.[1], size?.[2]] });
}
/** A tower of square storeys, each `less` times as wide as the one below it, under a stepped crown. */
export function stepped(b: Raise, x: number, y: number, z: number, w: number, storeys: readonly number[], mat: Mat = DARK, less = 0.76) {
  for (const h of storeys) { b.put('tier', mat, x, y, z, { size: [w, h, w], seen: 0 }); y += h; w *= less; }
  b.put('crown-tier', mat, x, y, z, { size: [w, w / 2, w], seen: 0 });
}
/** A block whose chosen sides are faced with lengths of palace wall. */
export function pile(b: Raise, w: number, h: number, d: number, sides: readonly Side[] = SIDES) {
  const mat = DARK;
  b.put('block', mat, 0, 0, 0, { size: [w, h * 0.95, d], seen: 0, shade: 0.92 });
  const walls = b.walls(w, d);
  for (const k of sides) lay(walls[k], 'palace-bay', mat, k === 'front' || k === 'back' ? w : d, 0, 100, { size: [undefined, h] });
  return walls;
}
/** Ground raised on walls of great stones, and paved. Put what stands on it in the frame this returns. */
export function raised(b: Raise, w: number, h: number, d: number, sides: readonly Side[] = SIDES): Raise {
  const mat = 'stone';
  b.put('terrace', mat, 0, 0, 0, { size: [w, h, d], seen: 0 }).put('strip', PAVING, 0, h, 0, { size: [w - 3, 0.1, d - 3], seen: 0 });
  const walls = b.walls(w, d);
  for (const k of sides) { const long = k === 'front' || k === 'back' ? w : d; if (h < 7.4) lay(walls[k], 'footing', mat, long, 0, 17, { size: [undefined, h + 0.3, 1.6] }); else lay(walls[k], 'terrace-face', mat, long, 0, 95, { size: [undefined, h + 0.15] }); }
  const out = h < 7.4 ? 3.6 : 5.9; // a post on each corner, where the faces end
  for (const x of [-1, 1]) for (const z of [-1, 1]) if (sides.includes(x < 0 ? 'left' : 'right') && sides.includes(z < 0 ? 'back' : 'front')) b.put('box', mat, (x * w) / 2, -1, (z * d) / 2, { size: [out, h + 1.9, out], seen: 0, shade: 1.03 });
  return b.from(0, h, 0);
}

export interface Mansion {
  w: number; deep: number; storeys: number; floor: number; body?: Mat;
  /** How much the hip roof rises. Flat behind a rail if not given. */
  rise?: number;
  /** Windows along the front and along a side, always in line. The middle one of the front, or the `door`-th, is the door's. */
  along: number; side: number; door?: number;
  /** How high the front door stands over the street. */
  stoop?: number;
  /** How wide the front doorway is over its jambs. 8.6 if not given. */
  doorway?: number;
  /** Which windows of the front are balconies, as [storey, number]. */
  balconies?: readonly (readonly [number, number])[];
  /** Windows of the front to leave out, where something else hangs: [storey, number]. */
  blind?: readonly (readonly [number, number])[];
  chimneys?: readonly (readonly [number, number])[];
}
/** A square stone house of any size, with the walls of an ordinary one and more windows. */
export function mansion(b: Raise, { w, deep, storeys, floor, body = 'stone', rise, along, side, door = Math.floor(along / 2), stoop = 0, doorway = 8.6, balconies = [], blind = [], chimneys = [] }: Mansion) {
  const h = storeys * floor, plot: Plot = { w, deep, storeys, h, rise: rise ?? 0, place: 'alone', body, roof: SLATE };
  b.put('block', body, 0, 0, 0, { size: [w, h, deep], seen: 0 });
  const walls = stonework(b, plot), tall = Math.min(8.6, floor - 3);
  if (rise) b.hip(w > 43 ? 'slate-great-hip' : 'slate-hip', SLATE, { w, deep, rise, up: h });
  else for (const k of SIDES) walls[k].bays('parapet', body, k === 'front' || k === 'back' ? w : deep, h, { seen: 2.5 });
  for (const k of SIDES) {
    const long = k === 'front' || k === 'back', wide = long ? w : deep, n = long ? along : side;
    for (let s = 0; s < storeys; s++) for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * wide * 0.95, y = s * floor;
      if (k === 'front' && s === 0 && i === door) {
        walls.front.put('doorway', 'stone', x, stoop || 0.3, 0.3, { size: [doorway, Math.min(12.4, floor + 1.5 - stoop), undefined], seen: 4 }).put('door', 'wood', x, stoop || 0.3, 0.3, { size: [doorway * 0.57, Math.min(12.4, floor + 1.5 - stoop) * 0.755, undefined], seen: 4 });
        if (stoop) walls.front.put('steps-broad', 'stone', x, 0, 0.2, { size: [20, stoop, stoop * 2.3], seen: 0 }); else walls.front.put('steps', 'stone', x, -0.5, 0.35, { size: [6.6, 1, undefined] });
      } else if (k === 'front' && balconies.some(([a, c]) => a === s && c === i)) walls.front.put('balcony', body, x, y - 2.4, 0.25, { size: [Math.min(13, wide / n - 0.8), 12.6, 4.4], seen: 4 });
      else if (!(k === 'front' && blind.some(([a, c]) => a === s && c === i)) && !(k === 'front' && s === 0 && stoop && Math.abs(x) < 12)) walls[k].put('window', 'stone', x, y + 2.2 + (s ? 0 : stoop * 0.5), 0.22, { size: [4, tall - (s ? 0 : stoop * 0.2), undefined], seen: 3 });
    }
  }
  for (const [x, z] of chimneys) b.put('chimney', 'stone', x, h + (rise ? rise * 0.1 : 0), z, { size: [4.2, rise ? rise * 0.9 + 6 : 9, 4.2], seen: 0 });
  return walls;
}
/** Square beds in rows with paths between, and a clipped tree at each corner of the whole. */
export function beds(b: Raise, nx: number, nz: number, size: number, path: number, trees = true) {
  const step = size + path;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.put('square-bed', 'leaf', (i - (nx - 1) / 2) * step, 0, (j - (nz - 1) / 2) * step, { size: [size, 2.2, size], seen: 6, shade: 0.9 });
  if (trees) for (const x of [-1, 1]) for (const z of [-1, 1]) tree(b, x * ((nx * step) / 2 + 2), z * ((nz * step) / 2 + 2));
}
export function tree(b: Raise, x: number, z: number, big = 10) { b.put('trunk', 'trunk', x, 0, z, { size: [1.4, big * 0.6, 1.4], seen: 4 }).put('square-tree', 'leaf', x, big * 0.5, z, { size: [big, big, big], seen: 8 }); }

export const say = (what: string, book: string, ch: number | string): Say => ({ what, basis: 'book', src: [{ book, ch }] });
