// Along the Caemlyn Road: Whitebridge, Four Kings, Market Sheran, the village before Carysford, and Kore Springs to the south.
import type { Building } from '../format';
import { book, chimneys, hang, house, roadInn, rows, SIZES, stable, unsigned, YARD, type Main } from './inns';
import { BRICK, DARK, GREEN, RED, SLATE, SLATED, THATCH, TILE, YELLOW } from './mats';
import { dormer, entrance, lamp, line, SIDES, vines } from './shell';

const queensMan: Building = {
  id: 'queens-man', name: 'The Queen’s Man', place: 'carysford', ground: [96, 150],
  sign: { what: 'A soldier of the Queen’s Guard holds his spear.', basis: 'guess', why: 'The book gives the name and the creaking bracket, and not the picture.' },
  says: [
    { what: 'The village, west of Carysford, is small and has this one inn, about the size of the Winespring Inn. Its sign hangs from a bracket in front.', basis: 'book', src: book('EotW', 33) },
    { what: 'Vines web the brick, and the roof is thatched.', basis: 'inferred', src: book('EotW', 33), why: 'The houses in rows round it are like this. The inn itself is not described.' },
    { what: 'A ladder goes up to the hayloft of the stable.', basis: 'book', src: book('EotW', 33) },
    SIZES,
  ],
  build(b) {
    const w = roadInn(b, { w: 68, deep: 30, storeys: 2, shows: [['guard-coat', RED, 1.4], ['guard-mail', 'metal', 0.9], ['face', 'wall']] });
    for (const k of ['left', 'right'] as const) vines(b, w[k], 30, 15, 0.95); vines(b, w.back, 68, 13, 0.4);
    for (const s of [-1, 1]) w.front.put('creeper', 'leaf', s * 31, 0, 0.1, { size: [5.6, 15.5, undefined] });
    w.front.put('hitchrail', 'wood', 22, 0, 9).put('barrel', 'wood', -4.5, 0, 1.7);
    vines(b, stable(b.from(0, 0, -50), 62, 24, 'brick', BRICK, true).left, 24, 11, 0.9);
    b.put('well', 'stone', 28, 0, -14);
  },
};
const justice: Building = {
  id: 'good-queens-justice', name: 'The Good Queen’s Justice', place: 'kore-springs', ground: [100, 150],
  sign: { what: 'The name is carved on a board over the door.', basis: 'book', src: book('TFoH', 1) },
  says: [
    { what: 'It is red brick and thatch, like every building on the street.', basis: 'book', src: book('TFoH', 1) },
    { what: 'Two storeys, which makes it the tallest and largest building in Kore Springs.', basis: 'book', src: book('TFoH', 1) },
    { what: 'Saddled horses are hitched in front.', basis: 'book', src: book('TFoH', 1) },
    { what: 'The common room has a long brick fireplace, and serves as the court when the lord sits in judgement.', basis: 'book', src: book('TFoH', 1) },
    { what: 'The broad chimney on the end wall belongs to that fireplace.', basis: 'guess', why: 'A long hearth needs a broad stack. Where it stands is not told.' },
    SIZES,
  ],
  build(b) {
    const w = roadInn(b, { w: 76, deep: 32, storeys: 2, shows: [['letters', 'metal', 1.1]], board: 'wood' });
    for (const x of [-22, -12, 14, 24]) w.front.put('hitchrail', 'wood', x, 0, 10);
    b.from(-38, 0, 26, Math.PI / 2).put('block', BRICK, 0, 0, 1.6, { size: [12, 21, 3.4], seen: 0 }).put('chimney-stack', BRICK, 0, 20, 1.6, { size: [7.6, 25, undefined], seen: 0 });
    const shed = stable(b.from(4, 0, -50), 70, 24, 'boards', 'wood', true); shed.left.put('firewood', 'wood', 0, 0, 0.5);
    b.put('well', 'stone', -26, 0, -12);
  },
};
const goose: Building = {
  id: 'goose-and-crown', name: 'The Goose and Crown', place: 'caemlyn', ground: [92, 150],
  sign: { what: 'A goose wears a crown.', basis: 'guess', why: 'The sign creaks in the book. Its picture is not told.' },
  says: [
    { what: 'This is the last village before Caemlyn, and the inn’s windows throw a pool of light into the dark street.', basis: 'book', src: book('EotW', 34, ['EotW', 35]) },
    { what: 'The inn is brick under thatch.', basis: 'inferred', src: book('EotW', 33), why: 'The villages of that stretch are brick and thatch.' },
    SIZES,
  ],
  build(b) {
    const w = roadInn(b, { w: 60, deep: 30, storeys: 2, shows: [['goose', 'whitestone', 1.05], ['goose-gold', 'metal', 1]], board: GREEN });
    for (const [side, xs] of [[w.front, [-23, -11.5, 11.5, 23]], [w.left, [-7.2, 7.2]], [w.right, [-7.2, 7.2]]] as const) for (const x of xs) for (const y of [3.1, 13.7]) side.put('box', 'glow', x, y + 0.5, 0.33, { size: [2.5, 3.8, 0.06], shade: 0.9, seen: 2.5 });
    lamp(w.front, 4.2, 6); vines(b, w.right, 30, 15, 0.9);
    stable(b.from(0, 0, -50), 58, 24, 'brick', BRICK, true); b.put('well', 'stone', 26, 0, -14);
  },
};

