// Three named buildings of Bandar Eban: an inn, a shop with something to hide, and a merchant's mansion.
import { GRASS, GROUND, WORN } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { BANNERS, FLAT, SQUARE, WALK, balcony, boardwalk, book, box, clear, fly, hang, lamp, shell, windows } from './build';
import { cottage } from './houses';
import { BLACK, BLUE, DARK, GOLD, PINE, THATCH, WHITE, WOOD, YELLOW, YEW } from './mats';

/** A stable or shed of boards under shingles, its doors along +z. */
export function shed(b: Raise, w: number, deep: number, h: number, body: typeof PINE, doors: readonly number[]) {
  const r = { w, deep, rise: deep * 0.5, up: h }, s = b.walls(w, deep);
  b.put('body', body, 0, 0, 0, { size: [w, h, deep], seen: 0 }).roof('shakes', 'wood', { ...r, shade: 1.3 }).gables(body, r);
  for (const [side, wide] of [[s.front, w], [s.back, w], [s.left, deep], [s.right, deep]] as const) side.bays('lap', body, wide, 0, { size: [undefined, h], seen: 0 });
  for (const x of doors) s.front.put('barn-door', 'wood', x, 0, 0.3, { size: [9.4, Math.min(9.6, h - 1), undefined], shade: 1.2 });
  return s;
}

export const windsFavor: Building = {
  id: 'winds-favor', name: 'The Wind’s Favor', place: 'bandar-eban', ground: [96, 150],
  sign: { what: 'The inn’s name is on a fine banner that flaps against the front. Ours adds a ship under full sail.', basis: 'guess', why: 'The banner and the name on it are in the book. The ship is ours, from the name.', src: book(['TGS', 31]) },
  says: [
    { what: 'The front is of inlaid wood.', basis: 'book', src: book(['TGS', 31]) },
    { what: 'It is halfway from the rich quarter to the docks.', basis: 'inferred', src: book(['TGS', 31]), why: 'Cadsuane reaches it halfway down to the docks. Where she set out from is not said.' },
    { what: 'The street door opens on a muddy entry where clogs are left. From there one steps up into the inn.', basis: 'book', src: book(['TGS', 31]) },
    { what: 'Inside are white tablecloths, a polished floor and still-life paintings, and no musician is ever hired.', basis: 'book', src: book(['TGS', 31]) },
    WALK, SQUARE, FLAT,
    { what: 'Three storeys, stars and waves in the inlay, balconies, and a small stable at the back.', basis: 'guess', why: 'None of these is told. The owner and his wife, a silk merchant, are wealthy.' },
  ],
  build(b) {
    const at = b.from(0, 0, 28), p = box(52, 48, 35, 3, PINE), s = shell(at, p, { trim: 'wood', bareFront: true }), one = p.h / 3, col = (i: number) => ((i + 0.5) / 5 - 0.5) * p.w * 0.96;
    for (let k = 0; k < 3; k++) { s.front.bays('inlay', 'wood', p.w, k * one, { size: [undefined, one, undefined], seen: 0, shade: 1.15 }); s.front.bays('inlay-pale', WHITE, p.w, k * one, { size: [undefined, one, undefined], seen: 3, z: 0.06, shade: 0.95 }); }
    windows(p, s.front, p.w, 5, 'whitestone', (k, i) => (k ? i === 0 || i === 4 || i === 2 : i === 2 || i === 4));
    for (const k of [1, 2]) balcony(p, s.front, 0, k, 13.5, 'whitestone', 'whitestone');
    s.front.put('door', 'wood', 0, 1.05, 0.35, { size: [7, 9.2, undefined], shade: 1.6 });
    for (const x of [-5, 5]) lamp(s.front, x, 6.4, 0.3);
    const c = { cloth: BLUE, ink: WHITE, mark: 'mark-ship', light: 1.35 };
    hang(s.front, col(4), 9.5, 24, c, 9.4); hang(s.front, col(0), one * 1.15, one * 1.85 - 1.4, c, 6.4);
    boardwalk(p, s, 'wood', 10);
    for (const side of [s.left, s.right]) windows(p, side, p.deep, 4, 'whitestone');
    windows(p, s.back, p.w, 5, 'whitestone', (k, i) => !k && i === 3); s.back.put('door', 'wood', col(3), 0.5, 0.2, { size: [5, 8, undefined], shade: 1.3 }).put('steps', 'stone', col(3), -0.6, 0.3);
    at.put('hut', PINE, -14, p.h + 0.2, -10, { size: [8, 9, 9], seen: 0 }).put('chimney', 'stone', 16, p.h - 1, -17, { size: [5, 13, 4.4], seen: 0 }).put('chimney', 'stone', -20, p.h - 1, -19, { size: [4, 11, 3.6], seen: 0 });
    at.put('table', 'wood', 8, p.h + 0.3, -2, { shade: 1.4 }); for (const z of [-4.6, 0.6]) at.put('bench', 'wood', 8, p.h + 0.3, z, { shade: 1.4 });
    fly(at, 0, p.h, 13, c, { tall: 30, long: 20 });
    b.put('yard', GROUND, 0, 0.05, -30, { size: [88, 0.2, 76], seen: 0 });
    const barn = shed(b.from(-12, 0, -56), 44, 22, 12, PINE, [-11, 11]); barn.front.put('trough', 'stone', 0, 0, 5).put('hitchrail', 'wood', 25, 0, 9); barn.left.put('window-small', 'wood', 0, 14, 0.1);
    for (const [x, z] of [[22, -4], [24.6, -3], [23.4, -6.4]]) b.put('barrel', 'wood', x, 0, z, { shade: 1.2 });
    b.put('firewood', 'wood', -18, 0, 2.2, { turn: Math.PI, size: [10, 5, undefined] });
  },
};

