// The inns of Tar Valon that the story names, but for the Blue Cat: two by Southharbor, and one somewhere in the city.
import type { Building, Raise } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { tall } from '../andor/shell';
import { BOOK, GUESS, YARD, book, chimneys, clad, climbing, coachGate, corners, cupola, entrance, figure, frieze, hang, lamp, line, lowShell, shellWindow, SIDES, unsigned, yardWall, type Main, type Walls } from './build';
import { BRICK, CREAM, DARK, GOLD, OLIVE, PAVING, RED, SKIN, SLATE, SLATED, TILE, WHITE } from './mats';

interface Inn { w: number; deep: number; storeys: number; floor: number; rise: number; body: Mat; roof: Mat; n: number; carved: 'frieze' | 'waves' | 'cable'; skip?: (floor: number, bay: number) => boolean }
/** An inn front with carved bands between its floors, and a door in its middle bay. */
function front(b: Raise, o: Inn): { walls: Walls; m: Main; at: (i: number) => number } {
  const m: Main = { w: o.w, deep: o.deep, h: o.storeys * o.floor, storeys: o.storeys, rise: o.rise, body: o.body, roof: o.roof, cover: 'tiles' }, walls = lowShell(b, { ...m }), mid = (o.n - 1) / 2, at = (i: number) => ((i + 0.5) / o.n - 0.5) * o.w * 0.95;
  if (o.body === BRICK) clad(walls, m, 'brick', BRICK); else clad(walls, m, 'ashlar', o.body, SIDES, 0.96);
  corners(walls, m, WHITE); line(walls, m, 'cornice', WHITE, m.h - 1.9); line(walls, m, 'footing', 'stone', 0, SIDES, 1.5);
  for (let k = 1; k < o.storeys; k++) { frieze(walls, m, k === 1 ? o.carved : 'waves', k * o.floor - 0.8, k === 1 ? ['front', 'left', 'right'] : ['front'], o.carved === 'cable' && k === 1 ? undefined : 2.1); }
  for (let k = 0; k < o.storeys; k++) for (let i = 0; i < o.n; i++) {
    if ((!k && i === mid) || o.skip?.(k, i)) continue;
    const top = k === o.storeys - 1, y = k * o.floor + (k ? 1.7 : 1.9);
    if (k && !top) shellWindow(walls.front, at(i), y, o.floor - 4.4, 5.2); else tall(walls.front, at(i), y, WHITE, o.floor - (top ? 4 : 3.2), 5.4);
  }
  const many = Math.round(o.deep / 12);
  for (const s of ['left', 'right', 'back'] as const) for (let k = s === 'back' ? 1 : 0; k < o.storeys; k++) { const c = s === 'back' ? o.n - 1 : many, wide = s === 'back' ? o.w : o.deep; for (let i = 0; i < c; i++) walls[s].put('window-tall', 'wood', ((i + 0.5) / c - 0.5) * wide * 0.92, k * o.floor + 2.4, 0.22, { size: [undefined, Math.min(6, o.floor - 4.6), undefined] }); }
  entrance(walls.front, 0, WHITE, o.floor - 1.1, 1.2); for (const s of [-1, 1]) lamp(walls.front, s * 4.9, 5.6);
  walls.back.put('door', 'wood', -o.w * 0.2, 0.3, 0.25).put('steps', 'stone', -o.w * 0.2, -0.5, 0.3);
  for (const x of [-o.w * 0.34, o.w * 0.1, o.w * 0.32]) walls.back.put('window-tall', 'wood', x, 2.6, 0.22);
  return { walls, m, at };
}
/** Paving before the door and down both sides. */
const street = (b: Raise, w: number, z: number, deep: number) => b.put('strip', PAVING, 0, 0, z, { size: [w, 0.1, deep], seen: 0 });

