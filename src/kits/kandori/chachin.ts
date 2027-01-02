// Chachin: a respectable inn, three on a street that is not, and a bank tiled in gold.
import type { Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { along, book, chimneys, corners, dormer, frieze, hang, house, LAMPS, lamps, line, rows, SIZES, spot, stable, TILES, unsigned, wagon, yardGate, yardWall, type Main, type Shows } from './build';
import { BLUE, CREAM, DARK, GOLD, GREEN, GROUND, LANE, LEAFY, PAVING, RED, ROSE, SEA, STEEL, tone, WHITE, YELLOW } from './stuffs';

const eveningStar: Building = {
  id: 'evening-star', name: 'The Evening Star', place: 'chachin', ground: [150, 150],
  sign: unsigned('One white star over a dark hill.'),
  says: [
    { what: 'This most respectable inn, three sprawling storeys of stone, is for merchants of middling rank. Women who want no noise and no rough company like it best.', basis: 'book', src: book('NS', 23) },
    { what: 'In the common room, two very large men lean on blue columns and watch the front door.', basis: 'book', src: book('NS', 23) },
    { what: 'A small strongroom keeps the merchants’ coin, and men sleep over the stable.', basis: 'book', src: book('NS', 24) },
    { what: 'Ailene Tolvina keeps it.', basis: 'book', src: book('NS', 24) },
    LAMPS,
    { what: 'There are blue columns outside as well, along a porch.', basis: 'guess', why: 'So that one sees from the street what the book sees inside.' },
    { what: 'Blue tile covers the roof, and two wings make an L round the yard.', basis: 'guess', why: 'The book says only that it sprawls. Roofs in Chachin come in many colours.' },
    TILES, SIZES,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 64, { size: [148, 0.1, 20], seen: 0 }).put('strip', PAVING, 0, 0.01, -10, { size: [140, 0.08, 128], seen: 0, shade: 0.9 });
    const at = b.from(-9, 0, 30), floor = 11, m: Main = { w: 108, deep: 36, h: floor * 3, storeys: 3, rise: 25, body: 'stone', roof: BLUE, tiles: [BLUE, CREAM] }, w = house(at, m), n = 9, mid = 4;
    corners(w, m, 'whitestone', ['front', 'left', 'right']); for (const k of ['front', 'back', 'left', 'right'] as const) w[k].bays('footing', 'stone', along(k, m), 0, { size: [undefined, 2], shade: 1.07 });
    line(w, m, 'band', 'whitestone', floor - 0.2, ['left', 'right']);
    rows(w, m, 'front', n, SEA, 1.15, { skip: (k, i) => !k && i === mid }); rows(w, m, 'back', 7, SEA, 1.1, { skip: (k, i) => i < 2 || (!k && i === 4) }); for (const k of ['left', 'right'] as const) { rows(w, m, k, 3, SEA, 1.1); w[k].put('window-small', 'wood', 0, m.h + 7, 0.2); }
    // The porch: a tiled roof on blue columns, all along the middle of the front.
    const wide = 62, cols = 7;
    w.front.put('block', 'stone', 0, 0, 4.4, { size: [wide + 3, 0.9, 8.8], seen: 4, shade: 1.05 }).put('steps', 'stone', 0, -0.2, 8.8, { size: [6.7, 1.1, 2.6], shade: 1.08 });
    for (let i = 0; i < cols; i++) w.front.put('column', BLUE, (i / (cols - 1) - 0.5) * wide, 0.9, 7.6, { size: [1.9, 8.6, 1.9], shade: 1.6, seen: 5 });
    w.front.put('box', BLUE, 0, 9.5, 7.6, { size: [wide + 2.4, 0.9, 1.3], shade: 1.5, seen: 4 }); w.front.bays('porch-roof', BLUE, wide + 3, 9.9, { seen: 5, shade: tone(BLUE) });
    w.front.put('door', BLUE, 0, 0.9, 0.35, { size: [5.7, 8.2, undefined], shade: 1.4 }); lamps(w.front, [-5.5, 5.5], 6.4);
    for (const x of [-20, 20]) w.front.put('bench', 'wood', x, 0.9, 1.8);
    hang(w.front.from(0, 0, 8.8), -5.6, 7.1, [['star-white', WHITE, 1.1], ['star-hill', DARK, 1]], BLUE);
    for (const i of [1, 3, 5, 7]) dormer(at, spot(m.w, n, i), 0.22, { deep: m.deep, up: m.h, rise: m.rise }, BLUE, tone(BLUE)); chimneys(at, m, [-0.42, 0, 0.42]); lamps(w.front, [-42, 42], 8.2);

    const wing = b.from(-46, 0, -18, -Math.PI / 2), v: Main = { w: 62, deep: 34, h: floor * 3, storeys: 3, rise: 23, body: 'stone', roof: BLUE, tiles: [BLUE, CREAM] }, q = house(wing, v);
    rows(q, v, 'front', 5, SEA, 1.1); rows(q, v, 'back', 5, SEA, 1.1, { skip: (k, i) => !k && i === 2 }); rows(q, v, 'right', 2, SEA, 1.1); rows(q, v, 'left', 2, SEA, 1.1); chimneys(wing, v, [0.1]);
    q.back.put('door', SEA, 0, 0.5, 0.35, { shade: 1.1 }); w.back.put('door', SEA, spot(m.w, 7, 4), 0.5, 0.35, { shade: 1.1 }); lamps(w.back, [-24], 8);
    const st = stable(b.from(20, 0, -52), { w: 88, deep: 26, rise: 19, body: 'stone', roof: BLUE }, [-0.3, 0.05, 0.36]);
    st.front.put('trough', 'stone', 14, 0, 5);
    yardWall(b, [69, 42], [69, -64], 10.5, 'stone', 1); yardWall(b, [-63, -66], [-24, -66], 10.5, 'stone', 1); yardWall(b, [-63, -50], [-63, -66], 10.5, 'stone', 1); yardGate(b, 57, 42, 'stone', 1, BLUE);
    // The sedan chair that took two customers to the bank.
    const c = b.from(0, 0, -12, 0.5); c.put('sedan', YELLOW, 0, 0, 0, { shade: 1.05, seen: 4 }).put('sedan-poles', 'wood', 0, 0, 0, { shade: 1.1, seen: 4 });
    b.put('well', 'stone', 34, 0, -18); wagon(b, 50, -14, Math.PI / 2, true);
  },
};

