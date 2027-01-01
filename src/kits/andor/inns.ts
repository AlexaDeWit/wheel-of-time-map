// How Andor puts an inn together. Each named inn gives its own numbers, and adds what only it has.
import { GROUND as YARD, type Mat } from '../../layers/settlements/kits';
import { signs, type Raise, type Say } from '../format';
import { BRICK, SLATE, SLATED, THATCH, TILE } from './mats';
import { along, clad, corners, lamp, line, SIDES, tall, type Box, type Side, type Walls } from './shell';

export const book = (b: string, ch: number | string, ...more: [string, number | string][]) => [[b, ch], ...more].map(([book, ch]) => ({ book: String(book), ch }));
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };
export const unsigned = (what: string): Say => ({ what, basis: 'guess', why: 'The books never describe this sign, so the picture is ours and comes from the name.' });
type Shows = Parameters<typeof signs>[3];

const STREET = SIDES.filter((k) => k !== 'back');
/** The house itself: walls in their skin and a roof with its ridge along the front. */
export interface Main extends Box { storeys: number; rise: number; body: Mat; roof: Mat; cover: 'tiles' | 'slates' | 'thatch' | 'shakes'; skin?: 'brick' | 'ashlar' | 'boards'; trim?: Mat; tone?: number }
export function house(b: Raise, m: Main): Walls {
  const walls = b.walls(m.w, m.deep), up = m.h, tone = m.tone ?? (m.roof === TILE ? 1.55 : m.roof === SLATE ? SLATED : 1);
  b.put('body', m.body, 0, 0, 0, { size: [m.w, m.h, m.deep], seen: 0 }).roof(m.cover, m.roof, { ...m, up, shade: tone }).gables(m.body, { ...m, up });
  if (m.skin) clad(walls, m, m.skin, m.body, SIDES, m.body === m.trim ? 0.93 : 1);
  if (m.trim) { corners(walls, m, m.trim, STREET); line(walls, m, 'cornice', m.trim, m.h - 2, ['front', 'back']); for (let k = 1; k < m.storeys; k++) line(walls, m, 'band', m.trim, (k * m.h) / m.storeys + 0.2, STREET); }
  return walls;
}
/** Rows of tall windows, one to each bay but where `skip` says there is a door. */
export function rows(walls: Walls, m: Main, side: Side, n: number, skip: (floor: number, bay: number) => boolean = () => false, kind: 'tall' | 'plain' | 'shutters' = 'tall') {
  const floor = m.h / m.storeys, wide = along(side, m);
  for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) {
    const x = ((i + 0.5) / n - 0.5) * wide * 0.96, y = k * floor;
    if (kind === 'tall') tall(walls[side], x, y + (k ? 1.5 : 2), m.trim ?? 'whitestone', Math.min(k ? 7.9 : 8.4, floor - 2.5));
    else if (kind === 'plain') walls[side].put('window-tall', 'wood', x, y + 2.6, 0.22, { size: [undefined, Math.min(6.2, floor - 4), undefined] });
    else walls[side].put('window', 'wood', x, y + Math.min(3.1, floor * 0.3), 0.22, { size: [5.8, Math.min(4.9, floor * 0.48), undefined] });
  }
}
export const chimneys = (b: Raise, m: Main, at: readonly number[], big = true) => { for (const x of at) b.put(big ? 'chimney-stack' : 'chimney-brick', BRICK, x * m.w, m.h + m.rise * 0.62, 0, { size: [undefined, m.rise * 0.38 + 7, undefined], turn: big ? Math.PI / 2 : 0, seen: 0 }); };
export const hang = (wall: Raise, x: number, y: number, shows: Shows, board?: Mat) => signs(wall, x, y, shows, board);

