// The ordinary houses of Andor: its villages, Low Caemlyn outside the walls, the New City and the Inner City.
import type { House, Plot, Raise, Say } from '../format';
import { BRICK, DARK, SLATE, SLATED, THATCH, TILE } from './mats';
import { clad, corners, dormer, entrance, lamp, line, tall, vines, type Side, type Walls } from './shell';

const EotW = (ch: number) => [{ book: 'EotW', ch }];
const ACT = { work: 'Rebuilding of London Act 1666 (18 & 19 Cha. 2 c. 8)', url: 'https://www.legislation.gov.uk/aep/Cha2/18-19/8/section/XII/enacted', note: 'Section 12: a doorstep of 6 to 18 inches, nothing built out over the street, and shop boards of up to 11 inches when the windows are open. Section 11 is headed for balconies with iron rails in high streets.' };
const TILED = 1.55; // the dye of red tile is dark by itself

/** The sides that touch no neighbour. */
const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
const many = (p: Plot, each: number) => Math.max(2, Math.round(p.w / each));
const spot = (p: Plot, n: number, i: number) => ((i + 0.5) / n - 0.5) * p.w * 0.96;
/** One box, and a pitched roof: what the town draws here from afar. */
function shell(b: Raise, p: Plot, roof: 'tiles' | 'slates' | 'thatch'): Walls {
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' });
  b.roof(roof, p.roof, { ...p, up: p.h, as: 'roof', shade: p.roof === TILE ? TILED : 1 }).gables(p.body, { ...p, up: p.h, as: 'roof' });
  return b.walls(p.w, p.deep);
}
/** Brick or stone on the walls that have it. White plaster is left smooth, with cut stone at its corners. */
function skin(p: Plot, walls: Walls) {
  const free = open(p);
  if (p.body === BRICK) clad(walls, p, 'brick', BRICK, free); else if (p.body === 'stone') clad(walls, p, 'ashlar', 'stone', free);
  if (p.place === 'alone') corners(walls, p, 'whitestone', ['front']);
}
const stack = (b: Raise, p: Plot, at: number, big: boolean) => { b.put(big ? 'chimney-stack' : 'chimney-brick', BRICK, at * p.w, p.h + p.rise * 0.66, 0, { size: [undefined, p.rise * 0.34 + (big ? 6.5 : 5.5), undefined], turn: big ? Math.PI / 2 : 0 }); };

