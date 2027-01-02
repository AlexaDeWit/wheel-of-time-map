// The named inns of Canluum, Manala and Ravinda.
import type { Building, Raise } from '../format';
import { GRASS, THATCH } from '../../layers/settlements/kits';
import { along, book, chimneys, corners, dormer, hang, house, LAMPS, lamps, line, rows, SIZES, spot, stable, strongDoor, TILES, unsigned, wagon, yardGate, yardWall, type Main } from './build';
import { BLUE, DARK, GOLD, GRAY, GREEN, GROUND, LANE, LEAFY, LINEN, PAVING, RED, ROSE, SCARLET, SEA, SKY, SLATE, STEEL, STONE, SUN, tone, WHITE } from './stuffs';

const gatesOfHeaven: Building = {
  id: 'gates-of-heaven', name: 'The Gates of Heaven', place: 'canluum', ground: [176, 190],
  sign: unsigned('Two golden gates that stand open on a blue sky.'),
  says: [
    { what: 'The best and largest inn of Canluum has four sprawling storeys of stone under a green roof.', basis: 'book', src: book('NS', 17) },
    { what: 'The roof is of tile.', basis: 'inferred', src: book('NS', 17, ['NS', 20]), why: 'The book gives only its colour. In this country that means tile.' },
    { what: 'It stands below the Stand, the hill of the lords. Jewellers, goldsmiths, silversmiths and seamstresses are its neighbours.', basis: 'book', src: book('NS', 17) },
    { what: 'Inside, red beams cross the ceiling of a large common room with four big hearths, and there are private sitting rooms with red panels and silver lamps.', basis: 'book', src: book('NS', 17) },
    { what: 'A side door leads to the stable yard, where a groom sleeps by the doors at night.', basis: 'book', src: book('NS', 19) },
    LAMPS,
    { what: 'Two wings behind the front, with the yard between them, and four chimneys for the four hearths.', basis: 'guess', why: 'It has to sprawl somehow, on a winding street in a full city.' },
    { what: 'The beams show red at the eaves, and lozenges of gold lie on the green tile.', basis: 'guess', why: 'The colour comes from the ceiling. The dearest inn in town would not have a plain roof in a land like this.' },
    TILES, SIZES,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 84, { size: [174, 0.1, 20], seen: 0 }).put('strip', PAVING, 0, 0.01, -10, { size: [166, 0.08, 168], seen: 0, shade: 0.92 });
    const at = b.from(0, 0, 50), floor = 11.4, m: Main = { w: 124, deep: 42, h: floor * 4, storeys: 4, rise: 27, body: STONE, shade: GRAY * 1.1, roof: GREEN, figure: GOLD, great: true, tiles: [GREEN, GOLD] }, w = house(at, m), n = 11;
    corners(w, m, 'whitestone', ['front']); for (let k = 1; k < 4; k++) line(w, m, 'band', 'whitestone', k * floor - 0.3, k < 3 ? ['front'] : []);
    for (const k of ['front', 'back'] as const) { w[k].bays('footing', STONE, m.w, 0, { size: [undefined, 2], shade: GRAY * 1.2 }); if (k === 'front') for (let i = 0; i < 25; i++) w[k].put('box', RED, spot(m.w, 25, i), m.h - 3.3, 1.1, { size: [0.9, 1, 2.2], shade: 1.7, seen: 1.6 }); }
    rows(w, m, 'front', n, RED, 1.55, { skip: (k, i) => (!k && i >= 4 && i <= 6) || (k === 1 && i === 5) });
    rows(w, m, 'back', 9, RED, 1.45, { skip: (k, i) => i < 3 || i > 5 || (!k && i === 4) });
    for (const k of ['left', 'right'] as const) { rows(w, m, k, 3, RED, 1.5); w[k].put('window-small', 'wood', 0, m.h + 7, 0.2); }
    // The door, in a stone portal under a balcony for the best room.
    w.front.put('portal', 'whitestone', 0, 0.8, 0.25, { size: [9.6, 11.2, undefined] }).put('door-arched', 'wood', 0, 0.8, 0.45, { size: [5.6, 9.8, undefined], shade: 1.2 }).put('steps', 'whitestone', 0, -0.2, 0.4, { size: [6.7, 1.2, 3.1] }).put('balcony', DARK, 0, floor + 0.9, 0.3, { size: [11, undefined, undefined], shade: 1.2 });
    w.front.put('surround', 'whitestone', 0, floor + 1.9, 0.3).put('casement', 'wood', 0, floor + 2.6, 0.4);
    for (const s of [-1, 1]) { w.front.put('surround', 'whitestone', s * 10.6, 1.6, 0.3).put('casement', 'wood', s * 10.6, 2.3, 0.4).put('bench', 'wood', s * 40, 0, 1.8); lamps(w.front, [s * 6, s * 28, s * 51], 8.6); }
    hang(w.front, 15.8, floor - 0.6, [['heaven-sky', SKY, 1.5], ['heaven-sun', SUN, 1.2], ['heaven-gates', 'metal', 1.15]]);
    for (let i = 0; i < 6; i++) dormer(at, spot(m.w, 6, i) * 0.94, 0.22, { deep: m.deep, up: m.h, rise: m.rise }, GREEN, tone(GREEN), 1, 1.1);
    chimneys(at, m, [-0.42, -0.14, 0.14, 0.42]);

    // Two wings back from it, lower by a storey, and the yard in between.
    for (const s of [-1, 1]) {
      const wing = b.from(s * 44, 0, -4, (s * Math.PI) / 2), v: Main = { w: 68, deep: 34, h: floor * 3, storeys: 3, rise: 23, body: STONE, shade: GRAY * 1.05, roof: GREEN, tiles: [GREEN, GOLD], tiledOn: ['back'] }, q = house(wing, v);
      // Its back is to the yard.
      rows(q, v, 'back', 6, RED, 1.45, { skip: (k, i) => !k && i === 2 }); rows(q, v, 'front', 3, RED, 1.45);
      rows(q, v, s > 0 ? 'left' : 'right', 2, RED, 1.45, { skip: (k) => !k });
      strongDoor(q.back, spot(v.w, 6, 2), { wide: 4.8, high: 8 }); lamps(q.back, [spot(v.w, 6, 2) + 5.5, spot(v.w, 6, 5)], 8);
      chimneys(wing, v, [0]);
      yardWall(b, [s * 82, 59], [s * 82, -62], 11, STONE, GRAY, s > 0); if (s < 0) yardWall(b, [-82, 59], [-63, 59], 11);
    }
    for (const s of [-1, 1]) yardWall(b, [s * 62, -62], [s * 82, -62], 11, STONE, GRAY, false);
    yardGate(b, 72.5, 59, STONE, GRAY * 1.1, GREEN);
    const st = stable(b.from(0, 0, -74), { w: 124, deep: 29, rise: 20, body: STONE, shade: GRAY, roof: GREEN, great: true }, [-0.33, 0, 0.33]);
    st.front.put('hitchrail', 'wood', -25, 0, 8).put('trough', STONE, 24, 0, 7, { shade: GRAY * 1.1 });
    b.put('well', STONE, -8, 0, -18, { shade: GRAY * 1.1 }); for (const [x, z] of [[-22, 18], [-19.5, 18.6]]) b.put('barrel', 'wood', x, 0, z);
    w.back.put('door', 'wood', spot(m.w, 9, 4), 0.5, 0.3, { shade: 1.15 }).put('firewood', 'wood', 14, 0, 0.5);
    wagon(b, 10, -38, 0.2, true); wagon(b, 73, 15, Math.PI / 2, false);
  },
};

