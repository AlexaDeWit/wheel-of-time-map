// Mother Guenna's house in the Maule, the quarter by the docks, the potter beside it, and the smithy beside the Star.
import { Biome } from '../../contracts';
import { DARK, SLATE, TILE } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';
import { BOOK, CANE, GUESS, HERB, PALE, dress, entry, hipped, spread } from './build';

const MUD = `road|${Biome.City}` as const, FIG = `leaf|${Biome.Forest}` as const;

export const guenna: Building = {
  id: 'mother-guennas-house', name: 'Mother Guenna’s house', place: 'tear-city', ground: [64, 130], sign: null,
  says: [
    { what: 'A long, narrow house of two storeys on a muddy street of the Maule. An alley runs between it and a potter’s shop.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
    { what: 'Bunches of herbs hang in the windows.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
    { what: 'Behind it is a small yard with a fig tree, a vegetable patch over half the ground and a line of stones to the back door. The kitchen looks out on it.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
    { what: 'The bedrooms are on the floor above.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
    { what: 'Blank walls close the yard.', basis: 'inferred', src: [{ book: 'TDR', ch: 48 }], why: 'The book says that buildings fence it in. These stand for their backs.' },
    { what: 'It is built of wood.', basis: 'guess', why: 'The book calls only the potter’s walls stone.' },
    { what: 'The narrow end faces the street, with a boardwalk before it.', basis: 'guess', why: 'That is how long narrow plots are filled where street front is dear. The walk is our answer to the mud.' },
    BOOK.roofs, BOOK.clogs, GUESS.curve, GUESS.openings,
  ],
  build(b) {
    // The ridge runs back from the street, so the house is laid on its side: x along its depth.
    const W = 21, L = 52, F = 9.4, h = F * 2, house = b.from(-4, 0, 32), long = house.from(0, 0, 0, Math.PI / 2), s = house.walls(W, L);
    house.put('body', 'wood', 0, 0, 0, { size: [W, h, L], seen: 0 });
    hipped(long, { w: L, deep: W + 2.5, rise: 13.5, up: h }, TILE);
    for (const [k, wide] of [['front', W], ['back', W], ['left', L], ['right', L]] as const) dress(s[k], 'wood', wide, h, { storeys: 2 });
    entry(s.front, 4.6, { side: -1 });
    for (const [x, y] of [[-4.8, 2.8], [-4.8, F + 2.3], [4.8, F + 2.3]]) s.front.put('window', PALE, x, y, 0.3).put('herbs', HERB, x, y + 1.9, 0.52, { seen: 1.4 });
    for (const x of [-4.8, 4.8]) s.back.put('window', PALE, x, F + 2.3, 0.3);
    s.back.put('window', PALE, -5, 2.8, 0.3).put('herbs', HERB, -5, 4.7, 0.52, { seen: 1.4 });
    entry(s.back, 4.4, { side: -1 });
    for (const k of ['left', 'right'] as const) { const xs = spread(5, L); xs.forEach((x, i) => { s[k].put('window', PALE, x, F + 2.3, 0.3); if (i % 2 === 0) { s[k].put('window', PALE, x, 2.8, 0.3); if (k === 'right') s[k].put('herbs', HERB, x, 4.7, 0.52, { seen: 1.4 }); } }); }
    house.put('chimney', 'stone', 2.5, h + 5, -13, { size: [4, 15.5, undefined], seen: 4 }).put('chimney', 'stone', -2.2, h + 7, 9, { size: [3.4, 12.5, undefined], seen: 4 });
    house.put('lost-tiles', TILE, 7.5, h + 5, 4, { size: [5, 3.9, 3.9], turn: -Math.PI / 2, shade: 0.9 });
    // Street and alley.
    b.put('yard', MUD, 0, 0, 34, { size: [66, 0.1, 62], seen: 0, shade: 0.68 });
    s.front.bays('walk', PALE, W, 0, { z: 4.6, size: [undefined, 1, 3.6], shade: 0.9 });
    s.right.put('barrel', 'wood', 14, 0, 1.8).put('bench', 'wood', -3, 0, 1.6, { size: [5, undefined, undefined] });
    // The yard.
    const yard = b.from(0, 0, -28);
    yard.put('yard', MUD, 0, 0.02, 2, { size: [58, 0.1, 72], seen: 0, shade: 0.68 }).put('stepping', 'stone', -8.4, 0, 20.5, { size: [3, undefined, 15] });
    wallIn(yard);
    for (let i = 0; i < 6; i++) yard.put('greens', i % 3 === 1 ? `leaf|${Biome.Farmland}` : HERB, 12.5, 0.05, -18 + i * 4.6, { size: [12.5, undefined, undefined], seen: 1.5, shade: b.between(0.9, 1.25) });
    for (const [x, y, r] of [[0, 8, 15], [-4, 6.5, 10], [4.2, 7, 10.5]]) yard.put('crown', FIG, -13 + x, y, -12 + x * 0.6, { size: [r, r * 0.8, r], seen: 0, shade: 0.9 + 0.03 * x });
    yard.put('trunk', 'trunk', -13, 0, -12, { size: [1.9, 10, 1.9], seen: 0 });
    yard.put('table', 'wood', -16, 0, 8, { size: [6, undefined, undefined] }).put('barrel', 'wood', -19.5, 0, 14);
  },
};
/** Plain walls round three sides, for the backs of whatever stands there. */
function wallIn(yard: Raise) {
  for (const [x, z, w, turn] of [[0, -27, 50, 0], [-25, -3, 50, Math.PI / 2], [25, -3, 50, -Math.PI / 2]] as const) {
    const at = yard.from(x, 0, z, turn);
    at.put('block', 'stone', 0, 0, 0, { size: [w, 10, 2], seen: 0 }).from(0, 0, 1).bays('fieldstone', 'stone', w, 0, { size: [undefined, 9.9] });
  }
}

export const potter: Building = {
  id: 'tear-potter', name: 'The potter’s shop', place: 'tear-city', ground: [56, 66],
  sign: { what: 'Bowls and plates.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
  says: [
    { what: 'A shop with stone walls across an alley from Mother Guenna’s house.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
    { what: 'It is shut up tight at night.', basis: 'book', src: [{ book: 'TDR', ch: 49 }] },
    { what: 'One storey, with the kiln’s broad chimney at the back.', basis: 'guess', why: 'The book says only what the walls and the sign are. Every potter needs a kiln.' },
    BOOK.roofs, GUESS.curve, GUESS.openings,
  ],
  build(b) {
    const w = 34, d = 30, h = 11, s = b.walls(w, d);
    b.put('body', 'stone', 0, 0, 0, { size: [w, h, d], seen: 0 });
    hipped(b, { w, deep: d, rise: 16, up: h }, SLATE);
    for (const k of ['front', 'back', 'left', 'right'] as const) dress(s[k], 'stone', k === 'front' || k === 'back' ? w : d, h, { rough: true });
    entry(s.front, -9, { side: -1 });
    for (const x of [2, 11.4]) s.front.put('window-wide', PALE, x, 2.4, 0.3, { size: [8.4, 5.2, undefined] });
    for (const x of [-7, 7]) { s.left.put('window', PALE, x, 2.8, 0.3); s.back.put('window', PALE, x * 1.4, 2.8, 0.3); }
    signs(s.front, -4.5, 7.2, [['emblem-bowls', 'wood', 1.2]]);
    b.put('chimney', 'stone', 7, h + 6, -6, { size: [5.4, 19, 4.6], seen: 0 });
    s.front.bays('walk', PALE, w, 0, { z: 4.8, size: [undefined, 1, 3.6], shade: 0.9 });
    for (const x of [-12, -9, 12]) s.back.put('barrel', 'wood', x, 0, 2);
  },
};

export const smithy: Building = {
  id: 'ajalas-smithy', name: 'Dermid Ajala’s smithy', place: 'tear-city', ground: [64, 108],
  sign: { what: 'A hammer.', basis: 'guess', why: 'The book tells of no sign. The picture comes from the trade.' },
  says: [
    { what: 'Of undressed gray stone, beside the Star.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'The ground floor is one large room. Its back is two long doors that stand open on a yard for shoeing horses and oxen, with a sling to hold an ox.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'It has three forges.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'A floor above for the smith’s own rooms.', basis: 'inferred', src: [{ book: 'TDR', ch: 50 }], why: 'The book speaks of a ground floor, so there is another.' },
    { what: 'One chimney to each forge, and cane fences round the yard.', basis: 'guess', why: 'Three fires need three flues. The pale ridged cane is what Tairen staves are cut from.' },
    BOOK.roofs, GUESS.curve, GUESS.openings,
  ],
  build(b) {
    const w = 44, d = 36, h = 22, shop = b.from(0, 0, 24), s = shop.walls(w, d);
    shop.put('body', 'stone', 0, 0, 0, { size: [w, h, d], seen: 0 });
    hipped(shop, { w, deep: d, rise: 18, up: h }, SLATE);
    for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : d; dress(s[k], 'stone', wide, h, { rough: true }); for (const x of spread(Math.floor(wide / 10), wide)) { s[k].put('window', PALE, x, 13.6, 0.35); if (k === 'left' || k === 'right') s[k].put('window-small', PALE, x, 5.5, 0.35); } }
    entry(s.front, 0, { wide: 5.8, clogs: 0 });
    for (const x of [-13.5, 13.5]) s.front.put('window-wide', PALE, x, 3, 0.35);
    signs(s.front, 6, 12.4, [['emblem-hammer', 'metal', 0.75]]);
    // The way in from the yard: a dark room behind, its doors folded back against the wall.
    s.back.put('box', DARK, 0, 0.1, 0.25, { size: [20, 10.6, 0.5], seen: 6, shade: 0.45 });
    for (const x of [-11, 11]) s.back.put('box', 'wood', x, 0, 0.5, { size: [1, 11.2, 1], seen: 2 });
    s.back.put('box', 'wood', 0, 10.7, 0.5, { size: [23, 1, 1.1], seen: 2 });
    for (const x of [-16.4, 16.4]) s.back.put('barn-door', 'wood', x, 0.2, 0.5, { size: [9.6, 10.4, undefined] });
    for (const x of [-5, 1, 6]) s.back.put('lamplight', 'glow', x, 2.6, 0.7, { size: [0.55, 0.7, undefined], seen: 1 });
    for (const x of [-13, 0, 13]) shop.put('chimney', 'stone', x, h + 7, -4, { size: [4.6, 18, undefined], seen: 0, shade: 0.85 });
    const yard = b.from(0, 0, -22);
    yard.put('yard', MUD, 0, 0, 2, { size: [62, 0.1, 62], seen: 0, shade: 0.8 }).put('ox-sling', 'wood', -12, 0, -4).put('hitchrail', 'wood', 12, 0, -8).put('trough', 'stone', 13, 0, 2);
    for (const [x, z] of [[21, 20], [18.4, 20.5], [20.5, 17]]) yard.put('barrel', 'wood', x, 0, z);
    for (const [x, z, l, t] of [[0, -27, 54, 0], [-27, 0, 54, Math.PI / 2]] as const) yard.from(x, 0, z, t).bays('cane-fence', CANE, l, 0);
    yard.put('firewood', 'wood', -14, 0, -26.4, { size: [7, 4.4, undefined] });
  },
};
