// More inns on the roads of Andor, from Arien in the west to Aringill on the Erinin. Also the Grinwells' farm, and the bridge at Carysford.
import { LANE } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { book, chimneys, hang, house, roadInn, rows, SIZES, stable, unsigned, YARD, yardWall, type Main } from './inns';
import { BRICK, GREEN, RED, SLATE, THATCH, TILE, YELLOW } from './mats';
import { DEEP, GRASS, GRAY, WATER } from './palace-build';
import { dormer, entrance, lamp, line, SIDES, vines } from './shell';

const arien: Building = {
  id: 'arien-inn', name: 'The inn at Arien', place: 'arien', ground: [88, 150],
  sign: { what: 'A flute laid across a loaf of bread.', basis: 'guess', why: 'Neither its name nor its sign is told. This is for the two who first played for their supper here.' },
  says: [
    { what: 'The one inn of its village. Rand plays the flute here and Mat juggles, for a hot supper and a bed.', basis: 'book', src: book('EotW', 31) },
    { what: 'They get the smallest room, up under the eaves at the back.', basis: 'book', src: book('EotW', 31) },
    { what: 'The low dormer at the back is the window of that room.', basis: 'inferred', src: book('EotW', 31), why: 'A room under the eaves has to have its window there.' },
    { what: 'Brick and thatch.', basis: 'inferred', src: book('EotW', 33), why: 'Villages further along the same road are.' },
    SIZES,
  ],
  build(b) {
    const o = { w: 56, deep: 30 }, w = roadInn(b, { ...o, storeys: 2, shows: [['loaf', 'wood', 1.5], ['flute-sign', 'metal', 1.1]], board: GREEN });
    dormer(b.from(0, 0, 26), -17, 0.14, { deep: o.deep, up: 21.2, rise: 24 }, THATCH, 1, -1, 0.82);
    vines(b, w.left, 30, 15, 0.8); stable(b.from(0, 0, -50), 56, 24, 'brick', BRICK, true);
    b.put('yard-cart', 'wood', 25, 0, -18, { turn: 0.5 }).put('well', 'stone', -24, 0, -14); // somebody drank too much to drive home
  },
};
const boar: Building = {
  id: 'wild-boar', name: 'The Wild Boar', place: null, ground: [92, 150], sign: unsigned('A bristling brown boar.'),
  says: [
    { what: 'In a village of western Andor that has no name in the book. Elayne stays a night in a room with two polished brass lamps, on the way home to Caemlyn.', basis: 'book', src: book('TPoD', 20) },
    { what: 'Two storeys of brick under thatch.', basis: 'guess', why: 'It is not described. Andor’s villages on the road from the west are mostly so.' },
    SIZES,
  ],
  build(b) {
    const w = roadInn(b, { w: 64, deep: 31, storeys: 2, shows: [['boar', 'wood', 1.25], ['boar-tusk', 'whitestone', 1.1]], board: 'wall' });
    for (const x of [-27, -21.5]) w.front.put('barrel', 'wood', x, 0, 2); w.front.put('hitchrail', 'wood', 20, 0, 9);
    stable(b.from(0, 0, -50), 66, 24, 'boards', 'wood', true); b.put('firewood', 'wood', 28, 0, -24, { turn: 0.2 }).put('well', 'stone', -26, 0, -12);
  },
};
const swan: Building = {
  id: 'white-swan', name: 'The White Swan', place: 'forel-market', ground: [104, 150], sign: unsigned('A white swan on blue water.'),
  says: [
    { what: 'In Forel Market. While snow falls outside, Elayne’s party settles round a table here to work out how to clothe everybody for the winter.', basis: 'book', src: book('TPoD', 20) },
    { what: 'Two storeys of brick under red tile, and a green door.', basis: 'guess', why: 'It is not described. Farmhouses near by are of stone under thatch, and a place with a market may have bought better.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 28), m: Main = { w: 74, deep: 34, h: 21.5, storeys: 2, rise: 19, body: BRICK, skin: 'brick', trim: 'stone', roof: TILE, cover: 'tiles' }, w = house(at, m);
    rows(w, m, 'front', 7, (k, i) => !k && i === 2); rows(w, m, 'back', 5, (k, i) => !k && i === 2, 'shutters'); for (const k of ['left', 'right'] as const) rows(w, m, k, 2, undefined, 'shutters');
    const x = (2.5 / 7 - 0.5) * m.w * 0.96; w.front.put('door', GREEN, x, 0.7, 0.3, { size: [5.2, 8.6, undefined], shade: 0.9 }).put('steps', 'stone', x, -0.3, 0.4, { size: [6.4, 1.1, undefined] }); w.back.put('door', 'wood', 0, 0.4, 0.25);
    lamp(w.front, x - 4.4, 6); hang(w.front, x + 5.3, 10.8, [['swan', 'whitestone', 1.1], ['swan-bill', 'metal', 1], ['swan-water', WATER, 1.2]], DEEP);
    for (const d of [-22, 0, 22]) dormer(at, d, 0.24, { ...m, up: m.h }, TILE, 1.55); chimneys(at, m, [-0.42, 0.1, 0.42]);
    for (const s of [6, 26]) w.front.put('bench', 'wood', s, 0, 1.7);
    stable(b.from(0, 0, -50), 78, 25, 'brick', BRICK, false, [-0.28, 0.28]); b.put('yard', YARD, 0, 0, -14, { size: [84, 0.1, 52], seen: 0 }).put('yard', YARD, 0, 0, 56, { size: [92, 0.1, 24], seen: 0 }).put('well', 'stone', 32, 0, -14);
  },
};
const royal: Building = {
  id: 'royal-inn', name: 'The Royal Inn', place: 'four-kings', ground: [118, 164], sign: unsigned('Four golden crowns, two high and two low.'),
  says: [
    { what: 'It must be the best inn of Four Kings. The rich stranger who hunts Rand looks in at half the inns of the town, and people are surprised that he walked out of this one too.', basis: 'inferred', src: book('EotW', 32), why: 'They say that he left even the Royal Inn without a word.' },
    { what: 'Boards in loud paint. The houses of Four Kings are bare gray wood, and its inns are not.', basis: 'inferred', src: book('EotW', 32), why: 'So are the other inns there that Rand and Mat see.' },
    { what: 'Yellow walls, green bands and red shutters.', basis: 'guess', why: 'One inn of the town is green and yellow. The colours of this one are not told.' },
    { what: 'Three storeys, a tiled roof, and a yard with room for merchants’ wagons.', basis: 'guess', why: 'The best inn of a town that lives on wagon trains would have them.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 34), m: Main = { w: 84, deep: 36, h: 31.5, storeys: 3, rise: 20, body: YELLOW, skin: 'boards', roof: TILE, cover: 'tiles', tone: 1.3 }, w = house(at, m), n = 7, X = (i: number) => ((i + 0.5) / n - 0.5) * m.w * 0.96;
    line(w, m, 'footing', 'stone', 0, SIDES, 1.8); for (const k of SIDES) for (const y of [10.2, 20.7]) w[k].bays('band', GREEN, (k === 'front' || k === 'back' ? m.w : m.deep) + 0.6, y, { shade: 1.1 });
    const shutters = (wall: Raise, xs: readonly number[], skip = -1) => { for (let k = 0; k < 3; k++) xs.forEach((x, i) => { if (k || i !== skip) wall.put('window', RED, x, k * 10.5 + 3.2, 0.3, { shade: b.between(0.75, 1) }); }); };
    shutters(w.front, [0, 1, 2, 3, 4, 5, 6].map(X), 3); shutters(w.back, [-32, -16, 0, 16, 32], 2); shutters(w.left, [-9, 9]); shutters(w.right, [-9, 9]);
    w.front.put('door', 'wood', -2.5, 0.9, 0.35, { size: [4.8, 8.4, undefined], shade: 1.5 }).put('door', 'wood', 2.5, 0.9, 0.35, { size: [4.8, 8.4, undefined], shade: 1.5 }).put('steps', 'stone', 0, -0.1, 0.5, { size: [6.6, 1.2, 3] }); w.back.put('door', 'wood', 0, 0.9, 0.35);
    for (const s of [-1, 1]) { lamp(w.front, s * 6.6, 6); w.front.put('bench', 'wood', s * 24, 0, 1.8); }
    hang(w.front, 9.4, 10.9, [['four-crowns', 'metal', 1.1]], DEEP); chimneys(at, m, [-0.42, 0, 0.42]); for (const x of [-26, 0, 26]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, 1.3);
    b.put('yard', YARD, 0, 0, -22, { size: [112, 0.1, 74], seen: 0 }).put('yard', YARD, 0, 0, 64, { size: [110, 0.1, 26], seen: 0 });
    stable(b.from(0, 0, -64), 104, 28, 'boards', 'wood', false, [-0.36, -0.12, 0.12, 0.36]); for (const [x, z] of [[-40, -18], [-22, -22], [38, -16]]) b.put('yard-cart', 'wood', x, 0, z, { turn: Math.PI / 2 }); b.put('trough', 'stone', 12, 0, -34);
  },
};

const ARINGILL = { what: 'The town mixes wood, brick and stone as it pleases, with roofs of tile, slate and thatch. Its main streets are paved with flat gray stone.', basis: 'book' as const, src: book('TDR', 40) };
const street = (b: Raise, w: number, z: number) => { b.put('box', GRAY, 0, 0, z, { size: [w, 0.12, 20], seen: 0, shade: 0.48 }); for (let i = 0; i * 5 < w - 4; i++) b.put('box', GRAY, -w / 2 + 2.5 + i * 5, 0.1, z, { size: [0.25, 0.08, 20], seen: 1.5, shade: 0.34 }); for (const s of [-5, 0, 5]) b.put('box', GRAY, 0, 0.1, z + s, { size: [w, 0.08, 0.25], seen: 1.5, shade: 0.34 }); };
const riverman: Building = {
  id: 'riverman', name: 'The Riverman', place: 'aringill', ground: [84, 92],
  sign: { what: 'A fellow with no shoes and no shirt, who dances a jig.', basis: 'book', src: book('TDR', 40) },
  says: [
    { what: 'So full of people who have fled from Cairhien that the innkeeper sleeps four to a bed.', basis: 'book', src: book('TDR', 40) }, ARINGILL,
    { what: 'A ground floor of stone, one of brick over it, and boards at the top, all under slate.', basis: 'guess', why: 'Nothing of this house but its sign is told. It wears all that the town is made of.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 6), m: Main = { w: 60, deep: 36, h: 31.5, storeys: 3, rise: 19, body: BRICK, roof: SLATE, cover: 'slates' }, F = 10.5, w = house(at, m);
    for (const [k, part, mat] of [[0, 'ashlar', 'stone'], [1, 'brick', BRICK], [2, 'boards', 'wood']] as const) for (const s of SIDES) { const wide = s === 'front' || s === 'back' ? m.w : m.deep; if (k !== 1) w[s].put('box', mat, 0, k * F, 0.05, { size: [wide + 0.5, F, 0.5], seen: 0 }); w[s].from(0, 0, k === 1 ? 0 : 0.3).bays(part, mat, wide + (k === 1 ? 0 : 0.5), k * F, { size: [undefined, F, undefined], seen: 0 }); w[s].bays('band', k ? 'wood' : 'stone', wide + 1, (k + 1) * F - 0.5, { z: 0.3, shade: 1.1 }); }
    const X = [-24, -12, 0, 12, 24];
    X.forEach((x, i) => { for (let k = 0; k < 3; k++) { if (k || i !== 1) w.front.put('window', 'wood', x, k * F + 3.2, 0.6); if (i % 2 === 0 && (k || i !== 2)) w.back.put('window', 'wood', x, k * F + 3.2, 0.6); } }); for (const s of ['left', 'right'] as const) for (let k = 0; k < 3; k++) for (const x of [-9, 9]) w[s].put('window', 'wood', x, k * F + 3.2, 0.6);
    w.front.put('door', RED, -12, 0.7, 0.6, { size: [5.2, 8.4, undefined], shade: 1.2 }).put('steps', 'stone', -12, -0.3, 0.7, { size: [6.4, 1.1, undefined] }); w.back.put('door', 'wood', 0, 0.4, 0.6); lamp(w.front.from(0, 0, 0.4), -16.6, 6);
    hang(w.front.from(0, 0, 0.3), -6, 10.8, [['jig-skin', 'wall', 1], ['jig-breeches', DEEP, 1.3]], 'whitestone'); chimneys(at, m, [-0.42, 0.42]); for (const d of [-15, 15]) dormer(at, d, 0.24, { ...m, up: m.h }, SLATE, 0.55);
    street(b, 82, 35.5); for (const [x, z, t] of [[18, 29, 0.1], [-32, 34, -0.3]]) b.put('bench', 'wood', x, 0, z, { turn: t }); b.put('yard-cart', 'wood', 26, 0, 36, { turn: Math.PI });
    b.put('yard', YARD, 0, 0, -28, { size: [70, 0.1, 30], seen: 0 }).put('barrel', 'wood', -20, 0, -16).put('barrel', 'wood', -23, 0, -15.6).put('firewood', 'wood', 18, 0, -14);
  },
};
const queen: Building = {
  id: 'good-queen', name: 'The Good Queen', place: 'aringill', ground: [104, 156], sign: unsigned('A queen who holds a pair of scales.'),
  says: [
    { what: 'The fifth inn that Mat tries in Aringill. It has no bed left, so he and Thom pay for the hayloft of its stable.', basis: 'book', src: book('TDR', 40) },
    { what: 'The stable has a ladder to its loft, stalls for the horses, and big doors. Hay hangs on ropes and pulleys above.', basis: 'book', src: book('TDR', 40) }, ARINGILL,
    { what: 'Two storeys of stone under thatch, and where the yard lies.', basis: 'guess', why: 'The story goes straight on to the stable.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 32), m: Main = { w: 70, deep: 32, h: 21.5, storeys: 2, rise: 25, body: 'stone', skin: 'ashlar', roof: THATCH, cover: 'thatch' }, w = house(at, m);
    line(w, m, 'footing', 'stone', 0, SIDES, 1.5); rows(w, m, 'front', 7, (k, i) => !k && i === 3, 'shutters'); rows(w, m, 'back', 4, (k, i) => !k && i === 2, 'shutters'); for (const k of ['left', 'right'] as const) { rows(w, m, k, 2, undefined, 'shutters'); w[k].put('window-small', 'wood', 0, 30, 0.1); }
    entrance(w.front, 0, 'whitestone', 9.6); lamp(w.front, -4.8, 5.8); w.back.put('door', 'wood', 8.4, 0.4, 0.25); hang(w.front, 7, 10.2, [['good-gown', RED, 1.4], ['good-scales', 'metal', 1.1], ['good-face', 'wall', 1]], YELLOW); chimneys(at, m, [-0.4, 0.12, 0.4]);
    street(b, 102, 64); b.put('yard', YARD, 0, 0, -14, { size: [92, 0.1, 58], seen: 0 });
    const st = stable(b.from(0, 0, -54), 84, 32, 'boards', 'wood', true, [-0.25, 0.25]); // the one they sleep in
    st.front.put('hoist', 'wood', 0, 9.4, 0.2).put('barn-door', 'wood', 0, 11.3, 0.3, { size: [7.8, 7.5, undefined], shade: 0.9 });
    for (const s of [-1, 1]) yardWall(b, [s * 46, 20], [s * 46, -38], 'stone', 'ashlar', 8); b.put('well', 'stone', 24, 0, -8);
  },
};

const farm: Building = {
  id: 'grinwell-farm', name: 'The Grinwell farm', place: null, ground: [230, 210], sign: null,
  says: [
    { what: 'The home of the Grinwells and their nine children, a day’s walk before Arien. Rand and Mat work in the barn for their supper and a bed.', basis: 'book', src: book('EotW', 31) },
    { what: 'The barn has stalls, hay, and barrels and sacks of grain to shift.', basis: 'book', src: book('EotW', 31) },
    { what: 'After supper everybody sits round one fireplace. Else, the eldest, has a room of her own, it seems.', basis: 'book', src: book('EotW', 31) },
    { what: 'Brick, thatch, two added ends, and rooms in the roof.', basis: 'guess', why: 'Eleven people have to sleep somewhere. Farms along this road are of brick further east.' },
    { what: 'The yard, the washing on its line, the orchard and the fields.', basis: 'guess', why: 'Mistress Grinwell is about to do the laundry. The rest is what such a farm needs.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-34, 0, 44), m: Main = { w: 58, deep: 28, h: 11, storeys: 1, rise: 22.5, body: BRICK, skin: 'brick', roof: THATCH, cover: 'thatch' }, w = house(at, m);
    line(w, m, 'footing', 'stone', 0, SIDES, 1.5); rows(w, m, 'front', 5, (_, i) => i === 2, 'shutters'); rows(w, m, 'back', 5, (_, i) => i === 3, 'shutters');
    w.front.put('door', 'wood', 0, 0.8, 0.25, { shade: 1.25 }).put('steps', 'stone', 0, -0.3, 0.3).put('bench', 'wood', 9, 0, 1.5).put('bench', 'wood', -9, 0, 1.5); w.back.put('door', 'wood', 11, 0.4, 0.25);
    for (const x of [-19, -6.5, 6.5, 19]) dormer(at, x, 0.2, { ...m, up: m.h }, THATCH, 1, x % 2 ? 1 : -1, 0.8); chimneys(at, m, [0]); chimneys(at, m, [-0.42], false);
    for (const [x, deep, s] of [[-72, 22, 'left'], [6, 21, 'right']] as const) { const e = b.from(x, 0, 43), E: Main = { ...m, w: 20, deep, h: 9.6, rise: deep * 0.8 }, q = house(e, E); line(q, E, 'footing', 'stone', 0, SIDES, 1.3); for (const k of ['front', 'back'] as const) q[k].put('window', 'wood', 0, 3, 0.22); q[s].put('window', 'wood', 0, 3, 0.22).put('window-small', 'wood', 0, 15, 0.1); }
    vines(b, w.back, 30, 11, 0.6);
    const barn = b.from(64, 0, -8, Math.PI / 2), s = stable(barn, 78, 36, 'boards', 'wood', true, [-0.2, 0.2]); s.front.put('barn-door', 'wood', 0, 10.5, 0.3, { size: [7.8, 7.5, undefined], shade: 0.95 });
    for (const [u, z] of [[-3, 3], [-0.4, 3.4], [-1.7, 5.6], [2.4, 3]]) s.front.put('barrel', 'wood', u, 0, z); barn.from(0, 0, 26).put('yard-cart', 'wood', 24, 0, 0);
    b.put('yard', YARD, 10, 0, 8, { size: [96, 0.1, 74], seen: 0 }).put('well', 'stone', 4, 0, 14);
    for (const [x, t] of [[-62, 0], [-54.4, 0]]) b.put('laundry', 'sail', x, 0, 6, { turn: t });
    const fence = (ax: number, az: number, bx: number, bz: number) => b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).bays('fence', 'wood', Math.hypot(bx - ax, bz - az), 0);
    fence(-112, 84, -40, 84); fence(-26, 84, 112, 84); fence(-112, 84, -112, -100); fence(112, 84, 112, -100); fence(-112, -36, 30, -36); fence(-112, -100, 112, -100);
    b.put('box', LANE, 0, 0, 96, { size: [228, 0.1, 16], seen: 0 }).put('box', YARD, -33, 0, 74, { size: [9, 0.14, 30], seen: 0 });
    for (const [x, z, k] of [[-84, -66, 1], [-56, -78, 0.9], [-24, -62, 1.05]]) b.put('haystack', THATCH, x, 0, z, { size: [16 * k, 14 * k, 16 * k], turn: x, seen: 0, shade: 1.15 });
    for (let i = 0; i < 6; i++) { const t = b.between(13, 17), x = -100 + (i % 2) * 17, z = -20 + Math.floor(i / 2) * 18; b.put('trunk', 'trunk', x, 0, z, { size: [1.1, t * 0.5, 1.1], seen: 4 }).put('leafy-crown', 'leaf', x, t * 0.3, z, { size: [t, t * 0.8, t], turn: b.rng() * 6, seen: 0 }); }
    for (let i = 0; i < 8; i++) b.put('mound', 'leaf', -66 + i * 12, 0, -20, { size: [9, 1.6, 7], seen: 3, shade: b.between(0.9, 1.3) });
  },
};

const LOW = 5.4;
const bridge: Building = {
  id: 'carysford-bridge', name: 'The bridge at Carysford', place: 'carysford', ground: [120, 190], sign: null,
  says: [
    { what: 'The River Cary is no more than thirty paces wide here, black and slow at night. The ford that the town is named for was bridged long ago.', basis: 'book', src: book('EotW', 34) },
    { what: 'Weather has worn its stone abutments for hundreds of years, until they look like natural rock.', basis: 'book', src: book('EotW', 34) },
    { what: 'The deck is of heavy planks, hollowed by wheels. Some have come loose and make a noise when anybody walks on them.', basis: 'book', src: book('EotW', 34) },
    { what: 'Two trestles in the water.', basis: 'guess', why: 'Beams of that time could not reach over ninety feet without something below them.' },
    { what: 'The banks, and how wide the bridge is.', basis: 'guess', why: 'Merchants’ wagons cross it. No more is told.' },
  ],
  build(b) {
    const half = 39;
    b.put('wild-river', WATER, 0, 0, 0, { size: [118, 0.3, 92], seen: 0, shade: 0.78 });
    for (const t of [0, Math.PI]) {
      const s = b.from(0, 0, 0, t);
      s.put('terrace', GRASS, 0, 0, -75, { size: [119, LOW, 38], seen: 0 }); for (const x of [-45, 45]) s.put('terrace-bank', GRASS, x, 0, -48, { size: [29, LOW * 1.133, 16], seen: 0 }); for (const x of [-20.6, 20.6]) s.put('terrace-bank', GRASS, x, 0, -48, { size: [21.5, LOW * 1.133, 16], seen: 0, shade: 0.95 });
      s.put('terrace-abutment', 'stone', 0, -1.6, -half, { seen: 0, shade: 0.9 }).put('box', 'stone', 0, LOW, -58, { size: [18, 0.3, 10], seen: 0, shade: 0.8 }).put('box', LANE, 0, LOW, -76, { size: [17, 0.14, 36], seen: 0 });
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) s.put('fence', 'wood', x * 10.5, LOW, -62 - i * 8.9, { turn: Math.PI / 2 });
      s.put('trestle', 'wood', 0, -1.9, -13, { turn: Math.PI / 2, seen: 0, size: [undefined, 7.3, undefined] });
      for (const [x, z, k] of [[-46, -80, 26], [40, -84, 30]]) s.put('trunk', 'trunk', x, LOW, z, { size: [2.2, k * 0.5, 2.2], seen: 3 }).put('leafy-crown', 'leaf', x, LOW + k * 0.28, z, { size: [k * 0.8, k * 0.74, k * 0.8], turn: x, seen: 0 });
    }
    b.from(0, 0, 0, Math.PI / 2).bays('bridge-planks', 'wood', 2 * half + 1, 5.1, { seen: 0 });
  },
};
export const towns = [arien, boar, swan, royal, riverman, queen, farm, bridge];
