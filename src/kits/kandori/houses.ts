// The ordinary houses of Kandor: strong villages near the Blight, Canluum with its clockmakers and jewellers, the poor streets
// inside the first ringwall of Chachin, and the tiled houses high on its mountains.
import type { House, Plot, Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { along, book, corners, dormer, frieze, house, lamps, LAMPS, line, lozenges, SIZES, spot, strongDoor, TILES, type Main, type Side, type Walls } from './build';
import { BLUE, BRICK, CREAM, DARK, GOLD, GRAY, GREEN, LEAFY, RED, ROSE, SEA, SLATE, STONE, tone, YELLOW } from './stuffs';
import { signs } from '../format';

const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
export const ends = (p: Plot) => open(p).slice(2);
export const PAINTS: readonly Mat[] = [LEAFY, SEA, YELLOW, ROSE, 'wood'];
const light = (m: Mat) => (m === STONE ? GRAY : 1);
export function shell(b: Raise, p: Plot, more: Partial<Main> = {}): { walls: Walls; m: Main } {
  const m: Main = { w: p.w, deep: p.deep, h: p.h, storeys: p.storeys, rise: p.rise, body: p.body, roof: p.roof, shade: light(p.body), skin: p.body === BRICK ? 'brick' : 'ashlar', as: true, ...more };
  return { walls: house(b, m, open(p), p.place), m };
}
export const stack = (b: Raise, p: Plot) => { b.put('chimney-stack', STONE, (p.place === 'left' ? -0.4 : p.place === 'alone' && b.rng() < 0.5 ? -0.4 : 0.4) * p.w, p.h + p.rise * 0.66, 0, { size: [6, p.rise * 0.34 + 5.5, undefined], turn: Math.PI / 2, shade: GRAY * 1.05 }); };
/** Away from the door, and still on the wall. */
const beside = (p: Plot, door: number, by: number) => Math.max(-p.w / 2 + 3, Math.min(p.w / 2 - 3, door + (door > 0 ? -by : by)));

/** A house in a village near the Blight. `strong` ones have arrow slits below, and a door to match. */
function village(b: Raise, p: Plot, strong: boolean) {
  const { walls } = shell(b, p), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 11)), i0 = Math.floor(b.rng() * n), door = spot(p.w, n, i0), paint = b.pick(PAINTS), shade = b.between(0.95, 1.15), wide = Math.min(5.7, p.w / n - 1);
  for (const k of open(p)) walls[k].bays('footing', p.body, along(k, p), 0, { size: [undefined, 1.8], shade: 1.06 });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) for (const wall of [walls.front, walls.back]) {
    const x = spot(p.w, n, i);
    if (!k && i === (wall === walls.front ? i0 : n - 1 - i0)) continue;
    if (!k && strong) for (const u of wide > 5 ? [-1.9, 1.9] : [0]) wall.put('arrowslit', p.body, x + u, 2.6, 0.2, { size: [undefined, Math.min(5.6, floor - 3.6), undefined], shade: 1.05 });
    else wall.put(strong ? 'window-shuttered' : 'window', paint, x, k * floor + floor * 0.3, 0.25, { size: [Math.min(strong ? 5.6 : 5.8, wide), Math.min(4.7, floor * 0.48), undefined], shade });
  }
  if (strong) strongDoor(walls.front, door, { wide: 4.8, high: Math.min(7.8, floor - 1.4), stone: p.body, bright: 1.1 });
  else walls.front.put('door', paint, door, 0.6, 0.3, { size: [4.6, Math.min(7.6, floor - 1), undefined], shade }).put('steps', p.body, door, -0.4, 0.3, { size: [5.2, 1.1, undefined], shade: 1.08 });
  walls.back.put(strong ? 'door-strapped' : 'door', 'wood', spot(p.w, n, n - 1 - i0), 0.4, 0.3, { size: [4.2, Math.min(7.2, floor - 1), undefined] });
  for (const k of ends(p)) walls[k].put(strong ? 'arrowslit' : 'window-small', strong ? p.body : 'wood', 0, p.h + p.rise * 0.2, 0.15, { size: strong ? [undefined, 5, undefined] : undefined });
  if (b.rng() < 0.6) lamps(walls.front, [door + (door > 0 ? -4 : 4)], Math.min(8, floor - 1.5));
  if (b.rng() < 0.4) walls.front.put('bench', 'wood', beside(p, door, 9), 0, 1.6, { size: [4.8, undefined, undefined] });
  if (b.rng() < 0.6) walls.back.put('firewood', 'wood', spot(p.w, n, i0), 0, 0.6, { size: [7, 4, undefined] });
  if (b.rng() < 0.4) walls.front.put('barrel', 'wood', beside(p, door, 4.6), 0, 2);
  stack(b, p);
}
/** A house in the city, or a shop with rooms over it. */
function city(b: Raise, p: Plot, shop: boolean) {
  const paint = b.pick(PAINTS.slice(0, 4)), shade = b.between(1, 1.2), other = p.roof === RED ? GREEN : p.roof === GREEN ? GOLD : CREAM, { walls } = shell(b, p, { tiles: [p.roof, other] }), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 9.5));
  const side = b.rng() < 0.5 ? 1 : -1, wide = Math.min(15, p.w - 9), sx = -side * (p.w / 2 - wide / 2 - 1.3), door = shop ? side * (p.w / 2 - 3.6) : spot(p.w, n, Math.floor(b.rng() * n));
  if (p.storeys > 2) line(walls, p, 'band', STONE, floor + 0.2, ['front']);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p.w, n, i), size = [Math.min(5.8, p.w / n - 0.8), Math.min(5, floor * 0.47), undefined] as const;
    if (k || (!shop && Math.abs(x - door) > 4)) walls.front.put('window', paint, x, (k + 0.28) * floor, 0.25, { size, shade });
    if (k || i) walls.back.put('window', 'wood', x, (k + 0.28) * floor, 0.25, { size, shade: 1.05 });
  }
  walls.back.put('door', 'wood', spot(p.w, n, 0), 0.4, 0.3, { size: [4.2, Math.min(7.4, floor - 1), undefined] });
  walls.front.put('door', paint, door, 0.6, 0.3, { size: [4.5, Math.min(7.7, floor - 1), undefined], shade }).put('steps', STONE, door, -0.4, 0.3, { size: [5, 1.1, undefined], shade: GRAY * 1.15 });
  if (shop) {
    walls.front.put('shopfront', paint, sx, 0, 0.3, { size: [wide, Math.min(8.9, floor - 0.5), undefined], shade });
    const trade = b.rng();
    if (trade < 0.35) signs(walls.front, door - side * 3, floor - 0.6, [['clock-face', 'whitestone', 1], ['clock-hands', DARK, 1]], DARK);
    else if (trade < 0.65) signs(walls.front, door - side * 3, floor - 0.6, [['gem', b.pick([RED, BLUE, GREEN]), 1.8]]);
    else walls.front.put('awning', 'sail', sx, 0, 0.5, { size: [wide, Math.min(9.3, floor + 0.3), undefined], shade: b.between(0.85, 1) });
  }
  lamps(walls.front, [shop ? sx : beside(p, door, 5)], floor + (shop ? 0.9 : -1.9));
  for (const k of ends(p)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.25, 0.2);
  if (b.rng() < 0.5) dormer(b, b.pick([-0.18, 0, 0.18]) * p.w, 0.24, { ...p, up: p.h }, p.roof, tone(p.roof), 1, 0.9);
  stack(b, p);
}
/** Down in the Deeps, and inside the first ringwall of Chachin: bright roofs over walls nobody looks after. */
function poor(b: Raise, p: Plot) {
  const { walls } = shell(b, p), floor = p.h / p.storeys, n = Math.max(2, Math.round(p.w / 9)), i0 = Math.floor(b.rng() * n), door = spot(p.w, n, i0), paint = b.pick(PAINTS), shade = b.between(0.6, 0.85);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p.w, n, i), y = (k + 0.3) * floor, high = Math.min(4.6, floor * 0.46), t = b.rng();
    if (k || i !== i0) { if (t < 0.45) walls.front.put('window-broken', paint, x, y, 0.25, { size: [undefined, high, undefined], shade: shade * 1.1 }); else walls.front.put('window', paint, x, y, 0.25, { size: [Math.min(5.4, p.w / n - 0.6), high, undefined], shade }); }
    if ((k || i) && b.rng() < 0.7) walls.back.put('window-broken', 'wood', x, y, 0.25, { size: [undefined, high, undefined], shade: 0.9 });
  }
  walls.front.put('door', paint, door, 0.3, 0.3, { size: [4.3, Math.min(7.3, floor - 1), undefined], shade });
  walls.back.put('door', 'wood', spot(p.w, n, 0), 0.3, 0.3, { size: [4, Math.min(7.2, floor - 1), undefined], shade: 0.85 });
  for (const k of ends(p)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.25, 0.2, { shade: 0.85 });
  lamps(walls.front, [beside(p, door, 4.5)], floor - 1.9);
  if (b.rng() < 0.45) { const x = beside(p, door, 10); walls.front.put('table', 'wood', x, 0, 3.4, { size: [6, undefined, undefined], shade: 0.9 }); for (let i = 0; i < 3; i++) walls.front.put('box', b.pick([ROSE, LEAFY, YELLOW]), x - 1.9 + i * 1.9, 2.5, 3.4, { size: [1.3, 0.5 + 0.5 * b.rng(), 1.5], seen: 2 }); }
  if (b.rng() < 0.4) walls.front.put('barrel', 'wood', beside(p, door, 4.4), 0, 1.9, { shade: 0.85 });
  stack(b, p);
}
/** A rich merchant's or banker's house: tile from the ground to the ridge. */
function tiled(b: Raise, p: Plot) {
  const light = tone(p.body), on = p.body === GOLD ? RED : p.body === CREAM ? BLUE : p.body === BLUE ? CREAM : GOLD, two = p.roof === p.body ? on : p.body;
  const walls = b.walls(p.w, p.deep), floor = p.h / p.storeys, free = open(p), n = Math.max(3, 2 * Math.floor(p.w / 20) + 1), mid = (n - 1) / 2;
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade: light });
  b.roof('tiles', p.roof, { ...p, up: p.h, as: 'roof', shade: tone(p.roof) }).gables(p.body, { ...p, up: p.h, as: 'roof', shade: light });
  lozenges(b, p, two);
  for (const k of free) if (k !== 'back') {
    walls[k].bays('footing', STONE, along(k, p), 0, { size: [undefined, 2], shade: GRAY * 1.2 });
    for (let s = 0; s < p.storeys; s++) { walls[k].bays('glaze', p.body, along(k, p), s * floor, { size: [undefined, floor], seen: 8, shade: light }); walls[k].bays('glaze-figure', on, along(k, p), s * floor, { size: [undefined, floor], z: 0.02, seen: 6, shade: tone(on) }); }
  }
  frieze(walls, p, [on, p.body], ['front', 'back'], p.h - floor - 0.5);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p.w, n, i), y = k * floor + 1.8, high = Math.min(7.4, floor - 2.4);
    if (k || i !== mid) { walls.front.put('surround', 'whitestone', x, y, 0.3, { size: [4.9, high, undefined] }).put('casement', 'wood', x, y + high * 0.08, 0.38, { size: [3.2, high * 0.75, undefined] }); }
    if (k === 1 && i === mid) walls.front.put('balcony', DARK, x, y - 1.9, 0.3, { size: [8, undefined, undefined], shade: 1.2 });
    if (i % 2 === mid % 2 && (k || i !== mid)) walls.back.put('window-tall', 'whitestone', x, y + 0.6, 0.25, { size: [undefined, Math.min(6.4, high), undefined] });
  }
  const k = Math.min(11, floor + 0.2) / 11.2;
  walls.front.put('portal', 'whitestone', 0, 0.6, 0.2, { size: [undefined, 11.2 * k, undefined] }).put('door-arched', 'wood', 0, 0.6, 0.35, { size: [undefined, 9.8 * k, undefined], shade: 1.15 }).put('steps', 'whitestone', 0, -0.4, 0.4, { size: [6.6, 1.1, 2.9] });
  walls.back.put('door', 'wood', 0, 0.5, 0.35);
  lamps(walls.front, [-5.2, 5.2], floor - 3.4);
  for (const k of ends(p)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.25, 0.25);
  stack(b, p);
}
/** In the Deeps of Canluum every house and inn is a gray cube under slate. */
function cube(b: Raise, p: Plot) {
  const walls = b.walls(p.w, p.deep), floor = p.h / p.storeys, n = Math.max(3, Math.round(p.w / 10)), i0 = Math.floor(b.rng() * n), door = spot(p.w, n, i0), paint = b.pick(PAINTS), shade = b.between(0.85, 1.1);
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade: GRAY }).hip('slate-hip', p.roof, { ...p, up: p.h, as: 'roof', shade: tone(p.roof) });
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const wide = along(k, p), m = k === 'front' || k === 'back' ? n : Math.max(2, Math.round(p.deep / 12));
    for (let s = 0; s < p.storeys; s++) { walls[k].bays('ashlar', p.body, wide, s * floor, { size: [undefined, floor], seen: 0, shade: GRAY }); for (let i = 0; i < m; i++) if ((k === 'front' || k === 'back' ? s || i !== i0 : s && (i + s) % 2)) walls[k].put('window', k === 'front' ? paint : 'wood', spot(wide, m, i), (s + 0.28) * floor, 0.25, { size: [5.4, Math.min(4.8, floor * 0.47), undefined], shade }); }
  }
  corners(walls, p, STONE, ['front']);
  walls.front.put('door', paint, door, 0.6, 0.3, { size: [4.5, Math.min(7.6, floor - 1), undefined], shade }).put('steps', STONE, door, -0.4, 0.3, { shade: GRAY * 1.15 }); walls.back.put('door', 'wood', door, 0.4, 0.3, { size: [4.2, Math.min(7.4, floor - 1), undefined] });
  lamps(walls.front, [beside(p, door, 5)], floor - 1.9);
  b.put('chimney-stack', STONE, p.w * 0.1, p.h + p.rise * 0.6, 0, { size: [6, p.rise * 0.4 + 6, undefined], shade: GRAY * 1.05 });
  if (b.rng() < 0.5) walls.front.put('barrel', 'wood', beside(p, door, 4.4), 0, 2);
}