const cartman: Building = {
  id: 'dancing-cartman', name: 'The Dancing Cartman', place: 'four-kings', ground: [120, 160],
  sign: unsigned('A carter in a wide hat, dancing with his whip in the air.'),
  says: [
    { what: 'Someone once painted it yellow with bright red and sharp green. Now it is cracked and peeling.', basis: 'book', src: book('EotW', 32) },
    { what: 'A stableyard behind, where two black-lacquered coaches stand under the rain on the night of the story.', basis: 'book', src: book('EotW', 32) },
    { what: 'One window of the storeroom is barred with iron. Lightning tears out the wall that holds it.', basis: 'book', src: book('EotW', 32) },
    { what: 'Boards under the paint, two storeys, and heavy shutters.', basis: 'inferred', src: book('EotW', 32), why: 'The houses of Four Kings are drab weathered boards with heavy shutters, and rooms upstairs are spoken of at the inns there.' },
    { what: 'The roof is tiled.', basis: 'guess', why: 'No roof in the town is described.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, 34), m: Main = { w: 72, deep: 34, h: 21, storeys: 2, rise: 18, body: YELLOW, skin: 'boards', roof: TILE, cover: 'tiles', tone: 1.25 }, w = house(at, m);
    const X = [-29, -17.5, -6, 6, 17.5, 29];
    for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? m.w : m.deep; for (const y of [0.2, 10.4, 20]) w[k].bays('band', y === 10.4 ? GREEN : RED, wide + 0.4, y, { shade: y === 10.4 ? 0.95 : 1.5 }); for (const s of [-1, 1]) w[k].put('box', GREEN, s * (wide / 2 - 0.4), 0, 0.2, { size: [0.9, 20, 0.5], seen: 0, shade: 0.95 }); for (const y of [1.2, 11]) for (let i = 0; i < Math.round(wide / 9); i++) if (b.rng() < 0.75) w[k].put('peel', 'wood', ((i + 0.5) / Math.round(wide / 9) - 0.5) * wide, y, 0, { size: [b.between(7, 9), undefined, undefined], shade: b.between(1.1, 1.7) }); }
    for (const [side, door] of [[w.front, 2], [w.back, 3]] as const) X.forEach((x, i) => { for (const k of [0, 1]) if (k || i !== door) side.put('window', i % 2 ? RED : GREEN, x, k * 10.5 + 3, 0.25, { shade: i % 2 ? 1.4 : 0.9 }); });
    for (const k of ['left', 'right'] as const) for (const x of [-9, 9]) w[k].put('window', GREEN, x, 13.5, 0.25, { shade: 0.9 });
    w.front.put('door', RED, X[2], 0.7, 0.3, { size: [5.2, 8.4, undefined], shade: 1.4 }).put('steps', 'stone', X[2], -0.3, 0.4, { size: [6.2, 1.1, undefined] }); w.back.put('door', 'wood', X[3], 0.4, 0.3);
    lamp(w.front, X[2] - 4.4, 6); hang(w.front, 0, 10.9, [['carter', 'wood', 1.1], ['whip', DARK, 1], ['face', 'wall', 1]], YELLOW);
    chimneys(at, m, [-0.4, 0.3], false);
    w.front.put('hitchrail', 'wood', 16, 0, 9).put('hitchrail', 'wood', 27, 0, 9).put('bench', 'wood', 12, 0, 1.6).put('barrel', 'wood', -12, 0, 1.8).put('barrel', 'wood', -29, 0, 2);
    // The storeroom, a lean building against the back.
    const S: Main = { w: 20, deep: 21, h: 9.5, storeys: 1, rise: 11.6, body: YELLOW, skin: 'boards', roof: TILE, cover: 'tiles', tone: 1.15 }, store = b.from(-25, 0, 8, Math.PI / 2), sw = house(store, S);
    sw.front.put('window-small', 'wood', 0, 4, 0.25).put('bars', DARK, 0, 4, 0.5); for (const x of [-6, 5]) sw.front.put('peel', 'wood', x, 0.3, 0, { size: [7, 8, undefined], shade: 1.4 });
    b.put('yard', YARD, 4, 0, -24, { size: [104, 0.1, 72], seen: 0 }).put('yard', YARD, 0, 0, 62, { size: [84, 0.1, 22], seen: 0 });
    stable(b.from(2, 0, -62), 88, 26, 'boards', 'wood', false, [-0.33, 0, 0.33]);
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) if (s < 0 || i < 9) b.from(s * 55, 0, -70 + i * 9, Math.PI / 2).put('fence', 'wood', 0, 0, 0);
    b.put('trough', 'stone', 34, 0, 8);
  },
};