const tanchico: Building = {
  id: 'woman-of-tanchico', name: 'The Woman of Tanchico', place: 'tar-valon', ground: [150, 140],
  sign: { what: 'The sign shows a woman with her hair in braids. Mat takes what she holds for an olive branch. The name is there in words.', basis: 'book', src: book('TDR', 30) },
  says: [
    { what: 'The inn is on a street near the docks, with taverns along it. The light from its windows is enough to read the sign by.', basis: 'book', src: book('TDR', 30, ['TDR', 31]) },
    { what: 'A long hearth at either end of the common room, so a great chimney stands at each end of the house.', basis: 'inferred', src: book('TDR', 31), why: 'The book tells of the hearths and not of the chimneys.' },
    BOOK.harbor, BOOK.cobbles, BOOK.bridges,
    { what: 'A wooden bridge leads from its second storey over an alley to a narrow house where more guests sleep.', basis: 'guess', why: 'Such bridges are common in the quarter. Nothing says that this inn has one.' },
    { what: 'The statue in the niche is the woman of the sign.', basis: 'guess', why: 'The quarter loves statues, and an inn would choose its own.' }, BOOK.roofs, GUESS.white, GUESS.shells, GUESS.size,
  ],
  build(b) {
    const at = b.from(-16, 0, 8), N = 7, { walls: w, m, at: x } = front(at, { w: 74, deep: 42, storeys: 3, floor: 11.4, rise: 15, body: WHITE, roof: TILE, n: N, carved: 'frieze', skip: (k, i) => k > 0 && i === 3 });
    figure(w.front, 0, 12.4, 1.15); w.front.put('shell-crest', WHITE, 0, m.h, 0.3, { size: [16, 9, 1.5], seen: 0, shade: 1.06 });
    w.front.put('surround', WHITE, 0, 27.2, 0.15, { size: [4.2, 5.2, undefined], seen: 4 }).put('window-small', 'wood', 0, 28, 0.2, { size: [2.6, 3, undefined] });
    for (const s of [-1, 1]) climbing(w.front, s * (m.w / 2 - 4), m.h - 2);
    hang(w.front, x(3) + 7.3, 11.9, [['tanchico-gown', RED, 1.5], ['tanchico-face', SKIN, 1.1], ['tanchico-braids', DARK, 1.4], ['olive-branch', OLIVE, 1.5], ['inn-words', DARK, 1.2]], CREAM);
    chimneys(at, m, [-0.44, 0.44]); cupola(at, 0, m.h + m.rise, { k: 1.15, dome: GOLD, shade: 1.15 });
    for (const s of [-1, 1]) w.front.put('bench', 'wood', s * 15, 0, 1.9, { size: [7, undefined, undefined] });
    for (const q of [-34, -31.5]) w.front.put('barrel', 'wood', q, 0, 2.4);
    // Over the alley.
    const annex = b.from(52, 0, 8), h = 30, aw = lowShell(annex, { w: 28, deep: 36, h, rise: 12, body: BRICK, roof: TILE }), box = { w: 28, deep: 36, h };
    clad(aw, box, 'brick', BRICK); corners(aw, box, WHITE, ['front']); line(aw, box, 'cornice', WHITE, h - 1.9, ['front']); frieze(aw, box, 'waves', 9.2, ['front'], 2);
    for (let k = 0; k < 3; k++) for (const i of [-1, 0, 1]) { if (!k && !i) { aw.front.put('door', 'wood', 0, 0.5, 0.25, { shade: 1.2 }).put('steps', 'stone', 0, -0.5, 0.3); continue; } tall(aw.front, i * 8.8, k * 10 + 1.7, WHITE, 6, 4.6); }
    for (let k = 0; k < 3; k++) aw.right.put('window-tall', 'wood', 0, k * 10 + 2.8, 0.22);
    chimneys(annex, { ...m, ...box, rise: 12 }, [0.4], false);
    b.put('street-bridge-wood', 'wood', 29.5, 6.3, 12, { size: [17.4, 9, 7], seen: 0, shade: 1.1 }); w.right.put('door', 'wood', -4, 11.6, 0.25, { shade: 1.1 }); aw.left.put('door', 'wood', 4, 11.6, 0.25, { shade: 1.1 });
    street(b, 148, 47, 44); b.put('strip', PAVING, 29.5, 0.02, 2, { size: [16, 0.1, 54], seen: 0 });
    yardWall(b, [-53, -13], [-53, -64], WHITE, 'ashlar', 9); yardWall(b, [-53, -64], [66, -64], WHITE, 'ashlar', 9); yardWall(b, [66, -64], [66, -10], WHITE, 'ashlar', 9);
    b.put('yard', YARD, 6, 0, -38, { size: [116, 0.1, 50], seen: 0 }).put('well', 'stone', -28, 0, -36).put('firewood', 'wood', -40, 0, -61, { size: [12, 5, undefined] }); for (let i = 0; i < 5; i++) b.put('barrel', 'wood', 40 + i * 2.5, 0, -61, { shade: b.between(0.9, 1.15) });
  },
};

