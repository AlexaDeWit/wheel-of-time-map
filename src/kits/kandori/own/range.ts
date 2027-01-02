// More of the houses that the cities of Kandor would have. None is described in the books. They keep to what is told: gray stone under tiles of
// every colour, lamps high on the walls, and a country of merchants, whose guilds name the trade of everyone who wears their chains. The halls
// of such guilds stood round the squares of Bruges, Riga and Antwerp, and that is where ours come from.
import type { House, Plot, Raise, Say } from '../../format';
import { chimneys, LAMPS, lamps, line, rows, SIZES, spot, strongDoor, TILES } from '../build';
import { ends, PAINTS, roofs, shell, stack } from '../houses';
import { BLUE, BRICK, BROWN, CREAM, GOLD, GRAY, GREEN, RED, STONE } from '../stuffs';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });

/** Tall, tiled under the top windows, with one great door for everyone who pays to belong. */
function guild(b: Raise, p: Plot) {
  const other = p.roof === RED ? CREAM : p.roof === GREEN ? GOLD : RED, { walls, m } = shell(b, p, { tiles: [p.roof, other], figure: other }), floor = p.h / p.storeys, n = Math.max(3, Math.floor(p.w / 10) | 1), mid = (n - 1) / 2, paint = b.pick(PAINTS.slice(0, 4));
  rows(walls, m, 'front', n, paint, 1.1, { skip: (k, i) => !k && i === mid }); rows(walls, m, 'back', n, 'wood', 1, { skip: (k, i) => !k && i === mid });
  strongDoor(walls.front, 0, { wide: 6.4, high: Math.min(9, floor - 1) }); strongDoor(walls.back, 0, { wide: 4.8, high: Math.min(7.8, floor - 1.3) });
  for (let k = 1; k < p.storeys; k++) line(walls, p, 'band', STONE, k * floor + 0.2, ['front']);
  lamps(walls.front, [-5.6, 5.6], Math.min(8, floor - 1.5));
  for (const k of ends(p)) walls[k].put('window-small', 'wood', 0, p.h + p.rise * 0.25, 0.2);
  chimneys(b, m, p.place === 'alone' ? [-0.34, 0.34] : [0.34]);
}
/** Furs come down from the north by the bale. They hang in front by day, and go up by a beam at night. */
function furs(b: Raise, p: Plot) {
  const { walls, m } = shell(b, p), floor = p.h / p.storeys, side = b.rng() < 0.5 ? 1 : -1, n = Math.max(3, Math.round(p.w / 11)), top = (p.storeys - 1) * floor, x = side * p.w * 0.2;
  walls.front.put('barn-door', 'wood', x, 0.1, 0.3, { size: [9.6, Math.max(7.5, Math.min(9.4, floor - 0.8)), undefined] }).put('hoist', 'wood', x, top + 0.3, 0.3, { size: [6, Math.max(8.5, Math.min(11, p.h - top - 0.7)), undefined] }).put('pelts', BROWN, -side * (p.w * 0.07 + 1.1), 0, 5.4, { size: [Math.min(15, p.w * 0.54 - 8), undefined, undefined], shade: 0.9 });
  rows(walls, m, 'front', n, 'wood', 1.05, { skip: (k, i) => !k || Math.abs(spot(p.w, n, i) - x) < 6.4 }); rows(walls, m, 'back', n, 'wood', 1, { skip: (k, i) => !k && !i });
  walls.front.put('door', 'wood', -side * p.w * 0.34, 0.5, 0.3, { size: [4.4, Math.min(7.6, floor - 1), undefined] }); walls.back.put('door', 'wood', spot(p.w, n, 0), 0.4, 0.3, { size: [4.2, Math.min(7.4, floor - 1), undefined] });
  lamps(walls.front, [-side * p.w * 0.34 + side * 4], Math.min(8, floor - 1.5)); stack(b, p);
}
/** Canluum climbs its hills. Here the shop is below, and the next street's door is a floor higher. */
function stepped(b: Raise, p: Plot) {
  const other = p.roof === RED ? GREEN : p.roof === GREEN ? GOLD : CREAM, { walls, m } = shell(b, p, { tiles: [p.roof, other] }), floor = p.h / p.storeys, paint = b.pick(PAINTS.slice(0, 4)), n = Math.max(2, Math.round(p.w / 10)), long = Math.min(15, p.w * 0.42), gap = p.w / 2 - long / 2 - 1.2;
  for (const e of p.w > 33 ? [-1, 1] : [-1]) walls.front.put('shopfront', paint, e * gap, 0, 0.3, { size: [long, Math.min(8.9, floor - 0.5), undefined], shade: 1.05 }).put('awning', 'sail', e * gap, 0, 0.5, { size: [long, Math.min(9.3, floor + 0.3), undefined], shade: b.between(0.85, 1) });
  walls.front.put('door', paint, p.w > 33 ? 0 : p.w / 2 - 4, 0.6, 0.3, { size: [4.5, Math.min(7.7, floor - 1), undefined] }).put('steps', STONE, p.w > 33 ? 0 : p.w / 2 - 4, -0.4, 0.3, { size: [5, 1.1, undefined], shade: GRAY * 1.15 });
  rows(walls, m, 'front', n, paint, 1.1, { skip: (k) => !k }); rows(walls, m, 'back', n, 'wood', 1, { skip: (k, i) => !k && !i });
  walls.back.put('door', 'wood', spot(p.w, n, 0), 0.4, 0.3, { size: [4.2, Math.min(7.4, floor - 1), undefined] });
  lamps(walls.front, [0], floor + 0.9); stack(b, p);
}

const fits = { pitch: [0.72, 0.84] } as const, dyes = [RED, GREEN, BLUE, GOLD];
export const range: House[] = [
  { id: 'kandori-guild-house', name: 'House of a merchants’ guild', weight: 0.8, quarter: ['city', 'inner'], ...fits, bodies: [STONE, BRICK], roofs, w: [40, 52], deep: [28, 34], storeys: [3, 3], build: guild, says: [LAMPS, TILES, MADE('It is taller and wider than its neighbours, with lozenges on the roof and one great door.', 'Merchants in Kandor wear the chains of their guilds. The guilds would have halls.'), SIZES] },
  { id: 'kandori-fur-hall', name: 'Fur hall', weight: 0.8, quarter: ['city', 'outer'], ...fits, bodies: [STONE], roofs: dyes, w: [36, 48], deep: [26, 34], storeys: [2, 3], build: furs, says: [LAMPS, MADE('Pelts hang on a rail before the door, and bales go up by a beam.', 'Furs are among what the north sells to the south.'), SIZES] },
  { id: 'canluum-double-shop', name: 'House over two shops', weight: 2, quarter: ['city'], ...fits, bodies: [STONE, STONE, BRICK], roofs: dyes, w: [28, 44], deep: [24, 32], storeys: [2, 3], build: stepped, says: [LAMPS, TILES, SIZES, MADE('Two shops share the front, with the stair to the rooms between them.', 'In a street of shops the ground floor is worth more than the rooms.')] },
];
