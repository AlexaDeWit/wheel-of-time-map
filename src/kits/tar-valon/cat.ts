// The Blue Cat.
import type { Building } from '../format';
import { lamp } from '../andor/shell';
import { BOOK, book } from './build';
import { HEAD, flank, spine } from './cat-parts';
import { CAT, CREAM, DARK, PAVING, POOL, WHITE } from './mats';

const TONE = 1.35;
export const cat: Building = {
  id: 'blue-cat', name: 'The Blue Cat', place: 'tar-valon', ground: [160, 190],
  sign: { what: 'There is no board. The house is its own sign.', basis: 'inferred', src: book('NS', 4), why: 'The book describes the building and mentions no sign.' },
  says: [
    { what: 'The Blue Cat is a very large inn that looks just like what it is called, curled up asleep. Ogier masons were given a free hand with it.', basis: 'book', src: book('NS', 4) },
    { what: 'The cat is four storeys of blue stone, 46 feet high at the haunch.', basis: 'guess', why: 'The book says only that it is very large.' },
    { what: 'How the cat lies: its chin on its tail, paws out to the street, its ears up, with lamplight under its lashes at night.', basis: 'guess', why: 'The book gives the pose in three words. The rest comes from sleeping cats.' },
    { what: 'Its windows lie under brows like half-shut eyelids, in rows along its side.', basis: 'guess', why: 'A hundred guests need light, and Ogier would not spoil the cat to give it.' },
    { what: 'A fountain with a fish is in front of the cat’s nose.', basis: 'guess', why: 'Every square in the city has its fountain or its statue (NS 4, TDR 11). Which one is here is ours.' },
    BOOK.inns,
  ],
  build(b) {
    const at = b.from(0, 0, -20), whole = (part: string, mat: typeof CAT, shade: number, seen = 0) => at.put(part, mat, 0, 0, 0, { shade, seen });
    whole('cat-body', CAT, TONE); whole('cat-haunch', CAT, TONE * 1.03); whole('cat-tail', CAT, TONE * 0.94); whole('cat-head', CAT, TONE * 1.06); whole('cat-pale', CREAM, 0.95); whole('cat-lines', DARK, 0.9); whole('cat-eyes', 'glow', 1);
    // Rows of windows along its outer side, from the shoulder round behind to the haunch.
    for (const [y, n] of [[3, 24], [13.4, 24], [23.6, 21]] as const) for (let i = 0; i < n; i++) {
      const t = 0.1 + (0.79 * (i + 0.5)) / n + (y === 13.4 ? 0.016 : 0), s = spine(t), out = flank(t, y + 2) + 0.2;
      if (y + 9 > s.high || (y === 3 && i === 2)) continue;
      const w = at.from(s.x + s.nx * out, y, s.z + s.nz * out, Math.atan2(-s.nx, s.nz)); w.put('lid-window', CAT, 0, 0, 0, { size: [5.6, 7, y > 20 ? 14 : 10], shade: TONE * 1.12, seen: 4 }).put('lid-pane', 'wood', 0, 0.45, 0, { size: [3.7, 5.7, undefined], seen: 3 });
    }
    // Its door is in the shoulder, behind the paws; carts go in at the back.
    for (const [t, y] of [[0.155, 0], [0.55, 0]] as const) { const s = spine(t), out = flank(t, 1) + 0.9, d = at.from(s.x + s.nx * out, y, s.z + s.nz * out, Math.atan2(-s.nx, s.nz)); d.put('portal', WHITE, 0, 0.6, 0, { size: [9, 12.4, 1.4], shade: 1.05 }).put('door-arched', 'wood', 0, 0.6, 0.15, { size: [5.2, 10.9, undefined], shade: 1.15 }).put('steps', WHITE, 0, -0.4, 0.3, { size: [6.7, 1.1, 2.9] }); for (const q of [-4, 4]) lamp(d.from(0, 0, 1.1), q, 6.4); }
    b.put('strip', PAVING, 0, 0, 0, { size: [158, 0.1, 188], seen: 0 });
    const f = b.from(HEAD[0], 0, 72); f.put('basin', WHITE, 0, 0, 0, { size: [26, 3, 26], seen: 0 }).put('water', POOL, 0, 1.9, 0, { size: [22.4, undefined, 22.4], seen: 0 }).put('pedestal', WHITE, 0, 0, 0, { size: [5, 5.4, 5], seen: 3 }).put('stone-fish', WHITE, 0, 5.2, 0, { turn: 0.5, seen: 4, shade: 1.08 });
    for (const s of [-1, 1]) f.put('bench', WHITE, s * 19, 0, 2, { turn: Math.PI / 2, size: [7, undefined, undefined] });
  },
};
