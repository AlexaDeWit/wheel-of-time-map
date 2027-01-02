// The ordinary houses of Tear: cramped, of wood or stone, under roofs with sharp corners that turn up.
import { SLATE, TILE } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import { signs, type House, type Plot, type Raise, type Say } from '../format';
import { BOOK, GUESS, HERB, PALE, dress, entry, hipSlope, hipped, lamp, pitched, sheen, spread } from './build';

const SAYS: Say[] = [
  BOOK.roofs, BOOK.walls, BOOK.clogs,
  { what: 'Buildings crowd along winding streets.', basis: 'book', src: [{ book: 'TGS', ch: 42 }] },
  GUESS.curve, GUESS.openings,
  { what: 'Most houses slope in on all four sides; those in a row share one long roof.', basis: 'guess', why: 'Corners that turn up need a roof that comes down on every side. A few roofs rise to a point, which the books tell of too.' },
];
const OUTER: Say[] = [
  { what: 'Houses outside the wall often have tiles or slates missing.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
  { what: 'Boards on short posts run along the fronts.', basis: 'guess', why: 'The streets there are deep mud, and a walk is the plainest answer to it. The books tell only of clogs.' },
];
const SHOP: Say[] = [
  { what: 'A shop shows no wares outside, only a sign such as a cutler’s blades, its paint often peeling.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
  { what: 'A shelf of roof shelters the shop front.', basis: 'guess', why: 'It rains for days on end in Tear, and it goes with the roofs above.' },
];

interface Kind { row?: boolean; poor?: boolean; shop?: boolean; farm?: boolean }
export function house(b: Raise, p: Plot, { row = false, poor = false, shop = false, farm = false }: Kind) {
  const { w, deep, h, rise, storeys, body, roof, place } = p, t = { w, deep, rise, up: h }, floor = h / storeys, sides = b.walls(w, deep);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0 });
  if (row) pitched(b, t, roof, body, { as: 'roof', place }); else hipped(b, t, roof, { as: 'roof' });
  const open = { front: true, back: true, left: place === 'alone' || place === 'left', right: place === 'alone' || place === 'right' };
  const many = Math.max(2, Math.floor(w / 9.5)), xs = spread(many, w * 0.94), door = Math.floor(b.rng() * many), back = many - 1 - door, wide = Math.min(5.6, w / many - 0.8);
  const pane = Math.min(5, floor * 0.5), sill = Math.min(2.8, floor * 0.28), dull = poor || farm ? 0.94 : 1;
  for (const k of ['front', 'back', 'left', 'right'] as const) if (open[k]) {
    const wall = sides[k], ends = k === 'left' || k === 'right', len = ends ? deep : w, at = ends ? spread(deep > 24 ? 2 : 1, deep) : xs;
    dress(wall, body, len, h, { rough: poor || farm, storeys });
    for (let s = 0; s < storeys; s++) at.forEach((x, i) => {
      if (!s && !ends && i === (k === 'front' ? door : back)) return;
      if (farm && (ends || (i + s) % 2)) return;
      if (shop && !s && k === 'front') return;
      wall.put('window', PALE, x, s * floor + sill, 0.3, { size: [wide, pane, undefined], shade: dull * 1.05 });
    });
  }
  const { front } = sides, side = door * 2 < many ? 1 : -1;
  entry(front, xs[door], { wide: Math.min(4.8, w / many - 1), high: Math.min(8, floor - 1), side });
  entry(sides.back, xs[back], { wide: Math.min(4.6, w / many - 1), high: Math.min(8, floor - 1), clogs: 0 });
  if (shop) {
    xs.forEach((x, i) => { if (i !== door) front.put('window-wide', PALE, x, 2.2, 0.3, { size: [Math.min(9, w / many - 0.8), Math.min(5.4, floor - 3.4), undefined] }); });
    front.bays('pent', roof, w, floor - 1.5, { z: 0.1, shade: sheen(roof) });
    signs(front, xs[door] + side * 3.6, storeys > 1 ? floor + 1.4 : floor - 3.4, [['emblem-shears', 'metal', 0.9]], 'whitestone');
  } else if (!farm && b.rng() < 0.35) lamp(front, xs[door] - side * 3, 5.2);
  if (b.rng() < 0.4) front.put('herbs', HERB, xs[door === 0 ? many - 1 : 0], (storeys - 1) * floor + sill + pane - 2.4, 0.5);
  // Smoke goes out near the ridge. It stands a little behind it, out of the way of the curls.
  const cx = (b.rng() < 0.5 ? -1 : 1) * w * (row ? 0.27 : 0.1);
  b.put('chimney', 'stone', cx, h + rise * 0.55, -2.6, { size: [3.6, rise * 0.45 + 7.5, undefined], seen: 5, shade: 0.95 });
  if (poor || farm) {
    const s = row ? { k: (1.06 * rise) / (0.6 * deep), at: (z: number) => h + rise - (z + deep / 2) * ((1.06 * rise) / (0.6 * deep)) } : hipSlope(t), n = b.rng() < 0.3 ? 2 : 1, d = 4;
    for (let i = 0; i < n; i++) { const wall = i ? sides.back : front, z = -deep * b.between(0.18, 0.28); wall.put('lost-tiles', roof, b.between(-0.14, 0.14) * w, s.at(z + d), z, { size: [b.between(4, 6.5), d * s.k, d], shade: 0.9 }); }
  }
  if (poor) front.bays('walk', PALE, w, 0, { z: 5, size: [undefined, 1, 3.6], shade: 0.9 });
  if (farm && b.rng() < 0.6) sides.back.put('firewood', 'wood', xs[door], 0, 0.5, { size: [6.5, 3.5, undefined] });
}
const LIGHT = `stone|${Biome.Snow}` as const;
const fits = { w: [28, 46], deep: [26, 36], storeys: [1, 3], pitch: [0.5, 0.62], roofs: [TILE, TILE, SLATE] } as const;
const narrow = { ...fits, w: [20, 34], storeys: [2, 3], roofs: [TILE] } as const;

