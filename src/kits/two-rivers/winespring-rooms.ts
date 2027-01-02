// The rooms of the Winespring Inn. The first building with an inside, and the one to copy from: see docs/ROOMS.md.
//
// From the books: the square common room with its great fireplace of river rock, the high-backed chairs before it, the shelf of
// books across from it, the casks along a wall with the cat on one, the stairs at the back and the way to the kitchen; the
// kitchen with two iron stoves; the lamp over the cellar stairs; the narrow hallway upstairs and a guest room. What goes where
// beyond that, and the little dining room, are ours.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import type { Finish, Inside, Rooms, Span } from '../rooms';

const IRON: Mat = `metal|${Biome.BlastedLands}`, PEWTER: Mat = `metal|${Biome.Ice}`, LINEN: Mat = 'sail|white', Q = Math.PI / 2;
/** Which way a thing looks whose back is to that wall. */
const TO = { back: 0, front: Math.PI, east: Q, west: -Q } as const;
/** Floors and ceilings, of the cellar, the ground floor and upstairs. */
const DOWN: Span = [-7.5, 0], LOW: Span = [1, 11], UP: Span = [12.8, 22.3];
const plaster: Finish = { mat: 'whitestone', shade: 0.94 }, boards: Finish = { mat: 'wood', lay: 'boards', shade: 1.12 }, rock: Finish = { mat: 'stone', lay: 'blocks', shade: 0.84 }, flags: Finish = { mat: 'stone', lay: 'slabs', shade: 0.86 };

/** A candle that burns. */
const candle = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, strength = 0.35) => { b.put('candlestick', 'metal', x, y, z, { shade: 0.8 }).put('candle-flame', 'glow', x, y + 0.95, z); r.light(x, floor + y + 1.3, z, strength); };
/** An oil lamp on a table or a shelf. */
const lamp = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, strength = 0.8) => { b.put('oil-lamp', 'metal', x, y, z, { shade: 0.85 }).put('lamp-glass', 'glow', x, y + 0.66, z); r.light(x, floor + y + 1.5, z, strength); };
/** One on a chain from a ceiling `high` above the floor. */
const hung = (r: Rooms, b: Raise, x: number, z: number, floor: number, high: number, long = 3, strength = 1.1) => { b.put('hanging-lamp', IRON, x, high - long, z, { size: [undefined, long], shade: 1.2 }).put('lamp-glass', 'glow', x, high - long + 0.45 * (long / 3), z); r.light(x, floor + high - long + 0.2, z, strength); };
/** A hearth with a fire in it, its back to a wall. */
const fire = (r: Rooms, b: Raise, part: 'great-hearth' | 'small-hearth', x: number, z: number, turn: number, floor: number, strength: number, size?: readonly [number?, number?, number?]) => {
  const at = b.from(x, 0, z, turn), great = part === 'great-hearth';
  at.put(part, 'stone', 0, 0, 0, { size, shade: 0.9 }).put('fire-logs', 'wood', 0, 0.3, great ? 1.7 : 1, { size: great ? [7, 1.9, 2.1] : [2.5, 1.1, 1.15], shade: 0.8 }).put('flames', 'glow', 0, great ? 1.5 : 1, great ? 1.9 : 1.1, { size: great ? [6.6, 2.9, 1.6] : [2.3, 1.7, 0.9] }).put('flames', 'glow', great ? 0.5 : 0.1, great ? 1.3 : 0.9, great ? 1.4 : 0.8, { size: great ? [5.6, 3.1, 1.3] : [1.9, 1.5, 0.7], turn: Math.PI, shade: 0.8 }).put('flames', 'glow', great ? -0.8 : -0.2, 0.7, great ? 2.5 : 1.5, { size: great ? [4.6, 1.9, 0.9] : [1.7, 1.1, 0.5], shade: 0.95 });
  const out = great ? 4.1 : 2.3, within = great ? 2.1 : 1.3;
  r.light(x - within * Math.sin(turn), floor + (great ? 3 : 2), z + within * Math.cos(turn), great ? 1.3 : 0.5); // on the stones behind it
  r.light(x - out * Math.sin(turn), floor + (great ? 2.4 : 1.7), z + out * Math.cos(turn), strength);
};
/** Books on a set of shelves, in a few dyes. */
const library = (b: Raise, rows: number) => { const dyes: Mat[] = ['sail|red', 'sail|navy', 'sail|green', `leaf|${Biome.Steppe}`, 'sail|blue', DARK]; for (let i = 0; i < rows; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) b.put('books', dyes[(i * 3 + k * 2 + j) % dyes.length], -1.2 + k * 2.3 + j * 0.16, 0.2 + i * 1.5, 0.2 + j * 0.04, { size: [2, 0.95 + 0.1 * j], shade: 0.8 }); };
const window = (r: Rooms, x: number, z: number, turn: number, wide = false, up = false) => r.window({ at: [x, z], turn, w: wide ? 2.86 : 2.6, h: wide ? 4.17 : 4, y: up ? 15.5 : 3.8, out: 0.35, mat: 'whitestone', trim: 'wood', panes: [3, 4] });
/** A door that is shut, for rooms we know nothing of. */
const shut = (b: Raise, x: number, z: number, turn: number) => b.from(x, 0, z, turn).put('door', 'wood', 0, 0, 0, { size: [4.2, 7.2], shade: 1.05 });

