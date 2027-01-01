// The Little Tower in Salidar: an abandoned inn that the rebel sisters mended and ruled from.
import { GROUND, THATCH } from '../../layers/settlements/kits';
import { signs, type Building } from '../format';

const W = 46, D = 46, FLOOR = 11, H = 3 * FLOOR;

export const littleTower: Building = {
  id: 'little-tower', name: 'The Little Tower', place: 'salidar', ground: [130, 160],
  sign: { what: 'An old board, bleached until nobody can tell what was on it.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
  says: [
    { what: 'The largest of Salidar’s three old inns, a three-storey cube of stone under new thatch.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }, { book: 'LoC', ch: 15 }] },
    { what: 'Stone posts with iron rings stand before it for the horses.', basis: 'book', src: [{ book: 'TFoH', ch: 26 }] },
    { what: 'The back door opens on the yard. In its middle is the stump of a great tree, and there is a stone stable under thatch without doors.', basis: 'book', src: [{ book: 'TFoH', ch: 50 }] },
    { what: 'The stones are rounded, as in the village’s houses.', basis: 'inferred', src: [{ book: 'TFoH', ch: 26 }], why: 'The houses beside it are built so. The inns are only called stone.' },
    { what: 'All sizes, the windows and the chimneys.', basis: 'guess', why: 'None are told, but for the three storeys.' },
  ],
  build(b) {
    b.put('yard', GROUND, 0, 0, 0, { size: [120, 0.1, 148], seen: 0 });
    const inn = b.from(0, 0, 34), s = inn.walls(W, D), rise = 30;
    inn.put('body', 'stone', 0, 0, 0, { size: [W, H, D], seen: 0 });
    inn.roof('thatch', THATCH, { w: W, deep: D, rise, up: H }).gables('stone', { w: W, deep: D, rise, up: H });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      for (let f = 0; f < 3; f++) s[k].bays('cobble', 'stone', W, f * FLOOR, { size: [undefined, FLOOR], seen: 0 });
      s[k].bays('footing', 'stone', W, 0, { size: [undefined, 1.8], shade: 0.9 });
      for (let f = 0; f < 3; f++) for (const x of [-16.5, -5.5, 5.5, 16.5]) { if (!f && (k === 'front' || k === 'back') && Math.abs(x) < 6) continue; s[k].put('window', 'wood', x, f * FLOOR + 3.6, 0.3, { size: [5.2, 4.6, undefined], shade: 1.1 }); }
      if (k === 'left' || k === 'right') for (const x of [-5, 5]) s[k].put('window-small', 'wood', x, H + 7, 0.1, { shade: 1.1 });
    }
    s.front.put('door', 'wood', 0, 0.7, 0.3, { size: [5.6, 8.6, undefined], shade: 1.25 }).put('steps', 'stone', 0, -0.3, 0.3);
    s.back.put('door', 'wood', 0, 0.7, 0.3, { shade: 1.05 }).put('steps', 'stone', 0, -0.3, 0.3);
    signs(s.front, 0, 10.6, [], 'wood');
    for (const x of [-15, 15]) inn.put('chimney', 'stone', x, H + 15, -3, { size: [5.2, 19, 4.6], seen: 0 });
    for (const x of [-20, -13, 13, 20]) s.front.put('hitch-post', 'stone', x, 0, 13);
    s.front.put('bench', 'wood', -9.5, 0, 1.8, { size: [6, undefined, undefined] });

    // The stable across the yard, open to it, and the stump between them.
    const S = { w: 54, d: 24, h: 11 }, stable = b.from(0, 0, -56), t = stable.walls(S.w, S.d);
    stable.put('body', 'stone', 0, 0, 0, { size: [S.w, S.h, S.d], seen: 0 });
    stable.roof('thatch', THATCH, { w: S.w, deep: S.d, rise: 17, up: S.h }).gables('stone', { w: S.w, deep: S.d, rise: 17, up: S.h });
    for (const k of ['front', 'back', 'left', 'right'] as const) t[k].bays('cobble', 'stone', k === 'front' || k === 'back' ? S.w : S.d, 0, { size: [undefined, S.h], seen: 0 });
    for (const x of [-17, 0, 17]) { t.front.put('box', 'stone', x, 0, 0.32, { size: [10, 8.8, 0.2], shade: 0.2, seen: 0 }); for (const e of [-1, 1]) t.front.put('box', 'wood', x + e * 5.2, 0, 0.4, { size: [0.8, 9, 0.7], shade: 1.1 }); t.front.put('box', 'wood', x, 8.8, 0.4, { size: [12, 0.9, 0.9], shade: 1.1 }); }
    b.put('stump', 'wood', 0, 0, -16, { shade: 1.25 });
    b.put('trough', 'stone', 34, 0, -38, { size: [8, undefined, undefined] }).put('firewood', 'wood', -14, 0, 10, { size: [9, undefined, undefined], turn: Math.PI });
    for (const [x, z, h] of [[-52, -20, 34], [-46, -44, 28], [48, -14, 38], [50, 30, 30]]) b.put('trunk', 'trunk', x, 0, z, { size: [h * 0.06, h * 0.5, h * 0.06], seen: 0 }).put('crown', 'leaf', x, h * 0.3, z, { size: [h * 0.5, h * 0.72, h * 0.5], seen: 0, shade: 0.92 });
  },
};
