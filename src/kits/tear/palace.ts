// A High Lord's palace in Tear, and the great hall where Perrin saw bronze doors thirty feet high.
import { DARK, PAVING, SLATE, TILE } from '../../layers/settlements/kits';
import { signs, type Building, type Plot, type Raise, type Say } from '../format';
import { plotFor } from '../plots';
import { BOOK, GOLD, GUESS, PALE, RED, lamp, spread } from './build';
import { house, houses } from './houses';

const WHITE = 'whitestone' as const, BRONZE = 'metal' as const;
const SIDES = ['front', 'back', 'left', 'right'] as const;
/** A tower that stands on the ground: storeys of eight sides, a balcony round each, and a point. */
function tower(b: Raise, x: number, z: number, wide: number, steps: readonly number[]) {
  let y = 0;
  steps.forEach((h, i) => { const w = wide * (1 - i * 0.16); b.put('palace-tier', WHITE, x, y, z, { size: [w, h, w], seen: 0 }); y += h; b.put('palace-gallery', WHITE, x, y - 5, z, { size: [w * 1.34, 7, w * 1.34], seen: 0 }); });
  const w = wide * (1 - steps.length * 0.16) + wide * 0.06; b.put('palace-tier', WHITE, x, y, z, { size: [Math.max(9.2, w), 28, Math.max(9.2, w)], seen: 0 }).put('palace-point', WHITE, x, y + 28, z, { size: [Math.max(10.2, w * 1.12), wide * 2.3, Math.max(10.2, w * 1.12)], seen: 0 });
}
/** A white block with a cornice and tall windows, flat on top behind a low wall. */
function block(b: Raise, w: number, d: number, h: number, floors: number, open: (k: (typeof SIDES)[number], f: number) => boolean = () => true, pace = 17) {
  const s = b.walls(w, d), one = h / floors; b.put('block', WHITE, 0, 0, 0, { size: [w, h, d], seen: 0 });
  for (const k of SIDES) {
    const wide = k === 'front' || k === 'back' ? w : d; s[k].put('box', WHITE, 0, h - 1.5, 0.5, { size: [wide + 1.6, 1.5, 1.3], shade: 1.07, seen: 0 }); s[k].put('box', WHITE, 0, h, -0.6, { size: [wide, 3, 1.2], seen: 0 }); s[k].put('box', WHITE, 0, 0, 0.3, { size: [wide + 1, 2.6, 0.9], shade: 0.95, seen: 2 });
    for (let f = 0; f < floors; f++) { if (f) s[k].put('box', WHITE, 0, f * one - 0.6, 0.2, { size: [wide + 0.6, 1.1, 0.8], shade: 1.06, seen: 1.6 }); if (open(k, f)) for (const x of spread(Math.max(1, Math.round(wide / pace)), wide)) s[k].put('palace-window', WHITE, x, f * one + 2.4, 0.1, { size: [undefined, Math.min(13, one - 4), undefined], shade: 1.03 }); }
  }
  return s;
}
const dome = (b: Raise, x: number, y: number, z: number, wide: number) => b.put('dome-square', WHITE, x, y, z, { size: [wide, wide * 0.84, wide], seen: 0 });
const plot = (id: string, seed: number, more: Partial<Plot>): Plot => ({ ...plotFor(houses.find((h) => h.id === id)!, seed), ...more });

