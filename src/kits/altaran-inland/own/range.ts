// More of the houses that the small towns and villages of Altara would have. None is described in the books. They keep to what
// is told: pale stone or brick under reddish tile, river stone under thatch, iron over the lower windows, and lords who hold a
// few miles each and watch their neighbours. Shapes come from the hill towns of Spain and Provence.
import { BRICK, THATCH, TILE } from '../../../layers/settlements/kits';
import type { House, Plot, Raise, Say } from '../../format';
import { free, openings, shell, SIZES } from '../houses';

const STONES: Say = { what: 'Pale stone under reddish tile.', basis: 'inferred', src: [{ book: 'CoT', ch: 29 }, { book: 'KoD', ch: 11 }], why: 'So farms and a town of this country are told.' };
const BRICKS: Say = { what: 'Brick under tile, three or four storeys high.', basis: 'inferred', src: [{ book: 'KoD', ch: 11 }], why: 'So most houses on Maderin’s main street are told.' };
const MADE = (first: Say, what: string, why: string): Say[] => [first, { what, basis: 'guess', why }, SIZES];
const SQUARE = { door: 'door', window: 'window', wide: 4.7, tall: 4.2, pane: 'wood' } as const, ROUND = { door: 'arch-door', window: 'arch-window', wide: 4.2, tall: 5.8, pane: 'wood' } as const;

/** Two floors of river stone under thatch: a room for the boat's goods, and the family over it. */
function riverHouse(b: Raise, p: Plot) {
  const s = shell(b, p, { roof: p.roof === THATCH ? 'thatch' : 'tiles', face: 'cobble' }), side = b.rng() < 0.5 ? -1 : 1, x = side * p.w * 0.24, floor = p.h / p.storeys;
  openings(b, p, s, { ...SQUARE, skip: (at) => Math.abs(at - x) < 7.5 });
  s.front.put('barn-door', 'wood', x, 0, 0.35, { size: [8.4, Math.max(7.4, Math.min(8.6, floor - 0.8)), undefined], shade: 0.95 }).put('barrel', 'wood', x + side * 5.4, 0, 1.8);
  if (b.rng() < 0.6) s.back.put('firewood', 'wood', side * p.w * 0.2, 0, 0.9, { size: [6.5, 3.4, undefined] });
}
/** A lord with one valley still needs a house that can be held: thick walls, and nothing wide near the ground. */
function towerHouse(b: Raise, p: Plot) {
  const s = shell(b, p, { roof: 'tiles', face: 'ashlar', shade: 1.05 }), floor = p.h / p.storeys;
  for (const [wall, wide] of free(p, s)) for (let k = 0; k < p.storeys; k++) for (const at of [-0.27, 0.27]) wall.put(k === p.storeys - 1 ? 'arch-window' : 'window-small', 'wood', at * wide, k * floor + floor * (k === p.storeys - 1 ? 0.2 : 0.45), 0.28, { size: k === p.storeys - 1 ? [4, Math.min(5.8, floor * 0.62), undefined] : undefined });
  s.front.put('arch-door', 'wood', 0, 0.5, 0.3, { size: [5, Math.min(8.2, floor - 0.8), undefined], shade: 0.8 }).put('steps', 'stone', 0, -0.5, 0.3, { size: [5.6, 1.2, undefined] }).put('hitch-post', 'wood', p.w * 0.32, 0, 7);
  for (const [wall, wide] of free(p, s)) wall.put('box', 'stone', 0, (p.storeys - 1) * floor - 0.5, 0.15, { size: [wide + 0.6, 0.9, 0.8], shade: 1.08, seen: 1 });
}
/** Olives are crushed out in front and pressed inside. The oil goes into jars as high as a man's hip. */
function press(b: Raise, p: Plot) {
  const s = shell(b, p, { roof: 'tiles', face: 'ashlar', shade: 1.12 }), side = b.rng() < 0.5 ? -1 : 1, x = side * p.w * 0.22;
  openings(b, p, s, { ...SQUARE, skip: (at) => Math.abs(at - x) < 8 });
  s.front.put('barn-door', 'wood', x, 0, 0.35, { size: [9, Math.max(7.4, Math.min(9, p.h / p.storeys - 0.8)), undefined], shade: 0.95 }).put('olive-mill', 'stone', x, 0, 8.5, { shade: 1.05 });
  for (let i = 0; i < 4; i++) s.front.put('jar', BRICK, -side * (p.w * 0.02 + i * 2.7), 0, 1.9, { shade: b.between(0.95, 1.25) });
}
/** A salt merchant's or a drover's house: a coach way through it, and the yard behind. */
function gateHouse(b: Raise, p: Plot) {
  const brick = p.body === BRICK, s = shell(b, p, brick ? { roof: 'tiles', chimney: 'chimney-brick', stack: BRICK } : { roof: 'tiles', face: 'ashlar' }), floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1, x = side * p.w * 0.2, high = Math.max(8.2 * 1.27, Math.min(11, floor - 0.6));
  openings(b, p, s, { ...ROUND, grille: !brick, skip: (at) => Math.abs(at - x) < 8.5 });
  s.front.put('barn-door', 'wood', x, 0, 0.35, { size: [10, Math.max(7.5, Math.min(high, floor - 0.7)), undefined], shade: 0.9 }).put('box', 'stone', x, Math.min(high, floor - 0.7), 0.5, { size: [12.4, 0.7, 1], shade: 1.1 });
  s.front.put('hitch-post', 'wood', x - side * 6.4, 0, 3);
  for (let k = 1; k < p.storeys; k++) s.front.put('box', 'stone', 0, k * floor - 0.4, 0.1, { size: [p.w, 0.7, 0.7], shade: 1.05, seen: 1.2 });
}
/** A shop with one room above another. */
function shop(b: Raise, p: Plot) {
  const s = shell(b, p, { roof: 'tiles', chimney: 'chimney-brick', stack: BRICK }), floor = p.h / p.storeys, wide = Math.min(14, p.w - 9), side = b.rng() < 0.5 ? -1 : 1, x = side * (p.w / 2 - wide / 2 - 1);
  openings(b, p, s, { ...ROUND, door: 'door', wide: 3.9, tall: 5.4, laundry: 0.15, skip: (at) => Math.abs(at - x) < wide / 2 + 2.4 });
  s.front.put('shopfront', 'wood', x, 0, 0.3, { size: [wide, Math.min(8.9, floor - 0.4), undefined], shade: b.between(0.95, 1.35) }).put('table', 'wood', x, 0, 3.6, { size: [6, undefined, undefined], shade: 1.2 });
}

