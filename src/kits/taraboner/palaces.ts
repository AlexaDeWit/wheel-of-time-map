// Carridin's palace and Liandrin's house on the Verana, and the Panarch's Palace.
import type { HistorySource } from '../../contracts';
import type { Building, Raise } from '../format';
import { LACE, OURS, SIDES, TWIN, book, court, domed, fountain, gateway, lamp, line, mass, paved, rug, sedan, stable, towered, tree, window, worn, type Side, type Sides } from './build';
import { BRICK, CREAM, CRIMSON, GOLD, GROUND, INDIGO, PAVING, PLASTER, STONE, WATER } from './stuffs';

const FL = 18;
/** A range of a palace, with a facade on each floor of the sides one can see. */
function range(b: Raise, w: number, d: number, floors: number, { sides = SIDES, crest = 4, y = 0, low = 0 }: { sides?: readonly Side[]; crest?: number; y?: number; low?: number } = {}): Sides {
  const s = mass(b, w, d, floors * FL, { crest, y });
  for (const k of sides) for (let f = low; f < floors; f++) line(s[k], 'facade', PLASTER, k === 'front' || k === 'back' ? w : d, y + f * FL);
  return s;
}

const CAIRO: HistorySource = { work: 'Mamluk architecture, Wikipedia', url: 'https://en.wikipedia.org/wiki/Mamluk_architecture', note: 'Read for the outline of Cairo’s later domes, strongly pointed on tall drums, and for their ribs.' };
export const carridin: Building = {
  id: 'carridins-palace-tanchico', name: 'Carridin’s palace on the Verana', place: 'tanchico', ground: [330, 330], sign: null,
  says: [
    { what: 'Pale domes and lacy spires crowd together among shaded gardens. Carridin has seized the palace as headquarters for the Children of the Light.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Tall narrow windows look out on gardens under trees.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Its owner had laid claim to the Throne of the Light, and lost his head for it.', basis: 'book', src: book(['TSR', 38]) },
    TWIN, { ...LACE, basis: 'inferred', why: 'Told of the Panarch’s Palace.' },
    { what: 'The domes rise straight into their points, ribbed from foot to tip, and swell nowhere.', basis: 'history', read: [CAIRO], why: 'The books say pointed and no more. The ribbed stone domes of old Cairo share their city with crowds of slender towers, as these do.' },
    { what: 'Four domes, four towers, a wall round the gardens and a stable by the gate.', basis: 'guess', why: 'The book gives no number for any of them.' }, OURS,
  ],
  build(b) {
    const E = 158;
    b.put('yard', GROUND, 0, 0, 118, { size: [300, 0.12, 74], seen: 0 }); paved(b, PLASTER, 40, 80, 0.05, 0.85, 0, 116);
    const mid = b.from(0, 0, 20), m = range(mid, 92, 84, 3, { sides: ['front'] });
    line(m.back, 'facade', PLASTER, 92, FL); line(m.back, 'facade', PLASTER, 92, 2 * FL); for (const k of ['left', 'right'] as const) line(m[k], 'facade', PLASTER, 84, 2 * FL);
    for (const e of [-1, 1]) {
      const wing = b.from(e * 84, 0, 4), w = range(wing, 78, 60, 2, { sides: ['front', e > 0 ? 'right' : 'left'] }); line(w.back, 'facade', PLASTER, 78, FL);
      domed(wing, 0, 2 * FL, 0, 40, { gold: e > 0, top: 'vane' });
      for (const x of [-26, 0, 26]) w.front.put('balcony', PLASTER, x, FL - 1.6, 1, { size: [13, 13.6, undefined] });
      for (let i = 0; i < 7; i++) w.back.put('walk', PLASTER, (i - 3) * 11, 0, 0.9, { seen: 0 });
      towered(b, e * 53, 62, e < 0 ? 146 : 84, 13.4, { rings: 1 }); towered(b, e * 122, -28, e < 0 ? 72 : 112, 11.6, { top: 'vane' }); // no two of a height, as if each had been added in its own century
      for (let i = 0; i < 5; i++) tree(b, e * (70 + (i % 3) * 30), -62 - Math.floor(i / 2) * 32 - (i % 2) * 12, b.between(24, 34), b.between(0.85, 1.1));
      tree(b, e * 136, 60, 28); tree(b, e * 138, 22, 25, 0.9); tree(b, e * 30, -112, 30, 0.95);
      court(b, e < 0 ? [-E, 156] : [9, 156], e < 0 ? [-9, 156] : [E, 156], 14); court(b, e < 0 ? [-E, -E] : [E, 156], e < 0 ? [-E, 156] : [E, -E], 14);
      fountain(b, e * 84, -62, 18, WATER);
    }
    court(b, [E, -E], [-E, -E], 14);
    mid.put('block', PLASTER, 0, 3 * FL, 0, { size: [64, 10, 64], seen: 0 }); for (const k of SIDES) line(mid.walls(64, 64)[k], 'starlight', PLASTER, 64, 3 * FL + 1, { z: 0.1 });
    domed(mid, 0, 3 * FL + 10, 0, 62);
    m.front.put('flight', PLASTER, 0, 0, 0.8, { size: [34, 7, 18], seen: 0 }).put('door', 'wood', 0, 7, 1, { size: [7.8, 11, 1.1], shade: 1.2, seen: 0 });
    for (const f of [1, 2]) for (const x of [-34.5, 0, 34.5]) m.front.put('balcony', PLASTER, x, f * FL - 1.6, 1, { size: [13, 13.6, undefined] });
    for (const x of [-8, 8]) lamp(m.front, x, 15, 0.9, GOLD);
    for (const x of [-25, 0, 25]) for (const f of [1, 2]) m.back.put('balcony', PLASTER, x, f * FL - 1.6, 1, { size: [13, 13.6, undefined] });
    for (let i = 0; i < 8; i++) m.back.put('walk', PLASTER, (i - 3.5) * 11.2, 0, 0.9, { seen: 0 });
    b.put('strip', PAVING, 0, 0, -88, { size: [290, 0.14, 8], seen: 0 }).put('strip', PAVING, 0, 0, -88, { size: [8, 0.16, 130], seen: 0 }); fountain(b, 0, -88, 32, WATER);
    gateway(b, 0, 156); const st = b.from(-112, 0, 116, 0); stable(st, 70, 26, 4);
    b.put('trough', 'stone', -70, 0, 138).put('hitchrail', 'wood', -52, 0, 104); for (const x of [60, 68]) sedan(b, x, 110, 0.1, x < 64 ? CREAM : CRIMSON);
  },
};