function guestRoom(r: Rooms, id: string, [x0, x1]: Span, dye: Mat, other: Mat, mirrored: boolean) {
  const b = r.on(id), floor = UP[0], s = mirrored ? -1 : 1, bed = mirrored ? x0 : x1, cold = mirrored ? x1 : x0; // the bed stands across from the fire
  fire(r, b, 'small-hearth', cold, 13, mirrored ? TO.east : TO.west, floor, 1.3);
  b.put('candlestick', 'metal', cold + s * 0.9, 4.4, 11.6, { shade: 0.8 }).put('jar', other, cold + s * 0.9, 4.4, 14.2, { shade: 0.9 });
  const at = b.from(bed - s * 3.8, 0, 14, mirrored ? -Q : Q);
  at.put('four-poster', 'wood', 0, 0, 0, { shade: 1.15 }).put('bedding', LINEN, 0, 1.1, 0.05).put('comforter', dye, 0, 0.95, 1.05);
  b.put('round-table', 'wood', bed - s * 1.9, 0, 9.3, { size: [2.7, 2.4, 2.7], shade: 1.1 }).put('pitcher-and-basin', 'whitestone', bed - s * 1.5, 2.4, 8.9, { size: [1.2, 0.95, 1] });
  candle(r, b, bed - s * 2.4, 2.4, 9.8, floor, 0.5);
  b.put('rug', dye, cold + s * 7, 0, 13, { size: [7, undefined, 5], turn: Q, shade: 0.9 });
  const chair = b.from(cold + s * 5, 0, 15.6, mirrored ? -Q - 0.5 : Q + 0.5); chair.put('chair', 'wood', 0, 0, 0, { shade: 1.1 });
  b.from(cold + s * 1.4, 0, 8.4, mirrored ? TO.east : TO.west).put('wood-box', 'wood', 0, 0, 0);
  b.put('fire-irons', IRON, cold + s * 1.2, 0, 16.6, { turn: Q, shade: 1.3 });
  const wall = b.from(0, 0, 2.7, TO.back);
  wall.put('washstand', 'wood', (x0 + x1) / 2 + s * 1, 0, 0.85, { shade: 1.1 }).put('pitcher-and-basin', 'whitestone', (x0 + x1) / 2 + s * 1, 2.56, 0.85).put('long-bench', 'wood', cold + s * 5.2, 0, 0.7, { size: [5.2] });
}

