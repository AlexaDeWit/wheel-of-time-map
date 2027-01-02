// The Heart of the Stone, and the way down to it from the door on the terrace.
//
// From the books: a great vaulted chamber, columns of polished redstone, ten feet through, in rows that end in shadow,
// and among them, under a dome far overhead, the open floor where the High Lords stood in a ring. Golden lamps hang on golden chains. The
// floorstones are pale and worn. And the sword: in the air, then driven into the floor, then gone. Ours: every other measure, how many
// columns there are, the vaults between them, and the stair.
import { groinsRise, type Groins } from '../groins';
import type { Inside } from '../rooms';
import { COLUMN, CRYSTAL, FLOOR, hung, seamless, stand, STONE, tapestry, TO, worn } from './stuffs';

/** Feet: from the middle of the hall to its walls, from column to column, its floor, where its vaults spring, and half the width of what is open under the dome. */
export const HALL = { half: 121, bay: 22, floor: -28, spring: 26, open: 55 } as const;
const VAULT: Groins = { bay: HALL.bay, high: 11, open: HALL.open, drum: 8, dome: 43 };
/** Feet from the middle to each line of columns. */
const LINES = [-99, -77, -55, -33, -11, 11, 33, 55, 77, 99];

export const heart: Inside = {
  says: [
    { what: 'Huge columns of polished redstone, each ten feet thick, stand in rows round the dome like trees in a forest. They run off into shadow, and the hall rings with every step.', basis: 'book', src: [{ book: 'TDR', ch: 55 }, { book: 'TSR', ch: 21 }] },
    { what: 'Golden lamps hang on golden chains over a floor of pale stones, worn by three thousand years of feet.', basis: 'book', src: [{ book: 'TSR', ch: 21 }, { book: 'TFoH', ch: 14 }, { book: 'TSR', ch: 35 }] },
    { what: 'For most of that time nobody came in here but the High Lords, four times a year.', basis: 'book', src: [{ book: 'TSR', ch: 21 }] },
    { what: 'The hall is 240 feet square, with 84 columns, and the dome rises 160 feet over its floor. The stair from the terrace is ours too.', basis: 'guess', why: 'The books count nothing in here. The columns stand as close as such thick ones need, and the dome is as wide as one that men have built.' },
  ],
  build(r) {
    const { half, floor, spring } = HALL;
    r.room({ id: 'guard-hall', part: 'door', spot: [0, 198, Math.PI], name: 'The guard hall', x: [-24, 24], z: [176, 202], y: [0, 26], floor: worn(4), walls: seamless(0.92), ceiling: seamless(0.84) });
    r.room({ id: 'great-stair', part: 'door', name: 'The great stair', x: [-13, 13], z: [124, 174], y: [floor, 24], floor: worn(4), walls: seamless(0.9), ceiling: seamless(0.8) });
    r.room({ id: 'heart', part: 'heart', spot: [0, 17, Math.PI], name: 'The Heart of the Stone', x: [-half, half], z: [-half, half], y: [floor, spring], vault: { rise: groinsRise(VAULT), groins: VAULT }, floor: worn(7.33, 1.02), walls: seamless(1.25, 7.5), ceiling: seamless(1.5, 4) });
    r.door({ at: [0, 204], turn: 0, w: 9, h: 15, y: 0, out: 4.2, mat: STONE, shade: 0.8, leaf: { part: 'great-door-leaf', mat: 'wood', shade: 1.1, out: 1.4, size: [9, 15] } });
    r.door({ at: [0, 175], turn: 0, w: 14, h: 18, y: 0, mat: STONE, shade: 0.9 });
    r.door({ at: [0, 122.5], turn: 0, w: 12, h: 31, y: floor, mat: STONE, shade: 0.9 });
    r.climb({ x: [-13, 13], z: [133, 174], y: [floor, 0], up: '+z', mat: FLOOR, shade: 0.92 });

    // The hall over the stair, where Defenders kept the door.
    const g = r.on('guard-hall'), front = g.from(0, 0, 202, TO.front), west = g.from(-24, 0, 189, TO.west);
    for (const x of [-15.5, 15.5]) { stand(r, g, x, 180, 0, 2); front.put('bench', 'wood', x, 0, 1.1, { size: [7], shade: 0.9 }); tapestry(front, x, 8, x < 0 ? 'sail|red' : 'sail|navy', 'sail|gold'); }
    west.put('gilt-chest', 'wood', -6, 0, 1.3, { shade: 1.1 }); tapestry(west, 2, 7, 'sail|green', 'sail|gold');
    hung(r, g, 0, 189, 0, 26, 13.5, 3.4, 1);
    const s = r.on('great-stair'); stand(r, s, -10.6, 126.6, floor, 1.8); stand(r, s, 10.6, 126.6, floor, 1.8);
    hung(r, s, 0, 150, floor, 52, 36, 4, 1.1);

    const h = r.on('heart');
    for (const x of LINES) for (const z of LINES) if (Math.abs(x) > 54 || Math.abs(z) > 54) h.put('redstone-column', COLUMN, x, 0, z, { shade: 1.12 + 0.08 * Math.sin(x * 3.1 + z * 1.7) });
    // Lamps stand close round the open floor, and further out there are only a few.
    for (const u of [-44, 0, 44]) for (const v of [-66, 66]) { hung(r, h, u, v, floor, 64.6, 19, 5.5); hung(r, h, v, u, floor, 64.6, 19, 5.5); }
    for (const z of [88, 110]) hung(r, h, 0, z, floor, 64.6, 22, 3.6, 1.1);
    for (const [x, z] of [[-88, -88], [88, -88], [-88, 88], [88, 88], [-110, 0], [110, 0], [0, -110]] as const) hung(r, h, x, z, floor, 64.6, 17, 3.2, 1.1);
    for (const u of [-27, 27]) for (const v of [-27, 27]) r.light(u, floor + 84, v, 16); // what all those lamps send up into the dome
    for (const u of [-22, 22]) for (const v of [-49, 49]) { stand(r, h, u, v, floor, 2); stand(r, h, v, u, floor, 2); }

    // Callandor, where the story has it.
    h.put('callandor', CRYSTAL, 0, 4.4, 0, { shade: 1.6, when: 'callandor-in-the-air', turns: 24 });
    h.put('callandor-sunk', CRYSTAL, 0, 0, 0, { turn: 0.3, shade: 1.45, when: 'callandor-in-the-floor' }).put('floor-cracks', FLOOR, 0, 0, 0, { shade: 0.5, when: 'callandor-in-the-floor' });
    h.put('sword-hole', STONE, 0, 0, 0, { turn: 0.3, when: 'callandor-taken' }).put('floor-cracks', FLOOR, 0, 0, 0, { shade: 0.5, when: 'callandor-taken' });
    r.light(0, floor + 9, 0, 1.6);
  },
};