/** A stable with a hayloft over it. Its doors look along +z. */
export function stable(b: Raise, w: number, deep: number, skin: 'brick' | 'ashlar' | 'boards', body: Mat, thatched: boolean, doors: readonly number[] = [-0.25, 0.25]): Walls {
  const m: Main = { w, deep, h: 11.5, storeys: 1, rise: deep * (thatched ? 0.8 : 0.56), body, skin, roof: thatched ? THATCH : TILE, cover: thatched ? 'thatch' : 'tiles' }, walls = house(b, m);
  for (const x of doors) walls.front.put('barn-door', 'wood', x * w, 0, 0.25, { size: [9.4, 9.2, undefined], shade: 1.1 });
  for (let i = 0; i < 4; i++) { const x = (i / 3 - 0.5) * w * 0.86; if (doors.every((d) => Math.abs(d * w - x) > 6.5)) walls.front.put('window-small', 'wood', x, 5.4, 0.25); }
  walls.left.put('window-small', 'wood', 0, m.h + m.rise * 0.25, 0.1); walls.right.put('barn-door', 'wood', 0, m.h * 0.98, 0.05, { size: [7.8, 7.5, undefined], shade: 0.95 });
  walls.front.put('barrel', 'wood', w * 0.46, 0, 2).put('hitchrail', 'wood', -w * 0.02, 0, 7).put('trough', 'stone', w * 0.42, 0, 8);
  return walls;
}
/** A wall round a yard from a to b, in the skin of the house, with a stone coping. */
export function yardWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], mat: Mat, skin: 'brick' | 'ashlar', high = 10.8) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', mat, 0, 0, 0, { size: [long, high, 1.6], seen: 0 });
  if (long < 7) return;
  at.bays('band', 'whitestone', long, high - 0.3, { size: [undefined, undefined, 0.6], z: 0.75 });
  at.from(0, 0, 0, Math.PI).bays('band', 'whitestone', long, high - 0.3, { size: [undefined, undefined, 0.6], z: 0.75 });
  for (const turn of [0, Math.PI]) at.from(0, 0, 0, turn).bays(skin, mat, long, 0, { size: [undefined, high, undefined], seen: 0, z: 0.8 });
}
/** The way in for coaches, in a wall that faces +z. */
export function coachGate(b: Raise, x: number, z: number, mat: Mat, skin: 'brick' | 'ashlar', trim: Mat) {
  const at = b.from(x, 0, z);
  at.put('block', mat, 0, 0, 0, { size: [18, 17, 3], seen: 0 });
  for (const turn of [0, Math.PI]) at.from(0, 0, 0, turn).put('coach-doors', 'wood', 0, 0, 1.72).put('coach-arch', trim, 0, 0, 1.6).bays(skin, mat, 18, 0, { size: [undefined, 17, undefined], seen: 0, z: 1.5 });
  for (const turn of [0, Math.PI]) at.from(0, 0, 0, turn).bays('cornice', trim, 19, 16, { z: 1.5 });
}

/** A village inn of brick: two floors under thatch, a door in the middle and a stable behind. */
export function roadInn(b: Raise, o: { w: number; deep: number; storeys: 1 | 2; shows: Shows; board?: Mat }): Walls {
  const at = b.from(0, 0, 26), m: Main = { ...o, h: o.storeys * 10.6, rise: o.deep * 0.8, body: BRICK, skin: 'brick', roof: THATCH, cover: 'thatch' }, walls = house(at, m), n = 2 * Math.floor(o.w / 20) + 1, mid = (n - 1) / 2;
  line(walls, m, 'footing', 'stone', 0, SIDES, 1.6);
  rows(walls, m, 'front', n, (k, i) => !k && i === mid, 'shutters'); rows(walls, m, 'back', n - 1, (k, i) => !k && i === 1, 'shutters');
  for (const k of ['left', 'right'] as const) { rows(walls, m, k, 2, undefined, 'shutters'); walls[k].put('window-small', 'wood', 0, m.h + m.rise * 0.3, 0.1); }
  walls.front.put('door', 'wood', 0, 0.9, 0.25, { size: [5, 8, undefined], shade: 1.2 }).put('steps', 'stone', 0, -0.2, 0.35, { size: [6, 1.2, undefined] });
  walls.back.put('door', 'wood', (1.5 / (n - 1) - 0.5) * m.w * 0.96, 0.4, 0.25);
  lamp(walls.front, -4.2, 6);
  hang(walls.front, 7.2, o.storeys > 1 ? 10.4 : 7.2, o.shows, o.board);
  chimneys(at, m, [-0.4, 0.4], false); chimneys(at, m, [0.12]);
  for (const s of [-1, 1]) walls.front.put('bench', 'wood', s * m.w * 0.3, 0, 1.6);
  b.put('yard', YARD, 0, 0, -22, { size: [m.w * 0.95, 0.1, 58], seen: 0 }).put('yard', YARD, 0, 0, 26 + m.deep / 2 + 8, { size: [m.w, 0.1, 18], seen: 0 });
  return walls;
}
export { YARD };
