// How Bandar Eban puts a house together: one square box, a ridge at every floor, a flat roof to walk on, and its banners.
import type { Mat } from '../../layers/settlements/kits';
import type { Plot, Raise, Say } from '../format';
import { DARK, WOOD } from './mats';

export type Sides = ReturnType<Raise['walls']>;
export const book = (...at: [string, number | string][]) => at.map(([b, ch]) => ({ book: b, ch }));
export const SQUARE: Say = { what: 'The houses are wooden and perfectly square, with ridges to set the floors apart, so that each looks like a child’s blocks in a pile.', basis: 'book', src: book(['TGS', 29], ['TGS', 31]) };
export const FLAT: Say = { what: 'A low wall runs round the flat roof.', basis: 'inferred', src: book(['TGS', 29]), why: 'Aiel camp on several roofs beside the mansion, and a block has a flat top.' };
export const WALK: Say = { what: 'A long boardwalk before the door, because the streets are mud.', basis: 'book', src: book(['TGS', 29], ['TGS', 31]) };
export const BANNERS: Say = { what: 'A bright banner flies over the roof or hangs on the wall. A matching one runs down the side, with lettering that names the owner.', basis: 'book', src: book(['TGS', 29]) };
export const OURS: Say = { what: 'Sizes, the carved shutters, and what each banner shows.', basis: 'guess', why: 'The books give none of these.' };

const LEDGE = 1.9;
/** Which walls of a house in a row stand free. */
export const open = (p: Pick<Plot, 'place'>) => ({ left: p.place === 'alone' || p.place === 'left', right: p.place === 'alone' || p.place === 'right' });
export function free(p: Plot, s: Sides): [Raise, number][] { const o = open(p); return [[s.front, p.w], [s.back, p.w], ...(o.left ? [[s.left, p.deep] as [Raise, number]] : []), ...(o.right ? [[s.right, p.deep] as [Raise, number]] : [])]; }

/** Bays as wide as the part allows, for great walls: fewer and longer. */
export function broadly(wall: Raise, part: string, mat: Mat, long: number, y: number, { size, z = 0, most = 1.75, ...how }: Omit<NonNullable<Parameters<Raise['bays']>[4]>, 'size'> & { size?: readonly [undefined, number?, number?]; most?: number } = {}) {
  const n = Math.max(1, Math.ceil(long / (wall.sizeOf(part)[0] * most))), one = long / n;
  for (let i = 0; i < n; i++) wall.put(part, mat, (i + 0.5) * one - long / 2, y, z, { ...how, size: [one, size?.[1], size?.[2]] });
}
const bayed = (wall: Raise, ...a: [string, Mat, number, number, Parameters<typeof broadly>[5]]) => { wall.bays(...a); };
/** A ridge along every free wall at one height. */
export function ridges(p: Plot, s: Sides, y: number, mat: Mat, shade = 1, broad = false) {
  const run = broad ? broadly : bayed;
  const o = open(p), l = o.left ? LEDGE : 0, r = o.right ? LEDGE : 0;
  // On the front, left is the left as one faces it. On the back it is the other way round.
  run(s.front.from((r - l) / 2, 0, 0), 'ridge', mat, p.w + l + r, y, { seen: 0, shade });
  run(s.back.from((l - r) / 2, 0, 0), 'ridge', mat, p.w + l + r, y, { seen: 0, shade });
  if (o.left) run(s.left, 'ridge', mat, p.deep, y, { seen: 0, shade });
  if (o.right) run(s.right, 'ridge', mat, p.deep, y, { seen: 0, shade });
}
export interface Skin { /** Brightness of the boards. */ shade?: number; trim?: Mat; /** Leaves the front for another facing. */ bareFront?: boolean; roofShade?: number; /** For a great house: boards and ridges in fewer, longer lengths. */ broad?: boolean }
/** The box with its boards, ridges and roof. */
export function shell(b: Raise, p: Plot, { shade = 1, trim = p.body, bareFront = false, roofShade = 0.85, broad = false }: Skin = {}): Sides {
  const run = broad ? broadly : bayed, s = b.walls(p.w, p.deep), one = p.h / p.storeys, o = open(p);
  b.put('block', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade });
  for (const [side, wide] of free(p, s)) for (let k = 0; k < p.storeys; k++) if (!(bareFront && side === s.front)) run(side, 'lap', p.body, wide, k * one, { size: [undefined, one], seen: 0, shade });
  for (const [side, wide, l, r] of [[s.front, p.w, o.left, o.right], [s.back, p.w, o.right, o.left], [s.left, p.deep, o.left, o.left], [s.right, p.deep, o.right, o.right]] as const)
    for (const [e, there] of [[-1, l], [1, r]] as const) if (there) side.put('edge', trim, e * (wide / 2 - 0.5), 0, 0, { size: [undefined, p.h, undefined], seen: 2, shade });
  for (let k = 1; k <= p.storeys; k++) ridges(p, s, k * one - 1.2, trim, shade, broad);
  for (const [side, wide] of free(p, s)) run(side, 'rim', trim, wide, p.h, { seen: 0, shade });
  const n = Math.ceil(p.w / 60), m = Math.ceil(p.deep / 60);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) b.put('deck', p.roof, ((i + 0.5) / n - 0.5) * p.w, p.h, ((j + 0.5) / m - 0.5) * p.deep, { size: [(p.w - 0.4) / n, undefined, (p.deep - 0.4) / m], seen: 0, shade: roofShade });
  return s;
}
/** Boards along the front, and a little past each free end, towards the neighbour's. */
export function boardwalk(p: Plot, s: Sides, mat: Mat = WOOD, past = 6, shade = 1.25) { const o = open(p), l = o.left ? past : 0, r = o.right ? past : 0; s.front.from((r - l) / 2, 0, 0).bays('walk-boards', mat, p.w + l + r, 0, { shade, seen: 3 }); }

