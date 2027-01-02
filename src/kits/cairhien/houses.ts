// The ordinary houses of Cairhien: the city's, Tremonsien's and the villages'.
import { DARK, SLATE } from '../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../format';

export const CITY: Say[] = [
  { what: 'Stone, on paved streets that cross at right angles, over hills cut into straight terraces.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
  { what: 'All ornament is straight lines and sharp angles.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
  { what: 'The roofs are slate, or dark tile.', basis: 'inferred', src: [{ book: 'TGH', ch: 30 }, { book: 'LoC', ch: 18 }], why: 'Slate is told of one inn and dark tile of one palace.' },
  { what: 'Shops have small signs and put no wares outside.', basis: 'book', src: [{ book: 'TGH', ch: 25 }] },
  { what: 'The windows are tall and narrow, the balconies angular and the steps broad.', basis: 'inferred', src: [{ book: 'TFoH', ch: 31 }, { book: 'LoC', ch: 25 }], why: 'Told of merchants’ houses and small palaces. Plain houses get plainer ones.' },
  { what: 'Some have flat roofs behind a parapet.', basis: 'guess', why: 'The books speak of slate and tile seen from above, and of plain squares and rectangles seen from the street. A low roof and a flat one both fit.' },
  { what: 'The mouldings, square chimneys and how the rooms lie.', basis: 'guess', why: 'No house is described inside and out.' },
];
const all = ['front', 'back', 'left', 'right'] as const;
type Sides = ReturnType<Raise['walls']>;
const free = (p: Plot, k: (typeof all)[number]) => k === 'front' || k === 'back' || p.place === 'alone' || p.place === k;

/** Bays as long as they may be, to save parts. */
const along = (wall: Raise, part: string, mat: Parameters<Raise['put']>[1], wide: number, y: number, how: { size?: [undefined, number?, number?]; seen: number }) => { const n = Math.ceil(wide / 17); for (let i = 0; i < n; i++) wall.put(part, mat, ((i + 0.5) / n - 0.5) * wide, y, 0, { seen: how.seen, size: [wide / n, how.size?.[1], how.size?.[2]] }); };
/** Walls, corners and bands. Everything lines up, on every side. */
export function stonework(b: Raise, p: Plot): Sides {
  const { w, deep, h, storeys, body } = p, walls = b.walls(w, deep), floor = h / storeys;
  for (const k of all) if (free(p, k)) {
    const wide = k === 'front' || k === 'back' ? w : deep;
    along(walls[k], 'footing', 'stone', wide, 0, { seen: 2.6 });
    const courses = Math.max(1, Math.round(h / 17));
    for (let s = 0; s < courses; s++) walls[k].bays('ashlar', body, wide, (s * h) / courses, { size: [undefined, h / courses], seen: 0 });
    for (let s = 1; s < storeys; s++) walls[k].put('band', 'stone', 0, s * floor - 0.45, 0, { size: [wide, undefined, undefined], seen: 0.9 });
    along(walls[k], 'cornice', 'stone', wide, h - 2.3, { seen: 2 });
  }
  return walls;
}
/** The same number of windows on each floor, one above the other. */
export function openings(b: Raise, p: Plot, walls: Sides, { shop = false, balcony = false } = {}) {
  const { w, deep, h, storeys } = p, floor = h / storeys, tall = Math.min(7.6, floor - 2.6), sill = 1.9;
  const many = w < 38 ? 3 : 5, at = (i: number, n: number, wide: number) => ((i + 0.5) / n - 0.5) * wide * 0.94, mid = (many - 1) / 2;
  for (const k of all) if (free(p, k)) {
    const street = k === 'front', long = street || k === 'back', wide = long ? w : deep, n = long ? many : 2;
    for (let s = 0; s < storeys; s++) for (let i = 0; i < n; i++) {
      const x = at(i, n, wide), y = s * floor;
      if (long && s === 0 && i === mid) {
        const high = Math.min(1, (floor - 0.9) / 11.4);
        walls[k].put('doorway', 'stone', x, 0.3, 0.3, { size: [6, 11.2 * high, undefined], seen: 4 }).put('door', 'wood', x, 0.3, 0.3, { size: [3.45, 8.6 * high, undefined], seen: 4 });
        walls[k].put('steps', 'stone', x, -0.5, 0.35, { size: [5.6, 1, undefined] });
      } else if (shop && street && s === 0) { if (i === 0 || i === many - 1) walls.front.put('shopfront', 'stone', (i ? 1 : -1) * (w * 0.5 - (w / 2 - 3.4) / 2 - 0.4), 0.2, 0.5, { size: [Math.min(13, Math.max(7.5, w / 2 - 4.4)), Math.min(8.6, floor - 0.9), undefined], seen: 4 }); }
      else if (balcony && street && s === 1 && Math.abs(i - mid) === 1) walls.front.put('balcony', 'stone', x, y - 2.4, 0.25, { size: [Math.min(11, w / many + 1.5), 11.6, 3.6], seen: 4 });
      else walls[k].put('window', 'stone', x, y + sill, 0.22, { size: [Math.min(3.8, (wide / n) * 0.62), tall, undefined], seen: 3 });
    }
  }
  if (shop) walls.front.put('plaque', 'metal', 3.9, floor * 0.62, 0.35, { size: [2.6, 1.3, undefined], shade: 0.8 });
}
export const smoke = (b: Raise, p: Plot, up: number, side = b.rng() < 0.5 ? -1 : 1) => { const x = side * p.w * 0.3; for (const z of p.deep > 36 ? [-0.22, 0.22] : [0.2]) b.put('chimney', 'stone', x, up, z * p.deep, { size: [undefined, 9, undefined], seen: 4 }); };
/** Under slate that slopes to all four sides. */
export function slated(b: Raise, p: Plot) {
  const { w, deep, h, rise } = p;
  b.put('body', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls' });
  b.hip('slate-hip', p.roof, { w, deep, rise, up: h, as: 'roof' });
  smoke(b, p, h + rise * 0.1);
  return stonework(b, p);
}
/** Under a flat roof with a rail round it. */
export function level(b: Raise, p: Plot) {
  const { w, deep, h } = p;
  b.put('block', p.body, 0, 0, 0, { size: [w, h, deep], as: 'walls' });
  const walls = stonework(b, p);
  for (const k of all) if (free(p, k)) along(walls[k], 'parapet', 'stone', k === 'front' || k === 'back' ? w : deep, h, { seen: 2.5 });
  const side = b.rng() < 0.5 ? -1 : 1;
  b.put('stair-tier', 'stone', side * w * 0.2, h, -deep * 0.22, { size: [Math.min(9, w * 0.4), undefined, undefined], seen: 6 });
  smoke(b, p, h, -side);
  return walls;
}

const fits = { w: [24, 34], deep: [32, 42], bodies: ['stone', DARK, 'stone'], quarter: ['city', 'inner'], says: CITY } as const;
/** The towns draw a low roof here: a fifth of the depth. */
const LOW = [0.19, 0.21] as const;

const VILLAGE: Say[] = [
  { what: 'The square stone houses keep to exact plots along a few straight streets, on a hill cut into terraces.', basis: 'book', src: [{ book: 'TGH', ch: 20 }] },
  { what: 'Their doors are split, so that the upper half can stand open.', basis: 'book', src: [{ book: 'TGH', ch: 20 }] },
  { what: 'Each has an exact garden behind it.', basis: 'book', src: [{ book: 'TGH', ch: 20 }] },
  { what: 'Farmhouses are plain, of dark stone, and each farm’s buildings form a square.', basis: 'book', src: [{ book: 'ACoS', ch: 4 }] },
  { what: 'The roofs are slate.', basis: 'inferred', src: [{ book: 'TFoH', ch: 31 }, { book: 'TGH', ch: 30 }], why: 'Told of the small town of Eianrod and of the city.' },
  { what: 'Two storeys at most, and the beds of the garden.', basis: 'guess', why: 'The books give neither.' },
];

export const houses: House[] = [
  { id: 'slated-house', name: 'House under slate', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], weight: 4, storeys: [2, 4], ...fits, build(b, p) { openings(b, p, slated(b, p)); } },
  { id: 'slated-shop', name: 'Shop under slate', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], weight: 2, storeys: [2, 4], ...fits, build(b, p) { openings(b, p, slated(b, p), { shop: true }); } },
  { id: 'flat-house', name: 'House with a flat roof', shape: 'flat', /* for its neighbours in a row */ pitch: LOW, roofs: [SLATE], weight: 3, storeys: [2, 3], ...fits, build(b, p) { openings(b, p, level(b, p), { balcony: true }); } },
  {
    id: 'terrace-house', name: 'Village house on its terrace', shape: 'hip', pitch: LOW, roofs: [SLATE, DARK], bodies: ['stone', 'stone', DARK], quarter: ['village'], weight: 3, w: [26, 36], deep: [26, 34], storeys: [1, 2], says: VILLAGE,
    build(b, p) { openings(b, p, slated(b, p)); garden(b, p); },
  },
];
/** Four equal beds and a path between, as wide as the house. */
function garden(b: Raise, p: Plot) { const s = Math.min(13, p.w / 2 - 2); for (const x of [-1, 1]) for (const z of [1, 2]) b.put('square-bed', 'leaf', x * (s / 2 + 1.2), 0, -p.deep / 2 - z * (s + 2.4) + s / 2 - 1, { size: [s, 2, s], seen: 5, shade: 0.9 }); }