const STREET: readonly Say[] = [
  { what: 'Inside the first ringwall of Chachin the stone houses of a narrow street look shabby under bright tile. Doors and window frames have cracked paint or none, and the panes are dirty and broken.', basis: 'book', src: book('NS', 23) },
  { what: 'Shopkeepers with cudgels guard the goods on tables before their shops.', basis: 'book', src: book('NS', 23) },
  LAMPS,
];
interface Rough { w: number; deep: number; storeys: number; roof: Mat; paint: Mat; worn: number; shows: Shows; board?: Mat; swept?: boolean }
/** An inn on that street: tall and narrow, its front on the gutter and a small dirty yard behind. */
function rough(b: Raise, o: Rough) {
  const gz = 47, at = b.from(0, 0, gz - 19 - o.deep / 2), m: Main = { ...o, h: o.storeys * 10, rise: o.deep * 0.74, body: 'stone', shade: o.swept ? 1 : 0.88 }, w = house(at, m), n = Math.round(o.w / 9.5), door = o.swept ? 1 : 0;
  b.put('strip', o.swept ? PAVING : LANE, 0, 0, gz - 10, { size: [o.w + 18, 0.1, 18], seen: 0, shade: 0.9 }).put('strip', GROUND, 0, 0.01, -14, { size: [o.w + 8, 0.08, 62], seen: 0, shade: 0.85 });
  for (const k of ['front', 'back'] as const) for (let f = 0; f < o.storeys; f++) for (let i = 0; i < n; i++) {
    if (!f && i === (k === 'front' ? door : n - 1)) continue;
    const x = spot(o.w, n, i), y = f * 10 + 3, whole = o.swept ? true : b.rng() < 0.3;
    if (whole) w[k].put('window', o.paint, x, y, 0.25, { size: [5.6, 4.7, undefined], shade: o.worn }); else w[k].put('window-broken', o.paint, x, y, 0.25, { size: [undefined, 4.7, undefined], shade: o.worn });
  }
  for (const k of ['left', 'right'] as const) { w[k].put('window-small', 'wood', 0, m.h + 5, 0.2, { shade: 0.85 }); w[k].put(o.swept ? 'window-tall' : 'window-broken', o.paint, 0, 13, 0.25, { shade: o.worn }); }
  const x = spot(o.w, n, door);
  w.front.put('door', o.paint, x, 0.4, 0.3, { size: [5.2, 7.8, undefined], shade: o.worn * 1.05 }).put('steps', 'stone', x, -0.5, 0.3, { size: [6, 1, undefined], shade: 0.9 });
  w.back.put('door', 'wood', spot(o.w, n, n - 1), 0.3, 0.3, { shade: 0.85 });
  hang(w.front, x + 4.6, 9.3, o.shows, o.board); lamps(w.front, [x - 4, o.w * 0.42], 8.2);
  chimneys(at, { ...m, skin: 'ashlar' }, [0.4]);
  const shed = b.from(0, 0, -36); stable(shed, { w: o.w, deep: 19.5, rise: 14.5, body: 'stone', shade: 0.85, roof: o.roof }, [0]);
  for (const s of [-1, 1]) yardWall(b, [s * (o.w / 2 - 1), gz - 19 - o.deep], [s * (o.w / 2 - 1), -28], 8, 'stone', 0.85);
  return { at, w, m, x, n };
}
/** Goods on a table, and not much of them. */
const wares = (wall: Raise, x: number, z: number) => { wall.put('table', 'wood', x, 0, z, { size: [6.4, undefined, undefined], shade: 0.9 }); [ROSE, YELLOW, LEAFY].forEach((mat, i) => wall.put('box', mat, x - 2 + i * 2, 2.5, z, { size: [1.4, 0.4 + 0.3 * i, 1.6], turn: 0.1 * i, seen: 2 })); };

