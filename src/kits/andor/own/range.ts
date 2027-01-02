// More of the houses that a town of Andor would have, so that a street isn't one house over and over. None is described in
// the books. They keep to what the books do say, brick, stone and plaster under red tile, and take their shapes from old
// English towns: shops one room wide, timbered fronts older than the brick beside them, lodgings with galleries behind, a
// coach way into a court, and even terraces.
import type { House, Plot, Raise, Say } from '../../format';
import { BRICK, DARK, OLD, SLATE, SLATED, TILE } from '../mats';
import { clad, corners, dormer, entrance, lamp, line, tall, type Walls } from '../shell';
import { many, open, shell, skin, spot, stack, TILED } from '../house-parts';

const MADE = (what: string, why: string): Say[] => [
  { what, basis: 'guess', why },
  { what: 'Brick, stone and white plaster under red tile, as the books tell of the city.', basis: 'inferred', src: [{ book: 'EotW', ch: 35 }, { book: 'TFoH', ch: 19 }], why: 'The books describe the quarter and no house like this one.' },
];

/** One room wide: the whole front is a shop, and the family lives up the stairs behind it. */
function narrowShop(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, trim = 'whitestone', side = b.rng() < 0.5 ? -1 : 1;
  skin(p, walls);
  const wide = Math.min(15, p.w - 5.6), at = -side * (p.w / 2 - wide / 2 - 0.5);
  front.put('shopfront', 'wood', at, 0, 0.2, { size: [wide, Math.min(9.4, floor - 0.5), undefined], shade: b.between(0.9, 1.35) });
  if (b.rng() < 0.6) front.put('awning', 'sail', at, 0, 0.5, { size: [wide, Math.min(9.8, floor), undefined], shade: b.between(0.9, 1.1) });
  front.put('door', 'wood', side * (p.w / 2 - 2.6), 0.3, 0.25, { size: [3.8, 7.4, undefined], shade: b.between(0.9, 1.2) });
  const bay = b.rng() < 0.5;
  for (let k = 1; k < p.storeys; k++) {
    const y = k * floor;
    if (bay && k === 1) { front.put('oriel', 'wood', 0, y - 0.4, 0.1, { size: [undefined, Math.min(12, floor + 1.4), undefined], shade: b.between(1, 1.3) }); continue; }
    for (const x of [-0.24, 0.24]) tall(front, x * p.w, y + 1.6, trim, Math.min(7.2, floor - 2.5), 4.2);
  }
  line(walls, p, 'cornice', trim, p.h - 2, ['front']);
  for (let k = 0; k < p.storeys; k++) back.put(k ? 'window-tall' : 'door', 'wood', k % 2 ? 2.6 : -2.6, k * floor + (k ? 2.6 : 0.2), 0.2, { size: [3.8, k ? Math.min(6, floor - 4) : 7.2, undefined] });
  dormer(b, 0, 0.22, { ...p, up: p.h }, p.roof, TILED, 1, 1);
  stack(b, p, side * 0.36, false);
}

/** Older than the brick beside it: stone below, and above that timber and plaster, each floor leaning out a little. */
function timbered(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, n = many(p, 9.5), free = open(p), door = b.rng() < 0.5 ? 0 : n - 1;
  for (const k of free) {
    const long = k === 'front' || k === 'back' ? p.w : p.deep;
    walls[k].bays('ashlar', 'stone', long, 0, { size: [undefined, floor, undefined], seen: 0 });
    for (let f = 1; f < p.storeys; f++) walls[k].bays('frame-wall', 'wood', long, f * floor, { size: [undefined, floor, undefined], seen: 0, shade: 0.9 });
  }
  front.bays('jetty', 'wood', p.w, floor - 2.9, { size: [undefined, 3, 3.2], seen: 4, shade: 0.85 });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i);
    if (!k && i === door) front.put('door', 'wood', x, 0.4, 0.35, { size: [4.4, 7.4, undefined], shade: 0.85 }).put('steps', 'stone', x, -0.5, 0.3, { size: [5, 1, undefined] });
    else front.put('window', 'wood', x, k * floor + 3, 0.5, { size: [6.4, Math.min(5, floor - 4.6), undefined], shade: b.between(0.9, 1.1) });
    if (i < 2 && (k || i)) back.put('window', 'wood', x, k * floor + 3, 0.4, { size: [5.4, Math.min(4.6, floor - 4.8), undefined] });
  }
  back.put('door', 'wood', -p.w * 0.25, 0.2, 0.35, { size: [4, 7.2, undefined] });
  // A wide gable looks at the street out of the middle of the roof.
  dormer(b, 0, 0.16, { ...p, up: p.h }, p.roof, TILED, 1, 1.25);
  if (b.rng() < 0.5) front.put('bench', 'wood', spot(p, n, door ? 0 : n - 1), 0, 1.5, { size: [4.8, undefined, undefined] });
  stack(b, p, b.rng() < 0.5 ? -0.3 : 0.3, true);
}

