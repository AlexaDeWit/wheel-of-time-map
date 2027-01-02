// Ways to put Illian's parts together, and the facts that many of its buildings share.
import type { Mat } from '../../layers/settlements/kits';
import type { Plot, Raise, Say } from '../format';
import { DARK, PAINT, PLASTER, WHITE, WOOD, tone } from './stuffs';

export const SIDES = ['front', 'back', 'left', 'right'] as const;
export type Side = (typeof SIDES)[number];
export type Walls = Record<Side, Raise>;
export interface Box { w: number; deep: number; h: number }
export const along = (k: Side, { w, deep }: Pick<Box, 'w' | 'deep'>) => (k === 'left' || k === 'right' ? deep : w);
export const spread = (many: number, wide: number) => Array.from({ length: many }, (_, i) => ((i + 0.5) / many - 0.5) * wide);
/** Lays a part over a whole wall, stretched as far as it goes, for the fewest pieces. */
export function face(wall: Raise, part: string, mat: Mat, wide: number, high: number, shade: number, y = 0, seen?: number) {
  const [w, h] = wall.sizeOf(part), n = Math.ceil(wide / (w * 1.45)), m = Math.ceil(high / (h * 1.38));
  for (let j = 0; j < m; j++) for (const x of spread(n, wide)) wall.put(part, mat, x, y + (j * high) / m, 0, { size: [wide / n, high / m, undefined], shade, seen });
}
export type Finish = 'polished' | 'dressed' | 'rough' | 'plaster';
/** Gives walls their face. Polished stone and plaster are smooth, and carry only their mouldings. */
export function finish(walls: Walls, box: Box, mat: Mat, kind: Finish, sides: readonly Side[] = SIDES) {
  for (const k of sides) {
    const wide = along(k, box);
    if (kind === 'dressed') face(walls[k], 'ashlar', mat, wide, box.h, tone(mat));
    if (kind === 'rough') face(walls[k], 'fieldstone', mat, wide, box.h, tone(mat));
    const n = Math.ceil(wide / 20.9); for (const x of spread(n, wide)) walls[k].put('footing', mat, x, 0, 0, { size: [wide / n, 1.8, undefined], shade: 0.86 * tone(mat) });
  }
}
/** How far a thing on the wall must stand out to clear its stones. */
export const proud = (kind: Finish) => (kind === 'rough' ? 0.38 : kind === 'dressed' ? 0.24 : 0.02);
export const cut = (mat: Mat): Mat => (mat === PLASTER ? WHITE : mat);
/** A round-headed window and its slatted shutters. `y` is the underside of its sill. */
export function opening(wall: Raise, x: number, y: number, z: number, high: number, wide: number, stone: Mat, paint: Mat, shut = false) {
  const k = high / 7.4, u = Math.min(1.25, wide / 7.8);
  wall.put('surround', stone, x, y, z, { size: [4.8 * u, high, undefined], shade: 1.05 * tone(stone) });
  if (shut) wall.put('shutters-shut', paint, x, y, z + 0.1, { size: [3 * u, 6.6 * k, undefined] }); else wall.put('shutters', paint, x, y, z + 0.05, { size: [7.8 * u, 6.6 * k, undefined] });
}
export function entry(wall: Raise, x: number, z: number, high: number, stone: Mat, paint: Mat, wide = 6.6) {
  wall.put('doorway', stone, x, 0.3, z, { size: [wide, high, undefined], shade: 1.05 * tone(stone) }).put('door', paint, x, 0.3, z + 0.1, { size: [(4.4 * wide) / 6.6, (8.4 * high) / 9.8, undefined] }).put('steps', stone, x, -0.7, z, { size: [5.4, 1.1, undefined], shade: tone(stone) });
}
export const lamp = (wall: Raise, x: number, y: number, z = 0.3) => { wall.put('lantern', DARK, x, y, z).put('lamplight', 'glow', x, y + 0.15, z + 1, { seen: 1 }); };
export const line = (wall: Raise, part: 'course' | 'cornice', mat: Mat, wide: number, y: number, z = 0) => wall.bays(part, mat, wide, y, { z, shade: tone(mat) * 1.04 });
export function corners(walls: Walls, box: Box, mat: Mat, sides: readonly Side[], z: number) {
  const n = Math.ceil(box.h / 14), one = box.h / n;
  for (const k of sides) for (const s of [-1, 1]) for (let i = 0; i < n; i++) walls[k].from(s * (along(k, box) / 2 - 1.5), i * one, z, 0).put('quoins', mat, 0, 0, 0, { size: [undefined, one, undefined], shade: 1.06 * tone(mat) });
}
/** A chimney that comes through the roof near its ridge. */
export const funnel = (b: Raise, x: number, z: number, up: number, rise: number, mat: Mat) => b.put('chimney-funnel', mat, x, up + rise * 0.5, z, { size: [undefined, Math.min(19, rise * 0.5 + 8), undefined], seen: 5, shade: tone(mat) });
export const hip = (b: Raise, t: { w: number; deep: number; rise: number; up: number; as?: 'roof' }, mat: Mat) => b.hip(t.w > 75 ? 'hip-great' : t.w > 54 ? 'hip-inn' : 'hip-tile', mat, { ...t, shade: tone(mat) });
/** The open turret on a ridge. */
export function turret(b: Raise, x: number, ridge: number, body: Mat, roof: Mat, k = 1) {
  b.put('turret', body, x, ridge - 1.6 * k, 0, { size: [9 * k, 16 * k, 9 * k], seen: 7, shade: tone(body) }).put('turret-roof', roof, x, ridge + 8.6 * k, 0, { size: [10.6 * k, 8 * k, 10.6 * k], seen: 7, shade: tone(roof) });
}

