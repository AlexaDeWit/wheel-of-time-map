// Taren Ferry: the landing with its rope ferry, and the inn of the village on its high redstone.
import { Biome } from '../../contracts';
import { DARK, GROUND as YARD, LANE, THATCH, WATER, type Mat } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';

export const REDSTONE: Mat = `stone|${Biome.Rock}`;
const TURF: Mat = `leaf|${Biome.Grassland}`, MUD: Mat = `road|${Biome.City}`, HEMP: Mat = 'sail';
const book = (ch: number, ...more: [string, number][]) => [{ book: 'EotW', ch }, ...more.map(([b, c]) => ({ book: b, ch: c }))];

export const landing: Building = {
  id: 'taren-ferry-landing', name: 'The ferry at Taren Ferry', place: 'taren-ferry', ground: [150, 240], sign: null,
  says: [
    { what: 'A landing of wooden planks, like a bridge that goes nowhere but to the ferryboat. Two heavy ropes are tied to great posts at its end, and run out over the water to the far side.', basis: 'book', src: book(12) },
    { what: 'The ferry is a wooden barge with high sides. A ramp lets horses aboard and is then pulled up to shut the end, and there is another at the far end.', basis: 'book', src: book(12) },
    { what: 'One rope runs along each side of the barge. Six haulers, three to a side, take hold of them at the front and walk to the back, and so pull it across. Iron brackets on the sides hold their torches.', basis: 'book', src: book(12) },
    { what: 'The Taren is wide and deep, and nobody could swim against its current. There is a landing on the other bank too, on pilings.', basis: 'book', src: book(12) },
    { what: 'The barge was broken up in a whirlpool on the night that Moiraine and her party crossed. This is how it lay before.', basis: 'book', src: book(12) },
    { what: 'How long the landing and the barge are. The posts stand eleven feet out of the planks.', basis: 'guess', why: 'The barge has to hold seven people with their horses, the ferryman and his six men, with room to walk the ropes. The books give no measures.' },
    { what: 'The low bank, and a shed for ropes.', basis: 'guess', why: 'The books tell of the landing, and not of what stands beside it.' },
  ],
  build(b) {
    const edge = -42, W = 150, land = -119;
    b.put('terrace', TURF, 0, 0, (land + edge - 7) / 2, { size: [W, 6, edge - 7 - land], seen: 0 });
    for (let i = 0; i < 5; i++) if (i !== 2) b.put('terrace-bank', TURF, -60 + i * 30, 0, edge, { seen: 0, turn: 0 });
    b.put('terrace-bank', MUD, 0, 0, edge, { seen: 0, shade: 0.95 });
    b.put('wild-river', WATER, 0, 0, 38, { size: [W, 0.4, 162], seen: 0, shade: 0.9 });
    b.put('box', LANE, 0, 6, -84, { size: [20, 0.1, 70], seen: 0 });
    // The landing: its planks are a foot below the street.
    const at = b.from(0, 0, -16, Math.PI / 2), long = 66; at.bays('landing-stage', 'wood', long, 0, { seen: 0 });
    b.put('box', 'wood', 0, 5, -49.5, { size: [20, 0.5, 3], seen: 0, shade: 0.9 });
    const end = -16 + long / 2;
    for (const s of [-1, 1]) {
      b.put('ferry-post', 'wood', s * 8.6, 4.2, end - 3, { size: [3.2, undefined, 3.2], seen: 0, shade: 0.85 }).put('ferry-post', 'wood', s * 9.6, 3.2, end - 24, { size: [2.1, 9.4, 2.1], shade: 0.9 });
      b.put('post-lashing', HEMP, s * 8.6, 9, end - 3, { size: [3.5, undefined, 3.5], shade: 0.85, seen: 1.5 }).put('ferry-rope', HEMP, s * 8.5, 4.4, end + 47, { seen: 0, shade: 0.8 });
      b.put('lantern', DARK, s * 8.6, 11.5, end - 4.6, { turn: Math.PI });
    }
    // The barge, with its near ramp down on the planks.
    const boat = b.from(0, 0, end + 29.2); boat.put('ferry-barge', 'wood', 0, 0, 0, { seen: 0, shade: 0.92 }).put('ferry-irons', DARK, 0, 0, 0, { seen: 1 });
    for (const s of [-1, 1]) for (const z of [-16, 0, 16]) boat.put('lamplight', 'glow', s * 7.75, 7.9, z, { size: [0.58, 1.15, 0.58], seen: 1.2 });
    // On the bank.
    const shed = b.from(44, 6, -84), S = { w: 26, deep: 16, h: 9, rise: 12.6, up: 9 }, w = shed.walls(S.w, S.deep);
    shed.put('box', 'wood', 0, 0, 0, { size: [S.w, S.h, S.deep], seen: 0 }).roof('thatch', THATCH, S).gables('wood', S);
    for (const [k, l] of [['front', S.w], ['back', S.w], ['left', S.deep], ['right', S.deep]] as const) w[k].bays('boards', 'wood', l, 1, { size: [undefined, 8], seen: 0 }).length && w[k].bays('footing', REDSTONE, l, 0, {});
    w.front.put('barn-door', 'wood', 0, 0, 0.25, { size: [8, 7.6, undefined], shade: 1.1 }).put('barrel', 'wood', 9, 0, 2).put('barrel', 'wood', 11.4, 0, 2.4, { shade: 1.1 });
    for (const [x, z, t] of [[-26, -66, 0.3], [-34, -74, 1.1], [24, -60, -0.2]]) b.put('bench', 'wood', x, 6, z, { turn: t });
    for (const [x, z, k] of [[-58, -92, 30], [-44, -108, 24], [64, -106, 27]]) b.put('trunk', 'trunk', x, 6, z, { size: [1.8, k * 0.5, 1.8], seen: 4 }).put('crown', 'leaf', x, 6 + k * 0.26, z, { size: [k * 0.72, k * 0.8, k * 0.72], seen: 0 });
  },
};

