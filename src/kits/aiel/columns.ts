// The heart of Rhuidean's great plaza: the rings of glass columns, Avendesora beside them, and what the Aes Sedai sent there.
import type { Building, Raise } from '../format';
import { BRONZE, CRYSTAL, DEEP, GOLD, GREEN, IRON, MARBLE, RED, ROCK, SEA, SILVER, SKY } from './mats';
import { paved } from './rhuidean';
import { LIMBS } from './rhuidean-parts';

const WOOD = 'trunk', src = [{ book: 'TSR', ch: 24 }];
/** The columns' middle, their rings, and where the tree stands. */
export const MID = [52, -6] as const, TREE = [-74, -44] as const;
const RINGS = [14, 25, 36, 47, 58], DOOR = [-40, 52] as const;

/** The rings of glass, round this point. */
export function rings(b: Raise) {
  for (const r of RINGS) { const n = Math.floor((r * 2 * Math.PI) / 10.5); for (let i = 0; i < n; i++) { const a = ((i + (r % 2) / 2) / n) * 2 * Math.PI; b.put('glass-column', CRYSTAL, r * Math.cos(a), 0.2, r * Math.sin(a), { size: [1.15, b.between(86, 92), 1.15], turn: a * 3, seen: 2.5, shade: 1.12 }); } }
}
/** The Tree of Life, or what the fire left of it: black bark and bare boughs (TFoH 2). */
export function avendesora(tree: Raise, burnt = false) {
  tree.put('great-bole', burnt ? IRON : WOOD, 0, 0, 0, { seen: 0, shade: burnt ? 0.55 : 1.3 });
  for (const [x, y, z, s] of LIMBS) { const mat = tree.rng() < 0.5 ? GREEN : DEEP, turn = tree.rng() * 6, shade = tree.between(1.05, 1.3); if (!burnt) tree.put('trefoil-leaves', mat, x * 1.06, y - 7, z * 1.06, { size: [42 * s, 23 * s, 42 * s], turn, seen: 0, shade }); }
}
/** One of the hundreds of things that lie about the plaza, each of which may do anything at all. */
export function curio(at: Raise) {
  const r = at.rng(), k = at.between(0.8, 1.25), any = at.pick([CRYSTAL, MARBLE, BRONZE, ROCK, IRON, GOLD, SEA]);
  if (r < 0.34) { const h = at.between(5.6, 6.4) * at.pick([1, 1, 0.75, 0.64]); at.put('statue', at.pick([MARBLE, ROCK, CRYSTAL, BRONZE]), 0, 0, 0, { size: [h * 0.46, h, h * 0.46], shade: 0.9 }); }
  else if (r < 0.43) at.put('plinth', CRYSTAL, 0, 0, 0, { size: [2 * k, 3 * k, 2 * k] });
  else if (r < 0.53) at.put('thing-spire', at.pick([CRYSTAL, CRYSTAL, SKY, SEA]), 0, 0, 0, { size: [2.6, 6 * k, 2.6], shade: 1.1 });
  else if (r < 0.61) at.put('thing-frame', GOLD, 0, 0, 0, { shade: 1.05 }).put('thing-glass', at.pick([CRYSTAL, SKY, SEA]), 0, 0.75, 0, { shade: 1.1, seen: 2.5 });
  else if (r < 0.67) at.put('thing-hoop', at.pick([BRONZE, CRYSTAL, ROCK]), 0, 0, 0, { size: [6.4 * k, 6.6 * k, undefined] });
  else if (r < 0.74) at.put('thing-rods', any, 0, 0, 0, { size: [undefined, 7 * k, undefined] });
  else if (r < 0.81) at.put('thing-ball', any, 0, 0, 0, { size: [3 * k, 4.4 * k, 3 * k] });
  else if (r < 0.87) at.put('thing-coil', at.pick([BRONZE, IRON, CRYSTAL]), 0, 0, 0, { size: [3 * k, 5 * k, 3 * k] });
  else if (r < 0.93) at.put('thing-slab', any, 0, 0, 0, { size: [3.4 * k, 4.6 * k, undefined], shade: 0.95 });
  else if (r < 0.965) at.put('jar', BRONZE, 0, 0, 0, { size: [1.8, at.between(2.6, 5), 1.8] });
  else at.put('silver-ring', SILVER, 0, 0, 0, { turn: 0 });
}
export const columns: Building = {
  id: 'glass-columns', name: 'The glass columns of Rhuidean', place: 'rhuidean', ground: [300, 260], sign: null,
  says: [
    { what: 'Clear glass columns rise in rings within rings, each perhaps a foot thick and nearly as tall as the tree beside them.', basis: 'book', src: [...src, { book: 'TSR', ch: 25 }] },
    { what: 'They stand three paces or more apart, on smooth white stone.', basis: 'book', src: [{ book: 'TSR', ch: 25 }] },
    { what: 'Aielmen who would be chiefs, and women who would be Wise Ones, walk through them and live their people’s past.', basis: 'book', src: [{ book: 'TSR', ch: 25 }, { book: 'TSR', ch: 26 }, { book: 'ToM', ch: 48 }] },
    { what: 'Avendesora, the Tree of Life, is a good hundred feet tall, and its leaves have three lobes.', basis: 'book', src },
    { what: 'Hundreds of things, perhaps thousands, lie about the plaza, and Rand takes them all for things of the Power: statues from a man’s size down to half that, a flat silver ring ten feet across, a crystal plinth, a black spear on its end, a twisted doorway of red stone.', basis: 'book', src: [...src, { book: 'TFoH', ch: 2 }] },
    { what: 'This is the plaza as Rand and Mat found it. Later the tree burned, though it was said to live, and much of the rest was thrown about.', basis: 'book', src: [{ book: 'TSR', ch: 58 }, { book: 'TFoH', ch: 2 }] },
    { what: 'Five rings, more than one each of the ring and the plinth, and what stands where.', basis: 'guess', why: 'The book doesn’t count the rings, and says every shape imaginable without naming many. The whole plaza is about a mile across, and this is only its middle.' },
  ],
  build(b) {
    paved(b, 300, 260);
    rings(b.from(MID[0], 0, MID[1]));
    avendesora(b.from(TREE[0], 0, TREE[1]));
    b.put('twisted-doorway', RED, DOOR[0], 0.3, DOOR[1], { turn: 0.5, shade: 1.4 });
    b.put('black-spire', IRON, 40, 0.3, 96);
    // Clear lanes lead in from the streets: along z and along x, through the columns' middle.
    for (let i = 0, k = 0; k < 300 && i < 9000; i++) {
      const x = b.between(-144, 144), z = b.between(-124, 124), dx = x - MID[0], dz = z - MID[1];
      if (Math.hypot(dx, dz) < 70 || Math.abs(dx) < 9 || Math.abs(dz) < 9 || Math.hypot(x - TREE[0], z - TREE[1]) < 16) continue;
      if (Math.hypot(x - DOOR[0], z - DOOR[1]) < 9) continue;
      k++;
      curio(b.from(x, 0.3, z, b.rng() * 6.28));
    }
  },
};
