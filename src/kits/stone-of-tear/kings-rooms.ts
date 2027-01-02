// The rooms that Tear kept empty for a king for a thousand years, and then gave to Rand: the round anteroom with its columns, and the
// bedchamber beyond it with windows on the river. And the corridor that leads to them.
//
// From the books: the anteroom's gilded lamps, its ring of redstone columns and its floor of black marble shot with gold; the wide
// bed, the gilding, the carpet of scarlet, gold and blue, the mirrors, the two silver wolves and the golden stag on the mantel, the scarlet
// draperies with eagles on them, and the stand for the sword. Ours: all sizes, and where each thing stands.
import type { Inside } from '../rooms';
import { BLACK, COLUMN, CRYSTAL, GILT, GOLD, hung, MARBLE, seamless, SILVER, stand, STONE, tapestry, TO, worn } from './stuffs';

/** The middle of the round room, its walls in so many corners, and how far they are from there. */
export const KINGS = { x: 223.4, z: -60, r: 75, corners: 24 } as const;
const { x: X, z: Z, r: R, corners: N } = KINGS, APO = R * Math.cos(Math.PI / N);
/** The bedchamber: its walls. */
const BED = { x: [X - 27, X + 27], z: [-188, Z - APO - 1] } as const;

export const kings: Inside = {
  says: [
    { what: 'The anteroom is round and more than fifty paces across. A hundred gilded lamps on golden chains light its ring of redstone columns, and the floor is black marble streaked with gold, laid so that it looks like one slab.', basis: 'book', src: [{ book: 'TSR', ch: 3 }] },
    { what: 'These were the king’s rooms before Artur Hawkwing, and they stood empty from then until Tear gave them to Rand.', basis: 'book', src: [{ book: 'TSR', ch: 3 }] },
    { what: 'Everything in the bedchamber is gilded or set with gems. Five people could sleep in the bed. The draperies are scarlet silk with golden eagles, and the narrow windows look west over the river.', basis: 'book', src: [{ book: 'TSR', ch: 2 }, { book: 'TSR', ch: 7 }] },
    { what: 'On the mantel two silver wolves with rubies for eyes pull down a golden stag.', basis: 'book', src: [{ book: 'TSR', ch: 2 }] },
    { what: 'The corridor, and where each piece of furniture stands. There are thirty lamps here in place of a hundred.', basis: 'guess', why: 'The books say what is in the rooms, not how they lie. A hundred lamps would hide the ceiling in a room that one can see whole.' },
  ],
  build(r) {
    r.room({ id: 'corridor', part: 'way', name: 'A corridor of the Stone', x: [25, 148], z: [184, 200], y: [0, 18], floor: worn(4), walls: seamless(0.92), ceiling: seamless(0.84) });
    r.room({ id: 'river-corridor', part: 'river', name: 'A corridor of the Stone', x: [133, 148], z: [-120, 183], y: [0, 18], floor: worn(4), walls: seamless(0.92), ceiling: seamless(0.84) });
    r.room({ id: 'anteroom', part: 'kings', spot: [X, Z + 60, Math.PI], name: 'The kings’ anteroom', plan: Array.from({ length: N }, (_, i) => { const a = ((i + 0.5) / N) * 2 * Math.PI; return [X + R * Math.cos(a), Z + R * Math.sin(a)] as const; }), y: [0, 38], floor: { mat: BLACK, shade: 0.34, size: 5 }, walls: seamless(0.95, 4.8), ceiling: seamless(0.86, 5) });
    r.room({ id: 'bedchamber', part: 'kings', spot: [X, BED.z[1] - 6, Math.PI], name: 'The king’s bedchamber', x: BED.x, z: BED.z, y: [0, 21], floor: worn(3.4, 0.9), walls: { mat: MARBLE, shade: 0.9, size: 4 }, ceiling: { mat: MARBLE, shade: 0.84, size: 5 } });
    r.door({ at: [24.5, 192], turn: -Math.PI / 2, w: 9, h: 13, y: 0, mat: STONE, shade: 0.9, trim: STONE });
    r.door({ at: [140.5, 183.5], turn: 0, w: 10, h: 14, y: 0, mat: STONE, shade: 0.9, trim: STONE });
    r.door({ at: [148.5, Z], turn: -Math.PI / 2, w: 12, h: 18, y: 0, mat: STONE, shade: 0.9, trim: GILT });
    r.door({ at: [X, Z - APO - 0.5], turn: 0, w: 8, h: 14, y: 0, mat: MARBLE, trim: GILT });
    for (const u of [-20, -10, 0, 10, 20]) r.window({ at: [X + u, -190], turn: Math.PI, w: 3.4, h: 10.4, y: 3.6, out: 10.1, mat: MARBLE, panes: [2, 4] });

    // Along the corridors: tapestries, lamps on tall stands, and treasures on pedestals.
    const a = r.on('corridor'), south = a.from(0, 0, 200, TO.front), b = r.on('river-corridor'), outer = b.from(148, 0, 0, TO.east), inner = b.from(133, 0, 0, TO.west);
    const DYES = ['sail|red', 'sail|navy', 'sail|green', 'sail|blue'] as const;
    for (let i = 0; i < 4; i++) { tapestry(south, -42 - i * 22, 3.6, DYES[i], 'sail|gold', 11, 11); stand(r, a, 53 + i * 22 - 22, 185.8, 0, 1.5); }
    a.put('gilt-chest', 'wood', 74, 0, 198.6, { turn: TO.front, shade: 1.1 }).put('pedestal', MARBLE, 118, 0, 198.4).put('leopard', GOLD, 118, 3.6, 198.4);
    for (let i = 0; i < 6; i++) { const z = 160 - i * 50; stand(r, b, 146.4, z, 0, 1.7); if (i < 5) { tapestry(inner, z - 25, 3.6, DYES[(i + 1) % 4], i % 2 ? 'sail|white' : 'sail|gold', 12, 11); b.put('rug', DYES[(i * 3) % 4], 140.5, 0, z - 25, { size: [8, undefined, 7.4], turn: Math.PI / 2, shade: 0.7 }); } }
    for (const [z, what, mat] of [[132, 'jar', 'sail|blue'], [34, 'leopard', GOLD], [-112, 'jar', MARBLE]] as const) outer.from(z, 0, 1.5).put('pedestal', MARBLE, 0, 0, 0).put(what, mat, 0, 3.6, 0, what === 'jar' ? { size: [1, 1.4, 1] } : {});
    b.put('gilt-chest', 'wood', 134.4, 0, 84, { turn: TO.west, shade: 1.1 });

    // The anteroom.
    const k = r.on('anteroom');
    k.put('floor-veins', GOLD, X, 0, Z, { size: [88, undefined, 88], shade: 1.1 });
    for (let i = 0; i < 12; i++) {
      const t = ((i + 0.5) / 12) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
      k.put('redstone-column', COLUMN, X + 46 * c, 0, Z + 46 * s, { size: [6.4, 38, 6.4], turn: t, shade: 1.15 });
      hung(r, k, X + 62 * Math.cos(t + 0.26), Z + 62 * Math.sin(t + 0.26), 0, 38, 15, 2.2, 0.9); hung(r, k, X + 34 * c, Z + 34 * s, 0, 38, 17, 2.4, 0.95);
    }
    for (let i = 0; i < 6; i++) { const t = (i / 6) * 2 * Math.PI; hung(r, k, X + 15 * Math.cos(t), Z + 15 * Math.sin(t), 0, 38, 19, 2.2, 0.95); }

    // The bedchamber. The bed has its head to the inner wall, and the hearth is across from it.
    const q = r.on('bedchamber'), [x0, x1] = BED.x, [z0, z1] = BED.z, east = q.from(x1, 0, 0, TO.east), west = q.from(x0, 0, 0, TO.west), river = q.from(X, 0, z0, TO.back), hallway = q.from(X, 0, z1, TO.front);
    const bed = west.from(-160, 0, 0.4); // along that wall x runs the other way
    bed.put('great-bed', GILT, 0, 0, 0).put('great-bedding', 'sail|white', 0, 1.1, 0.3).put('bed-curtains', 'sail|red', 0, 1.9, 0, { size: [undefined, 8.4], shade: 0.9 });
    east.put('marble-mantel', MARBLE, -160, 0, 0, { shade: 1.04 }); const fire = east.from(-160, 0, 0); fire.put('fire-logs', 'wood', 0, 0.1, 1.1, { shade: 0.6 });
    const shelf = east.from(-160, 7.8, 2.1);
    shelf.put('stag', GOLD, 0, 0, 0, { shade: 1.1, when: 'stone-mantel-figures' });
    for (const s of [-1, 1]) { const w = shelf.from(s * 2.2, 0, 0.05, s > 0 ? Math.PI : 0); w.put('wolf', SILVER, 0, 0, 0, { shade: 1.05, when: 'stone-mantel-figures' }).put('wolf-eyes', 'sail|red', 1.15, 1.32, 0, { when: 'stone-mantel-figures' }); shelf.put('melted-lump', SILVER, s * 2.4, 0, 0, { when: '!stone-mantel-figures' }); }
    shelf.put('melted-lump', GOLD, 0, 0, 0, { size: [2.2, 0.8, 1.3], turn: 1, when: '!stone-mantel-figures' });
    const carpet = { size: [26, undefined, 17] as const, turn: Math.PI / 2 }; q.put('rug-great', 'sail|red', X, 0, -162, { ...carpet, shade: 0.8 }).put('rug-scrolls', 'sail|gold', X, 0, -162, { ...carpet, shade: 0.95 }).put('rug-scrolls-b', 'sail|blue', X, 0, -162, carpet);
    for (const u of [-20, -10, 0, 10, 20]) river.put('silk-curtains', 'sail|red', u, 1.6, 0, { size: [6.6], shade: 1.05 }).put('curtain-eagles', 'sail|gold', u, 1.6, 0, { size: [6.6] });
    for (const u of [-15, 15]) river.put('gilt-chest', 'wood', u, 0, 1.6, { shade: 1.15 });
    hallway.put('gilt-wardrobe', GILT, 17.5, 0, 0, { shade: 0.9 }).put('wall-mirror', GILT, 9, 4, 0).put('mirror-glass', SILVER, 9, 4.35, 0).put('wall-mirror', GILT, -9, 4, 0).put('mirror-glass', SILVER, -9, 4.35, 0);
    // The stand that the High Lords had made for the sword, and the sword on it while it lay there.
    const sword = hallway.from(-19, 0, 1.6); sword.put('sword-stand', GILT, 0, 0, 0).put('stand-gems', 'sail|red', 0, 0, 0).put('stand-gems-b', 'sail|blue', 0, 0, 0).put('callandor-laid', CRYSTAL, 0, 3.45, 0.5, { shade: 1.4, when: 'callandor-on-its-stand' });
    for (const [x, z, t] of [[X + 12, -172, 2.2], [X + 13, -151, 0.8], [X - 8, -178, 3.1], [X - 9, -144, 0]] as const) q.put('gilt-chair', GILT, x, 0, z, { turn: t });
    q.put('round-table', GILT, X + 15, 0, -178, { size: [3, 2.5, 3], shade: 1.05 }).put('pitcher-and-basin', SILVER, X + 15, 2.5, -178); q.put('round-table', GILT, X - 14, 0, -180, { size: [3.4, 2.5, 3.4] });
    for (let i = 0; i < 7; i++) q.put('open-book', MARBLE, X - 14 + [0, 0.8, -3, 5, 30, 24, 9][i], i < 2 ? 2.5 : 0.05, -180 + [0.5, -0.8, 4, 2, 24, 10, 32][i], { turn: i * 1.3, shade: 0.95 });
    for (const [x, z] of [[x0 + 2.6, -149.6], [x0 + 2.6, -170.6], [x1 - 2.6, -150], [x1 - 2.6, -170]] as const) stand(r, q, x, z, 0, 2);
    hung(r, q, X, -162, 0, 21, 11.5, 2.2, 0.9);
  },
};