export const inside: Inside = {
  says: [
    { what: 'The common room is big and square. Its fireplace of river rock takes up half a wall, under a lintel as high as a man’s shoulder.', basis: 'book', src: [{ book: 'EotW', ch: 2 }] },
    { what: 'High-backed chairs face the fire, where the Village Council meets. Bran’s few dozen books have a shelf across from it, and the casks lie along another wall.', basis: 'book', src: [{ book: 'EotW', ch: 2 }] },
    { what: 'Scratch, the inn’s yellow cat, sleeps on top of a cask.', basis: 'book', src: [{ book: 'EotW', ch: 2 }, { book: 'TSR', ch: 29 }] },
    { what: 'A tabac canister and a clock stand on the mantel.', basis: 'book', src: [{ book: 'EotW', ch: 2 }, { book: 'TSR', ch: 29 }] },
    { what: 'The kitchen has two iron stoves and more than one hearth. A lamp hangs over the cellar stairs beside its door.', basis: 'book', src: [{ book: 'EotW', ch: 2 }, { book: 'TSR', ch: 30 }] },
    { what: 'Upstairs a narrow hallway leads past the guest rooms, with their small fireplaces, feather beds and white curtains.', basis: 'book', src: [{ book: 'EotW', ch: 7 }, { book: 'TSR', ch: 44 }] },
    { what: 'The guests in the chairs, and who cooks and carries.', basis: 'inferred', src: [{ book: 'EotW', ch: 2 }], why: 'The Village Council sits before this fire on the day before Bel Tine, and the innkeeper’s wife carries in the bread. The people you meet are nobody in particular.' },
    { what: 'The small dining room, the pantry and the closed doors upstairs, what fills the shelves, the food and the games on the tables, and where each piece of furniture has its place.', basis: 'guess', why: 'The books mention few things in these rooms, and seldom say where they are.' },
  ],
  build(r) {
    // ---------- The rooms ----------
    r.room({ id: 'common', name: 'The common room', x: [-15.5, 19], z: [-17.5, 17.5], y: LOW, floor: boards, walls: plaster, ceiling: { ...plaster, shade: 0.86 } });
    r.room({ id: 'passage', name: 'The way to the kitchen', x: [-20, -16], z: [-12.5, 4.3], y: [1, 9.5], floor: flags, walls: plaster, ceiling: plaster });
    r.room({ id: 'kitchen', name: 'The kitchen', x: [-37.5, -20.5], z: [-17.5, 4.3], y: LOW, floor: flags, walls: plaster, ceiling: { ...plaster, shade: 0.84 } });
    r.room({ id: 'pantry', name: 'The pantry', x: [-37.5, -16], z: [4.8, 17.5], y: LOW, floor: flags, walls: plaster, ceiling: plaster });
    r.room({ id: 'dining', name: 'The small dining room', x: [20, 37.5], z: [-2, 17.5], y: LOW, floor: boards, walls: { mat: 'wood', lay: 'boards', across: true, shade: 1.2, size: 1.1 }, ceiling: plaster });
    r.room({ id: 'cellar', name: 'The cellar', x: [-24, 9], z: [-6, 16], y: DOWN, floor: { ...flags, shade: 0.7 }, walls: rock, ceiling: { mat: 'wood', lay: 'boards', shade: 0.75 } });
    r.room({ id: 'landing', name: 'The head of the stairs', x: [3, 24.5], z: [-21.8, -3.7], y: UP, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'hallway', name: 'The upstairs hallway', x: [-41.8, 41.8], z: [-3.2, 2.2], y: UP, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'front-room', name: 'A guest room over the Green', x: [-21.5, -0.9], z: [2.7, 21.8], y: UP, floor: boards, walls: plaster, ceiling: plaster });
    r.room({ id: 'side-room', name: 'A guest room', x: [-0.4, 21.5], z: [2.7, 21.8], y: UP, floor: boards, walls: plaster, ceiling: plaster });

    r.door({ at: [0, 19], turn: 0, w: 4.1, h: 7.55, y: 1, out: 0.97, mat: 'wood', shade: 0.9, trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', shade: 1.15, out: 0.3, mark: 'fang-winespring', size: [4.1, 7.55] } });
    r.door({ at: [-25, -19], turn: Math.PI, w: 3.5, h: 7, y: 1, out: 0.9, mat: 'wood', shade: 0.9, trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 0.3 } });
    const way = (x: number, z: number, turn: number, w = 3.6, y = 1, h = 7.2) => r.door({ at: [x, z], turn, w, h, y, mat: 'wood', trim: 'wood' });
    way(-15.75, -9.5, Q); way(-20.25, -9.5, Q); way(-22.8, 4.55, 0, 3.2); way(19.5, 14.7, Q, 3.4);
    way(22, -3.45, 0, 4.2, UP[0], 7.6); way(-3.4, 2.45, 0, 3.4, UP[0]); way(3.2, 2.45, 0, 3.4, UP[0]);
    for (const x of [-31, -21, -11, 12, 22, 32]) window(r, x, 19, 0, true);
    for (const x of [8, -12, -33]) window(r, x, -19, Math.PI);
    for (const z of [-11, 11]) window(r, -39, z, Q);
    for (const z of [0, 11]) window(r, 39, z, -Q);
    for (const x of [-16, -5.5, 16]) window(r, x, 23, 0, false, true);
    for (const x of [5.5, 16]) window(r, x, -23, Math.PI, false, true);
    window(r, -43, 0, Q, false, true); window(r, 43, 0, -Q, false, true);

    r.climb({ x: [2, 19], z: [-17.5, -13.7], y: [1, UP[0]], up: '+x', mat: 'wood', shade: 1.1, thick: 1 });
    r.well({ x: [7.3, 19], z: [-17.5, -13.7], y: [LOW[1], UP[0]], mat: 'whitestone' });
    r.climb({ x: [-20, -16], z: [-5.5, 4.3], y: [DOWN[0], 1], up: '-z', mat: 'stone', shade: 0.85 });
    r.well({ x: [-20, -16], z: [-5.5, 4.3], y: [DOWN[1], 1], mat: 'stone', shade: 0.8 });

    common(r); kitchen(r); cellar(r); dining(r); upstairs(r); company(r);
  },
};

/** Who is there. Nobody of them is a person of the novels. */
function company(r: Rooms) {
  const GUEST = 'two-rivers/guest', OLD = 'two-rivers/councilman', WOMAN = 'two-rivers/goodmother', at = (x: number, z: number) => Math.atan2(-x, z);
  // Chairs by the fire, where the Council sits. One is free.
  for (const [look, x, z, turn] of [[OLD, 10.6, -3.6, -2.15], [GUEST, 9.3, -0.4, -1.85], [OLD, 9.3, 6.4, -1.3], [GUEST, 10.6, 9.6, -1]] as const) r.who('common', look, 'sit', x, z, turn, { seat: 1.5 });
  // A game of stones, and supper.
  r.who('common', GUEST, 'lean', -10.2, 12.7, Math.PI, { seat: 1.5 }); r.who('common', GUEST, 'lean', -10.2, 8.1, 0, { seat: 1.5 }); r.who('common', GUEST, 'stand', -14, 7.4, at(1, 0.6));
  r.who('common', GUEST, 'lean', -6.4, 3.9, Math.PI, { seat: 1.5, hours: 'night' }); r.who('common', GUEST, 'lean', -10.7, 3.9, Math.PI, { seat: 1.5, hours: 'night' });
  for (const a of [0.4, 4.4]) r.who('common', GUEST, 'lean', 5.6 + 2.5 * Math.cos(a), 13.4 + 2.5 * Math.sin(a), at(-Math.cos(a), -Math.sin(a)), { seat: 1.5 });
  r.who('common', 'two-rivers/girl', 'stand', -6.6, -12.4, Math.PI);
  r.goes('kitchen', 'two-rivers/tray', 'carry', [[-23.4, -9.5, 8], [-13.6, -9.5], [-2.6, -7.5], [-2.6, 5.6, 7]]);
  r.who('kitchen', WOMAN, 'knead', -32, -8.2, -Q); r.who('kitchen', WOMAN, 'knead', -27.3, 0.3, 0);
}

function common(r: Rooms) {
  const b = r.on('common'), floor = LOW[0];
  for (const x of [-12.6, -6.9, -1.2, 4.5, 10.2, 15.9]) { const from = x > 7 ? -13.6 : -17.5; b.put('box', 'wood', x, 9.1, (from + 17.5) / 2, { size: [0.85, 0.9, 17.5 - from], shade: 0.85 }); }
  b.put('box', 'wood', 13.2, 9.1, -13.3, { size: [11.6, 0.9, 0.7], shade: 0.85 });
  // The great fireplace, and the chairs of the Village Council.
  fire(r, b, 'great-hearth', 19, 3, TO.east, floor, 5);
  const shelf = b.from(19, 6.06, 3, TO.east);
  shelf.put('jar', 'metal', -2.1, 0, 2.2, { shade: 1.1 }).put('mantel-clock', 'wood', 0, 0, 2.1, { size: [1.6, 2.1, 0.85], shade: 1.25 }).put('mug', PEWTER, 4.4, 0, 2.3).put('mug', PEWTER, 5, 0, 2.1, { turn: 2 });
  for (const x of [-6.6, 6.6]) shelf.put('candlestick', 'metal', x, 0, 2.2, { shade: 0.9, size: [0.6, 1.2, 0.6] });
  b.put('fire-irons', IRON, 15, 0, 12.2, { turn: 1, shade: 1.3 }).put('wood-box', 'wood', 17.2, 0, -8.1, { turn: Q, size: [3.2, 2.1, 1.8] });
  for (const [x, z, turn] of [[10.6, -3.6, -2.15], [9.3, -0.4, -1.85], [8.9, 3, -Q], [9.3, 6.4, -1.3], [10.6, 9.6, -1]]) b.put('high-chair', 'wood', x, 0, z, { turn, shade: 1.1 });
  b.put('round-table', 'wood', 12.4, 0, 3, { size: [2.7, 2.2, 2.7], shade: 1.05 }).put('mug', PEWTER, 12, 2.2, 2.4).put('mug', PEWTER, 12.9, 2.2, 3.5, { turn: 2.2 });
  // Tables and benches. A game of stones lies open on one.
  for (const [x, z] of [[-8.6, 10.4], [-8.6, 1.6]]) {
    b.put('trestle-table', 'wood', x, 0, z, { size: [8], shade: 1.1 });
    for (const s of [-1, 1]) b.put('long-bench', 'wood', x + 0.1 * s, 0, z + s * 2.35, { size: [7] });
  }
  b.put('stones-board', 'wood', -10.2, 2.55, 10.4, { shade: 1.4 }).put('stones-laid', 'whitestone', -10.2, 2.7, 10.4, { shade: 1.05 }).put('stones-laid', DARK, -10.2, 2.7, 10.4, { turn: Q, shade: 0.7 });
  b.put('mug', PEWTER, -8.6, 2.55, 11.2).put('mug', PEWTER, -8.9, 2.55, 9.6, { turn: 2 }).put('plate', PEWTER, -6.4, 2.55, 11.1).put('bowl', 'whitestone', -6.4, 2.6, 9.7, { shade: 0.9 });
  b.put('loaf', `wood|${Biome.Desert}`, -8.3, 2.58, 1.9).put('plate', PEWTER, -8.3, 2.55, 1.9).put('plate', PEWTER, -10.6, 2.55, 2.3).put('mug', PEWTER, -10.9, 2.55, 1, { turn: 1 }).put('mug', PEWTER, -6.2, 2.55, 2.4, { turn: 4 }).put('bowl', 'whitestone', -6, 2.55, 1.1);
  candle(r, b, -7.3, 2.55, 10.4, floor); candle(r, b, -9.4, 2.55, 1.4, floor);
  b.put('round-table', 'wood', 5.6, 0, 13.4, { shade: 1.05 }).put('mug', PEWTER, 5, 2.5, 13.6).put('plate', PEWTER, 6.2, 2.5, 13);
  for (const a of [0.4, 2.5, 4.4]) b.put('stool', 'wood', 5.6 + 2.5 * Math.cos(a), 0, 13.4 + 2.5 * Math.sin(a), { turn: a, shade: 1.1 });
  candle(r, b, 5.7, 2.5, 13.9, floor);
  // Books across from the fire, and the casks at the back with Scratch on one of them.
  const west = b.from(-15.5, 0, 0, TO.west);
  west.put('shelves', 'wood', -6.2, 0, 0, { shade: 1.05 }); library(west.from(-6.2, 0, 0), 3);
  west.from(-6.2, 0, 0).put('crock', 'whitestone', -1.5, 4.7, 0.55, { size: [0.7, 0.9, 0.7], shade: 0.8 }).put('open-book', 'whitestone', 0.4, 4.7, 0.55, { shade: 0.95 });
  const back = b.from(0, 0, -17.5, TO.back);
  for (let i = 0; i < 3; i++) { const x = -9.7 + i * 2.95; back.put('cask-rack', 'wood', x, 0, 1.6, { shade: 0.9 }); for (const y of [0.5, 3.2]) back.put('cask-lying', 'wood', x, y, 1.7, { size: y > 1 ? [2.2, 2.2] : undefined, shade: 1.15 + 0.1 * ((i + y) % 2) }); }
  back.put('sleeping-cat', `wood|${Biome.Desert}`, -6.7, 5.32, 1.9, { size: [1.5, 0.62, 1.1], shade: 1.1 });
  back.put('barrel', 'wood', -12.5, 0, 1.4, { shade: 1.1 }).put('mug', PEWTER, -12.6, 3, 1.3).put('mug', PEWTER, -12.1, 3, 1.7, { turn: 2 });
  // The rail of the stairs, and pegs by the door.
  b.put('stair-rail', 'wood', 5.6, 0, -13.55, { shade: 1.05 });
  b.from(0, 0, 17.5, TO.front).put('pegs', 'wood', 5.2, 5.6, 0).put('hung-cloth', `leaf|${Biome.Forest}`, 6.0, 1.9, 0.15, { shade: 0.9 }).put('hung-cloth', `road|${Biome.Hills}`, 4.4, 1.9, 0.15, { shade: 0.7 });
  hung(r, b, -8.6, 6, floor, 9.1, 2.6, 1.5); hung(r, b, 2, -4, floor, 9.1, 2.6, 1.5);
}

function kitchen(r: Rooms) {
  const floor = LOW[0], p = r.on('passage');
  hung(r, p, -18, -6.3, floor, 8.5, 1.6, 0.9);
  p.from(-20, 0, 0, TO.west).put('pegs', 'wood', 4, 5.4, 0, { size: [2.6] }).put('hung-cloth', LINEN, 4.5, 2, 0.1, { size: [1.2, 3.6], shade: 0.95 });
  const b = r.on('kitchen'), south = b.from(0, 0, 4.3, TO.front), west = b.from(-37.5, 0, 0, TO.west), east = b.from(-20.5, 0, 0, TO.east);
  for (const z of [-14, -9, -4, 1]) b.put('box', 'wood', -29, 9.2, z, { size: [17, 0.8, 0.7], shade: 0.82 });
  fire(r, b, 'small-hearth', -33.4, 4.3, TO.front, floor, 1.8, [6.4, 10, 2.3]); fire(r, b, 'small-hearth', -37.5, -3.6, TO.west, floor, 1.8, [6.4, 10, 2.3]);
  south.put('kettle', IRON, 33, 1.6, 1.5, { shade: 1.2 }).put('stove', IRON, 27.3, 0, 1.5, { shade: 1.15 }).put('stove-pipe', IRON, 28.4, 3.05, 0.7, { shade: 1.1 }).put('kettle', 'metal', 26.5, 3.1, 1.9).put('crock', IRON, 27.9, 3.1, 1.7, { size: [1.1, 0.9, 1.1], shade: 1.2 });
  east.put('stove', IRON, -1.2, 0, 1.5, { shade: 1.15 }).put('stove-pipe', IRON, 0, 3.05, 0.7, { shade: 1.1 }).put('crock', IRON, -2, 3.1, 1.6, { size: [1.2, 0.95, 1.2], shade: 1.2 });
  const dresser = east.from(-14.7, 0, 0); dresser.put('dresser', 'wood', 0, 0, 0, { size: [5.2], shade: 1.1 });
  for (let i = 0; i < 5; i++) for (const y of [4.5, 5.9]) dresser.from(-2 + i, y + 0.42, 0.3).put('plate', y > 5 ? PEWTER : 'whitestone', 0, -0.4, 0.1, { size: [0.8, 0.09, 0.8] });
  dresser.put('teapot', 'whitestone', -1.5, 3.1, 1).put('teapot-stripes', 'sail|red', -1.5, 3.1, 1).put('bowl', 'whitestone', 0, 3.1, 1).put('bowl', 'whitestone', 0.02, 3.18, 1).put('crock', `wood|${Biome.Desert}`, 1.6, 3.1, 0.9, { shade: 0.9 });
  b.put('trestle-table', 'wood', -29.4, 0, -8.6, { size: [9, 2.7, 3.6], turn: Q, shade: 1.25 });
  b.put('loaf', `wood|${Biome.Desert}`, -29, 2.7, -11.4).put('loaf', `wood|${Biome.Desert}`, -30.1, 2.7, -11, { turn: 0.5 }).put('bowl', 'whitestone', -29.3, 2.7, -8.8, { size: [1.1, 0.5, 1.1] }).put('crock', 'whitestone', -30.3, 2.7, -7.2, { shade: 0.85 }).put('plate', PEWTER, -28.6, 2.7, -6.6).put('mug', PEWTER, -28.4, 2.7, -9.9);
  for (const z of [-11, -6.4]) b.put('stool', 'wood', -26.4, 0, z, { shade: 1.1 });
  west.put('pot-rail', 'metal', -14.9, 4.8, 0, { size: [4.2], shade: 0.9 });
  b.from(0, 0, -17.5, TO.back).put('barrel', 'wood', -36, 0, 1.5).put('barrel', 'wood', -28.9, 0, 1.4, { shade: 1.1 }).put('crock', `wood|${Biome.Desert}`, -28.9, 3, 1.4, { shade: 0.85 });
  for (const [x, z] of [[-33, -4], [-31.5, -4], [-26, -14], [-24.6, 1]]) b.put('hung-herbs', `leaf|${x < -30 ? Biome.Steppe : Biome.Forest}`, x, 7.6, z, { shade: 0.9 });
  hung(r, b, -29.4, -8.6, floor, 9.2, 2.6, 1.4);

  const q = r.on('pantry'), front = q.from(0, 0, 4.8, TO.back), far = q.from(-16, 0, 0, TO.east);
  for (const x of [-34.5, -29]) { front.put('shelves', 'wood', x, 0, 0, { shade: 1 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i * 5 + j * 3 + Math.round(x)) % 4) front.put('crock', (i + j) % 3 ? `wood|${Biome.Desert}` : 'whitestone', x - 1.75 + j * 1.17, 0.2 + i * 1.5, 0.55, { size: [0.85, 0.85 + 0.2 * ((i + j) % 2), 0.85], shade: 0.8 }); }
  far.put('shelves', 'wood', 11, 0, 0).put('loaf', `wood|${Biome.Desert}`, 10, 1.7, 0.5).put('loaf', `wood|${Biome.Desert}`, 11.6, 1.7, 0.5).put('crock', 'whitestone', 12.2, 3.2, 0.5).put('crock', 'whitestone', 10.2, 3.2, 0.5);
  for (const [x, z] of [[-36, 15.6], [-33.6, 16], [-35, 13.4], [-25.6, 16]]) q.put('barrel', 'wood', x, 0, z, { shade: 0.95 + ((x * 7) % 3) * 0.05 });
  q.put('chest', 'wood', -28.5, 0, 16.3, { turn: Math.PI });
  hung(r, q, -27, 11, floor, 10, 2.8, 0.8);
}

function cellar(r: Rooms) {
  const b = r.on('cellar'), floor = DOWN[0];
  for (const x of [-10, -3, 4]) b.put('box', 'wood', x, 6.5, 5, { size: [0.9, 1, 22], shade: 0.7 }).put('box', 'wood', x, 0, 0.5, { size: [0.8, 6.5, 0.8], shade: 0.8 });
  const row = (x: number, z: number, turn: number, n: number, seed: number) => { const at = b.from(x, 0, z, turn); for (let i = 0; i < n; i++) { at.put('cask-rack', 'wood', i * 2.95, 0, 1.5, { shade: 0.8 }); for (const y of [0.5, 3.2]) if ((i * 3 + seed + (y > 1 ? 1 : 0)) % 5) at.put('cask-lying', 'wood', i * 2.95, y, 1.6, { size: y > 1 ? [2.2, 2.2] : undefined, shade: 1 + 0.12 * ((i + seed) % 3) }); } };
  row(-12, -6, TO.back, 7, 1); row(7, 16, TO.front, 6, 2); row(9, -1, TO.east, 4, 3); row(-11.5, 5.4, TO.back, 4, 4);
  for (const [x, z] of [[-22.6, 9], [-22.5, 11.6], [-22.4, 14.2]]) b.put('barrel', 'wood', x, 0, z, { size: [2.8, 3.8, 2.8], shade: 1.1 });
  hung(r, b, -17.5, 8.5, floor, 7.5, 1.9, 1.2); hung(r, b, -1, 10.2, floor, 6.5, 1.5, 1.2);
}

function dining(r: Rooms) {
  const b = r.on('dining'), floor = LOW[0];
  fire(r, b, 'small-hearth', 29, -2, TO.back, floor, 1.6, [6, 9.9, 2.2]);
  b.put('candlestick', 'metal', 27.4, 4.4, -1, { shade: 0.9 }).put('candlestick', 'metal', 30.6, 4.4, -1, { shade: 0.9 });
  b.put('rug', 'sail|red', 29, 0, 7.6, { size: [11, undefined, 8], shade: 0.75 }).put('trestle-table', 'wood', 29, 0, 7.6, { size: [7, undefined, 3.2], shade: 1.15 });
  for (const [x, z, t] of [[27, 5, 0], [31, 5, 0.1], [27, 10.2, Math.PI], [31, 10.2, 3.2]]) b.put('chair', 'wood', x, 0, z, { turn: t, shade: 1.1 });
  for (const [x, z] of [[27, 6.6], [31, 6.6], [27, 8.6], [31, 8.6]]) b.put('plate', PEWTER, x, 2.55, z).put('mug', PEWTER, x + 0.8, 2.55, z, { turn: x });
  lamp(r, b, 29, 2.55, 7.6, floor, 1.4);
  const east = b.from(37.5, 0, 0, TO.east), front = b.from(0, 0, 17.5, TO.front);
  east.put('dresser', 'wood', 5.5, 0, 0, { shade: 1.15 }); for (let i = 0; i < 4; i++) east.put('plate', PEWTER, 3.7 + i * 1.2, 4.5, 0.45).put('bowl', 'whitestone', 3.7 + i * 1.2, 5.9, 0.45);
  for (const x of [-22, -32]) front.put('curtains', 'sail|red', x, 2, 0.1, { shade: 0.8, size: [5.6, 5.4] });
}

function upstairs(r: Rooms) {
  const floor = UP[0], l = r.on('landing'), h = r.on('hallway');
  l.from(13.15, 0, -13.55).put('balustrade', 'wood', -2.9, 0, 0, { size: [5.85], shade: 1.1 }).put('balustrade', 'wood', 2.95, 0, 0, { size: [5.85], shade: 1.1 });
  l.from(7.2, 0, -15.6, Q).put('balustrade', 'wood', 0, 0, 0, { size: [3.9], shade: 1.1 });
  l.put('chest', 'wood', 11, 0, -20.6, { shade: 1.1 }).put('rug', 'sail|green', 14, 0, -8.6, { shade: 0.75 }).put('long-bench', 'wood', 4.1, 0, -8.5, { turn: Q });
  l.from(0, 0, -21.8, TO.back).put('curtains', LINEN, 5.9, 2.1, 0.1, { size: [5], shade: 1 }).put('curtains', LINEN, 16, 2.1, 0.1, { size: [5.6], shade: 1 });
  l.put('round-table', 'wood', 22.8, 0, -19.6, { size: [2.7, undefined, 2.7] }); lamp(r, l, 22.8, 2.5, -19.6, floor, 1.1);
  for (const x of [-34, -26, -12, -3]) shut(h, x, -3.2, TO.back);
  for (const x of [-30, 31]) shut(h, x, 2.2, TO.front);
  shut(h, 33, -3.2, TO.back);
  h.put('rug', 'sail|red', -12, 0, -0.5, { size: [14, undefined, 2.9], shade: 0.7 }).put('rug', 'sail|red', 14, 0, -0.5, { size: [14, undefined, 2.9], shade: 0.7 });
  for (const x of [-18, 8, 28]) { const s = h.from(x, 4.6, x === 8 ? 2.2 : -3.2, x === 8 ? TO.front : TO.back); s.put('box', 'wood', 0, 0, 0.4, { size: [1, 0.15, 0.8] }).put('candlestick', 'metal', 0, 0.15, 0.45, { shade: 0.9 }).put('candle-flame', 'glow', 0, 1.1, 0.45); r.light(x, floor + 6, x === 8 ? 1.4 : -2.4, 0.9); }
  guestRoom(r, 'front-room', [-21.5, -0.9], 'sail|blue', `wood|${Biome.Desert}`, false);
  guestRoom(r, 'side-room', [-0.4, 21.5], 'sail|green', 'whitestone', true);
  const f = r.on('front-room').from(0, 0, 21.8, TO.front), g = r.on('side-room').from(0, 0, 21.8, TO.front);
  for (const x of [16, 5.5]) f.put('curtains', LINEN, x, 2.1, 0.1, { size: [5.4] });
  g.put('curtains', LINEN, -16, 2.1, 0.1, { size: [5.4] });
  const w = r.on('front-room').from(0, 0, 2.7, TO.back); w.put('pegs', 'wood', -8, 5.4, 0, { size: [3] }).put('hung-cloth', `leaf|${Biome.Forest}`, -7.6, 1.6, 0.1, { shade: 0.8 });
}
