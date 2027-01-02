// A tower of Shienar that hands on what the watchtowers on the Blight have seen.
import type { Building } from '../format';
import { along, home, hut, mirrorWorks, roundShaft, saysOf, stalls, stores, yard, type Skin } from '../borderland/signal-tower';
import { flag, IRON } from './forts';

const SKIN: Skin = { mat: 'stone', shade: 0.96, roof: 'wood', roofing: 'shingles', tone: 1, chimney: 'chimney-cornerwise', stack: 'stone', stackTone: 1, face: 'ashlar' };

export const signal: Building = {
  id: 'shienar-signal-tower', name: 'A signal tower in Shienar', place: 'fal-dara', ground: [88, 126], sign: null,
  says: [...saysOf(true),
    { what: 'It is round and its top flares outward, with a kettle for hot oil, like the great towers on the Border.', basis: 'inferred', src: [{ book: 'EotW', ch: 48 }], why: 'Those are described. This is a smaller one by the same builders.' },
    { what: 'Stakes along the yard’s wall, and big wooden shingles on the roofs.', basis: 'inferred', src: [{ book: 'EotW', ch: 46 }], why: 'Farmhouses here have such roofs. The stakes are ours.' },
  ],
  build(b) {
    const stone = { mat: 'stone' as const, shade: 1, trim: 1.1 };
    const wall = roundShaft(b, 15, stone);
    mirrorWorks(b, stone); stores(b, 15); flag(b, -9, 56, 9, { tall: 20 });
    wall(2.1).put('kettle', IRON, 0, 56.3, -0.6, { shade: 1.15 });
    yard(b, along(b, (at, long) => { at.put('block', 'stone', 0, 0, 0, { size: [long, 9, 2.6], seen: 0, shade: 0.95 }).bays('stakes', 'wood', long, 7.6, { size: [undefined, 7.2, undefined], seen: 5, shade: 0.95 }); }), 'stone', 1);
    hut(home(b), { w: 28, deep: 22, h: 9, rise: 17 }, SKIN); hut(stalls(b), { w: 30, deep: 22, h: 10, rise: 16 }, { ...SKIN, mat: 'wood', shade: 0.85, face: undefined }, true);
    b.apart(10, 50).put('well', 'stone', 0, 0, 0); b.apart(-14, 54).put('hitchrail', 'wood', 0, 0, 0);
  },
};
