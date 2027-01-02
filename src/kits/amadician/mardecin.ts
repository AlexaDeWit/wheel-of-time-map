// The street in Mardecin where the Yellow Ajah's signal hangs: the dressmaker's shop, and the empty one near it.
import { signs, type Building } from '../format';
import { BRICK, CLOTHS, DARK, RED, SLATE, THATCH, YELLOW } from './mats';
import { at, book, chimneys, house, line, rows, run, SIDES, SIZES, YARD, type Main } from './shell';

const STREET = { what: 'The street is paved with granite slabs, worn by feet and wheels.', basis: 'book', src: book('TFoH', 9) } as const;
const WALLS = { what: 'The building is brick.', basis: 'inferred', src: book('TFoH', 9), why: 'Every building in Mardecin is of brick or stone. Which one this is, the book doesn’t say.' } as const;

const macura: Building = {
  id: 'macuras-shop', name: 'Ronde Macura’s dress shop', place: 'mardecin', ground: [64, 110],
  sign: { what: 'A needle, and thread on its spool.', basis: 'guess', why: 'The book tells of no sign here, only of the flowers.' },
  says: [
    { what: 'A seamstress’s shop under thatch. Its door stands open, and bright bolts of cloth fill the small-paned windows.', basis: 'book', src: book('TFoH', 9) },
    { what: 'By the door hangs a bunch of small yellow flowers, upside down. The stalks are bound in white ribbon and tied with a yellow one, its end split in three. It calls any sister of the Yellow Ajah.', basis: 'book', src: book('TFoH', 9) },
    { what: 'She lives over the shop, with a narrow stair up to a small bedroom at the back.', basis: 'book', src: book('TFoH', 9, ['TFoH', 10]) },
    { what: 'The kitchen is behind. Its door and its window look on a small yard, where a gate opens in the back of a high wooden fence.', basis: 'book', src: book('TFoH', 9, ['TFoH', 10]) },
    WALLS, STREET, SIZES,
  ],
  build(b) {
    const in_ = b.from(0, 0, 18), m: Main = { w: 34, deep: 34, h: 19.5, storeys: 2, rise: 25, body: BRICK, skin: 'brick', roof: THATCH, cover: 'thatch' }, w = house(in_, m), f = w.front;
    line(w, m, 'footing', 'stone', 0, ['back', 'left', 'right'], 1.5);
    for (const s of [-1, 1]) { f.put('shop-window', 'wood', s * 10.4, 0, 0.3, { size: [9.6, 8.2, undefined], shade: 1.1 }); for (let i = 0; i < 6; i++) f.put('bolt', CLOTHS[(i * 2 + (s > 0 ? 1 : 0)) % CLOTHS.length], s * 10.4 - 3.6 + i * 1.44, 2.65, 0.4, { size: [1.15, 2.7 + 0.9 * b.rng(), undefined], shade: 1.5, seen: 1.5 }); }
    // The door stands open: the dark of the shop, and the leaf folded back into it.
    f.put('box', DARK, 0, 0.6, 0.1, { size: [4, 7.4, 0.2], shade: 0.6, seen: 0 }).put('box', 'wood', -1.72, 0.6, 0.3, { size: [0.45, 7.3, 0.35], shade: 1.1 });
    for (const s of [-1, 1]) f.put('box', 'wood', s * 2.3, 0.3, 0.4, { size: [0.65, 7.8, 0.6], shade: 1.1 }); f.put('lintel', 'stone', 0, 8, 0.25, { size: [6.4, 1.1, undefined] }).put('steps', 'stone', 0, -0.55, 0.35, { size: [5.4, 1.1, undefined] });
    f.put('signal-flowers', YELLOW, 3.75, 5.2, 0.5, { shade: 1.3, seen: 2.5 }).put('signal-ribbon', 'whitestone', 3.75, 5.95, 0.5, { shade: 1.1, seen: 2.5 });
    signs(f, -4.6, 9.3, [['spool', 'wood', 0.7], ['thread', RED, 1.4], ['needle', DARK, 1.6]]);
    for (const x of [-10, 0, 10]) f.put('window', 'wood', x, 12.7, 0.3, { shade: 1.05 });
    const back = w.back; back.put('door', 'wood', -6, 0.4, 0.3, { size: [4.2, 7.2, undefined], shade: 1.1 }).put('window', 'wood', 4, 3, 0.3); for (const x of [-7, 7]) back.put('window', 'wood', x, 12.7, 0.3);
    back.put('barrel', 'wood', -11, 0, 1.8).put('firewood', 'wood', 12, 0, 0.5, { size: [6, 4, undefined] });
    for (const k of ['left', 'right'] as const) w[k].put('window-small', 'wood', 0, m.h + 6, 0.1);
    chimneys(in_, m, [-0.34], true); b.put('chimney-brick', BRICK, -9, 26, 6.5, { size: [undefined, 21, undefined], seen: 0 }); // the kitchen's hearth, towards the back
    // The yard.
    for (const s of [-1, 1]) run(b, 'board-fence', 'wood', s < 0 ? [-18, -42] : [18, 1], s < 0 ? [-18, 1] : [18, -42]); run(b, 'board-fence', 'wood', [18, -42], [4, -42]); run(b, 'board-fence', 'wood', [-2, -42], [-18, -42]); b.from(1, 0, -42).put('plank-gate', 'wood', 0, 0, 0, { size: [5.6, 7.4, undefined], seen: 0, shade: 1.15 });
    b.put('yard', YARD, 0, 0, -20, { size: [34, 0.1, 42], seen: 0 });
    for (let i = 0; i < 4; i++) b.put('slabs', 'stone', -22.5 + i * 15, 0, 44, { size: [15, undefined, 16], seen: 0 });
  },
};
const cutler: Building = {
  id: 'mardecin-cutler', name: 'The empty cutler’s shop', place: 'mardecin', ground: [60, 80],
  sign: { what: 'The sign is a carving knife, cut into the board.', basis: 'book', src: book('TFoH', 9) },
  says: [
    { what: 'The shop near the dressmaker’s is empty, though its sign still hangs over the door.', basis: 'book', src: book('TFoH', 9) },
    { what: 'This is a cutler’s.', basis: 'inferred', src: book('TFoH', 9), why: 'So the knife on the sign says.' },
    STREET,
    { what: 'It is one storey of stone under slate, with the shutters closed and boards across the door.', basis: 'guess', why: 'The book says only that it is empty. One of the town’s inns is boarded up so.' },
    SIZES,
  ],
  build(b) {
    const m: Main = { w: 30, deep: 26, h: 13.4, storeys: 1, rise: 16.5, body: 'stone', skin: 'fieldstone', roof: SLATE, cover: 'slates' }, w = house(b, m), f = w.front;
    f.put('shuttered', 'wood', -6.5, 1.6, 0.3, { size: [10, 6.8, undefined], shade: 0.9 }).put('door', 'wood', 7.6, 0.5, 0.3, { size: [4.6, 7.4, undefined], shade: 0.85 }).put('lintel', 'stone', 7.6, 7.9, 0.2, { size: [6.2, 1.1, undefined] }).put('steps', 'stone', 7.6, -0.55, 0.35);
    for (const [y, t] of [[3, 0.16], [5.6, -0.12]] as const) { f.put('box', 'wood', 7.6, y, 0.95, { size: [6.4, 0.6, 0.16], shade: 1.25 }); f.put('box', 'wood', 7.6 + t, y + 0.9, 0.95, { size: [6, 0.5, 0.16], shade: 1.1 }); }
    signs(f, 7.6, 9.5, [['knife-cut', DARK, 0.9]], 'wood');
    w.back.put('door', 'wood', 5, 0.3, 0.3).put('window', 'wood', -6, 3, 0.3); rows(w, m, 'left', 1); w.right.put('window-small', 'wood', 0, m.h + 4, 0.1); w.left.put('window-small', 'wood', 0, m.h + 4, 0.1);
    line(w, m, 'footing', 'stone', 0, SIDES.filter((k) => k !== 'front'), 1.4); chimneys(b, m, [-0.34]); w.back.put('barrel', 'wood', at(3, 0, m.w), 0, 1.8);
    for (let i = 0; i < 4; i++) b.put('slabs', 'stone', -21 + i * 14, 0, 23, { size: [14, undefined, 16], seen: 0 });
  },
};
export const mardecin = [macura, cutler];
