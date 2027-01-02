// What stands in the open: the statue in the Amhara Market, and a watchstand of the Street Guards.
import type { Building } from '../format';
import { book, GRAY, MARBLE, PAVING, STONE } from './build';

export const statue: Building = {
  id: 'savion-amhara-statue', name: 'The statue in the Amhara Market', place: 'far-madding', ground: [110, 110], sign: null,
  says: [
    { what: 'Savion Amhara is one of the three women the city honours most. In the middle of the square her marble likeness, two spans high, stands on a round base, also marble.', basis: 'book', src: book(22) },
    { what: 'She wears robes trimmed with fur, heavy chains of office and a jewelled diadem. Her right hand grips a sword whose point rests between her slippers, and her left points in warning at the Tear Gate.', basis: 'book', src: book(22) },
    { what: 'A Street Guard waits below with a long pole to keep the pigeons off her.', basis: 'book', src: book(22) },
    { what: 'The square is one of three where foreigners may trade. It has no stalls and no goods on show.', basis: 'book', src: book(22) },
    { what: 'Another large square has a huge statue of Einion Avharin, who points at the Caemlyn Gate.', basis: 'book', src: book(23) },
    { what: 'The pedestal is eight feet high.', basis: 'guess', why: 'The novel says only that it is round. A guard with a long pole must be able to reach her.' },
  ],
  build(b) { b.put('yard', PAVING, 0, 0, 0, { size: [108, 0.12, 108], seen: 0 }).put('pedestal', MARBLE, 0, 0, 0, { seen: 0 }).put('savion', MARBLE, 0, 8, 0, { seen: 0, shade: 1.02 }); b.from(-26, 0, 20, 0.5).put('sedan-chair', 'wood', 0, 0, 0); b.from(-14, 0, -30, -0.6).put('sedan-chair', 'wood', 0, 0, 0, { shade: 1.15 }); },
};
export const stand: Building = {
  id: 'far-madding-watchstand', name: 'A watchstand of the Street Guards', place: 'far-madding', ground: [44, 44], sign: null,
  says: [
    { what: 'A stand of stone with steps, wherever a street of any width meets the Street of Joy, and in the narrow streets too. The alleys have none.', basis: 'book', src: book(22, 33) },
    { what: 'One guard looks out from the top with a wooden rattle on his belt. Two wait at the foot with a cudgel and a catchpole.', basis: 'book', src: book(22, 34) },
    { what: 'Eight feet up to its floor, with a wall round three sides.', basis: 'guess', why: 'The books give no size. The man on it must see over a crowd and climb down fast.' },
  ],
  build(b) { b.put('yard', PAVING, 0, 0, 0, { size: [42, 0.12, 42], seen: 0 }).put('watchstand', STONE, 0, 0, 4, { seen: 0, shade: GRAY * 1.05 }); b.from(4.4, 0, 2, 0).put('catchpole', 'wood', 0, 0, 0, { seen: 1.5 }); b.from(-7, 0, 6, 0).put('bench', 'wood', 0, 0, 0, { size: [4, undefined, undefined], turn: Math.PI / 2 }); },
};