export const chandler: Building = {
  id: 'gulls-feast', name: 'The chandler’s shop in the Gull’s Feast', place: 'bandar-eban', ground: [64, 100],
  sign: { what: 'Three candles burn on the banner.', basis: 'guess', why: 'The shop is in the book and its banner is not.' },
  says: [
    { what: 'The building is narrow, with the shop below, a stair on the right, and two rooms above.', basis: 'book', src: book(['TGS', 32]) },
    { what: 'A small alcove at the front sells candles of every size and shape. Behind it are the dipping barrels.', basis: 'book', src: book(['TGS', 32]) },
    { what: 'A back room gives on an alley.', basis: 'book', src: book(['TGS', 32]) },
    { what: 'Under a rug in the front is a trapdoor to a stone cellar with two cells, where Lady Chadmar kept prisoners. Nothing shows of it outside, so nothing of it is drawn.', basis: 'book', src: book(['TGS', 32]) },
    WALK, SQUARE, BANNERS,
    { what: 'The fishermen dump their waste near by, and the quarter stinks of it.', basis: 'book', src: book(['TGS', 32]) },
    { what: 'Tubs and barrels in the alley, and racks of fish next door.', basis: 'guess', why: 'What such a shop and such neighbours would put outside.' },
  ],
  build(b) {
    const at = b.from(0, 0, 12), p = box(19, 36, 20.5, 2, 'wood'), s = shell(at, p, { shade: 1.1, roofShade: 0.8 }), { high } = clear(p, 0);
    s.front.put('shopfront', 'wood', -2.9, 1.05, 0.15, { size: [11, high - 0.3, undefined], shade: 1.25 }).put('candles', 'whitestone', -2.9, 5.6, 0.4, { size: [9.6, undefined, undefined], seen: 1.5 }).put('door', 'wood', 6.1, 1.05, 0.15, { size: [4.4, high - 0.1, undefined], shade: 1.2 });
    windows(p, s.front, p.w, 2, 'wood', (k, i) => !k || i === 1, 1.3);
    hang(s.front, 5.4, p.h / 2 + 0.6, p.h / 2 - 2, { cloth: GOLD, ink: BLACK, mark: 'mark-candles', light: 0.95 }, 5.6);
    boardwalk(p, s, 'wood', 14, 1.05);
    for (const side of [s.left, s.right]) windows(p, side, p.deep, 2, 'wood', (k) => !k, 1.2);
    windows(p, s.back, p.w, 2, 'wood', (k, i) => !k && i === 0, 1.2); s.back.put('door', 'wood', -4.5, 0.4, 0.2, { size: [4.4, 7.2, undefined], shade: 1.1 });
    at.put('hut', 'wood', 3.6, p.h + 0.2, -9, { size: [5.4, 7, 7], seen: 5 }).put('chimney', 'stone', -5, p.h - 1, -13, { size: [4, 11, 3.6], seen: 0 });
    fly(at, -4, p.h, 11, { cloth: GOLD, light: 0.9 }, { tall: 17, long: 10 });
    b.put('yard', GROUND, 0, 0.05, -24, { size: [58, 0.2, 42], seen: 0 });
    for (const [x, z] of [[5, -9], [2.2, -10.2], [6.4, -12]]) b.put('barrel', 'wood', x, 0, z, { shade: 1.1 });
    b.put('tub', 'wood', -8, 0, -14, { shade: 1.1 }).put('tub', 'wood', -13.5, 0, -12, { shade: 0.95 });
    for (const [x, z, t] of [[22, 2, 1.5], [22, -14, 1.6], [-20, -32, 0.2], [14, -36, -0.1]]) b.put('fish-rack', 'wood', x, 0, z, { turn: t, shade: 1.05 });
  },
};