const MANALA: Say[] = [
  { what: 'The houses are stone under red or green tile.', basis: 'book', src: book('NS', 20) },
  { what: 'The first village east of Canluum has houses of two storeys under tile roofs.', basis: 'book', src: book('NS', 19) },
  { what: 'Solid shutters, painted, a lamp by the door, and wood stacked behind.', basis: 'guess', why: 'The Blight is a night’s run away, and the winters are long.' },
  SIZES,
];
export const CANLUUM: Say[] = [
  { what: 'Canluum is built of stone and brick, on paved streets that wind round high hills.', basis: 'book', src: book('NS', 15) },
  { what: 'The roofs are of many colours.', basis: 'inferred', src: book('NS', 17, ['NS', 22]), why: 'Its best inn has green tile, and Chachin has tile of every colour. Only the inns of its low quarter are said to have slate.' },
  LAMPS, TILES, SIZES,
];
export const roofs = [RED, GREEN], fits = { pitch: [0.72, 0.84] } as const;
export const houses: House[] = [
  { id: 'strong-house', name: 'Village house with arrow slits', weight: 5, quarter: ['village'], ...fits, bodies: ['stone'], roofs, w: [28, 46], deep: [22, 30], storeys: [2, 2], says: [{ what: 'So near the Blight many houses are strongpoints against Trollocs, as the inns are.', basis: 'book', src: book('NS', 20) }, { what: 'Like the inn of Manala they have arrow slits below in place of windows, and a door of heavy planks.', basis: 'inferred', src: book('NS', 20), why: 'The slits are told of the inn. Houses that serve the same end would have them too.' }, ...MANALA], build(b, p) { village(b, p, true); } },
  { id: 'village-house', name: 'Village house', weight: 4, quarter: ['village'], ...fits, bodies: ['stone'], roofs, w: [26, 42], deep: [22, 28], storeys: [1, 2], says: MANALA, build(b, p) { village(b, p, false); } },
  { id: 'city-house', name: 'House in Canluum', weight: 4, quarter: ['city'], ...fits, bodies: [STONE, STONE, BRICK], roofs: [RED, GREEN, GREEN, BLUE, GOLD], w: [24, 42], deep: [24, 32], storeys: [2, 3], says: CANLUUM, build(b, p) { city(b, p, false); } },
  { id: 'city-shop', name: 'Shop in Canluum', weight: 4, quarter: ['city'], ...fits, bodies: [STONE, STONE, BRICK], roofs: [RED, GREEN, GREEN, BLUE, GOLD], w: [25, 36], deep: [24, 32], storeys: [2, 3], says: [...CANLUUM, { what: 'The hills round the city are full of gems, and its clockmakers are among the best there are.', basis: 'book', src: book('NS', 15) }, { what: 'Some hang out a clock or a cut stone for a sign.', basis: 'guess', why: 'Those are the two trades that the book praises.' }], build(b, p) { city(b, p, true); } },
  { id: 'deeps-house', name: 'House in the Deeps', weight: 4, quarter: ['outer'], shape: 'hip', pitch: [0.42, 0.52], bodies: [STONE], roofs: [SLATE], w: [30, 40], deep: [28, 34], storeys: [2, 3], says: [{ what: 'The hollows by the north wall of Canluum are all shops, taverns, inns, stables and wagon yards, and have no palaces.', basis: 'book', src: book('NS', 16) }, { what: 'The house is a cube of gray stone with a slate roof.', basis: 'inferred', src: book('NS', 16), why: 'That is how the book draws three inns in a row there.' }, LAMPS, SIZES], build: cube },
  { id: 'poor-house', name: 'House inside Chachin’s first wall', weight: 5, quarter: ['outer'], ...fits, bodies: ['stone'], roofs: [RED, GREEN, BLUE, GOLD], w: [20, 32], deep: [22, 28], storeys: [2, 3], says: [{ what: 'The stone houses are shabby under bright tile. Paint cracks on doors and window frames, and panes are broken.', basis: 'book', src: book('NS', 23) }, { what: 'Shopkeepers set out their goods on tables in front, and guard them with cudgels.', basis: 'book', src: book('NS', 23) }, LAMPS, SIZES], build: poor },
  { id: 'tiled-house', name: 'Merchant’s house high in Chachin', weight: 5, quarter: ['inner'], ...fits, bodies: [GREEN, CREAM, GOLD, RED, BLUE], roofs: [RED, GREEN, BLUE], w: [36, 50], deep: [28, 34], storeys: [2, 3], says: [{ what: 'Merchants and bankers live up here. Bright tile covers their walls.', basis: 'book', src: book('NS', 22) }, { what: 'Glazed roof tiles of many colours shine in the noon sun.', basis: 'book', src: book('NS', 22) }, { what: 'Lozenges, on walls and roofs.', basis: 'guess', why: 'The book sees patterns only on the king’s palace, and does not say what they are.' }, LAMPS, { what: 'Balconies of iron and frames of white stone.', basis: 'guess', why: 'The palace has many balconies. Plain white keeps the colours apart.' }, SIZES], build: tiled },
];
