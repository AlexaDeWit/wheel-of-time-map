// The inns of Amadicia: two in Sienda that the story goes to, and three that it only names.
import { signs, type Building, type Raise } from '../format';
import { DARK, GREEN, RED, SLATE, THATCH, TILE } from './mats';
import { at, balcony, book, CARVED, chimneys, door, house, lamp, line, rows, SIDES, SIZES, stable, stoneFence, unsigned, YARD, yardGate, type Main, type Walls } from './shell';

const VILLAGE = { what: 'The house is stone under thatch.', basis: 'inferred', src: book('TFoH', 13), why: 'Sienda is called a village of stone and thatch. The inn’s own roof is not described.' } as const;

/** The stairs up the back of an inn: two narrow flights of stone with a landing between them, to a door at `up`. */
function backStairs(wall: Raise, x: number, up: number) {
  const h = up / 2;
  wall.put('stair', 'stone', x - 8, 0, 0.3, { size: [undefined, h, undefined], seen: 0 }).put('block', 'stone', x - 2, 0, 2, { size: [4, h, 3.4], seen: 0 });
  wall.put('block', 'stone', x + 4, 0, 2, { size: [8, h, 3.3], seen: 0 }).put('stair', 'stone', x + 4, h, 0.3, { size: [undefined, h, undefined], seen: 0 });
  wall.put('block', 'stone', x + 10.5, 0, 2, { size: [5, up, 3.4], seen: 0 }).put('door', 'wood', x + 10.5, up, 0.3, { size: [4, 7.2, undefined] }).put('lintel', 'stone', x + 10.5, up + 7.2, 0.2);
}

