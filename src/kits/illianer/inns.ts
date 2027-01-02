// Easing the Badger and the Silver Dolphin, in the quarter by the docks.
import { signs, type Building, type Raise, type Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { BOOK, FILL, SIDES, along, cut, entry, face, finish, funnel, hip, lamp, line, opening, proud, spread, type Finish } from './build';
import { BLUE, BROWN, DARK, GRAY, GROUND, PALE_GREEN, PLASTER, SILVER, VEIN, WHITE, WOOD, tone } from './stuffs';

interface Inn { w: number; deep: number; /** Heights of the two floors. */ floors: [number, number]; rise: number; walls: Mat; roof: Mat; finish: Finish; paint: Mat; veins?: boolean; balcony?: boolean; shows: Parameters<typeof signs>[3]; board?: Mat }
/** An inn on a street, its yard and stable behind it. */
function inn(b: Raise, o: Inn) {
  const { w, deep, rise, walls, roof, paint } = o, [lowFloor, upper] = o.floors, h = lowFloor + upper, main = b.from(0, 0, 36), box = { w, deep, h }, s = main.put('body', walls, 0, 0, 0, { size: [w, h, deep], seen: 0, shade: tone(walls) }).walls(w, deep), z = proud(o.finish) + 0.06, stone = cut(walls), { front, back } = s;
  hip(main, { w, deep, rise, up: h }, roof); finish(s, box, walls, o.finish);
  if (o.veins) for (const k of SIDES) face(s[k], 'veins', VEIN, along(k, box), h, tone(VEIN));
  line(front, 'course', stone, w, lowFloor - 0.5, z);
  const door = -w * 0.08, n = Math.floor(w / 9.4), xs = spread(n, w * 0.96);
  // The Ogier room is the one with the great window, at the end.
  xs.forEach((x, i) => {
    if (i === n - 1) { const k = upper - 0.8; front.put('surround', stone, x - 0.5, lowFloor + 0.3, z, { size: [6.6, k, undefined], shade: 1.05 * tone(stone) }).put('shutters', paint, x - 0.5, lowFloor + 0.3, z + 0.05, { size: [10.2, (6.6 * k) / 7.4, undefined] }); return; }
    if (i === n - 2) x -= 0.9;
    opening(front, x, lowFloor + 1.5, z, Math.min(7, upper - 2.2), 7.8, stone, paint, b.rng() < 0.2);
  });
  entry(front, door, z, 10.4, stone, paint, 8);
  for (const e of [-1, 1]) for (const x of spread(e < 0 ? 2 : Math.max(2, Math.floor((w / 2 - 6 - door) / 9.2)), w / 2 - e * door - 7)) opening(front, door + e * (w / 4 - (e * door) / 2 + 2.6) + x, 2.2, z, 8, 8.2, stone, paint);
  for (const e of [-1, 1]) lamp(front, door + e * 4.9, 7.4, z);
  signs(front, door + 7.2, lowFloor + 0.9 - 0.6, o.shows, o.board);
  if (o.balcony) front.put('balcony', stone, door, lowFloor - 0.6, z, { size: [12, undefined, undefined], shade: tone(stone) });
  for (const k of ['left', 'right'] as const) for (const x of spread(3, deep * 0.94)) { s[k].put('window', paint, x, 3, z, { size: [undefined, 5.6, undefined] }).put('window', paint, x, lowFloor + 2.6, z); }
  for (const x of spread(n - 1, w * 0.94)) back.put('window', paint, x, lowFloor + 2.6, z);
  entry(back, w * 0.2, z, 9, stone, paint, 5.8); for (const x of [-w * 0.34, -w * 0.1, w * 0.4]) back.put('window', paint, x, 3, z);
  for (const [x, zz] of [[-0.14, -3], [0.15, 3]] as const) funnel(main, x * w, zz, h, rise, stone);
  // For riders, and for those who wait for them.
  for (const x of [door + 7.4, door - w * 0.3, door + w * 0.42]) front.put('mounting-block', GRAY, x, 0, x === door + 7.4 ? 4 : 5.5, { shade: 0.66, turn: x < door ? Math.PI : 0 });
  front.put('bench', WOOD, door - 10.5, 0, 2).put('barrel', WOOD, w / 2 - 2.2, 0, 2.1).put('barrel', WOOD, w / 2 - 4.9, 0, 2, { shade: 0.9 });

  const D = 50, S = { w: w - 6, deep: 22, up: 10, rise: 7.5 }, yard = main.from(0, 0, -deep / 2);
  yard.put('yard', GROUND, 0, 0, -D / 2, { size: [w + 8, 0.1, D - 4], seen: 0 });
  const stable = yard.from(0, 0, -D + 2 - S.deep / 2 + 4), t = stable.put('body', walls, 0, 0, 0, { size: [S.w, S.up, S.deep], seen: 0, shade: tone(walls) * 0.96 }).walls(S.w, S.deep);
  stable.roof('low', roof, { ...S, shade: tone(roof) }).gables(walls, { ...S, shade: tone(walls) * 0.96 });
  for (const k of SIDES) face(t[k], 'fieldstone', walls, along(k, S), S.up, tone(walls) * 0.96);
  for (const x of [-0.27, 0.27]) t.front.put('barn-door', WOOD, x * S.w, 0, 0.3, { size: [9, 8.6, undefined] });
  for (const x of [-0.46, 0, 0.46]) t.front.put('window-small', WOOD, x * S.w, 4.6, 0.3);
  t.front.put('trough', GRAY, 0, 0, 3, { shade: 0.7 }); back.put('firewood', WOOD, -w * 0.24, 0, 0.6, { size: [7, 4.4, undefined] });
  for (const e of [-1, 1]) yard.from(e * (w / 2 + 2), 0, -D / 2 + 2, Math.PI / 2).bays('stone-wall', walls, D - 6, 0, { size: [undefined, 5.2, undefined], shade: tone(walls) });
}
const OGIER: Say = { what: 'It keeps a room for Ogier, as every inn in Illian seems to, in the hope of custom from their stonemasons.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] };
const WINDOW: Say = { what: 'The Ogier room is upstairs at one end, behind the largest window.', basis: 'guess', why: 'The books do not say where it lies. Somebody that tall needs the light high up.' };
const YARD: Say = { what: 'Its stable is across a yard.', basis: 'book', src: [{ book: 'TDR', ch: 44 }] };

export const badger: Building = {
  id: 'easing-the-badger', name: 'Easing the Badger', place: 'illian-city', ground: [84, 160],
  sign: { what: 'A man with a silver shovel dances with a badger, white-striped and up on its hind legs.', basis: 'book', src: [{ book: 'TGH', ch: 9 }, { book: 'TDR', ch: 42 }] },
  says: [
    { what: 'Its two storeys are of rough stone with green veins in it, under pale green tile.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] },
    { what: 'It is in the Perfumed Quarter, the port district, which smells of pitch, harbour mud and worse. A bridge is in sight down the street.', basis: 'book', src: [{ book: 'TGH', ch: 9 }, { book: 'TDR', ch: 43 }] },
    BOOK.blocks,
    { what: 'The common room has a high ceiling on rough, blackened beams, and sawdust on the floor. So the lower storey is the taller one here.', basis: 'inferred', src: [{ book: 'TDR', ch: 42 }], why: 'The room is told. What it does to the outside is ours.' },
    { what: 'Not even the innkeeper knows what the name means. There has always been an inn of that name in Illian.', basis: 'book', src: [{ book: 'TGH', ch: 9 }] },
    OGIER, WINDOW, YARD, { what: 'The yard lies at the back, and the stable is low.', basis: 'inferred', src: [{ book: 'TDR', ch: 43 }, { book: 'TDR', ch: 44 }], why: 'Perrin takes the back stairs to it. An alley runs beside the inn.' }, FILL.slats, FILL.arches, FILL.chimneys, FILL.size,
  ],
  build(b) { inn(b, { w: 60, deep: 38, floors: [12.6, 10.4], rise: 16, walls: GRAY, roof: PALE_GREEN, finish: 'rough', paint: WOOD, veins: true, shows: [['emblem-badger', DARK, 1.15], ['emblem-stripes', WHITE, 1.1], ['emblem-dancer', BROWN, 1.1], ['emblem-shovel', SILVER, 1.1]] }); },
};
export const dolphin: Building = {
  id: 'silver-dolphin', name: 'The Silver Dolphin', place: 'illian-city', ground: [80, 156],
  sign: { what: 'A silver dolphin leaps over waves.', basis: 'guess', why: 'The books never describe this sign, so the picture comes from the name.' },
  says: [
    { what: 'Yarin, second on Bayle Domon’s ship, has a room here, and somebody searches it by night.', basis: 'book', src: [{ book: 'TGH', ch: 9 }] },
    { what: 'It lies near the harbour.', basis: 'inferred', src: [{ book: 'TGH', ch: 9 }], why: 'The ship lies at the docks, and her officer lodges here.' },
    { what: 'It has two storeys of white plaster under blue tile, and a balcony.', basis: 'guess', why: 'The book only names it. Some buildings in the city are plastered white.' },
    { ...OGIER, basis: 'inferred', why: 'Told at the Badger of every inn in the city.' }, WINDOW, { ...YARD, basis: 'guess', why: 'Nothing is told of it. It is laid out like the Badger.', src: undefined }, FILL.slats, FILL.arches, FILL.chimneys,
  ],
  build(b) { inn(b, { w: 58, deep: 34, floors: [11, 10], rise: 14, walls: PLASTER, roof: BLUE, finish: 'plaster', paint: `wall|1`, balcony: true, shows: [['emblem-dolphin', SILVER, 1.1], ['emblem-waves', BLUE, 1.5]], board: WHITE }); },
};
