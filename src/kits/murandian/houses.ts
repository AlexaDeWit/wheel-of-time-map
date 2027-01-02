// The ordinary houses of Murandy: Lugard, half ruined and full of wagons, and the stone villages of the hills.
import { along, dormer, type Side, type Walls } from '../andor/shell';
import type { House, Plot, Raise, Say } from '../format';
import { book, rough, SIZES, spot } from './build';
import { BLUE, DEEP, GRAY, GREEN, LEAFY, PURPLE, RED, STONE, TAN, TONE, YELLOW } from './stuffs';

export const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
/** One box of rough stone and one tile roof: what the town draws here from afar. */
export function shell(b: Raise, p: Plot, shade: number, roof: 'tiles' | 'tiles-steep'): Walls {
  const walls = b.walls(p.w, p.deep);
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade });
  b.roof(roof, p.roof, { ...p, up: p.h, as: 'roof', shade: TONE[p.roof] }).gables(p.body, { ...p, up: p.h, as: 'roof', shade });
  rough(walls, p, p.body, shade, open(p)); for (const k of open(p)) walls[k].bays('footing', p.body, along(k, p), 0, { size: [undefined, 1.6], shade: shade * 1.08 });
  return walls;
}
interface Panes { paint?: typeof LEAFY; shade: number; each: number; skip?: (x: number) => boolean }
/** A front door, a back door, and shuttered windows in rows. Returns where the front door is. */
export function openings(b: Raise, p: Plot, walls: Walls, { paint = 'wood', shade, each, skip }: Panes, at?: number): number {
  const floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / each)), i0 = n > 2 ? 1 + Math.floor(b.rng() * (n - 2)) : b.rng() < 0.5 ? 0 : 1, door = at ?? spot(p.w, n, i0), size = [Math.min(5.8, p.w / n - 0.8), Math.min(4.8, floor * 0.47), undefined] as const;
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p.w, n, i);
    if (k || (Math.abs(x - door) > 5.3 && !skip?.(x))) walls.front.put('window', paint, x, (k + 0.3) * floor, 0.3, { size, shade });
    if (k || i !== i0) walls.back.put('window', paint, x, (k + 0.3) * floor, 0.3, { size, shade: shade * 0.95 }); else walls.back.put('door', 'wood', x, 0.4, 0.3, { size: [4.2, Math.min(7.2, floor - 1), undefined] });
  }
  for (const k of open(p).slice(2)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.28, 0.3, { shade: 1.1 });
  walls.front.put('door', paint, door, 0.7, 0.33, { size: [4.5, Math.min(7.6, floor - 1), undefined], shade: shade * 1.05 }).put('steps', STONE, door, -0.4, 0.3, { size: [5, 1.2, undefined], shade: GRAY * 1.1 });
  return door;
}
/** Away from the door, and still on the wall. */
export const beside = (p: Plot, door: number, by: number) => Math.max(-p.w / 2 + 3, Math.min(p.w / 2 - 3, door + (door > 0 ? -by : by)));
const PAINTS = ['wood', 'wood', BLUE, RED, LEAFY, YELLOW] as const;
export const stack = (b: Raise, p: Plot) => { b.put('chimney', STONE, (p.place === 'left' ? -0.4 : p.place === 'alone' && b.rng() < 0.5 ? -0.4 : 0.4) * p.w, p.h + p.rise * 0.58, 0, { size: [4, p.rise * 0.42 + 5.5, 3.6], shade: GRAY }); };