export const houses: House[] = [
  { id: 'wooden-house', name: 'Wooden house', weight: 3, quarter: ['outer', 'city'], shape: 'hip', bodies: ['wood'], ...fits, says: SAYS, build(b, p) { house(b, p, {}); } },
  { id: 'stone-house', name: 'Stone house', weight: 6, quarter: ['city', 'inner'], shape: 'hip', bodies: ['stone', LIGHT], ...fits, says: [...SAYS, { what: 'Stone is what the city likes best to build with, and it is light in colour.', basis: 'book', src: [{ book: 'TGS', ch: 42 }] }], build(b, p) { house(b, p, {}); } },
  { id: 'row-house', name: 'House in a row', weight: 4, quarter: ['outer', 'city'], bodies: ['wood', 'stone', 'stone'], ...narrow, says: SAYS, build(b, p) { house(b, p, { row: true }); } },
  { id: 'shop', name: 'Shop', weight: 2, quarter: ['outer', 'city', 'inner'], bodies: ['wood', 'stone', 'stone'], ...narrow, says: [...SAYS, ...SHOP], build(b, p) { house(b, p, { row: true, shop: true }); } },
  { id: 'maule-house', name: 'House in the mud outside the wall', weight: 5, quarter: ['outer'], shape: 'hip', bodies: ['stone', 'wood'], ...fits, storeys: [1, 2], says: [...SAYS, ...OUTER], build(b, p) { house(b, p, { poor: true }); } },
  {
    id: 'farmhouse', name: 'Farmhouse', weight: 1, quarter: ['village'], shape: 'hip', bodies: ['stone'], ...fits, w: [28, 38], storeys: [1, 1], roofs: [TILE, SLATE],
    says: [
      { what: 'The houses are small and cramped, of rough stone, and badly run down.', basis: 'book', src: [{ book: 'TSR', ch: 18 }, { book: 'TSR', ch: 22 }] },
      { what: 'The roofs are like those of the city, with gaps in them.', basis: 'guess', why: 'The books never say what covers a farmhouse.' }, GUESS.openings,
    ], build(b, p) { house(b, p, { farm: true }); },
  },
];