/** Rooms to let, a family to each or two. They are reached from galleries along the back. */
function lodgings(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, n = many(p, 9) | 1;
  skin(p, walls);
  for (let k = 1; k < p.storeys; k++) line(walls, p, 'band', p.body === BRICK ? 'stone' : p.body, k * floor - 0.3, ['front']);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) if (k || Math.abs(spot(p, n, i)) > 8.5) front.put('window', 'wood', spot(p, n, i), k * floor + 3, 0.25, { size: [4.9, Math.min(5.2, floor - 4.2), undefined], shade: b.between(0.8, 1.15) });
  front.put('coach-arch', 'stone', 0, 0, 0.1, { size: [11.8, 11.8, undefined] }).put('box', DARK, 0, 0, 0.12, { size: [7.4, 7.4, 0.2], shade: 0.4, seen: 5 });
  for (let k = 1; k < p.storeys; k++) back.bays('gallery', 'wood', p.w - 1, k * floor, { size: [undefined, Math.min(floor, 10.4), 4.9], seen: 6, shade: b.between(0.8, 0.95) });
  for (let k = 0; k < p.storeys; k++) for (const x of [-0.3, 0.3]) back.put('door', 'wood', x * p.w, k * floor + 0.1, 0.2, { size: [3.8, 7, undefined], shade: b.between(0.75, 1.2), seen: 3 });
  if (b.rng() < 0.7) back.put('laundry', 'sail', p.w * 0.17, floor * (p.storeys - 1) - 0.15, 5.4, { shade: b.between(0.85, 1.05) });
  stack(b, p, 0.3, true);
  for (const x of [-0.16]) dormer(b, x * p.w, 0.26, { ...p, up: p.h }, p.roof, TILED, 1, 0.85);
}

/** A merchant's: an arch for carts into the court behind, and the good rooms over it. */
function courtHouse(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, trim = 'whitestone', side = b.rng() < 0.5 ? -1 : 1, at = side * (p.w / 2 - 10), n = many(p, 9.4);
  skin(p, walls);
  corners(walls, p, trim, ['front']);
  front.put('coach-arch', trim, at, 0, 0.1, { size: [13.4, 12.4, undefined] }).put('coach-doors', 'wood', at, 0, 0.15, { size: [9.6, 11.1, undefined], shade: b.between(0.8, 1.2) });
  back.put('barn-door', 'wood', -at, 0, 0.25, { size: [10, Math.min(9.4, floor - 0.6), undefined], shade: 0.9 });
  line(walls, p, 'cornice', trim, p.h - 2, ['front']);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i), arch = Math.abs(x - at) < 10.5;
    if (k || !arch) tall(front, x, k * floor + (k === 1 && arch ? 3.2 : 1.7), trim, k === 1 && arch ? 6.2 : Math.min(7.6, floor - 2.5), 4.8);
    if (i % 2 === 0 && (k || Math.abs(x + at) > 8)) back.put('window-tall', 'wood', x, k * floor + 2.5, 0.22, { size: [undefined, Math.min(6, floor - 4), undefined] });
  }
  if (p.storeys > 1) front.put('balcony', DARK, -at * 0.2, floor - 0.1, 0.15, { size: [9, 3.7, 3.2] });
  lamp(front, at - side * 8.4, 6);
  for (const x of [-0.28, 0.02, 0.3]) dormer(b, x * p.w, 0.24, { ...p, up: p.h }, p.roof, TILED, 1, 0.95);
  for (const x of [-0.42, 0.42]) stack(b, p, x, true);
}

