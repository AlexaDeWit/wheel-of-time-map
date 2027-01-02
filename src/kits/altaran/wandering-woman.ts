// The Wandering Woman, on the Mol Hara across from the Tarasin Palace, with its stableyard behind.
import { GROUND as YARD, TILE } from '../../layers/settlements/kits';
import { signs, type Building } from '../format';
import { paved } from './houses';
import { BRICK, PLASTER, TEAL } from './stuffs';

const W = 92, D = 52, LOW = 15, UP = 11, FLOORS = 4, H = LOW + UP * (FLOORS - 1);

export const inn: Building = {
  id: 'wandering-woman', name: 'The Wandering Woman', place: 'ebou-dar', ground: [150, 166],
  sign: { what: 'A roughly painted woman on the road, staff in hand, gazes ahead.', basis: 'book', src: [{ book: 'ACoS', ch: 22 }] },
  says: [
    { what: 'White and wide, the inn is on the Mol Hara, across the square from the palace. Its sign swings over an arched door.', basis: 'book', src: [{ book: 'LoC', ch: 47 }, { book: 'WH', ch: 18 }] },
    { what: 'The common room has a high ceiling and broad arched windows, behind shutters of wood pierced all over with winding patterns.', basis: 'book', src: [{ book: 'LoC', ch: 47 }, { book: 'ACoS', ch: 17 }] },
    { what: 'Mat’s room was at the front and looked over the square.', basis: 'book', src: [{ book: 'ACoS', ch: 17 }] },
    { what: 'Behind it lie a yard of hard-packed earth and a stable plastered white, with wide doors.', basis: 'book', src: [{ book: 'ACoS', ch: 23 }] },
    { what: 'A narrow alley, with the stable on one side and a high garden wall with trees above it on the other, leads to a small gate.', basis: 'book', src: [{ book: 'ACoS', ch: 23 }] },
    { what: 'It has four storeys, with balconies at the better rooms, and washing dries on its flat roof.', basis: 'guess', why: 'The books give no height. Houses in the city reach four storeys, and the roofs that are described are flat.' },
    { what: 'All sizes, and how the yard is laid out.', basis: 'guess', why: 'No measures are told.' },
  ],
  build(all) {
    const b = all.from(0, 0, 20), s = b.walls(W, D);
    paved(b, PLASTER, 146, 34, 0, 0.78, 0, 43);
    b.put('yard', YARD, 0, 0, -58, { size: [132, 0.12, 82], seen: 0 });
    b.put('block', PLASTER, 0, 0, 0, { size: [W, H, D], seen: 0 });
    paved(b, PLASTER, W - 1, D - 1, H, 0.9);
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      const wide = k === 'front' || k === 'back' ? W : D;
      s[k].bays('parapet', PLASTER, wide, H, { z: -1.1, size: [undefined, 3.8], seen: 0 });
      for (let f = 1; f < FLOORS; f++) s[k].bays('course', PLASTER, wide, LOW + UP * (f - 1) - 0.5);
    }
    // The common room: wide windows behind carved screens, and the door between them.
    for (const x of [-38, -26.5, -15, 15, 26.5, 38]) s.front.put('screen', 'wood', x, 2.6, 0.1, { size: [9.6, 11, undefined], shade: 1.45 });
    for (const x of [15, 3]) for (const [side, e] of [[s.left, 1], [s.right, -1]] as const) side.put('screen', 'wood', x * e, 3, 0.1, { size: [9, 10, undefined], shade: 1.45 });
    s.front.put('door', 'wood', 0, 0.9, 0.1, { size: [7, 11.4, 0.8], shade: 1.3 }).put('steps', PLASTER, 0, -0.3, 0.2, { size: [6.6, undefined, 2.8] });
    for (const x of [-5.6, 5.6]) s.front.put('lantern', 'metal', x, 7.4, 0.2, { shade: 0.5 }).put('lamplight', 'glow', x, 7.55, 1.2, { seen: 1 });
    signs(s.front, 0, 13.2, [['emblem-road', TEAL, 1.1], ['emblem-wanderer', BRICK, 1.05]]);

    // Upstairs, by floor: the best rooms have balconies over the square.
    for (let f = 1; f < FLOORS; f++) {
      const y = LOW + UP * (f - 1);
      [-38, -27, -16, -5.4, 5.4, 16, 27, 38].forEach((x, i) => {
        const fine = f === 1 ? i === 1 || i === 6 : f === 2 && (i === 3 || i === 4);
        s.front.put('window', PLASTER, x, fine ? y + 0.3 : y + 1.7, 0.1, { size: [4.6, fine ? 9 : 7.6, undefined] });
        if (fine) s.front.put('balcony', PLASTER, x, y - 1.3, 0.05, { size: [9.4, 10.6, undefined] });
      });
      for (const x of [-37, -24.5, -12, 0, 12, 24.5, 37]) s.back.put('window', PLASTER, x, y + 1.9, 0.1, { size: [4.2, 7, undefined] });
      for (const side of [s.left, s.right]) for (const x of [-18, -6, 6, 18]) side.put('window', PLASTER, x, y + 1.9, 0.1, { size: [4.2, 7, undefined] });
    }
    // The kitchen is at the back, and its door gives on the yard.
    s.back.put('door', 'wood', 16, 0.2, 0.1, { shade: 1.2 }).put('opening', PLASTER, -26, 0, 0.1, { size: [9.4, 10, undefined] });
    for (const x of [-38, -8, 4, 29, 40]) s.back.put('window', 'wood', x, 3.6, 0.1, { size: [4.2, 7, undefined], shade: 1.3 });
    for (const [x, z] of [[22, 2], [24.4, 2.2], [23.2, 4.3]]) s.back.put('barrel', 'wood', x, 0, z, { shade: b.between(0.9, 1.2) });
    for (const x of [9, 11.6]) s.back.put('jar', BRICK, x, 0, 1.8, { shade: 1.15 });
    s.back.put('firewood', 'wood', -12, 0, 0.5, { size: [8, 4.6, undefined] });
    for (const x of [-26, 26]) s.front.put('bench', 'wood', x, 0, 1.7, { size: [7, undefined, undefined], shade: 1.2 });

    // The roof: where the maids hang linen and the chimneys of the ovens come out.
    b.put('hatch', 'wood', 20, H + 0.2, -8).put('chimney', PLASTER, 33, H, -18, { size: [4.4, 9, 4.4], seen: 0 }).put('chimney', PLASTER, -33, H, -18, { size: [3.6, 7.5, 3.6], seen: 0 });
    for (const z of [-4, 3]) b.from(-20, H + 0.3, z).put('laundry', 'sail', 0, 2, -1.9, { size: [9, undefined, undefined] }).put('laundry-poles', 'wood', 0, 2, -1.9, { size: [9, undefined, undefined] }).put('laundry', 'sail', 9.4, 2, -1.9, { size: [9, undefined, undefined], shade: 0.95 }).put('laundry-poles', 'wood', 9.4, 2, -1.9, { size: [9, undefined, undefined] });
    for (const [x, z] of [[-4, 18], [0, 18], [30, 12]]) b.put('jar', BRICK, x, H + 0.2, z, { shade: b.between(1, 1.3) });
    b.put('table', 'wood', 8, H + 0.2, 12).put('bench', 'wood', 8, H + 0.2, 15).put('bench', 'wood', 8, H + 0.2, 9);

    // The stable across the yard, its doors standing open, and the alley beside it.
    const S = { w: 76, d: 26, h: 16 }, yard = b.from(-12, 0, -78), t = yard.walls(S.w, S.d);
    yard.put('block', PLASTER, 0, 0, 0, { size: [S.w, S.h, S.d], seen: 0 });
    paved(yard, TILE, S.w - 1, S.d - 1, S.h, 1.5);
    for (const k of ['front', 'back', 'left', 'right'] as const) t[k].bays('parapet', PLASTER, k === 'front' || k === 'back' ? S.w : S.d, S.h, { z: -1.1, size: [undefined, 2.4], seen: 0 });
    for (const x of [-24, 0, 24]) { t.front.put('opening', PLASTER, x, 0, 0.1, { size: [12, 12, undefined] }); for (const e of [-1, 1]) t.front.put('box', 'wood', x + e * 6.3, 0.2, 3.1, { size: [0.35, 9, 5.6], shade: 1.1 }); }
    for (const x of [-12, 12]) t.front.put('window', 'wood', x, 6, 0.1, { size: [3.6, 5.4, undefined], shade: 1.3 });
    t.front.put('trough', 'stone', 34, 0, 5, { size: [8, undefined, undefined] }).put('hitchrail', 'wood', -12.5, 0, 9);
    for (let i = 0; i < 5; i++) b.from(34, 0, -96 + i * 10.4, Math.PI / 2).put('garden-wall', PLASTER, 0, 0, 0, { size: [10.4, 13, undefined], seen: 0 });
    for (const [x, z, h] of [[46, -88, 24], [50, -66, 20], [44, -52, 17]]) b.tree(x, z, h);
    b.put('box', PLASTER, 30, 7.6, -90, { size: [7.4, 3.4, 1.2], seen: 0 }).put('door', 'wood', 30, 0, -90.3, { size: [4.6, 7.6, 0.8], shade: 1.1 });
    for (const x of [27, 33]) b.put('box', PLASTER, x, 0, -90, { size: [1.6, 7.6, 1.2], seen: 0 }); // the small gate at the end of the alley
  },
};
