// The ordinary houses of Illian: polished stone near the palaces, dressed stone in the city, rough stone by the docks.
import type { House, Raise, Plot, Say } from '../format';
import { BOOK, FILL, along, entry, finish, funnel, hip, house, proud, SIDES, spread } from './build';
import { GRAY, GREENISH, OLIVE, PLASTER, RED, ORANGE, ROOFS, ROSE, ROSY, WHITE, WOOD, tone } from './stuffs';

const STONES = [WHITE, WHITE, WHITE, GRAY, GRAY, ROSY, ROSY, GREENISH] as const;
const CITY: Say[] = [BOOK.stone, BOOK.tiles, FILL.slats, FILL.arches, FILL.chimneys, FILL.size];

/** By the docks: great doors, few windows, and a beam to lift loads to the upper floor. */
function warehouse(b: Raise, p: Plot) {
  const { w, deep, h, storeys, body, roof, place } = p, walls = b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade: tone(body) }).walls(w, deep), floor = h / storeys, { front, back } = walls, z = proud('rough');
  b.roof('tile', roof, { ...p, up: h, as: 'roof', shade: tone(roof) }).gables(body, { ...p, up: h, as: 'roof', shade: tone(body) });
  const free = SIDES.filter((k) => k === 'front' || k === 'back' || place === 'alone' || place === k);
  finish(walls, p, body, 'rough', free);
  for (const wall of [front, back]) {
    for (const x of spread(w > 42 ? 2 : 1, w * 0.9)) wall.put('barn-door', WOOD, x, 0, z, { size: [Math.min(10, w * 0.3), Math.min(9.4, floor - 0.4), undefined] });
    for (let s = 1; s < storeys; s++) for (const x of spread(Math.max(2, Math.floor(w / 11)), w)) if (Math.abs(x) > 4.5 || wall === back) wall.put('window-small', WOOD, x, s * floor + 3, z);
  }
  if (storeys > 1) front.put('window', WOOD, 0, (storeys - 1) * floor + 0.8, z, { size: [undefined, 6.4, undefined] }).put('hoist', WOOD, 0, h - 1.7, 0);
  for (const k of free.slice(2)) for (const x of spread(3, along(k, p))) walls[k].put('window-small', WOOD, x, floor * 0.55, z);
  for (let i = 0, n = Math.floor(b.rng() * 4); i < n; i++) front.put('barrel', WOOD, w / 2 - 2 - i * 2.4, 0, 2, { shade: b.between(0.85, 1.15) });
}
/** In the country: one floor of rough stone, and an olive tree by the door. */
function farm(b: Raise, p: Plot) {
  const { w, deep, h, rise, storeys, body, roof } = p, walls = b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade: tone(body) }).walls(w, deep), floor = h / storeys, z = proud('rough'), { front, back } = walls;
  hip(b, { w, deep, rise, up: h, as: 'roof' }, roof); finish(walls, p, body, 'rough');
  const many = Math.max(3, Math.floor(w / 10)), xs = spread(many, w * 0.95), door = Math.floor(many / 2);
  for (const wall of [front, back]) for (let s = 0; s < storeys; s++) xs.forEach((x, i) => { if (!s && i === door) entry(wall, x, z, Math.min(8.8, floor - 0.6), body, WOOD, 5.8); else if (s || wall === front || i % 2) wall.put('window', WOOD, x, s * floor + 2.8, z, { size: [undefined, Math.min(4.6, floor - 4), undefined] }); });
  for (const k of ['left', 'right'] as const) walls[k].put('window', WOOD, 0, 2.8, z, { size: [undefined, Math.min(4.6, floor - 4), undefined] });
  funnel(b, w * 0.16, 0, h, rise, body);
  front.put('bench', WOOD, xs[0], 0, 1.9).put('jar', ROSE, xs[many - 1] + 3, 0, 2);
  const x = (b.rng() < 0.5 ? -1 : 1) * (w / 2 + 7), g = b.between(13, 17); b.put('trunk', 'trunk', x, 0, 3, { size: [2, g * 0.45, 2] }).put('crown', OLIVE, x, g * 0.3, 3, { size: [g, g * 0.7, g], shade: 1.25 });
  back.put('firewood', WOOD, xs[0], 0, 0.5, { size: [5.5, 3.6, undefined] });
}
const fits = { w: [28, 42], deep: [26, 34], storeys: [2, 4], pitch: [0.38, 0.44], roofs: ROOFS } as const;
export const houses: House[] = [
  { id: 'illian-fine-house', name: 'Fine house', weight: 4, quarter: ['inner'], shape: 'hip', bodies: STONES, ...fits, w: [36, 52], deep: [30, 40], storeys: [3, 4], says: [...CITY, BOOK.finish, FILL.balcony, { what: 'Many carry an open turret on the roof.', basis: 'guess', why: 'From the water the city seems all towers and palaces. This is a small man’s share of that, and a cool place to sit.' }], build: (b, p) => house(b, p, { finish: 'polished', balcony: true, turret: b.rng() < 0.6 }) },
  { id: 'illian-fine-row', name: 'Fine house in a row', weight: 3, quarter: ['inner'], bodies: STONES, ...fits, storeys: [3, 4], says: [...CITY, BOOK.finish, FILL.balcony], build: (b, p) => house(b, p, { finish: 'polished', balcony: true }) },
  { id: 'illian-town-house', name: 'House in the city', weight: 5, quarter: ['city'], shape: 'hip', bodies: [...STONES, PLASTER], ...fits, says: CITY, build: (b, p) => house(b, p, { finish: p.body === PLASTER ? 'plaster' : 'dressed', turret: false }) },
  { id: 'illian-row-house', name: 'House in a row', weight: 6, quarter: ['city'], bodies: [...STONES, PLASTER], ...fits, says: CITY, build: (b, p) => house(b, p, { finish: p.body === PLASTER ? 'plaster' : 'dressed' }) },
  { id: 'illian-shop', name: 'Shop', weight: 3, quarter: ['city', 'outer'], bodies: [...STONES, PLASTER], ...fits, storeys: [2, 3], says: [...CITY, { what: 'A shop front of wood takes up most of the ground floor.', basis: 'guess', why: 'A weaver’s shop is told of, and not what it looks like.' }], build: (b, p) => house(b, p, { finish: p.body === PLASTER ? 'plaster' : 'dressed', shop: true }) },
  { id: 'illian-dock-house', name: 'House in the Perfumed Quarter', weight: 6, quarter: ['outer'], bodies: [...STONES, GREENISH], ...fits, w: [22, 34], storeys: [2, 3], says: [...CITY, BOOK.finish], build: (b, p) => house(b, p, { finish: 'rough' }) },
  { id: 'illian-warehouse', name: 'Warehouse', weight: 2, quarter: ['outer'], bodies: [GRAY, ROSY, WHITE], ...fits, w: [36, 56], deep: [32, 38], storeys: [2, 3], says: [BOOK.finish, BOOK.tiles, { what: 'Warehouses and inns take the place of towers and palaces towards the docks.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] }, { what: 'Wide doors and a beam for lifting loads.', basis: 'guess', why: 'None is described.' }], build: warehouse },
  { id: 'illian-farmhouse', name: 'Farmhouse among the olives', weight: 1, quarter: ['village'], shape: 'hip', bodies: [GRAY, ROSY, WHITE], ...fits, w: [34, 48], deep: [24, 30], storeys: [1, 2], roofs: [RED, ORANGE, ROSE], says: [{ what: 'Illian grows olives. A captain from Tear calls them putrid, along with everything else from there.', basis: 'book', src: [{ book: 'TDR', ch: 32 }] }, { what: 'It is a fat land. Even the Doirlon Hills have farms and vineyards.', basis: 'book', src: [{ book: 'LoC', ch: 4 }] }, { what: 'Rough stone under red tile.', basis: 'guess', why: 'No house in the countryside is described. This is the plainest form of what the docks are built of.' }, FILL.chimneys], build: farm },
];
