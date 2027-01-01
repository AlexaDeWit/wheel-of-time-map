// How Murandy puts a house and an inn together. Each named inn gives its own numbers, and adds what only it has.
import type { Mat } from '../../layers/settlements/kits';
import { along, dormer, lamp, SIDES, type Side, type Walls } from '../andor/shell';
import { signs, type Raise, type Say } from '../format';
import { DARK, DEEP, GRAY, GROUND, LANE, STONE, TONE } from './stuffs';

export const book = (b: string, ch: number | string, ...more: [string, number | string][]) => [[b, ch], ...more].map(([book, ch]) => ({ book: String(book), ch }));
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };
type Shows = Parameters<typeof signs>[3];

export interface Main { w: number; deep: number; h: number; storeys: number; rise: number; roof: Mat; /** Brightness of its stone. */ gray?: number; body?: Mat; steep?: boolean }
/** Rough stone over whole walls, a storey at a time. */
export function rough(walls: Walls, m: Pick<Main, 'w' | 'deep' | 'h' | 'storeys'>, mat: Mat, shade: number, sides: readonly Side[] = SIDES) {
  const one = m.h / m.storeys;
  for (const k of sides) for (let r = 0; r < m.storeys; r++) walls[k].bays('rough', mat, along(k, m), r * one, { size: [undefined, one], seen: 0, shade });
}
/** Stone walls under a tile roof, its ridge along the front. */
export function house(b: Raise, m: Main): Walls {
  const walls = b.walls(m.w, m.deep), shade = m.gray ?? GRAY, body = m.body ?? STONE;
  b.put('body', body, 0, 0, 0, { size: [m.w, m.h, m.deep], seen: 0, shade }).roof(m.steep ? 'tiles-steep' : 'tiles', m.roof, { ...m, up: m.h, shade: TONE[m.roof] }).gables(body, { ...m, up: m.h, shade });
  if (body !== 'whitestone') rough(walls, m, body, shade);
  for (const k of SIDES) walls[k].bays('footing', STONE, along(k, m), 0, { size: [undefined, 1.7], shade: body === STONE ? shade * 1.08 : DEEP });
  return walls;
}
/** Rows of shuttered windows, one to each bay, but for the bays on the ground floor in `skip`. */
export function rows(walls: Walls, m: Main, side: Side, n: number, paint: Mat, shade: number, skip: readonly number[] = []) {
  const floor = m.h / m.storeys;
  for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if (k || !skip.includes(i)) walls[side].put('window', paint, spot(along(side, m), n, i), k * floor + floor * 0.3, 0.3, { size: [5.8, Math.min(5, floor * 0.48), undefined], shade });
}
export const spot = (wide: number, n: number, i: number) => ((i + 0.5) / n - 0.5) * wide * 0.96;
export const chimneys = (b: Raise, m: Main, at: readonly number[]) => { for (const x of at) b.put('chimney', STONE, x * m.w, m.h + m.rise * 0.6, 0, { size: [4.6, m.rise * 0.4 + 7, 4], shade: GRAY, seen: 0 }); };

