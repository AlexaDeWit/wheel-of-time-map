// A tower of the lines that run from Heeth Tower along the Blight and south to the palace in Chachin.
import type { Building } from '../format';
import { along, home, hut, mirrorWorks, roundShaft, saysOf, stalls, stores, yard, type Skin } from '../borderland/signal-tower';
import { book, yardWall } from './build';
import { flag } from './gate';
import { GRAY, GREEN, STONE, tone, YELLOW } from './stuffs';

const SKIN: Skin = { mat: STONE, shade: GRAY * 1.1, roof: GREEN, roofing: 'tiles', tone: tone(GREEN), chimney: 'chimney-stack', stack: STONE, stackTone: GRAY, paint: YELLOW, face: 'fieldstone' };

export const signal: Building = {
  id: 'kandor-signal-tower', name: 'A signal tower in Kandor', place: 'heeth-tower', ground: [88, 126], sign: null,
  says: [...saysOf(false),
    { what: 'Kandor has such a line along the Blight to the east and west of Heeth Tower, and another that goes south to the Aesdaishar Palace in Chachin.', basis: 'book', src: book('ToM', 'prologue') },
    { what: 'A shelf of lamps stands before the mirror, for cloudy days and for the night.', basis: 'inferred', src: book('ToM', 'prologue'), why: 'Heeth Tower has both lamps and mirrors. That every tower of the line does too is ours.' },
    { what: 'A wooden box hangs out from the battlements on the side towards the Blight, to drop stones from.', basis: 'inferred', src: book('ToM', 'prologue'), why: 'Heeth Tower puts up galleries of wood for a siege. This tower has room for one piece of them.' },
    { what: 'Green tiles on the roofs, and yellow paint on the doors.', basis: 'guess', why: 'Kandor glazes the roofs of its cities. We gave its soldiers a little of that.' },
  ],
  build(b) {
    const stone = { mat: STONE, shade: GRAY, trim: GRAY * 1.2 };
    const R = 15.5;
    roundShaft(b, R, stone);
    mirrorWorks(b, stone, { lamps: true }); stores(b, R); flag(b, -9, 56.3, 9.5, 0.4);
    b.from(0, 0, -19, Math.PI).put('hoarding', 'wood', 0, 54.6, 0, { seen: 0 }).put('box', 'wood', 0, 66, 2.6, { size: [12.4, 0.6, 8.6], seen: 0, shade: 0.85 });
    yard(b, along(b, (at, long) => { const e = long / 2; yardWall(at, [-e, 0], [e, 0], 10, STONE, GRAY, false); }), STONE, GRAY * 1.1);
    hut(home(b), { w: 28, deep: 22, h: 10, rise: 14 }, SKIN); hut(stalls(b), { w: 30, deep: 22, h: 10.5, rise: 14 }, SKIN, true);
    b.apart(10, 50).put('well', STONE, 0, 0, 0, { shade: GRAY * 1.3 }); b.apart(-14, 54).put('hitchrail', 'wood', 0, 0, 0);
  },
};