/** A town house: a shop or a hall below, rooms above with tall windows, an attic with dormers. */
function townhouse(b: Raise, p: Plot, fine: boolean) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, n = many(p, 9), trim = 'whitestone', free = open(p).filter((k) => k !== 'back');
  skin(p, walls);
  line(walls, p, 'band', trim, floor + 0.3, ['front']);
  line(walls, p, 'cornice', trim, p.h - 2, ['front']);
  const shop = b.rng() < (fine ? 0.35 : 0.7), door = b.rng() < 0.5 ? 0 : n - 1, side = door ? 1 : -1;
  if (shop) {
    const wide = Math.min(16, p.w - 9);
    front.put('shopfront', 'wood', -side * (p.w / 2 - wide / 2 - 1.3), 0, 0.2, { size: [wide, Math.min(9, floor - 0.6), undefined], shade: b.between(0.9, 1.3) });
    if (b.rng() < 0.55) front.put('awning', 'sail', -side * (p.w / 2 - wide / 2 - 1.3), 0, 0.5, { size: [wide, Math.min(9.4, floor), undefined], shade: b.between(0.9, 1.1) });
    front.put('door', 'wood', side * (p.w / 2 - 3.6), 0.3, 0.25, { size: [4.2, 7.6, undefined] });
  } else {
    entrance(front, spot(p, n, door), trim, Math.min(10.6, floor));
    for (let i = 0; i < n; i++) if (i !== door) tall(front, spot(p, n, i), 1.8, trim, Math.min(7.4, floor - 2.6));
    if (fine) lamp(front, spot(p, n, door) - side * 4.6, 5.4);
  }
  const oriel = !fine && p.storeys > 2 && b.rng() < 0.45 ? 1 + Math.floor(b.rng() * (n - 2)) : -1, rail = fine && p.storeys > 2 ? Math.floor(n / 2) : -1;
  for (let k = 1; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const y = k * floor + 1.5, high = Math.min(7.6, floor - 2.4) * (k === p.storeys - 1 ? 0.92 : 1);
    if (i === oriel && k === 1) front.put('oriel', 'wood', spot(p, n, i), floor - 0.6, 0.1, { size: [undefined, Math.min(12, floor + 1.6), undefined], shade: b.between(1, 1.3) });
    else tall(front, spot(p, n, i), y, trim, high, 4.6);
    if (i === rail && k === 1) front.put('balcony', DARK, spot(p, n, i), floor - 0.1, 0.1, { size: [7.6, 3.6, 2.9] });
  }
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < 2; i++) if (k || i) back.put('window-tall', 'wood', (i - 0.5) * p.w * 0.5, k * floor + 2.6, 0.22, { size: [undefined, Math.min(6, floor - 4), undefined] });
  back.put('door', 'wood', -p.w * 0.25, 0.2, 0.2, { size: [4, 7.2, undefined] });
  for (const k of free) if (k !== 'front') walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.25, 0.05);
  const attic = n > 2 ? [-0.25, 0.25] : [0];
  if (b.rng() < 0.75) for (const x of attic) dormer(b, x * p.w, 0.24, { ...p, up: p.h }, p.roof, TILED, 1, 0.92);
  stack(b, p, p.place === 'left' ? -0.42 : 0.42, true);
}

/** Low Caemlyn: small, close and mixed. */
function lowhouse(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, floor = p.h / p.storeys, n = many(p, 10), door = Math.floor(b.rng() * n), high = Math.min(5.6, floor - 4);
  skin(p, walls);
  line(walls, p, 'footing', 'stone', 0, open(p), 1.5);
  const shop = b.rng() < 0.35 && p.w > 26;
  const far = spot(p, n, door) > 0 ? -1 : 1;
  if (shop) front.put('shopfront', 'wood', far * (p.w / 2 - 8), 0, 0.3, { size: [13, Math.min(8.6, floor - 0.5), undefined], shade: b.between(0.9, 1.25) });
  if (shop && b.rng() < 0.7) front.put('awning', 'sail', far * (p.w / 2 - 8), 0, 0.5, { size: [13, Math.min(9, floor), undefined], shade: b.between(0.85, 1.05) });
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) {
    const x = spot(p, n, i), blocked = shop && Math.abs(x - far * (p.w / 2 - 8)) < 9.5;
    if (k === 0 && i === door) { front.put('door', 'wood', shop ? -far * (p.w / 2 - 3.5) : x, 0.5, 0.25, { size: [4.3, 7.2, undefined], shade: b.between(0.9, 1.3) }); continue; }
    if (k || !blocked) front.put('window', 'wood', x, k * floor + 2.9, 0.2, { size: [5.6, Math.min(4.8, high), undefined] });
    if (i < 2) back.put('window', 'wood', x, k * floor + 2.9, 0.2, { size: [5.2, Math.min(4.6, high), undefined] });
  }
  for (const k of open(p).slice(2)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.2, 0.05);
  if (b.rng() < 0.35) dormer(b, 0, 0.26, { ...p, up: p.h }, p.roof, TILED, 1, 0.85);
  if (b.rng() < 0.4) front.put('barrel', 'wood', spot(p, n, door) + 3.6, 0, 1.7);
  stack(b, p, b.rng() < 0.5 ? -0.36 : 0.36, false);
}