const splice: Building = {
  id: 'tremalking-splice', name: 'The Tremalking Splice', place: 'tar-valon', ground: [84, 96],
  sign: unsigned('Two ropes worked into one.'),
  says: [
    { what: 'A tavern near the docks of Southharbor, thick with tabac smoke, where sailors dice, drink and sing.', basis: 'book', src: book('TDR', 30) },
    BOOK.harbor, BOOK.cobbles, { what: 'Ropes of stone run round it, carved as bands between the floors.', basis: 'guess', why: 'The name is a sailor’s knot, and no house in this quarter goes without carving.' }, BOOK.roofs, GUESS.white, GUESS.size,
  ],
  build(b) {
    const at = b.from(0, 0, 8), { walls: w, m } = front(at, { w: 48, deep: 34, storeys: 2, floor: 11, rise: 12.5, body: BRICK, roof: TILE, n: 5, carved: 'cable' });
    frieze(w, m, 'cable', 12.1, ['front', 'left', 'right']);
    hang(w.front, 7.2, 12.6, [['splice-a', GOLD, 1.25], ['splice-b', CREAM, 0.95]], DARK);
    chimneys(at, m, [-0.4]); chimneys(at, m, [0.36], false);
    for (const q of [-21, -18.5, 21]) w.front.put('barrel', 'wood', q, 0, 2.2); w.front.put('bench', 'wood', -12.4, 0, 1.8).put('bench', 'wood', 12.6, 0, 1.8);
    w.left.put('barrel', 'wood', 10, 0, 1.9).put('barrel', 'wood', 7.4, 0, 1.9);
    street(b, 82, 36, 22); b.put('yard', YARD, 0, 0, -26, { size: [52, 0.1, 34], seen: 0 }); w.back.put('firewood', 'wood', 16, 0, 0.5);
  },
};

const upriver: Building = {
  id: 'upriver-run', name: 'The Upriver Run', place: 'tar-valon', ground: [110, 150],
  sign: unsigned('A fish that leaps against the stream.'),
  says: [
    { what: 'An inn in Tar Valon where Narenwin Barda has reports sent, tied to the legs of pigeons.', basis: 'book', src: book('TFoH', 10) },
    { what: 'So it has a loft for the birds, here a round one over the yard.', basis: 'inferred', src: book('TFoH', 10), why: 'Pigeons fly home and nowhere else, so their home is there or close by. No loft is described.' },
    BOOK.inns, GUESS.shells, GUESS.white, GUESS.size, { what: 'In which part of the city it stands.', basis: 'guess', why: 'The books do not say.' },
  ],
  build(b) {
    const at = b.from(0, 0, 36), { walls: w, m } = front(at, { w: 62, deep: 38, storeys: 3, floor: 11, rise: 14, body: WHITE, roof: SLATE, n: 5, carved: 'waves' });
    hang(w.front, 7.2, 12, [['leaping-fish', CREAM, 1.05], ['stream', OLIVE, 1.5]], DARK);
    w.front.put('shell-crest', WHITE, 0, m.h, 0.3, { size: [14, 8, 1.4], seen: 0, shade: 1.06 }); chimneys(at, m, [-0.42, 0.42]); cupola(at, 0, m.h + m.rise, { dome: SLATE, shade: SLATED * 1.1 });
    street(b, 108, 65, 18);
    yardWall(b, [-40, 17], [-40, -70], WHITE, 'ashlar', 9.5); yardWall(b, [-40, -70], [44, -70], WHITE, 'ashlar', 9.5); yardWall(b, [44, -70], [44, 46], WHITE, 'ashlar', 9.5); yardWall(b, [-40, 17], [-31, 17], WHITE, 'ashlar', 9.5); coachGate(b, 40, 46, WHITE, 'ashlar', WHITE);
    b.put('yard', YARD, 2, 0, -26, { size: [78, 0.1, 84], seen: 0 });
    // The stable, with the loft standing on its end.
    const S = { w: 54, deep: 24, h: 12, rise: 9.5 }, st = b.from(-8, 0, -54), sw = lowShell(st, { ...S, body: WHITE, roof: SLATE }); clad(sw, S, 'ashlar', WHITE, SIDES, 0.95);
    for (const q of [-15, 15]) sw.front.put('barn-door', 'wood', q, 0, 0.25, { size: [9.4, 9.2, undefined], shade: 1.1 }); sw.front.put('window-small', 'wood', 0, 5.4, 0.25).put('trough', 'stone', 0, 0, 3).put('hitchrail', 'wood', 0, 0, 9);
    const tower = b.from(31, 0, -52); tower.put('block', WHITE, 0, 0, 0, { size: [15, 24, 15], seen: 0 }); const tw = tower.walls(15, 15); clad(tw, { w: 15, deep: 15, h: 24 }, 'ashlar', WHITE, SIDES, 0.95); corners(tw, { w: 15, deep: 15, h: 24 }, WHITE); line(tw, { w: 15, deep: 15 }, 'cornice', WHITE, 22.4);
    tw.front.put('door', 'wood', 0, 0.3, 0.25).put('window-small', 'wood', 0, 14, 0.25); tower.put('loft', WHITE, 0, 24, 0, { size: [13, 12, 13], seen: 0 }).put('loft-roof', SLATE, 0, 36, 0, { size: [15.6, 11, 15.6], seen: 0, shade: SLATED });
  },
};
export const inns: Building[] = [tanchico, splice, upriver];
