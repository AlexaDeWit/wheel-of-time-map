// The Three Plum Court, and the Garden of Silver Breezes.
import type { Building } from '../format';
import { OURS, TWIN, book, court, crown, gateway, lamp, line, mass, paved, rug, sedan, signs, spread, stable, tree, window, worn } from './build';
import { AMBER, BRICK, CREAM, CRIMSON, GOLD, GREEN, GROUND, INDIGO, PLASTER, PLUM, SILK, SILVER, VEIN } from './stuffs';

export const plumCourt: Building = {
  id: 'three-plum-court', name: 'The Three Plum Court', place: 'tanchico', ground: [116, 156],
  sign: { what: 'The board over the gate shows three plums on a branch.', basis: 'guess', src: book(['TSR', 39]), why: 'The book tells where the sign is and what it is called, not what is painted on it.' },
  says: [
    { what: 'The inn lies below the Great Circle, three square storeys of white plaster with no windows near the ground and fanciful iron over those above.', basis: 'book', src: book(['TSR', 39]) },
    { what: 'A court with a high wall, paved with flagstones, lies in front of it. Arched gates open on a narrow street.', basis: 'book', src: book(['TSR', 39], ['TSR', 46]) },
    { what: 'An alley runs behind the inn.', basis: 'book', src: book(['TSR', 52]) },
    { what: 'Inside are a common room and private dining rooms. One has no window, and a grove of plum trees is painted on its plastered brick.', basis: 'book', src: book(['TSR', 39], ['TSR', 46]) },
    { what: 'Sedan chairs wait for guests.', basis: 'inferred', src: book(['TSR', 39]), why: 'Guests came to it from the docks in hired chairs.' },
    TWIN,
    { what: 'Plum trees in the court, a flat roof with rugs out to air, and a kitchen door on the alley.', basis: 'guess', why: 'To go with its name, and with its neighbours.' },
    OURS,
  ],
  build(b) {
    const W = 84, D = 48, ONE = 12, H = 3 * ONE, house = b.from(0, 0, -36), s = mass(house, W, D, H, { crest: 3.4 }), F = 72;
    paved(b, 'stone', 105, F + 12, 0, 0.95, 0, 30);
    b.put('strip', GROUND, 0, 0, -69, { size: [112, 0.1, 14], seen: 0 });
    for (const k of ['front', 'back', 'left', 'right'] as const) for (const f of [1, 2]) line(s[k], 'course', PLASTER, k === 'front' || k === 'back' ? W : D, f * ONE - 0.6, { seen: 1.5 });
    for (const f of [1, 2]) { for (const x of spread(7, W)) { window(s.front, x, f * ONE + 1.3); window(s.back, x, f * ONE + 1.3); } for (const k of ['left', 'right'] as const) for (const x of spread(4, D)) window(s[k], x, f * ONE + 1.3); }
    s.front.put('door', 'wood', 0, 0.5, 0.1, { size: [7.6, 10.6, undefined], shade: 1.1 }).put('steps', PLASTER, 0, -0.5, 0.2, { size: [6.6, undefined, 2.8] });
    for (const x of [-6.4, 6.4]) lamp(s.front, x, 7);
    s.back.put('door', 'wood', 14, 0.2, 0.1, { shade: 0.9 }); for (const x of [-28, -14, 28]) s.back.put('vent', PLASTER, x, 7.4, 0.1, { size: [3, 2.9, undefined] });
    for (const [x, z] of [[20, 2], [22.6, 2.2], [21.2, 4.4]]) s.back.put('barrel', 'wood', x, 0, z, { shade: b.between(0.85, 1.1) });
    worn(b, s.left, D, ONE, 0.7); worn(b, s.right, D, ONE, 0.7); worn(b, s.back, W, ONE, 0.5); s.front.put('crack', PLASTER, -30, 1, 0.02).put('crack', PLASTER, 24, 0, 0.02, { size: [7, 10, undefined] });

    // The court, its wall and the gate with the sign.
    const E = 53, gate = gateway(b, 0, F), step = 13.5;
    for (const e of [-1, 1]) { court(b, e < 0 ? [-E, F] : [9, F], e < 0 ? [-9, F] : [E, F], step); court(b, e < 0 ? [-E, -12] : [E, F], e < 0 ? [-E, F] : [E, -12], step); court(b, e < 0 ? [-E, -12] : [W / 2, -12], e < 0 ? [-W / 2, -12] : [E, -12], step); }
    gate.put('gate-board', PLASTER, 0, 13.5, 1.5, { size: [9.6, 4.6, undefined], seen: 0 });
    for (const [part, mat, shade] of [['emblem-branch', GREEN, 0.9], ['emblem-plums', PLUM, 2]] as const) gate.put(part, mat, 0, 13.8, 1.95, { size: [4.9, 4, 0.34], shade, seen: 2 });
    for (const x of [-7.2, 7.2]) lamp(gate, x, 8.4, 1.5);

    // What stands in the court.
    for (const [x, z, h] of [[-33, 50, 19], [33, 46, 17], [-34, 12, 15]]) { tree(b, x, z, h, 1.1); b.put('basin', PLASTER, x, -2, z, { size: [17, 3.6, 17], seen: 3 }).put('yard', GROUND, x, -0.1 + 1.0, z, { size: [14, undefined, 14] }); }
    for (const [x, z] of [[18, 58], [25, 58]]) sedan(b, x, z, 0, x < 20 ? CRIMSON : INDIGO);
    for (const [x, z] of [[-17, 30], [17, 24]]) { b.put('round-table', 'stone', x, 0.25, z); for (const e of [-1, 1]) b.put('bench', 'wood', x, 0.25, z + e * 3.6, { size: [4.4, undefined, undefined] }); }
    for (const x of [30, 32.8, 35.6]) b.put('jar', BRICK, x, 0.2, -8, { shade: b.between(1, 1.25) });

    // The roof.
    rug(s.left, -10, H - 5.4, CRIMSON, SILK, -0.08, 1.1); rug(s.front, 30, H - 5.4, INDIGO, CREAM, -0.08, 1.1); rug(s.front, 18, H - 5.4, CRIMSON, INDIGO, -0.08, 1.1);
    house.put('lightwell', PLASTER, -8, H + 0.2, 0, { size: [15, undefined, 13], seen: 3 }).put('hatch', 'wood', 20, H + 0.2, -8).put('chimney', PLASTER, 33, H, -16, { size: [4.4, 9, 4.4], seen: 0 }).put('chimney', PLASTER, 26, H, -16, { size: [3.6, 8, 3.6], seen: 0 });
    for (const z of [6, 12]) house.from(28, H + 0.2, z).put('laundry', 'sail', 0, 2, -1.9, { size: [9, undefined, undefined] }).put('laundry-poles', 'wood', 0, 2, -1.9, { size: [9, undefined, undefined] });
  },
};

