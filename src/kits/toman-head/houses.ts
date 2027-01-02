// The ordinary houses of Falme, from the harbour to the top of the town, and those of the hill villages inland.
import type { Mat } from '../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../format';
import { SAYS, WALL, entry, lamp, lid, open, pane, shell, spread } from './build';
import { BLUE, CLAY, CUT, DRIFT, PALE, SLATE, SLATED, STONE, WOOD } from './mats';

const PAINTS: readonly Mat[] = [WOOD, DRIFT, BLUE, BLUE];

interface Kind { shop?: boolean; loft?: boolean; stoop?: number; fine?: boolean; sea?: boolean }
function falme(b: Raise, p: Plot, { shop = false, loft = false, stoop = 0.6, fine = false, sea = false }: Kind) {
  const { w, h, storeys, place } = p, floor = h / storeys, wood = b.pick(PAINTS), sides = shell(b, p, { body: p.body, roof: p.roof, place, plot: true, fine, stacks: storeys > 1 || b.rng() < 0.4 ? 2 : 1 });
  const many = Math.max(2, Math.floor(w / (fine ? 9.5 : 10.5))), room = w / many - 0.6, xs = spread(many, w * 0.95), door = many > 2 ? 1 + Math.floor(b.rng() * (many - 2)) : b.rng() < 0.5 ? 0 : 1;
  const high = Math.min(7.4, floor + (storeys > 1 ? 0.6 : -2) - stoop), y = (k: number) => k * floor + (k ? Math.min(2.6, floor * 0.24) : Math.max(2.4, stoop + 1.1)), tall = storeys > 1 ? 1 : Math.min(1, (floor - 3.1) / 5.9);
  for (let k = 0; k < storeys; k++) xs.forEach((x, i) => {
    if (k ? !loft || i !== door : i !== door && !shop && !loft) pane(sides.front, x, y(k), room, wood, { high: tall });
    const back = i === many - 1 - door;
    if (!k && back) entry(sides.back, x, wood, { foot: 0.5, high: Math.min(7, floor - 2.2), wide: 4.4, frame: false });
    else if (fine ? i % 2 === 0 : storeys > 1 || i % 2 === 0) pane(sides.back, x, y(k), room, wood, { stone: storeys < 3, high: tall });
  });
  for (const [k] of open(place, p).slice(2)) for (let s = fine ? 1 : 0; s < storeys; s++) pane(sides[k], b.pick([-0.2, 0.2]) * p.deep, y(s), 7, wood, { stone: !fine, high: tall });
  if (loft) {
    sides.front.put('barn-door', wood, xs[door], 0.1, 0.75, { size: [9.4, Math.min(8, floor - 1.6), undefined] }).put('hoist', DRIFT, xs[door], floor - 1.4, 0.2, { size: [undefined, 8.7, undefined] });
    xs.forEach((x, i) => { if (Math.abs(i - door) > 0 && Math.abs(x - xs[door]) > 8) sides.front.put('window-small', wood, x, 4.6, 0.3); });
  } else entry(sides.front, xs[door], wood, { foot: stoop, high, wide: Math.min(4.8, w / many - 2.6) });
  if (shop) for (const s of [-1, 1]) { const from = xs[door] + s * 4.4, to = (s * w) / 2, wide = Math.abs(to - from) - 1; if (wide > 8.6) sides.front.put('shopfront', wood, (from + to) / 2, 0.5, 0.3, { size: [Math.min(16, wide), Math.min(8.6, floor - 0.6), undefined] }); }
  if (fine && place !== 'middle') for (const x of spread(2, w * 0.66)) { const t = 0.3, z = (p.deep / 2) * (1 - t); b.put('dormer', wood, x, h + p.rise * t - 0.4, z - 2.4).put('dormer-roof', p.roof, x, h + p.rise * t + 3.9, z - 2.2, { shade: SLATED }); }
  if (fine || (storeys > 1 && b.rng() < 0.4)) lamp(sides.front, xs[door] + 4.6, stoop + 5.4);
  if (sea) { // what a fisherman leaves by his wall
    const at = xs[door === 0 ? many - 1 : 0];
    if (b.rng() < 0.5) sides.front.put('creels', WOOD, at, 0, 1.9, { shade: 1.1 }); else if (b.rng() < 0.5) sides.front.put('barrel', WOOD, at, 0, 1.6);
    if (b.rng() < 0.5) sides.back.put('net-rack', DRIFT, 0, 0, 5, { shade: 1.05 });
  }
}

