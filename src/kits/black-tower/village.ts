// The village of the Asha'man: barracks, Logain's house, the inn, and a hut.
import { gatheringRooms, logainsRooms } from './village-rooms';
import { signs, type Building, type Raise, type Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { BLEACHED, book, BRICK, CANVAS, DARK, DEAL, DULL, EARTH, GRASS, GRAY, GROUND, LANE, MUD, OAK, PAINT, RED, THATCH, WORN } from './stuffs';

export const ALL = ['front', 'back', 'left', 'right'] as const;
interface Hall { w: number; d: number; h: number; rise: number; mat: Mat; face: string; shade?: number; roof?: 'thatch' | 'shingles' | 'none'; tone?: number; /** So much of the front's middle is left without boards, for a door that leads to rooms. */ open?: number }
/** A plain building on a stone footing, faced all round, under a peaked roof. */
export function hall(b: Raise, { w, d, h, rise, mat, face, shade = 1, roof = 'thatch', tone = 1, open = 0 }: Hall) {
  const walls = b.walls(w, d); b.put('block', mat, 0, 0, 0, { size: [w, h, d], seen: 0, shade });
  for (const k of ALL) { const wide = k === 'front' || k === 'back' ? w : d, rows = Math.max(1, Math.round((h - 1.5) / 9.5)); const gap = k === 'front' ? open : 0; for (const s of gap ? [-1, 1] : [0]) { const on = s ? walls[k].from((s * (wide + gap)) / 4, 0, 0) : walls[k], long = s ? (wide - gap) / 2 : wide; for (let i = 0; i < rows; i++) on.bays(face, mat, long, 1.5 + (i * (h - 1.5)) / rows, { size: [undefined, (h - 1.5) / rows], seen: 0, shade }); on.bays('footing', 'stone', long, 0, { size: [undefined, 1.7], shade: 0.8 }); } }
  if (roof !== 'none') b.roof(roof === 'thatch' ? 'thatch' : 'tiles', roof === 'thatch' ? THATCH : OAK, { w, deep: d, rise, up: h, shade: tone }).gables(mat, { w, deep: d, rise, up: h, shade });
  return walls;
}
/** A door that leads to rooms, in the gap that `open: 8` leaves: boards fill what is left of it, and only the leaf is in the way. */
export function wayIn(front: Raise, door: Mat, boards: Mat, top: number, shade: number, tone = 1) {
  for (const x of [-3.35, 3.35]) front.put('box', boards, x, 1.5, 0.1, { size: [1.3, top - 1.5, 0.2], seen: 0, shade: shade * 0.95 });
  front.put('box', boards, 0, 9.1, 0.1, { size: [5.4, top - 9.1, 0.2], seen: 0, shade }).put('door-to-rooms', door, 0, 1, 0.3, { size: [5.2, 7.6, undefined], shade: tone }).put('steps', 'stone', 0, 0, 0.3, { size: [undefined, 1, undefined] });
}
export const SIZES: Say = { what: 'Its exact size, and where its doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' };
const WINTER = book('WH', 'prologue');

/** Where a hundred Soldiers sleep. */
function barrack(b: Raise, done: boolean) {
  const w = 132, d = 40, h = 23, s = hall(b, { w, d, h, rise: 28, mat: GRAY, face: 'ashlar', shade: DULL, roof: done ? 'thatch' : 'none' });
  for (const k of ['front', 'back'] as const) for (let i = 0; i < 9; i++) for (const y of [3.4, 14]) { const x = (i - 4) * 14; if (y < 4 && k === 'front' && i % 4 === 0) { s[k].put('door', OAK, x, 0.8, 0.3, { size: [5.4, 8.4, undefined], shade: 0.9 }).put('steps', 'stone', x, -0.2, 0.4); continue; } s[k].put('window-small', OAK, x, y, 0.35, { size: [3, 3, undefined] }); }
  for (const k of ['left', 'right'] as const) for (const y of [4, 14]) s[k].put('window-small', OAK, 0, y, 0.35, { size: [3, 3, undefined] });
  if (done) { for (const x of [-50, -17, 17, 50]) b.put('chimney', 'stone', x, h + 18, 0, { size: [4.4, 16, undefined], seen: 0, shade: 0.8 }); return; }
  for (let i = 0; i < 12; i++) b.put('rafters', 'wood', (i - 5.5) * 11, h, 0, { size: [11, 28, 46], seen: 0 });
  for (const k of ALL) { const wide = k === 'front' || k === 'back' ? w : d; s[k].bays('scaffold', 'wood', wide, 0, { z: 0.6, seen: 0 }); }
}
export const barracks: Building = {
  id: 'black-tower-barracks', name: 'Barracks of the Soldiers', place: 'black-tower', ground: [330, 300], sign: null,
  says: [
    { what: 'Five large, blocky barracks of stone stood here in the first winter, each for a hundred Soldiers.', basis: 'book', src: WINTER },
    { what: 'Two more had scaffolding round them and were nearly ready for their thatch.', basis: 'book', src: WINTER },
    { what: 'Smaller buildings of stone, close to a dozen, housed ten Dedicated each.', basis: 'book', src: WINTER },
    { what: 'These buildings line streets as wide as those of Tar Valon.', basis: 'book', src: WINTER },
    { what: 'Windmills outside the village pump the water for its fountains.', basis: 'book', src: [{ book: 'Companion', note: 'Black Tower' }] },
    { what: 'Some months later there were still five thick barracks near the middle of the village, and a dozen smaller ones.', basis: 'book', src: book('ToM', 46) },
    { what: 'In gray stone, one building of each kind is drawn close together with the others, with a windmill beside them.', basis: 'guess', why: 'The books name no colour, and don’t say which stood next to which. This shows one of everything in little room.' },
    SIZES,
  ],
  build(b) {
    barrack(b.from(-72, 0, -98), true); barrack(b.from(-72, 0, 98, Math.PI), false);
    const lodge = b.from(66, 0, -92), s = hall(lodge, { w: 46, d: 28, h: 20, rise: 21, mat: GRAY, face: 'ashlar', shade: DULL * 1.06 }); for (const k of ['front', 'back'] as const) for (const x of [-16, -5.4, 5.4, 16]) { if (k === 'front' && x === -5.4) s[k].put('door', OAK, x, 0.8, 0.3).put('steps', 'stone', x, -0.2, 0.4); else s[k].put('window', OAK, x, 3, 0.35, { size: [5, 4.6, undefined] }); s[k].put('window', OAK, x, 12.4, 0.35, { size: [5, 4.4, undefined] }); } lodge.put('chimney', 'stone', 15, 33, 0, { size: [4, 14, undefined], seen: 0, shade: 0.8 });
    b.put('strip', LANE, 0, 0, 0, { size: [326, 0.2, 96], seen: 0 });
    b.put('fountain', 'stone', 62, 0, 0, { size: [20, 9, 20], seen: 0, shade: 0.9 }); b.put('windmill', 'wood', 112, 0, -76, { seen: 0 }).put('windmill-sails', CANVAS, 112, 23, -71, { seen: 0 });
    // What the builders have lying about.
    for (const [x, z, t] of [[36, 74, 0.3], [56, 88, 1.4], [92, 72, 2.2]] as const) b.put('block-heap', GRAY, x, 0, z, { turn: t, seen: 0, shade: DULL }); for (const z of [104, 116]) b.put('firewood', 'wood', 60, 0, z, { size: [9, 4.4, 2.1] }); b.put('haystack', THATCH, 94, 0, 110, { seen: 0 }).put('haystack', THATCH, 116, 0, 98, { seen: 0, shade: 0.94 }); b.put('yard-cart', 'wood', 86, 0, 90, { turn: 0.7 });
    for (const [x, z] of [[-148, -66], [20, -62], [128, 60], [-10, 66], [140, -110]] as const) b.put('weeds', GRASS, x, 0, z, { seen: 3 });
  },
};

export const logains: Building = {
  id: 'logains-house', name: 'Logain’s house', place: 'black-tower', ground: [90, 110], sign: null, inside: logainsRooms,
  says: [
    { what: 'This wooden house of two storeys is an ordinary one, on one of the narrower side streets.', basis: 'book', src: WINTER },
    { what: 'The door, the shutters and the window frames are red. Plain curtains hang behind panes of poor glass.', basis: 'book', src: WINTER },
    { what: 'The guidebook calls it a small stone farmhouse of one storey. The novel is followed here.', basis: 'book', src: [{ book: 'Companion', note: 'Black Tower' }, ...WINTER] },
    { what: 'The roof is thatch.', basis: 'inferred', src: book('ToM', 46), why: 'The other houses of the village have it. This one’s roof is not described.' },
    { what: 'The yard behind the house and the brick chimney.', basis: 'guess', why: 'The books mention neither.' },
    SIZES,
  ],
  build(b) {
    const w = 38, d = 26, at = b.from(0, 0, 10), s = hall(at, { w, d, h: 19, rise: 20, mat: DEAL, face: 'boards', shade: 0.95, open: 8 }); wayIn(s.front, PAINT, DEAL, 19, 0.95, 1.35);
    for (const k of ['front', 'back'] as const) for (const x of [-13, 0, 13]) { if (!x) { if (k === 'back') s[k].put('door', PAINT, x, 0.9, 0.3, { shade: 1.35 }).put('steps', 'stone', x, -0.2, 0.4); } else s[k].put('window', PAINT, x, 2.9, 0.3, { shade: 1.35 }); s[k].put('window', PAINT, x, 11.8, 0.3, { shade: 1.35 }); }
    for (const k of ['left', 'right'] as const) for (const y of [2.9, 11.8]) s[k].put('window', PAINT, 0, y, 0.3, { shade: 1.35 }); at.put('chimney', BRICK, 11, 32, 0, { size: [undefined, 13, undefined] });
    s.front.put('bench', 'wood', 8, 0, 1.6); s.right.put('firewood', 'wood', 7, 0, 0.5);
    b.put('strip', LANE, 0, 0, 40, { size: [88, 0.16, 26], seen: 0 }); b.put('yard', GROUND, 0, 0, -22, { size: [60, 0.1, 42], seen: 0 }).put('well', 'stone', 22, 0, -28); for (let i = 0; i < 8; i++) b.put('fence', 'wood', -36 + 4.5 + i * 9, 0, -50); for (const x of [-36, 36]) for (let i = 0; i < 5; i++) b.put('fence', 'wood', x, 0, -45.5 + i * 9, { turn: Math.PI / 2 }); b.put('weeds', GRASS, -28, 0, -40).put('weeds', WORN, 28, 0, -8);
  },
};

export const gathering: Building = {
  id: 'great-gathering', name: 'The Great Gathering', place: 'black-tower', ground: [140, 130], inside: gatheringRooms,
  sign: { what: 'People hold hands in a ring.', basis: 'guess', why: 'The books never describe this sign, so the picture is ours and comes from the name.' },
  says: [
    { what: 'An inn in what had been a warehouse, with two storeys. Rooms for guests and private dining are planned upstairs, and aren’t ready.', basis: 'book', src: book('AMoL', 3) },
    { what: 'Lind Taglien keeps it.', basis: 'book', src: book('AMoL', 3) },
    { what: 'It has a porch on an unpaved street that rain turns to mud.', basis: 'book', src: book('AMoL', 2, ['AMoL', 3]) },
    { what: 'The roof is solid wood, and the chimney brick.', basis: 'inferred', src: book('AMoL', 14), why: 'The book gives these to a large, inn-like building of two storeys, and doesn’t name it.' },
    { what: 'Boarded walls, a wide door at the back where goods went in, and few windows upstairs.', basis: 'guess', why: 'This is how a warehouse would look. The book tells more of the inside.' },
    SIZES,
  ],
  build(b) {
    const w = 84, d = 44, at = b.from(0, 0, -14), s = hall(at, { w, d, h: 23, rise: 20, mat: 'wood', face: 'boards', roof: 'shingles', shade: 0.95, tone: 0.95, open: 8 }); wayIn(s.front, OAK, 'wood', 23, 0.95, 1.1);
    for (const x of [-32, -20, 20, 32]) s.front.put('window', OAK, x, 3.6, 0.3); for (const x of [-30, 0, 30]) s.front.put('window-small', OAK, x, 15.5, 0.3, { size: [3, 3, undefined] });
    s.back.put('barn-door', OAK, -22, 0, 0.3).put('door', OAK, 20, 0.9, 0.3); for (const x of [-2, 33]) s.back.put('window', OAK, x, 3.4, 0.3); for (const k of ['left', 'right'] as const) { for (const x of [-12, 12]) s[k].put('window', OAK, x, 3.4, 0.3); s[k].put('barn-door', OAK, 0, 13.4, 0.2, { size: [7.8, 7.8, undefined], shade: 0.9 }); }
    at.put('chimney', BRICK, -27, 32, -9, { size: [4.4, 15, undefined], seen: 0 });
    // The porch.
    const p = at.from(0, 0, d / 2 + 5); p.put('box', 'wood', 0, 0.2, 0, { size: [w - 8, 0.8, 10], seen: 0, shade: 1.1 }); for (let i = 0; i < 7; i++) p.put('box', OAK, (i - 3) * 12.3, 1, 4.3, { size: [0.7, 9.4, 0.7], seen: 3 }); p.put('box', OAK, 0, 10.4, 0.3, { size: [w - 5, 0.9, 11.4], seen: 0, shade: 0.9 }).put('steps', 'stone', 0, -0.1, 5, { size: [6, 1, undefined] });
    for (const x of [-26, 25]) p.put('bench', 'wood', x, 1, -2.6); p.put('barrel', 'wood', 11, 1, -2); for (const x of [-6.5, 6.5]) s.front.put('lantern', DARK, x, 6.4, 0.3).put('lamplight', 'glow', x, 6.6, 1.3, { seen: 1 });
    signs(s.front, 15, 12, [['emblem-hands', RED, 0.9]]);
    b.put('strip', MUD, 0, 0, 44, { size: [138, 0.16, 36], seen: 0 }).put('hitchrail', 'wood', -34, 0, 27).put('trough', 'stone', -34, 0, 31); b.put('yard', GROUND, 0, 0, -48, { size: [90, 0.1, 30], seen: 0 }).put('crates', 'wood', 12, 0, -44).put('casks', 'wood', 34, 0, -44).put('yard-cart', 'wood', -36, 0, -48); b.put('weeds', GRASS, 54, 0, -40).put('weeds', GRASS, -56, 0, 8);
  },
};

export const cottage: Building = {
  id: 'black-tower-cottage', name: 'A hut in the Black Tower village', place: 'black-tower', ground: [80, 90], sign: null,
  says: [
    { what: 'The hut is small and on the south side of the village, its white wood bleached and its thatch worn.', basis: 'book', src: book('ToM', 56) },
    { what: 'Pevara and Tarna shared one of them when they came for the Red Ajah.', basis: 'book', src: book('ToM', 53, ['ToM', 56]) },
    { what: 'The garden, the washing and the hens.', basis: 'guess', why: 'Families live in the village, and the farm before it kept hens. No yard is described.' },
    SIZES,
  ],
  build(b) {
    const w = 24, d = 20, at = b.from(0, 0, 4), s = hall(at, { w, d, h: 9.5, rise: 16, mat: BLEACHED, face: 'boards', shade: 0.9, tone: 0.85 });
    s.front.put('door', BLEACHED, -4, 0.9, 0.3, { shade: 0.7 }).put('steps', 'stone', -4, -0.2, 0.4).put('window', BLEACHED, 6, 2.9, 0.3, { size: [5.2, undefined, undefined], shade: 0.75 }).put('bench', 'wood', 6, 0, 1.6); s.back.put('door', BLEACHED, 4, 0.9, 0.3, { shade: 0.7 }); for (const k of ['left', 'right'] as const) s[k].put('window', BLEACHED, 0, 2.9, 0.3, { size: [5.2, undefined, undefined], shade: 0.75 }); at.put('chimney', 'stone', 7, 19, 0, { size: [3.2, 11, undefined], seen: 0 }); s.left.put('firewood', 'wood', -6, 0, 0.5, { size: [6.4, 3.4, undefined] });
    b.put('yard', GROUND, 0, 0, -6, { size: [70, 0.1, 74], seen: 0 }); for (let i = 0; i < 3; i++) b.put('block', EARTH, 22, 0, -30 + i * 6, { size: [20, 0.5, 3.6], seen: 3, shade: 0.8 }).put('weeds', GRASS, 17, 0.3, -30 + i * 6, { size: [8, 1.6, 3.4], seen: 3 }).put('weeds', GRASS, 27, 0.3, -30 + i * 6, { size: [8, 1.6, 3.4], seen: 3, shade: 1.1 });
    b.from(-17, 0, -26).put('wash-line', 'wood', 0, 0, 0, { seen: 1.5 }).put('washing', CANVAS, 0, 0, 0, { seen: 3 }).put('washing-b', RED, 0, 0, 0, { seen: 3, shade: 1.6 }); b.put('beast-hens', CANVAS, -18, 0, -12, { seen: 2, shade: 0.9 }); for (let i = 0; i < 8; i++) b.put('fence', 'wood', -36 + 4.5 + i * 9, 0, -42); for (const x of [-36, 36]) for (let i = 0; i < 6; i++) b.put('fence', 'wood', x, 0, -37.5 + i * 9, { turn: Math.PI / 2 });
  },
};