const sheran: Building = {
  id: 'market-sheran-inn', name: 'The inn at Market Sheran', place: 'market-sheran', ground: [140, 120],
  sign: { what: 'The market stall is under a striped cloth.', basis: 'guess', why: 'Neither the inn’s name nor its sign is told.' },
  says: [
    { what: 'The house sprawls, all on one floor. Someone added a group of rooms now and then, and nobody had a plan.', basis: 'book', src: book('EotW', 33) },
    { what: 'It is brick under thatch.', basis: 'inferred', src: book('EotW', 33), why: 'The next village, very much like this one, is brick with thatched roofs.' },
    { what: 'Each bunch of rooms has its own roof, brick or boards, and its own chimney.', basis: 'guess', why: 'It shows that they were built at different times.' },
    SIZES,
  ],
  build(b) {
    const wing = (x: number, z: number, turn: number, w: number, deep: number, boards: boolean, door: number | null, high = 10) => {
      const at = b.from(x, 0, z, turn), m: Main = { w, deep, h: high, storeys: 1, rise: deep * 0.8, body: boards ? 'wood' : BRICK, skin: boards ? 'boards' : 'brick', roof: THATCH, cover: 'thatch' }, s = house(at, m), n = Math.max(2, Math.round(w / 11));
      line(s, m, 'footing', 'stone', 0, SIDES, 1.4);
      for (const k of ['front', 'back'] as const) for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * w * 0.94; if (k === 'front' && i === door) s.front.put('door', 'wood', u, 0.7, 0.25, { shade: 1.15 }).put('steps', 'stone', u, -0.4, 0.3); else s[k].put('window', 'wood', u, 3, 0.22, { size: [5.6, 4.6, undefined] }); }
      for (const k of ['left', 'right'] as const) s[k].put('window-small', 'wood', 0, high + deep * 0.2, 0.08);
      chimneys(at, m, [b.pick([-0.3, 0.3])], false);
      return s;
    };
    const main = wing(0, 24, 0, 62, 28, false, 2, 11);
    wing(-42, 12, Math.PI / 2, 34, 20, true, null); wing(40, 16, -Math.PI / 2, 40, 22, false, 1, 9.5); wing(-10, -8, 0.06, 36, 22, false, null, 9.4); wing(22, -24, -0.1, 30, 18, true, 0, 9); wing(-38, -26, 0.16, 26, 18, true, 1, 9);
    hang(main.front, 7, 7.4, [['stall-sign', 'wood', 1.1], ['stripes', RED, 1.4]]);
    lamp(main.front, 4, 6); for (const x of [-22, 18]) main.front.put('bench', 'wood', x, 0, 1.6); vines(b, main.back, 62, 10, 0.3); vines(b, main.front, 20, 9, 0.5);
    b.put('yard', YARD, 0, 0, 48, { size: [96, 0.1, 20], seen: 0 }).put('yard', YARD, -2, 0, -42, { size: [80, 0.1, 30], seen: 0 }).put('well', 'stone', 0, 0, -46);
  },
};