const WHITEWASH: Say = { what: 'It is washed a crisp white, and wooden pillars line the landing at the top of its steps.', basis: 'book', src: book(['TGS', 29], ['TGS', 32]) };
export const mansion: Building = {
  id: 'chadmar-mansion', name: 'Lady Chadmar’s mansion', place: 'bandar-eban', ground: [300, 410],
  sign: { what: 'Over the roof a banner of brilliant gold and black flies from a tall mast, for House Chadmar.', basis: 'book', src: book(['TGS', 29]) },
  says: [
    { what: 'It is nearly a palace. The homes of the Council of Merchants are said to outdo the king’s own.', basis: 'book', src: book(['TGS', 29]) },
    WHITEWASH,
    { what: 'On the floor above is a sitting room with four broad windows, so large that one could walk out through any of them.', basis: 'book', src: book(['TGS', 29]) },
    { what: 'Iron gates open on wide grounds, where a drive leads up to the door past empty flower beds and lawns more brown than green.', basis: 'book', src: book(['TGS', 29]) },
    { what: 'Along both sides of the lawn are Aryth yews, clipped into fanciful animals.', basis: 'book', src: book(['TGS', 29], ['TGS', 32]) },
    { what: 'Round the back, past the stable, the gatekeeper has a cottage, one storey of painted yellow wood under thatch.', basis: 'book', src: book(['TGS', 37]) },
    { what: 'The entry is white marble, and the sitting room beside it is in deep reds.', basis: 'book', src: book(['TGS', 37]) },
    { what: 'It has two pale towers with slender, pointed domes.', basis: 'inferred', src: book(['CoT', 'prologue'], ['TGS', 29]), why: 'Lady Osana’s lodge has them, and is said to fit among the palaces of Bandar Eban. This house is nearly one.' },
    { what: 'A third storey, two wings, and which beasts the yews are.', basis: 'guess', why: 'The books tell of two floors and of no plan.' },
  ],
  build(b) {
    const W = 'whitestone', at = b.from(0, 0, -62), p = box(84, 56, 41, 3, W), s = shell(at, p), one = p.h / 3;
    // The landing: steps, a floor of boards, and a row of pillars under a broad balcony.
    const f = s.front, out = 15, floor = 3.4, long = 66, deck = one + 1.4;
    f.put('block', W, 0, 0, out / 2, { size: [long, floor, out], seen: 0, shade: 0.97 }).bays('ridge', W, long, floor - 2.3, { z: out, size: [undefined, undefined, 1.4] });
    for (let i = 0; i < 5; i++) f.put('box', W, 0, 0, out + 1 + i * 1.3, { size: [26 + i * 1.6, floor * (1 - (i + 0.6) / 5.6), 1.6], seen: 2, shade: 1 - 0.02 * (i % 2) });
    for (let i = 0; i < 8; i++) f.put('pillar', W, (i / 7 - 0.5) * (long - 4), floor, out - 1.8, { size: [2.5, deck - 1.6 - floor, 2.5], seen: 0 });
    f.put('box', W, 0, deck - 1.6, out / 2, { size: [long, 1.6, out], seen: 0, shade: 0.98 }); f.bays('ridge', W, long + 2, deck - 2.2, { z: out, size: [undefined, undefined, 1.5], seen: 0 }); f.bays('rim', W, long, deck, { z: out - 0.3, size: [undefined, 3.3, undefined], seen: 0 });
    for (const e of [-1, 1]) f.from((e * long) / 2, 0, out / 2, e < 0 ? Math.PI / 2 : -Math.PI / 2).bays('rim', W, out, deck, { size: [undefined, 3.3, undefined], seen: 0 });
    f.put('door', 'wood', 0, floor, 0.3, { size: [7.2, 9.2, undefined], shade: 1.7 });
    for (const x of [-27, -18, -9, 9, 18, 27]) f.put('window', 'wood', x, floor + 2, 0.2, { size: [6, 6.6, undefined], shade: 1.3 });
    for (const x of [-6, 6]) lamp(f, x, floor + 6, 0.3);
    for (const x of [-15, -5, 5, 15]) f.put('window-door', 'wood', x, deck, 0.2, { size: [7.4, 9.6, undefined], shade: 1.3 });
    for (const x of [-24, 24]) f.put('window', 'wood', x, deck + 2, 0.2, { shade: 1.3 });
    for (let i = 0; i < 7; i++) f.put('window', 'wood', (i - 3) * 9, one * 2 + 3.4, 0.2, { size: [6, 6.8, undefined], shade: 1.3 });
    windows(p, s.back, p.w, 7, 'wood', (k, i) => !k && i === 3, 1.3); s.back.put('door', 'wood', 0, 0.5, 0.2, { size: [6, 8.6, undefined], shade: 1.3 }).put('steps', 'stone', 0, -0.6, 0.3);
    const gold = { cloth: GOLD, ink: BLACK, mark: 'mark-star', light: 1.2 };
    for (const e of [-1, 1]) {
      const wing = at.from(e * 65, 0, -4), q = box(50, 44, 27, 2, W), t = shell(wing, q), outer = e < 0 ? t.left : t.right;
      windows(q, t.front, q.w, 4, 'wood', undefined, 1.3); windows(q, t.back, q.w, 4, 'wood', undefined, 1.3); windows(q, outer, q.deep, 4, 'wood', undefined, 1.3);
      hang(t.front, 0, 8, 17.5, gold, 7.4); wing.put('chimney', 'stone', e * 14, 26, -14, { size: [5, 12, 4.4], seen: 0 });
      at.put('turret', W, e * 41, 0, 25, { size: [15, 39, 15], seen: 0, shade: 0.99 }).put('turret', W, e * 41, 38, 25, { size: [13.4, 15, 13.4], seen: 0 }).put('dome-slender', GOLD, e * 41, 52.6, 25, { size: [14, 31, 14], seen: 0 });
    }
    at.put('hut', W, -18, 41.2, -14, { size: [8, 9, 10], seen: 0 }); for (const x of [-32, 30]) at.put('chimney', 'stone', x, 40, -20, { size: [5.2, 13, 4.6], seen: 0 });
    fly(at, 0, 41, 6, gold, { tall: 44, long: 26, bars: BLACK, turn: 0.45 });

    // The grounds.
    const bed = (x: number, z: number, long: number, turn = 0) => b.put('bed', 'stone', x, 0, z, { size: [long, undefined, undefined], turn }).put('soil', WOOD, x, 0, z, { size: [long - 0.8, undefined, undefined], turn, shade: 0.85 });
    for (const e of [-1, 1]) {
      b.put('block', WORN, e * 78, 0, 88, { size: [128, 0.5, 186], seen: 0, shade: 1.02 });
      for (const [x, z, w] of [[60, 130, 46], [96, 70, 38]]) b.put('yard', GRASS, e * x, 0.5, z, { size: [w, 0.25, w * 0.7], seen: 0, turn: x, shade: 1.1 });
      for (let i = 0; i < 5; i++) b.put(['yew-horse', 'yew-swan', 'yew-hare'][(i + (e > 0 ? 1 : 0)) % 3], YEW, e * 126, 0.4, 16 + i * 35, { turn: e > 0 ? Math.PI : 0, size: undefined, seen: 5, shade: b.between(1.05, 1.25) });
      for (let i = 0; i < 3; i++) bed(e * 19, 34 + i * 54, 35, Math.PI / 2);
      bed(e * 48, -16, 26);
    }
    b.put('strip', 'road', 0, 0.1, 92, { size: [20, 0.5, 206], seen: 0 }).put('yard', 'road', 0, 0.15, -6, { size: [60, 0.5, 32], seen: 0 });
    const g = 196, x0 = 144, back = -196, posts = (x: number, z: number) => b.put('gatepost', W, x, 0, z, { size: [2.4, 9.4, 2.4], seen: 4 });
    for (const e of [-1, 1]) {
      b.put('gatepost', W, e * 11.5, 0, g, { size: [4.4, 17, 4.4], seen: 0 });
      b.from(e * 9.4, 0, g, e < 0 ? -1.1 : Math.PI + 1.1).put('iron-gate', DARK, 4.6, 0, 0, { seen: 0 }); // thrown open, inwards
      const n = 3, a = 13.5, one2 = (x0 - a) / n; for (let i = 0; i < n; i++) { b.from(e * (a + (i + 0.5) * one2), 0, g).bays('iron-fence', DARK, one2, 0, { seen: 5 }); posts(e * (a + (i + 1) * one2), g); }
      const m = 7, two = (g - back) / m; for (let i = 0; i < m; i++) { b.from(e * x0, 0, back + (i + 0.5) * two, Math.PI / 2).bays('iron-fence', DARK, two, 0, { seen: 5 }); posts(e * x0, back + i * two); }
    }
    for (let i = 0; i < 6; i++) { b.from(-120 + i * 48, 0, back).bays('iron-fence', DARK, 48, 0, { seen: 5 }); if (i) posts(-144 + i * 48, back); }
    b.put('yard', GROUND, -20, 0.05, -130, { size: [210, 0.25, 78], seen: 0 });
    const barn = shed(b.from(-72, 0, -168), 76, 28, 14, W, [-26, 0, 26]); for (const x of [-13, 13]) barn.front.put('window-small', 'wood', x, 6, 0.3, { shade: 1.2 });
    b.put('strip', GROUND, 102, 0.1, -60, { size: [8, 0.25, 140], seen: 0 });
    cottage(b.from(92, 0, -158), { ...box(32, 22, 9.8, 1, YELLOW, THATCH), rise: 17 });
  },
};
