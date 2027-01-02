// What lies round the Asha'man's village: the quartermaster's storehouse, the sisters' dormitory, the training grounds, and the tree on the way there.
import type { Building, Raise } from '../format';
import { dormitory as inside } from './dormitory-rooms';
import { BOUGHS } from './grounds-parts';
import { book, BRICK, CANVAS, DARK, DEAL, GRASS, GROUND, LANE, MUD, OAK, SOOT, THATCH, WORN } from './stuffs';
import { hall, SIZES, wayIn } from './village';

const Q = Math.PI / 2, WINTER = book('WH', 'prologue'), GUIDE = [{ book: 'Companion', note: 'Black Tower' }] as const;
type Puts = { put(...a: Parameters<Raise['put']>): Puts };
/** For wide grounds: whatever is put there stands on the land under itself. */
const each = (b: Raise): Puts => { const on: Puts = { put(shape, mat, x = 0, y = 0, z = 0, o) { b.apart(x, z).put(shape, mat, 0, y, 0, o); return on; } }; return on; };
/** A rail fence round a rectangle, with a gap in the middle of its front. */
export function railed(b: Puts, x: number, z: number, nx: number, nz: number, gap = true) {
  for (const s of [-1, 1]) { for (let i = 0; i < nx; i++) if (!gap || s < 0 || i !== nx >> 1) b.put('fence', 'wood', x + (i - (nx - 1) / 2) * 9, 0, z + s * nz * 4.5); for (let i = 0; i < nz; i++) b.put('fence', 'wood', x + s * nx * 4.5, 0, z + (i - (nz - 1) / 2) * 9, { turn: Q }); }
}
/** A long stable, its doors along the front. */
export function stable(b: Raise, w: number, doors: number, shade = 0.95) {
  const s = hall(b, { w, d: 30, h: 12, rise: 17, mat: 'wood', face: 'boards', shade });
  for (let i = 0; i < doors; i++) { const x = ((i + 0.5) / doors - 0.5) * w * 0.94; if (i % 3 === 1) s.front.put('barn-door', OAK, x, 0, 0.3, { size: [9, 9, undefined] }); else s.front.put('window-small', OAK, x, 5, 0.3); }
  for (const k of ['left', 'right'] as const) s[k].put('barn-door', OAK, 0, 0, 0.3, { size: [9, 9, undefined] }).put('barn-door', OAK, 0, 14.5, 0.1, { size: [7.8, 7.5, undefined], shade: 0.8 });
  return s;
}

