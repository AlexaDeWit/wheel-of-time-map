// The inn of the village on Almoth Plain where Geofram Bornhald rides in.
import { PLASTER, TURF, GROUND } from '../../layers/settlements/kits';
import { signs, type Building } from '../format';
import { lamp, spread } from '../toman-head/build';
import { BLUE, DRIFT, EVERGREEN, WHITE, WOOD } from '../toman-head/mats';
import { SAYS, shell, worn } from './houses';

export const inn: Building = {
  id: 'almoth-plain-inn', name: 'The inn of a village on Almoth Plain', place: null, ground: [120, 170],
  sign: { what: 'One tree on open ground.', basis: 'guess', why: 'The book gives neither its name nor its sign. The plain is mostly grass.' },
  says: [
    SAYS.plaster,
    { what: 'It faces the village green, with the well close by.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
    { what: 'The street is bare earth.', basis: 'book', src: [{ book: 'TGH', ch: 29 }] },
    SAYS.thatch,
    { what: 'Two storeys, a chimney at each end, and a stable behind.', basis: 'guess', why: 'The book looks at it only in passing.' },
  ],
  build(b) {
    const m = { w: 64, deep: 28, h: 19, rise: 22, storeys: 2 }, at = b.from(0, 0, -8), s = shell(at, m, [-0.42, 0.42]), xs = spread(6, m.w * 0.95), door = 2;
    xs.forEach((x, i) => {
      if (i !== door) s.front.put('window', BLUE, x, 3, 0.1, { shade: 1.1 }); s.front.put('window', BLUE, x, 12, 0.1, { shade: 1.1 });
      if (i !== 3) s.back.put('window', BLUE, x, 3, 0.1, { shade: 1.1 }); if (i % 2) s.back.put('window', BLUE, x, 12, 0.1, { shade: 1.1 });
    });
    for (const k of ['left', 'right'] as const) { for (const y of [3, 12]) s[k].put('window', BLUE, 5, y, 0.1, { shade: 1.1 }); s[k].put('prop', PLASTER, -10, 0, 0, { size: [undefined, 9, undefined] }); s[k].put('window-small', BLUE, 0, m.h + 5, 0.05); }
    s.front.put('door', BLUE, xs[door], 0.6, 0.1, { size: [5.4, 8, undefined], shade: 1.15 }).put('steps', 'stone', xs[door], -0.5, 0.2, { size: [6.2, undefined, undefined] }); s.back.put('door', WOOD, xs[3], 0.5, 0.1);
    lamp(s.front, xs[door] - 4.2, 5.4);
    signs(s.front, xs[door] + 5.4, 9.8, [['tree-crown', EVERGREEN, 1.2], ['tree-trunk', WOOD, 0.7], ['tree-grass', TURF, 1.1]], WHITE);
    worn(s.back, b, m.w, [xs[3]], 0.4); for (const x of [xs[0], xs[4]]) s.front.put('bench', DRIFT, x, 0, 1.5); s.front.put('hitchrail', WOOD, xs[4] + 2, 0, 9);
    b.put('yard', GROUND, 0, 0, 15, { size: [104, 0.1, 22], seen: 0 }).put('yard', TURF, 0, 0, 54, { size: [108, 0.1, 58], seen: 0 });
    b.put('well', 'stone', -14, 0, 38); for (const [x, z, t] of [[44, 74, 24], [-46, 66, 22]]) b.put('trunk', 'trunk', x, 0, z, { size: [1.9, t * 0.5, 1.9], seen: 0 }).put('crown', 'leaf', x, t * 0.3, z, { size: [t * 0.75, t * 0.72, t * 0.75], seen: 0 });
    const t = { w: 50, deep: 22, h: 10, rise: 17, storeys: 1 }, y = b.from(0, 0, -66), w = shell(y, t, []);
    b.put('yard', GROUND, 0, 0, -38, { size: [88, 0.1, 34], seen: 0 });
    for (const x of [-12, 12]) w.front.put('barn-door', WOOD, x, 0, 0.1, { size: [9, 8.6, undefined] }); for (const x of [-21, 0, 21]) w.front.put('window-small', WOOD, x, 5, 0.1);
    worn(w.left, b, t.deep, [], 0.9); b.put('haystack', DRIFT, 42, 0, -60, { size: [13, 12, 13], shade: 1.3 }); w.front.put('trough', 'stone', 0, 0, 5);
  },
};
