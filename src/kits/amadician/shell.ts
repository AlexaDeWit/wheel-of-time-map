// How Amadicia puts its buildings together: plain stone houses, and lords' houses of carved wood.
import { GROUND as YARD, type Mat } from '../../layers/settlements/kits';
import { book, SIZES, unsigned } from '../andor/inns';
import { along, lamp, line, SIDES, type Side, type Walls } from '../andor/shell';
import type { Raise } from '../format';
import { BRICK, SLATE, SLATED, TILE } from './mats';

export { book, lamp, line, SIDES, SIZES, unsigned, YARD, type Side, type Walls };
export type Skin = 'fieldstone' | 'ashlar' | 'brick' | 'battens';
export interface Main { w: number; deep: number; h: number; storeys: number; rise: number; body: Mat; roof: Mat; cover: 'tiles' | 'tiles-broad' | 'slates' | 'slates-broad' | 'thatch'; skin: Skin; tone?: number; /** Brightness of the walls. */ pale?: number }
type Box = Pick<Main, 'w' | 'deep' | 'h'>;

/** How high one row of each facing is. */
const ROW: Record<Skin, number> = { fieldstone: 9, ashlar: 12, brick: 12, battens: 12 };
export function face(walls: Walls, box: Box, skin: Skin, mat: Mat, sides: readonly Side[] = SIDES, shade = 1) {
  const high = skin !== 'fieldstone' && box.h > (skin === 'battens' ? 13.9 : 24), rows = Math.ceil(box.h / ((high ? (skin === 'battens' ? 20 : 16) : ROW[skin]) * 1.45)), one = box.h / rows;
  for (const k of sides) for (let r = 0; r < rows; r++) walls[k].bays(high ? `${skin}-high` : skin, mat, along(k, box), r * one, { size: [undefined, one], seen: 0, shade });
}
export const roofTone = (roof: Mat) => (roof === TILE ? 1.55 : roof === SLATE ? SLATED : 1);
/** Walls in their skin, and a roof with its ridge along the front. */
export function house(b: Raise, m: Main, sides = SIDES): Walls {
  const walls = b.walls(m.w, m.deep), up = m.h;
  b.put('body', m.body, 0, 0, 0, { size: [m.w, m.h, m.deep], seen: 0, shade: m.pale }).roof(m.cover === 'tiles' && m.w > 50 ? 'tiles-long' : m.cover, m.roof, { ...m, up, shade: m.tone ?? roofTone(m.roof) }).gables(m.body, { ...m, up, shade: m.pale });
  face(walls, m, m.skin, m.body, sides, m.pale);
  return walls;
}
export const at = (n: number, i: number, wide: number) => ((i + 0.5) / n - 0.5) * wide * 0.96;
/** Small shuttered windows under long stones, one to each bay but where `skip` says otherwise. */
export function rows(walls: Walls, m: Main, side: Side, n: number, skip: (floor: number, bay: number) => boolean = () => false, lintels = true) {
  const floor = m.h / m.storeys;
  for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) window(walls[side], at(n, i, along(side, m)), k * floor + Math.min(3.1, floor * 0.3), Math.min(4.9, floor * 0.48), lintels);
}
export function window(wall: Raise, x: number, y: number, high = 4.8, lintel = true) {
  wall.put('window', 'wood', x, y, 0.3, { size: [5.6, high, undefined] });
  if (lintel) wall.put('lintel', 'stone', x, y + high, 0.2, { size: [4.9, 0.95, undefined] });
}
export function door(wall: Raise, x: number, high = 7.6, shade = 1.15) {
  wall.put('door', 'wood', x, 0.7, 0.3, { size: [4.7, high, undefined], shade }).put('lintel', 'stone', x, 0.7 + high, 0.2, { size: [6, 1.1, undefined] }).put('steps', 'stone', x, -0.4, 0.35, { size: [5.4, 1.1, undefined] });
}
/** Chimneys through the ridge, in the stone of the house or in brick. */
export const chimneys = (b: Raise, m: Main, xs: readonly number[], brick = false) => { for (const x of xs) b.put(brick ? 'chimney-brick' : 'chimney', brick ? BRICK : 'stone', x * m.w, m.h + m.rise * 0.62, 0, { size: [undefined, m.rise * 0.38 + 6, undefined], seen: 0 }); };
/** Any run of bays from a to b, looking out to the right of the way there. */
export const run = (b: Raise, part: string, mat: Mat, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high?: number) => { b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).bays(part, mat, Math.hypot(bx - ax, bz - az), 0, { size: [undefined, high], seen: 0 }); };
/** A tall wall of field stones from a to b, with a coping. */
export function stoneFence(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 8.5) {
  const long = Math.hypot(bx - ax, bz - az), mid = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  mid.put('block', 'stone', 0, 0, 0, { size: [long, high, 1.6], seen: 0 }).put('block', 'stone', 0, high, 0, { size: [long, 0.5, 2.3], seen: 0, shade: 1.06 });
  if (long >= 7) for (const turn of [0, Math.PI]) mid.from(0, 0, 0, turn).bays('fieldstone', 'stone', long, 0, { size: [undefined, high, undefined], seen: 0, z: 0.8 });
}
/** Two stone posts, and two leaves of boards that stand open towards -z. The way faces +z. */
export function yardGate(b: Raise, x: number, z: number, wide = 12, high = 9) {
  for (const s of [-1, 1]) { b.put('block', 'stone', x + s * (wide / 2 + 1.3), 0, z, { size: [2.6, high + 1, 2.6], seen: 0, shade: 1.04 }); b.from(x + s * (wide / 2 - 0.2), 0, z - 0.6, s > 0 ? -1.25 : Math.PI + 1.25).put('plank-gate', 'wood', -s * 0, 0, 0, { size: [wide / 2, high - 1, undefined], seen: 0 }); }
}
/** A stone stable with a loft. Its doors look along +z. */
export function stable(b: Raise, w: number, deep: number, roof: Pick<Main, 'roof' | 'cover'>, doors: readonly number[] = [-0.25, 0.25], m: Partial<Main> = {}): Walls {
  const M: Main = { w, deep, h: 11, storeys: 1, rise: deep * (roof.cover === 'thatch' ? 0.8 : 0.6), body: 'stone', skin: 'fieldstone', ...roof, ...m }, walls = house(b, M);
  for (const x of doors) walls.front.put('barn-door', 'wood', x * w, 0, 0.32, { size: [9.2, 9, undefined], shade: 1.1 });
  for (let i = 0; i < 4; i++) { const x = (i / 3 - 0.5) * w * 0.84; if (doors.every((d) => Math.abs(d * w - x) > 6.5)) walls.front.put('window-small', 'wood', x, 5.2, 0.32); }
  for (const k of ['left', 'right'] as const) walls[k].put('barn-door', 'wood', 0, M.h * 0.98, 0.05, { size: [7.8, 7.4, undefined], shade: 0.95 });
  return walls;
}