const ruffledGoose: Building = {
  id: 'ruffled-goose', name: 'The Ruffled Goose', place: 'chachin', ground: [64, 96], sign: unsigned('A goose with every feather on end.'),
  says: [
    { what: 'This is the first inn on a rough street. It looks dusty outside, and the dim common room is no better.', basis: 'book', src: book('NS', 23) }, ...STREET,
    { what: 'It has two storeys under green tile, and a yard behind.', basis: 'guess', why: 'None of it is told.' }, SIZES,
  ],
  build(b) {
    const { w } = rough(b, { w: 42, deep: 28, storeys: 2, roof: GREEN, paint: YELLOW, worn: 0.68, shows: [['goose', 'whitestone', 0.85], ['ruffles', WHITE, 0.95], ['goose-gold', YELLOW, 1]], board: ROSE });
    w.front.put('hitchrail', 'wood', 4, 0, 7, { shade: 0.85 }).put('barrel', 'wood', 17, 0, 2, { shade: 0.8 }).put('bench', 'wood', 7, 0, 1.6, { shade: 0.85 });
  },
};
const blindPig: Building = {
  id: 'blind-pig', name: 'The Blind Pig', place: 'chachin', ground: [60, 96], sign: unsigned('A pig with a cloth tied over its eyes.'),
  says: [
    { what: 'In the second inn on that street the innkeeper, in an apron that may once have been white, laughs at every word she says, and so do her customers.', basis: 'book', src: book('NS', 23) }, ...STREET,
    { what: 'It has two storeys under red tile, and a yard behind.', basis: 'guess', why: 'None of it is told.' }, SIZES,
  ],
  build(b) {
    const { w } = rough(b, { w: 38, deep: 29, storeys: 2, roof: RED, paint: LEAFY, worn: 0.66, shows: [['pig', ROSE, 1.5], ['blindfold', WHITE, 1]], board: 'wood' });
    w.front.put('barrel', 'wood', 15.4, 0, 2, { shade: 0.85 }).put('barrel', 'wood', 12.8, 0, 2.1, { shade: 0.75 }); wares(w.front, 4, 4);
    b.put('rubble', 'wood', -9, 0, -16, { size: [8, 2.2, 6.5], shade: 0.8 });
  },
};
const silverPenny: Building = {
  id: 'silver-penny', name: 'The Silver Penny', place: 'chachin', ground: [64, 96], sign: unsigned('A silver coin with a woman’s head on it.'),
  says: [
    { what: 'The last inn on that street is the only clean one, with a swept floor and a good smell from the kitchen. Nedare Satarov keeps it, and here Moiraine is given drugged wine.', basis: 'book', src: book('NS', 23) }, ...STREET,
    { what: 'The windows are whole and the paint is fresh.', basis: 'guess', why: 'The book tells only of the clean floor. A house that sets such a trap would look after its front.' },
    { what: 'It has three storeys under blue tile, and a yard behind.', basis: 'guess', why: 'None of it is told.' }, SIZES,
  ],
  build(b) {
    const { w } = rough(b, { w: 40, deep: 29, storeys: 3, roof: BLUE, paint: SEA, worn: 1.1, swept: true, shows: [['penny', STEEL, 1.1], ['penny-face', STEEL, 0.75]], board: ROSE });
    w.front.put('bench', 'wood', -14, 0, 1.6); wares(w.front, 14, 5);
  },
};

