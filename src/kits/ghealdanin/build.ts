// What Ghealdan's houses and inns have in common: gray stone with cut corners, mullioned windows, steep slate, scrollwork.
import { Biome } from '../../contracts';
import { DARK, GROUND as YARD, LANE, PAVING, THATCH, TILE, type Mat } from '../../layers/settlements/kits';
import { SAG, signs, type Plot, type Raise, type Say } from '../format';

export { DARK, LANE, PAVING, THATCH, TILE, YARD };
/** Blue-gray slate, as in Andor's kit: the towns' own comes out red. */
export const SLATE: Mat = `stone|${Biome.Ice}`, /** Andor's purple comes out brown on some houses. Shade this one up. */ PURPLE: Mat = `roof|${Biome.BlastedLands}`, BLUE: Mat = `roof|${Biome.Ocean}`, RED: Mat = TILE, GREEN: Mat = `wall|${Biome.Grassland}`;
export type Walls = ReturnType<Raise['walls']>;
export type Side = keyof Walls;
export const SIDES: readonly Side[] = ['front', 'back', 'left', 'right'];

const LISTED = (id: number, work: string, note: string) => ({ work: `Historic England, National Heritage List entry ${id}: ${work}`, url: `https://historicengland.org.uk/listing/the-list/list-entry/${id}`, note });
export const SAYS = {
  sizes: { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' },
  upland: {
    what: 'The walls are rough, with cut stones at the corners. Bars of stone part the windows, and hoods over them throw off the rain.', basis: 'history',
    read: [LISTED(1301488, 'Thornesfield Farmhouse and Attached Barn', 'Rubble under stone slates, two storeys, mullioned windows with hoodmoulds on the ground floor, a gabled stone porch. Probably mid to late 17th century.'), LISTED(1383863, 'Fletchers Farmhouse', 'Coursed sandstone rubble with quoins and through-stones, stone slates, flat-faced mullions.')],
    why: 'Farmers in the stone hills of northern England built so, also in gray stone under slate. The books give Ghealdan the stone and the slate, and say nothing of its window frames.',
  },
} satisfies Record<string, Say>;

/** How a roof is laid: its part and how bright. The dye of red tile is dark by itself, and that of this slate is pale. */
const cover = (roof: Mat): [string, number] => (roof === THATCH ? ['thatch', 1] : roof === SLATE ? ['slates', 0.55] : ['tiles', roof === TILE ? 1.4 : roof === PURPLE ? 1.9 : 1.1]);
export interface Hall { w: number; deep: number; h: number; storeys: number; rise: number; roof: Mat; place?: Plot['place']; as?: boolean; /** Rough stone, or squared. */ rough?: boolean; /** Squared stone in broad bays, for a palace. */ broad?: boolean; /** Brightness of the walls. */ shade?: number; body?: Mat; /** Where cut stones go up the corners. */ corners?: readonly Side[] }
/** The sides that touch no neighbour. */
export const open = ({ place = 'alone' }: Hall): Side[] => SIDES.filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k);
export const along = (k: Side, o: Pick<Hall, 'w' | 'deep'>) => (k === 'front' || k === 'back' ? o.w : o.deep);

