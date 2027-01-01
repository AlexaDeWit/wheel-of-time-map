// The avenue in the east of Maradon where Ituralde's trap closes. +z runs up the street, the way the Trollocs come from.
import type { Building, Raise } from '../format';
import { streetLamp } from '../borderland/build';
import { book, DARKSTONE, KEEPLIKE, SHOOTING, SLATED } from './build';
import { houses } from './houses';
import { DIM, PAVING, SLATE, STONE, TRIM } from './stuffs';

const T = book('ToM', 28), WIDE = 62, LONG = 152;
/** Each house on one side: how wide, how deep, and the gap after it. The gaps are side streets, and those are stopped. */
const ROWS = [[[42, 32, 0], [38, 30, 18], [42, 33, 0]], [[40, 31, 18], [42, 33, 0], [40, 31, 0]]] as const;

/** Rubble right across the mouth of a street. */
function stop(b: Raise, x: number, z: number, wide: number) {
  for (let i = 0; i < 2; i++) b.put('rubble', STONE, x + 2 - i * 4, 0, z + (i - 0.5) * wide * 0.44, { size: [15, 6.4 - i, wide * 0.72], turn: i * 0.2, seen: 0, shade: DIM * 1.2 });
  b.put('rubble', STONE, x - 1, 2.6, z, { size: [9, 4.6, wide * 0.6], seen: 0, shade: DIM * 1.05 });
  for (let i = 0; i < 3; i++) { const d = (i - 1) * wide * 0.26; b.put('box', 'wood', x + 2.6, 2, z + d, { size: [0.8, 11, 0.8], turn: 0.3 * i, seen: 4, shade: 0.7 }); }
}
export const avenue: Building = {
  id: 'maradon-avenue', name: 'The avenue of the ambush', place: 'maradon', ground: [150, 158], sign: null,
  says: [
    { what: 'A wide avenue in the east of Maradon. Rubble was piled with care, so that the Trollocs who broke in would come down it.', basis: 'book', src: T },
    { ...SHOOTING, what: 'When they had, shutters flew open and bowmen came out on the balconies on both sides.' },
    { what: 'Large crossbows shot at the Fades with quarrels nearly as big as spears.', basis: 'book', src: T },
    { what: 'Then horsemen with lances charged down the street.', basis: 'book', src: T },
    KEEPLIKE, DARKSTONE, SLATED,
    { what: 'The crossbows stand on the pavement behind low walls of stone, at the end the Trollocs were running to.', basis: 'guess', why: 'The book doesn’t say where they stood. From here they have the whole street before them.' },
    { what: 'The side streets are stopped with rubble, and the middle of the end is left open for the horses.', basis: 'guess', why: 'Rubble led the Trollocs into the avenue. Closing the ways out of it would be the same work.' },
    { what: 'Each house, its width and its place in the row.', basis: 'guess', why: 'The books describe no single house here.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0.05, 0, { size: [148, 0.1, LONG], seen: 0 }).put('strip', PAVING, 0, 0.12, 0, { size: [WIDE - 18, 0.12, LONG], seen: 0, shade: 0.9 });
    const home = houses.find((h) => h.id === 'bowmens-house')!;
    for (const [k, row] of ROWS.entries()) {
      const s = k ? 1 : -1; let z = -66;
      for (const [i, [w, deep, gap]] of row.entries()) {
        const at = b.from(s * (WIDE / 2 + deep / 2), 0, z + w / 2, (s * Math.PI) / 2);
        home.build(at, { w: w - 0.1, deep, h: 33 + ((i * 2 + k) % 3) * 1.6, rise: deep * 0.72, storeys: 3, place: 'alone', body: STONE, roof: SLATE });
        z += w; if (gap) { stop(b, s * (WIDE / 2 + 7), z + gap / 2, gap); z += gap; }
      }
      b.put('strip', STONE, s * (WIDE / 2 - 4.5), 0.16, 0, { size: [9, 0.3, LONG], seen: 0, shade: TRIM });
      for (const d of [-44, 52]) streetLamp(b, s * (WIDE / 2 - 8), d);
      // Two crossbows on each side, behind a low wall.
      for (const [x, d] of [[13, -68], [22, -56]] as const) { const at = b.from(s * x, 0.3, d); at.put('great-crossbow', 'wood', 0, 0, 0, { turn: s * 0.16, seen: 4 }).put('box', STONE, 0, 0, 5.6, { size: [8.4, 3.1, 1.6], seen: 3, shade: DIM * 1.25 }); }
      b.put('lances', 'wood', s * 27, 0.3, -66);
    }
  },
};
