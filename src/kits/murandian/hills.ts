// Three inns in the hills of Murandy: two in Hinderstap, and the Shaken Fist in Trustair.
import { lamp } from '../andor/shell';
import { signs, type Building, type Raise, type Say } from '../format';
import { book, chimneys, house, rows, SIZES, spot, stable, wagon, type Main } from './build';
import { BROWN, COPPER, DARK, DEEP, GROUND, LANE, LEAFY, STONE, TAN, YELLOW } from './stuffs';

const CHIMNEY: Say = { what: 'Deep gray stone under tan tile, with one great chimney.', basis: 'inferred', src: book('TGS', 27), why: 'So are the houses of the town. The inn’s own walls are not described.' };
/** The chimney on the gable: a broad foot outside the wall, and the stack above it. */
function hearth(b: Raise, m: Main, side: 'left' | 'right') {
  b.walls(m.w, m.deep)[side].put('breast', STONE, 0, 0, 0, { size: [undefined, Math.max(10.6, m.h + 1), undefined], shade: DEEP * 1.03, seen: 0 });
  b.put('chimney-tall', STONE, (side === 'left' ? -1 : 1) * (m.w / 2 + 0.6), m.h - 0.5, 0, { size: [6.4, m.rise + 7.5, 4.8], turn: Math.PI / 2, shade: DEEP * 1.05, seen: 0 });
}

const gelding: Building = {
  id: 'tipsy-gelding', name: 'The Tipsy Gelding', place: 'hinderstap', ground: [96, 84],
  sign: { what: 'No sign hangs outside. A board carved with a drunken horse stands in one of the windows.', basis: 'book', src: book('TGS', 27) },
  says: [
    { what: 'Low-roofed, and more a tavern than an inn, three streets from the centre in the back west corner of the town.', basis: 'book', src: book('TGS', 27) },
    { what: 'No glass in any window, no lanterns outside, and a post to tie a horse to.', basis: 'book', src: book('TGS', 27) },
    { what: 'A wagon stands in the street before it, and casks of ale are rolled out to fill it.', basis: 'book', src: book('TGS', 27) },
    CHIMNEY,
    { what: 'The lean shed for casks at its end.', basis: 'guess', why: 'A tavern that can sell its ale by the wagon load has to keep it somewhere.' },
    SIZES,
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 29, { size: [94, 0.1, 24], seen: 0 }).put('yard', GROUND, 4, 0, -18, { size: [78, 0.1, 40], seen: 0 });
    const at = b.from(-8, 0, 0), m: Main = { w: 50, deep: 27, h: 9.6, storeys: 1, rise: 19, roof: TAN, body: STONE, gray: DEEP, steep: true }, walls = house(at, m);
    for (const x of [-18, -6, 17]) walls.front.put('window-open', 'wood', x, 3.1, 0.3, { shade: 1.05 });
    for (const x of [-16, 14]) walls.back.put('window-open', 'wood', x, 3.1, 0.3, { shade: 1 });
    walls.front.put('door', 'wood', 6, 0.5, 0.35, { size: [4.8, 7.6, undefined], shade: 1.1 }).put('steps', STONE, 6, -0.6, 0.3, { size: [5.4, undefined, undefined], shade: DEEP * 1.25 });
    walls.back.put('door', 'wood', -3, 0.4, 0.35);
    // The carved board, leaning in the window beside the door.
    walls.front.put('box', YELLOW, -7.3, 3.5, 0.5, { size: [2.5, 2.2, 0.16], shade: 0.8, seen: 2.5 }).from(-7.3, 3.5, 0.58).put('tipsy-horse', BROWN, 0, 0, 0, { size: [2.3, 2, undefined], shade: 0.75, seen: 2.5 });
    for (const x of [-6, 17]) walls.front.put('box', 'glow', x + 1.3, 4, 0.37, { size: [1.9, 2.6, 0.06], shade: 0.7, seen: 2.5 });
    walls.right.put('window-small', 'wood', 0, m.h + 6, 0.3);
    hearth(at, m, 'left');
    const shed: Main = { w: 15, deep: 20, h: 7.8, storeys: 1, rise: 14.2, roof: TAN, body: STONE, gray: DEEP * 1.08, steep: true }, s = house(b.from(26, 0, -2), { ...shed });
    s.front.put('barn-door', 'wood', 0, 0, 0.35, { size: [7.8, 7.4, undefined], shade: 1.1 });
    for (const [x, z] of [[-6, 2], [-3.6, 2.3], [6.2, 2]] as const) s.front.put('barrel', 'wood', x, 0, z, { shade: b.between(0.9, 1.1) });
    walls.front.put('hitchrail', 'wood', -12, 0, 8).put('bench', 'wood', 17, 0, 1.9);
    wagon(b, 16, 30, 0, false); for (const x of [10, 12.4, 15]) b.put('barrel', 'wood', x, 5, 30, { shade: 1 });
    walls.back.put('firewood', 'wood', 5.5, 0, 0.6);
  },
};