/** Walls in their stone and a roof with its ridge along the front. */
export function hall(b: Raise, o: Hall): Walls {
  const { w, deep, h, rise, roof, place, as, rough = true, broad = false, shade = 1, body = 'stone', corners = SIDES } = o, [part, tone] = cover(roof), walls = b.walls(w, deep), face = broad ? 'ashlar-broad' : rough ? 'rubbled' : h > 24 ? 'ashlar-high' : 'ashlar', high = b.sizeOf(face)[1];
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], seen: 0, shade, as: as ? 'walls' : undefined });
  b.roof(part, roof, { w, deep, rise, up: h, place, shade: tone, as: as ? 'roof' : undefined }).gables(body, { w, deep, rise, up: h, shade, as: as ? 'roof' : undefined });
  if (body !== 'stone') return walls;
  const rows = broad ? Math.ceil(h / (high * 1.6)) : Math.max(1, Math.round(h / high));
  for (const k of open(o)) {
    for (let r = 0; r < rows; r++) walls[k].bays(face, 'stone', along(k, o), (r * h) / rows, { size: [undefined, h / rows, undefined], shade });
    const wide = along(k, o), n = broad ? 0 : Math.ceil(wide / 20.9); if (broad) walls[k].put('box', 'stone', 0, 0, 0.25, { size: [wide + 0.9, 2, 0.9], seen: 3, shade: shade * 1.05 }); for (let i = 0; i < n; i++) walls[k].put('footing', 'stone', ((i + 0.5) / n - 0.5) * wide, 0, 0, { size: [wide / n, 1.8, undefined], shade: shade * 0.9 });
    if (k === 'left' || k === 'right') walls[k].put(rough ? 'rubbled-gable' : 'ashlar-gable', 'stone', 0, h, 0, { size: [deep, rise, undefined], shade });
    const many = corners.includes(k) ? Math.max(1, Math.round(h / 15)) : 0; for (const s of [-1, 1]) for (let r = 0; r < many; r++) walls[k].put('quoins', 'stone', s * (wide / 2 - 1.2), (r * h) / many, 0.16, { size: [undefined, h / many, undefined], shade: shade * 1.1, seen: 3 });
  }
  return walls;
}
type Bays = NonNullable<Parameters<Raise['bays']>[4]>;
const bayed = (wall: Raise, part: string, long: number, y: number, how: Bays) => { wall.bays(part, 'stone', long, y, how); };
/** The same in as few bays as they stretch to. */
export const longer = (wall: Raise, part: string, long: number, y: number, { size, ...how }: Bays, most = 1.39, mat: Mat = 'stone') => { const n = Math.ceil(long / (wall.sizeOf(part)[0] * most)); for (let i = 0; i < n; i++) wall.put(part, mat, ((i + 0.5) / n - 0.5) * long, y, how.z ?? 0, { ...how, size: [long / n, size?.[1], size?.[2]] }); };
/** Scrolls under the eaves and up both gables. The windows below them must keep clear: see `under` in rows(). */
/** Where the scrolls under the eaves begin. */
export const frieze = (o: Hall) => o.h - SAG * o.rise - (o.h / o.storeys > 11 ? 2.5 : 1.9);
export function scrolled(walls: Walls, o: Hall, sides: readonly Side[] = open(o)) {
  for (const k of sides) if (k === 'front' || k === 'back') (o.broad ? longer : bayed)(walls[k], 'scroll-eaves', o.w, frieze(o), { size: [undefined, o.h / o.storeys > 11 ? 2.4 : 1.8, undefined], shade: o.shade, seen: 2.4, z: 0.1 });
  else walls[k].put('scroll-gable', 'stone', 0, o.h, 0.05, { size: [o.deep, o.rise, undefined], shade: o.shade, seen: 4 });
}
export type Light = 'slit' | 'mullion' | 'mullion-great';
/** One window to each of `n` bays on each floor, but where `skip` says there is a door. */
export function rows(wall: Raise, o: Hall, wide: number, n: number, kind: (floor: number) => Light, skip: (floor: number, bay: number) => boolean = () => false, under = o.h) {
  const floor = o.h / o.storeys, one = wide / n;
  for (let k = 0; k < o.storeys; k++) for (let i = 0; i < n; i++) if (!skip(k, i)) {
    const part = kind(k), [w, h] = wall.sizeOf(part), room = Math.min(floor - (part === 'mullion-great' ? 1.3 : 1.5), under - 0.35 - k * floor), high = Math.min(h, Math.max(h / 1.35, room - 2.4));
    wall.put(part, 'stone', (i + 0.5) * one - wide / 2, k * floor + Math.min(3.1, room - high), 0.22, { size: [Math.max(w / 1.34, Math.min(w, one - 1.6)), high, undefined], shade: (o.shade ?? 1) * 1.08 });
  }
}
/** A doorway of cut stone with its door, and the steps to it. */
export function entry(wall: Raise, x: number, { foot = 0.7, high = 1, tone = 1, steps = true } = {}) {
  wall.put('doorway', 'stone', x, foot, 0.2, { size: [7 * high, 9.1 * high, undefined], shade: 1.06 }).put('door', 'wood', x, foot, 0.24, { size: [4 * high, 7.5 * high, undefined], shade: tone });
  if (steps) wall.put('steps', 'stone', x, foot - 1.1, 0.6, { size: [5.6, 1.1, undefined] });
}
export const lamp = (wall: Raise, x: number, y: number, z = 0.3) => { wall.put('lantern', DARK, x, y, z).put('lamplight', 'glow', x, y + 0.14, z + 1, { seen: 1 }); };
export const chimneys = (b: Raise, o: Hall, at: readonly number[], big = 1) => { for (const x of at) b.put('chimney', 'stone', x * o.w, o.h + o.rise * 0.6, 0, { size: [4 * big, Math.min(23, o.rise * 0.4 + 7.5), 3.6], shade: (o.shade ?? 1) * 0.92, seen: 0 }); };
export const hang = signs;
/** A wall round a yard, from a to b. */
export function yardWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high = 8, shade = 0.95) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', 'stone', 0, 0, 0, { size: [long, high, 1.6], seen: 0, shade });
  for (const turn of [0, Math.PI]) { const f = at.from(0, 0, 0, turn); if (long > 10.8) f.bays('rubbled', 'stone', long, 0, { size: [undefined, high, undefined], z: 0.8, shade }); if (long > 7) f.bays('band', 'stone', long, high - 0.3, { z: 0.72, shade: 1.1 }); }
}
/** A stable or barn of rough stone. Its doors look along +z. Slits let the hay breathe. */
export function barn(b: Raise, o: { w: number; deep: number; h: number; rise: number; roof: Mat; doors: readonly number[]; loft?: boolean; /** Squared walls, and polished stone round the doors. */ fine?: boolean }): Walls {
  const walls = hall(b, { ...o, storeys: 1, rough: !o.fine }), n = Math.round(o.w / 9);
  for (const x of o.doors) { walls.front.put('barn-door', 'wood', x * o.w, 0, 0.3, { size: [9.4, Math.min(9.4, o.h - 1.2), undefined], shade: 1.05 }); walls.front.put('box', 'stone', x * o.w, Math.min(9.4, o.h - 1.2), 0.4, { size: [13, 1.1, 0.9], shade: 1.1, seen: 2 }); if (o.fine) for (const s of [-1, 1]) walls.front.put('box', 'stone', x * o.w + s * 5.6, 0, 0.4, { size: [1.8, 9.4, 0.8], shade: 1.25, seen: 2 }); }
  for (const [k, off] of [['front', 0], ['back', 0.5]] as const) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * o.w; if (k === 'back' || o.doors.every((d) => Math.abs(d * o.w - x) > 8.5)) walls[k].put('arrowslit', 'stone', x + off, 2.8, 0.2, { size: [1.6, Math.min(5.4, o.h - 4.4), undefined], shade: 1.02 }); }
  if (o.loft) { walls.left.put('window-small', 'wood', 0, o.h + o.rise * 0.2, 0.15); walls.right.put('barn-door', 'wood', 0, o.h * 0.9, 0.3, { size: [7.8, 7.4, undefined] }); }
  return walls;
}
