// The Origan Gate, one of the ways through the white wall round Caemlyn's Inner City.
import type { Mat } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { book, SIZES } from './inns';
import { DARK } from './mats';
import { ORIGAN } from './more-parts';
import { GRAY } from './palace-build';

const WHITE: Mat = 'whitestone', WALL = 38, THICK = 14;
export const origan: Building = {
  id: 'origan-gate', name: 'The Origan Gate', place: 'caemlyn', ground: [250, 130], sign: null,
  says: [
    { what: 'An arch of white marble leads through the wall of the Inner City. The book calls it great.', basis: 'book', src: book('LoC', 46) },
    { what: 'People, carts and wagons stream through it all day. Aielmen watch them while the city is in Rand’s hands.', basis: 'book', src: book('LoC', 46) },
    { what: 'The wall round the Inner City is white, with streaks of silver, and has towers. It runs up and down over hills.', basis: 'book', src: book('EotW', 35, ['TPoD', 28]) },
    { what: 'Sprigs of origan are carved over the arch, with their leaves and flowers.', basis: 'guess', why: 'The books never say why the gate has its name. Origan is an old name for oregano, which is a herb of the kitchen and of the healer.' },
    { what: 'Half columns, a plain attic above, and gates of pale metal that stand open.', basis: 'guess', why: 'Only the marble, the colour and the size are told. An arch of triumph is what the word great brings to mind.' },
    { what: 'The arch is thirty-two feet wide and thirty-eight high. The wall is as high as that.', basis: 'guess', why: 'The Mondel Gate in the same wall is twenty feet high (KoD 31), but only this one is called great. The outer wall of the city is fifty feet high, and this one is older and need not be higher.' },
    SIZES,
  ],
  build(b) {
    const x0 = ORIGAN.W / 2 - 0.5, end = 123, long = end - x0;
    b.put('origan-arch', WHITE, 0, 0, 0, { seen: 0, shade: 1.04 });
    for (const t of [0, Math.PI]) b.from(0, 0, 0, t).put('origan-sprigs', WHITE, 0, 22, ORIGAN.D / 2 + 0.1, { seen: 4, shade: 0.66 });
    for (const s of [-1, 1]) {
      const at = b.from(s * (x0 + long / 2), 0, 0), w = at.walls(long, THICK);
      at.put('block', WHITE, 0, 0, 0, { size: [long, WALL, THICK], seen: 0, shade: 0.97 });
      for (const f of [w.front, w.back]) { f.bays('ashlar-great', WHITE, long, 3, { size: [undefined, WALL - 5, undefined], seen: 0, shade: 0.97 }); f.bays('footing', WHITE, long, 0, { size: [undefined, 3, 0.7], seen: 0, shade: 0.9 }); f.bays('cornice', WHITE, long, WALL - 2.2, { seen: 0 }); }
      at.from(0, 0, THICK / 2 - 1.2).bays('battlement', WHITE, long, WALL, { seen: 0 }); at.put('box', WHITE, 0, WALL, -THICK / 2 + 0.6, { size: [long, 3.2, 1.2], seen: 0 });
      b.from(s * 15.4, 0, -ORIGAN.D / 2 + 1, s > 0 ? -Math.PI / 2 : Math.PI + Math.PI / 2).put('origan-leaf', 'metal', 0, 0, 0, { seen: 0, shade: 0.8 });
      for (const f of [b, b.from(0, 0, 0, Math.PI)]) { const l = f.from(s * 24.5, 0, ORIGAN.D / 2); l.put('lantern', DARK, 0, 10, 0.2).put('lamplight', 'glow', 0, 10.14, 1.2, { seen: 1 }); }
    }
    b.put('box', GRAY, 0, 0, 0, { size: [31.5, 0.12, 128], seen: 0, shade: 0.45 }); // the paving of the street
    for (const s of [-1, 1]) b.put('box', GRAY, s * 17.5, 0, 0, { size: [3.4, 0.45, 128], seen: 0, shade: 0.58 });
    for (const [x, z, t] of [[-7, 38, Math.PI / 2], [7.5, -30, -Math.PI / 2]]) b.from(x, 0, z, t).put('yard-cart', 'wood', 0, 0, 0, { shade: 1.05 });
  },
};