const blueRose: Building = {
  id: 'blue-rose', name: 'The Blue Rose', place: 'canluum', ground: [116, 138],
  sign: unsigned('A blue rose.'),
  says: [
    { what: 'An inn in the Deeps, the hollows by the north wall of Canluum, where traders and merchants’ guards sleep. Racelle keeps it.', basis: 'book', src: book('NS', 16) },
    { what: 'It is a cube of gray stone under slate, with a bright sign in front.', basis: 'inferred', src: book('NS', 16), why: 'The three inns before it on that street are drawn so. It is the fourth.' },
    { what: 'There are sleeping places in the attic, and the kitchens have iron stoves, stone ovens and open hearths.', basis: 'book', src: book('NS', 16) },
    { what: 'The kitchens open on a stable yard. Here six men with swords came for Lan, and the stable has heavy doors that creak.', basis: 'book', src: book('NS', 16) },
    LAMPS,
    { what: 'It has three storeys, and shutters as blue as the rose.', basis: 'guess', why: 'The book does not say how high it is.' }, SIZES,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 58, { size: [114, 0.1, 20], seen: 0 }).put('strip', GROUND, 0, 0.01, -10, { size: [106, 0.08, 116], seen: 0 });
    const at = b.from(-14, 0, 25), m: Main = { w: 48, deep: 44, h: 34, storeys: 3, rise: 20, body: STONE, shade: GRAY, roof: SLATE }, w = at.walls(m.w, m.deep), blue = { shade: 1.35 };
    at.put('body', STONE, 0, 0, 0, { size: [m.w, m.h, m.deep], seen: 0, shade: GRAY }).hip('slate-hip', SLATE, { w: m.w, deep: m.deep, rise: m.rise, up: m.h, shade: tone(SLATE) });
    for (const k of ['front', 'back', 'left', 'right'] as const) { for (let f = 0; f < 3; f++) w[k].bays('ashlar', STONE, along(k, m), (f * m.h) / 3, { size: [undefined, m.h / 3], seen: 0, shade: GRAY }); w[k].bays('footing', STONE, along(k, m), 0, { size: [undefined, 2], shade: GRAY * 1.15 }); }
    line(w, m, 'cornice', STONE, m.h - 2, undefined); corners(w, m, STONE, ['front', 'left', 'right']);
    rows(w, m, 'front', 5, BLUE, 1.35, { skip: (k, i) => !k && i === 2 }); rows(w, m, 'back', 4, 'wood', 1.05, { skip: (k, i) => !k && i === 1 }); for (const k of ['left', 'right'] as const) rows(w, m, k, 4, BLUE, 1.3);
    w.front.put('door', BLUE, 0, 0.8, 0.35, { size: [5.6, 8.8, undefined], ...blue }).put('steps', STONE, 0, -0.2, 0.3, { size: [6.5, 1.2, undefined], shade: GRAY * 1.2 });
    hang(w.front, 6.6, 10.6, [['rose-blue', BLUE, 1.7], ['rose-stem', LEAFY, 0.9]]); lamps(w.front, [-5, 20], 8.3); lamps(w.back, [-1], 8.3);
    for (const x of [-10, 10]) dormer(at, x * 0.8, 0.2, { deep: m.deep, up: m.h, rise: m.rise }, SLATE, tone(SLATE)); // the attic
    for (const x of [-5, 6]) at.put('chimney-stack', STONE, x, m.h + m.rise * 0.72, -2, { size: [6, 13, 3.4], shade: GRAY * 1.08, seen: 0 });
    w.front.put('bench', 'wood', -12, 0, 1.7).put('barrel', 'wood', 14, 0, 2).put('hitchrail', 'wood', -14, 0, 8);
    w.back.put('door', 'wood', spot(m.w, 4, 1), 0.5, 0.35, { shade: 1.15 }).put('firewood', 'wood', 12, 0, 0.5);

    yardWall(b, [-52, 2], [-52, -42], 10); yardWall(b, [52, 45], [52, -42], 10); yardWall(b, [10, 45], [20.5, 45], 10); yardWall(b, [37.5, 45], [52, 45], 10); yardWall(b, [-52, 2], [-38, 2], 10);
    yardGate(b, 29, 45, STONE, GRAY * 1.05, SLATE);
    const st = stable(b.from(0, 0, -54), { w: 104, deep: 26, rise: 17, body: STONE, shade: GRAY * 0.95, roof: SLATE }, [-0.2, 0.24]);
    st.front.put('trough', STONE, 2, 0, 4, { shade: GRAY * 1.1 }).put('hitchrail', 'wood', -40, 0, 6);
    b.put('well', STONE, -36, 0, -14, { shade: GRAY * 1.1 }); b.from(38, 0, -36, 1.2).put('firewood', THATCH, 0, 0, 0, { size: [9, 5.4, undefined] });
    wagon(b, 34, 8, Math.PI / 2, true); for (const [x, z] of [[14, -6], [16.6, -5]]) b.put('barrel', 'wood', x, 0, z);
  },
};

