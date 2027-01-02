// The Golden Barge in So Habor, the grain merchants' inn, with its stableyard to one side.
import { GROUND, SLATE, TILE } from '../../layers/settlements/kits';
import { signs, type Building } from '../format';

const W = 64, D = 40, LOW = 13, UP = 10.5, H = LOW + 2 * UP;

export const goldenBarge: Building = {
  id: 'golden-barge-inn', name: 'The Golden Barge', place: 'so-habor', ground: [160, 100],
  sign: { what: 'A barge carries a high open heap of grain, with a little gilding on the grain and the letters.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
  says: [
    { what: 'The inn looks prosperous, with three storeys of well-cut gray stone under slate.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
    { what: 'The stableyard lies beside the inn.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
    { what: 'The name on the sign is left out here, since nothing in the kits is lettered.', basis: 'guess', why: 'A sign has to read from across a street.' },
    { what: 'The stable, the windows, the chimneys, and all sizes.', basis: 'guess', why: 'None are told.' },
  ],
  build(b) {
    b.put('strip', 'stone', 0, 0, 33, { size: [154, 0.12, 20], seen: 0 }).put('yard', GROUND, 36, 0, -4, { size: [84, 0.1, 66], seen: 0 });
    const inn = b.from(-40, 0, 2), s = inn.walls(W, D), rise = 24;
    inn.put('body', 'stone', 0, 0, 0, { size: [W, H, D], seen: 0 });
    inn.roof('slates', SLATE, { w: W, deep: D, rise, up: H }).gables('stone', { w: W, deep: D, rise, up: H });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      const wide = k === 'front' || k === 'back' ? W : D, at = wide === W ? [-26, -15.6, -5.2, 5.2, 15.6, 26] : [-12, 0, 12];
      for (const [y, h] of [[0, LOW], [LOW, UP], [LOW + UP, UP]]) s[k].bays('ashlar', 'stone', wide, y, { size: [undefined, h > 12 ? 12.6 : h], seen: 0 });
      s[k].bays('footing', 'stone', wide, 0, { size: [undefined, 2.2], shade: 0.9 });
      for (const y of [LOW, LOW + UP]) s[k].put('box', 'stone', 0, y - 0.5, 0.2, { size: [wide + 0.8, 0.9, 0.9], shade: 1.1 });
      for (const f of [0, 1]) for (const x of at) s[k].put('window', 'wood', x, LOW + f * UP + 2.6, 0.35, { size: [5.4, 5, undefined], shade: 1.15 });
      for (const x of k === 'front' ? [-25, -14, 14, 25] : k === 'back' ? [-22, 6, 20] : [-11, 11]) s[k].put('window', 'wood', x, 3.8, 0.35, { size: [6.4, 5.8, undefined], shade: 1.15 });
      if (wide === D) s[k].put('window-small', 'wood', 0, H + 9, 0.15, { shade: 1.1 });
    }
    s.front.put('door', 'wood', 0, 0.7, 0.35, { size: [5.6, 9.2, undefined], shade: 1.3 }).put('steps', 'stone', 0, -0.3, 0.3);
    signs(s.front, 5.2, 12, [['emblem-barge', TILE, 0.9], ['emblem-grain', 'metal', 1.6]]);
    for (const x of [-22, 0, 22]) inn.put('chimney', 'stone', x, H + 13, 0, { size: [4.8, 17, 4.2], seen: 0 });
    s.back.put('door', 'wood', -8, 0.5, 0.35).put('steps', 'stone', -8, -0.4, 0.3);

    // The yard: a stable along its back, and a wall to the street with its gate standing open.
    const S = { w: 62, d: 22, h: 12 }, stable = b.from(40, 0, -25), t = stable.walls(S.w, S.d);
    stable.put('body', 'stone', 0, 0, 0, { size: [S.w, S.h, S.d], seen: 0 });
    stable.roof('slates', SLATE, { w: S.w, deep: 22.5, rise: 12.5, up: S.h }).gables('stone', { w: S.w, deep: S.d, rise: 12, up: S.h });
    for (const k of ['front', 'back', 'left', 'right'] as const) t[k].bays('ashlar', 'stone', k === 'front' || k === 'back' ? S.w : S.d, 0, { size: [undefined, S.h], seen: 0 });
    for (const x of [-20, 0, 20]) t.front.put('barn-door', 'wood', x, 0, 0.35, { shade: 1.15 });
    for (const [x, w] of [[9, 34], [60, 26]]) b.put('box', 'stone', x, 0, 20, { size: [w, 8, 2.2], seen: 0 }).put('box', 'stone', x, 8, 20, { size: [w + 0.4, 0.6, 2.5], shade: 1.1 });
    for (const x of [27, 46]) b.put('box', 'stone', x, 0, 20, { size: [2.6, 10.5, 2.6], seen: 0, shade: 1.06 }).put('box', 'wood', x + (x < 30 ? 1.6 : -1.6), 0.4, 15, { size: [0.4, 7.4, 8.4], shade: 1.1 });
    b.put('trough', 'stone', 20, 0, 4, { size: [8, undefined, undefined] }).put('hitchrail', 'wood', 56, 0, 4);
  },
};
