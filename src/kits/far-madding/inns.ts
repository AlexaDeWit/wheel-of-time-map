// The inns: the Counsel's Head and the Golden Wheel for rich outlanders, the modest Crown of Maredo, and two that Rand
// walked past in the rain.
import type { Building, Raise, Say } from '../format';
import { along, barn, BLUE, book, chimneys, DARK, entry, GOLD, GRAY, GREEN, hall, hang, lamp, PAVING, RED, rows, SAYS, STONE, trap, wagonGate, yardWall, YELLOW, type Hall, type Walls } from './build';

interface Inn { w: number; deep: number; storeys: number; floor: number; rise: number; bays: number; door: number; stepped?: boolean; eaves?: boolean; shows: Parameters<typeof hang>[3]; board: Parameters<typeof hang>[4]; /** Doors of the stable. */ doors: readonly number[]; pairs: (k: number, i: number) => boolean }
/** An inn on a street or a market, its stableyard behind and a gate for wagons beside it. */
function inn(b: Raise, { doors, bays: n, door, shows, board, pairs, ...i }: Inn): Walls {
  const front = 52, at = b.from(-9, 0, front - i.deep / 2), o: Hall = { ...i, h: i.storeys * i.floor, shade: GRAY * 1.04 }, w = hall(at, o), x = ((door + 0.5) / n - 0.5) * (o.w - 1.5);
  rows(w.front, o, n, { skip: (k, j) => !k && j === door, pairs });
  entry(w.front, x, { foot: 0.9, tone: 1.25, high: Math.min(1.1, (i.floor - 1) / 9.2) }); for (const s of [-1, 1]) lamp(w.front, x + s * 4.4, 5.8);
  hang(w.front, x + 8, i.floor + 0.5, shows, board);
  for (let k = 1; k < o.storeys; k++) for (const s of ['front', 'back'] as const) w[s].bays('band', STONE, along(s, o), k * i.floor - 0.4, { z: 0.14, shade: GRAY * 1.14, seen: 3 });
  // Over its own yard an inn can afford windows at the back.
  rows(w.back, o, n - 1, { skip: (k, j) => !k && j % 2 === 0 }); entry(w.back, 0, { foot: 0.4, high: 0.9 });
  chimneys(at, o, [-0.45, 0.45], 1.1); if (o.w > 66) chimneys(at, o, [0.05]); trap(w.back, o, o.w * 0.22);
  const side = o.w / 2 - 9, out = side + 17.2, back = -58, left = -o.w / 2 - 8.2;
  wagonGate(b.from(side + 8.6, 0, front - 2));
  const sw = barn(b.from((left + out) / 2, 0, back + 13), { w: out - left - 2, deep: 24, h: 11.5, rise: 13, doors });
  sw.front.put('trough', STONE, 0, 0, 2.8, { shade: GRAY }).put('hitchrail', 'wood', 0, 0, 7); chimneys(b.from((left + out) / 2, 0, back + 13), { w: out - left - 2, deep: 24, h: 11.5, rise: 13, storeys: 1 }, [0.42]);
  yardWall(b, [out - 0.8, front - 3], [out - 0.8, back + 25], 10); yardWall(b, [left + 0.8, front - i.deep], [left + 0.8, back + 25], 10);
  b.put('yard', PAVING, (left + out) / 2, 0, (front - i.deep + back + 25) / 2, { size: [out - left + 2, 0.1, front - i.deep - back - 21], seen: 0 }).put('yard', PAVING, 0, 0, front + 8, { size: [out - left + 14, 0.1, 18], seen: 0 });
  for (const [u, v] of [[-3, 0], [-5.4, 0.2], [-4.2, 2.3]]) w.back.put('barrel', 'wood', o.w / 2 + u, 0, 2 + v, { shade: b.between(0.85, 1.1) });
  w.back.put('firewood', 'wood', -o.w * 0.33, 0, 0.6, { size: [9, 5, undefined] });
  return w;
}
const MARKET: Say = { what: 'Round the markets where foreigners may trade, the inns are of stone under slate, in among tall banks and warehouses.', basis: 'book', src: book(22) };
const BEHIND: Say = { what: 'The stable and the wagon gate, and how they lie round the yard.', basis: 'inferred', src: book(22, 32), why: 'Stone stables and walled yards stand all round the markets, and two inns have a door from the common room to the stableyard.' };
const painted = (what: string): Say => ({ what, basis: 'guess', why: 'The books never describe this sign. The picture comes from the name.' });
const QUIET = (next: string): Say[] => [{ what: `One of two inns that Rand walks past in the rain, near ${next}. Nothing more is told.`, basis: 'book', src: book(32) }, { what: 'The inn has two storeys of stone under slate.', basis: 'inferred', src: book(22, 33), why: 'Far Madding is all stone walls and slate roofs, and Blue Carp Street is mostly of two storeys.' }, BEHIND, SAYS.windows, SAYS.sizes];