const plowmansBlade: Building = {
  id: 'plowmans-blade', name: 'The Plowman’s Blade', place: 'manala', ground: [170, 210],
  sign: { what: 'There is no board at all. Over the door hangs a real two-handed sword, point down, of the kind that farmers carry on their plows.', basis: 'book', src: book('NS', 20) },
  says: [
    { what: 'It has two storeys of stone under red tile. The ground floor has arrow slits for windows, and the door is of heavy planks.', basis: 'book', src: book('NS', 20) },
    { what: 'So near the Blight an inn is a strongpoint against Trollocs.', basis: 'book', src: book('NS', 20) },
    { what: 'Rings to tie horses to are set in its front.', basis: 'book', src: book('NS', 20) },
    { what: 'It is one of three inns on a large green beside the road, in the hollow between the two hills of Manala. One hill rises behind it.', basis: 'book', src: book('NS', 20) },
    { what: 'At Bel Tine newly married couples dance round a Spring Pole two spans tall in the middle of the green and wind it with long bright ribbons of linen. Long tables of food wait on the far side.', basis: 'book', src: book('NS', 20) },
    { what: 'The green is brought closer and made smaller here, to fit on one plot with the inn.', basis: 'guess', why: 'The real one is large, with two more inns on it.' },
    { what: 'A walled yard with a stable and a well beside the house, solid shutters, and slits in the gables.', basis: 'guess', why: 'A house that may be besieged needs its horses and its water inside.' },
    SIZES,
  ],
  build(b) {
    const at = b.from(-16, 0, -36), m: Main = { w: 74, deep: 34, h: 23, storeys: 2, rise: 26, body: 'stone', roof: RED, tiles: undefined }, w = house(at, m), n = 7, mid = 3;
    b.put('yard', GRASS, 0, 0, 52, { size: [166, 0.1, 102], seen: 0 }).put('yard', LANE, 0, 0.02, -4, { size: [166, 0.1, 24], seen: 0 }).put('strip', GROUND, 0, 0.01, -56, { size: [150, 0.08, 86], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) { w[k].bays('footing', 'stone', along(k, m), 0, { size: [undefined, 2.4], shade: 1.06 }); w[k].bays('band', 'stone', along(k, m) + 0.6, 11.3, { shade: 1.12 }); }
    corners(w, m, 'stone', ['front', 'left', 'right']);
    for (const k of ['front', 'back'] as const) for (let i = 0; i < n; i++) { const x = spot(m.w, n, i); if (i !== mid) for (const u of [-2.2, 2.2]) w[k].put('arrowslit', 'stone', x + u, 2.8, 0.2, { size: [undefined, 6.6, undefined], shade: 1.06 }); if (k === 'back' || i !== mid) w[k].put('window-shuttered', LEAFY, x, 14.6, 0.25, { size: [undefined, 5, undefined], shade: 1.1 }); }
    for (const k of ['left', 'right'] as const) { for (const x of [-9, 0, 9]) w[k].put('arrowslit', 'stone', x, 2.8, 0.2, { shade: 1.06 }); for (const x of [-8, 8]) w[k].put('window-shuttered', LEAFY, x, 14.6, 0.25, { shade: 1.1 }); w[k].put('arrowslit', 'stone', 0, m.h + 7, 0.15); }
    // The door, and the sword in place of a sign.
    strongDoor(w.front, 0, { wide: 6, high: 8.8, stone: 'stone', bright: 1.12 });
    const s = w.front.from(0, 12, 0.75);
    s.put('box', DARK, 0, 8.2, 0.1, { size: [1.6, 0.4, 1.4], seen: 2 }).put('blade', STEEL, 0, 0, 0, { size: [0.68, 5.6, 0.4], shade: 1.15, seen: 5 }).put('hilt', DARK, 0, 5.5, 0, { size: [2.5, 2.6, 0.6], shade: 1.2, seen: 4 });
    lamps(w.front, [-6, 6], 7.4); lamps(w.back, [5], 7.4); strongDoor(w.back, 0, { wide: 4.8, high: 8, stone: 'stone', bright: 1.1 });
    for (let i = 0; i < 6; i++) w.front.put('ring', DARK, (i < 3 ? -1 : 1) * (11 + (i % 3) * 10.3), 4.4, 0.3, { shade: 1.2, seen: 1.6 });
    for (const x of [-24, 25]) w.front.put('bench', 'wood', x, 0, 1.8);
    w.back.put('firewood', 'wood', 20, 0, 0.5).put('firewood', 'wood', 28.5, 0, 0.5); chimneys(at, m, [-0.42, 0.42]); at.put('chimney-stack', STONE, -6, m.h + m.rise * 0.6, -4, { size: [6, 15, undefined], shade: GRAY, seen: 0 });

    yardWall(b, [21, -23], [44, -23], 11, 'stone', 1); yardWall(b, [62, -23], [76, -23], 11, 'stone', 1); yardGate(b, 53, -23, 'stone', 1, RED);
    yardWall(b, [76, -23], [76, -98], 11, 'stone', 1); yardWall(b, [-53, -53], [-53, -98], 11, 'stone', 1); yardWall(b, [-53, -98], [76, -98], 11, 'stone', 1);
    const st = stable(b.from(62, 0, -65, Math.PI / 2), { w: 56, deep: 24, rise: 18, body: 'stone', roof: RED }, [-0.25, 0.25]);
    st.front.put('trough', 'stone', 0, 0, 4); b.put('well', 'stone', 18, 0, -74); wagon(b, -28, -80, 0, true); for (const [x, z] of [[2, -57], [4.6, -56.4]]) b.put('barrel', 'wood', x, 0, z);

    // Bel Tine on the green.
    const g = b.from(-6, 0, 46);
    g.put('spring-pole', 'wood', 0, 0, 0, { shade: 1.3, seen: 8 }).put('ribbons-1', SCARLET, 0, 0, 0, { shade: 1.25, seen: 7 }).put('ribbons-2', SUN, 0, 0, 0, { shade: 1.1, seen: 7 }).put('ribbons-3', SKY, 0, 0, 0, { shade: 1.3, seen: 7 });
    for (let i = 0; i < 5; i++) { const x = -50 + i * 21; g.put('table', 'wood', x, 0, 36, { size: [9, undefined, 3.4], shade: 1.1 }).put('box', LINEN, x, 2.5, 36, { size: [9.2, 0.1, 2], seen: 5 }); for (const s of [-1, 1]) g.put('bench', 'wood', x, 0, 36 + s * 3, { size: [7.6, undefined, undefined] }); for (let k = 0; k < 3; k++) g.put('box', [ROSE, SUN, LEAFY][k], x - 2.6 + k * 2.5, 2.6, 36, { size: [1.5, 0.45, 1.3], seen: 1.5 }); }
    for (const [x, z] of [[54, 33], [56.6, 34], [55, 30.6]]) g.put('barrel', 'wood', x, 0, z);
  },
};

/** One of the two rival pedlars' wagons, its tall cover hung with pots. */
function pedlar(b: Raise, x: number, z: number, turn: number, cloth: typeof SUN) {
  const at = wagon(b, x, z, turn, true, cloth, 1);
  for (const s of [0, Math.PI]) at.from(0, 0, 0, s).put('pots', DARK, 0, 7.2, 3.6, { shade: 1.5, seen: 3 });
  at.put('table', 'wood', 0, 0, 8.5).put('box', DARK, -1.5, 2.5, 8.5, { size: [1, 0.7, 1], shade: 1.6, seen: 1.5 }).put('box', SCARLET, 1.2, 2.5, 8.5, { size: [2.2, 0.4, 1.6], shade: 1.2, seen: 1.5 });
}
const whiteTower: Building = {
  id: 'ravinda-white-tower', name: 'The White Tower', place: 'ravinda', ground: [150, 156],
  sign: { what: 'Carved and painted, and up over the front door before there is a roof: the White Tower, in a scale that would make it more than a thousand feet high.', basis: 'book', src: book('NS', 21) },
  says: [
    { what: 'The village is thriving, and the inn is so new that it is still being built. The second floor is going up.', basis: 'book', src: book('NS', 21) },
    { what: 'Avene Sahera pays for it with the gold that Tar Valon gave to women who bore a child in the days of the battle by Dragonmount.', basis: 'book', src: book('NS', 21) },
    { what: 'The village has a wide field of packed dirt for a market. On this morning two pedlars compete there, their tall wagon covers hung all over with pots and pans.', basis: 'book', src: book('NS', 21) },
    { what: 'It is of stone, with arrow slits below.', basis: 'inferred', src: book('NS', 20), why: 'The inn of Manala, two days nearer Canluum, is built so, and Ravinda is a village of the same country.' },
    { what: 'The inn faces the market.', basis: 'guess', why: 'An inn would want to.' },
    { what: 'The scaffold, the heaps of stone and the beams laid ready for the floor.', basis: 'guess', why: 'The masons need them.' }, SIZES,
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 10, { size: [146, 0.1, 132], seen: 0 });
    const at = b.from(0, 0, -36), m: Main = { w: 64, deep: 34, h: 11.6, storeys: 1, rise: 0, body: 'stone', roof: RED }, w = at.walls(m.w, m.deep), n = 7;
    at.put('block', 'stone', 0, 0, 0, { size: [m.w, m.h - 1, m.deep], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      w[k].bays('ashlar', 'stone', along(k, m), 0, { size: [undefined, m.h], seen: 0 }); w[k].bays('footing', 'stone', along(k, m), 0, { size: [undefined, 2], shade: 1.07 });
      w[k].put('box', 'stone', 0, m.h - 1, -0.75, { size: [along(k, m), 1, 1.5], seen: 0 });
      w[k].bays('rising-wall', 'stone', along(k, m), m.h, { seen: 0, size: [undefined, k === 'left' ? 9 : k === 'right' ? 5.6 : undefined, undefined] });
    }
    corners(w, m, 'stone', ['front']);
    for (let i = 0; i < n; i++) for (const k of ['front', 'back'] as const) if (i !== 3) for (const u of [-1.7, 1.7]) w[k].put('arrowslit', 'stone', spot(m.w, n, i) + u, 2.6, 0.2, { shade: 1.06 });
    for (const k of ['left', 'right'] as const) for (const x of [-9, 0, 9]) w[k].put('arrowslit', 'stone', x, 2.6, 0.2, { shade: 1.06 });
    strongDoor(w.front, 0, { stone: 'stone', bright: 1.12 }); strongDoor(w.back, 0, { stone: 'stone', bright: 1.1, wide: 4.8, high: 7.8 });
    hang(w.front, 0, 10.4, [['tower-tall', 'whitestone', 1.08], ['tower-town', ROSE, 1.1]], SEA);
    for (let i = 0; i < 13; i++) at.put('box', 'wood', (i / 12 - 0.5) * (m.w - 6), m.h - 0.4, 0, { size: [0.85, 1, m.deep - 3], seen: 4, shade: 1.25 }); // floor beams, some already boarded
    at.put('box', 'wood', -18, m.h + 0.6, 0, { size: [22, 0.25, m.deep - 3.4], seen: 5, shade: 1.4 });
    for (const x of [-24.5, -11.5, 19]) w.front.put('scaffold', 'wood', x, 0, 0.7, { size: [13, 16.8, undefined], shade: 1.15, seen: 8 });
    for (const x of [-20, 8]) w.back.put('scaffold', 'wood', x, 0, 0.7, { size: [13, 16.8, undefined], shade: 1.1, seen: 8 });
    w.front.put('ladder', 'wood', 28, 0, 1.2, { size: [undefined, 17.5, undefined], seen: 6, shade: 1.2 });
    // What is still to go up.
    for (const [x, z, a] of [[44, -4, 0.3], [56, -14, 1.4], [-46, -46, 0.7]] as const) { const h = b.from(x, 0, z, a); for (let i = 0; i < 9; i++) h.put('box', 'stone', (i % 3) * 2.4 - 2.4 + 0.3 * Math.floor(i / 3), i < 6 ? 0 : 1.3, Math.floor((i % 6) / 3) * 1.9 - 0.9, { size: [2.1, 1.25, 1.6], turn: 0.06 * ((i * 5) % 4) - 0.1, seen: 1.6, shade: 0.95 + 0.05 * (i % 3) }); }
    for (let i = 0; i < 8; i++) b.put('box', 'wood', -50, 0.05 + Math.floor(i / 4) * 0.95, -20 + (i % 4) * 1.3, { size: [26, 0.9, 1], turn: 0.02 * ((i * 3) % 5) - 0.04, seen: 3, shade: 1.2 + 0.06 * (i % 3) });
    b.put('rubble', 'stone', 52, 0, -42, { size: [12, 2.4, 9] }).put('box', WHITE, 40, 0, -44, { size: [7, 0.5, 7], seen: 3 }).put('barrel', 'wood', 35, 0, -40).put('trough', 'wood', 40, 0, -38); // lime and water for mortar
    pedlar(b, -34, 30, 0.35, LINEN); pedlar(b, 36, 36, -0.3, SUN);
    for (const [x, z, a, c] of [[-4, 62, 0.1, SCARLET], [22, 66, -0.1, SKY], [-30, 66, 0.15, SUN]] as const) b.from(x, 0, z, a).put('stall', 'wood', 0, 0, 0).put('stall-cloth', c, 0, 6.2, 0, { shade: 1.15, seen: 5 });
  },
};

export const inns: Building[] = [gatesOfHeaven, blueRose, plowmansBlade, whiteTower];
