// How Kandor puts a house and an inn together: stone under glazed tile, strong doors, a lamp on every wall.
import { along, clad, corners, dormer, lamp, line, SIDES, type Box, type Side, type Walls } from '../andor/shell';
import { EAVE, SAG, signs, type Placed, type Raise, type Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { GRAY, GREEN, GROUND, RED, SLATE, STONE, tone } from './stuffs';

export const book = (b: string, ch: number | string, ...more: [string, number | string][]) => [[b, ch], ...more].map(([book, ch]) => ({ book: String(book), ch }));
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };
export const LAMPS: Say = { what: 'Lamps burn high on its walls all night, as on every building of a city in Kandor.', basis: 'book', src: book('NS', 15, ['NS', 19]) };
export const TILES: Say = { what: 'A band of coloured tile runs under the upper windows, and the doors and shutters are bright with paint.', basis: 'guess', why: 'Great houses here are tiled all over and everyone wears bright embroidery. A plain house would have a little of both.' };
export const unsigned = (what: string): Say => ({ what, basis: 'guess', why: 'The books never describe this sign, so the picture is ours and comes from the name.' });
export type Shows = Parameters<typeof signs>[3];

export interface Main extends Box { storeys: number; rise: number; body: Mat; /** Brightness of its stone. */ shade?: number; roof: Mat; /** Lozenges on the roof. */ figure?: Mat; /** The band under the top floor's windows, and what is on it. */ tiles?: readonly [Mat, Mat]; /** Where that band is, if not in front and behind. */ tiledOn?: readonly Side[]; great?: boolean; skin?: 'ashlar' | 'brick'; as?: true }
const cover = (m: Main) => (m.roof === SLATE ? 'slates' : m.great ? 'tiles-great' : 'tiles');
/** Lays lozenges over a pitched roof that is already there. */
export function lozenges(b: Raise, { w, deep, rise, h }: Pick<Main, 'w' | 'deep' | 'rise' | 'h'>, mat: Mat) { b.bays('roof-figure', mat, w, h - SAG * rise, { size: [undefined, rise * (1 + SAG), deep * EAVE], seen: 7, shade: tone(mat) }); }
/** Walls of cut stone or brick under a tile or slate roof, its ridge along the front. */
export function house(b: Raise, m: Main, sides: readonly Side[] = SIDES, place?: 'alone' | 'left' | 'middle' | 'right'): Walls {
  const walls = b.walls(m.w, m.deep), shade = m.shade ?? 1, as = m.as && 'roof';
  b.put('body', m.body, 0, 0, 0, { size: [m.w, m.h, m.deep], seen: 0, shade, as: m.as && 'walls' }).roof(cover(m), m.roof, { ...m, up: m.h, shade: tone(m.roof), as, place }).gables(m.body, { ...m, up: m.h, shade, as });
  if (m.skin !== 'brick' && !m.as && m.h > 24) broad(walls, m, m.body, shade, sides); else clad(walls, m, m.skin ?? 'ashlar', m.body, sides, shade);
  if (m.figure) lozenges(b, m, m.figure);
  if (m.tiles) frieze(walls, m, m.tiles, m.tiledOn ?? ['front', 'back'], m.h - m.h / m.storeys - 0.7);
  return walls;
}
/** Cut stone over high walls, in large pieces. */
export function broad(walls: Walls, m: Box, mat: Mat, shade: number, sides: readonly Side[]) { const n = Math.ceil(m.h / 30), one = m.h / n; for (const k of sides) for (let r = 0; r < n; r++) walls[k].bays('ashlar-broad', mat, along(k, m), r * one, { size: [undefined, one], seen: 0, shade }); }
/** A band of tiles in two colours round a house. */
export function frieze(walls: Walls, m: Pick<Main, 'w' | 'deep' | 'h'>, [ground, figure]: readonly [Mat, Mat], sides: readonly Side[], y: number) {
  for (const k of sides) { walls[k].bays('tile-band', ground, along(k, m), y, { z: 0.25, seen: 5, shade: tone(ground) }); walls[k].bays('tile-band-figure', figure, along(k, m), y, { z: 0.25, seen: 3, shade: tone(figure) }); }
}
export const spot = (wide: number, n: number, i: number) => ((i + 0.5) / n - 0.5) * wide * 0.96;
/** Rows of shuttered windows, one to each bay, but for what `skip` leaves out. With `slits`, the ground floor has those. */
export function rows(walls: Walls, m: Main, side: Side, n: number, paint: Mat, shade = 1, { skip = () => false, slits = false }: { skip?: (floor: number, bay: number) => boolean; slits?: boolean } = {}) {
  const floor = m.h / m.storeys;
  for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) {
    const x = spot(along(side, m), n, i), high = Math.min(4.9, floor * 0.47);
    if (slits && !k) walls[side].put('arrowslit', m.body, x, 2.2, 0.2, { size: [undefined, Math.min(6.4, floor - 3.6), undefined], shade: (m.shade ?? 1) * 1.05 });
    else walls[side].put('window', paint, x, k * floor + floor * 0.27, 0.25, { size: [Math.min(5.8, (along(side, m) / n) * 0.8), high, undefined], shade });
  }
}
/** Stacks of the house's own stone, through the ridge. */
export const chimneys = (b: Raise, m: Main, at: readonly number[]) => { for (const x of at) b.put('chimney-stack', m.skin === 'brick' ? m.body : STONE, x * m.w, m.h + m.rise * 0.66, 0, { size: [undefined, m.rise * 0.34 + 7, undefined], turn: Math.PI / 2, seen: 0, shade: GRAY * 1.05 }); };
/** The heavy door of a house that may have to hold: planks and iron, two steps up. */
export function strongDoor(wall: Raise, x: number, { wide = 5.4, high = 8.6, shade = 1.1, stone = STONE, bright = GRAY * 1.15 }: { wide?: number; high?: number; shade?: number; stone?: Mat; bright?: number } = {}) {
  wall.put('box', stone, x, high + 0.5, 0.4, { size: [wide + 2, 1.2, 0.9], shade: bright, seen: 3 }).put('door-strapped', 'wood', x, 0.6, 0.25, { size: [wide, high, undefined], shade }).put('steps', stone, x, -0.4, 0.3, { size: [Math.min(6.7, wide + 0.9), 1.1, 2.6], shade: bright });
}
/** Lamps high on a wall, where no one can put them out. */
export const lamps = (wall: Raise, at: readonly number[], y: number) => { for (const x of at) lamp(wall, x, y); };

