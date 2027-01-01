// How Arafel puts a house together: stone below, brick or timber above, a steep roof, and something that rings.
import type { Mat } from '../../layers/settlements/kits';
import { EAVE, type Plot, type Raise, type Say } from '../format';
import { along, house, lamp, lamps, SIDES, spot, strongDoor, type Main, type Side, type Walls } from '../kandori/build';
import { FIELD, IRON, LINEN, PINE, ROOF, ROSE, SCARLET, SEA, SILVER, SLATE, STONE, WHITE, YELLOW } from './stuffs';

export { book, clad, corners, grayed, line, wagon } from '../kandori/build';
import { book, yardWall as wallRound } from '../kandori/build';
export { along, lamp, lamps, SIDES, spot, strongDoor };
export type { Main, Side, Walls };

export const UNTOLD: Say = { what: 'No book describes an ordinary house in Arafel. This one is our invention.', basis: 'guess', why: 'We built on what its neighbours are told to have: strong walls with few openings as in Shienar and Kandor, and steep roofs for the snow.' };
export const BRICKS: Say = { what: 'Yellow brick.', basis: 'inferred', src: book('TGH', 22), why: 'One fireplace in Tifan’s Well is built of it. We let a country that burns yellow brick build walls and chimneys of it too.' };
export const LIT: Say = { what: 'A lamp burns outside all night.', basis: 'inferred', src: book('Companion', 'Arafel'), why: 'Every street of every village, town and city in the Borderlands must be lit. Where the lamps hang is not told.' };
export const RINGING: Say = { what: 'Small bells under the eaves and at the door.', basis: 'guess', why: 'Arafellin wear bells in their braids, and their capital is named for ten thousand of them. We let their houses ring as well.' };
export const ROSES: Say = { what: 'Roses on the wall, red and white.', basis: 'guess', why: 'They are the sign of the country. That people grow them at home is ours.' };
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };

export const PAINTS: readonly Mat[] = ['wood', 'wood', PINE, SEA, ROSE];
/** How bright a wall or a roof of this material is laid. */
export const tone = (m: Mat): number => (m === STONE ? FIELD : m === YELLOW ? 0.92 : 1);
export const roofTone = (m: Mat): number => (m === SLATE ? ROOF : 1.1);
/** Roses up a wall, over `wide` feet from x. */
export function roses(b: Raise, wall: Raise, x: number, wide: number, high: number) {
  const n = Math.max(1, Math.round(wide / 8)), one = wide / n;
  for (let i = 0; i < n; i++) { const u = x + (i + 0.5) * one - wide / 2, size: [number, number, undefined] = [one, Math.max(5.2, Math.min(15.5, high * b.between(0.72, 1))), undefined]; wall.put('creeper', 'leaf', u, 0, 0.25, { size, shade: 0.85 }).put('rose-blooms', b.rng() < 0.5 ? ROSE : WHITE, u, 0, 0.25, { size, shade: 1.1, seen: 2 }); }
}
/** A flower bed before a wall or in a garden. */
export function bed(b: Raise, x: number, z: number, long = 10, deep = 4, dyes: readonly Mat[] = [ROSE, WHITE], turn = 0) {
  const at = b.from(x, 0, z, turn), size = (h: number): [number, number, number] => [long, h, deep];
  at.put('flower-bed', 'leaf', 0, 0, 0, { size: size(1.7), shade: 0.95, seen: 3 }); dyes.forEach((d, i) => at.from(0, 0, 0, i * Math.PI).put('bed-flowers', d, 0, 0, 0, { size: size(2.3 - 0.25 * i), shade: 1.1, seen: 2 }));
}
export function bush(b: Raise, x: number, z: number, dye: Mat, big = 1) { const turn = x * 1.7 + z; b.put('rose-bush', 'leaf', x, 0, z, { size: [4.6 * big, 4.3 * big, 4.6 * big], turn, shade: 0.9 }).put('bush-blooms', dye, x, 0, z, { size: [5.4 * big, 4.8 * big, 5.4 * big], turn, shade: 1.1, seen: 3 }); }
/** Small bells along a wall. `y` is where they hang from. */
export const chimes = (wall: Raise, x: number, y: number, z: number, wide = 8) => wall.put('chime', SILVER, x, y - 1.9, z, { size: [wide, undefined, undefined], seen: 1.5, shade: 1.1 });
export const doorBell = (wall: Raise, x: number, y = 5.4) => wall.put('door-bell', SILVER, x, y, 0.3, { seen: 1.5, shade: 1.1 });
/** An arch with a bell in it, standing on a ridge that runs along x. `y` is the ridge. */
export function cote(b: Raise, x: number, y: number, mat: Mat, shade: number, big = 1) { b.put('bell-cote', mat, x, y - 1.3, 0, { size: [6.6 * big, 11 * big, 2.6 * big], shade, seen: 0 }).put('hung-bell', SILVER, x, y - 1.3 + 3 * big, 0, { size: [2.6 * big, 3.7 * big, 2.6 * big], seen: 2, shade: 1.1 }); }
/** Where the underside of the eaves is clear of the wall. */
export const over = (deep: number) => (deep * (EAVE - 1)) / 2;
/** Stacks of yellow brick through the ridge. */
export const stacks = (b: Raise, m: Pick<Main, 'w' | 'h' | 'rise'>, at: readonly number[]) => { for (const x of at) b.put('chimney-stack', YELLOW, x * m.w, m.h + m.rise * 0.66, 0, { size: [5.6, m.rise * 0.34 + 7, undefined], turn: Math.PI / 2, seen: 0, shade: 0.9 }); };
/** Openings in rows, each with its shutters. The ground floor has small ones. */
export function windows(walls: Walls, m: Pick<Main, 'w' | 'deep' | 'h' | 'storeys'>, side: Side, n: number, paint: Mat, skip: (floor: number, bay: number) => boolean = () => false) {
  const floor = m.h / m.storeys;
  for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) walls[side].put('window-shuttered', paint, spot(along(side, m), n, i), k * floor + floor * 0.34, 0.45, { size: [Math.min(5.6, (along(side, m) / n) * 0.74), Math.min(4.6, floor * 0.46), undefined] });
}
export const yardWall = (b: Raise, from: readonly [number, number], to: readonly [number, number], high = 8, skin = true) => wallRound(b, from, to, high, STONE, FIELD, skin);
export const ends = (p: Plot): Side[] => [...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
/** The Roses of Arafel on a cloth that hangs down a wall. `y` is its foot. */
export function roseBanner(wall: Raise, x: number, y: number, z: number, big = 1) {
  const s = (w: number, h: number): [number, number, undefined] => [w * big, h * big, undefined];
  wall.put('banner', SCARLET, x, y, z, { size: s(8, 16), seen: 6 }).put('banner-quarters', LINEN, x, y, z + 0.05, { size: s(8, 15), seen: 6 });
  wall.put('roses-red', ROSE, x, y, z + 0.1, { size: s(6.6, 12), seen: 3 }).put('roses-white', WHITE, x, y, z + 0.1, { size: s(6.6, 12), seen: 3, shade: 1.1 });
}
export { house, IRON };
/** Cut stone over a high wall, in large pieces. */
export const broadly = (wall: Raise, wide: number, high: number) => { const n = Math.ceil(high / 30); for (let r = 0; r < n; r++) wall.bays('ashlar-broad', STONE, wide, (r * high) / n, { size: [undefined, high / n], seen: 0, shade: FIELD }); };