// ---------- Houses of carved wood ----------
/** Carved wood is paler than the walls behind it, or nobody could see the carving. */
export const CARVED = 1.9;
/** What a wooden house is painted in. */
export interface Paint { body: Mat; trim: Mat; rail: Mat; roof: Mat; tone?: number; /** How much brighter than itself its trim and its rails are. */ light?: number; pale?: number }
/** A balcony along `long` of a wall, its floor at y, closed at both ends. */
export function balcony(wall: Raise, x: number, y: number, long: number, mat: Mat, shade = 1) {
  wall.from(x, 0, 0).bays(long > 40 ? 'balcony-long' : 'balcony-carved', mat, long, y - 2, { seen: 0, shade });
  for (const s of [-1, 1]) wall.from(x + s * (long / 2 - 0.2), y, 2.2, -s * (Math.PI / 2)).put('rail', mat, 0, 0, 0, { shade });
}
/** Columns under the edge of such a balcony, from the ground at y = 0 up to its floor. */
export const colonnade = (wall: Raise, x: number, high: number, long: number, n: number, mat: Mat, shade = 1) => { for (let i = 0; i <= n; i++) wall.put('carved-column', mat, x + (i / n - 0.5) * (long - 2), 0, 3.4, { size: [undefined, high, undefined], seen: 0, shade }); };