export interface Kind { finish: Finish; shop?: boolean; balcony?: boolean; /** A balcony along the whole of the first floor. */ gallery?: boolean; /** Its street floor has a door, and room for other things beside it. */ bare?: boolean; /** With `bare`: no windows on the top floor over that room, where a beam lifts loads. */ lift?: boolean; turret?: boolean; /** Gables, even where it stands alone. */ gabled?: boolean; /** Its back stands in a canal, so far below the street. */ water?: number }
/** One house of the city. All of its plain shape is the plot's; the rest is detail. */
export function house(b: Raise, p: Plot, o: Kind) {
  const { w, deep, h, rise, storeys, body, roof, place } = p, shade = tone(body), walls = b.walls(w, deep), box = { w, deep, h }, floor = h / storeys, z = proud(o.finish), stone = cut(body);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade });
  const t = { w, deep, rise, up: h, as: 'roof' as const };
  const hips = place === 'alone' && o.turret !== undefined && !o.gabled;
  if (hips) hip(b, t, roof); else b.roof('tile', roof, { ...t, place, shade: tone(roof) }).gables(body, { ...t, shade });
  const free = SIDES.filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k);
  finish(walls, box, body, o.finish, free);
  const fine = o.finish === 'polished', rough = o.finish === 'rough', paint = b.pick([WOOD, ...PAINT]), many = Math.max(2, Math.floor(w / 8.9)), xs = spread(many, w * 0.97), pace = (w * 0.97) / many, door = o.bare ? (b.rng() < 0.5 ? 0 : many - 1) : Math.floor(b.rng() * many), high = Math.min(7.4, floor - 2), { front, back } = walls;
  // Room on the street floor beside the door: on which side, how wide, and its middle.
  const side = xs[door] > 0 ? -1 : 1, room = w / 2 + Math.abs(xs[door]) - pace / 2 - 1, beside = side * (w / 2 - 0.5 - room / 2);
  if (fine || o.finish === 'plaster') corners(walls, box, stone, ['front'], 0.02);
  if (!rough) { for (let s = 1; s < storeys; s++) line(front, 'course', stone, w, s * floor - 0.3, z); line(front, 'cornice', stone, w, h - 1.9, z); }
  for (let s = 0; s < storeys; s++) xs.forEach((x, i) => {
    if (!s && (i === door || o.shop || o.bare)) return;
    if (o.lift && s === storeys - 1 && Math.abs(x - beside) < 3 + pace / 2) return;
    const over = s === 1 && i === door && o.balcony;
    if (over) { entry(front.from(x, s * floor - 0.2, 0), 0, z, Math.min(9, floor - 0.9), stone, paint, 6); front.put('balcony', stone, x, s * floor - 1.9, z, { size: [Math.min(12, pace + 1), undefined, undefined], shade: shade * 1.03 }); return; }
    if (rough && s === storeys - 1) front.put('window', paint, x, s * floor + 2, z, { size: [Math.min(6.2, pace - 0.5), Math.min(5, floor - 3.6), undefined] });
    else opening(front, x, s * floor + (s ? 1 : 1.5), z, high - (s ? 0 : 0.5), pace - 0.5, stone, paint, b.rng() < 0.25);
  });
  entry(front, xs[door], z, Math.min(9.4, floor - 0.6), stone, paint, Math.min(6.4, pace - 0.8));
  if (o.gallery) front.bays('balcony', stone, w - 1, floor - 1.9, { z, shade: shade * 1.03 });
  if (o.shop) { const s = door * 2 < many ? 1 : -1, room = w - pace - 2.5, wide = Math.min(16, room); front.put('shopfront', WOOD, s * (w / 2 - 1.3 - room / 2), 0, z, { size: [wide, Math.min(8.6, floor - 0.9), undefined] }); }
  for (const k of free) if (k !== 'front') {
    const len = along(k, box), at = spread(k === 'back' ? Math.max(2, many - 1) : storeys > 3 ? 1 : 2, len * 0.92);
    for (let s = 0; s < storeys; s++) at.forEach((x, i) => {
      if (k === 'back' && !s && !i && !o.water) entry(back, x, z, Math.min(9, floor - 0.8), stone, paint, 5.8);
      else if (k === 'back' && o.water) opening(back, x, s * floor + 1.2, z, high, 7.4, stone, paint, b.rng() < 0.3);
      else walls[k].put('window', paint, x, s * floor + 2.5, z, { size: [Math.min(6.2, len / at.length - 1), Math.min(5, floor - 3.8), undefined] });
    });
  }
  if (o.water) { // the cellar under the street, and the door to the boats
    const d = o.water; back.put('block', body, 0, -d, -2, { size: [w, d, 4.4], seen: 0, shade: 0.8 * shade });
    back.put('watergate', stone, 0, -d + 0.2, z + 0.25, { size: [undefined, Math.min(8.4, floor * 0.9), undefined], shade: 1.04 * shade, seen: 0 }).put('grille', DARK, 0, -d + 0.2, z + 0.35, { size: [undefined, Math.min(7.1, floor * 0.76), undefined], shade: 1.3 });
    for (const s of [-1, 1]) back.put('mooring', WOOD, s * 9, -d, 5, { shade: b.between(0.8, 1.1) });
  }
  if (b.rng() < 0.3) lamp(front, xs[door] + (door ? -1 : 1) * 4, 6.4, z);
  funnel(b, (b.rng() < 0.5 ? -1 : 1) * w * (hips ? 0.12 : 0.3), -2.4, h, rise, stone);
  if (o.turret) turret(b, w * 0.02, h + rise, stone, roof, 0.9);
  return { walls, floor, z, side, beside, room };
}