const truth: Building = {
  id: 'light-of-truth', name: 'The Light of Truth', place: 'sienda', ground: [130, 170],
  sign: { what: 'A flaring golden sun, like the one that the Children of the Light wear on their cloaks.', basis: 'book', src: book('TFoH', 13) },
  says: [
    { what: 'One of two inns in Sienda, and crowded since the other was wrecked. Nobles stop here, and half the men in the common room wear white cloaks.', basis: 'book', src: book('TFoH', 13) },
    { what: 'The guest rooms are on the second floor. The one that Elayne and Nynaeve share has a single window, and it looks onto the street.', basis: 'book', src: book('TFoH', 13) },
    { what: 'The common room has two large fireplaces, and windows on the street.', basis: 'book', src: book('TFoH', 13, ['TFoH', 16]) },
    { what: 'The back stairs run down the outside of the house, in narrow flights of stone.', basis: 'book', src: book('TFoH', 17) },
    { what: 'Across the yard is a stone stable under slate, with a hayloft. An alley hardly wider than a cart runs between it and a tall stone fence, to a rough wooden gate, wide enough for one at a time, on a narrow street.', basis: 'book', src: book('TFoH', 17, ['TFoH', 13], ['TFoH', 16]) },
    VILLAGE,
    { what: 'The gate for coaches beside the house.', basis: 'guess', why: 'Coaches stand in the yard, and the alley behind is too narrow for them.' },
    SIZES,
  ],
  build(b) {
    const in_ = b.from(6, 0, 50), m: Main = { w: 78, deep: 32, h: 21, storeys: 2, rise: 24, body: 'stone', skin: 'fieldstone', roof: THATCH, cover: 'thatch' }, w = house(in_, m);
    line(w, m, 'footing', 'stone', 0, SIDES, 1.5);
    rows(w, m, 'front', 7, (k, i) => !k && i === 3); for (const k of ['left', 'right'] as const) { rows(w, m, k, 2); w[k].put('window-small', 'wood', 0, m.h + 5, 0.1); }
    door(w.front, 0, 8.2, 1.25); lamp(w.front, -4.6, 6.2); lamp(w.front, 4.6, 6.2);
    signs(w.front, 6.2, 10.6, [['sunburst', 'metal', 1.25]]);
    for (const x of [-28, -16, 17, 28]) w.front.put('bench', 'wood', x, 0, 1.7);
    chimneys(in_, m, [-0.42, 0.42]); chimneys(in_, m, [0.1]); // one to each hearth, and the kitchen's
    backStairs(w.back, -14, 10.5); door(w.back, 6, 7.4, 1.05);
    for (const x of [18, 31]) w.back.put('window', 'wood', x, 3, 0.3); for (const x of [5, 14.5, 24, 33]) w.back.put('window', 'wood', x, 13.6, 0.3);
    w.back.put('barrel', 'wood', 11, 0, 2).put('barrel', 'wood', 13.5, 0, 1.9).put('firewood', 'wood', 25, 0, 0.5, { size: [8, 3.4, undefined] });
    // The yard, and the stable across it. The fence beside the alley ends at the narrow street behind.
    const st = b.from(-8, 0, -40); stable(st, 66, 26, { roof: SLATE, cover: 'slates' }, [-0.28, 0.16]);
    const F = 34; // the alley runs from the stable's wall, at 25, to here
    stoneFence(b, [F, 34], [F, -54]); stoneFence(b, [F, -54], [F - 1.2, -54]);
    b.put('block', 'stone', 27, 0, -54, { size: [2.4, 8.5, 1.6], seen: 0 }); b.from(30.9, 0, -54).put('plank-gate', 'wood', 0, 0, 0, { size: [4.1, 7.6, undefined], seen: 0 });
    for (const x of [25.4, 28.4, 33.4]) b.put('block', 'stone', x, 0, -54, { size: [1.2, 9, 1.8], seen: 0 });
    stoneFence(b, [-58, -53], [-41, -53]); stoneFence(b, [-58, 40], [-58, -53]); stoneFence(b, [-58, 40], [-53, 40]); stoneFence(b, [-35.5, 40], [-33, 40]); yardGate(b, -44.5, 40, 13);
    b.put('yard', YARD, -10, 0, 4, { size: [90, 0.1, 64], seen: 0 }).put('strip', YARD, 29.4, 0, -20, { size: [7.6, 0.12, 74], seen: 0 }).put('yard', YARD, 0, 0, 74, { size: [116, 0.1, 20], seen: 0 });
    b.put('trough', 'stone', 12, 0, -20).put('well', 'stone', -40, 0, 14).put('hitchrail', 'wood', -12, 0, -18);
  },
};