/** A long low stable with a loft. Its doors look along +z. */
export function stable(b: Raise, m: Omit<Main, 'h' | 'storeys'>, doors: readonly number[]): Walls {
  const full: Main = { ...m, h: 11.5, storeys: 1 }, walls = house(b, full);
  for (const x of doors) walls.front.put('barn-door', 'wood', x * m.w, 0, 0.3, { size: [9, 9.2, undefined], shade: 1.1 });
  const n = Math.round(m.w / 11);
  for (let i = 0; i < n; i++) { const x = spot(m.w, n, i); if (doors.every((d) => Math.abs(d * m.w - x) > 6.6)) walls.front.put('window-small', 'wood', x, 5.2, 0.3, { shade: 1.1 }); }
  for (const k of ['left', 'right'] as const) walls[k].put('barn-door', 'wood', 0, full.h * 0.95, 0.1, { size: [7.8, 7.5, undefined], shade: 0.95 });
  return walls;
}
/** A wagon that waits, loaded or empty. */
export const wagon = (b: Raise, x: number, z: number, turn: number, loaded: boolean) => { const at = b.from(x, 0, z, turn); at.put('wagon', 'wood', 0, 0, 0, { shade: b.between(0.85, 1.1), seen: 6 }); if (loaded) at.put('wagon-canvas', 'sail', 0, 7, 0, { shade: b.between(0.8, 1), seen: 6 }); };
/** A wall round a yard, from a to b: rough stone, a little uneven on top where pieces of it were mended. */
export function yardWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 7.5) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', STONE, 0, 0, 0, { size: [long, high, 1.8], seen: 0, shade: GRAY * 0.95 });
  for (const turn of [0, Math.PI]) at.from(0, 0, 0, turn).bays('rough', STONE, long, 0, { size: [undefined, high, undefined], seen: 0, z: 0.9, shade: GRAY * 0.95 });
  at.put('box', STONE, 0, high, 0, { size: [long + 0.3, 0.5, 2.3], shade: GRAY * 1.1, seen: 3 });
}
/** One of the walls that feuding lords left across Lugard, from a to b: thick, patched, and more of it gone towards b. */
export function feudWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high: number, low: number) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)), n = Math.max(1, Math.round(long / 10)), one = long / n, wave = b.between(0, 6);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = (t - 0.5) * long, h = Math.max(9.5, high + (low - high) * t ** 1.5 + 2.4 * Math.sin(i * 1.3 + wave) + b.between(-1.5, 1.5)), face = at.from(x, 0, 0, b.rng() < 0.5 ? 0 : Math.PI);
    face.put('feud-wall', STONE, 0, 0, 0, { size: [one, h, undefined], seen: 0, shade: GRAY * 0.9 });
    if (b.rng() < 0.35 + 0.4 * t) face.put('rubble', STONE, b.between(-2, 2), 0, b.between(4, 6), { size: [b.between(7, 11), b.between(1.5, 3.2), b.between(6, 9)], turn: b.between(0, 6), shade: GRAY * 0.9, seen: 3 });
    if (b.rng() < 0.3) face.put('creeper', 'leaf', b.between(-1, 1), 0, 3.1, { size: [7.5, Math.max(5.2, h * b.between(0.35, 0.6)), undefined], shade: 0.9 });
  }
}

export interface Inn {
  /** The front, the depth, floors and the height of one, rise of the roof, its tile. */
  w: number; deep: number; storeys: number; floor: number; rise: number; roof: Mat;
  /** What its door and shutters are painted with. */
  paint: Mat; tone: number;
  shows: Shows; board?: Mat;
  stacks: readonly number[]; dormers?: number;
  /** How wide its yard is, beside the house, and how far back. */
  lot: number; back: number;
  /** Wagons in the yard: x and z, quarter turns, and whether loaded. */
  wagons?: readonly (readonly [number, number, number, boolean])[];
}
/** The ground one of these covers. */
export const groundOf = (o: Inn): [number, number] => [o.w + o.lot + 8, o.deep + o.back + 46];
/** An inn of Lugard: gray stone on the street, with a gate beside it into a yard that runs round behind, and a stable across
 *  the end of that. The house stands to the left. Returns its walls, and the frame of the house. */
