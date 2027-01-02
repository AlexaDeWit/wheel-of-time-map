// More of the houses that a city between canals would have. The novels tell of its stone, its tiles and its canals. What people did for a
// living in the back streets, and what that did to their houses, is ours.
import type { House, Plot, Raise, Say } from '../../format';
import { BOOK, FILL, house } from '../build';
import { CITY, fits, STONES } from '../houses';
import { GRAY, ORANGE, PLASTER, RED, ROSE, ROSY, WHITE, WOOD } from '../stuffs';

const MADE = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const skin = (p: Plot) => (p.body === PLASTER ? 'plaster' : 'dressed') as 'plaster' | 'dressed';

/** Jars by the door, and a beam under the roof that lifts them to the loft. */
function oil(b: Raise, p: Plot) {
  const { walls, floor, z, beside, room, side } = house(b, p, { finish: skin(p), bare: true, lift: true }), { front } = walls;
  front.put('barn-door', WOOD, beside, 0, z, { size: [Math.min(9, room - 1), Math.min(9.2, floor - 0.8, Math.max(7.4, p.h - 11.9)), undefined] }).put('hoist', WOOD, beside, p.h - 11.6, z, { size: [5.4, 9.4, undefined] });
  for (let i = 0; i < 5; i++) front.put('jar', ROSE, beside + side * (-4 + i * 2.1), 0, 2.2 + (i % 2) * 1.9, { size: [undefined, b.between(3.1, 4.6), undefined], shade: b.between(0.85, 1.1) });
}
/** A boat on blocks before the doors, and its planks beside it. */
function boats(b: Raise, p: Plot) {
  const { walls, floor, z, beside, room } = house(b, p, { finish: 'rough', bare: true }), { front } = walls;
  front.put('barn-door', WOOD, beside, 0, z, { size: [Math.min(12, room - 1), Math.min(9.4, floor - 0.6), undefined] });
  for (const x of [-7, 7]) front.put('box', WOOD, beside + x, 0, 4.9, { size: [1, 1.5, 6], shade: 0.7 });
  front.put('fisher-hull', WOOD, beside, 1.3, 4.9, { size: [Math.min(25, room + 2), undefined, undefined] });
}
/** Eel baskets and sheaves of reed: the marsh feeds them, and roofs their sheds. */
function marsh(b: Raise, p: Plot) {
  const { walls, beside, side, room } = house(b, p, { finish: 'rough', bare: true }), { front } = walls;
  front.put('eel-traps', WOOD, beside, 0, 7, { size: [Math.min(11, room), undefined, undefined], shade: 1.15 });
  front.put('window-small', WOOD, beside, 4.5, 0.38);
  const wall = walls[side > 0 ? 'right' : 'left']; if (p.place === 'alone') wall.put('reed-sheaves', ORANGE, 0, 0, 3, { shade: 1.25 });
}

export const range: readonly House[] = [
  { id: 'illian-gallery-house', name: 'House with a long balcony', weight: 2.2, quarter: ['city'], bodies: [...STONES, PLASTER], ...fits, w: [28, 40], storeys: [3, 4], build: (b, p) => { house(b, p, { finish: skin(p), gallery: true }); }, says: [BOOK.stone, BOOK.tiles, FILL.slats, FILL.chimneys, { ...FILL.balcony, what: 'One balcony of stone runs the whole width of the house.' }, FILL.size] },
  { id: 'illian-tower-house', name: 'Tall narrow house with a turret', weight: 1, quarter: ['city'], bodies: [...STONES], ...fits, w: [20, 27], storeys: [4, 4], build: (b, p) => { house(b, p, { finish: 'dressed', turret: true, gabled: true }); }, says: [...CITY, MADE('The stair goes on up to an open turret, for the breeze.', 'Ground between canals is dear, so a house grows upwards.')] },
  { id: 'illian-oil-store', name: 'Oil merchant’s', weight: 1.1, quarter: ['city', 'outer'], bodies: [...STONES, PLASTER], ...fits, w: [32, 42], storeys: [2, 3], build: oil, says: [...CITY, { what: 'Illian grows olives.', basis: 'book', src: [{ book: 'TDR', ch: 32 }] }, MADE('Oil stands in jars by the door, and a beam lifts them to the loft.', 'The oil of all those olives must be stored and sold somewhere.')] },
  { id: 'illian-boat-builder', name: 'Boat builder’s', weight: 0.7, quarter: ['city', 'outer'], bodies: [GRAY, ROSY, WHITE], ...fits, w: [34, 46], storeys: [2, 3], build: boats, says: [BOOK.finish, BOOK.tiles, BOOK.canals, MADE('A small boat stands on blocks before wide doors.', 'Somebody builds and mends all those barges.'), FILL.size] },
  { id: 'illian-marsh-house', name: 'House of reed cutters', weight: 0.25, quarter: ['village', 'outer'], bodies: [GRAY, ROSY], ...fits, w: [34, 40], deep: [24, 28], storeys: [1, 2], roofs: [RED, ORANGE, ROSE], build: marsh, says: [BOOK.finish, BOOK.tiles, MADE('Eel baskets hang on a rail to dry, and sheaves of reed lean on the wall.', 'The city stands in a marsh, and people who live in a marsh cut reeds and catch eels.'), FILL.size] },
];
