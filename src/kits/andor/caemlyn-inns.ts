// The inns of Caemlyn that the story goes to.
import { Biome } from '../../contracts';
import type { Building } from '../format';
import { book, chimneys, coachGate, hang, house, rows, SIZES, stable, unsigned, yardWall, YARD, type Main } from './inns';
import { BRICK, DARK, RED, TILE } from './mats';
import { dormer, entrance, lamp, vines } from './shell';

const GALLERIED = { work: 'The George Inn, Southwark: list entry 1378357', author: 'Historic England', url: 'https://historicengland.org.uk/listing/the-list/list-entry/1378357', note: 'A coaching inn round a yard, three storeys with dormers, brick and timber under tile, with two tiers of open galleries along the upper floors.' };
const TONE = 1.55;

const queens: Building = {
  id: 'queens-blessing', name: 'The Queen’s Blessing', place: 'caemlyn', ground: [150, 200],
  sign: { what: 'A man kneeling before a queen with red-gold hair and a crown of golden roses, her hand on his head.', basis: 'book', src: book('EotW', 35, ['TDR', 45]) },
  says: [
    { what: 'A broad stone building of three storeys under red roof tiles, with tall windows right up to the eaves.', basis: 'book', src: book('EotW', 35, ['TDR', 45]) },
    { what: 'The room that Rand and Mat share is in the attic, with a dormer window in its slanting wall.', basis: 'book', src: book('EotW', 36) },
    { what: 'The stableyard is round the back, reached from the kitchen. A hidden door there leads out to a narrow dirt run between tall blank walls.', basis: 'book', src: book('EotW', 44, ['TDR', 45]) },
    { what: 'It has a large common room and a library.', basis: 'book', src: book('EotW', 36, ['EotW', 42]) },
    { what: 'The library is the low wing beside the yard, with the tallest windows.', basis: 'guess', why: 'The books never say where in the house it lies. Readers want light and quiet.' },
    { what: 'Open galleries along the back lead to the guest rooms.', basis: 'history', read: [GALLERIED], why: 'Inns round a yard were often built so, and this one is large and has its yard behind.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 58), m: Main = { w: 88, deep: 40, h: 34, storeys: 3, rise: 21, body: 'stone', skin: 'ashlar', trim: 'whitestone', roof: TILE, cover: 'tiles' }, w = house(at, m), N = 9;
    const out = (k: number, i: number) => k === 1 && (i === 1 || i === 7); // two rooms with windows that hang over the street
    rows(w, m, 'front', N, (k, i) => (!k && i === 4) || out(k, i));
    for (const i of [1, 7]) w.front.put('oriel', 'wood', ((i + 0.5) / N - 0.5) * m.w * 0.96, 10.7, 0.15, { size: [7.9, 12, undefined], shade: 1.2 });
    for (const x of [-22, -12.5, 14, 23]) w.front.put('bench', 'wood', x, 0, 1.9, { size: [6.5, undefined, undefined] });
    for (const x of [-41, 39.5, 41.8]) w.front.put('barrel', 'wood', x, 0, 2.3);
    b.put('yard', YARD, 0, 0, 86, { size: [92, 0.1, 22], seen: 0 });
    for (const k of ['left', 'right'] as const) rows(w, m, k, 3);
    entrance(w.front, 0, 'whitestone', 11.2, 1.25);
    for (const s of [-1, 1]) lamp(w.front, s * 5, 6);
    hang(w.front, 7.4, 11.2, [['queen-gown', RED, 1.35], ['queen-hair', 'metal', 1.05], ['two-faces', 'wall'], ['kneeler', DARK, 1.15]]);
    for (const x of [-32, -16, 0, 16, 32]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, TONE);
    for (const x of [-28, 28]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, TONE, -1);
    for (const k of ['left', 'right'] as const) w[k].put('window-tall', 'wood', 0, m.h + 3, 0.22);
    chimneys(at, m, [-0.43, -0.12, 0.12, 0.43]);

    // Behind: two tiers of galleries on posts, and the kitchen below.
    const back = w.back, floor = m.h / 3;
    for (const k of [1, 2]) for (let i = 0; i < 6; i++) { const x = -30 + i * 10.2; back.put('gallery', 'wood', x, k * floor, 0.2, { size: [10.2, floor, undefined], seen: 0 }); if (i % 2) back.put('door', 'wood', x, k * floor, 0.24, { size: [3.9, 7.2, undefined], shade: 1.1 }); else back.put('window-tall', 'wood', x, k * floor + 2.2, 0.22); }
    for (let i = 0; i <= 6; i++) back.put('box', 'wood', -35 + i * 10.2, 0, 5.5, { size: [0.8, floor - 0.8, 0.8], seen: 2, shade: 0.9 });
    back.put('door', 'wood', -8, 0.4, 0.25, { size: [5, 7.8, undefined], shade: 1.2 }).put('steps', 'stone', -8, -0.5, 0.3);
    for (const x of [-32, -20, 4, 16, 27]) back.put('window-tall', 'wood', x, 2.8, 0.22);
    for (const x of [-26, -23.5]) back.put('barrel', 'wood', x, 0, 2.2);
    back.put('firewood', 'wood', 10, 0, 0.5, { size: [8, 3.6, undefined] });

    // The library, along one side of the yard.
    const L: Main = { w: 44, deep: 24, h: 15, storeys: 1, rise: 12.5, body: 'stone', skin: 'ashlar', trim: 'whitestone', roof: TILE, cover: 'tiles' }, lib = b.from(-54, 0, 15, -Math.PI / 2), lw = house(lib, L);
    for (let i = 0; i < 5; i++) { const x = -17 + i * 8.5; lw.back.put('surround', 'whitestone', x, 2.4, 0.15, { size: [5.6, 10.6, undefined] }).put('casement', 'wood', x, 3.3, 0.22, { size: [3.66, 7.9, undefined] }); if (i !== 2) lw.front.put('surround', 'whitestone', x, 2.4, 0.15, { size: [5.6, 10.6, undefined] }).put('casement', 'wood', x, 3.3, 0.22, { size: [3.66, 7.9, undefined] }); }
    lw.front.put('door', 'wood', 0, 0.4, 0.25);
    chimneys(lib, L, [0.3]);

    // The yard: a wall with a way in for horses, the stable across it, and the run behind.
    yardWall(b, [66, 78], [66, -68], 'stone', 'ashlar'); coachGate(b, 55, 70, 'stone', 'ashlar', 'whitestone');
    yardWall(b, [-66, -7], [-66, -68], 'stone', 'ashlar');
    yardWall(b, [-66, -88], [66, -88], 'stone', 'ashlar', 15);
    b.put('yard', YARD, 3, 0, -4, { size: [118, 0.1, 84], seen: 0 }).put('strip', YARD, 0, 0, -80, { size: [134, 0.14, 13], seen: 0 });
    const st = stable(b.from(0, 0, -56), 104, 27, 'ashlar', 'stone', false, [-0.3, 0, 0.3]);
    st.back.put('door', 'wood', 40, 0, 0.2, { size: [4.4, 7.4, undefined], shade: 0.8 }); // to the run
    b.put('well', 'stone', 34, 0, 8);
  },
};

const crown: Building = {
  id: 'crown-of-roses', name: 'The Crown of Roses', place: 'caemlyn', ground: [170, 190],
  sign: unsigned('A golden crown woven from roses.'),
  says: [
    { what: 'Three storeys of finely dressed white stone.', basis: 'book', src: book('LoC', 43) },
    { what: 'Called the finest inn of the New City. Country nobles without a house in Caemlyn stay here.', basis: 'book', src: book('LoC', 41, ['LoC', 43]) },
    { what: 'Coaches set down in its stableyard, where the men wear vests worked with roses.', basis: 'book', src: book('LoC', 43) },
    { what: 'Balconies, a front that steps forward in the middle, and red tiles.', basis: 'guess', why: 'The best inn of the city should look it, and red tile fills the New City.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-16, 0, 48), m: Main = { w: 104, deep: 42, h: 37.5, storeys: 3, rise: 21, body: 'whitestone', skin: 'ashlar', trim: 'whitestone', roof: TILE, cover: 'tiles' }, w = house(at, m), floor = m.h / 3;
    rows(w, m, 'front', 11, (_, i) => i > 3 && i < 7); rows(w, m, 'back', 7, (k, i) => !k && i === 5, 'plain');
    for (const k of ['left', 'right'] as const) { rows(w, m, k, 3); w[k].put('window-tall', 'wood', 0, m.h + 3, 0.22); }
    // The middle steps forward under a gable of its own.
    const f = at.from(0, 0, 21), F: Main = { ...m, w: 28, deep: 12 }, fw = f.walls(F.w, F.deep);
    f.put('body', 'whitestone', 0, 0, 0, { size: [F.w, m.h, F.deep], seen: 0 });
    f.from(0, 0, -9, Math.PI / 2).roof('tiles', TILE, { w: 32, deep: F.w, rise: 14.5, up: m.h, shade: TONE }).gables('whitestone', { w: 32, deep: F.w, rise: 14.5, up: m.h });
    fw.front.bays('ashlar-high', 'whitestone', F.w, 0, { size: [undefined, m.h / 2, undefined], seen: 0 }); fw.front.bays('ashlar-high', 'whitestone', F.w, m.h / 2, { size: [undefined, m.h / 2, undefined], seen: 0 });
    for (const s of [-1, 1]) for (const r of [0, 1, 2]) fw.front.put('quoins', 'whitestone', s * 12.8, r * 12.5, 0.1, { size: [undefined, 12.5, undefined], shade: 1.05 });
    for (const k of [1, 2]) fw.front.bays('band', 'whitestone', F.w + 0.6, k * floor + 0.2); for (const k of ['front', 'left', 'right'] as const) fw[k].bays('cornice', 'whitestone', k === 'front' ? F.w + 1 : F.deep, m.h - 2, { seen: 0 });
    entrance(fw.front, 0, 'whitestone', 12, 1.3);
    for (const k of [1, 2]) for (const x of [-9, 0, 9]) fw.front.put('surround', 'whitestone', x, k * floor + 1.4, 0.15, { size: [5.2, 9, undefined] }).put('casement', 'wood', x, k * floor + 2.1, 0.22, { size: [3.4, 6.7, undefined] });
    for (const x of [-9, 9]) fw.front.put('surround', 'whitestone', x, 2.4, 0.15, { size: [5.2, 8.6, undefined] }).put('casement', 'wood', x, 3.1, 0.22, { size: [3.4, 6.4, undefined] });
    fw.front.put('balcony', DARK, 0, floor, 0.15, { size: [11.5, 3.9, 4] }); for (const x of [-9, 9]) fw.front.put('balcony', DARK, x, 2 * floor, 0.15, { size: [7, 3.7, 3] });
    fw.front.put('window-tall', 'wood', 0, m.h + 2.6, 0.22);
    for (const s of [-1, 1]) lamp(fw.front, s * 5.2, 6);
    hang(fw.front, 12.6, 12.6, [['rose-stems', 'metal', 1.05], ['roses', RED, 1.5]]);
    for (const x of [-42, -28, 28, 42]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, TONE);
    for (const x of [-36, -12, 12, 36]) dormer(at, x, 0.24, { ...m, up: m.h }, TILE, TONE, -1);
    chimneys(at, m, [-0.45, -0.2, 0.2, 0.45]);
    w.back.put('door', 'wood', -m.w * 0.96 * (0.5 - 1.5 / 7) * -1, 0.4, 0.25, { size: [5, 8, undefined], shade: 1.2 });
    // The stableyard, with the gate for coaches beside the house.
    coachGate(b, 51, 60, 'whitestone', 'ashlar', 'whitestone'); yardWall(b, [60, 60], [60, -84], 'whitestone', 'ashlar'); yardWall(b, [-67, 28], [-67, -84], 'whitestone', 'ashlar'); yardWall(b, [-67, -84], [60, -84], 'whitestone', 'ashlar');
    yardWall(b, [36, 60], [42, 60], 'whitestone', 'ashlar', 11);
    b.put('yard', YARD, -3, 0, -22, { size: [120, 0.1, 86], seen: 0 });
    stable(b.from(-4, 0, -66), 108, 28, 'ashlar', 'whitestone', false, [-0.36, -0.12, 0.12, 0.36]);
    b.put('well', 'whitestone', -44, 0, -12);
  },
};

const hound: Building = {
  id: 'culains-hound', name: 'Culain’s Hound', place: 'caemlyn', ground: [84, 76],
  sign: unsigned('A great hound standing guard.'),
  says: [
    { what: 'Three storeys of stone with a red tile roof.', basis: 'book', src: book('LoC', 10) },
    { what: 'It stands on a twisting side street toward the western end of the city.', basis: 'book', src: book('LoC', 10) },
    { what: 'An upper window built out over the door, dormers, and a walled side yard.', basis: 'guess', why: 'It sets it apart from its neighbours on a narrow street. The street side is plain enough for the quarter.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-8, 0, 8), m: Main = { w: 56, deep: 36, h: 33, storeys: 3, rise: 20, body: 'stone', skin: 'ashlar', trim: 'stone', roof: TILE, cover: 'tiles' }, w = house(at, m);
    rows(w, m, 'front', 6, (k, i) => (!k && i === 1) || (k === 1 && i === 3)); rows(w, m, 'back', 4, (k, i) => !k && i === 2, 'plain'); rows(w, m, 'right', 2); w.left.put('window-small', 'wood', 0, m.h + 5, 0.1);
    const x = (1.5 / 6 - 0.5) * 56 * 0.96;
    entrance(w.front, x, 'whitestone', 10.8); lamp(w.front, x - 5, 5.8); w.front.put('oriel', 'wood', (3.5 / 6 - 0.5) * 56 * 0.96, 10.6, 0.15, { shade: 1.2 });
    hang(w.front, x + 5.6, 11, [['hound', DARK, 1]]);
    for (const d of [-17, 0, 17]) dormer(at, d, 0.24, { ...m, up: m.h }, TILE, TONE);
    chimneys(at, m, [-0.42, 0.42]); w.back.put('door', 'wood', -6.7, 0.4, 0.25);
    w.front.put('barrel', 'wood', 24, 0, 2).put('bench', 'wood', 10, 0, 1.8);
    yardWall(b, [20, 20], [25, 20], 'stone', 'ashlar'); yardWall(b, [36, 20], [40, 20], 'stone', 'ashlar'); yardWall(b, [40, 20], [40, -34], 'stone', 'ashlar'); yardWall(b, [40, -34], [-36, -34], 'stone', 'ashlar'); yardWall(b, [-36, -34], [-36, -10], 'stone', 'ashlar');
    b.from(30.5, 0, 20).put('barn-door', 'wood', 0, 0, -0.3, { size: [11, 10, undefined] });
    b.put('yard', YARD, 6, 0, -14, { size: [64, 0.1, 40], seen: 0 }).put('barrel', 'wood', 34, 0, -28).put('firewood', 'wood', 0, 0, -32.5);
  },
};

/** Two streets' worth of middling brick inns. */
const brick = (id: string, name: string, size: Pick<Main, 'w' | 'deep' | 'storeys' | 'rise'>, sign: Building['sign'], shows: Parameters<typeof hang>[3], says: Building['says'], board: Parameters<typeof hang>[4] = 'whitestone', dark = false): Building => ({
  id, name, place: 'caemlyn', ground: [size.w + 16, size.deep + 28], sign, says: [...says, SIZES],
  build(b) {
    const m: Main = { ...size, h: size.storeys * 11, body: BRICK, skin: 'brick', trim: 'whitestone', roof: TILE, cover: 'tiles' }, w = house(b, m), n = Math.round(m.w / 9.5), d = Math.floor(n / 2), X = (i: number) => ((i + 0.5) / n - 0.5) * m.w * 0.96;
    rows(w, m, 'front', n, (k, i) => (!k && i === d) || (k === 1 && i === d)); rows(w, m, 'back', 3, (k, i) => !k && i === 1, 'plain');
    if (dark) for (let k = 0; k < m.storeys; k++) for (let i = 0; i < n; i++) if ((k || i !== d) && !(k === 1 && i === d)) w.front.put('box', DARK, X(i), k * 11 + 3, 0.28, { size: [2.9, 5.6, 0.1], shade: 0.95, seen: 3 }); // what years of smoke have left on the glass
    entrance(w.front, X(d), 'whitestone', 10.8); lamp(w.front, X(d) - 5, 5.8); w.back.put('door', 'wood', 0, 0.4, 0.25);
    w.front.put('oriel', 'wood', X(d), 10.9, 0.12, { size: [7.4, 11, undefined], shade: 1.2 });
    hang(w.front, X(d) + 5.2, 11.4, shows, board);
    for (const x of n > 5 ? [-0.3, 0, 0.3] : [-0.25, 0.25]) dormer(b, x * m.w, 0.22, { ...m, up: m.h }, TILE, TONE);
    chimneys(b, m, [-0.42, 0.42]); for (const s of [-1, 1]) w.front.put('bench', 'wood', s * m.w * 0.33, 0, 1.7);
    vines(b, w.back, m.w, 14, 0.4);
  },
});
const apples = brick('two-apples', 'The Two Apples', { w: 52, deep: 34, storeys: 2, rise: 25 }, { what: 'Two apples, one whole and bright red, one eaten down to a white core.', basis: 'book', src: book('ToM', 8) },
  [['apple', RED, 1.6], ['core', 'whitestone', 1.05], ['stalks', 'wood', 0.8]], [{ what: 'A steep roof and a brick front, in one of the better parts of the west of the city.', basis: 'book', src: book('ToM', 8) }, { what: 'Two storeys, an upper window built out over the door, and dormers.', basis: 'guess', why: 'Only its front and roof are told.' }], `leaf|${Biome.Grassland}`);
const wheel = brick('dusty-wheel', 'The Dusty Wheel', { w: 62, deep: 36, storeys: 3, rise: 20 }, { what: 'A wagon wheel, much weathered.', basis: 'book', src: book('ToM', 31) },
  [['wheel', 'wood', 1.1]], [{ what: 'Its good glass is dark with dirt and smoke, because by custom nobody washes it.', basis: 'book', src: book('ToM', 31) }, { what: 'Brick, three storeys and a tiled roof.', basis: 'guess', why: 'The outside is not described. Most of the quarter is brick and tile.' }], 'wall', true);
const throng = brick('happy-throng', 'The Happy Throng', { w: 48, deep: 34, storeys: 2, rise: 19 }, { what: 'Carved faces in odd hats, smiling far too widely.', basis: 'book', src: book('ToM', 47) },
  [['grins', 'wall', 1], ['grin-lines', DARK, 0.8], ['hats', RED, 1.4]], [{ what: 'The sign hangs just outside the window of a private dining room.', basis: 'book', src: book('ToM', 47) }, { what: 'Brick, two storeys and a tiled roof.', basis: 'guess', why: 'The outside is not described.' }], 'wood');

export const caemlynInns = [queens, crown, hound, apples, wheel, throng];