export const liandrin: Building = {
  id: 'liandrins-house-tanchico', name: 'The merchant’s house on the Verana', place: 'tanchico', ground: [150, 156], sign: null,
  says: [
    { what: 'The house is two sprawling storeys of stone and white plaster under a flat roof, on a hillside at the foot of the Verana. It belonged to a merchant.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Gates open on a small court. No window looks on it except from the upper floor.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Narrow windows, one of them on a little court with a tiny fountain. A double arch over the doors of the front room.', basis: 'book', src: book(['TSR', 38]) },
    { what: 'Iron grilles cover the windows.', basis: 'inferred', src: book(['TSR', 38], ['TSR', 39]), why: 'Told of an inn and of another house in the city, not of this one.' },
    { what: 'The house is stone below and plaster above.', basis: 'inferred', src: book(['TSR', 38]), why: 'Both are named, and not where each is.' }, TWIN,
    { what: 'Where the wings and the second court lie, and the roofs.', basis: 'guess', why: 'The plan is not told.' }, OURS,
  ],
  build(b) {
    const ONE = 12.5, H = 2 * ONE, wing = (x: number, z: number, w: number, d: number): Sides => { const r = b.from(x, 0, z), s = mass(r, w, d, H); for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? w : d; line(s[k], 'ashlar', STONE, wide, 0, { high: 10.8, shade: 0.95 }); line(s[k], 'course', PLASTER, wide, ONE - 1.6, { seen: 1.5 }); } return s; };
    paved(b, 'stone', 56, 38, 0, 0.95, 0, 52); paved(b, PLASTER, 44, 44, 0, 0.9, 0, -38);
    const main = wing(0, 8, 136, 48), left = wing(-45, -38, 46, 44), right = wing(45, -38, 46, 44), west = wing(-48, 50, 40, 36), east = wing(48, 50, 40, 36);
    const row = (wall: Raise, xs: readonly number[], low = false) => { for (const x of xs) { window(wall, x, ONE + 1.6, { w: 4, h: 8 }); if (low) window(wall, x, 2.4, { w: 4, h: 7.6, z: 0.5 }); } };
    row(main.front, [-20, -10, 0, 10, 20]); row(west.right, [-9, 9]); row(east.left, [-9, 9]); row(west.front, [-10, 10]); row(east.front, [-10, 10]); row(west.left, [-9, 9]); row(east.right, [-9, 9]);
    row(main.back, [-14, 0, 14]); row(left.right, [-12, 0, 12], true); row(right.left, [-12, 0, 12], true); row(left.back, [-14, 0, 14]); row(right.back, [-14, 0, 14]); row(left.left, [-12, 4, 14]); row(right.right, [-14, -4, 12]); row(main.left, [-14, 0, 14]); row(main.right, [-14, 0, 14]);
    for (const x of [-14, 14]) window(main.back, x, 2.4, { w: 4, h: 7.6, z: 0.5 });
    main.front.put('door', 'wood', 0, 0.3, 0.6, { size: [6.4, 9.6, undefined], shade: 1.1, seen: 0 }).put('steps', PLASTER, 0, -0.7, 0.6); main.back.put('door', 'wood', 0, 0.3, 0.6);
    for (const x of [-5.4, 5.4]) lamp(main.front, x, 6.2, 0.5);
    for (const e of [-1, 1]) court(b, e < 0 ? [-29, 67] : [9, 67], e < 0 ? [-9, 67] : [29, 67], 13);
    gateway(b, 0, 67); sedan(b, 17, 46, 0.1, CRIMSON);
    fountain(b, 0, -38, 17, WATER, { lilies: false }); tree(b, 15, -50, 17); for (const x of [-16, -13.4]) b.put('jar', BRICK, x, 0.2, -52, { shade: 1.15 });
    court(b, [22, -60], [-22, -60], 13);
    for (const [w, x] of [[main.left, 4], [right.right, 4]] as const) worn(b, w.from(x, ONE, 0), 20, ONE, 0.9);
    b.put('hatch', 'wood', 40, H + 0.2, 6).put('chimney', PLASTER, 58, H, -50, { seen: 0 }).put('chimney', PLASTER, -58, H, 0, { seen: 0 }); rug(east.front, 0, H - 5.5, INDIGO, CREAM);
  },
};

