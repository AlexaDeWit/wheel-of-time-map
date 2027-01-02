// Where the Great Lords of Malkier chose their king, by laying rods of different colours on the Crowning Stone.
import type { Building } from '../format';
import { lamp, streetLamp } from '../borderland/build';
import { book, craneBanner, craneFlag, WHITE_CRANE } from './build';
import { GRASS, PALE, PAVING, RODS, ROOF, SLATE, STONE, TRIM, WATER } from './stuffs';

const N = 12, R = 47;
export const crowning: Building = {
  id: 'crowning-stone', name: 'The Crowning Stone', place: 'seven-towers', ground: [190, 190], sign: null,
  says: [
    { what: 'The Great Lords of Malkier chose each king. Every lord laid a coloured rod on the Crowning Stone.', basis: 'book', src: book('EotW', 47, ['Companion', 'Crowning Stone']) },
    { what: 'Cowin Gemallan lost to al’Akir by two rods and never forgot it. His treason opened Malkier to the Shadow.', basis: 'book', src: book('EotW', 47) },
    { what: 'The king after that was to be Lan. He was named so in his cradle.', basis: 'book', src: book('EotW', 47) },
    WHITE_CRANE,
    { what: 'The Malkieri were warriors, but they prized music and song, and everyone was expected to make poems or at least recite them.', basis: 'book', src: [{ book: 'Companion' }] },
    { what: 'Twelve pointed arches make a ring, open to the sky, with a seat between them for each lord and the Stone in the middle.', basis: 'guess', why: 'Nothing is told of where the Stone stood. Kings elsewhere have been made in the open, on a stone, where everyone could see it.' },
    { what: 'Nine rods lie on the Stone, in four colours.', basis: 'guess', why: 'A rod’s colour showed whom a lord chose. How many lords had a rod, how many men stood for king, and the colours themselves are not told.' },
    { what: 'The harps, for the songs at a crowning.', basis: 'guess', why: 'Our nod to the love of music. No book tells of them.' },
  ],
  build(b) {
    b.put('strip', GRASS, 0, 0.02, 0, { size: [186, 0.1, 186], seen: 0 }).put('terrace-lake', WATER, 0, -0.8, 0, { size: [184, 1, 184], seen: 0 });
    for (const a of [0, Math.PI]) b.from(0, 0, 0, a).put('block', STONE, 0, 0, 74, { size: [18, 2.6, 36], seen: 0, shade: TRIM });
    b.put('terrace-round', STONE, 0, 0, 0, { size: [122, 2.8, 122], seen: 0, shade: PALE });
    for (const [w, d] of [[104, 60], [60, 104], [80, 80]] as const) b.put('terrace', STONE, 0, 0, 0, { size: [w, 2.7, d], seen: 0, shade: PALE }); // so that a ruin knows what stands on the island
    const c = b.from(0, 2.8, 0);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, at = c.from(R * Math.sin(a), 0, R * Math.cos(a), -a), gate = i % 6 === 0; at.put('ring-arch', STONE, 0, 0, 0, { size: [20.6, 35, 5.6], seen: 0, shade: gate ? TRIM : PALE });
      const k = a + Math.PI / N, post = c.from((R + 1.6) * Math.sin(k), 0, (R + 1.6) * Math.cos(k), -k); post.put('block', STONE, 0, 0, 0, { size: [6, 38, 8], seen: 0, shade: PALE }).put('turret-cap', SLATE, 0, 38, 0, { size: [10, 20, 10], seen: 0, shade: ROOF }); if (i % 2) craneBanner(post, 0, 18, 4.1, 0.72);
      if (gate) { craneFlag(c, R * Math.sin(a) + 9, 35, R * Math.cos(a), { tall: 20 }); for (const s of [-1, 1]) lamp(at, s * 8.4, 9, 2.4); continue; }
      const seat = c.from((R - 7) * Math.sin(a), 0, (R - 7) * Math.cos(a), Math.PI - a); seat.put('block', STONE, 0, 0, 0, { size: [9, 1, 8], seen: 0, shade: TRIM }).put('block', STONE, 0, 1, -1.6, { size: [5, 1.9, 3.6], seen: 3, shade: PALE }).put('block', STONE, 0, 1, -3.5, { size: [5.4, 7.6, 1], seen: 3, shade: PALE }); for (const s of [-1, 1]) seat.put('block', STONE, s * 2.5, 1, -1.5, { size: [0.9, 3.2, 4], seen: 3, shade: PALE });
    }
    c.put('strip', PAVING, 0, 0.1, 0, { size: [10, 0.1, 92], seen: 0 });
    c.put('terrace-round', STONE, 0, -1, 0, { size: [36, 2, 36], seen: 0, shade: TRIM });
    c.put('crowning-stone', STONE, 0, 1, 0, { size: [14, 5.4, 14], seen: 0, shade: TRIM });
    for (let i = 0; i < 9; i++) c.put('rod', RODS[[0, 1, 0, 2, 1, 0, 3, 1, 0][i]], -1.6 + 0.42 * i, 6.3, 0.5 * Math.sin(i * 2.4), { turn: 1.4 + 0.25 * Math.sin(i * 1.7), seen: 2 });
    for (const s of [-1, 1]) { c.from(s * 15, 0, -19, s * 0.5).put('harp', 'wood', 0, 0, 0, { shade: 1.3 }); c.put('bench', 'wood', s * 15, 0, -23, { size: [3.8, undefined, undefined] }); for (const z of [-84, 84]) streetLamp(b, s * 11, z); }
  },
};