/** A flat-roofed house of the hill villages. Its own box is the whole of what shows from afar. */
export function village(b: Raise, p: Plot, { stair = false, sound = false, plot = true } = {}) {
  const { w, deep, h, storeys, place } = p, floor = h / storeys, wood = b.pick(PAINTS), sides = b.walls(w, deep), free = open(place, p);
  b.put('block', p.body, 0, 0, 0, { size: [w, h, deep], as: plot ? 'walls' : undefined, seen: 0, shade: WALL });
  lid(b, p, place);
  for (const [k, wide] of free) for (let i = 0; i < storeys; i++) sides[k].bays('rubblework', p.body, wide, i * floor, { size: [undefined, floor], shade: WALL * 1.1 });
  const many = Math.max(2, Math.floor(w / 11)), xs = spread(many, w * 0.94), door = Math.floor(b.rng() * many), tall = Math.min(0.95, (floor - 3.9) / 5.7), room = w / many - 1;
  for (let k = 0; k < storeys; k++) xs.forEach((x, i) => {
    const y = k * floor + 2.4;
    if (k || i !== door) pane(sides.front, x, y, room, wood, { high: tall });
    if (k || i !== many - 1 - door) { if ((i + k) % 2) pane(sides.back, x, y, room, wood, { high: tall, stone: false }); } else entry(sides.back, x, wood, { foot: 0.4, high: Math.min(6.8, floor - 1.8), wide: 4.2, frame: false });
  });
  entry(sides.front, xs[door], wood, { foot: 0.5, high: Math.min(6.9, (floor - 1.6) / 1.27), wide: 4.5 });
  const end = free.find(([k]) => k === 'right') ? 'right' : free.find(([k]) => k === 'left') ? 'left' : null;
  if (end && stair && deep > 20) sides[end].put('stair', STONE, 0, 0, 0.3, { size: [Math.min(20, deep * 0.85), h, undefined], shade: WALL * 1.15 });
  else if (end) pane(sides[end], 0, 2.4, 7, wood, { high: tall, stone: false });
  b.put('chimney', PALE, (b.rng() < 0.5 ? -1 : 1) * (w / 2 - 3.4), h - 0.6, -deep * 0.15, { size: [4.2, 6.6, undefined], turn: Math.PI / 2, seen: 0, shade: CUT });
  for (const x of [-0.3, 0.3]) sides.back.put('spout', CLAY, x * w, h - 0.7, 0.2, { shade: 1.1 });
  if (sound || b.rng() < 0.6) b.put('roller', PALE, w * b.between(-0.2, 0.2), h + 0.2, deep * b.between(-0.1, 0.25), { turn: b.between(-0.6, 0.6), shade: CUT * 1.1 });
  const spare = xs[door === 0 ? many - 1 : 0], r = b.rng();
  if (r < 0.35) sides.front.put('bench', DRIFT, spare, 0, 1.4, { size: [5, undefined, undefined] }); else if (r < 0.6) sides.front.put('barrel', WOOD, spare, 0, 1.7);
  if (b.rng() < 0.5) sides.back.put('firewood', WOOD, xs[door], 0, 0.5, { size: [6.5, 3.4, undefined] });
}