export function inn(b: Raise, o: Inn): { walls: Walls; at: Raise; m: Main } {
  const [gw, gd] = groundOf(o), street = gd / 2 - 24, x = -gw / 2 + 4 + o.w / 2, at = b.from(x, 0, street - o.deep / 2), m: Main = { ...o, h: o.storeys * o.floor }, walls = house(at, m);
  const n = 2 * Math.floor(o.w / 22) + 1, mid = (n - 1) / 2, right = gw / 2 - 5, rear = -gd / 2 + 5, mend = { shade: o.tone };
  b.put('strip', LANE, 0, 0, gd / 2 - 12, { size: [gw - 2, 0.1, 22], seen: 0 }).put('strip', GROUND, 2, 0, (street + rear) / 2, { size: [gw - 10, 0.08, street - rear], seen: 0 });
  rows(walls, m, 'front', n, o.paint, o.tone, [mid]); rows(walls, m, 'back', n - 1, o.paint, o.tone * 0.9, [Math.floor(n / 2)]);
  for (const k of ['left', 'right'] as const) { rows(walls, m, k, 2, o.paint, o.tone * 0.95); walls[k].put('window-small', 'wood', 0, m.h + m.rise * 0.3, 0.3, { shade: 1.1 }); }
  walls.front.put('door', o.paint, 0, 0.9, 0.35, { size: [5.6, 8.6, undefined], ...mend }).put('steps', STONE, 0, -0.2, 0.3, { size: [6.4, 1.2, undefined], shade: GRAY * 1.15 });
  walls.back.put('door', 'wood', spot(m.w, n - 1, Math.floor(n / 2)), 0.5, 0.35, { shade: 1.1 }).put('steps', STONE, spot(m.w, n - 1, Math.floor(n / 2)), -0.5, 0.3, { size: [5, undefined, undefined], shade: GRAY * 1.1 });
  for (const k of ['front', 'left', 'right'] as const) for (let f = 1; f < o.storeys; f++) walls[k].bays('band', STONE, along(k, m) + 0.6, f * o.floor - 0.2, { shade: GRAY * 1.1 });

  signs(walls.front, 0, o.floor - 0.2, o.shows, o.board);
  lamp(walls.front, -4.6, 6); lamp(walls.front, 4.6, 6);
  chimneys(at, m, o.stacks);
  for (let i = 0; i < (o.dormers ?? 0); i++) dormer(at, spot(m.w, o.dormers!, i) * 0.86, 0.26, { deep: m.deep, up: m.h, rise: m.rise }, m.roof, TONE[m.roof], 1, 0.95);
  walls.front.put('bench', 'wood', spot(m.w, n, n - 1), 0, 1.7).put('barrel', 'wood', spot(m.w, n, 0) - 2, 0, 2).put('barrel', 'wood', spot(m.w, n, 0) + 0.6, 0, 2.2, { shade: 0.9 }).put('hitchrail', 'wood', spot(m.w, n, 0), 0, 9);

  // The yard: its gate beside the house, and walls down both sides to the stable.
  const gate = x + o.w / 2, wide = right - gate, middle = gate + wide / 2;
  for (const s of [-1, 1]) b.put('block', STONE, middle + s * 9.5, 0, street - 2, { size: [3, 11, 3], seen: 0, shade: GRAY * 1.05 }).put('box', STONE, middle + s * 9.5, 11, street - 2, { size: [3.8, 0.8, 3.8], seen: 0, shade: GRAY * 1.12 }).put('box', 'wood', middle + s * 8.2, 0.5, street - 8.2, { size: [0.4, 7.2, 8.4], seen: 4 });
  const bit = wide / 2 - 11;
  if (bit > 6.6) { yardWall(b, [gate, street - 2], [gate + bit, street - 2], 8); yardWall(b, [right - bit, street - 2], [right, street - 2], 8); }
  yardWall(b, [right, street - 2], [right, rear + 12], 8); yardWall(b, [-gw / 2 + 5, street - o.deep], [-gw / 2 + 5, rear + 12], 8);
  const long = gw - 20;
  stable(b.from(0, 0, rear + 12), { w: long, deep: 23, rise: 12.5, roof: o.roof }, long > 90 ? [-0.36, -0.12, 0.12, 0.36] : [-0.3, 0, 0.3]);
  b.put('trough', STONE, x - o.w * 0.2, 0, street - o.deep - 9, { size: [8.5, undefined, undefined], shade: GRAY * 1.1 }).put('hitchrail', 'wood', x + o.w * 0.12, 0, street - o.deep - 9).put('firewood', 'wood', x - o.w * 0.34, 0, street - o.deep - 1.8, { turn: Math.PI });
  for (const [wx, wz, turn, loaded] of o.wagons ?? []) wagon(b, wx, wz, (turn * Math.PI) / 2, loaded);
  return { walls, at, m };
}
export { DARK };