/** A stable with a loft. Its doors look along +z. */
export function stable(b: Raise, m: Pick<Main, 'w' | 'deep' | 'rise' | 'body' | 'shade' | 'roof' | 'great'>, doors: readonly number[]): Walls {
  const full: Main = { ...m, h: 12, storeys: 1 }, walls = house(b, full, ['front', 'left', 'right']), n = Math.round(m.w / 11);
  for (const x of doors) walls.front.put('barn-door', 'wood', x * m.w, 0, 0.3, { size: [9, 9.4, undefined], shade: 1.1 });
  for (let i = 0; i < n; i++) { const x = spot(m.w, n, i); if (doors.every((d) => Math.abs(d * m.w - x) > 6.6)) walls.front.put('window-small', 'wood', x, 5.6, 0.3, { shade: 1.1 }); }
  for (const k of ['left', 'right'] as const) walls[k].put('barn-door', 'wood', 0, 11.6, 0.1, { size: [7.8, 7.5, undefined], shade: 0.95 });
  lamps(walls.front, [(doors[0] * m.w + (doors[1] ?? doors[0] + 0.3) * m.w) / 2], 7.4);
  return walls;
}
/** A wall round a yard, from a to b, high enough to keep a Trolloc busy. */
export function yardWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 10, mat: Mat = STONE, shade = GRAY, skin = true) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', mat, 0, 0, 0, { size: [long, high, 2], seen: 0, shade: shade * 0.95 });
  for (const turn of skin ? [0, Math.PI] : []) at.from(0, 0, 0, turn).bays(high > 10.6 ? 'ashlar-high' : 'ashlar', mat, long, 0, { size: [undefined, high, undefined], seen: 0, z: 1, shade: shade * 0.95 });
  at.put('box', mat, 0, high, 0, { size: [long + 0.3, 0.6, 2.7], shade: shade * 1.1, seen: 3 });
}
/** The way in for wagons, in a wall that faces +z: an arch under a little tiled roof. */
export function yardGate(b: Raise, x: number, z: number, mat: Mat, shade: number, roof: Mat) {
  const at = b.from(x, 0, z);
  at.put('block', mat, 0, 0, 0, { size: [18, 17, 3], seen: 0, shade });
  for (const turn of [0, Math.PI]) at.from(0, 0, 0, turn).put('coach-doors', 'wood', 0, 0, 1.72).put('coach-arch', mat, 0, 0, 1.6, { shade: shade * 1.12 });
  at.roof('tiles-low', roof, { w: 20, deep: 9.5, rise: 7, up: 17, shade: tone(roof) }).gables(mat, { w: 18.5, deep: 9.5, rise: 7, up: 17, shade });
}
export const hang = (wall: Raise, x: number, y: number, shows: Shows, board?: Mat) => signs(wall, x, y, shows, board);
export const wagon = (b: Raise, x: number, z: number, turn: number, loaded: boolean, cloth: Mat = 'sail', bright = 0.9) => { const at = b.from(x, 0, z, turn); at.put('wagon', 'wood', 0, 0, 0, { shade: 1, seen: 6 }); if (loaded) at.put('wagon-canvas', cloth, 0, 7, 0, { shade: bright, seen: 6 }); return at; };
/** Turns what was built of the pack's warm stone into the gray of Canluum. Shienar's walls come in no other colour. */
export function grayed(b: Raise, build: () => void, shade = GRAY) {
  const from = b.parts.length; build();
  for (const p of b.parts.slice(from) as Placed[]) if (p.mat === 'stone') { p.mat = STONE; p.shade *= shade; }
}
export { along, clad, corners, dormer, GREEN, GROUND, lamp, line, RED, SIDES };
export type { Side, Walls };
