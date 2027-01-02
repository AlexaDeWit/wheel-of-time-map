// The round places of Tanchico: the Panarch's Circle, where thousands watch horses race, and one of the ring forts that
// guard the harbour.
import { Biome, type HistorySource } from '../../contracts';
import type { Mat as M } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { curtain, gateway as warGate, steps } from '../shienar/forts';
import { book, domed, lamp, line, mass, spread, stable, window, type Sides } from './build';
import { RING, side } from './circle-parts';
import { DARK, GROUND, LANE, PAVING, PLASTER, WATER, CREAM, CRIMSON } from './stuffs';

const ARLES: HistorySource = { work: 'Arles Amphitheatre, Wikipedia', url: 'https://en.wikipedia.org/wiki/Arles_Amphitheatre', note: 'Read for the size of a stone ring that held twenty thousand, its two rows of sixty arches, and the later centuries when it served as a fort full of houses.' };
/** Frames round a ring of `n` sides, r from its middle, each with +z to the middle. `from` is the angle of the first. */
const round = (b: Raise, n: number, r: number): Raise[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return b.from(-r * Math.sin(a), 0, r * Math.cos(a), a + Math.PI); });

export const circle: Building = {
  id: 'panarchs-circle', name: 'The Panarch’s Circle', place: 'tanchico', ground: [500, 500], sign: null,
  says: [
    { what: 'The wall is round, tall and built of white stone, not half a mile from the Panarch’s Palace and a little lower on its hill.', basis: 'book', src: book(['TSR', 11]) },
    { what: 'Inside, a high wall rings rows of stone benches, which slant down to a broad floor of packed dirt.', basis: 'book', src: book(['TSR', 11]) },
    { what: 'Such circles hold thousands, for horse races and the fireworks of the Illuminators. This is the smallest of Tanchico’s three.', basis: 'book', src: book(['TSR', 11]) },
    { what: 'In the year of Elayne’s and Nynaeve’s visit, refugees without a coin have taken the circles over, and sleep among the benches. We draw it before that.', basis: 'book', src: book(['TSR', 46]) },
    { what: 'It is as large as a Roman arena that held twenty thousand, with a way in under every fourth bay.', basis: 'history', read: [ARLES], why: 'The ring at Arles is 450 feet long and has that many seats. The books say only thousands.' },
    { what: 'The doorways open under a double point, stone lace runs round the top, and there are awnings on one side.', basis: 'guess', why: 'The doorways and the lace are how Tanchico builds elsewhere. Of this wall we know only that it is high and white.' },
  ],
  build(b) {
    const N = RING.sides, OUT = 234, H = 60, wide = side(OUT, N);
    b.put('field-round', GROUND, 0, 0, 0, { seen: 0 });
    round(b, N, (RING.inner + RING.outer) / 2).forEach((f, i) => { f.put(i % 4 === 2 ? 'seats-steps' : 'seats', PLASTER, 0, 0, 0, { seen: 0 }); if (i % 11 === 0) { const d = (RING.outer - RING.inner) / 2; f.from(0, 0, d).put('opening', PLASTER, 0, 0, 0.05, { size: [7, 7.8, undefined], seen: 0 }); } });
    round(b, N, OUT).forEach((f, i) => {
      // f looks in, o looks out over the city. The wall is thick, and people walk along its top behind the last bench.
      const o = f.from(0, 0, 0, Math.PI); f.put('block', PLASTER, 0, 0, 6, { size: [wide, RING.high, 12], seen: 0 }); f.put('block', PLASTER, 0, RING.high - 1, 1.2, { size: [wide, H - RING.high + 1, 2.4], seen: 0 });
      for (const s of [-1, 1]) o.put('starlight', PLASTER, (s * wide) / 4, H - 7, 0, { size: [wide / 2 + 0.6, 7, undefined], seen: 0 }); for (const s of [-1, 1]) o.put('course', PLASTER, (s * wide) / 4, 24, 0.35, { size: [wide / 2, undefined, undefined], seen: 3 }).put('course', PLASTER, (s * wide) / 4, 40, 0.35, { size: [wide / 2, undefined, undefined], seen: 3 });
      o.put('box', PLASTER, wide / 2, 0, 0.5, { size: [3.6, H - 7.4, 3], seen: 0, shade: 1.03 }); for (const s of [-1, 1]) f.put('parapet', PLASTER, s * 7.6, RING.high, 11.4, { size: [15.2, undefined, undefined], seen: 4 });
      if (i % 4 === 0) { o.put('opening', PLASTER, 0, 0, 0.1, { size: [13.6, 14, undefined], seen: 0 }); for (const s of [-1, 1]) lamp(o, s * 9.4, 9); o.put('strip', PAVING, 0, 0, 4, { size: [12, 0.12, 8], seen: 0 }); } else o.put('vent', PLASTER, 0, 15, 0.05, { seen: 2 });
      if (i >= 25 && i <= 30) { for (const s of [-1, 1]) f.put('box', 'wood', s * 7.2, RING.high, 2.2, { size: [0.5, 15, 0.5], seen: 3 }); f.from(0, RING.high + 4.4, 2).put('awning', i % 2 ? CREAM : CRIMSON, 0, 0, 0, { size: [15, 11, 8.2], seen: 0 }); }
    });
  },
};