export const storehouse: Building = {
  id: 'black-tower-storehouse', name: 'The quartermaster’s storehouse', place: 'black-tower', ground: [170, 130], sign: null,
  says: [
    { what: 'Women fetch what their households need from the quartermaster’s storehouse, in baskets.', basis: 'book', src: WINTER },
    { what: 'The walls are cedar boards, as in one of the village’s general storehouses. It smells of grain and dust in there.', basis: 'inferred', src: book('AMoL', 3), why: 'The book is in the back room of one such storehouse, and doesn’t say whether it is this one.' },
    { what: 'The roof is thatch.', basis: 'inferred', src: book('ToM', 46), why: 'The other roofs of the village are.' },
    { what: 'The loading dock, the hoist, and everything in the yard.', basis: 'guess', why: 'A storehouse for some hundreds of people needs them.' },
    SIZES,
  ],
  build(b) {
    const w = 104, d = 46, at = b.from(0, 0, -22), s = hall(at, { w, d, h: 24, rise: 26, mat: DEAL, face: 'boards', shade: 0.92 });
    for (const x of [-34, 0, 34]) s.front.put('barn-door', OAK, x, 3, 0.3, { size: [9.5, 9, undefined], shade: 1.1 }).put('barn-door', OAK, x, 14.6, 0.3, { size: [7.8, 7.6, undefined], shade: 0.9 });
    for (const x of [-17, 17]) s.front.put('window-small', OAK, x, 8, 0.3).put('window-small', OAK, x, 17, 0.3);
    s.right.put('door', OAK, 10, 0.9, 0.3).put('steps', 'stone', 10, -0.2, 0.4); for (const k of ['left', 'right'] as const) s[k].put('window-small', OAK, -10, 8, 0.3).put('window-small', OAK, 0, 17, 0.3); for (const x of [-40, -20, 0, 20, 40]) s.back.put('window-small', OAK, x, 17, 0.3);
    // The dock, as high as a wagon's bed, and the beam of a hoist over the middle door.
    const dock = at.from(0, 0, d / 2 + 5); dock.put('block', 'wood', 0, 0, 0, { size: [w - 6, 3, 10], seen: 0, shade: 0.8 }); for (const x of [-42, 19]) dock.put('box', 'wood', x, 0, 7, { size: [7, 1, 4] }).put('box', 'wood', x, 1, 6, { size: [7, 1, 2] });
    at.put('box', OAK, 0, 23.4, d / 2 + 3, { size: [0.9, 0.9, 8], seen: 3 }).put('box', DARK, 0, 12.4, d / 2 + 6, { size: [0.14, 11, 0.14], seen: 1 }).put('sacks', CANVAS, 0, 10.4, d / 2 + 6, { size: [5.8, 2.1, 3.1], shade: 0.8 });
    dock.put('sacks', CANVAS, -26, 3, 0, { shade: 0.85 }).put('crates', 'wood', 24, 3, -0.5, { size: [8, undefined, 6] }).put('barrel', 'wood', -12, 3, -2.4).put('barrel', 'wood', -9.2, 3, -1.8, { shade: 0.9 }).put('barrel', 'wood', 11, 3, -2.6, { shade: 1.1 }).put('sacks', WORN, 44, 3, 0, { shade: 0.9, size: [6.6] });
    b.put('yard', GROUND, 0, 0, 30, { size: [160, 0.12, 64], seen: 0 }).put('cart', 'wood', -50, 0, 30, { turn: 1.4 }).put('sacks', CANVAS, -50, 3.1, 31, { size: [6.6, 3, 3.9], turn: 1.4, shade: 0.9 }).put('yard-cart', 'wood', 42, 0, 34, { turn: 0.5 }).put('casks', 'wood', 66, 0, 2).put('firewood', 'wood', -68, 0, -10, { turn: Q }).put('firewood', 'wood', -68, 0, -24, { turn: Q }).put('hitchrail', 'wood', 8, 0, 52);
    for (const [x, z] of [[-72, 20], [74, -40], [70, 50], [-40, -56]] as const) b.put('weeds', GRASS, x, 0, z, { seen: 3 });
  },
};

export const dormitory: Building = {
  id: 'black-tower-dormitory', name: 'The dormitory of the captive sisters', place: 'black-tower', ground: [260, 90], sign: null, inside,
  says: [
    { what: 'Fifty-one Aes Sedai came to put an end to the Black Tower, and were taken. They all sleep in this one building, at the very edge of the village.', basis: 'book', src: WINTER },
    { what: 'It was put up in haste, of wood, and is like a warehouse.', basis: 'book', src: [...GUIDE] },
    { what: 'The roof is thatch.', basis: 'inferred', src: book('ToM', 46), why: 'The other roofs of the village are.' },
    { what: 'That it has no windows but at its ends.', basis: 'guess', why: 'The book shows only the hall and the canvas rooms, and speaks of no window.' },
    SIZES,
  ],
  build(b) {
    const w = 218, d = 31, s = hall(b, { w, d, h: 12.5, rise: 17, mat: DEAL, face: 'boards', shade: 0.84, open: 8 });
    wayIn(s.front, OAK, DEAL, 12.5, 0.84);
    for (const k of ['left', 'right'] as const) s[k].put('window-small', OAK, 0, 4.4, 0.3, { size: [3, 3, undefined] });
    for (const x of [-70, 66]) b.put('chimney', BRICK, x, 22, 0, { size: [3.4, 13, undefined], seen: 0 });
    b.put('yard', GROUND, 0, 0, 30, { size: [236, 0.12, 28], seen: 0 }); s.back.put('firewood', 'wood', -40, 0, 0.5).put('firewood', 'wood', -30, 0, 0.5); b.from(70, 0, 34, 0.06).put('wash-line', 'wood', 0, 0, 0, { seen: 1.5 }).put('washing', CANVAS, 0, 0, 0, { seen: 3 }); s.front.put('bench', 'wood', -10, 0, 1.6).put('barrel', 'wood', 9, 0, 1.8);
    for (let i = 0; i < 7; i++) b.put('weeds', i % 2 ? GRASS : WORN, -112 + i * 37, 0, i % 2 ? -26 : 41, { seen: 3 });
  },
};