const tobrad: Building = {
  id: 'hinderstap-good-inn', name: 'Master Tobrad’s inn', place: 'hinderstap', ground: [112, 158],
  sign: { what: 'Two lit lanterns.', basis: 'guess', why: 'Neither its name nor its sign is told. Two bright lanterns do burn before it.' },
  says: [
    { what: 'Two storeys at the end of the main street, with whitewashed walls, clean glass windows, and two bright lanterns out front before night has fallen.', basis: 'book', src: book('TGS', 27, ['TGS', 28]) },
    { what: 'Behind it lie a back door to the kitchens, soft ground, stables, and a path that leads north out of the yard to the hills.', basis: 'book', src: book('TGS', 28) },
    { what: 'A bathing chamber on the upper floor.', basis: 'book', src: book('TGS', 28) },
    { what: 'Tan tile and a great chimney, and a second for the baths.', basis: 'inferred', src: book('TGS', 27), why: 'The roofs of the town are tan and its chimneys large, and baths need fires of their own.' },
    SIZES,
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 67, { size: [110, 0.1, 22], seen: 0 }).put('yard', GROUND, 4, 0, -14, { size: [96, 0.1, 84], seen: 0 }).put('strip', LANE, 44, 0, -50, { size: [9, 0.11, 54], seen: 0 });
    const at = b.from(0, 0, 36), m: Main = { w: 74, deep: 34, h: 21.5, storeys: 2, rise: 26, roof: TAN, body: 'whitestone', gray: 1, steep: true }, walls = house(at, m), n = 7;
    rows(walls, m, 'front', n, LEAFY, 1, [3]); rows(walls, m, 'back', 6, LEAFY, 0.95, [2]); for (const k of ['left', 'right'] as const) { rows(walls, m, k, 2, LEAFY, 0.95); walls[k].put('window-small', 'wood', 0, m.h + 8, 0.3); }
    for (const k of ['front', 'left', 'right'] as const) walls[k].bays('band', STONE, (k === 'front' ? m.w : m.deep) + 0.6, 10.2, { shade: DEEP * 1.2 });
    walls.front.put('door', LEAFY, 0, 0.9, 0.35, { size: [5.6, 8.6, undefined], shade: 1.1 }).put('steps', STONE, 0, -0.2, 0.3, { size: [6.6, 1.3, undefined], shade: DEEP * 1.25 });
    for (const s of [-1, 1]) walls.front.put('lantern', DARK, s * 5, 5.2, 0.2, { size: [0.9, 2.45, 1.9], seen: 0 }).put('lamplight', 'glow', s * 5, 5.4, 1.45, { size: [0.6, 1.15, 0.6], seen: 0 }).put('bench', 'wood', s * 26, 0, 1.8);
    signs(walls.front, 0, 11.4, [['lantern-frames', DARK, 1.1], ['lantern-lights', 'glow', 0.9]], 'wood');
    walls.back.put('door', 'wood', spot(m.w, 6, 2), 0.4, 0.35, { shade: 1.1 }); lamp(walls.back, spot(m.w, 6, 2) + 4, 5.6);
    walls.back.put('firewood', 'wood', 24, 0, 0.6).put('barrel', 'wood', spot(m.w, 6, 2) - 4, 0, 2);
    at.put('chimney-great', STONE, -20, m.h + 14, 0, { size: [6.4, 20, 4.6], turn: Math.PI / 2, shade: DEEP * 1.05, seen: 0 }); chimneys(at, m, [0.36]);
    stable(b.from(-6, 0, -60), { w: 72, deep: 23, rise: 18, roof: TAN, body: STONE, gray: DEEP, steep: true }, [-0.3, 0, 0.3]);
    b.put('well', STONE, 32, 0, -6, { shade: DEEP * 1.2 }).put('trough', STONE, -30, 0, -40, { shade: DEEP * 1.2 }); wagon(b, -34, -22, Math.PI / 2, true);
    for (let i = 0; i < 8; i++) b.from(51, 0, -66 + i * 9, Math.PI / 2).put('fence', 'wood', 0, 0, 0);
  },
};

