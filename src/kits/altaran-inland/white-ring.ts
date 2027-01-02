// The White Ring in Maderin, on a winding street, where Tuon wanted to see a hell.
import { BRICK, GROUND, TILE } from '../../layers/settlements/kits';
import { signs, type Building } from '../format';

const W = 58, D = 36, LOW = 12.5, UP = 10.5, H = LOW + 2 * UP;

export const whiteRing: Building = {
  id: 'white-ring', name: 'The White Ring', place: 'maderin', ground: [90, 90],
  sign: { what: 'The ring is of white lace with a frill. It is, in fact, a garter.', basis: 'book', src: [{ book: 'KoD', ch: 11 }] },
  says: [
    { what: 'The inn is brick, three floors of it, and under the painted sign the door is red.', basis: 'book', src: [{ book: 'KoD', ch: 11 }] },
    { what: 'Its street winds, and a man with his arms spread reaches past both its sides.', basis: 'book', src: [{ book: 'KoD', ch: 11 }] },
    { what: 'The roof is tiled.', basis: 'inferred', src: [{ book: 'KoD', ch: 11 }], why: 'The buildings on the main street have them.' },
    { what: 'Windows, chimneys, the yard behind, and all sizes.', basis: 'guess', why: 'None are told.' },
  ],
  build(b) {
    b.put('strip', 'stone', 0, 0, 20.6, { size: [84, 0.12, 5], seen: 0 }).put('yard', GROUND, 0, 0, -28, { size: [70, 0.1, 24], seen: 0 });
    const s = b.walls(W, D), rise = 14.5;
    b.put('body', BRICK, 0, 0, 0, { size: [W, H, D], seen: 0 });
    b.roof('tiles', TILE, { w: W, deep: D, rise, up: H }).gables(BRICK, { w: W, deep: D, rise, up: H });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      const wide = k === 'front' || k === 'back' ? W : D;
      s[k].bays('footing', 'stone', wide, 0, { size: [undefined, 2], shade: 0.95 });
      for (const y of [LOW, LOW + UP]) s[k].put('box', 'stone', 0, y - 0.5, 0.1, { size: [wide + 0.6, 0.8, 0.8], shade: 1.1 });
      const at = wide === W ? [-23, -13.8, -4.6, 4.6, 13.8, 23] : [-10, 0, 10];
      for (const f of [0, 1]) for (const x of at) s[k].put('arch-window', 'wood', x, LOW + f * UP + 2.1, 0.3, { size: [3.9, 6.2, undefined], shade: 1.25 });
      for (const x of k === 'front' ? [-22, -12, 12, 22] : k === 'back' ? [-20, 6, 20] : [-9, 9]) s[k].put('arch-window', 'wood', x, 3, 0.3, { size: [k === 'front' ? 6 : 4.2, 7.4, undefined], shade: 1.25 });
    }
    s.front.put('arch-door', TILE, 0, 0.6, 0.3, { size: [5.8, 9.6, 0.8], shade: 1.1 }).put('steps', 'stone', 0, -0.3, 0.3, { size: [6, undefined, undefined] });
    signs(s.front, 0, 11.6, [['emblem-garter', 'whitestone', 1.15]], 'wood');
    for (const x of [-4.8, 4.8]) s.front.put('lantern', 'metal', x, 7, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x, 7.15, 1.3, { seen: 1 });
    s.back.put('door', 'wood', -7, 0.4, 0.3, { shade: 1.1 }).put('steps', 'stone', -7, -0.5, 0.3);
    for (const x of [-19, 19]) b.put('chimney-brick', BRICK, x, H + 8, -3, { size: [4, 13, 3.4], seen: 0 });
    for (const [x, z] of [[1, 2], [3.5, 2.2], [2.2, 4.4]]) s.back.put('barrel', 'wood', x, 0, z, { shade: b.between(0.95, 1.2) });
    s.back.put('firewood', 'wood', 13.5, 0, 1, { size: [8, undefined, undefined] });
  },
};