/** Where the windows of floor k stand: clear of the ridges above and below. */
export const clear = (p: Plot, k: number) => { const one = p.h / p.storeys, low = k ? k * one + 1.4 : 1.1; return { low, high: (k + 1) * one - 1.2 - low }; };
/** Rows of windows on one wall, but where `skip` says no. */
export function windows(p: Plot, side: Raise, wide: number, n: number, mat: Mat, skip: (floor: number, i: number) => boolean = () => false, shade = 1) {
  for (let k = 0; k < p.storeys; k++) { const { low, high } = clear(p, k), tall = Math.min(6.6, high - 0.9 - (k ? 0 : 1)); for (let i = 0; i < n; i++) if (!skip(k, i)) side.put('window', mat, ((i + 0.5) / n - 0.5) * wide * 0.96, low + (high - tall) * (k ? 0.45 : 0.75), 0.2, { size: [Math.min(6, (wide / n) * 0.9), tall, undefined], shade }); }
}
/** A balcony before a window one can walk through, on floor k. */
export function balcony(p: Plot, side: Raise, x: number, k: number, wide: number, rail: Mat, frame: Mat, shade = 1) {
  const { low, high } = clear(p, k);
  side.put('window-door', frame, x, low - 0.05, 0.2, { size: [Math.min(6, wide * 0.55), Math.min(high, 9.5), undefined], shade });
  side.put('balcony', rail, x, low - 2.2, 0, { size: [wide, undefined, undefined], seen: 4, shade });
}
export interface Cloth { cloth: Mat; ink: Mat; mark: string; light?: number }
/** A banner down a wall, with its picture and its letters. `y` is its foot. */
export function hang(wall: Raise, x: number, y: number, tall: number, { cloth, ink, mark, light = 1 }: Cloth, wide = 6, z = 2) {
  const k = tall / 16, big = Math.min((wide / 6) * 4, 4.6 * k * 1.3), size = [wide, tall, undefined] as const;
  wall.put('hanging', cloth, x, y, z, { size, seen: 5, shade: light }).put('lettering', ink, x, y, z, { size, seen: 3 });
  wall.put(mark, ink, x, y + 12.3 * k - big / 2, z + 0.48, { size: [big, big, undefined], seen: 2.5 });
}
/** A banner on a mast, out on the wind. */
export function fly(b: Raise, x: number, y: number, z: number, { cloth, light = 1 }: Pick<Cloth, 'cloth' | 'light'>, { tall = 22, long = 14, turn = 0.55, bars }: { tall?: number; long?: number; turn?: number; bars?: Mat } = {}) {
  const k = long / 14, size = [long, 7 * k, undefined] as const, at = b.from(x, y + tall - 7.4 * k, z, turn);
  b.put('mast', WOOD, x, y, z, { size: [0.8 * Math.max(1, tall / 30), tall, 0.8 * Math.max(1, tall / 30)], seen: 7 });
  at.put(bars ? 'flag-field' : 'flag', cloth, long / 2, 0, 0, { size, seen: 7, shade: light });
  if (bars) at.put('flag-bars', bars, long / 2, 0, 0, { size, seen: 7 });
}
export const lamp = (wall: Raise, x: number, y: number, z = 0.2) => { wall.put('lantern', DARK, x, y, z).put('lamplight', 'glow', x, y + 0.14, z + 1, { seen: 1 }); };
/** A box of a named building, as a plot that stands alone. */
export const box = (w: number, deep: number, h: number, storeys: number, body: Mat, roof: Mat = 'wood'): Plot => ({ w, deep, h, storeys, rise: 0, place: 'alone', body, roof });
