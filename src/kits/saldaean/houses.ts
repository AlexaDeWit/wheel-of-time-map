// The ordinary houses of Saldaea: the small keeps of Maradon, its shops, its lords' houses, and farmhouses that shelter their horses.
import type { House, Plot, Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { signs } from '../format';
import { along, book, DARKSTONE, footed, HORSES, horsePost, keep, KEEPLIKE, lamps, LIKE_MARADON, LIT, openings, peppers, SHOOTING, SIZES, SLATED, spot, stacks, turret, TURRETS, wayIn, type Side } from './build';
import { BLUE, COPPER, DARK, DIM, OCHRE, OXBLOOD, PINE, ROOF, SILVER, SLATE, STONE, TRIM } from './stuffs';

const PAINTS: readonly Mat[] = ['wood', 'wood', OXBLOOD, PINE, OCHRE];
const open = (p: Plot): Side[] => ['front', 'back', ...(p.place === 'alone' || p.place === 'left' ? ['left' as const] : []), ...(p.place === 'alone' || p.place === 'right' ? ['right' as const] : [])];
const ends = (p: Plot) => open(p).slice(2);
const box = (p: Plot) => ({ w: p.w, deep: p.deep, h: p.h, storeys: p.storeys, rise: p.rise, as: true as const, body: p.body, roof: p.roof });

/** A house in Maradon. With `bowmen`, it has a balcony that commands the street. */
function city(b: Raise, p: Plot, bowmen: boolean) {
  const n = Math.max(2, Math.round(p.w / 11)), i0 = Math.floor(b.rng() * n), door = spot(p.w, n, i0), backDoor = spot(p.w, n, n - 1 - i0), paint = b.pick(PAINTS), floor = p.h / p.storeys;
  const { walls, m } = keep(b, box(p), open(p), p.place, { front: [[door, 3.6]], back: [[backDoor, 3.2]] });
  const over = bowmen ? (n > 2 ? 1 : 1 - i0) : -1;
  openings(walls, m, 'front', n, { paint, skip: (k, i) => (!k && i === i0) || (k === 1 && i === over) });
  openings(walls, m, 'back', n, { skip: (k, i) => !k && i === n - 1 - i0 });
  for (const k of ends(p)) { openings(walls, m, k, 2, { paint, skip: (f) => !f }); walls[k].put('arrowslit', STONE, 0, p.h + p.rise * 0.16, 0.05, { size: [undefined, 5, undefined], shade: TRIM }); }
  walls.front.bays('band', STONE, p.w, floor + 0.3, { shade: TRIM });
  wayIn(walls.front, door, { high: Math.min(7.8, floor - 1.3) }); walls.back.put('door-strapped', 'wood', backDoor, 0.3, 0.25, { size: [4.2, Math.min(7.2, floor - 1.4), undefined], shade: 0.9 });
  if (bowmen) { const x = spot(p.w, n, over), y = floor + 0.2; walls.front.put('door-strapped', paint, x, y + 0.6, 0.2, { size: [3.7, Math.min(7.4, floor - 1.2), undefined] }).put('bowmens-balcony', STONE, x, y - 2.5, 0.1, { size: [Math.min(11, p.w / n - 0.6), undefined, undefined], shade: TRIM * 0.92, seen: 5 }); }
  lamps(walls.front, [door + (door > 0 ? -4 : 4)], Math.min(8, floor - 1.6));
  // Two corners in three have their turret.
  for (const k of ends(p)) if (b.rng() < 0.66) turret(b, (k === 'left' ? -1 : 1) * (p.w / 2 - 0.4), p.deep / 2 - 0.4, p.h + 4.6);
  if (b.rng() < 0.5) { horsePost(b, door + (door > 0 ? -6.4 : 6.4), p.deep / 2 + 7); }
  if (b.rng() < 0.3) peppers(walls.back, spot(p.w, n, (n - i0) % n), floor * 1.0 - 3, 6);
  stacks(b, p, [p.place === 'left' ? -0.3 : 0.3]);
}
/** A shop with two floors of living over it. What sells best here is steel, silver, furs and wool. */
function shop(b: Raise, p: Plot) {
  const n = Math.max(2, Math.round(p.w / 10)), floor = p.h / p.storeys, side = b.rng() < 0.5 ? 1 : -1, door = side * (p.w / 2 - 4), wide = Math.min(15, p.w - 11), sx = -side * (p.w / 2 - wide / 2 - 1.6), paint = b.pick(PAINTS);
  const { walls, m } = keep(b, box(p), open(p), p.place, { front: [[0, p.w]], back: [[spot(p.w, n, 0), 3.2]] });
  openings(walls, m, 'front', n, { paint, skip: (k) => !k }); openings(walls, m, 'back', n, { skip: (k, i) => !k && !i });
  for (const k of ends(p)) openings(walls, m, k, 2, { skip: (f) => !f });
  walls.front.bays('band', STONE, p.w, floor + 0.3, { shade: TRIM });
  walls.front.put('shopfront', paint, sx, 0, 0.3, { size: [wide, Math.min(8.9, floor - 0.6), undefined], shade: 1.05 }); wayIn(walls.front, door, { high: Math.min(7.8, floor - 1.3), wide: 4.5 });
  walls.back.put('door-strapped', 'wood', spot(p.w, n, 0), 0.3, 0.25, { size: [4.2, Math.min(7.2, floor - 1.4), undefined], shade: 0.9 });
  const t = b.rng(), at = door - side * 3.1;
  if (t < 0.4) signs(walls.front, at, floor - 0.8, [['lance', SILVER, 1]], OXBLOOD); else if (t < 0.75) signs(walls.front, at, floor - 0.8, [['lance-head', SILVER, 1.1]], DARK); else peppers(walls.front, sx, floor - 0.2, Math.min(8, wide * 0.7));
  lamps(walls.front, [sx], floor + 0.9);
  for (const k of ends(p)) if (b.rng() < 0.4) turret(b, (k === 'left' ? -1 : 1) * (p.w / 2 - 0.4), p.deep / 2 - 0.4, p.h + 4.6);
  if (b.rng() < 0.5) horsePost(b, sx, p.deep / 2 + 8);
  stacks(b, p, [-side * 0.3]);
}
/** A lord's house: a square tower of four storeys, with a pointed dome of copper on each front corner. */
function lords(b: Raise, p: Plot) {
  const floor = p.h / p.storeys, walls = b.walls(p.w, p.deep), m = { ...box(p), shade: DIM }, all: Side[] = ['front', 'back', 'left', 'right'];
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade: DIM }).hip('slate-hip', p.roof, { ...p, up: p.h, as: 'roof', shade: ROOF });
  for (const k of all) { const r = Math.ceil(p.h / 30); for (let i = 0; i < r; i++) walls[k].bays('ashlar-broad', STONE, along(k, p), (i * p.h) / r, { size: [undefined, p.h / r], seen: 0, shade: DIM }); footed(walls[k], along(k, p), k === 'front' ? [[0, 5]] : k === 'back' ? [[0, 3.2]] : []); }
  for (const k of all) { if (k === 'front') walls[k].bays('band', STONE, along(k, p), floor + 0.3, { shade: TRIM }); if (k !== 'back') walls[k].bays('cornice', STONE, along(k, p), p.h - 2.2, { shade: TRIM }); }
  const high = Math.max(8, Math.min(8.6, floor - 1.6));
  for (let k = 1; k < p.storeys; k++) for (const s of [-1, 1]) walls.front.put('window-pointed', STONE, s * p.w * 0.3, k * floor + 1, 0.2, { size: [4.6, high, undefined], shade: TRIM });
  for (let k = 2; k < p.storeys; k++) walls.front.put('window-pointed', STONE, 0, k * floor + 1, 0.2, { size: [4.6, high, undefined], shade: TRIM });
  walls.front.put('door-strapped', 'wood', 0, floor + 0.9, 0.2, { size: [3.8, Math.min(7.6, floor - 1.4), undefined] }).put('bowmens-balcony', STONE, 0, floor - 2.1, 0.1, { size: [11, undefined, undefined], shade: TRIM * 0.95, seen: 5 });
  for (const s of [-1, 1]) walls.front.put('arrowslit', STONE, s * p.w * 0.3, 4.3, 0.15, { size: [undefined, Math.max(4.7, Math.min(5.4, floor - 4.6)), undefined], shade: TRIM });
  for (const k of ['back', 'left', 'right'] as const) openings(walls, m, k, 2);
  wayIn(walls.front, 0, { wide: 5.6, high: Math.min(8.6, floor - 1.8), shade: 1.1 }); walls.back.put('door-strapped', 'wood', 0, 0.3, 0.25, { size: [4.2, 7.2, undefined], shade: 0.9 });
  lamps(walls.front, [-5.4, 5.4], Math.min(8, floor - 2));
  for (const s of [-1, 1]) {
    const x = s * (p.w / 2 - 0.5), z = p.deep / 2 - 0.5, up = p.h + 7;
    b.put('turret', STONE, x, up - 24, z, { size: [11, 24, 11], seen: 0, shade: DIM * 1.1 }).put('pointed-dome', COPPER, x, up, z, { size: [13.4, 17.5, 13.4], seen: 0 }).put('finial', SILVER, x, up + 16.6, z, { size: [1.1, 5, 1.1], seen: 2 });
    turret(b, x, -z, p.h + 3.6);
  }
  if (b.rng() < 0.5) { const x = p.w * 0.3; walls.front.put('banner', BLUE, x - p.w * 0.14, p.h - 20, 0.5, { size: [5.6, 13, undefined], shade: 0.8 }).put('fishes', SILVER, x - p.w * 0.14, p.h - 16.4, 1.05, { size: [3.7, 5.4, undefined], seen: 3 }); }
  horsePost(b, 8, p.deep / 2 + 8);
  for (const s of [-1, 1]) b.put('chimney-stack', STONE, s * p.w * 0.12, p.h + p.rise * 0.72, 0, { size: [5.6, p.rise * 0.28 + 8, undefined], turn: Math.PI / 2, seen: 0, shade: DIM * 1.1 });
}
/** In the country: thick walls of stones from the field. With `byre`, the horses live under the same roof as the people. */
function country(b: Raise, p: Plot, byre: boolean) {
  const floor = p.h / p.storeys, side = b.rng() < 0.5 ? 1 : -1, part = byre ? p.w * 0.5 : p.w, hx = byre ? side * (p.w - part) / 2 : 0, sx = -side * part / 2, n = Math.max(2, Math.round(part / 10)), i0 = Math.floor(b.rng() * n), door = hx + spot(part, n, i0), paint = b.pick(PAINTS);
  const walls = b.walls(p.w, p.deep), m = { ...box(p), shade: DIM * 1.1 };
  b.put('body', p.body, 0, 0, 0, { size: [p.w, p.h, p.deep], as: 'walls', shade: m.shade }).roof('slates', p.roof, { ...p, up: p.h, as: 'roof', shade: ROOF }).gables(p.body, { ...p, up: p.h, as: 'roof', shade: m.shade });
  for (const k of open(p)) { const r = Math.max(1, Math.round(p.h / 9)); for (let i = 0; i < r; i++) walls[k].bays('fieldstone', p.body, along(k, p), (i * p.h) / r, { size: [undefined, p.h / r], seen: 0, shade: m.shade }); }
  for (const wall of [walls.front, walls.back]) for (let k = 0; k < p.storeys; k++) for (let i = 0; i < n; i++) if (k || wall === walls.back || i !== i0) wall.put('window-shuttered', wall === walls.front ? paint : 'wood', (wall === walls.front ? 1 : -1) * (hx + spot(part, n, i)), k * floor + floor * 0.32, 0.25, { size: [4.8, Math.min(4.3, floor * 0.44), undefined], shade: 1 });
  wayIn(walls.front, door, { high: Math.min(7.6, floor - 1.2), wide: 4.5 });
  if (byre) { for (const s of [-1, 1]) walls.front.put('barn-door', 'wood', sx + s * part * 0.24, 0.1, 0.3, { size: [7.8, Math.min(8.4, floor - 0.8), undefined], shade: 1 }); for (const s of [-1, 0, 1]) walls.back.put('window-small', 'wood', -sx + s * part * 0.3, 5, 0.25); if (p.storeys > 1) walls.front.put('barn-door', 'wood', sx, floor + 1.4, 0.3, { size: [7.8, 7.5, undefined], shade: 1.05 }); walls.front.put('trough', STONE, sx, 0, 7, { shade: TRIM }); }
  for (const k of ends(p)) { walls[k].put('window-shuttered', 'wood', 0, p.h + p.rise * 0.14, 0.1, { size: [4.6, 3.8, undefined] }); walls[k].put('arrowslit', STONE, 0, 3.4, 0.2, { size: [undefined, 5, undefined], shade: TRIM }); }
  lamps(walls.front, [door + (door > hx ? -4 : 4)], Math.min(7.6, floor - 1.6));
  if (b.rng() < 0.5) peppers(walls.front, hx + spot(part, n, (i0 + 1) % n), p.storeys > 1 ? floor * 1.02 - 3.6 : 2.2, 5.4);
  if (b.rng() < 0.6) walls.back.put('firewood', 'wood', -hx + (n % 2 ? part / n / 2 : 0), 0, 0.6, { size: [7, 4, undefined] });
  if (b.rng() < 0.4) walls.front.put('bench', 'wood', hx + (door > hx ? -1 : 1) * part * 0.22, 0, 1.8, { size: [5, undefined, undefined] });
  horsePost(b, door - side * 1, p.deep / 2 + 9);
  stacks(b, p, [(hx + side * part * 0.28) / p.w], m.shade);
}