const bank: Building = {
  id: 'chachin-bank', name: 'The bank of Kamile Noallin', place: 'chachin', ground: [150, 132], sign: null,
  says: [
    { what: 'It looks like a small palace. Golden tiles cover every wall and shine in the morning sun, and two tall white domes rise over it.', basis: 'book', src: book('NS', 24) },
    { what: 'A doorman bows visitors in, and there are footmen in short black coats. Mistress Noallin sees them in a room panelled in wood.', basis: 'book', src: book('NS', 24) },
    LAMPS,
    { what: 'Two square halls, each under its dome, with a lower one between them, and a walled court in front.', basis: 'guess', why: 'With two domes of one size this is the simplest plan. The book gives none.' },
    { what: 'The domes are shaped like tall helmets, each on a high round wall.', basis: 'guess', why: 'The book says tall and white. Russia’s oldest churches have plain helmets like these where its later ones have onions, and the palace up the mountain has the onions.' },
    { what: 'Patterns of white and red on the gold.', basis: 'guess', why: 'The book compares it with the palaces up the mountain, where the tiles make patterns.' }, SIZES,
  ],
  build(b) {
    const at = b.from(0, 0, -18), gold = tone(GOLD), H = 30;
    b.put('strip', PAVING, 0, 0, 0, { size: [146, 0.1, 128], seen: 0 });
    const hall = (x: number, w: number, deep: number, h: number, on: Mat, sides: readonly ('front' | 'back' | 'left' | 'right')[]) => {
      const c = at.from(x, 0, 0), q = c.walls(w, deep), floors = Math.round(h / 11), one = h / floors;
      c.put('block', GOLD, 0, 0, 0, { size: [w, h, deep], seen: 0, shade: gold });
      for (const k of sides) { const long = along(k, { w, deep }); for (let f = 0; f < floors; f++) { q[k].bays('glaze', GOLD, long, f * one, { size: [undefined, one], seen: 8, shade: gold * 1.03 }); q[k].bays('glaze-figure', on, long, f * one, { size: [undefined, one], z: 0.02, seen: 6, shade: tone(on) }); } q[k].bays('footing', 'whitestone', long, 0, { size: [undefined, 2.4] }); }
      frieze(q, { w, deep, h }, [CREAM, GOLD], sides, h - 2.3); line(q, { w, deep }, 'cornice', 'whitestone', h - 0.4, sides);
      for (const k of sides) { const long = along(k, { w, deep }), n = Math.round(long / 12); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) if (k !== 'front' || w < 40 || f || i !== (n - 1) / 2) q[k].put('surround', 'whitestone', spot(long, n, i), f * one + 2.4, 0.35, { size: [4.9, 7, undefined] }).put('casement', 'wood', spot(long, n, i), f * one + 3, 0.45, { size: [3.2, 5.3, undefined] }); }
      for (const s of [-1, 1]) c.put('box', 'whitestone', 0, h, s * (deep / 2 - 0.5), { size: [w, 1.9, 1.2], seen: 4 }).put('box', 'whitestone', s * (w / 2 - 0.5), h, 0, { size: [1.2, 1.9, deep], seen: 4 }); // a rim round the roof
      return { c, q };
    };
    const mid = hall(0, 44, 44, 23, CREAM, ['front', 'back']);
    for (const s of [-1, 1]) {
      const { c } = hall(s * 42, 42, 52, H, RED, ['front', 'back', s < 0 ? 'left' : 'right']);
      c.put('box', 'whitestone', 0, H - 0.2, 0, { size: [27, 1.9, 27], seen: 0 }).put('cupola-drum', 'whitestone', 0, H + 1.4, 0, { size: [27, 19, 27], seen: 0 }).put('dome-helm', 'whitestone', 0, H + 20, 0, { size: [30, 36, 30], seen: 0, shade: 1.03 });
    }
    mid.q.front.put('block', 'whitestone', 0, 0, 5, { size: [26, 1.2, 10], seen: 4 }).put('steps', 'whitestone', 0, -0.1, 10, { size: [6.7, 1.3, 3.2] });
    for (const x of [-11, -5, 5, 11]) mid.q.front.put('column', 'whitestone', x, 1.2, 8.6, { size: [2.2, 12, 2.2], seen: 5 });
    mid.q.front.put('box', 'whitestone', 0, 13.2, 5, { size: [26, 1.8, 10], seen: 5 }).put('portal', 'whitestone', 0, 1.2, 0.4, { size: [9, 11.2, undefined] }).put('door-arched', 'wood', 0, 1.2, 0.6, { size: [5.3, 9.8, undefined], shade: 1.2 });
    lamps(mid.q.front, [-7.4, 7.4], 8.6);
    // A low wall with a gate, for a place that holds so much gold.
    for (const s of [-1, 1]) { yardWall(b, [s * 9, 58], [s * 70, 58], 8, 'whitestone', 1); yardWall(b, [s * 70, 58], [s * 70, 6], 8, 'whitestone', 1); b.put('block', GOLD, s * 9.6, 0, 58, { size: [5, 15, 5], seen: 0, shade: gold }).put('box', 'whitestone', s * 9.6, 15, 58, { size: [6.4, 1, 6.4], seen: 4 }).put('lamplight', 'glow', s * 9.6, 16, 58, { size: [0.63, 1.2, 0.63], seen: 2 }); }
    const c = b.from(-15, 0, 34, 0.9); c.put('sedan', YELLOW, 0, 0, 0, { shade: 1.05, seen: 4 }).put('sedan-poles', 'wood', 0, 0, 0, { shade: 1.1, seen: 4 });
  },
};

export const inChachin: Building[] = [eveningStar, ruffledGoose, blindPig, silverPenny, bank];