const lancer: Building = {
  id: 'kings-lancer', name: 'The King’s Lancer', place: 'sienda', ground: [120, 150],
  sign: { what: 'A soldier charges with his lance lowered. The sign has been torn down, and leans against the wall beside the hole.', basis: 'book', src: book('TFoH', 13) },
  says: [
    { what: 'Of Sienda’s two inns, this is the first on the way in from Amador.', basis: 'book', src: book('TFoH', 13) },
    { what: 'A hole gapes in its stone wall where the front door was. One of Valan Luca’s boar-horses did it, a day before, and workmen are mending it.', basis: 'book', src: book('TFoH', 13, ['TFoH', 17]) },
    VILLAGE,
    { what: 'The scaffold, the heap of stones and the new timber.', basis: 'guess', why: 'The workmen need something like them.' },
    { what: 'It has two storeys, with a stable and a yard behind.', basis: 'guess', why: 'The other inn has them.' },
    SIZES,
  ],
  build(b) {
    const in_ = b.from(0, 0, 36), m: Main = { w: 70, deep: 30, h: 20.5, storeys: 2, rise: 23, body: 'stone', skin: 'fieldstone', roof: THATCH, cover: 'thatch' }, w = house(in_, m);
    line(w, m, 'footing', 'stone', 0, ['back', 'left', 'right'], 1.5); for (const s of [-1, 1]) w.front.from(s * 21, 0, 0).bays('footing', 'stone', 28, 0, { size: [undefined, 1.5, undefined] });
    rows(w, m, 'front', 7, (k, i) => i === 3 || (!k && (i === 2 || i === 4))); rows(w, m, 'back', 5, (k, i) => !k && i === 1); for (const k of ['left', 'right'] as const) { rows(w, m, k, 2); w[k].put('window-small', 'wood', 0, m.h + 5, 0.1); }
    w.front.put('breach', DARK, 0, 0, 0.1, { seen: 0 }).put('breach-edge', 'stone', 0, 0, 0.1, { seen: 0 }).put('scaffold', 'wood', 0.5, 0, 0.9, { size: [14.5, 13, undefined] });
    w.front.put('rubble', 'stone', -9, 0, 9.5, { size: [9, 2.4, 6.5] }).put('rubble', 'stone', 3, 0, 4, { size: [5, 1.3, 4] });
    for (let i = 0; i < 6; i++) w.front.put('box', 'wood', 14, 0.05 + Math.floor(i / 3) * 0.75, 8 + (i % 3) * 1.1, { size: [15, 0.7, 0.9], shade: 1 + 0.06 * (i % 3), turn: 0.03 * (i - 2) });
    w.front.put('table', 'wood', 17, 0, 14, { size: [6, undefined, undefined] });
    const sx = 11.4; for (const [part, mat, shade] of [['board-leaning', 'whitestone', 0.95], ['lancer-horse', DARK, 1.5], ['lancer-rider', RED, 1.35], ['lancer-steel', 'metal', 1.1]] as const) w.front.put(part, mat, sx, part === 'board-leaning' ? 0.05 : 0.45, part === 'board-leaning' ? 0.5 : 0.52, { shade, seen: part === 'board-leaning' ? undefined : 3 });
    for (const x of [-27, 28]) w.front.put('bench', 'wood', x, 0, 1.7);
    door(w.back, at(5, 1, m.w), 7.4, 1.05); chimneys(in_, m, [-0.42, 0.42]);
    stable(b.from(4, 0, -48), 56, 24, { roof: THATCH, cover: 'thatch' }); stoneFence(b, [-50, 24], [-50, -60]); stoneFence(b, [50, 24], [50, -60]); stoneFence(b, [-50, -60], [-24, -60]); stoneFence(b, [32, -60], [50, -60]); stoneFence(b, [35, 24], [50, 24]); yardGate(b, -42.5, 24, 9.5);
    b.put('yard', YARD, 0, 0, -8, { size: [96, 0.1, 56], seen: 0 }).put('yard', YARD, 0, 0, 61, { size: [104, 0.1, 28], seen: 0 }).put('well', 'stone', 30, 0, -14).put('trough', 'stone', -22, 0, -26);
  },
};