export const tree: Building = {
  id: 'traitors-tree', name: 'The Traitor’s Tree', place: 'black-tower', ground: [70, 70], sign: null,
  says: [
    { what: 'Men who desert the Black Tower are hunted down, and their heads are hung on this tree as a warning. Three were there in the first autumn.', basis: 'book', src: book('TPoD', 14) },
    { what: 'Its branches are bare. Whoever goes to the training grounds has to pass it.', basis: 'book', src: WINTER },
    { what: 'It stands far enough from the village for the families not to see it.', basis: 'book', src: [...GUIDE] },
    { what: 'What kind of tree it was, and that it is dead.', basis: 'guess', why: 'It is winter when the book tells of bare branches.' },
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 21, { size: [68, 0.12, 12], seen: 0 }).put('bare-tree', 'trunk', 0, 0, -6, { seen: 0, shade: 0.9 });
    for (const [i, turn] of [[0, 2.6], [1, 3.9], [4, 1.7]] as const) { const [x, y, z] = BOUGHS[i]; b.put('hung-head', `wood|${i ? 6 : 7}`, x, y - 2.5, z - 6, { turn, seen: 1.2, shade: 0.7 }); }
    for (const [x, z] of [[-18, -20], [16, -24], [24, 4], [-25, 2], [3, -28]] as const) b.put('weeds', WORN, x, 0, z, { seen: 3 });
  },
};