const R = 104, SIDES = 22, WALK = 36, THICK = 16;
/** A round white tower, looking the way `face` turns. */
function tower(b: Raise, x: number, z: number, thick: number, high: number, face: number) {
  const k = thick / 36, top = high - 4.6; b.put('fort-drum', PLASTER, x, 0, z, { size: [thick, high, thick], seen: 0 });
  b.put('drum-top', PLASTER, x, top, z, { size: [42 * k, 12, 42 * k], seen: 0 }); for (const i of [0, 1]) { const a = face + (i ? 0.5 : -0.5); b.from(x + 16.4 * k * Math.sin(a), 0, z + 16.4 * k * Math.cos(a), -a).put('arrowslit', 'stone', 0, high * (0.35 + 0.2 * i), 0); }
}
export const fort: Building = {
  id: 'tanchico-ring-fort', name: 'A ring fort of Tanchico', place: 'tanchico', ground: [300, 310], sign: null,
  says: [
    { what: 'Tanchico spreads over three hilly peninsulas, with a dozen fortresses ringing the harbour to protect the city.', basis: 'book', src: book(['TSR', 11]) },
    { what: 'People call them the ring forts.', basis: 'book', src: book(['TSR', 51], ['TSR', 54]) },
    { what: 'Most of the Panarch’s Legion has been sent to them.', basis: 'book', src: book(['TSR', 54]) },
    { what: 'The fortress is a ring, a round wall with a yard in it.', basis: 'inferred', src: book(['TSR', 51]), why: 'The name could also mean that the forts make a ring round the harbour. We take it both ways.' },
    { what: 'The stone is white.', basis: 'inferred', src: book(['TSR', 11]), why: 'Most houses in the city are plastered, but its towers and larger buildings are stone, and white too.' },
    { what: 'Four round towers, barracks against the wall, and a domed hall for the captain.', basis: 'guess', why: 'No scene goes inside one.' },
  ],
  build(b) {
    const first = b.parts.length, wide = side(R, SIDES);
    round(b, SIDES, R).forEach((f, i) => { const o = f.from(0, 0, 0, Math.PI); if (i === 0) return; curtain(o, 0, wide, WALK, { thick: THICK }); if (i % 3 === 1) o.put('arrowslit', 'stone', 0, 18, 0.3, { shade: 0.95 }); });
    warGate(b.from(0, 0, R), 0, 24, WALK + 8, { k: 1.1 });
    for (const s of [-1, 1]) { tower(b, s * 25, R - 8, 32, 50, 0); tower(b, s * 88, -56, 30, 46, s * 2.1); lamp(b.from(0, 0, R), s * 9.4, 8.6, 0.2); }
    for (const a of [1.15, -1.15, 2.6]) steps(b.from(-(R - THICK) * Math.sin(a), 0, (R - THICK) * Math.cos(a), a + Math.PI), -20, 0, WALK);
    for (const p of b.parts.slice(first)) if (p.mat === 'stone') p.mat = PLASTER;
    b.put('field-round', LANE, 0, 0, 0, { size: [190, undefined, 190], seen: 0 }).put('strip', PAVING, 0, 0.1, 66, { size: [18, 0.34, 172], seen: 0 });
    // The captain's hall in the middle, and the barracks round it.
    const hall = (x: number, z: number, turn: number, w: number, d: number, n: number): Sides => { const s = mass(b.from(x, 0, z, turn), w, d, 24); for (const k of [0, 1]) for (const u of spread(n, w)) { if (k || Math.abs(u) > 4) window(s.front, u, k * 12 + 2.2, { w: 4.2, h: 7 }); } s.front.put('door', 'wood', 0, 0.2, 0.2, { seen: 0 }); line(s.front, 'course', PLASTER, w, 11.6, { z: 0.1, seen: 2 }); return s; };
    hall(-56, 2, -Math.PI / 2, 76, 24, 7); hall(56, 2, Math.PI / 2, 76, 24, 7);
    const c = b.from(0, 0, -34), s = mass(c, 44, 40, 26); for (const wall of [s.front, s.back, s.left, s.right]) for (const k of [0, 1]) for (const u of [-13, 13]) window(wall, u, k * 12.4 + 2.4, { w: 4.8, h: 7.6 }); s.front.put('opening', PLASTER, 0, 0, 0.1, { size: [10, 11.4, undefined], seen: 0 }); domed(c, 0, 26, 0, 34, { gold: false, top: 'vane' });
    stable(b.from(32, 0, 46, Math.PI / 2 + 0.5), 32, 18, 2); b.put('basin', PLASTER, 0, 0, 24, { size: [17, 2.2, 17], seen: 0 }).put('water', WATER, 0, 1.3, 24, { size: [14.7, undefined, 14.7], seen: 3 });
    for (const [x, z] of [[-26, 44], [-29, 46], [-24.6, 47.4]]) b.put('barrel', 'wood', x, 0.3, z); b.put('hitchrail', 'wood', -32, 0.3, 30, { turn: 0.6 });
    const rack: M = `metal|${Biome.Ice}`; for (let i = 0; i < 7; i++) b.put('box', 'wood', -36 + i * 1.4, 0.3, -22, { size: [0.25, 9, 0.25], seen: 2 }).put('box', rack, -36 + i * 1.4, 9.2, -22, { size: [0.5, 1.3, 0.14], seen: 1 }); b.put('box', DARK, -31.8, 4, -22.3, { size: [10, 0.3, 0.3], seen: 2 });
  },
};
