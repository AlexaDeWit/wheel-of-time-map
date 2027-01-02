// A white building of Ebou Dar from a few numbers: the inns, taverns and farmhouses that the books name but hardly describe.
import type { Mat } from '../../layers/settlements/kits';
import type { Raise, Say } from '../format';
import { paved } from './houses';
import { BRICK, PLASTER } from './stuffs';

export interface White {
  w: number; d: number; floors: number;
  /** Height of the ground floor, and of each above it. */
  low?: number; up?: number;
  /** Where the front door is, and whether the common room has screened windows, shuttered ones, or open arches for a shop. */
  door?: number; front?: 'screen' | 'window' | 'opening';
  /** Balconies: floor and place along the front. */
  balconies?: readonly (readonly [floor: number, x: number])[];
  /** Sides that touch a neighbour, and have no windows. */
  joined?: readonly ('left' | 'right' | 'back')[];
  roof?: Mat; tiles?: number;
  /** Brightness of its plaster, and how many patches have come off. */
  dull?: number; peels?: number;
  /** How far apart its upper windows are. */
  pace?: number; courses?: boolean;
}
const TALL = 8;
/** Returns its four walls and how high the roof is. */
export function white(b: Raise, { w, d, floors, low = 12, up = 10.4, door = 0, front = 'window', balconies = [], joined = [], roof = PLASTER, tiles = 0.9, dull = 1, peels = 0, pace = 9.5, courses = true }: White) {
  const s = b.walls(w, d), h = low + up * (floors - 1), rows = (wide: number, gap: number) => { const n = Math.max(1, Math.round((wide - 2) / gap)); return Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * (wide - 2)); };
  b.put('block', PLASTER, 0, 0, 0, { size: [w, h, d], seen: 0, shade: dull });
  paved(b, roof, w - 0.6, d - 0.6, h, tiles);
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const wide = k === 'front' || k === 'back' ? w : d, shut = k !== 'front' && joined.includes(k);
    s[k].bays('parapet', PLASTER, wide, h, { z: -1.1, size: [undefined, 3, undefined], seen: 0, shade: dull });
    if (shut) continue;
    for (let f = 1; f < floors; f++) {
      const y = low + up * (f - 1);
      if (courses) s[k].bays('course', PLASTER, wide, y - 0.5, { seen: 1.1, shade: dull });
      for (const x of rows(wide, k === 'front' ? pace : pace * 1.35)) {
        const fine = k === 'front' && balconies.some(([at, where]) => at === f && Math.abs(where - x) < pace / 2);
        s[k].put('window', PLASTER, x, y + (fine ? 0.2 : 1.6), 0.1, { size: [k === 'front' ? 4.5 : 4.1, Math.min(TALL, up * (fine ? 0.82 : k === 'front' ? 0.72 : 0.64)), undefined] });
        if (fine) s[k].put('balcony', PLASTER, x, y - 1.3, 0.05, { size: [Math.min(9, pace + 0.5), Math.min(10.5, up), undefined] });
      }
    }
    // The ground floor: a door, and what the common room or the shop opens with.
    const at = k === 'front' ? door : k === 'back' ? w * 0.2 : NaN, one = front === 'window' || k !== 'front' ? pace * (k === 'front' ? 1 : 1.35) : pace * 1.2, tall = Math.min(low - 2.6, front === 'window' ? 7.8 : 9.4);
    if (!Number.isNaN(at)) s[k].put('door', 'wood', at, 0.1, 0.1, { size: [k === 'front' ? 5.2 : 4.4, Math.min(k === 'front' ? 9.4 : 8, low - 1), undefined], shade: b.between(0.95, 1.25) });
    if (k === 'front') s[k].put('steps', PLASTER, at, -0.9, 0.2, { size: [5.4, undefined, 2], shade: 0.9 });
    for (const x of rows(wide, one)) {
      if (Math.abs(x - at) < (front === 'window' || k !== 'front' ? 5 : 7)) continue;
      if (k !== 'front' || front === 'window') s[k].put('window', 'wood', x, 2.2, 0.1, { size: [4.3, tall * (k === 'front' ? 1 : 0.85), undefined], shade: 1.3 });
      else if (front === 'screen') s[k].put('screen', 'wood', x, 1.8, 0.1, { size: [8, tall, undefined], shade: 1.4 });
      else s[k].put('opening', PLASTER, x, 0, 0.1, { size: [8.6, Math.min(10, low - 1.6), undefined] });
    }
  }
  const sides = (['front', 'left', 'right', 'back'] as const).filter((k) => k === 'front' || !joined.includes(k));
  for (let i = 0; i < peels; i++) { // towards the corners, where the weather gets in, and under what hangs on the wall
    const k = sides[i % sides.length], wide = k === 'front' || k === 'back' ? w : d, one = Math.min(b.between(9, 13), Math.max(9, wide * 0.5));
    s[k].put('peel', BRICK, (i % 3 ? 1 : -1) * (wide / 2 - one * 0.52), b.between(-1, Math.max(0, h - 10)), -0.06 + (i % 3) * 0.015, { size: [one, b.between(8.5, 10.5), undefined], shade: 0.92 });
  }
  b.put('hatch', 'wood', w * 0.24, h + 0.2, -d * 0.18);
  return { ...s, h };
}

export const PLASTERED: Say = { what: 'The plaster is white, like the rest of the city’s.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }, { book: 'WH', ch: 16 }] };
export const FLAT: Say = { what: 'A low wall runs round the flat roof. The windows are arched and have louvered shutters, and the door is arched too.', basis: 'inferred', src: [{ book: 'LoC', ch: 13 }, { book: 'ACoS', ch: 14 }, { book: 'ACoS', ch: 30 }], why: 'Told of the city’s houses and of another inn, not of this one.' };
export const SIZES: Say = { what: 'All sizes, and what stands round it.', basis: 'guess', why: 'The books give no measures.' };