/** Built in one go by one master: every house the same as the next, up the steps of the hills. */
function terrace(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, trim = 'whitestone', n = Math.max(3, many(p, 7.8)), step = (p.storeys * 7) % 2;
  skin(p, walls);
  walls.front.bays('ashlar', 'stone', p.w, 0, { size: [undefined, floor, undefined], seen: 0, z: 0.1 });
  for (let k = 1; k < p.storeys; k++) line(walls, p, 'band', trim, k * floor - 0.3, ['front']);
  line(walls, p, 'cornice', trim, p.h - 2, ['front']);
  const door = step ? 0 : n - 1;
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i);
    if (!k && i === door) { front.put('door', 'wood', x, 0.9, 0.3, { size: [4.2, 7, undefined], shade: b.between(0.8, 1.4) }).put('steps', trim, x, -0.1, 0.3, { size: [5.6, 1.1, 2.9] }); if (floor > 10.6) front.put('fanlight', trim, x, 8, 0.25, { size: [4.4, Math.min(2.3, floor - 8.7), undefined] }); continue; }
    tall(front, x, k * floor + 1.7, trim, Math.max(6.4, Math.min(7.8, floor - 2.4) * (k === p.storeys - 1 ? 0.9 : 1)), 4.4);
    if (!k) front.put('rails', DARK, x, 0, 3, { size: [Math.min(7.4, p.w / n), undefined, undefined], shade: 0.6, seen: 2.4 });
  }
  for (let k = 0; k < p.storeys; k++) for (const x of [-0.25, 0.25]) if (k || x > 0) back.put('window-tall', 'wood', x * p.w, k * floor + 2.5, 0.22, { size: [undefined, Math.min(6, floor - 4), undefined] });
  back.put('door', 'wood', -p.w * 0.25, 0.2, 0.2, { size: [4, 7.2, undefined] });
  stack(b, p, p.place === 'left' ? -0.42 : 0.42, true);
}