const src = (book: string, ch: number | string) => ({ book, ch });
const VENICE = { work: 'Secrets of Venetian architecture, Walks of Italy', url: 'https://walksofitaly.com/blog/art-culture/venetian-palazzo-architecture-venice-italy', note: 'Read for its chimneys, balconies and water gates.' };
export const BOOK = {
  stone: { what: 'Nearly all of Illian is pale stone, white or gray or reddish, and here and there a faint shade of green. A few buildings wear white plaster.', basis: 'book', src: [src('TDR', 41)] },
  tiles: { what: 'The tiled roofs come in a hundred colours, and flash in the sun.', basis: 'book', src: [src('TDR', 41), src('TPoD', 21)] },
  finish: { what: 'In the better part of the city the stone is polished. Towards the docks it is as often left rough.', basis: 'book', src: [src('TDR', 42)] },
  canals: { what: 'Canals cross the city as thickly as streets, and men pole loaded barges along them.', basis: 'book', src: [src('TDR', 42), src('ACoS', 41)] },
  blocks: { what: 'Blocks of gray stone stand in front for getting on a horse, one almost beside the door. Boys wait there to take the horses.', basis: 'book', src: [src('TDR', 42), src('TDR', 43)] },
} satisfies Record<string, Say>;
export const FILL = {
  slats: { what: 'Doors and shutters of tilted slats, which let the breeze through.', basis: 'inferred', src: [src('TDR', 42), src('TDR', 43)], why: 'A bedroom door at Easing the Badger is made so, and the city is hot and damp. That shutters and street doors are like it is our reading.' },
  chimneys: { what: 'Chimneys open out at the top like funnels.', basis: 'history', read: [VENICE], why: 'Venice, another crowded city of canals, built them so to stop embers from setting roofs on fire.' },
  arches: { what: 'Round-headed windows, painted shutters, mouldings, and how steep the roofs are.', basis: 'guess', why: 'No ordinary house in Illian is described beyond its stone and its tiles. Round arches go with the columned walks of the palaces.' },
  balcony: { what: 'Stone balconies jut out over the door.', basis: 'history', read: [VENICE], why: 'Houses packed in among the canals of Venice got their air that way. In Illian, balconies are told of only on the palaces.' },
  size: { what: 'Its size, and where doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' },
  water: { what: 'Houses on a canal have a second door, straight onto the water.', basis: 'history', read: [VENICE], why: 'The palaces of Venice had water gates. The books tell of canals and barges, and not of how goods get from one to the other.' },
} satisfies Record<string, Say>;
