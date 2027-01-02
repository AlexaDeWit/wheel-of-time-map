// What stands in the middle of the Mol Hara: a queen of old over her fountain. The square itself is laid out in layers/settlements/ebou-dar.ts.
import type { Building } from '../format';
import { paved } from './houses';
import { PLASTER, WATER } from './stuffs';

/** Feet from the square to her feet, and how tall she is. */
const FOOT = 21, TALL = 14.6;

export const molHara: Building = {
  id: 'mol-hara', name: 'The Mol Hara', place: 'ebou-dar', ground: [64, 64], sign: null,
  says: [
    { what: 'The square before the Tarasin Palace has a statue in its middle, over a fountain. It is of Queen Nariene, more than two spans tall.', basis: 'book', src: [{ book: 'LoC', ch: 47 }, { book: 'ACoS', ch: 17 }, { book: 'ACoS', ch: 39 }] },
    { what: 'Her pedestal is taller than she is. One arm points south to the sea.', basis: 'book', src: [{ book: 'LoC', ch: 47 }] },
    { what: 'The basin has eight sides and stands on two steps. Her pedestal is 20 feet high.', basis: 'guess', why: 'The books give her height in spans and say no more of the fountain than that it is there.' },
  ],
  build(b) {
    for (const [wide, y] of [[62, 0], [54, 0.7]] as const) b.put('block', PLASTER, 0, y, 0, { size: [wide, 0.7, wide], seen: 0, shade: 0.9 });
    paved(b, PLASTER, 53, 53, 1.3, 0.85);
    b.put('basin', PLASTER, 0, 1.4, 0, { size: [47, 3.6, 47], seen: 0 }).put('water', WATER, 0, 3.9, 0, { size: [40.4, undefined, 40.4], seen: 0 });
    b.put('pedestal', PLASTER, 0, 1.6, 0, { size: [11, FOOT - 1.6, 11], seen: 0 }).put('statue', PLASTER, 0, FOOT, 0, { size: [6.8, TALL, 6.8], seen: 0 });
    // Water falls from the foot of the pedestal on all four sides.
    for (let i = 0; i < 4; i++) { const at = b.from(0, 0, 0, (i * Math.PI) / 2); at.put('box', PLASTER, 0, 7, 5.2, { size: [2.6, 1, 2.4], seen: 2 }).put('box', WATER, 0, 3.6, 6.1, { size: [1.5, 3.9, 0.5], seen: 2, shade: 1.3 }); }
  },
};