type Shows = Parameters<typeof signs>[3];
/** An inn that the books only name: a floor of stone, and one of carved wood in the towns. */
function named(b: Raise, wooden: boolean, shows: Shows): Walls {
  const in_ = b.from(0, 0, 28), m: Main = wooden ? { w: 62, deep: 34, h: 22, storeys: 2, rise: 19, body: 'wood', skin: 'battens', roof: TILE, cover: 'tiles' } : { w: 62, deep: 30, h: 20.5, storeys: 2, rise: 23, body: 'stone', skin: 'fieldstone', roof: THATCH, cover: 'thatch' }, w = house(in_, m);
  if (wooden) {
    for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? m.w : m.deep; w[k].bays('ashlar', 'stone', wide, 0, { size: [undefined, 10.6, undefined], z: 0.3, seen: 0 }); w[k].bays('frieze', 'wood', wide, m.h - 2.5, { z: 0.1, shade: CARVED }); for (let i = 0; i < (wide > 40 ? 6 : 3); i++) for (const f of [0, 1]) { const x = at(wide > 40 ? 6 : 3, i, wide); if (f || k !== 'front' || Math.abs(x) > 6) w[k].put('window-carved', 'wood', x, f * 11 + 1.3, f ? 0.25 : 0.6, { size: [4.7, 7.6, undefined], shade: CARVED }); } }
    balcony(w.front, 0, 11, m.w - 2, 'wood', CARVED); for (const k of ['left', 'right'] as const) w[k].put('barge', 'wood', 0, m.h, 0.5, { size: [m.deep, m.rise, undefined], shade: CARVED, seen: 0 });
    w.front.put('door-vines', 'wood', 0, 0.3, 0.65, { size: [6, 9, undefined], shade: 1.2 });
  } else { line(w, m, 'footing', 'stone', 0, SIDES, 1.5); rows(w, m, 'front', 5, (k, i) => !k && i === 2); rows(w, m, 'back', 4, (k, i) => !k && i === 1); for (const k of ['left', 'right'] as const) rows(w, m, k, 2); door(w.front, 0, 8, 1.2); door(w.back, at(4, 1, m.w), 7.4, 1.05); }
  // Out past the balcony, where the street can see it.
  signs(w.front.from(wooden ? 10 : 6, 0, wooden ? 5 : 0), 0, wooden ? 6.2 : 10.4, shows); if (wooden) w.front.put('box', 'wood', 10, 9.6, 2.6, { size: [0.3, 0.5, 5.2], shade: 0.9 });
  lamp(w.front.from(0, 0, wooden ? 0.4 : 0), -5, 6);
  chimneys(in_, m, [-0.41, 0.41]);
  stable(b.from(0, 0, -46), 52, 24, wooden ? { roof: SLATE, cover: 'slates' } : { roof: THATCH, cover: 'thatch' });
  b.put('yard', YARD, 0, 0, -12, { size: [76, 0.1, 48], seen: 0 }).put('yard', YARD, 0, 0, 53, { size: [72, 0.1, 18], seen: 0 }).put('well', 'stone', 26, 0, -10).put('trough', 'stone', -20, 0, -28);
  for (const s of [-1, 1]) w.front.put('bench', 'wood', s * 21, 0, 1.8);
  return w;
}
const AMADOR = { what: 'The house is stone below and carved wood above, under red tile.', basis: 'guess', why: 'Borrowed from the merchant’s house described in Amador. The inn itself is only named.' } as const;

const ford: Building = {
  id: 'bellon-ford-inn', name: 'The Bellon Ford Inn', place: 'bellon', ground: [100, 140], sign: unsigned('A rider up to the stirrups in water.'),
  says: [
    { what: 'The inn is in Bellon, some twenty miles beyond Amador, on a muddy stream called the Gaean River.', basis: 'book', src: book('TFoH', 13) },
    { what: 'It is larger than the village inn of the night before, and has a private dining room.', basis: 'book', src: book('TFoH', 13) },
    { what: 'It has two storeys of stone under thatch.', basis: 'guess', why: 'The villages of this country are stone and thatch. The inn is not described.' },
    SIZES,
  ],
  build: (b) => void named(b, false, [['ford-horse', DARK, 1.5], ['ford-rider', RED, 1.3], ['ford-water', 'metal', 0.9]]),
};
const oak: Building = { id: 'oak-and-thorn', name: 'The Oak and Thorn', place: 'amador', ground: [100, 140], sign: unsigned('An oak leaf, with a thorn across its stalk.'), says: [AMADOR, SIZES], build: (b) => void named(b, true, [['oak-leaf', GREEN, 0.9], ['thorn', DARK, 1.3]]) };
const head: Building = { id: 'golden-head', name: 'The Golden Head', place: 'amador', ground: [100, 140], sign: unsigned('A golden head, seen from the side.'), says: [AMADOR, SIZES], build: (b) => void named(b, true, [['head-side', 'metal', 1.25]]) };
export const inns = [truth, lancer, ford, oak, head];