export const training: Building = {
  id: 'black-tower-training', name: 'The training grounds', place: 'black-tower', ground: [900, 620], sign: null,
  says: [
    { what: 'Men train here with the sword and with bare hands, and a good many of them learn to ride.', basis: 'book', src: [...GUIDE] },
    { what: 'The stables for the Asha’man’s horses are here, and the archery butts. Windmills near them pump the water.', basis: 'book', src: [...GUIDE] },
    { what: 'On most mornings the creed is recited here, and the men hear what they are to do.', basis: 'book', src: [...GUIDE] },
    { what: 'In the first weeks the sword was taught by an old master of it from the Queen’s Guards, and fighting without weapons by an Aielman who had lost a hand.', basis: 'book', src: book('LoC', 42) },
    { what: 'The scorched and broken ground at the far side.', basis: 'inferred', src: WINTER, why: 'Men study here how to destroy with the One Power. What is left of it afterward isn’t told.' },
    { what: 'Which part of the grounds is for what, and the posts bound with straw.', basis: 'guess', why: 'The books give no plan.' },
    SIZES,
  ],
  build(whole) {
    const b = each(whole), { between, rng } = { between: (x: number, y: number) => whole.between(x, y), rng: () => whole.rng() };
    // The land isn't level, so each thing here follows the ground under itself. The beaten ground between is part of the map's own: see settlements/black-tower.ts.
    // Two squares of beaten clay for the sword, ringed with posts to strike at, and a third, with a rope round it, for bare hands.
    for (const x of [-290, -130]) { b.put('strip', MUD, x, 0, 60, { size: [124, 0.14, 124], seen: 0, shade: 1.1 }); for (let i = 0; i < 7; i++) b.put('pell', 'wood', x - 51 + i * 17, 0, -18, { turn: between(-0.2, 0.2), shade: between(0.85, 1.1) }); b.put('bench', 'wood', x - 20, 0, 130).put('bench', 'wood', x + 20, 0, 130); }
    b.put('strip', BRICK, 20, 0, 60, { size: [84, 0.14, 84], seen: 0, shade: 1.15 }); for (const s of [-1, 1]) for (const t of [-1, 1]) b.put('pell', 'wood', 20 + s * 43, 0, 60 + t * 43, { size: [2.4, 5.2, undefined], turn: Q / 2 }); for (const t of [-1, 1]) { b.put('box', WORN, 20, 3.6, 60 + t * 43, { size: [84, 0.16, 0.16], seen: 1 }).put('box', WORN, 20 + t * 43, 3.6, 60, { size: [0.16, 0.16, 84], seen: 1 }); }
    b.put('barrel', 'wood', -210, 0, 130).put('barrel', 'wood', -206, 0, 132, { shade: 0.9 }).put('trough', 'stone', 72, 0, 130);
    // The butts, with a bank behind them to stop what goes past.
    for (let i = 0; i < 7; i++) b.put('archery-butt', THATCH, 150 + i * 24, 0, -196, { shade: between(0.9, 1.1) }); for (let i = 0; i < 7; i++) b.put('terrace-bank', WORN, 132 + i * 30, 0, -222, { turn: Math.PI, seen: 0, shade: 0.9 }); b.put('box', 'wood', 222, 0.1, 50, { size: [172, 0.35, 0.5], seen: 2 });
    // Horses: two stables with a yard between, a corral, and a ring to ride in.
    stable(whole.apart(-280, -236), 150, 9); stable(whole.apart(-90, -236), 150, 9); for (const x of [-362, -12]) b.put('haystack', THATCH, x + (x < -100 ? -30 : 12), 0, -200, { seen: 0 });
    whole.apart(-185, -262).put('windmill', 'wood', 0, 0, 0, { seen: 0 }).put('windmill-sails', CANVAS, 0, 23, 5, { seen: 0 }); b.put('trough', 'stone', -185, 0, -232).put('trough', 'stone', -185, 0, -224, { shade: 0.9 }).put('hitchrail', 'wood', -230, 0, -205).put('hitchrail', 'wood', -130, 0, -205).put('yard-cart', 'wood', 14, 0, -228, { turn: 1.1 });
    railed(b, -230, -120, 20, 9); for (const [x, z, t, k] of [[-290, -130, 0.4, 0.8], [-262, -104, 2.3, 0.55], [-210, -136, 4, 0.95], [-182, -110, 5.3, 0.5], [-240, -122, 1.5, 0.7]] as const) b.put('beast-horse', OAK, x, 0, z, { turn: t, seen: 4, shade: k });
    b.put('mound', WORN, -20, -0.2, -110, { size: [120, 0.6, 90], seen: 0, shade: 0.9 }); for (const [x, z] of [[-52, -110], [-20, -132], [14, -106]] as const) b.put('pell', 'wood', x, 0, z, { size: [3.6, 6, undefined] });
    // Where they learn what else they can do: stumps, holes and split stones, all of it black.
    for (let i = 0; i < 16; i++) { const x = between(160, 420), z = between(110, 270); b.put('strip', SOOT, x, 0, z, { size: [between(8, 22), 0.16, between(8, 20)], turn: rng() * 3, seen: 4, shade: between(0.3, 0.55) }); if (i % 2) b.put('common:rubble', i % 4 === 1 ? 'stone' : DARK, x + 3, 0, z - 2, { size: [between(5, 9), between(1, 2.6), between(4, 7)], turn: rng() * 6, shade: between(0.35, 0.8) }); else b.put('block', 'trunk', x - 4, 0, z + 3, { size: [2.4, between(1, 2.4), 2.4], seen: 2, shade: 0.3 }); }
    for (const [x, z] of [[190, 90], [260, 88], [330, 92]] as const) b.put('block-heap', 'stone', x, 0, z, { turn: rng() * 3, size: [13, 6], seen: 0, shade: 0.8 });
    for (let i = 0; i < 26; i++) { const a = rng() * 6.28; b.put('weeds', i % 3 ? WORN : GRASS, 425 * Math.cos(a), 0, 20 + 275 * Math.sin(a), { seen: 3 }); }
  },
};