/** A warehouse: broad, low and without a window. */
function warehouse(b: Raise, p: Plot) {
  const walls = shell(b, p, 'tiles'), { front, back } = walls, free = open(p), n = Math.round(p.w / 14);
  if (p.body === BRICK) clad(walls, p, 'brick', BRICK, free); else clad(walls, p, 'ashlar', 'stone', free);
  for (const k of free) { const wide = k === 'front' || k === 'back' ? p.w : p.deep, m = k === 'front' || k === 'back' ? n : 2; for (let i = 0; i <= m; i++) walls[k].put('pier', p.body, (i / m - 0.5) * (wide - 2), 0, 0, { size: [2, p.h - 0.4, undefined], seen: 4 }); }
  const mid = Math.floor(n / 2), x = ((mid + 0.5) / n - 0.5) * (p.w - 2);
  front.put('barn-door', 'wood', x, 0, 0.25, { size: [Math.min(11, p.w / n - 2.4), 9.4, undefined], shade: 0.95 });
  if (p.storeys > 1) front.put('hoist', 'wood', x, p.h / 2 + 0.8, 0.1, { size: [5.4, Math.min(11, p.h / 2 + 1.5), undefined] });
  back.put('barn-door', 'wood', -x, 0, 0.25, { size: [8, 8.4, undefined], shade: 0.9 });
  for (const s of [0, 1, 2]) if (b.rng() < 0.6) front.put('barrel', 'wood', x + 8 + s * 2.4, 0, 2, { shade: b.between(0.85, 1.1) });
}

/** A village house: brick under thatch, with vines. */
function cottage(b: Raise, p: Plot) {
  const walls = shell(b, p, 'thatch'), { front, back } = walls, floor = p.h / p.storeys, n = many(p, 10.5), door = n > 2 ? 1 + Math.floor(b.rng() * (n - 2)) : 0, free = open(p), high = Math.min(4.8, floor * 0.46), sill = Math.min(3, floor * 0.3);
  clad(walls, p, 'brick', BRICK, free); line(walls, p, 'footing', 'stone', 0, free, 1.4);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) for (const [side, d] of [[front, door], [back, n - 1 - door]] as const) {
    if (!k && i === d) side.put('door', 'wood', spot(p, n, i), 0.7, 0.25, { size: [4.3, Math.min(7.2, floor - 1), undefined], shade: b.between(0.95, 1.3) }).put('steps', 'stone', spot(p, n, i), -0.45, 0.3, { size: [4.6, 1.1, undefined] });
    else side.put('window', 'wood', spot(p, n, i), k * floor + sill, 0.22, { size: [5.6, high, undefined], shade: b.between(0.95, 1.1) });
  }
  for (const k of free.slice(2)) { walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.2, 0.05); vines(b, walls[k], p.deep, p.h, 0.75); }
  vines(b, back, p.w, p.h * 0.8, 0.35);
  front.put('creeper', 'leaf', (door > n / 2 ? -1 : 1) * (p.w / 2 - 3.2), 0, 0.1, { size: [6, Math.max(5.2, Math.min(p.h * 1.05, 16)), undefined], shade: b.between(0.85, 1.1) });
  if (b.rng() < 0.5) front.put('bench', 'wood', spot(p, n, door ? 0 : 1), 0, 1.5, { size: [4.8, undefined, undefined] });
  if (b.rng() < 0.6) back.put('firewood', 'wood', spot(p, n, 0), 0, 0.5, { size: [6.5, 3.6, undefined] });
  stack(b, p, b.rng() < 0.5 ? -0.3 : 0.3, false);
}

