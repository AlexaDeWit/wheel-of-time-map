// The ordinary houses of Mayene: a small, crowded, rich port at the end of a headland.
import type { House, Plot, Raise, Say } from '../format';
import { BODIES, BOOK, FILL, ROOFS, along, entry, house, spread, tree } from './build';
import { FISH, NET, PAINTS, PLASTER, SAND, STONE, TEAL, WOOD, tone } from './stuffs';

const CITY: Say[] = [FILL.look, FILL.lamps, FILL.size];
/** Down by the water: stores below, a room or two above, and nets in front. */
function harbour(b: Raise, p: Plot) {
  house(b, p, { quay: true });
  const { front } = b.walls(p.w, p.deep), x = b.pick([-1, 1]) * p.w * 0.25;
  if (b.rng() < 0.55) front.put('net-poles', WOOD, x, 0, 9, { size: [14.5, 7, 3.6] }).put('net-rack', NET, x, 0, 9, { size: [13.5, 7, 4.5], shade: 1.1 });
  else { front.put('tub', WOOD, x, 0, 7, { size: [5.6, 3, 5.6] }).put('catch', FISH, x, 2.1, 7, { size: [4.6, 1.4, 4.6], shade: 1.1 }); for (let i = 0; i < 3; i++) front.put('barrel', WOOD, x + 5 + i * 2.5, 0, 3 + i, { shade: b.between(0.85, 1.15) }); }
}
/** One floor among figs and olives. */
function farm(b: Raise, p: Plot) {
  const { w, deep, h, rise, storeys, body, roof } = p, walls = b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade: tone(body) }).walls(w, deep), paint = b.pick(PAINTS), { front, back } = walls, floor = h / storeys;
  b.hip('hip-tile', roof, { w, deep, rise, up: h, as: 'roof', shade: tone(roof) });
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = along(k, p), n = Math.ceil(wide / 20.9); for (const x of spread(n, wide)) walls[k].put('footing', STONE, x, 0, 0, { size: [wide / n, 2.4, undefined], shade: 0.9 }); }
  const xs = spread(4, w * 0.95);
  for (const wall of [front, back]) xs.forEach((x, i) => { if (i === 1) entry(wall, x, paint, { high: Math.min(8.8, floor - 0.8), shell: false }); else if (wall === front || i % 2) wall.put('window', paint, x, 2.6, 0.02, { size: [undefined, Math.min(5.4, floor - 4), undefined] }); });
  for (const k of ['left', 'right'] as const) walls[k].put('window', paint, 0, 2.6, 0.02, { size: [undefined, Math.min(5.4, floor - 4), undefined] });
  b.put('chimney', body, w * 0.15, h + rise * 0.5, -2, { size: [undefined, rise * 0.5 + 6, undefined], seen: 5, shade: tone(body) });
  front.put('bench', WOOD, xs[2], 0, 1.8).put('jar', SAND, xs[3] + 1.5, 0, 2, { shade: tone(SAND) });
  const s = b.rng() < 0.5 ? -1 : 1; tree(b, s * (w / 2 + 9), 4, b.between(12, 15), 'fig'); tree(b, -s * (w / 2 + 10), -5, b.between(13, 17), 'olive');
}
/** Where oil waits for a ship: few openings, great doors, and a beam for lifting casks. */
function store(b: Raise, p: Plot) {
  const { w, deep, h, storeys, body, roof, place } = p, walls = b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade: tone(body) }).walls(w, deep), { front, back } = walls, floor = h / storeys;
  b.roof('tile', roof, { ...p, up: h, as: 'roof', shade: tone(roof) }).gables(body, { ...p, up: h, as: 'roof', shade: tone(body) });
  for (const k of (['front', 'back', 'left', 'right'] as const).filter((s) => s === 'front' || s === 'back' || place === 'alone' || place === s)) { const wide = along(k, p), n = Math.ceil(wide / 22), m = Math.ceil(h / 13); for (let j = 0; j < m; j++) for (const x of spread(n, wide)) walls[k].put('fieldstone', body, x, (j * h) / m, 0, { size: [wide / n, h / m, undefined], shade: tone(body) }); }
  for (const wall of [front, back]) { for (const x of spread(w > 44 ? 2 : 1, w * 0.9)) wall.put('barn-door', WOOD, x, 0, 0.35, { size: [10, Math.min(9, floor - 0.5), undefined] }); for (let s = 1; s < storeys; s++) for (const x of [-0.32, 0.32]) wall.put('window-small', WOOD, x * w, s * floor + 3, 0.35); }
  front.put('hoist', WOOD, 0, h - 9.4, 0.3);
  for (let i = 0, n = 2 + Math.floor(b.rng() * 4); i < n; i++) front.put('barrel', WOOD, w / 2 - 2 - i * 2.4, 0, 2.5 + (i % 2), { shade: b.between(0.85, 1.15) });
}
const fits = { w: [30, 42], deep: [26, 32], storeys: [2, 3], pitch: [0.34, 0.4], roofs: ROOFS } as const;
export const houses: House[] = [
  { id: 'mayene-merchants-house', name: 'Merchant’s house with a watch room', weight: 4, quarter: ['inner'], shape: 'hip', bodies: BODIES, ...fits, w: [40, 54], deep: [30, 36], storeys: [3, 3], says: [BOOK.ships, FILL.watch, FILL.galleries, ...CITY], build: (b, p) => house(b, p, { gallery: true, watch: b.rng() < 0.7 }) },
  { id: 'mayene-gallery-row', name: 'House with a glazed gallery', weight: 5, quarter: ['inner', 'city'], bodies: BODIES, ...fits, storeys: [3, 4], says: [BOOK.glass, FILL.galleries, ...CITY], build: (b, p) => house(b, p, { gallery: true }) },
  { id: 'mayene-town-house', name: 'House in the city', weight: 4, quarter: ['city'], shape: 'hip', bodies: BODIES, ...fits, says: CITY, build: (b, p) => house(b, p, { watch: false }) },
  { id: 'mayene-row-house', name: 'House in a row', weight: 4, quarter: ['city', 'outer'], bodies: BODIES, ...fits, w: [28, 38], says: CITY, build: (b, p) => house(b, p, {}) },
  { id: 'mayene-glass-shop', name: 'Glassblower’s shop', weight: 2, quarter: ['inner', 'city'], bodies: BODIES, ...fits, says: [BOOK.glass, { what: 'A wide window on the street shows the wares.', basis: 'guess', why: 'The craft is told of, and no shop is.' }, ...CITY], build: (b, p) => house(b, p, { shop: true }) },
  { id: 'mayene-harbour-house', name: 'Fisher’s house by the harbour', weight: 5, quarter: ['outer'], bodies: BODIES, ...fits, w: [28, 36], storeys: [2, 2], says: [BOOK.oil, { what: 'Nets dry in front, and the catch is sorted at the door.', basis: 'guess', why: 'Boats and nets are told of, and not where the fishers live.' }, { what: 'Boats with nets go out to fish the waters round Mayene.', basis: 'book', src: [{ book: 'AMoL', ch: 37 }, { book: 'LoC', ch: 17 }] }, ...CITY], build: harbour },
  { id: 'mayene-oil-store', name: 'Oil store', weight: 2, quarter: ['outer'], bodies: [STONE], ...fits, w: [38, 54], roofs: [TEAL], says: [BOOK.oil, { what: 'The walls are thick stone with few openings, and the doors are large.', basis: 'guess', why: 'Oil burns. The books never show where it is kept.' }], build: store },
  { id: 'mayene-farmhouse', name: 'Farmhouse among the figs', weight: 1, quarter: ['village'], shape: 'hip', bodies: [PLASTER, PLASTER, SAND], ...fits, w: [34, 46], deep: [24, 30], storeys: [1, 1], says: [BOOK.figs, BOOK.warm, { what: 'A captain from Tear sneers that Mayene is a single city with a few leagues of land.', basis: 'book', src: [{ book: 'TDR', ch: 32 }] }, FILL.look, FILL.size], build: farm },
];