export const silverBreezes: Building = {
  id: 'garden-of-silver-breezes', name: 'The Garden of Silver Breezes', place: 'tanchico', ground: [252, 172],
  sign: { what: 'A silver tree that leans in the wind.', basis: 'guess', why: 'No sign is told of. The picture comes from the name.' },
  says: [
    { what: 'It has no garden. It is a huge wineshop, the dearest in the city, on a hilltop in the middle of the Calpene.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'On every floor but the top, one wall is left out. Polished marble columns streaked with green take its place, with balustrades between them, over a steep drop towards the harbour.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Curtains of golden oiled silk come down when it rains.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Each table has a low wall round it, pierced like lace, on a floor of green and golden tiles. The lamps are gilded, and polished brass fretwork covers the ceilings.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Guests come to a front door on the street, where stableboys fetch their horses and weapons are left behind.', basis: 'book', src: book(['TSR', 38]) },
    TWIN,
    { what: 'Three floors, a stable beside it, and a small gilded dome over the stair.', basis: 'guess', why: 'The book tells of a top floor and does not count those below it.' },
    OURS,
  ],
  build(b) {
    const W = 156, FRONT = 44, OPEN = 52, ONE = 18, TOP = 15, H = 2 * ONE + TOP, z0 = 30, m = b.from(20, 0, 0);
    paved(b, PLASTER, 244, 30, 0, 0.8, 0, 68); b.put('yard', GROUND, -88, 0, 10, { size: [66, 0.12, 110], seen: 0 });
    // The closed half, towards the street.
    const shut = m.from(0, 0, z0), s = shut.walls(W, FRONT);
    shut.put('block', PLASTER, 0, 0, 0, { size: [W, 2 * ONE, FRONT], seen: 0 });
    // The open half: side walls, two floors, columns along the edge.
    const mid = z0 - FRONT / 2 - OPEN / 2, edge = z0 - FRONT / 2 - OPEN, n = 12, pace = (W - 8) / n;
    for (const e of [-1, 1]) m.put('block', PLASTER, e * (W / 2 - 2), 0, mid, { size: [4, 2 * ONE, OPEN], seen: 0 });
    for (const f of [0, 1]) {
      const y = f * ONE;
      if (f) m.put('box', PLASTER, 0, y - 1.6, mid, { size: [W - 8, 1.6, OPEN], seen: 0 });
      paved(m, GREEN, W - 8, OPEN, y, 1.3, 0, mid); paved(m, AMBER, W - 8, OPEN, y, 1.05, 0, mid, 'checks');
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) m.put('fretwork', GOLD, (i - 2.5) * ((W - 8) / 6), y + ONE - 2.1, mid + (j - 0.5) * (OPEN / 2), { size: [(W - 8) / 6, undefined, OPEN / 2], seen: 2 });
      const rim = m.from(0, y, edge, Math.PI);
      for (let i = 0; i <= n; i++) { const x = (i - n / 2) * pace; if (i && i < n) rim.put('column', PLASTER, x, 0.2, -1.6, { size: [3.2, ONE - 1.9, 3.2], seen: 0 }).put('veins', VEIN, x, 0.2, -1.6, { size: [3.2, ONE - 1.9, 3.2], shade: 1.15 }); }
      for (let i = 0; i < n; i++) { const x = (i + 0.5 - n / 2) * pace; rim.put('balustrade', PLASTER, x, 0.2, -1, { size: [pace, undefined, undefined], seen: 0 }); if ((i * 5 + f * 3) % 7 < 3) rim.put('curtain', SILK, x, ONE - 7.9, -2.4, { size: [pace - 2, 6, undefined], seen: 3 }); }
      for (let i = 0; i < 8; i++) for (const row of [0, 1]) {
        const x = (i - 3.5) * 17.4, z = edge + 11 + row * 20;
        m.put('round-table', PLASTER, x, y + 0.3, z); if ((i + row + f) % 3) m.put('booth', PLASTER, x, y + 0.3, z, { size: [12, undefined, 10.4] }); if (!row) for (const e of [-1, 1]) m.put('bench', 'wood', x + e * 3.4, y + 0.3, z, { size: [3.9, undefined, undefined], turn: Math.PI / 2, shade: 1.1 });
      }
      for (const x of spread(5, W - 20)) s.back.from(0, y, 0).put('opening', PLASTER, x, 0.3, 0.1, { size: [11, 13, undefined] });
      for (const x of [-52, -26, 0, 26, 52]) { const l = s.back.from(0, y, 0); lamp(l, x + 2.8 + 10, 8, 0.2, GOLD); }
    }
    // The top floor, closed all round.
    const hat = m.from(0, 0, z0 - OPEN / 2), D = FRONT + OPEN, h = mass(hat, W, D, TOP, { y: 2 * ONE, crest: 4 });
    for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? W : D; line(h[k], 'course', PLASTER, wide, 2 * ONE - 0.8, { seen: 0 }); for (const x of spread(Math.round(wide / 13), wide)) window(h[k], x, 2 * ONE + 2, { h: 10, w: 5.4 }); }
    // The street front.
    line(s.front, 'facade', PLASTER, W, ONE, {}); line(s.front, 'course', PLASTER, W, ONE - 0.7, { seen: 1.5 });
    s.front.put('door', 'wood', 0, 0.8, 0.1, { size: [7.8, 13, 1], shade: 1.25, seen: 0 }).put('steps', PLASTER, 0, -0.3, 0.2, { size: [6.6, undefined, 2.8] });
    for (const x of [-7.4, 7.4]) lamp(s.front, x, 8.6, 0.2, GOLD);
    for (const x of [-62, -44, -26, 26, 44, 62]) window(s.front, x, 5, { h: 9.4, w: 5.6 });
    signs(s.front, 12, 12, [['emblem-breeze', SILVER, 1.3]], 'wood');
    for (const k of ['left', 'right'] as const) for (const x of [-10, 10]) for (const f of [0, 1]) window(s[k], x, f * ONE + 5, { h: 9.4, w: 5.6 });
    for (const x of [-20, 20]) s.front.put('hitchrail', 'wood', x * 1.8, 0, 12);
    for (const [x, c] of [[46, CRIMSON], [54, INDIGO], [62, SILK]] as const) sedan(b, x + 20, 72, 0.06 * (x - 54), c);
    // Over the stair.
    hat.put('drum', PLASTER, 0, H, 18, { size: [26, 8.6, 26], seen: 0 }).put('dome', PLASTER, 0, H + 8.6, 18, { size: [27, 28.3, 27], seen: 0 }).put('dome-cap', GOLD, 0, H + 8.6, 18, { size: [27, 28.3, 27], seen: 0 });
    crown(hat, 0, H + 36.6, 18, 0.9, 'vane');
    // The stable, down the side.
    const yard = b.from(-104, 0, 4, -Math.PI / 2); stable(yard, 92, 30, 5);
    b.put('trough', 'stone', -72, 0, 20, { turn: Math.PI / 2 }).put('hitchrail', 'wood', -70, 0, -14, { turn: Math.PI / 2 });
    line(b.from(-89, 0, -46, Math.PI), 'court-wall', PLASTER, 60, 0, { high: 11 });
  },
};