const wayfarers: Building = {
  id: 'wayfarers-rest', name: 'The Wayfarers’ Rest', place: 'whitebridge', ground: [84, 76],
  sign: { what: 'On one side a man strides along under his bundle, and on the other the same man lies asleep on a pillow.', basis: 'book', src: book('EotW', 26) },
  says: [
    { what: 'It is on the great paved square where the White Bridge comes down, among shops, inns and tall red brick houses.', basis: 'book', src: book('EotW', 26) },
    { what: 'Inside, a wall as high as a man’s shoulder parts the common room from front to back, with a fireplace on each side.', basis: 'book', src: book('EotW', 26) },
    { what: 'The inn is brick, and an alley runs along its side. Windows flank the fireplace on that wall.', basis: 'book', src: book('EotW', 26) },
    { what: 'The brick is red.', basis: 'inferred', src: book('EotW', 26), why: 'The houses round the square are.' },
    { what: 'A broad chimney rises over each of those fireplaces, one at either end.', basis: 'inferred', src: book('EotW', 26), why: 'One is on the wall to the alley, so the other is likely across from it.' },
    { what: 'Slate roof, dormers, three storeys.', basis: 'guess', why: 'None of these is told. Three storeys suits the tall houses next to it.' },
    SIZES,
  ],
  build(b) {
    const m: Main = { w: 64, deep: 38, h: 33, storeys: 3, rise: 21, body: BRICK, skin: 'brick', trim: 'whitestone', roof: SLATE, cover: 'slates' }, w = house(b, m);
    rows(w, m, 'front', 7, (k, i) => !k && i === 3); rows(w, m, 'back', 4, (k, i) => !k && i === 1, 'plain'); rows(w, m, 'left', 2); rows(w, m, 'right', 2);
    entrance(w.front, 0, 'whitestone', 10.8); for (const s of [-1, 1]) lamp(w.front, s * 5, 5.8); w.back.put('door', 'wood', -7.7, 0.4, 0.25);
    for (const x of [-21, -7, 7, 21]) dormer(b, x, 0.24, { ...m, up: m.h }, SLATE, SLATED);
    chimneys(b, m, [-0.45, 0.45]);
    // Two pictures, so not the usual sign with one on both sides.
    const x = 7.2, y = 11; w.front.put('sign', 'whitestone', x, y, 0, { shade: 0.95 }).put('sign-arm', DARK, x, y, 0);
    const a = w.front.from(x + 0.07, y + 0.6, 2.6, -Math.PI / 2), z = w.front.from(x - 0.07, y + 0.6, 2.6, Math.PI / 2);
    a.put('walker', 'wood', 0, 0, 0, { seen: 3 }).put('walker-pack', RED, 0, 0, 0, { seen: 3, shade: 1.5 }); z.put('sleeper', 'wood', 0, 0, 0, { seen: 3 }).put('pillow', 'wall', 0, 0, 0, { seen: 3, shade: 0.9 });
    for (const s of [-18, 18]) w.front.put('bench', 'wood', s, 0, 1.8); for (const s of [27, 29.5]) w.front.put('barrel', 'wood', s, 0, 2);
    w.back.put('firewood', 'wood', 16, 0, 0.5, { size: [11, 5.5, undefined] });
  },
};
const merchant: Building = {
  id: 'whitebridge-merchant-house', name: 'A merchant’s house in Whitebridge', place: 'whitebridge', ground: [64, 72],
  sign: { what: 'The board gives the merchant’s name, the same as on the coaches at the dock.', basis: 'book', src: book('EotW', 26) },
  says: [
    { what: 'This tall red brick house is on the square, with a sign out front.', basis: 'book', src: book('EotW', 26) },
    { what: 'Large windows light a counting room below. There are rooms above it, and goods are hoisted into the loft.', basis: 'guess', why: 'Only the brick, the height and the sign are told. Merchants often lived over their business.' },
    SIZES,
  ],
  build(b) {
    const m: Main = { w: 42, deep: 40, h: 34, storeys: 3, rise: 24, body: BRICK, skin: 'brick', trim: 'whitestone', roof: TILE, cover: 'tiles' }, w = house(b, m);
    rows(w, m, 'front', 5, (k, i) => (!k && i === 2) || (k === 1 && i === 2)); rows(w, m, 'back', 3, (k, i) => !k && i === 1, 'plain');
    entrance(w.front, 0, 'whitestone', 11, 1.2); w.front.put('oriel', 'wood', 0, 11.3, 0.15, { shade: 1.25 }); w.back.put('barn-door', 'wood', 0, 0, 0.25, { size: [8.4, 9, undefined] });
    // A gable over the back door, with a hoist.
    b.from(0, 0, -11.5, Math.PI / 2).roof('tiles', TILE, { w: 18, deep: 21, rise: 12, up: m.h + 6, shade: 1.55 }); b.put('box', BRICK, 0, m.h - 1, -11.6, { size: [18, 7, 17.4], seen: 0 }); w.back.from(0, 0, 0.35).put('gable-wall', BRICK, 0, m.h + 6, 0, { size: [18, 12, 1], seen: 0 }).put('hoist', 'wood', 0, m.h - 0.5, 0.1);
    for (const s of [-1, 1]) lamp(w.front, s * 5, 5.8); hang(w.front, 7, 11.2, [['letters', 'metal', 1.1]], 'wood'); for (const x of [-10, 10]) dormer(b, x, 0.22, { ...m, up: m.h }, TILE, 1.55);
    chimneys(b, m, [-0.41, 0.41]);
  },
};
export const road = [queensMan, justice, goose, cartman, sheran, wayfarers, merchant];