/** A rich house that stands by itself, under a roof that slopes on every side. */
function mansion(b: Raise, p: Plot, ornate: boolean) {
  const trim = ornate ? 'whitestone' : 'stone', tiled = p.roof === TILE, walls = b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls' }).hip(tiled ? 'tile-hip' : 'slate-hip', p.roof, { ...p, up: p.h, as: 'roof', shade: tiled ? TILED : SLATED }).walls(p.w, p.deep), floor = p.h / p.storeys, n = Math.max(3, 2 * Math.floor(p.w / 20) + 1), mid = (n - 1) / 2;
  clad(walls, p, 'ashlar', p.body); corners(walls, p, trim, ['front']);
  line(walls, p, 'band', trim, floor + 0.2, ['front']); line(walls, p, 'cornice', trim, p.h - 2, ['front', 'left', 'right']);
  entrance(walls.front, 0, trim, Math.min(11, floor + 0.2));
  for (const s of p.storeys < 4 ? [-5, 5] : [5]) lamp(walls.front, s, 5.6);
  for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) if (k || i !== mid) { const x = spot(p, n, i), high = Math.min(7.8, floor - 2.3); tall(walls.front, x, k * floor + 1.7, trim, high); if (k && (i === mid || (p.storeys < 4 && i % 2 === mid % 2))) walls.back.put('window-tall', 'wood', x, k * floor + 2.3, 0.22, { size: [undefined, Math.min(6.4, floor - 3.6), undefined] }); }
  for (const k of ['left', 'right'] as const) for (let f = 0; f < p.storeys; f++) for (const x of f && p.storeys < 4 ? [-0.22, 0.22] : [0]) walls[k].put('window-tall', 'wood', x * p.deep, f * floor + 2.3, 0.22, { size: [undefined, Math.min(6.4, floor - 3.6), undefined] });
  if (ornate) walls.front.put('balcony', DARK, 0, floor - 0.05, 0.15, { size: [10, 3.7, 3.4] });
  walls.back.put('door', 'wood', 0, 0.3, 0.2);
  for (const s of [-1, 1]) b.put('chimney-stack', BRICK, s * p.w * 0.27, p.h + p.rise * 0.45, 0, { size: [undefined, p.rise * 0.55 + 6, undefined], turn: Math.PI / 2 });
}

const LOW: Say[] = [
  { what: 'Red brick, gray stone and white plaster, jumbled together under tile roofs, as far as the eye can see.', basis: 'book', src: EotW(35) },
  { what: 'Houses and shops stand in a warren of unpaved streets.', basis: 'book', src: [{ book: 'CoT', ch: 'prologue' }, { book: 'KoD', ch: 13 }] },
  { what: 'Most houses have one or two storeys.', basis: 'inferred', src: EotW(35), why: 'Inns rise above the roofs of the houses by a storey or more.' },
  { what: 'Rich merchants build here too, three or four storeys high, and shops show their goods under awnings.', basis: 'book', src: [{ book: 'TDR', ch: 45 }] },
  { what: 'Shutters, doors, dormers and shop counters.', basis: 'guess', why: 'So that a crowded quarter of shops and houses feels used.' },
];
const CITY: Say[] = [
  { what: 'Some houses rise as much as six storeys over the street. In the narrow streets east of the Mondel Gate they are of stone, with two to four.', basis: 'book', src: [...EotW(35), { book: 'KoD', ch: 31 }] },
  { what: 'Red tile roofs fill the New City.', basis: 'book', src: [{ book: 'TFoH', ch: 19 }] },
  { what: 'Walls of brick, stone and white plaster.', basis: 'inferred', src: EotW(35), why: 'They are named for the houses outside the wall, and the city would draw on the same quarries and kilns.' },
  { what: 'The alleys between have blank walls, without a window and with few doors.', basis: 'book', src: [{ book: 'LoC', ch: 46 }] },
  { what: 'One low step to the door, shop counters that let down from the front, and iron rails on the balconies of the best houses.', basis: 'history', read: [ACT], why: 'London set such rules for brick streets after its fire. Caemlyn is as crowded and also builds in brick and stone.' },
  { what: 'Window shapes, arches and dormers.', basis: 'guess', why: 'The books tell of tall windows and dormers at one inn there, and this spreads them through the city.' },
];
const VILLAGE: Say[] = [
  { what: 'Rows of small houses line the road, brick under thatch and webbed with vines.', basis: 'book', src: [...EotW(33), ...EotW(34)] },
  { what: 'Red brick chimneys.', basis: 'book', src: EotW(33) },
  { what: 'Shutters, benches and firewood.', basis: 'guess', why: 'So that neighbours differ.' },
];