export const panarch: Building = {
  id: 'panarchs-palace', name: 'The Panarch’s Palace', place: 'tanchico', ground: [860, 1090], sign: null,
  says: [
    { what: 'White marble is piled up on one of the highest hills. Slender towers are banded with lacy stone, and snowy domes capped with gold carry golden spires or weathervanes.', basis: 'book', src: book(['TSR', 11], ['TSR', 54]) },
    { what: 'Wide white stairs lead down from tall carved doors to a huge square. A much smaller square lies behind the palace, and the streets on both sides are wide and straight.', basis: 'book', src: book(['TSR', 11], ['TSR', 54]) },
    { what: 'The hall of curiosities is some two hundred paces long, and its width is nearly half of that. Tiny carvings pierce its walls up under the ceiling and let in the light.', basis: 'book', src: book(['TSR', 11]) },
    { what: 'Courts lie among slim fluted columns, with fountains where bright fish swim under lily leaves and great white flowers.', basis: 'book', src: book(['TSR', 11], ['TSR', 54]) },
    LACE, { what: 'The doorways open under a double point.', basis: 'book', src: book(['TSR', 11], ['TSR', 52], ['TSR', 54]) },
    { what: 'The Panarch’s own rooms are on the second floor, on the west side.', basis: 'book', src: book(['TSR', 54]) },
    { what: 'Two hundred paces are six hundred feet, and the hall is drawn so.', basis: 'inferred', src: book(['LoC', 'glossary'], ['TSR', 11]), why: 'The glossary gives three feet to a pace. On a later visit (TSR 52) the hall seems nearly as wide as it is long. We keep to the first.' },
    { what: 'The plan: the hall in the middle, a court on each side of it, and ranges round them. The number of domes and towers.', basis: 'guess', why: 'No plan is told. The great hall, the courts and both squares have to fit together somehow.' },
    OURS,
  ],
  build(b) {
    const UP = 20, HALL = 285, LONG = 600, K = LONG / 510, COURT = 116, WING = 66, X = HALL / 2 + COURT + WING / 2, W = HALL + 2 * (COURT + WING), FD = 92, BD = 70, p = b.from(0, UP, 0), zF = LONG / 2 + FD / 2, zB = -LONG / 2 - BD / 2;
    b.put('terrace', PLASTER, 0, 0, 11, { size: [W + 50, UP, LONG + FD + BD + 50], seen: 0, shade: 0.95 });
    paved(b, PLASTER, 850, 126, 0, 0.82, 0, 478); paved(b, PLASTER, 420, 106, 0, 0.82, 0, -447);
    const rim = b.from(0, 0, 11).walls(W + 50, LONG + FD + BD + 50);
    for (const k of SIDES) { const wide = k === 'front' || k === 'back' ? W + 50 : LONG + FD + BD + 50; line(rim[k], 'balustrade', PLASTER, wide, UP, { z: -1, skip: (x) => (k === 'front' ? Math.abs(x) < 64 : k === 'back' && Math.abs(x) < 24) }); }
    // The stairs to the great square, and the lesser ones behind.
    for (const x of [-42, 0, 42]) rim.front.put('flight', PLASTER, x, 0, 0, { size: [42, 15, 28], seen: 0 }), rim.front.put('box', PLASTER, x, 14.9, 0, { size: [42, 5.1, 4], seen: 0 });
    rim.back.put('flight', PLASTER, 0, 0, 0, { size: [44, 15, 28], seen: 0 }).put('box', PLASTER, 0, 14.9, 0, { size: [44, 5.1, 4], seen: 0 });

    // The front range and its great dome.
    const front = p.from(0, 0, zF), f = range(front, W, FD, 3, { sides: ['front', 'left', 'right'] }), porch = front.from(0, 0, 14), g = range(porch, 128, FD, 4, { sides: ['front'] });
    // Only the top floor and the first 14 feet of the porch's sides stand clear of the range.
    for (const [k, out] of [['left', 1], ['right', -1]] as const) { line(g[k], 'facade', PLASTER, FD, 3 * FL); for (const lv of [0, 1, 2]) g[k].put('window', PLASTER, out * (FD / 2 - 7), lv * FL + 4.5, 0.1, { size: [6, 11.6, undefined] }); }
    porch.put('block', PLASTER, 0, 4 * FL, -4, { size: [104, 16, 84], seen: 0 }); { const r = porch.from(0, 0, -4).walls(104, 84); for (const k of SIDES) line(r[k], 'starlight', PLASTER, k === 'front' || k === 'back' ? 104 : 84, 4 * FL + 6, { z: 0.1 }); }
    domed(porch, 0, 4 * FL + 16, -4, 97);
    g.front.put('door', 'wood', 0, 0, 1.2, { size: [7.8, 13, 1.1], shade: 1.3, seen: 0 }); for (const x of [-11, 11]) g.front.put('door', 'wood', x, 0, 1.2, { size: [7.4, 12, 1.1], shade: 1.3 });
    for (let i = 0; i <= 8; i++) if (i !== 4) g.front.put('column', PLASTER, (i - 4) * 14.4, 0, 8.4, { size: [4.2, 25, 4.2], seen: 0 }); g.front.put('box', PLASTER, 0, 25, 5, { size: [126, 4, 11.4], seen: 0, shade: 1.04 }); line(g.front, 'balustrade', PLASTER, 124, 29, { z: 10 });
    for (const x of [-48, -24, 0, 24, 48]) g.front.put('balcony', PLASTER, x, 3 * FL - 1.6, 1.2, { size: [13, 13.6, undefined] });
    for (const e of [-1, 1]) { for (const x of [110, 180, 250]) { f.front.put('balcony', PLASTER, e * x, FL - 1.6, 1.2, { size: [13, 13.6, undefined] }).put('balcony', PLASTER, e * x, 2 * FL - 1.6, 1.2, { size: [13, 13.6, undefined] }); } domed(front, e * 128, 3 * FL, 0, 56, { top: 'vane' }); domed(front, e * 226, 3 * FL, 0, 70); }

    // The hall of curiosities, with light let in under its ceiling.
    const hall = p.from(0, 0, 0), h = mass(hall, HALL, LONG, 62, { crest: 4, sides: ['left', 'right'] });
    for (const k of ['left', 'right'] as const) { line(h[k], 'starlight', PLASTER, LONG, 47, { high: 10.5, z: 0.1 }); for (let i = 0; i < 44; i++) h[k].put('walk', PLASTER, (i - 21.5) * 11.5 * K, 0, 0, { size: [11.5 * K, 17, undefined], seen: 0 }); for (let i = 0; i < 10; i++) h[k].put('balcony', PLASTER, (i - 4.5) * 50 * K, 25, 0.1, { size: [15, 13.6, undefined] }).put('window', PLASTER, ((i - 4.5) * 50 + 25) * K, 27, 0.1, { size: [6, 11.6, undefined] }); }
    for (const [x, z, d, t] of [[0, 130, 92, 'spike'], [0, -130, 92, 'spike'], [0, 0, 97, 'vane'], [-88, 66, 48, 'vane'], [88, 66, 48, 'vane'], [-88, -66, 48, 'spike'], [88, -66, 48, 'spike'], [-88, 190, 48, 'spike'], [88, 190, 48, 'spike'], [-88, -190, 48, 'vane'], [88, -190, 48, 'vane']] as const) domed(hall, x * 1.14, 62, z * K, d, { top: t });

    for (const e of [-1, 1]) {
      // A wing on each side, its court, and the towers.
      const wing = p.from(e * X, 0, 0), out: Side = e > 0 ? 'right' : 'left', inn: Side = e > 0 ? 'left' : 'right', w = range(wing, WING, LONG, 3, { sides: [out] });
      for (const lv of [0, 1]) for (let i = 0; i < 44; i++) w[inn].put('walk', PLASTER, (i - 21.5) * 11.5 * K, lv * FL, 0, { size: [11.5 * K, FL, undefined], seen: 0 });
      line(w[inn], 'facade', PLASTER, LONG, 2 * FL); for (let i = 0; i < 9; i++) w[inn].put('balcony', PLASTER, (i - 4) * 53 * K, 2 * FL - 1.6, 1.2, { size: [13, 13.6, undefined] });
      for (let i = 0; i < 10; i++) for (const lv of [1, 2]) w[out].put('balcony', PLASTER, (i - 4.5) * 48.6 * K, lv * FL - 1.6, 1.2, { size: [13, 13.6, undefined] });
      for (const z of [-190, -64, 64, 190]) domed(wing, 0, 3 * FL, z * K, z % 190 ? 58 : 46, { top: z % 190 ? 'spike' : 'vane' });
      const cx = e * (HALL / 2 + COURT / 2); paved(p, PLASTER, COURT - 20, LONG - 6, 0, 0.9, cx, 0);
      for (const z of [-170, 0, 170]) fountain(p, cx, z * K, z ? 40 : 52, WATER); for (const z of [-215, -125, -85, 85, 125, 215]) for (const q of [-26, 26]) tree(p, cx + q, z * K, b.between(22, 30), b.between(0.9, 1.1));
      for (const end of [p.from(cx, 0, LONG / 2, Math.PI), p.from(cx, 0, -LONG / 2)]) { end.put('door', 'wood', 0, 0, 1.2, { size: [7.4, 12, 1.1], shade: 1.3 }); for (const lv of [1, 2]) for (const x of [-36, -12, 12, 36]) end.put('window', PLASTER, x, lv * FL + 4.5, 0.1, { size: [6, 11.6, undefined] }); }
      towered(p, e * 74, zF + 66 - 20, 176, 19, { rings: 2 }); towered(p, e * (W / 2 - 6), zF + 50, 150, 17, { rings: 2, top: 'vane' }); towered(p, e * (W / 2 + 7), -30, 138, 15.5); towered(p, e * (HALL / 2 + 10), -LONG / 2 + 4, 190, 20, { rings: 2 }); towered(p, e * (HALL / 2 + 10), LONG / 2 - 4, 192, 21, { rings: 2, top: 'vane' }); towered(p, e * (W / 2 - 6), zB - 40, 150, 17, { rings: 2 });
    }
    // The back, where the carts come in.
    const back = p.from(0, 0, zB), r = range(back, W, BD, 3, { sides: ['back', 'left', 'right'] }); domed(back, 0, 3 * FL, 0, 66); for (const e of [-1, 1]) { domed(back, e * 110, 3 * FL, 0, 46, { top: 'vane' }); domed(back, e * 220, 3 * FL, 0, 58); for (const x of [60, 130, 200, 260]) r.back.put('balcony', PLASTER, e * x, FL - 1.6, 1.2, { size: [13, 13.6, undefined] }); }
    r.back.put('door', 'wood', 0, 0, 1.2, { size: [7.4, 12, 1.1], seen: 0 });
  },
};