const TRADE: Say = { what: 'Blades, silver and peppers for sale.', basis: 'inferred', src: book('Companion', 'Saldaea'), why: 'These are what the country lives by. No shop in Maradon is shown.' };
const common = { bodies: [STONE], roofs: [SLATE] } as const;
export const houses: readonly House[] = [
  { ...common, id: 'keep-house', name: 'A house in Maradon', weight: 5, quarter: ['city', 'outer'], pitch: [0.66, 0.8], w: [25, 36], deep: [27, 33], storeys: [2, 3], says: [KEEPLIKE, DARKSTONE, SLATED, LIT, TURRETS, HORSES, SIZES], build: (b, p) => city(b, p, false) },
  { ...common, id: 'bowmens-house', name: 'A house on an avenue', weight: 3, quarter: ['city', 'inner'], pitch: [0.66, 0.8], w: [30, 42], deep: [28, 34], storeys: [3, 3], says: [KEEPLIKE, DARKSTONE, SLATED, SHOOTING, LIT, TURRETS, { what: 'The balconies are of stone, with slits in their fronts.', basis: 'guess', why: 'The book names balconies and says nothing of how they look.' }, SIZES], build: (b, p) => city(b, p, true) },
  { ...common, id: 'shop', name: 'A shop', weight: 2.4, quarter: ['city', 'outer'], pitch: [0.66, 0.8], w: [28, 40], deep: [28, 33], storeys: [2, 3], says: [DARKSTONE, SLATED, LIT, TRADE, { what: 'A shop window that closes with a shutter.', basis: 'guess', why: 'A shop needs one, and a city this near the Blight needs to close it.' }, SIZES], build: shop },
  { ...common, id: 'lords-house', name: 'A lord’s house', weight: 3, quarter: ['inner'], shape: 'hip', pitch: [0.5, 0.55], w: [36, 42], deep: [34, 40], storeys: [3, 4], says: [
    KEEPLIKE, DARKSTONE, SLATED,
    { what: 'Small pointed domes on the front corners.', basis: 'inferred', src: book('KoD', 'epilogue'), why: 'Pointed domes and spires are the style of Saldaea, told of a palace. We give the houses of lords a little of it.' },
    { what: 'The domes are of green copper, tipped with silver.', basis: 'guess', why: 'No colour is told. Copper does not burn, and Saldaea mines silver.' }, HORSES, SIZES], build: lords },
  { ...common, id: 'farmhouse', name: 'A farmhouse', weight: 3, quarter: ['village'], pitch: [0.74, 0.9], w: [28, 38], deep: [24, 29], storeys: [1, 2], says: [LIKE_MARADON, { what: 'Walls of stones from the fields, and ropes of long white ice peppers hung up to dry.', basis: 'guess', why: 'The Companion says what the peppers look like. That people dry them at home is ours.' }, SIZES], build: (b, p) => country(b, p, false) },
  { ...common, id: 'horse-house', name: 'A house with its stable', weight: 2.4, quarter: ['village'], pitch: [0.74, 0.88], w: [52, 66], deep: [26, 30], storeys: [1, 2], says: [LIKE_MARADON, { what: 'People and horses live under one roof, each with their own door.', basis: 'guess', why: 'A country of riders that is raided in bad years would keep its horses close.' }, SIZES], build: (b, p) => country(b, p, true) },
];