export interface Timber { w: number; deep: number; h: number; storeys: number; rise: number; paint: Paint; /** Sides with a balcony at each upper floor. */ out: readonly Side[]; /** Columns under the first of them. */ columns?: readonly Side[]; /** Sides nobody sees, because another wing stands there. */ blind?: readonly Side[]; broad?: boolean; /** How far apart its windows are. */ every?: number; skip?: (side: Side, floor: number, x: number) => boolean }
export function timber(b: Raise, t: Timber): Walls {
  const { paint: p } = t, shade = p.light ?? 1, floor = t.h / t.storeys, walls = house(b, { ...t, body: p.body, skin: 'battens', roof: p.roof, cover: t.broad ? 'tiles-broad' : 'tiles', tone: p.tone, pale: p.pale }, SIDES.filter((k) => !t.blind?.includes(k)));
  for (const k of SIDES) {
    if (t.blind?.includes(k)) continue;
    const wide = along(k, t), ring = t.out.includes(k), n = Math.max(2, Math.round(wide / (t.every ?? 9.5)));
    walls[k].bays(wide > 17 ? 'frieze-long' : 'frieze', p.trim, wide + 0.8, t.h - 2.5, { z: 0.1, seen: 0, shade });
    for (let f = 1; f < t.storeys; f++) if (ring) balcony(walls[k], 0, f * floor, wide + (k === 'front' || k === 'back' ? 9 : 0), p.rail, shade); else walls[k].bays(wide > 17 ? 'frieze-long' : 'frieze', p.trim, wide + 0.4, f * floor - 1.4, { z: 0.1, shade });
    for (const s of [-1, 1]) walls[k].put('box', p.trim, s * (wide / 2 - 0.4), 0, 0.2, { size: [0.9, t.h, 0.5], seen: 2, shade });
    for (let f = 0; f < t.storeys; f++) for (let i = 0; i < n; i++) { const x = at(n, i, wide); if (!t.skip?.(k, f, x)) walls[k].put('window-carved', p.trim, x, f * floor + (f ? 1.1 : 2), 0.25, { size: [undefined, Math.min(8.2, floor - 3.1), undefined], shade }); }
    if (t.columns?.includes(k)) colonnade(walls[k], 0, floor - 0.6, wide + (k === 'front' || k === 'back' ? 9 : 0), Math.round(wide / 11), p.trim, shade);
  }
  for (const k of ['left', 'right'] as const) if (!t.blind?.includes(k)) { walls[k].put('barge', p.trim, 0, t.h, 0.55, { size: [t.deep, t.rise, undefined], seen: 0, shade }); walls[k].put('window-carved', p.trim, 0, t.h + 1.4, 0.15, { size: [4.6, 7.2, undefined], shade }); }
  return walls;
}
/** The old stone under a lord's house: a solid block, its foot sloping out, with a coping. */
export function foundation(b: Raise, w: number, deep: number, high: number) {
  b.put('terrace', 'stone', 0, 0, 0, { size: [w, high, deep], seen: 0 });
  const walls = b.walls(w, deep), part = high > 40 ? 'ashlar-vast' : high > 21 ? 'ashlar-great' : 'ashlar', foot = Math.max(6, high * 0.22);
  for (const k of SIDES) {
    const wide = along(k, { w, deep });
    walls[k].bays(part, 'stone', wide, 0, { size: [undefined, high, undefined], seen: 0 });
    if (high > 12) walls[k].bays('batter', 'stone', wide, 0, { size: [undefined, foot, high * 0.1 + 1], seen: 0 });
    if (high > 12) walls[k].bays('coping', 'stone', wide + 3, high - 3, { seen: 0 }); else walls[k].bays('cornice', 'stone', wide + 1, high - 1.9, { seen: 0 });
  }
  return walls;
}
