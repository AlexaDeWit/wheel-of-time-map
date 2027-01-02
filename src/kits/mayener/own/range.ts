// Where Mayene works for its money. The oilfish are told of, and none of the sheds are. Whale oil towns and the
// boat sheds of Mediterranean arsenals are what we took them from.
import type { House, Plot, Raise, Say } from '../../format';
import { BOOK, FILL, along, spread } from '../build';
import { DARK, NET, PLASTER, SAND, STONE, TEAL, WOOD, tone } from '../stuffs';

/** Plain walls and a roof over them, with stone as high as a cart would scrape. */
function shed(b: Raise, p: Plot) {
  const { w, deep, h, body, roof, place } = p, shade = tone(body), walls = b.put('body', body, 0, 0, 0, { size: [w, h, deep], as: 'walls', seen: 0, shade }).walls(w, deep);
  b.roof('tile', roof, { ...p, up: h, as: 'roof', shade: tone(roof) }).gables(body, { ...p, up: h, as: 'roof', shade });
  for (const k of (['front', 'back', 'left', 'right'] as const).filter((s) => s === 'front' || s === 'back' || place === 'alone' || place === s)) { const wide = along(k, p), n = Math.ceil(wide / 20.9); for (const x of spread(n, wide)) walls[k].put('footing', STONE, x, 0, 0, { size: [wide / n, 2.2, undefined], shade: 0.9 }); }
  return walls;
}
/** The fish are boiled in coppers below, under the great chimney, and the oil runs off into casks. */
function oilHouse(b: Raise, p: Plot) {
  const { front, back } = shed(b, p), floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1;
  for (const wall of [front, back]) { wall.put('barn-door', WOOD, side * p.w * 0.2, 0, 0.35, { size: [10, Math.min(9, floor - 0.5), undefined] }); for (const x of [-0.34, 0]) wall.put('window-small', WOOD, x * side * p.w, 4, 0.35); for (let s = 1; s < p.storeys; s++) for (const x of spread(3, p.w * 0.9)) wall.put('window-small', WOOD, x, s * floor + 3.4, 0.35); }
  for (const x of [-0.3, 0.02]) b.put('chimney', STONE, side * x * p.w, p.h + p.rise * 0.5, -2, { size: [5, p.rise * 0.5 + 13, 4.2], seen: 6, shade: tone(STONE) * 0.8 });
  front.put('tub', WOOD, -side * p.w * 0.2, 0, 7, { size: [6, 3.2, 6] }).put('tub', DARK, -side * p.w * 0.2 + 7.4, 0, 7, { size: [6, 3.2, 6], shade: 0.6 });
  for (let i = 0; i < 5; i++) front.put('barrel', WOOD, side * (p.w * 0.5 - 2) - side * (i % 3) * 2.5, i > 2 ? 3 : 0, 2.6, { shade: b.between(0.8, 1.15) });
}
/** Hoops, staves and new casks: the oil needs a barrel for every barrel. */
function cooper(b: Raise, p: Plot) {
  const { front, back } = shed(b, p), floor = p.h / p.storeys, side = b.rng() < 0.5 ? -1 : 1;
  front.put('barn-door', WOOD, -side * p.w * 0.22, 0, 0.35, { size: [9.4, Math.min(9, floor - 0.5), undefined] }).put('door', WOOD, side * p.w * 0.34, 0.2, 0.1, { size: [4.4, Math.min(8, floor - 1), undefined] });
  back.put('barn-door', WOOD, side * p.w * 0.2, 0, 0.35, { size: [9, Math.min(8.6, floor - 0.5), undefined] });
  for (let s = 1; s < p.storeys; s++) for (const wall of [front, back]) for (const x of spread(3, p.w * 0.92)) wall.put('window', WOOD, x, s * floor + 2, 0.02, { size: [5, Math.min(6, floor - 3.4), undefined] });
  for (let i = 0; i < 6; i++) front.put('barrel', WOOD, side * (p.w * 0.06 + (i % 3) * 2.5), i > 2 ? 3 : 0, 2.8, { shade: b.between(0.9, 1.25) });
  b.put('chimney', p.body, side * p.w * 0.34, p.h + p.rise * 0.55, -2.2, { size: [undefined, p.rise * 0.45 + 6, undefined], seen: 5, shade: tone(p.body) });
}
/** Doors as wide as a boat, a rail to hang nets on, and a bell for when the boats are late. */
function boatShed(b: Raise, p: Plot) {
  const { front, back } = shed(b, p), xs = spread(Math.max(2, Math.round(p.w / 15)), p.w * 0.94);
  for (const x of xs) front.put('barn-door', WOOD, x, 0, 0.35, { size: [Math.min(11.6, (p.w * 0.94) / xs.length - 1.6), Math.min(10.4, p.h / 2 - 0.4), undefined], shade: b.between(0.9, 1.15) });
  for (const x of xs) if (Math.abs(x) > 4) back.put('window-small', WOOD, x, 4.4, 0.35);
  for (const wall of [front, back]) for (const x of spread(3, p.w * 0.92)) wall.put('window-small', WOOD, x, p.h / 2 + 3.4, 0.35); // the sail loft
  back.put('door', WOOD, 0, 0.2, 0.1, { size: [4.4, Math.min(8, p.h - 2), undefined] });
  const x = b.pick([-1, 1]) * p.w * 0.22; front.put('net-poles', WOOD, x, 0, 4, { size: [14.5, 7, 3.6] }).put('net-rack', NET, x, 0, 4, { size: [13.5, 7, 4.5], shade: 1.1 });
}
const say = (what: string, why: string): Say[] => [BOOK.oil, { what, basis: 'guess', why }, FILL.look, FILL.size], fits = { quarter: ['outer', 'city'], roofs: [TEAL], pitch: [0.34, 0.4], deep: [26, 32] } as const;
export const range: House[] = [
  { id: 'mayene-oil-house', name: 'House where oil is boiled', weight: 0.7, bodies: [STONE], ...fits, w: [36, 48], storeys: [2, 2], says: say('Two great chimneys stand over the coppers, and casks wait at the door.', 'Oil has to be got out of the fish somewhere, with fire and with room round it.'), build: oilHouse },
  { id: 'mayene-coopers-row', name: 'Cooper’s house', weight: 0.7, bodies: [PLASTER, SAND], ...fits, w: [28, 38], storeys: [2, 3], says: say('New casks stand in front, and the cooper lives upstairs.', 'All that oil leaves in barrels, and somebody makes them.'), build: cooper },
  { id: 'mayene-boat-shed', name: 'Boat shed', weight: 0.2, bodies: [STONE, SAND], ...fits, w: [32, 46], storeys: [2, 2], says: say('The doors are as wide as a boat, and nets hang before them.', 'Small boats are hauled out to be scraped and tarred.'), build: boatShed },
];
