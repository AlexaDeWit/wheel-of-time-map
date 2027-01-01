// The Kin's farm, just out of sight north of Ebou Dar: a white village of women in a hollow among three hills.
import { GROUND as YARD, GRASS } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Building } from '../format';
import { paved } from './houses';
import { HILL, hillAt } from './outdoors';
import { BRICK, PLASTER } from './stuffs';
import { white } from './white';

const ROCK = `stone|${Biome.Ice}` as const, OLIVE = `leaf|${Biome.Swamp}` as const, TOP = -230, GRAY = 0.5;
export const farm: Building = {
  id: 'kins-farm', name: 'The Kin’s farm', place: 'kins-farm', ground: [1000, 970], sign: null,
  says: [
    { what: 'More than a dozen large buildings, plastered white under flat roofs, in a broad hollow among three low hills.', basis: 'book', src: [{ book: 'TPoD', ch: 4 }] },
    { what: 'Four great tall barns are built into the side of the highest hill. That hill is flat on top, and drops in steep cliffs beyond them.', basis: 'book', src: [{ book: 'TPoD', ch: 4 }, { book: 'TPoD', ch: 6 }] },
    { what: 'A second hill is like a funnel turned over and pushed to one side. Lookouts sit there.', basis: 'book', src: [{ book: 'TPoD', ch: 4 }, { book: 'TPoD', ch: 5 }] },
    { what: 'Olive groves lie to the north and east, and climb the slopes. A few tall trees shade the farmyard, with ducks, hens, and black goats with short horns.', basis: 'book', src: [{ book: 'TPoD', ch: 4 }, { book: 'TPoD', ch: 5 }] },
    { what: 'A square cistern has a wide lid of stone.', basis: 'book', src: [{ book: 'TPoD', ch: 5 }] },
    { what: 'A worn path winds up past a barn to a rough table of stone, fifty paces long and as broad, at least that high above the farm. There the Bowl of the Winds was used.', basis: 'book', src: [{ book: 'TPoD', ch: 5 }, { book: 'TPoD', ch: 6 }] },
    { what: 'Beyond its edge the gray, ridged rock goes down in steps of fifty feet to more olives.', basis: 'book', src: [{ book: 'TPoD', ch: 5 }] },
    { what: 'How the buildings stand, one or two storeys, the third hill’s shape, and all other sizes.', basis: 'guess', why: 'The books name no building but the barns. The farm has to house a few hundred women.' },
  ],
  build(b) {
    // The hills. Plain blocks under the ground that people built on keep it there in a ruin.
    b.put('terrace-hill', GRASS, 0, 0, TOP, { seen: 0 }).put('terrace-trail', YARD, 0, 0, TOP, { seen: 0, shade: 1.05 }).put('terrace', ROCK, 0, 0, TOP, { size: [140, HILL.high - 2, 140], seen: 0, shade: GRAY });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.put('terrace', ROCK, (i - 1) * 50, HILL.high - 3, TOP + (j - 1) * 50, { size: [49.6, 4.6 + 0.9 * ((i * 2 + j * 5) % 4) / 3, 49.6], turn: 0, seen: 0, shade: GRAY * (0.98 + 0.04 * ((i + j * 2) % 3)) });
    for (const [k, top] of [HILL.high - 1, HILL.high - 51, HILL.high - 101].entries()) for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + (i + (k % 2) * 0.3) * (0.4 - 0.03 * k), c = Math.cos(a), s = Math.sin(a); let r = HILL.r - 4; while (r < 400 && hillAt(c * r, s * r) > top - (k ? 9 : 2)) r += 1;
      b.from(c * (r + 10), top - 68, TOP + s * (r + 10), a - Math.PI / 2).put('terrace-crag', ROCK, 0, 0, 0, { size: [Math.min(70, (r + 16) * 0.43), 68, 18], seen: 0, shade: GRAY * 1.02 });
    }
    b.put('terrace-funnel', GRASS, -336, 0, 190, { seen: 0 }).put('terrace-knoll', GRASS, 338, 0, 210, { seen: 0 });
    b.from(-302, 103.4, 190, -0.6).put('bench', 'wood', 0, 0, 0, { shade: 1.1 });

    // The barns, each with its back in the slope.
    for (const a of [-0.74, 0.08, 0.34, 0.6]) {
      const r = 252, x = r * Math.sin(a), z = TOP + r * Math.cos(a), at = b.from(x, 3, z, -a), s = at.walls(46, 54), high = 38;
      b.from(x, 0, z, -a).put('terrace', PLASTER, 0, 0, 0, { size: [48, 3, 56], seen: 0, shade: 0.9 });
      at.put('block', PLASTER, 0, 0, 0, { size: [46, high, 54], seen: 0 }); paved(at, PLASTER, 45, 53, high, 0.88);
      for (const k of ['front', 'back', 'left', 'right'] as const) s[k].bays('parapet', PLASTER, k === 'front' || k === 'back' ? 46 : 54, high, { z: -1.1, size: [undefined, 2.6, undefined], seen: 0 });
      s.front.put('opening', PLASTER, 0, 0, 0.1, { size: [13.6, 12.4, 0.7], seen: 0 }); for (const e of [-1, 1]) s.front.put('box', 'wood', e * 7.2, 0, 3.6, { size: [0.4, 10, 6.4], shade: 1.1 });
      for (const x of [-15, 0, 15]) s.front.put('window', 'wood', x, 22, 0.1, { size: [4.2, 7, undefined], shade: 1.3 });
      for (const k of ['left', 'right'] as const) s[k].put('window', 'wood', k === 'left' ? 16 : -16, 20, 0.1, { size: [4.2, 7, undefined], shade: 1.3 });
      at.put('terrace', YARD, 0, -3, 33, { size: [20, 2.8, 13], seen: 0 });
    }
    // The farmyard and the houses round it.
    b.put('yard', YARD, 0, 0, 200, { size: [350, 0.12, 270], seen: 0 }).put('strip', YARD, 30, 0, 400, { size: [14, 0.14, 160], seen: 0 });
    const spots: readonly (readonly [x: number, z: number, w: number, d: number, floors: number, turn: number])[] = [
      [-132, 120, 56, 32, 2, -0.5], [-64, 92, 50, 30, 2, 0], [68, 94, 58, 32, 2, 0], [138, 130, 50, 30, 1, 0.6], [-152, 186, 52, 30, 1, -1.45], [150, 196, 56, 32, 2, 1.55], [-132, 258, 48, 34, 2, -2.1], [136, 262, 46, 30, 2, 2.2],
      [-66, 290, 62, 32, 2, Math.PI], [76, 292, 56, 30, 1, Math.PI - 0.1], [-92, 346, 50, 30, 1, Math.PI], [-14, 350, 54, 32, 2, Math.PI], [92, 352, 46, 28, 2, Math.PI], [6, 78, 34, 26, 1, 0],
    ];
    for (const [i, [x, z, w, d, floors, turn]] of spots.entries()) {
      const s = white(b.from(x, 0, z, turn), { w, d, floors, low: 11.5, up: 9.8, door: (i % 3) * 7 - 7, courses: false, pace: 10.5, tiles: 0.92 });
      if (i % 3 === 0) s.front.put('bench', 'wood', w * 0.3, 0, 1.5); if (i % 4 === 1) for (const k of [0, 2.4]) s.front.put('jar', BRICK, -w * 0.38 + k, 0, 1.7, { shade: 1.1 });
      if (floors === 1) s.right.put('stair', PLASTER, 0, 0, 0, { size: [Math.min(22, d - 4), 11.5, undefined], seen: 0 });
    }
    // The cistern and its lid, the trees, the washing and the animals.
    b.put('block', 'stone', -22, 0, 186, { size: [30, 3.4, 30], seen: 0, shade: 0.95 }).put('box', 'stone', -22, 3.4, 186, { size: [33, 1, 33], seen: 0, shade: 1.1 }).put('box', 'wood', -22, 4.4, 186, { size: [5, 0.4, 5], shade: 0.9 });
    for (const [x, z, h] of [[36, 160, 46], [-74, 176, 52], [60, 226, 48], [-40, 240, 40]]) for (const [part, mat] of [['oak-trunk', 'trunk'], ['oak-crown', 'leaf']] as const) b.put(part, mat, x, 0, z, { size: [h * 0.9, h, h * 0.9], turn: x, seen: 0 });
    for (const [x, z, t] of [[96, 180, 0.3], [100, 214, 0.2], [-104, 226, -0.4]]) { const l = b.from(x, 0, z, t); l.put('wash-line', 'wood', 0, 0, 0).put('washing', 'sail', 0, 0, 0).put('washing-b', PLASTER, 0, 0, 0); }
    b.from(6, 0, 196, 0.5).put('beast-ducks', PLASTER, 0, 0, 0, { shade: 0.95 }); b.from(34, 0, 208, 2).put('beast-ducks', BRICK, 0, 0, 0, { size: [8.5, 1.5, 6] }); b.from(-58, 0, 212, 1).put('beast-ducks', BRICK, 0, 0, 0, { size: [8.5, 1.5, 6], shade: 1.2 });
    for (const [x, z, t] of [[12, 236, 0.4], [18, 241, 2], [24, 234, -0.7], [-98, 150, 1.2], [-92, 146, 0.2], [112, 150, 3]]) b.from(x, 0, z, t).put('beast-goat', `stone|${Biome.BlastedLands}`, 0, 0, 0, { shade: 0.8 });
    for (const x of [-4, 10]) b.put('table', 'wood', x, 0, 160).put('bench', 'wood', x, 0, 157.4).put('bench', 'wood', x, 0, 162.6);
    // Olives: north of the cliffs, east of the farm, and up the hill's east side.
    const olive = (x: number, z: number) => { const s = b.between(0.85, 1.2); b.put('wild-olive', OLIVE, x, Math.max(0, hillAt(x, z - TOP) - 0.8), z, { size: [17 * s, 15.5 * s, 15 * s], turn: b.between(0, 6), seen: 0, shade: b.between(1, 1.25) }); };
    for (let j = 0; j < 3; j++) for (let i = 0; i < 24; i++) olive(-414 + i * 36 + b.between(-4, 4), -462 + j * 28 + b.between(-3, 3));
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = 205 + i * 32, z = -250 + j * 34; if (Math.hypot(x - 338, z - 210) > 168) olive(x + b.between(-4, 4), z + b.between(-3, 3)); }
    for (let i = 0; i < 16; i++) olive(-210 - (i % 4) * 30 + b.between(-4, 4), -330 + Math.floor(i / 4) * 36 + b.between(-4, 4));
  },
};