/** A house in Lugard. */
function lugard(b: Raise, p: Plot) {
  const walls = shell(b, p, GRAY, 'tiles'), paint = b.pick(PAINTS), door = openings(b, p, walls, { paint, shade: b.between(0.95, 1.25), each: 10.5 });
  if (b.rng() < 0.4) dormer(b, b.pick([-0.18, 0, 0.18]) * p.w, 0.26, { ...p, up: p.h }, p.roof, TONE[p.roof], 1, 0.88);
  if (b.rng() < 0.5) walls.front.put('bench', 'wood', beside(p, door, 8), 0, 1.5, { size: [4.8, undefined, undefined] });
  if (b.rng() < 0.45) walls.front.put('barrel', 'wood', beside(p, door, 4.3), 0, 1.9);
  if (b.rng() < 0.25) walls.back.put('creeper', 'leaf', -p.w * 0.25, 0, 0.2, { size: [7, Math.min(15, p.h * 0.8), undefined], shade: 0.9 });
  stack(b, p);
}
/** A shop, with its counter let down to the street. */
function shop(b: Raise, p: Plot) {
  const walls = shell(b, p, GRAY, 'tiles'), side = b.rng() < 0.5 ? 1 : -1, floor = p.h / p.storeys, wide = Math.min(14, p.w - 9), x = -side * (p.w / 2 - wide / 2 - 1.2), paint = b.pick([BLUE, RED, LEAFY, YELLOW]);
  const door = openings(b, p, walls, { shade: 1.1, each: 9.5, skip: (at) => Math.abs(at - x) < wide / 2 + 3 }, side * (p.w / 2 - 3.6));
  walls.front.put('shopfront', paint, x, 0, 0.35, { size: [wide, Math.min(8.9, floor - 0.4), undefined], shade: b.between(0.95, 1.2) });
  if (b.rng() < 0.65) walls.front.put('awning', 'sail', x, 0, 0.5, { size: [wide, Math.min(9.3, floor + 0.2), undefined], shade: b.between(0.8, 1) });
  if (b.rng() < 0.5) walls.front.put('barrel', 'wood', door - side * 3.4, 0, 2.2, { size: [2, 2.7, 2] });
  stack(b, p);
}
/** Stables and storage for the wagon trade: great doors below, a hoist to the loft. */
function livery(b: Raise, p: Plot) {
  const walls = shell(b, p, GRAY * 0.95, 'tiles'), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 17));
  for (let i = 0; i < n; i++) walls.front.put('barn-door', 'wood', spot(p.w, n, i), 0, 0.35, { size: [Math.min(10.5, p.w / n - 3), 9, undefined], shade: b.between(0.9, 1.15) });
  for (let i = 1; i < n; i++) walls.front.put('trough', STONE, (i / n - 0.5) * p.w * 0.96, 0, 2.2, { size: [5.2, undefined, undefined], shade: GRAY * 1.1 });
  if (p.storeys > 1) { const h = b.rng() < 0.5 ? 0 : n - 1; for (let i = 0; i < n; i++) if (i === h) walls.front.put('hoist', 'wood', spot(p.w, n, i), floor + 0.4, 0.3, { size: [5.6, 9.2, undefined] }); else walls.front.put('window-small', 'wood', spot(p.w, n, i), floor + 3.4, 0.3, { shade: 1.1 }); }
  for (let i = 0; i < n + 1; i++) walls.back.put('window-small', 'wood', spot(p.w, n + 1, i), 5.4, 0.3, { shade: 1.1 });
  for (const k of open(p).slice(2)) walls[k].put('barn-door', 'wood', 0, 0, 0.35, { size: [8, 8.6, undefined] }).put('window-small', 'wood', 0, p.h + p.rise * 0.28, 0.3);
  walls.front.put('hitchrail', 'wood', 0, 0, 7.5);
}

/** One great chimney: outside the gable of a house that stands free, or through the ridge. */
export function hearth(b: Raise, p: Plot) {
  const free = open(p).slice(2), outside = free.length > 0 && b.rng() < 0.6, top = p.rise * 0.45 + 7.5;
  if (!outside) { b.put('chimney-great', STONE, (b.rng() < 0.5 ? -1 : 1) * b.between(0.12, 0.28) * p.w, p.h + p.rise * 0.55, 0, { size: [6.2, top, 4.6], shade: DEEP * 1.05, turn: Math.PI / 2, seen: 0 }); return; }
  const k = b.pick(free), s = k === 'left' ? -1 : 1;
  b.walls(p.w, p.deep)[k].put('breast', STONE, 0, 0, 0, { size: [undefined, p.h + 1, undefined], shade: DEEP * 1.03, seen: 0 });
  b.put('chimney-tall', STONE, s * (p.w / 2 + 0.55), p.h - 0.5, 0, { size: [6.2, p.rise + 7, 4.6], shade: DEEP * 1.05, turn: Math.PI / 2, seen: 0 });
}
/** A house in the hills: deep gray, steep for the snow. */
function hill(b: Raise, p: Plot) {
  const walls = shell(b, p, DEEP, 'tiles-steep'), paint = b.pick(['wood', 'wood', 'wood', LEAFY] as const), door = openings(b, p, walls, { paint, shade: b.between(1, 1.2), each: 11 });
  hearth(b, p);
  walls.back.put('firewood', 'wood', b.pick([-0.5, 0.5]) * p.w * 0.96 / Math.max(2, Math.round(p.w / 11)) * (Math.round(p.w / 11) % 2 ? 1 : 0), 0, 0.6, { size: [5.2, 3.4, undefined] });
  if (b.rng() < 0.2) walls.front.put('ladder', 'wood', beside(p, door, 7.5), 0, 1, { size: [undefined, Math.max(7.6, Math.min(22, p.h + 1)), undefined], seen: 4 });
  else if (b.rng() < 0.5) walls.front.put('bench', 'wood', beside(p, door, 7.5), 0, 1.5, { size: [4.8, undefined, undefined] });
  if (b.rng() < 0.4) walls.front.put('barrel', 'wood', beside(p, door, 4), 0, 1.9);
}
/** A low farmhouse with the barn under the same roof, for cattle and black-tailed sheep. */
function farm(b: Raise, p: Plot) {
  const side = b.rng() < 0.5 ? 1 : -1, barn = side * p.w * 0.27, walls = shell(b, p, DEEP * 1.1, 'tiles-steep'), half = p.w * 0.5;
  for (const [wall, s] of [[walls.front, 1], [walls.back, -1]] as const) {
    wall.put('barn-door', 'wood', s * barn, 0, 0.35, { size: [9, 8.4, undefined], shade: 1.05 }).put('window-small', 'wood', s * (barn + side * 8.2), 4.6, 0.3);
    const door = -s * side * half * 0.42; wall.put('door', 'wood', door, 0.6, 0.33, { size: [4.3, 7, undefined], shade: 1.15 });
    for (const x of [-7, 7]) wall.put('window', 'wood', door + x, 3, 0.3, { size: [5, 4.2, undefined], shade: 1.1 });
  }
  for (const k of open(p).slice(2)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.3, 0.3);
  b.put('chimney-great', STONE, -side * p.w * 0.16, p.h + p.rise * 0.55, 0, { size: [5.6, p.rise * 0.45 + 7.5, 4.2], turn: Math.PI / 2, shade: DEEP * 1.1, seen: 0 });
  walls.front.put('firewood', 'wood', -side * (p.w / 2 - 4), 0, 0.6, { size: [6, 3.8, undefined] });
  if (b.rng() < 0.6) walls.front.put('trough', STONE, barn - side * 8, 0, 3.5, { size: [5.4, undefined, undefined], shade: GRAY * 1.1 });
}

