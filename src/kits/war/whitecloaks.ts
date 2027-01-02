// The camp of the Children of the Light at the foot of Watch Hill, while they hold the Two Rivers. Its front, which is +z, looks away
// from the hill.
import { Raise, type Building } from '../format';
import { fly } from '../heraldry/banner';
import { fire, horseLine, lay } from '../travelers/build';
import { ASH, CANVAS, OAK, TAN, WHITE } from '../travelers/stuffs';

/** Rows of tents and how many stand in each, feet from one tent and from one row to the next, and how wide the street through the middle is. */
const ROWS = 11, EACH = 11, ONE = 13, APART = 27, STREET = 44;
export const CAMP = { w: 760, d: 400 } as const;
const src = (...chs: number[]) => chs.map((ch) => ({ book: 'TSR', ch }));
/** Two sheets of cloth over a ridge, as white as they can be kept. */
const wedge = (b: Raise, x: number, z: number, turn: number) => lay(b.apart(x, z, turn), 'tent-small', WHITE, 0, 0, 0, { seen: 0, shade: 0.97 + 0.06 * b.rng() });

export const whitecloaks: Building = {
  id: 'whitecloak-camp-watch-hill', name: 'The Whitecloaks’ camp', place: 'watch-hill', ground: [CAMP.w, CAMP.d], sign: null,
  says: [
    { what: 'Seven or eight hundred Children of the Light have pitched white wedge tents in long straight rows, like a second village under the hill.', basis: 'book', src: src(31, 33) },
    { what: 'Their horses are tied to lines five deep, to the east and to the west. Many are out on patrol.', basis: 'book', src: src(31, 33) },
    { what: 'The prisoners are kept in a tent near the middle.', basis: 'book', src: src(31, 33) },
    { what: 'The man who calls himself Ordeith camps off to one side with men of his own, and nothing there is straight or clean.', basis: 'book', src: src(31) },
    { what: 'The officers’ larger tents line a street through the middle, under the golden sun on white.', basis: 'inferred', src: src(31, 33), why: 'The book goes into the commander’s tent, which has a camp table and room to stand. It doesn’t say where the tent is, or how the camp is cut up by streets.' },
    { what: 'How many rows there are, and how far apart.', basis: 'guess', why: 'Nobody in the book counts them. There is room here for the men it speaks of, at three to a tent.' },
  ],
  build(b) {
    for (let r = 0; r < ROWS; r++) for (const s of [-1, 1]) {
      const z = (r - (ROWS - 1) / 2) * APART;
      for (let i = 0; i < EACH; i++) { if (r === 5 && i < 3) continue; wedge(b, s * (STREET / 2 + 8 + i * ONE), z, 0); }
      if (r % 2) for (const x of [70, 128]) fire(b.apart(s * x, z + APART / 2 + 3), { logs: 2 });
    }
    // In the middle: the commander on one side of the street, and the prisoners on the other.
    lay(b.apart(-42, 2, -Math.PI / 2), 'tent-walled', WHITE, 0, 0, 0, { size: [20, 14, 24], seen: 0 }); lay(b.apart(42, 2, Math.PI / 2), 'tent-walled', WHITE, 0, 0, 0, { seen: 0, shade: 0.94 });
    for (const z of [-150, 150]) lay(b.apart(-38, z, -Math.PI / 2), 'tent-walled', WHITE, 0, 0, 0, { seen: 0 });
    fly(b.apart(-20, 24), 'children', 0, 0, 0, 11, { turn: 0.5, staff: 34 });
    // Horses, five lines deep on both sides.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const z of [-82, 82]) horseLine(b.apart(s * (212 + i * 21), z, Math.PI / 2), 144, 6, [1], 0.31);
    // Ordeith's corner: no row and no order.
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 14 + 11 * Math.sqrt(i) + b.between(-4, 4); lay(b.apart(-346 + 0.55 * q * Math.cos(a), 150 + q * Math.sin(a), b.between(0, 6)), 'tent-small', i % 3 ? CANVAS : TAN, 0, 0, 0, { seen: 0, shade: b.between(0.66, 0.85) }); }
    fire(b.apart(-345, 150), { logs: 3 }); lay(b.apart(-330, 128), 'faggots', OAK, 0, 0, 0, { seen: 1.5 }); lay(b.apart(-322, 172), 'spears-dropped', ASH, 0, 0, 0, { seen: 2 });
  },
};