export const houses: House[] = [
  { id: 'caemlyn-house', name: 'House in the New City', weight: 6, quarter: ['city'], bodies: [BRICK, BRICK, 'stone', 'whitestone'], roofs: [TILE], w: [26, 42], deep: [28, 36], storeys: [3, 4], pitch: [0.5, 0.58], says: CITY, build: (b, p) => townhouse(b, p, false) },
  { id: 'tall-house', name: 'Tall house on a main street', weight: 2, quarter: ['city'], bodies: [BRICK, 'stone'], roofs: [TILE], w: [24, 30], deep: [30, 36], storeys: [5, 6], pitch: [0.5, 0.56], says: CITY, build: (b, p) => townhouse(b, p, true) },
  { id: 'merchants-house', name: 'Merchant’s house', weight: 1, quarter: ['city'], shape: 'hip', bodies: ['stone'], roofs: [TILE], w: [44, 50], deep: [32, 38], storeys: [4, 4], pitch: [0.44, 0.52], says: [{ what: 'Four storeys of stone on a side street: a rich merchant’s house, solid and not ornate.', basis: 'book', src: [{ book: 'TPoD', ch: 28 }, { book: 'KoD', ch: 31 }] }, { what: 'Its doorway and its roof.', basis: 'guess', why: 'Only its size, its stone and its plain look are told.' }], build: (b, p) => mansion(b, p, false) },
  { id: 'low-caemlyn-house', name: 'House in Low Caemlyn', weight: 8, quarter: ['outer'], bodies: [BRICK, 'stone', 'whitestone'], roofs: [TILE], w: [24, 40], deep: [24, 32], storeys: [1, 2], pitch: [0.52, 0.62], says: LOW, build: lowhouse },
  { id: 'warehouse', name: 'Warehouse', weight: 1, quarter: ['outer'], bodies: [BRICK, 'stone'], roofs: [TILE], w: [50, 64], deep: [34, 40], storeys: [1, 2], pitch: [0.44, 0.5], says: [{ what: 'Squat, broad and without windows, among the houses of Low Caemlyn.', basis: 'book', src: EotW(35) }, { what: 'Flat piers along the walls, wide doors, and a hoist.', basis: 'guess', why: 'A long blank wall needs stiffening, and goods need a way in.' }], build: warehouse },
  { id: 'cottage', name: 'Village house', weight: 5, quarter: ['village'], bodies: [BRICK], roofs: [THATCH], w: [24, 42], deep: [18, 26], storeys: [1, 1], says: VILLAGE, build: cottage },
  { id: 'tall-cottage', name: 'Village house with an upper floor', weight: 2, quarter: ['village'], bodies: [BRICK], roofs: [THATCH], w: [26, 42], deep: [20, 28], storeys: [2, 2], says: VILLAGE, build: cottage },
  { id: 'inner-mansion', name: 'Mansion in the Inner City', weight: 3, quarter: ['inner'], shape: 'hip', bodies: ['stone', 'whitestone'], roofs: [SLATE], w: [48, 60], deep: [34, 42], storeys: [2, 3], pitch: [0.42, 0.5], says: [{ what: 'Plain houses of stone under slate stand among small palaces and towers covered in coloured tile, on streets that wind with the hills.', basis: 'book', src: [{ book: 'KoD', ch: 31 }] }, { what: 'Some are of white stone. Their size, doorways and balconies.', basis: 'guess', why: 'Only the stone, the slate and the simple look are told. The wall round this quarter is white.' }], build: (b, p) => mansion(b, p, true) },
];