const BASE = 7;
/** A house on its foundation, as they all are there. */
function raised(b: Raise, w: number, deep: number, h: number, rise: number) {
  const low = b.walls(w + 2, deep + 2), up = b.from(0, BASE, 0), walls = up.walls(w, deep);
  b.put('block', REDSTONE, 0, 0, 0, { size: [w + 2, BASE, deep + 2], seen: 0 });
  for (const [k, l] of [['front', w], ['back', w], ['left', deep], ['right', deep]] as const) { low[k].bays('ashlar', REDSTONE, l + 2, 0, { size: [undefined, BASE, undefined], seen: 0 }); low[k].bays('footing', REDSTONE, l + 2.4, BASE - 0.7, { size: [undefined, 1.3], shade: 1.12 }); const n = Math.ceil(h / 11); for (let r = 0; r < n; r++) walls[k].bays('cobble', 'stone', l, (r * h) / n, { size: [undefined, h / n], seen: 0 }); }
  up.put('box', 'stone', 0, 0, 0, { size: [w, h, deep], seen: 0 }).roof('thatch', THATCH, { w, deep, rise, up: h }).gables('stone', { w, deep, rise, up: h });
  return { up, walls };
}
export const ferryInn: Building = {
  id: 'taren-ferry-inn', name: 'The inn at Taren Ferry', place: 'taren-ferry', ground: [110, 130],
  sign: { what: 'The ferry, with two men at the rope.', basis: 'guess', why: 'No book names an inn here. The sign is ours, and so is the thought that there is one: travellers wait for the ferry, and the other large villages of the Two Rivers have inns.' },
  says: [
    { what: 'The houses of Taren Ferry are tall and narrow, and of stone. They stand on high foundations of redstone, because the Taren floods each spring when the snow melts in the Mountains of Mist.', basis: 'book', src: book(11, ['TSR', 1], ['TSR', 53]) },
    { what: 'The front door is about as high over the street as a man’s head, at the top of a stair.', basis: 'inferred', src: book(11), why: 'The ferryman’s house is so, and it is like all the others.' },
    { what: 'Three storeys, and thatch.', basis: 'guess', why: 'Villages of the Two Rivers are thatched, and no roof here is described.' },
    { what: 'A stable behind, lower than the house. In a flood the horses would be led uphill.', basis: 'guess', why: 'The books never mention one.' },
    { what: 'Nearly half the foundations of the village bear only ash and burnt beams in the Wolf Dream, after the Trollocs have come. The empty and fallen forms of this house show that.', basis: 'book', src: [{ book: 'TSR', ch: 53 }] },
  ],
  build(b) {
    const { up, walls: w } = raised(b.from(-8, 0, 28), 44, 30, 28.5, 27), F = 9.5;
    for (let k = 0; k < 3; k++) {
      for (const x of [-15, -5, 5, 15]) { if (k || x !== 5) w.front.put('window', 'wood', x, k * F + 3, 0.3); if (k || x !== -5) w.back.put('window', 'wood', x, k * F + 3, 0.3); }
      for (const side of [w.left, w.right]) for (const x of [-7.4, 7.4]) side.put('window', 'wood', x, k * F + 3, 0.3);
    }
    for (const side of [w.left, w.right]) { side.put('window', 'wood', 0, 31.5, 0.1, { size: [5, 4.2, undefined] }); side.put('window-small', 'wood', 0, 42, 0.1); }
    for (const [wall, x] of [[w.front, 5], [w.back, -5]] as const) wall.put('door', 'wood', x, 0.1, 0.3, { size: [5, 8, undefined], shade: 1.2 }).from(x, -BASE, 0.9).put('steps-stoop', REDSTONE, 0, 0, 0, { seen: 0 });
    w.front.put('lantern', DARK, 9.2, 5.6, 0.3).put('lamplight', 'glow', 9.2, 5.75, 1.3, { seen: 1 });
    signs(w.front, 0, 9.6, [['emblem-barge', 'wood', 0.9], ['emblem-river', WATER, 1.2]]);
    for (const x of [-15, 0, 15]) up.put('chimney', 'stone', x, 28.5 + 16, x ? 3.5 : -3.5, { size: [4.4, 17, undefined], seen: 0, shade: 0.95 });
    b.from(-8, 0, 28).walls(46, 32).front.put('bench', 'wood', -13, 0, 1.6).put('barrel', 'wood', 20, 0, 2); b.from(-8, 0, 28).walls(46, 32).right.put('firewood', 'wood', 0, 0, 0.6, { size: [11, 5, undefined] });
    b.put('yard', YARD, -8, 0, 53, { size: [90, 0.12, 20], seen: 0 }).put('yard', YARD, 0, 0, -16, { size: [84, 0.12, 54], seen: 0 });
    const st = b.from(0, 0, -44), S = { w: 62, deep: 24, h: 11, rise: 20, up: 11 }, sw = st.walls(S.w, S.deep);
    st.put('body', 'wood', 0, 0, 0, { size: [S.w, S.h, S.deep], seen: 0 }).roof('thatch', THATCH, S).gables('wood', S);
    for (const [k, l] of [['front', S.w], ['back', S.w], ['left', S.deep], ['right', S.deep]] as const) { sw[k].bays('boards', 'wood', l, 2.6, { size: [undefined, 8.4], seen: 0 }); sw[k].bays('footing', REDSTONE, l, 0, { size: [undefined, 2.8], seen: 0 }); }
    for (const x of [-16, 16]) sw.front.put('barn-door', 'wood', x, 0, 0.5, { shade: 1.12 }); for (const x of [-27, 0, 27]) sw.front.put('window-small', 'wood', x, 5.4, 0.25);
    sw.right.put('barn-door', 'wood', 0, 11.6, 0.05, { size: [7.8, 7.5, undefined], shade: 0.95 });
    sw.front.put('hitchrail', 'wood', 0, 0, 7).put('trough', 'stone', 0, 0, 10); b.put('well', 'stone', 34, 0, -8);
  },
};
