// More of what would stand in Maradon and the towns of Saldaea. None is described in the books. They keep to what is told: dark stone, slate,
// straight walls and small windows, like keeps, in a country of horsemen who sell furs and ice peppers. The long house for soldiers and the smith's
// row by the gate come from the garrison towns of Poland and Hungary.
import type { House, Plot, Raise, Say } from '../../format';
import { DARKSTONE, horse, horsePost, keep, KEEPLIKE, LIKE_MARADON, LIT, lamps, openings, peppers, SIZES, SLATED, spot, stacks, wayIn } from '../build';
import { box, common, ends, open, PAINTS } from '../houses';
import { DIM, OXBLOOD, STONE, TRIM } from '../stuffs';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });

/** Two doors, two stairs, and beds for a company over their own stores. */
function barracks(b: Raise, p: Plot) {
  const n = Math.max(4, Math.round(p.w / 11)), doors = [1, n - 2], floor = p.h / p.storeys, xs = doors.map((i) => spot(p.w, n, i)), paint = b.pick(PAINTS), { walls, m } = keep(b, box(p), open(p), p.place, { front: xs.map((x) => [x, 3.6] as const), back: [[0, 3.2]] });
  openings(walls, m, 'front', n, { paint, skip: (k, i) => !k && doors.includes(i) }); openings(walls, m, 'back', n, { skip: (k, i) => !k && Math.abs(spot(p.w, n, i)) < 4 });
  for (const k of ends(p)) openings(walls, m, k, 2, { skip: (f) => !f });
  for (const x of xs) wayIn(walls.front, x, { high: Math.min(7.8, floor - 1.3) });
  walls.back.put('door-strapped', 'wood', 0, 0.3, 0.25, { size: [4.2, Math.min(7.2, floor - 1.4), undefined], shade: 0.9 });
  walls.front.bays('band', STONE, p.w, floor + 0.3, { shade: TRIM }); lamps(walls.front, [0], Math.min(8, floor - 1.6));
  for (const x of [-0.06, 0.06]) horsePost(b, x * p.w, p.deep / 2 + 8);
  walls.front.put('brazier', STONE, xs[0] + 6, 0, 5, { shade: DIM, seen: 3 }); stacks(b, p, [-0.3, 0.3]);
}
/** A smith who works for riders, with a horse waiting. */
function farrier(b: Raise, p: Plot) {
  const floor = p.h / p.storeys, side = b.rng() < 0.5 ? 1 : -1, x = side * p.w * 0.2, n = Math.max(3, Math.round(p.w / 11)), door = -side * p.w * 0.32, { walls, m } = keep(b, box(p), open(p), p.place, { front: [[x, 6.4], [door, 3.6]], back: [[0, 3.2]] });
  walls.front.put('barn-door', 'wood', x, 0.1, 0.3, { size: [10, Math.max(7.5, Math.min(9.4, floor - 0.8)), undefined], shade: 0.9 }); wayIn(walls.front, door, { high: Math.min(7.8, floor - 1.3) });
  openings(walls, m, 'front', n, { skip: (k) => !k }); openings(walls, m, 'back', n, { skip: (k, i) => !k && Math.abs(spot(p.w, n, i)) < 4 });
  walls.back.put('door-strapped', 'wood', 0, 0.3, 0.25, { size: [4.2, Math.min(7.2, floor - 1.4), undefined], shade: 0.9 });
  walls.front.put('anvil', 'wood', x - side * 7.4, 0, 4).put('brazier', STONE, x - side * 7.2, 0, 8.4, { shade: DIM, seen: 3 }).put('trough', STONE, door, 0, 8, { shade: DIM });
  horsePost(b, x + side * 3, p.deep / 2 + 11); horse(b, x - side * 1.2, p.deep / 2 + 10.5, Math.PI / 2, Math.floor(b.rng() * 5));
  lamps(walls.front, [door - side * 4], Math.min(8, floor - 1.6)); stacks(b, p, [-side * 0.3, side * 0.34]);
}
/** Furs on the rail, peppers under the eaves, and a beam for the bales. */
function furs(b: Raise, p: Plot) {
  const floor = p.h / p.storeys, top = (p.storeys - 1) * floor, side = b.rng() < 0.5 ? 1 : -1, x = side * p.w * 0.22, n = Math.max(3, Math.round(p.w / 11)), { walls, m } = keep(b, box(p), open(p), p.place, { front: [[x, 6.2]], back: [[0, 3.2]] });
  walls.front.put('barn-door', OXBLOOD, x, 0.1, 0.3, { size: [9.4, Math.max(7.5, Math.min(9.2, floor - 0.8)), undefined] }).put('hoist', 'wood', x, top + 0.3, 0.3, { size: [6, Math.max(8.5, Math.min(11, p.h - top - 0.7)), undefined], shade: 0.9 }).put('pelts', 'wood', -side * p.w * 0.22, 0, 5.6, { size: [Math.min(15, p.w * 0.4), undefined, undefined], shade: 1.1 });
  openings(walls, m, 'front', n, { skip: (k, i) => Math.abs(spot(p.w, n, i) - x) < 6.6 || !k }); openings(walls, m, 'back', n, { skip: (k, i) => !k && Math.abs(spot(p.w, n, i)) < 4 });
  walls.back.put('door-strapped', 'wood', 0, 0.3, 0.25, { size: [4.2, Math.min(7.2, floor - 1.4), undefined], shade: 0.9 });
  peppers(walls.front, -side * p.w * 0.24, floor - 1.4, Math.min(8, p.w * 0.25)); lamps(walls.front, [0], Math.min(8, floor - 1.6)); stacks(b, p, [-side * 0.3]);
}

const pitch = [0.66, 0.8] as const;
export const range: readonly House[] = [
  { ...common, id: 'saldaean-barracks', name: 'Barracks', weight: 0.7, quarter: ['city', 'outer'], pitch, w: [46, 62], deep: [27, 33], storeys: [2, 3], build: barracks, says: [KEEPLIKE, DARKSTONE, SLATED, LIT, MADE('Two doors lead to beds for a company, over their own stores.', 'Maradon guards the Blight all year, and its soldiers need a roof.'), SIZES] },
  { ...common, id: 'saldaean-farrier', name: 'Farrier’s', weight: 1, pitch, w: [36, 48], deep: [25, 31], storeys: [2, 2], build: farrier, says: [LIKE_MARADON, LIT, MADE('The forge has a door wide enough for a horse, and somebody is usually waiting.', 'No people rides more than the Saldaeans.'), SIZES] },
  { ...common, id: 'saldaean-fur-store', name: 'Store for furs and ice peppers', weight: 0.9, quarter: ['city', 'outer'], pitch, w: [36, 48], deep: [27, 33], storeys: [2, 3], build: furs, says: [DARKSTONE, SLATED, LIT, MADE('Pelts hang on a rail, and white peppers dry over them.', 'The Companion lists furs and ice peppers among what the country sells. Where they are kept isn’t told.'), SIZES] },
];
