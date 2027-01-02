// Natrin's Barrow: a fort of the days of Manetheren that kings made their palace, one tower set on another (TGS 37).
import { GROUND, WORN, type Mat } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { book, broadly, lamp } from './build';
import { DARK } from './mats';

const W: Mat = 'whitestone', IRON: Mat = 'wood';
/** Each tower: how wide, how deep, how high, and its storeys. They end 330 feet up. */
const TIERS = [[236, 122, 84, 4], [214, 108, 66, 4], [192, 94, 58, 3], [170, 80, 50, 3], [148, 66, 42, 2], [126, 52, 30, 1]] as const;
/** Feet between the middles of two windows. */
const BAY = 24;

export const barrow: Building = {
  id: 'natrins-barrow-palace', name: 'Natrin’s Barrow', place: 'natrins-barrow', ground: [440, 430], sign: null,
  says: [
    { what: 'It is one great building of white stone, tall and rectangular. Several towers stand on top of each other, and each is a little narrower than the one under it.', basis: 'book', src: book(['TGS', 37]) },
    { what: 'It was built to watch the passes of the Mountains of Mist, against an attack out of Manetheren. Much later a king turned the fort into a palace.', basis: 'book', src: book(['TGS', 37]) },
    { what: 'Men with halberds walk the battlements. Lights show in windows from one end to the other.', basis: 'book', src: book(['TGS', 37]) },
    { what: 'Hunters ride in through the gates, women fetch water from the lake in buckets, and wood is cut near by.', basis: 'book', src: book(['TGS', 37]) },
    { what: 'Inside, the walls have arches of dark hardwood, and mother-of-pearl and gold are set into the marble of the floors.', basis: 'book', src: book(['ToM', 'prologue']) },
    { what: 'It is some hundreds of feet high.', basis: 'inferred', src: book(['TGS', 37]), why: 'The book counts its stone in hundreds of feet, and does not say in which direction.' },
    { what: 'That there are six towers, their sizes, the rows of windows, and gates that look down on the lake.', basis: 'guess', why: 'None of this is told. From across the lake Min can see both the gates and the people on the path to the water.' },
  ],
  build(b) {
    b.put('yard', WORN, 0, 0.04, 108, { size: [150, 0.2, 90], seen: 0 }).put('strip', GROUND, 0, 0.05, 146, { size: [18, 0.3, 36], seen: 0 });
    let up = 0;
    for (const [k, [w, d, h, storeys]] of TIERS.entries()) {
      const at = b.from(0, up, 0), s = at.walls(w, d), one = h / storeys;
      at.put('block', W, 0, 0, 0, { size: [w, h, d], seen: 0 });
      for (const [side, wide] of [[s.front, w], [s.back, w], [s.left, d], [s.right, d]] as const) {
        const small = h < 40, n = Math.max(1, Math.round(wide / (small ? 50 : 92))), each = wide / n, front = side === s.front;
        for (let i = 0; i < n; i++) side.put(small ? 'ashlar-great' : 'ashlar-vast', W, (i + 0.5) * each - wide / 2, 0, 0, { size: [each, h - 5, undefined], seen: 0 });
        if (!k) side.bays('batter', W, wide, 0, { size: [undefined, 11, undefined], seen: 0 });
        broadly(side, 'corbels', W, wide, h - 5, { most: 1.5, seen: 4 });
        // Few and narrow where somebody could climb in, wide above.
        const m = Math.floor((wide - 14) / BAY), low = k ? 0 : 1;
        for (let f = low; f < storeys; f++) for (let i = 0; i < m; i++) {
          const x = (i - (m - 1) / 2) * BAY, y = f * one + (one - 7.4) * 0.45;
          if (front && !k && f === 1 && Math.abs(x) < 24) continue;
          if (!k && f === 1) { if (i % 2) side.put('arrowslit', W, x, y, 0.5, { seen: 3 }); } else side.put('window', W, x, y, 0.6, { size: [6, 7.4, undefined], seen: 2.5 });
        }
        side.from(0, h, 1.6).bays('battlement', W, wide + 3, 0, { seen: 0 });
      }
      at.put('box', W, 0, h - 0.6, 0, { size: [w + 5, 0.7, d + 5], seen: 0, shade: 0.86 });
      up += h;
    }
    // The gates, in a porch of their own as deep as a wall.
    const gate = b.from(0, 0, TIERS[0][1] / 2 + 6);
    for (const x of [-23, 23]) gate.put('block', W, x, 0, 2, { size: [21, 46, 20], seen: 0 }).from(x, 46, 11).bays('battlement', W, 21, 0, { seen: 0 });
    gate.put('block', W, 0, 27, 0, { size: [26, 13, 14], seen: 0 }).put('archway', W, 0, 0, 6, { size: [25, 30, undefined], seen: 0 }).put('box', DARK, 0, 0, -3, { size: [15, 20, 0.6], seen: 0, shade: 0.3 });
    gate.from(0, 40, 6).bays('battlement', W, 25, 0, { seen: 0 });
    for (const e of [-1, 1]) { gate.from(e * 7.5, 0.2, 5, e < 0 ? -1.2 : Math.PI + 1.2).put('gate-leaf', IRON, 3.6, 0, 0, { size: [7.2, 18, undefined], seen: 0 }); lamp(gate, e * 15, 13, 12.3); }
    // A tree being cut up for the hearths, and where the horses wait.
    b.put('firewood', 'wood', 96, 0, 100, { size: [10, 6, undefined] }).put('firewood', 'wood', 112, 0, 102, { turn: 0.3 }).put('hitchrail', 'wood', -62, 0, 96).put('hitchrail', 'wood', -48, 0, 96).put('trough', 'stone', -55, 0, 104).put('well', 'stone', 60, 0, 122);
  },
};
