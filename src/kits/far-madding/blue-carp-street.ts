// A bend of Blue Carp Street with Zeram's boot shop, where Rand and Lan went in through the roof.
import type { Building } from '../format';
import { book, DARK, LANE, PAVING, SAYS, GRAY, STONE, trap } from './build';
import { dwelling } from './houses';

export const bootShop: Building = {
  id: 'zerams-boot-shop', name: 'Zeram’s boot shop on Blue Carp Street', place: 'far-madding', ground: [280, 150],
  sign: { what: 'A boot.', basis: 'guess', why: 'The books never describe a sign.' },
  says: [
    { what: 'The house is on a street too narrow for a carriage. It has three full storeys and an attic under a peaked roof of slate, and windows only in front.', basis: 'book', src: book(33) },
    { what: 'To the south an alley parts it from a house of one storey. To the north a seamstress’s house of two storeys is hard against it.', basis: 'book', src: book(33) },
    { what: 'Three more roofs follow, and then the low shop of a candlemaker with an alley at its side. A cabinetmaker’s house of three storeys shares that alley.', basis: 'book', src: book(33) },
    { what: 'High in the slates, near the peak, is a trapdoor with metal round it against the rain. It opens into a dusty attic.', basis: 'book', src: book(33) },
    { what: 'Stairs of their own climb from the shop to the third floor, where two men had taken rooms.', basis: 'book', src: book(33) },
    { what: 'Behind the row runs another alley, a little wider, rutted by the rubbish barrows. No window looks on it.', basis: 'book', src: book(33) },
    { what: 'Across the street is the small shop of a cutler, whose eaves keep off the rain. Peddlers sell pies, fried fish and roasted peas.', basis: 'book', src: book(33) },
    { what: 'The street lies just above the Illian Gate. It bends one way and then the other, and beyond the bend is a watchstand.', basis: 'book', src: book(32, 33) },
    { what: 'The watchstand is fifty paces past the candlemaker’s, at a crossing. It is not shown here.', basis: 'book', src: book(33, 34) },
    { what: 'How high the three roofs between are, and that the shop has a sign.', basis: 'guess', why: 'They are told only as roofs that one could cross.' }, SAYS.windows, SAYS.sizes,
  ],
  build(b) {
    const DEEP = 32, at = { x: 0, z: 4, t: 0 }, lots: [id: string, w: number, storeys: number, gap: number, bend: number][] = [['low', 27, 1, 5, 0], ['zeram', 25, 3, 0, 0], ['seamstress', 26, 2, 0, 0.05], ['one', 23, 2, 0, 0.07], ['two', 25, 2, 0, 0.08], ['three', 24, 2, 0, 0.08], ['candle', 24, 1, 6, 0.06], ['cabinet', 30, 3, 0, 0.04]];
    at.x = -112;
    for (const [id, w, storeys, gap, bend] of lots) {
      // Front corner to front corner, the street turning away as it goes north.
      at.t -= bend;
      const c = Math.cos(at.t), s = Math.sin(at.t), h = storeys * 9.7 + (storeys === 1 ? 1 : 0), here = b.from(at.x + (c * w) / 2 + (s * DEEP) / 2, 0, at.z + (s * w) / 2 - (c * DEEP) / 2, at.t);
      const place = id === 'low' || id === 'cabinet' ? 'alone' : id === 'zeram' ? 'left' : id === 'candle' ? 'right' : 'middle', plot = { w, deep: DEEP, h, storeys, rise: id === 'zeram' ? 20 : 15 + 1.5 * b.rng(), place } as const;
      const walls = dwelling(here, plot, { side: id === 'zeram' ? -1 : 1, hatch: false, deepEaves: storeys < 3, chimney: [id === 'zeram' ? 0.43 : 0.42], trade: id === 'zeram' ? ['trade-boot', 'wood', 0.75] : id === 'seamstress' ? ['trade-needle', 'metal', 1] : id === 'candle' ? ['trade-candle', 'whitestone', 1] : id === 'cabinet' ? ['trade-lamp', 'metal', 1] : id === 'two' ? ['trade-pot', DARK, 1] : undefined });
      if (id === 'zeram') trap(walls.back, plot, 3, 0.74);
      // The wall of a house that rises over its lower neighbour shows there.
      if (id === 'zeram') { walls.right.bays('ashlar', STONE, DEEP, 18, { size: [undefined, h - 18, undefined], shade: GRAY }); walls.right.put('ashlar-gable', STONE, 0, h, 0, { size: [DEEP, 20, undefined], shade: GRAY }).put('skew', STONE, 0, h, 0, { size: [DEEP, 20, undefined], shade: GRAY * 1.06, seen: 3 }); }
      if (id === 'one') walls.front.put('barrel', 'wood', -3, 0, 1.8); if (id === 'three') walls.back.put('crates', 'wood', -6, 0, 0.5);
      if (id === 'candle') b.from(here.parts[here.parts.length - 1].x - 16, 0, at.z - 50, 1.1).put('barrow', 'wood', 0, 0, 0);
      at.x += c * (w + gap); at.z += s * (w + gap);
    }
    // The cutler's, across the way, low enough to see over.
    const cutler = { w: 24, deep: 26, h: 10.6, storeys: 1, rise: 13, place: 'alone' } as const; dwelling(b.from(-38, 0, 4 + 18 + 13, Math.PI), cutler, { trade: ['trade-knife', 'metal', 0.9], side: 1, hatch: false });
    b.put('strip', PAVING, -58, 0, 13, { size: [118, 0.12, 17], seen: 0 }); b.from(61, 0, 5, -0.2).put('strip', PAVING, 0, 0, 0, { size: [134, 0.14, 17], seen: 0 });
    b.put('strip', LANE, -58, 0, -33, { size: [118, 0.1, 9], seen: 0 }); b.from(60, 0, -42, -0.2).put('strip', LANE, 0, 0, 0, { size: [128, 0.13, 9], seen: 0 });
    b.from(-4, 0, 15, 0.25).put('barrow', 'wood', 0, 0, 0, { shade: 1.1 }); b.from(-70, 0, 17, -2.9).put('barrow', 'wood', 0, 0, 0); b.from(-96, 0, -33, 0.2).put('barrow', 'wood', 0, 0, 0, { shade: 0.85 });
  },
};