/** A tall plain house of cut stone in a street of them, near the Palace: no shop, a good door, and the best rooms up one flight. */
function innerRow(b: Raise, p: Plot) {
  const walls = shell(b, p, 'slates'), { front, back } = walls, floor = p.h / p.storeys, trim = 'whitestone', n = Math.max(2, many(p, 8.6)), door = b.rng() < 0.5 ? 0 : n - 1;
  clad(walls, p, 'ashlar', p.body, open(p));
  line(walls, p, 'band', trim, floor + 0.2, ['front']); line(walls, p, 'cornice', trim, p.h - 2, ['front']);
  if (b.rng() < 0.5) corners(walls, p, trim, ['front']);
  entrance(front, spot(p, n, door), trim, Math.min(10.8, floor + 0.2));
  if (b.rng() < 0.6) lamp(front, spot(p, n, door) + (door ? -4.4 : 4.4), 5.8);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) if (k || i !== door) tall(front, spot(p, n, i), k * floor + 1.7, trim, Math.max(6.2, Math.min(7.8, floor - 2.3) * (k > 2 ? 0.88 : 1)), 4.7);
  if (b.rng() < 0.45) front.put('balcony', DARK, spot(p, n, door ? 0 : n - 1), floor - 0.05, 0.15, { size: [8.4, 3.7, 3] });
  // The yard side is plainer, as it was in any such house: one window to a floor, over the stairs and then over the door.
  for (let k = 0; k < p.storeys; k++) back.put('window-tall', 'wood', (k % 2 ? -0.25 : 0.25) * p.w, k * floor + 2.5, 0.22, { size: [undefined, Math.min(6, floor - 4), undefined] });
  back.put('door', 'wood', -p.w * 0.25, 0.2, 0.2, { size: [4, 7.2, undefined] });
  if (b.rng() < 0.4) for (const x of n > 2 ? [-0.22, 0.22] : [0]) dormer(b, x * p.w, 0.26, { ...p, up: p.h }, p.roof, SLATED, 1, 0.9);
  if (p.place !== 'middle' || b.rng() < 0.45) stack(b, p, p.place === 'left' ? -0.42 : 0.42, true); // in a row, neighbours share the one on the wall between them
}
/** Stables with rooms over them, kitchens and workshops: what the great houses need near by, under a roof that stays low. */
function innerLow(b: Raise, p: Plot) {
  const walls = shell(b, p, p.roof === SLATE ? 'slates' : 'tiles'), { front, back } = walls, floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, wide = p.w > 24 && floor > 11 && b.rng() < 0.6, at = side * p.w * 0.22;
  clad(walls, p, 'ashlar', p.body, open(p));
  if (wide) front.put('coach-doors', 'wood', at, 0, 0.2, { size: [9.4, Math.min(11, floor - 0.6), undefined], shade: b.between(0.85, 1.15) }); else front.put('window', 'wood', at, 3, 0.25, { size: [5.6, Math.min(5, floor - 4.2), undefined] });
  front.put('door', 'wood', -side * p.w * 0.28, 0.3, 0.25, { size: [4.2, Math.min(7.4, floor - 1), undefined], shade: b.between(0.85, 1.25) });
  for (let k = 1; k < p.storeys; k++) for (const x of [-0.26, 0.26]) front.put('window', 'wood', x * p.w, k * floor + 2.9, 0.25, { size: [5.2, Math.min(4.8, floor - 4.2), undefined] });
  for (let k = 0; k < p.storeys; k++) back.put('window', 'wood', side * p.w * 0.24, k * floor + 3, 0.25, { size: [5, Math.min(4.6, floor - 4.4), undefined] });
  back.put('door', 'wood', -side * p.w * 0.24, 0.2, 0.25, { size: [4, Math.min(7.2, floor - 1), undefined] });
  stack(b, p, -side * 0.36, false);
}

/** Work goes on behind wide doors on the ground floor. Goods go up by the hoist to the loft. */
function workHouse(b: Raise, p: Plot) {
  const timber = p.body === 'wood', walls = shell(b, p, p.roof === SLATE ? 'slates' : 'tiles'), { front, back } = walls, floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, at = side * p.w * 0.2;
  cover(walls, p, timber);
  front.put('barn-door', 'wood', at, 0, 0.35, { size: [Math.min(12, p.w * 0.42), Math.min(9.4, floor - 0.6), undefined], shade: 0.95 }).put('door', 'wood', -side * p.w * 0.32, 0.3, 0.35, { size: [4, 7.2, undefined] });
  if (p.storeys > 1) front.put('hoist', 'wood', at, floor + 0.6, 0.2, { size: [5.6, Math.min(11, floor + 1), undefined] }).put('window', 'wood', -side * p.w * 0.28, floor + 3, 0.3, { size: [5.4, Math.min(4.6, floor - 4.8), undefined] });
  back.put('barn-door', 'wood', -at, 0, 0.35, { size: [9, 8.6, undefined], shade: 0.9 });
  for (const x of [0.3, 0]) back.put('window', 'wood', x * p.w * side, (p.storeys - 1) * floor + 3, 0.3, { size: [5, Math.min(4.4, floor - 4.8), undefined] });
  front.put('sacks', 'sail', -side * p.w * 0.06, 0, 2, { shade: 0.85 });
  stack(b, p, -side * 0.36, false);
}
/** Beer: a hot, wet trade. The steam goes out through slats along the ridge. */
function brewhouse(b: Raise, p: Plot) {
  const timber = p.body === 'wood', walls = shell(b, p, p.roof === SLATE ? 'slates' : 'tiles'), { front, back } = walls, floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1;
  cover(walls, p, timber);
  front.put('barn-door', 'wood', 0, 0, 0.35, { size: [10, Math.min(9.4, floor - 0.6), undefined], shade: 0.9 });
  for (let k = 0; k < p.storeys; k++) for (const x of [-0.34, 0.34]) { front.put('window', 'wood', x * p.w, k * floor + 3.2, 0.3, { size: [5.4, Math.min(4.6, floor - 4.8), undefined] }); back.put('window-small', 'wood', x * p.w, k * floor + 4, 0.25); }
  back.put('door', 'wood', 0, 0.2, 0.35, { size: [4.2, 7.2, undefined] });
  for (const x of [1, 2, 3]) front.put('barrel', 'wood', side * (p.w * 0.12 + 2 + x * 2.3), 0, 2, { shade: b.between(0.85, 1.1) });
  b.put('vent', 'wood', -side * p.w * 0.12, p.h + p.rise - 0.9, 0, { shade: 0.9, seen: 6 });
  b.put('chimney-stack', BRICK, side * p.w * 0.36, p.h + p.rise * 0.55, 0, { size: [undefined, p.rise * 0.45 + 9, undefined], turn: Math.PI / 2 });
}
function cover(walls: Walls, p: Plot, timber: boolean) { if (timber) { clad(walls, p, 'boards', p.body, open(p)); line(walls, p, 'footing', 'stone', 0, open(p), 1.6); } else skin(p, walls); }