const fist: Building = {
  id: 'shaken-fist', name: 'The Shaken Fist', place: 'trustair', ground: [92, 132],
  sign: { what: 'A raised fist.', basis: 'guess', why: 'The books never describe this sign, so the picture is ours and comes from the name.' },
  says: [
    { what: 'An inn in Trustair. Whoever has seen one of two hunted young men can earn a reward there.', basis: 'book', src: book('TGS', 28) },
    { what: 'Travelers call one of the town’s three inns a fine one, the nicest of them.', basis: 'book', src: book('TGS', 34) },
    { what: 'That this is the same inn.', basis: 'inferred', src: book('TGS', 28, ['TGS', 34]), why: 'It is the one that is marked on the map of the town, for a visit to the woman who pays.' },
    { what: 'Barrels at the back, for salted trout.', basis: 'inferred', src: book('TGS', 34), why: 'Trout from its small lake, salted, is the town’s main trade.' },
    { what: 'Deep gray stone, tan tile and a great chimney.', basis: 'guess', why: 'Hinderstap, in the same hills, builds like this. Trustair’s houses are not described.' },
    SIZES,
  ],
  build(b) {
    b.put('strip', LANE, 0, 0, 54, { size: [90, 0.1, 22], seen: 0 }).put('yard', GROUND, 2, 0, -14, { size: [82, 0.1, 76], seen: 0 });
    const at = b.from(3, 0, 24), m: Main = { w: 62, deep: 31, h: 21, storeys: 2, rise: 23, roof: TAN, body: STONE, gray: DEEP * 1.05, steep: true }, walls = house(at, m);
    rows(walls, m, 'front', 5, 'wood', 1.1, [2]); rows(walls, m, 'back', 5, 'wood', 1.05, [1]); rows(walls, m, 'right', 2, 'wood', 1.1); walls.right.put('window-small', 'wood', 0, m.h + 7, 0.3);
    walls.front.put('door', 'wood', 0, 0.9, 0.35, { size: [5.2, 8.2, undefined], shade: 1.15 }).put('steps', STONE, 0, -0.2, 0.3, { size: [6, 1.2, undefined], shade: DEEP * 1.25 }).put('bench', 'wood', -18, 0, 1.8).put('hitchrail', 'wood', 19, 0, 8);
    signs(walls.front, 5.4, 10.2, [['fist', COPPER, 0.95], ['fist-sleeve', BROWN, 1.1]], 'whitestone'); lamp(walls.front, -4.4, 6);
    walls.back.put('door', 'wood', spot(m.w, 5, 1), 0.4, 0.35);
    hearth(at, m, 'left');
    stable(b.from(0, 0, -50), { w: 58, deep: 22, rise: 17, roof: TAN, body: STONE, gray: DEEP, steep: true }, [-0.28, 0.06]);
    for (let i = 0; i < 9; i++) walls.back.put('barrel', 'wood', 8 + (i % 5) * 2.5, 0, 2 + 2.5 * Math.floor(i / 5), { shade: b.between(0.9, 1.1) });
    b.put('well', STONE, 30, 0, -12, { shade: DEEP * 1.2 });
  },
};
export const inTheHills: Building[] = [gelding, tobrad, fist];