export const SHARED = { pitch: [0.56, 0.62], roofs: [SLATE], bodies: [STONE] } as const;
const INLAND: Say[] = [SAYS.flat, SAYS.beams, SAYS.same, SAYS.clay, { what: 'Stairs outside to some of the roofs, and what lies about.', basis: 'guess', why: 'A flat roof is used if one can get up to it. None is described so closely.' }];
export const houses: House[] = [
  { id: 'harbour-house', name: 'Low wide house', weight: 6, quarter: ['outer', 'city'], ...SHARED, w: [40, 60], deep: [22, 27], storeys: [1, 1], says: [SAYS.stone, SAYS.squat, SAYS.shutters, SAYS.gables, SAYS.small], build(b, p) { falme(b, p, { sea: true }); } },
  { id: 'street-house', name: 'House on a climbing street', weight: 4, quarter: ['outer', 'city'], ...SHARED, w: [26, 42], deep: [24, 32], storeys: [2, 2], says: [SAYS.stone, SAYS.taller, SAYS.stoops, SAYS.shutters, SAYS.gables, SAYS.small], build(b, p) { falme(b, p, { stoop: 1.8 }); } },
  { id: 'shop', name: 'Shop', weight: 2, quarter: ['city', 'inner'], ...SHARED, w: [34, 46], deep: [24, 32], storeys: [2, 3], says: [SAYS.stone, SAYS.taller, SAYS.shutters, { what: 'The shops are side by side, with narrow alleys between them.', basis: 'book', src: [{ book: 'TGH', ch: 46 }] }, SAYS.gables, SAYS.small], build(b, p) { falme(b, p, { shop: true }); } },
  { id: 'sail-loft', name: 'House with a sail loft', weight: 2, quarter: ['outer'], ...SHARED, w: [32, 44], deep: [24, 30], storeys: [2, 2], says: [SAYS.stone, SAYS.loft, SAYS.gables, SAYS.small], build(b, p) { falme(b, p, { loft: true, sea: true }); } },
  { id: 'high-house', name: 'Tall house at the top of the town', weight: 5, quarter: ['inner'], ...SHARED, w: [42, 56], deep: [32, 38], storeys: [3, 4], says: [SAYS.stone, SAYS.taller, SAYS.stoops, SAYS.shutters, { what: 'The largest would do as manors for a lesser lord of Illian.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] }, SAYS.gables, SAYS.small], build(b, p) { falme(b, p, { stoop: 2.5, fine: true }); } },
  { id: 'village-house', name: 'Flat-roofed house', weight: 6, quarter: ['village'], shape: 'flat', ...SHARED, roofs: [CLAY], w: [26, 42], deep: [20, 27], storeys: [1, 1], says: INLAND, build(b, p) { village(b, p, { stair: b.rng() < 0.4 }); } },
  {
    id: 'fishers-house', name: 'Fisherman’s house', weight: 2, quarter: ['village'], shape: 'flat', ...SHARED, roofs: [CLAY], w: [26, 38], deep: [20, 25], storeys: [1, 1],
    says: [...INLAND, { what: 'Some villages of the headland live by fishing.', basis: 'book', src: [{ book: 'KoD', ch: 14 }] }, { what: 'Nets and split fish hung on racks to dry.', basis: 'guess', why: 'The book names the trade and not how it is done.' }],
    build(b, p) { village(b, p); const { back } = b.walls(p.w, p.deep); back.put('fish-rack', DRIFT, -p.w * 0.2, 0, 7).put('net-rack', DRIFT, p.w * 0.25, 0, 6.5, { size: [11, undefined, undefined] }).put('creels', WOOD, 0, 0, 2.2); },
  },
  { id: 'upper-house', name: 'Village house of two storeys', weight: 1, quarter: ['village'], shape: 'flat', ...SHARED, roofs: [CLAY], w: [32, 46], deep: [22, 28], storeys: [2, 2], says: INLAND, build(b, p) { village(b, p); } },
];