const INNER: Say[] = [
  { what: 'Plain houses of stone under slate stand among small palaces and towers, on streets that wind with the hills.', basis: 'book', src: [{ book: 'KoD', ch: 31 }] },
  { what: 'Around the Palace they stand wall to wall.', basis: 'inferred', src: [{ book: 'EotW', ch: 39 }, { book: 'TDR', ch: 46 }], why: 'Rand climbed the Palace’s own garden wall without a notion of whose it was. That is hard to believe of a hill standing in open ground, and easy in a crowded street.' },
];
const ACTS = 'Streets in old English towns mixed houses of many ages and widths, and this is one of the kinds that stood in them.';
export const range: House[] = [
  { id: 'narrow-shop', name: 'Narrow shop in the New City', weight: 1.5, quarter: ['city'], bodies: [BRICK, 'whitestone', 'stone'], roofs: [TILE], w: [17, 23], deep: [30, 40], storeys: [3, 4], pitch: [0.52, 0.64], says: MADE('One room wide and deep: the shop takes the whole front, and the family lives above it.', ACTS), build: narrowShop },
  { id: 'timbered-house', name: 'Old timbered house', weight: 2, quarter: ['city', 'outer'], bodies: ['whitestone'], roofs: [TILE], w: [22, 34], deep: [24, 32], storeys: [2, 3], pitch: [0.58, 0.7], says: MADE('Stone below, and timber and plaster above it on brackets, left from before the brick came.', ACTS), build: timbered },
  { id: 'lodgings', name: 'Lodging house', weight: 2, quarter: ['city'], bodies: [BRICK, BRICK, 'stone'], roofs: [TILE], w: [34, 44], deep: [32, 40], storeys: [4, 5], pitch: [0.44, 0.52], says: MADE('Many small rooms to let, reached by galleries along the back.', 'A city this full houses many people who own no house. Galleried lodgings stood in old London.'), build: lodgings },
  { id: 'court-house', name: 'House with a court', weight: 2, quarter: ['city'], bodies: ['stone', BRICK, 'whitestone'], roofs: [TILE], w: [42, 54], deep: [28, 36], storeys: [2, 3], pitch: [0.46, 0.54], says: MADE('An arch lets carts through to the court behind, and the best rooms lie over it.', ACTS), build: courtHouse },
  { id: 'terrace-house', name: 'Terrace on a hill', weight: 3, quarter: ['city'], bodies: ['stone', 'whitestone', BRICK], roofs: [TILE], w: [22, 28], deep: [30, 36], storeys: [3, 3], pitch: [0.46, 0.52], says: MADE('Alike as sisters, with rails before them, because one master built the whole row.', 'Caemlyn climbs its hills in steps, and even rows suit streets that are all steps.'), build: terrace },
  { id: 'inner-row', name: 'Tall house near the Palace', weight: 6, quarter: ['inner'], bodies: ['stone', 'stone', 'whitestone'], roofs: [SLATE], w: [22, 30], deep: [34, 42], storeys: [2, 5], pitch: [0.44, 0.52], says: [...INNER, { what: 'Its height, its door and its balcony.', basis: 'guess', why: 'Land near a palace is dear, so people build up.' }], build: innerRow },
  { id: 'inner-low', name: 'Coach house in the Inner City', weight: 0.6, quarter: ['inner'], bodies: ['stone', 'whitestone'], roofs: [SLATE, TILE], w: [22, 32], deep: [26, 30], storeys: [1, 2], pitch: [0.46, 0.52], says: [{ what: 'The Inner City was laid out to be looked at from its streets, and what stands before a view is kept low.', basis: 'inferred', src: [{ book: 'EotW', ch: 39 }], why: 'Rand comes on one view after another as the streets curve, and from the wall he sees over rooftops to the plaza.' }, { what: 'Coaches and horses below, and rooms for those who mind them above.', basis: 'guess', why: 'Great houses need stables near by, and a stable loses nothing by a low roof.' }], build: innerLow },
  { id: 'work-house', name: 'Workshop with a loft', weight: 2, quarter: ['outer'], bodies: [BRICK, 'stone'], roofs: [TILE], w: [26, 36], deep: [24, 32], storeys: [2, 2], pitch: [0.52, 0.62], says: MADE('Wide doors for the work, and a hoist to the loft.', ACTS), build: workHouse },
  { id: 'brewhouse', name: 'Brewhouse', weight: 0.5, quarter: ['outer'], bodies: [BRICK, 'stone'], roofs: [TILE], w: [36, 46], deep: [26, 34], storeys: [2, 2], pitch: [0.5, 0.58], says: MADE('Steam leaves through slats on the ridge, and barrels wait at the doors.', 'Every inn on the Caemlyn Road pours ale, and somebody has to brew it.'), build: brewhouse },
];
/** The same trades in Baerlon, in logs and boards like the town. */
const LOGS: Say[] = [{ what: 'Boards on a stone footing under slate or tile.', basis: 'inferred', src: [{ book: 'EotW', ch: 13 }], why: 'So the town is told. This house is not.' }];
export const northRange: House[] = [
  { id: 'baerlon-work-house', name: 'Workshop in Baerlon', weight: 1.5, quarter: [], bodies: ['wood'], roofs: [SLATE, TILE], w: [26, 36], deep: [24, 32], storeys: [2, 2], pitch: [0.52, 0.62], says: [...LOGS, { what: 'Wide doors for the work, and a hoist to the loft.', basis: 'guess', why: ACTS }], build: workHouse },
  { id: 'baerlon-brewhouse', name: 'Brewhouse in Baerlon', weight: 0.4, quarter: [], bodies: ['wood', 'stone'], roofs: [SLATE, TILE], w: [36, 44], deep: [26, 32], storeys: [2, 2], pitch: [0.5, 0.58], says: [...LOGS, { what: 'Steam leaves through slats on the ridge.', basis: 'guess', why: 'Miners are thirsty, and somebody has to brew for them.' }], build: brewhouse },
  { id: 'four-kings-store', name: 'Store in Four Kings', weight: 1.5, quarter: [], bodies: [OLD], roofs: [SLATE, TILE], w: [26, 36], deep: [24, 30], storeys: [2, 2], pitch: [0.5, 0.62], says: [{ what: 'Unpainted boards, as in the rest of the town.', basis: 'inferred', src: [{ book: 'EotW', ch: 32 }], why: 'So the town is told. This house is not.' }, { what: 'Wide doors for the wagons, and a hoist to the loft.', basis: 'guess', why: 'The town lives off the wagon trains, and their goods have to lie somewhere.' }], build: workHouse },
];