const head: Building = {
  id: 'counsels-head', name: 'The Counsel’s Head', place: 'far-madding', ground: [110, 128],
  sign: { what: 'The sign shows the stern face of a woman in the jewelled coronet of a First Counsel. Its hinges creak.', basis: 'book', src: book(32) },
  says: [
    { what: 'The richer foreign merchants stay here, in rooms that look out over the Nethvin Market.', basis: 'book', src: book(25, 32) }, MARKET,
    { what: 'Inside are carved and polished wall panels, red ceiling beams and fireplaces of pale marble. The doorway of the Women’s Room is red and carved like lace.', basis: 'book', src: book(32) },
    { what: 'A door leads from the common room to the stableyard.', basis: 'book', src: book(32) }, BEHIND,
    { what: 'Three storeys, stepped gables and a red door.', basis: 'guess', why: 'Its height is not told. The red follows the beams and the doorway inside.' }, SAYS.windows, SAYS.sizes,
  ],
  build(b) {
    const w = inn(b, { w: 66, deep: 38, storeys: 3, floor: 10.8, rise: 20, bays: 7, door: 3, stepped: true, doors: [-0.28, 0.28], pairs: (k, i) => k === 1 && i % 3 === 0, board: BLUE, shows: [['counsel-hair', DARK, 0.9], ['counsel-face', 'wall', 0.75], ['counsel-brow', DARK, 0.8], ['counsel-coronet', GOLD, 1.1], ['counsel-jewels', RED, 1.6]] });
    w.front.put('door', RED, 0, 0.9, 0.7, { size: [4.1, 7.9, undefined], shade: 1.25 });
    b.from(20, 0, 58).put('sedan-chair', 'wood', 0, 0, 0, { shade: 1.1 }); w.front.put('bench', 'wood', -14, 0, 1.7);
  },
};
const wheel: Building = {
  id: 'golden-wheel', name: 'The Golden Wheel', place: 'far-madding', ground: [126, 128],
  sign: painted('A golden wheel with seven spokes, as the Wheel of Time has.'),
  says: [
    { what: 'Merchants and bankers talk business over small square tables in a long room under beams. The inn is large, and just off the Avharin Market.', basis: 'book', src: book(32) },
    { what: 'Stairs stand at the back of the room, and almost at their foot is the door to the stableyard. The Women’s Room lies behind a yellow arch.', basis: 'book', src: book(32) }, MARKET, BEHIND,
    { what: 'It has three storeys.', basis: 'guess', why: 'It is large, and its common room has a stair. No more is told.' }, SAYS.windows, SAYS.sizes,
  ],
  build(b) { inn(b, { w: 84, deep: 40, storeys: 3, floor: 10.4, rise: 21, bays: 9, door: 4, doors: [-0.34, 0, 0.34], pairs: (k, i) => !k && (i === 1 || i === 7), board: DARK, shows: [['wheel-gold', GOLD, 1.15]] }).front.put('bench', 'wood', -18, 0, 1.7); b.from(-34, 0, 58).put('sedan-chair', 'wood', 0, 0, 0, { shade: 0.95 }); },
};
const crown: Building = {
  id: 'crown-of-maredo', name: 'The Crown of Maredo', place: 'far-madding', ground: [100, 128],
  sign: painted('A tall old crown.'),
  says: [
    { what: 'For so grand a name the inn is modest, with two dozen rooms on the two floors over the common room.', basis: 'book', src: book(22) },
    { what: 'The plaster walls are painted yellow, and the serving men wear long yellow aprons. There is a stone fireplace at each end of the room, and in winter the shutters are bolted.', basis: 'book', src: book(22) },
    { what: 'It was named for the old nation of Maredo, whose capital this city was.', basis: 'inferred', src: book(22), why: 'The novel gives the name of the inn and, elsewhere, that history.' },
    { what: 'It is stone under slate, with a chimney at each end.', basis: 'inferred', src: book(22), why: 'The city is built so, and the two fireplaces need chimneys.' }, BEHIND, { what: 'The door is yellow.', basis: 'guess', why: 'It follows the yellow inside.' }, SAYS.windows, SAYS.sizes,
  ],
  build(b) { inn(b, { w: 56, deep: 34, storeys: 3, floor: 9.6, rise: 18, bays: 6, door: 2, doors: [-0.25, 0.25], pairs: () => false, board: BLUE, shows: [['crown-band', GOLD, 1.1], ['crown-jewels', RED, 1.6]] }).front.put('door', YELLOW, -4.54, 0.9, 0.7, { size: [3.7, 7, undefined], shade: 0.95 }); },
};
const heart: Building = {
  id: 'heart-of-the-plain', name: 'The Heart of the Plain', place: 'far-madding', ground: [94, 128], sign: painted('A red heart on green grass.'), says: QUIET('The Three Ladies of Maredo'),
  build(b) { const w = inn(b, { w: 48, deep: 32, storeys: 2, floor: 10, rise: 17, bays: 5, door: 1, eaves: true, doors: [0.2], pairs: (k, i) => !k && i === 3, board: 'whitestone', shows: [['heart', RED, 1.5], ['grass', GREEN, 1]] }); w.front.put('bench', 'wood', 6, 0, 1.7); },
};
const ladies: Building = {
  id: 'three-ladies-of-maredo', name: 'The Three Ladies of Maredo', place: 'far-madding', ground: [98, 128], sign: painted('Three ladies in old court dress.'), says: QUIET('The Heart of the Plain'),
  build(b) { const w = inn(b, { w: 52, deep: 32, storeys: 2, floor: 10.2, rise: 18, bays: 5, door: 2, eaves: true, stepped: true, doors: [-0.22], pairs: (k) => !k, board: YELLOW, shows: [['ladies-gowns', BLUE, 1.2], ['ladies-skin', 'wall', 0.75], ['ladies-hair', DARK, 0.9]] }); w.front.put('barrel', 'wood', -20, 0, 1.9); },
};
export const inns = [head, wheel, crown, heart, ladies];