const palace: Building = {
  id: 'tear-palace', name: 'A High Lord’s palace in Tear', place: 'tear-city', ground: [440, 430], sign: null,
  says: [
    { what: 'White domes that are all but square, and pointed towers with balconies round them.', basis: 'book', src: [{ book: 'TDR', ch: 50 }, { book: 'KoD', ch: 21 }] },
    { what: 'Palaces can be anywhere in the city. Some have wide streets on every side, with shops, inns and houses across the way.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'White walls, tall windows with stone screens, and a gate of bronze behind columns.', basis: 'guess', why: 'Domes and towers are all that is told. The screens are for a hot, wet city, and the columns are borrowed from its great halls.' },
    { what: 'How many domes and towers, the court, and all sizes.', basis: 'guess', why: 'No plan is given.' },
    BOOK.roofs,
  ],
  build(b) {
    const Z = -24; b.put('strip', PAVING, 0, 0, 0, { size: [360, 0.14, 330], seen: 0 });
    const at = b.from(0, 0, Z);
    // The middle under the great dome, with four lower wings round it that make a square.
    const mid = block(at, 92, 92, 62, 3, (k, f) => k !== 'front' || f > 0); at.put('block', WHITE, 0, 62, 0, { size: [74, 9, 74], seen: 0 }); dome(at, 0, 71, 0, 70);
    for (const s of [-1, 1]) {
      const w = at.from(s * 76, 0, 4), q = block(w, 62, 128, 40, 2, (k) => k !== (s > 0 ? 'left' : 'right')); w.put('block', WHITE, 0, 40, 32, { size: [44, 6, 44], seen: 0 }).put('block', WHITE, 0, 40, -32, { size: [44, 6, 44], seen: 0 }); dome(w, 0, 46, 32, 41); dome(w, 0, 46, -32, 41);
      for (const x of [-32, 32]) { const side = s > 0 ? q.right : q.left; side.put('box', WHITE, x, 19, 2, { size: [13, 1, 4], seen: 2, shade: 1.05 }); for (const e of [-5.9, -2, 2, 5.9]) side.put('box', WHITE, x + e, 20, 3.6, { size: [0.6, 3, 0.6] }); side.put('box', WHITE, x, 23, 3.6, { size: [13, 0.6, 0.9], shade: 1.06 }); }
      tower(at, s * 47, 50, 19, [70, 44]); tower(at, s * 47, -50, 17, [86]); tower(at, s * 108, 68, 15, [56]); tower(at, s * 108, -60, 15, [72]);
    }
    block(at.from(0, 0, -61), 90, 30, 40, 2, (k) => k === 'back');
    // The gate: columns under a terrace, and doors of bronze up a few steps.
    const f = mid.front; f.put('terrace', WHITE, 0, 0, 11, { size: [70, 4, 22], seen: 0, shade: 0.97 }).put('bronze-doors', BRONZE, 0, 4, 0.2, { size: [13, 24, undefined], shade: 0.72, seen: 0 });
    for (const x of [-30, -18, 18, 30]) f.put('palace-window', WHITE, x, 6, 0.1, { size: [undefined, 13, undefined] });
    for (const x of spread(6, 76)) f.put('box', WHITE, x, 4, 17, { size: [4.2, 26, 4.2], seen: 0 }).put('box', WHITE, x, 28.6, 17, { size: [5.6, 1.6, 5.6], shade: 1.07 }).put('box', WHITE, x, 4, 17, { size: [5.6, 1.6, 5.6], shade: 1.05 });
    f.put('box', WHITE, 0, 30, 10.4, { size: [72, 3, 20], seen: 0, shade: 1.04 }).put('box', WHITE, 0, 33, 19.6, { size: [72, 3, 1.2], seen: 0 });
    for (let i = 0; i < 4; i++) f.put('box', WHITE, 0, 0, 22.8 + i * 1.5, { size: [34, 3.2 - i * 0.8, 1.6], seen: 1.5, shade: 1.02 });
    for (const x of [-10, 10]) lamp(f, x, 13, 0.3);
    // Across the street: ordinary shops, an inn of no great size, and houses.
    for (let i = 0; i < 4; i++) { const p = plot(i % 3 === 1 ? 'shop' : 'stone-house', 21 + i * 4, { w: i % 2 ? 40 : 36, deep: 30, place: 'alone', body: i % 2 ? 'stone' : 'wood', roof: i % 4 === 2 ? SLATE : TILE }); house(b.from(-78 + i * 52, 0, 190, Math.PI), p, { shop: i % 3 === 1, row: i % 3 === 1 }); }
  },
};

const HALL: Say[] = [
  { what: 'Fifty steps lead up to a row of squared marble columns, four paces on a side, and bronze doors five spans high. Behind them is a huge hall.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
  { what: 'On one side of it is a bakery, and on the other a tailor’s.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
  { what: 'The city has great halls of marble for its guilds, its bankers and its merchants, with tall doors of bronze behind massive white columns.', basis: 'book', src: [{ book: 'TDR', ch: 50 }, { book: 'KoD', ch: 21 }] },
  { what: 'That it belongs to a guild.', basis: 'guess', why: 'Nobody says whose hall it is. Guild halls with such doors and columns are told of in a later book.' },
  { what: 'Eight columns, how high they are, a roof with one squared dome, the signs of its neighbours, and all other sizes.', basis: 'guess', why: 'None is told.' },
];
const hall: Building = {
  id: 'tear-guild-hall', name: 'The hall of fifty steps', place: 'tear-city', ground: [360, 270], sign: null, says: [...HALL, BOOK.roofs, GUESS.openings],
  build(b) {
    const W = 196, D = 104, UP = 25, H = 74, Z = -70, at = b.from(0, 0, Z); b.put('strip', PAVING, 0, 0, 96, { size: [352, 0.14, 66], seen: 0 });
    at.put('terrace', WHITE, 0, 0, 13, { size: [W + 12, UP, D + 26], seen: 0, shade: 0.97 });
    const up = at.from(0, UP, 0), s = up.put('block', WHITE, 0, 0, 0, { size: [W, H, D], seen: 0 }).walls(W, D);
    for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? W : D; s[k].bays('cornice', WHITE, wide, H - 2, { shade: 1.06, size: [undefined, 1.9, 1.1] }); s[k].put('box', WHITE, 0, H, -0.7, { size: [wide, 4, 1.4], seen: 0 }); if (k !== 'front') for (const x of spread(k === 'back' ? 10 : 5, wide)) { s[k].put('box', WHITE, x + 9, 0, 0.6, { size: [3, H - 2, 1.3], seen: 2, shade: 1.03 }); s[k].put('palace-window', WHITE, x, 30, 0.1, { size: [9, 20, undefined] }); } }
    for (const x of spread(8, W - 14)) s.front.put('square-column', WHITE, x, 0, 17, { size: [undefined, 58, undefined], seen: 0 });
    s.front.put('box', WHITE, 0, 58, 12.4, { size: [W, 12, 25], seen: 0, shade: 1.02 }).put('box', WHITE, 0, 70, 12.8, { size: [W + 3, 2.4, 27.4], seen: 0, shade: 1.08 });
    s.front.put('bronze-doors', BRONZE, 0, 0, 0.2, { seen: 0, shade: 0.7 }).put('box', WHITE, -9.6, 0, 1, { size: [3, 32, 2], seen: 2, shade: 1.06 }).put('box', WHITE, 9.6, 0, 1, { size: [3, 32, 2], seen: 2, shade: 1.06 }).put('box', WHITE, 0, 32, 1.2, { size: [24, 3.4, 2.6], seen: 2, shade: 1.08 });
    for (const x of [-74, -50, -26, 26, 50, 74]) s.front.put('palace-window', WHITE, x, 20, 0.1, { size: [9, 20, undefined] });
    up.put('block', WHITE, 0, H, -4, { size: [72, 10, 72], seen: 0 }); dome(up, 0, H + 10, -4, 68);
    for (const x of spread(5, W + 6)) b.put('terrace-stairs', WHITE, x, 0, Z + D / 2 + 26, { size: [(W + 6) / 5, UP, 52], seen: 0 });
    // The bakery and the tailor's, pressed up against all that marble.
    const shop = (x: number, seed: number, shows: readonly (readonly [string, typeof RED, number?])[], door: number) => { const p = plot('shop', seed, { w: 40, deep: 34, storeys: 2, h: 20, rise: 18, place: 'alone', body: x < 0 ? 'stone' : 'wood', roof: TILE }), here = b.from(x, 0, 43); house(here, p, { shop: false }); signs(here.walls(40, 34).front, door, 10.6, shows, DARK); return here; };
    const bake = shop(-134, 9, [['emblem-loaf', GOLD, 1.2]], -2); bake.put('chimney', 'stone', 12, 16, -6, { size: [4.9, 23, 4.4], seen: 0 }); bake.walls(40, 34).right.put('firewood', 'wood', 4, 0, 0.5, { size: [10, 5.4, undefined] }); bake.walls(40, 34).front.put('sacks', 'sail', 15, 0, 3.4, { size: [7, 3.4, 4.2], shade: 0.9 });
    const tailor = shop(134, 15, [['emblem-bolt', RED, 1.15], ['emblem-needle', 'metal', 1.1]], 2); tailor.walls(40, 34).front.put('bench', PALE, -14, 0, 2);
  },
};
export const greatHouses: Building[] = [palace, hall];
