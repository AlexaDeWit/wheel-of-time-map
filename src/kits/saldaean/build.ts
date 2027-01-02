// How Saldaea puts a house together: dark walls that could hold for a while, little windows, slate. Most of the work is done by
// what Kandor's masons use, in a darker stone.
import type { Mat } from '../../layers/settlements/kits';
import { EAVE, type Plot, type Raise, type Say } from '../format';
import { along, house, lamp, lamps, SIDES, spot, strongDoor, type Main, type Side, type Walls } from '../kandori/build';
import { DIM, ROOF, SLATE, STONE, TRIM } from './stuffs';

export { book, clad, corners, grayed, hang, line, unsigned, wagon, yardGate } from '../kandori/build';
import { book, yardWall as wallRound } from '../kandori/build';
export { along, lamp, lamps, SIDES, spot };
export type { Main, Side, Walls };

export const KEEPLIKE: Say = { what: 'Straight walls and a square plan, like a small keep, with small windows and a sturdy door.', basis: 'book', src: book('ToM', 24) };
export const SLATED: Say = { what: 'Every roof is slate, and there is no thatch anywhere. The law allows little wood in a building, so that the city can’t burn down.', basis: 'book', src: book('ToM', 24, ['ToM', 28]) };
export const DARKSTONE: Say = { what: 'The stone is dark.', basis: 'book', src: book('ToM', 24) };
export const SHOOTING: Say = { what: 'Shutters, and balconies that bowmen can shoot from over the street.', basis: 'book', src: book('ToM', 28) };
export const LIT: Say = { what: 'Lamps burn along every street all night.', basis: 'book', src: book('Companion', 'Arafel') };
export const LIKE_MARADON: Say = { what: 'The stone is dark, the roofs are slate and the windows small, as in Maradon.', basis: 'inferred', src: book('ToM', 24), why: 'The book says that Maradon looks like most cities of the Borderlands. Smaller towns here are not described.' };
export const TURRETS: Say = { what: 'Round turrets grow from the corners, the walls slope at the foot, and there are arrow slits below.', basis: 'guess', why: 'The book says only that the houses look like keeps. These are what would make them so.' };
export const HORSES: Say = { what: 'Beside the door are a horse post and a block to mount from.', basis: 'guess', why: 'No people rides more than the Saldaeans. The books never show their doorsteps.' };
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };

/** A house of dark stone under slate. Its foot slopes, but not under `doors`: each x and half the width it needs. */
export function keep(b: Raise, m: Omit<Main, 'body' | 'roof'> & Partial<Pick<Main, 'body' | 'roof'>>, sides: readonly Side[] = SIDES, place?: Plot['place'], foot: Partial<Record<Side, readonly (readonly [x: number, half: number])[]>> = {}): { walls: Walls; m: Main } {
  const full: Main = { body: STONE, roof: SLATE, shade: DIM, ...m }, walls = house(b, full, sides, place);
  for (const k of sides) footed(walls[k], along(k, m), foot[k] ?? [], full.body, full.shade);
  return { walls, m: full };
}
/** The sloped foot of a wall, left out where a door is. */
export function footed(wall: Raise, wide: number, doors: readonly (readonly [number, number])[], mat: Mat = STONE, shade = DIM) {
  let from = -wide / 2;
  for (const [x, half] of [...[...doors].sort((a, b) => a[0] - b[0]), [wide / 2 + 9, 9] as const]) {
    const to = Math.min(wide / 2, x - half), long = to - from;
    if (long > 5.4) wall.from((from + to) / 2, 0, 0).bays('talus', mat, long, 0, { shade: shade * 1.12, seen: 4 });
    from = Math.max(from, x + half);
  }
}
/** Rows of openings: slits on the ground floor, and little shuttered windows over them. */
export function openings(walls: Walls, m: Main, side: Side, n: number, { skip = () => false, paint = 'wood', shade = 0.95, slits = 1 }: { skip?: (floor: number, bay: number) => boolean; paint?: Mat; shade?: number; slits?: number } = {}) {
  const floor = m.h / m.storeys;
  for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) {
    const x = spot(along(side, m), n, i);
    if (k < slits) walls[side].put('arrowslit', m.body, x, 4.3, 0.15, { size: [undefined, Math.max(4.7, Math.min(5.4, floor - 5)), undefined], shade: TRIM });
    else walls[side].put('window-shuttered', paint, x, k * floor + floor * 0.3, 0.22, { size: [Math.min(5.4, (along(side, m) / n) * 0.72), Math.min(4.6, floor * 0.45), undefined], shade });
  }
}
/** The one way in: planks and iron, in a frame of paler stone. */
export function wayIn(wall: Raise, x: number, { wide = 4.8, high = 7.8, shade = 1 } = {}) { strongDoor(wall, x, { wide, high, shade, stone: STONE, bright: TRIM }); }
/** A round turret on a corner of a house. `up` is where its shaft ends, at the top of the walls or a little over them. */
export function turret(b: Raise, x: number, z: number, up: number, { big = 1, roof = SLATE, shade = ROOF, stone = DIM }: { big?: number; roof?: Mat; shade?: number; stone?: number } = {}) {
  b.put('turret', STONE, x, up - 20 * big, z, { size: [8.6 * big, 20 * big, 8.6 * big], seen: 6, shade: stone * 1.1 }).put('turret-cap', roof, x, up - 0.1, z, { size: [10.4 * big, 16.4 * big, 10.4 * big], seen: 6, shade });
}
/** Stacks through the ridge, in the house's own stone. */
export const stacks = (b: Raise, m: Pick<Main, 'w' | 'h' | 'rise'>, at: readonly number[], shade = DIM) => { for (const x of at) b.put('chimney-stack', STONE, x * m.w, m.h + m.rise * 0.66, 0, { size: [6, m.rise * 0.34 + 7, undefined], turn: Math.PI / 2, seen: 0, shade: shade * 1.1 }); };
export const horsePost = (b: Raise, x: number, z: number, shade = 0.9) => b.put('horse-post', 'wood', x, 0, z, { shade });
export const mount = (wall: Raise, x: number, z = 3.4) => wall.put('mounting-block', STONE, x, 0, z, { turn: Math.PI / 2, shade: TRIM });
/** Horses of several colours, all lightly built. */
const COATS: readonly (readonly [Mat, number])[] = [['wood', 0.75], ['wood', 1.05], ['wood', 0.5], [STONE, 0.9], [STONE, 0.3]];
export const horse = (b: Raise, x: number, z: number, turn: number, coat = 0) => { const [mat, shade] = COATS[coat % COATS.length]; b.put('beast-horse', mat, x, 0, z, { turn, shade, seen: 5 }); };
/** Ropes of ice peppers on a wall. */
export const peppers = (wall: Raise, x: number, y: number, wide = 7) => wall.put('box', 'wood', x, y + 5.9, 0.3, { size: [wide + 0.8, 0.22, 0.25], seen: 3 }).put('peppers', 'whitestone', x, y, 0.15, { size: [wide, undefined, undefined], shade: 1.1, seen: 3 });
/** A wall round a yard, of the same dark stone. Seen from outside, it runs from a to b. */
export const yardWall = (b: Raise, from: readonly [number, number], to: readonly [number, number], high = 10, skin = true) => wallRound(b, from, to, high, STONE, DIM, skin);
/** How far its roof reaches out over a wall. */
export const over = (deep: number) => (deep * (EAVE - 1)) / 2;
