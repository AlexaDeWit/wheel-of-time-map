// A gate of Samara, with its squat towers and the wall on both sides.
import type { Building } from '../format';
import { curtain, gateway, parapet, roundTower, steps } from '../shienar/forts';
import { lamp, LANE, PAVING } from './build';

const WALK = 30, THICK = 12, DEEP = 26;
export const gate: Building = {
  id: 'samara-gate', name: 'A gate of Samara', place: 'samara', ground: [300, 130], sign: null,
  says: [
    { what: 'The town has walls of gray stone, with squat towers on both sides of each gate.', basis: 'book', src: [{ book: 'TFoH', ch: 37 }, { book: 'TFoH', ch: 38 }] },
    { what: 'A few of the taller buildings show their roofs over it.', basis: 'book', src: [{ book: 'TFoH', ch: 37 }] },
    { what: 'Thick gates bound with iron stand open. A dozen of the town’s spearmen watch the crowd, and about half as many Whitecloaks.', basis: 'book', src: [{ book: 'TFoH', ch: 38 }, { book: 'TFoH', ch: 39 }] },
    { what: 'The wall is thirty feet high.', basis: 'inferred', src: [{ book: 'TFoH', ch: 37 }], why: 'Houses of three storeys would just show over it.' },
    { what: 'Round towers, a portcullis, and an arch wide enough for one wagon.', basis: 'guess', why: 'Their shape and its width are not told.' },
  ],
  build(b) {
    const w = b.from(0, 0, 14), g = gateway(w, 0, DEEP, WALK + 8, { k: 1.05 });
    parapet(w, g.w, WALK + 8);
    for (const s of [-1, 1]) {
      const x = s * (g.w / 2 + 15), from = Math.abs(x) + 14, far = 144;
      roundTower(w, x, -13, 34, 39, { slits: 2, face: 0 });
      curtain(w.from(0, 0, -7), (s * (from + far)) / 2, far - from, WALK, { thick: THICK });
      for (const u of [from + 24, far - 22]) w.from(0, 0, -7).put('arrowslit', 'stone', s * u, 15, 0.3);
      lamp(w, s * (g.clear + 2.4), 8, 0.2);
    }
    steps(w.from(0, 0, -7 - THICK, Math.PI), 50, 0, WALK); steps(w.from(0, 0, -7 - THICK, Math.PI), -90, 0, WALK);
    b.put('strip', PAVING, 0, 0, -26, { size: [20, 0.12, 74], seen: 0 }).put('strip', LANE, 0, 0, 38, { size: [22, 0.12, 50], seen: 0 });
    b.put('hitchrail', 'wood', -26, 0, -44).put('trough', 'stone', 28, 0, -44).put('crates', 'wood', 20, 0, -24);
  },
};
