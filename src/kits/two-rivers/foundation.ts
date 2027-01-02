// The old foundation south of the Winespring Inn, with the oak that grew up through the middle of it.
import { GRASS } from '../../layers/settlements/kits';
import type { Building, Forms } from '../format';
import { chance, type Model } from '../model';

/** Ten feet of the old stones, as broad as a cart, laid without mortar and worn to uneven heights. */
function course(m: Model, rich: boolean) {
  if (!rich) { m.at(0.98).box(-5, -2, -3, 5, 2.65, 3, 'b'); return; }
  m.at(0.6).box(-5, -2, -2.9, 5, 1.7, 2.9, 'b');
  for (const [j, [z0, z1, k]] of ([[-3, -0.7, 3], [-0.7, 0.8, 2], [0.8, 3, 4]] as const).entries()) {
    let x = -5;
    for (let i = 0; i < k; i++) {
      const to = i === k - 1 ? 5 : x + (10 / k) * (0.8 + 0.4 * chance(i, j + 3)), top = 2.15 + 0.85 * chance(i, j + 60), g = 0.06;
      m.at(0.9 + 0.2 * chance(i, j + 9)).box(x + g, 1.1, z0 + g, to - g, top, z1 - g, 'b');
      if (j !== 1) m.at(0.84 + 0.2 * chance(i, j + 30)).box(x + g, -2, z0 + (j ? 0.5 : -0.1), to + 0.3 - g, 1.05, z1 - (j ? -0.1 : 0.5), 'b');
      x = to;
    }
  }
}
export const foundationParts: Forms = {
  'old-stones': { size: [10, 3, 6], stretch: [1.35, 2, 1.4], fine: (m) => course(m, true), plain: (m) => course(m, false) },
};

const book = [{ book: 'EotW' as const, ch: 1 }];
export const foundation: Building = {
  id: 'winespring-foundation', name: 'The old foundation and its oak', place: 'emonds-field', ground: [176, 176], sign: null,
  says: [
    { what: 'These stones are left from a building much larger than the inn, and far older. People in the village say that an inn has stood by the Winespring Water for two thousand years.', basis: 'book', src: [...book, { book: 'TFoH', ch: 25 }] },
    { what: 'A huge, spreading oak grows from the middle. Its bole is thirty paces round, and its branches are as thick as a man.', basis: 'book', src: book },
    { what: 'There are tables and benches under the branches, where people sit of an afternoon to watch a game of bowls.', basis: 'book', src: [...book, { book: 'TSR', ch: 29 }] },
    { what: 'How long and wide the foundation is, one wall across it, and where it has fallen.', basis: 'guess', why: 'The books only call it much larger than the inn. People sit on its edge and jump down from it, so it stands low.' },
    { what: 'How tall the oak is, and how its roots run.', basis: 'guess', why: 'Taken from the oldest oaks of England, made larger to fit the bole.' },
  ],
  build(b) {
    const SIDES = [[-74, -74, 74, -74], [74, -74, 74, 74], [74, 74, -74, 74], [-74, 74, -74, -74], [-18, -24, -18, -74]] as const;
    for (const [n, [x0, z0, x1, z1]] of SIDES.entries()) {
      const long = Math.hypot(x1 - x0, z1 - z0), bays = Math.round(long / 10), turn = Math.atan2(z1 - z0, x1 - x0);
      for (let i = 0; i < bays; i++) {
        const t = (i + 0.5) / bays, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, worn = 0.5 + 0.5 * Math.sin(i * 0.9 + n * 2.1), lost = b.rng(), at = b.apart(x, z, turn);
        // Where it is lowest, only a heap is left, and grass over it.
        if (i > 0 && i < bays - 1 && worn + lost * 0.5 < 0.24) { at.put('rubble', 'stone', 0, 0, 0, { size: [12, 2, 9], seen: 0, shade: 0.74 }).put('mound', GRASS, 3, -0.7, 2, { size: [13, 2, 10], seen: 4 }); continue; }
        const high = 1.7 + 2.3 * worn + 0.7 * lost;
        at.put('old-stones', 'stone', 0, 0, 0, { size: [long / bays + 0.3, high, 6.4], turn: lost < 0.5 ? 0 : Math.PI, seen: 0, shade: 0.72 + 0.1 * lost });
        if (lost > 0.72) at.put('rubble', 'stone', b.between(-2, 2), 0, (i % 2 ? 1 : -1) * 4.5, { size: [8, 1.5, 6], seen: 0, shade: 0.72 });
        else if (lost < 0.25) at.put('scrub', GRASS, b.between(-3, 3), 0, (i % 2 ? 1 : -1) * 4.2, { size: [b.between(4, 7), b.between(1.6, 2.8), 3.4], turn: 0, seen: 2, shade: 0.9 });
      }
    }
    b.tree(0, 0, 108, { kind: 'ancient-oak' });
    for (const [x, z, turn] of [[-44, 26, 0.3], [-34, 48, -0.2], [30, 44, 0.9], [48, 20, 1.4], [42, -34, 0.5]]) {
      const at = b.apart(x, z, turn); at.put('table', 'wood', 0, 0, 0); for (const s of [-1, 1]) at.put('bench', 'wood', 0, 0, s * 2.6);
    }
  },
};
