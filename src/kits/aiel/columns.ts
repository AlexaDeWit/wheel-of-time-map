// The heart of Rhuidean's great plaza: the rings of glass columns, Avendesora beside them, and what the Aes Sedai sent there.
import type { Building } from '../format';
import { BRONZE, CRYSTAL, DEEP, GREEN, IRON, MARBLE, RED, ROCK } from './mats';
import { paved } from './rhuidean';
import { LIMBS } from './rhuidean-parts';

const WOOD = 'trunk', src = [{ book: 'TSR', ch: 24 }];
/** The columns' middle, their rings, and where the tree stands. */
const MID = [52, -6] as const, RINGS = [14, 25, 36, 47, 58], TREE = [-74, -44] as const, DOOR = [-40, 52] as const;
export const columns: Building = {
  id: 'glass-columns', name: 'The glass columns of Rhuidean', place: 'rhuidean', ground: [300, 260], sign: null,
  says: [
    { what: 'Clear glass columns rise in rings within rings, each perhaps a foot thick and nearly as tall as the tree beside them.', basis: 'book', src: [...src, { book: 'TSR', ch: 25 }] },
    { what: 'They stand three paces or more apart, on smooth white stone.', basis: 'book', src: [{ book: 'TSR', ch: 25 }] },
    { what: 'Aielmen who would be chiefs, and women who would be Wise Ones, walk through them and live their people’s past.', basis: 'book', src: [{ book: 'TSR', ch: 25 }, { book: 'TSR', ch: 26 }, { book: 'ToM', ch: 48 }] },
    { what: 'Avendesora, the Tree of Life, is a good hundred feet tall, and its leaves have three lobes.', basis: 'book', src },
    { what: 'Hundreds of things, perhaps thousands, lie about the plaza, and Rand takes them all for things of the Power: statues from a man’s size down to half that, a flat silver ring ten feet across, a crystal plinth, a black spike on its end, a twisted doorway of red stone.', basis: 'book', src: [...src, { book: 'TFoH', ch: 2 }] },
    { what: 'This is the plaza as Rand and Mat found it. Later the tree burned, though it was said to live, and much of the rest was thrown about.', basis: 'book', src: [{ book: 'TSR', ch: 58 }, { book: 'TFoH', ch: 2 }] },
    { what: 'Five rings, more than one each of the ring, the plinth and the spike, and what stands where.', basis: 'guess', why: 'The book doesn’t count the rings, and says every shape imaginable without naming many. The whole plaza is about a mile across, and this is only its middle.' },
  ],
  build(b) {
    paved(b, 300, 260);
    for (const r of RINGS) { const n = Math.floor((r * 2 * Math.PI) / 10.5); for (let i = 0; i < n; i++) { const a = ((i + (r % 2) / 2) / n) * 2 * Math.PI; b.put('glass-column', CRYSTAL, MID[0] + r * Math.cos(a), 0.2, MID[1] + r * Math.sin(a), { size: [1.15, b.between(86, 92), 1.15], turn: a * 3, seen: 2.5, shade: 1.12 }); } }
    const tree = b.from(TREE[0], 0, TREE[1]);
    tree.put('great-bole', WOOD, 0, 0, 0, { seen: 0, shade: 1.3 });
    for (const [x, y, z, s] of LIMBS) tree.put('trefoil-leaves', b.rng() < 0.5 ? GREEN : DEEP, x * 1.06, y - 7, z * 1.06, { size: [42 * s, 23 * s, 42 * s], turn: b.rng() * 6, seen: 0, shade: b.between(1.05, 1.3) });
    b.put('twisted-doorway', RED, DOOR[0], 0.3, DOOR[1], { turn: 0.5, shade: 1.4 });
    // Clear lanes lead in from the streets: along z and along x, through the columns' middle.
    for (let i = 0, k = 0; k < 300 && i < 9000; i++) {
      const x = b.between(-144, 144), z = b.between(-124, 124), dx = x - MID[0], dz = z - MID[1];
      if (Math.hypot(dx, dz) < 70 || Math.abs(dx) < 9 || Math.abs(dz) < 9 || Math.hypot(x - TREE[0], z - TREE[1]) < 16) continue;
      if (Math.hypot(x - DOOR[0], z - DOOR[1]) < 9) continue;
      const at = b.from(x, 0.3, z, b.rng() * 6.28), r = b.rng();
      k++;
      if (r < 0.36) { const h = b.between(5.95, 6.5) * b.pick([1, 1, 0.75, 0.55]); at.put('statue', b.pick([MARBLE, ROCK, CRYSTAL, BRONZE]), 0, 0, 0, { size: [h * 0.46, h, h * 0.46], shade: 0.9 }); }
      else if (r < 0.52) at.put('plinth', CRYSTAL, 0, 0, 0);
      else if (r < 0.66) at.put('black-spire', IRON, 0, 0, 0);
      else if (r < 0.69) at.put('silver-ring', CRYSTAL, 0, 0, 0, { turn: 0 });
      else if (r < 0.86) at.put('jar', BRONZE, 0, 0, 0, { size: [1.8, b.between(2.6, 5), 1.8] });
      else at.put('pedestal', b.pick([MARBLE, RED, IRON]), 0, 0, 0, { size: [4, b.between(4.1, 7), 4], shade: 0.95 });
    }
  },
};