const low = { pitch: [0.38, 0.44] } as const;
export const range: House[] = [
  { id: 'altara-river-house', name: 'Tall house of river stone', weight: 2.4, quarter: ['village'], bodies: ['stone'], roofs: [THATCH], w: [28, 42], deep: [20, 28], storeys: [2, 2], build: riverHouse, says: MADE({ what: 'Rounded river stones under thatch.', basis: 'inferred', src: [{ book: 'TFoH', ch: 26 }], why: 'So Salidar’s houses are told.' }, 'Below is a room for goods off the boats, and the family lives above the damp.', 'Most of these villages live by a river.') },
  { id: 'altara-tower-house', name: 'Strong house of a small lord', weight: 0.3, quarter: ['village', 'city'], ...low, bodies: ['stone'], roofs: [TILE], w: [26, 34], deep: [24, 30], storeys: [2, 3], build: towerHouse, says: MADE(STONES, 'Nothing wide opens near the ground, and the best room is at the top.', 'Altara’s lords hold little and trust nobody. In such countries a house was built to stand a night’s raid.') },
  { id: 'altara-press', name: 'Olive press', weight: 0.4, quarter: ['village', 'city'], ...low, bodies: ['stone'], roofs: [TILE], w: [36, 50], deep: [22, 30], storeys: [1, 1], build: press, says: MADE(STONES, 'Olives are crushed under a stone that a mule turns, and the oil stands in jars.', 'The books name olive groves in this country. The oil has to be pressed somewhere.') },
  { id: 'altara-gate-house', name: 'House with a wagon way', weight: 1.4, quarter: ['city'], ...low, bodies: ['stone', BRICK], roofs: [TILE], w: [32, 36], deep: [24, 30], storeys: [2, 3], build: gateHouse, says: MADE(STONES, 'Wide doors let a wagon through to the yard, where salt, hides or wine are loaded.', 'These towns live by what the roads bring.') },
  { id: 'altara-shop', name: 'Shop in a brick town', weight: 1.5, quarter: ['city'], ...low, bodies: [BRICK], roofs: [TILE], w: [22, 30], deep: [24, 32], storeys: [3, 4], build: shop, says: MADE(BRICKS, 'The shutter of the shop lets down to the street, and the family lives above it.', 'A main street of tall houses is a street of shops.') },
];