const CITY: Say[] = [
  { what: 'The houses are gray stone, under tiles of blue, red, purple or green.', basis: 'book', src: book('TFoH', 11) },
  { what: 'Every one of the broad streets is dusty, and many were never paved. Inns, stables and horse lots nearly outnumber the houses and shops.', basis: 'book', src: book('TFoH', 11) },
  { what: 'Shutters and doors are painted in many colours.', basis: 'guess', why: 'The books give colour to the roofs and the signs. A town that likes bright roofs may like bright shutters.' },
  SIZES,
];
const HILLS: Say[] = [
  { what: 'The stone is a deep gray, and each house has one prominent chimney.', basis: 'book', src: book('TGS', 27) },
  { what: 'The peaked roofs of tan tile are sloped for snowy winters. On several, men are replacing what the winter broke.', basis: 'book', src: book('TGS', 27) },
  { what: 'Some houses have an upper floor.', basis: 'book', src: book('TGS', 28) },
  { what: 'Other villages in the hills look like Hinderstap.', basis: 'inferred', src: book('TGS', 27), why: 'It is the only one whose houses are described.' },
  { what: 'Chimneys outside the gable or through the ridge, and firewood stacked behind.', basis: 'guess', why: 'So that neighbours differ, in a place with long winters.' },
  SIZES,
];
const four = { bodies: [STONE], roofs: [BLUE, RED, PURPLE, GREEN], quarter: ['city', 'outer'], pitch: [0.52, 0.62] } as const;
export const houses: House[] = [
  { id: 'lugard-house', name: 'House in Lugard', weight: 5, ...four, w: [24, 42], deep: [22, 30], storeys: [2, 2], says: CITY, build: lugard },
  { id: 'lugard-shop', name: 'Shop in Lugard', weight: 3, ...four, w: [24, 34], deep: [24, 30], storeys: [2, 3], says: [...CITY, { what: 'The window of one tailor’s shop is filthy.', basis: 'book', src: book('TFoH', 11) }], build: shop },
  { id: 'lugard-stable', name: 'Stable for the wagon trade', weight: 2, ...four, w: [36, 54], deep: [26, 34], storeys: [1, 2], says: CITY, build: livery },
  { id: 'hinderstap-house', name: 'House in Hinderstap', weight: 5, quarter: ['village'], bodies: [STONE], roofs: [TAN], pitch: [0.78, 0.92], w: [26, 42], deep: [20, 27], storeys: [1, 2], says: HILLS, build: hill },
  {
    id: 'murandian-farm', name: 'Hill farm', weight: 2, quarter: ['village'], bodies: [STONE], roofs: [TAN], pitch: [0.78, 0.9], w: [54, 68], deep: [20, 25], storeys: [1, 1],
    says: [
      { what: 'Farms south of Lugard have low houses and barns of gray stone, as often on a hillside as on the flat, and pastures without fences.', basis: 'book', src: book('ACoS', 12) },
      { what: 'The roofs are tan tile, as in Hinderstap.', basis: 'guess', why: 'The roofs of the farms are not told.' },
      { what: 'House and barn share one roof.', basis: 'guess', why: 'In hill country it saves a wall, and keeps the cattle near in a land of cattle raids.' },
      SIZES,
    ],
    build: farm,
  },
];
