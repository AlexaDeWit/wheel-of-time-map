// What Illian's other files leave out: the whole Square of Tammaz, the Bridge of Flowers, and the Palace of the Assemblage.
import { mounds } from '../ogier/mounds';
import { stone as ogier } from '../ogier/stone';
import { plotFor } from '../plots';
import type { Building, Forms, Raise } from '../format';
import { chance, type Model, type V } from '../model';
import { BOOK, FILL, SIDES, along, corners, hip, line, spread } from './build';
import { crossing } from './canal';
import { houses } from './houses';
import { palace } from './palaces';
import { WATER_DOWN as DOWN, WIDE } from './parts';
import { BLUE, DARK, GRAY, GREENISH, MARBLE, PAVING, PURPLE, ROSY, TEAL, WATER, WHITE, WOOD, tone } from './stuffs';

/** What is left standing of a drum: a ring of wall, high on one side and low on the other. */
function wreck(m: Model, n: number) {
  const top = (i: number) => 4 + 9 * (1 + Math.sin(((i % n) / n) * 2 * Math.PI)) + 2 * chance(Math.floor(((i % n) * 16) / n), 3), p = (i: number, r: number, y: number): V => { const a = (i / n) * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; };
  for (let i = 0; i < n; i++) m.at(1).quad(p(i, 50, -1), p(i, 49, top(i)), p(i + 1, 49, top(i + 1)), p(i + 1, 50, -1)).at(0.8).quad(p(i + 1, 46, -1), p(i + 1, 46, top(i + 1)), p(i, 46, top(i)), p(i, 46, -1)).at(1.08).quad(p(i, 49, top(i)), p(i, 46, top(i)), p(i + 1, 46, top(i + 1)), p(i + 1, 49, top(i + 1)));
}
/** Stone worked by Ogier, and what lies about on a dock. */
export const grand: Forms = {
  'frame-hall': mounds['frame-hall'], 'frame-hall-broken': mounds['frame-hall-broken'], 'frame-window': ogier['frame-window'], 'frame-window-broken': ogier['frame-window-broken'], 'door-hall': ogier['door-hall'], pane: ogier.pane,
  /** A drum of a round hall, with mouldings at its foot and top, and the roof that covers it. */
  'drum-hall': { size: [100, 46, 100], stretch: [1.5, 1.8, 1.5], keep: 1, fine: (m) => m.lathe([[50, -1], [50, 2], [49, 2.6], [49, 42.4], [49.8, 43], [50, 44.6], [49, 46], [0, 46]], 60, [1.05, 1.05, 1, 1.07, 1.1, 1.05, 0.95]), plain: (m) => m.lathe([[49.4, -1], [49.4, 46], [0, 46]], 20, [1.01, 0.97]) },
  'drum-hall-broken': { size: [100, 24, 100], stretch: [1.5, 1.8, 1.5], fine: (m) => wreck(m, 48), plain: (m) => wreck(m, 15) },
  'cone-hall': { size: [78, 46, 78], stretch: 1.4, keep: 1, fine: (m) => m.lathe([[38.6, 0], [39, 0.7], [37.5, 1.6], [28, 10], [18, 20.5], [9, 32], [3, 41], [1.6, 42], [2, 43.5], [0, 46]], 48, [0.8, 1.08, 1, 1.04, 0.98, 1.04, 1, 1.15, 1.1]), plain: (m) => m.lathe([[38.8, 0], [28, 10], [9, 32], [0, 46]], 18, [1, 1.02, 1.02]) },
  /** Timber in a stack, and rope in coils. */
  timber: { size: [22, 4.6, 7], stretch: 1.4, fine: (m) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) m.at(0.85 + 0.3 * (((i * 7 + j * 3) % 5) / 5)).box(-11 + ((i * 3 + j) % 4) * 0.3, j * 1.15, -3.4 + i * 1.15, 10 + ((i + j * 2) % 4) * 0.3, j * 1.15 + 1, -3.4 + i * 1.15 + 1); }, plain: (m) => m.box(-10.8, 0, -3.4, 10.6, 4.5, 3.4, 'b') },
  coil: { size: [4, 1.7, 4], stretch: 1.4, fine: (m) => { for (let i = 0; i < 4; i++) m.at(i % 2 ? 1.08 : 0.9).lathe([[1, i * 0.42], [1.75, i * 0.42], [1.95, i * 0.42 + 0.2], [1.75, i * 0.42 + 0.4], [1, i * 0.42 + 0.4], [0.8, i * 0.42 + 0.2]], 14); }, plain: (m) => m.lathe([[1.9, 0], [1.9, 1.6], [0.9, 1.6], [0.9, 0.6], [0, 0.6]], 7, [0.95, 1.08, 0.7, 0.6]) },
};
/** A window in a frame that water might have worn. */
const worn = (w: Raise, x: number, y: number, z: number, wide: number, high: number) => w.put('frame-window', MARBLE, x, y, z, { size: [wide, high, undefined], shade: 1.05 }).put('pane', DARK, x, y + high * 0.12, z + 0.2, { size: [wide * 0.72, high * 0.76, undefined], shade: 0.9 });
const any = (b: Raise, id: string, seed: number, more: object) => { const h = houses.find((q) => q.id === id)!; h.build(b, { ...plotFor(h, seed), place: 'alone', ...more }); };

const X = 440, Z = 512; // half the ring of columns
const square: Building = {
  id: 'square-of-tammaz', name: 'The Square of Tammaz', place: 'illian-city', ground: [1140, 1690], sign: null,
  says: [
    { what: 'A vast open square with two white palaces that face each other from its ends, alike to the eye.', basis: 'book', src: [{ book: 'TDR', ch: 42 }, { book: 'ACoS', ch: 41 }] },
    { what: 'White marble columns ring it, at least fifteen spans tall and two thick. They carry nothing but wreaths of olive carved in stone.', basis: 'book', src: [{ book: 'TDR', ch: 42 }, { book: 'ACoS', ch: 41 }] },
    { what: 'The king’s palace is at the north end here, and the Council’s hall, two feet less in every measure, at the south.', basis: 'guess', why: 'The book gives the two feet, but not which end is which.' },
    { what: 'How long and wide it is, how many columns, and the fine houses along its sides.', basis: 'guess', why: 'The book says only that it covers many hides of land. A hide is a hundred paces by a hundred, and about ten are drawn here.' },
    BOOK.stone, BOOK.tiles, FILL.size,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [1128, 0.1, 2 * Z + 306], seen: 0, shade: 1.05 });
    palace(b.from(0, 0, -Z - 159), 0, false); palace(b.from(0, 0, Z + 159, Math.PI), 2, false);
    const column = (x: number, z: number) => b.put('great-column', MARBLE, x, 0, z, { size: [undefined, 90, undefined], seen: 0, shade: 1.02 }).put('wreath', MARBLE, x, 90, z, { shade: 1.05, seen: 5 });
    for (let i = 0; i < 17; i++) for (const s of [-1, 1]) column(s * X, -Z + i * 64);
    for (let i = 1; i < 14; i++) for (const s of [-1, 1]) column(-X + (i * 2 * X) / 14, s * Z);
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) any(b.from(s * (X + 92), 0, -480 + i * 60, -s * (Math.PI / 2)), 'illian-fine-house', 40 + i * 3 + s, { w: 44 + ((i * 5) % 3) * 4, deep: 36, body: [WHITE, WHITE, ROSY, GRAY, MARBLE, GREENISH][(i * 5 + (s > 0 ? 2 : 0)) % 6] });
  },
};

const flowers: Building = {
  id: 'bridge-of-flowers', name: 'The Bridge of Flowers', place: 'illian-city', ground: [252, 190], sign: null,
  says: [
    { what: 'A low bridge over a canal that smells foul. It leads into the Perfumed Quarter, by the port.', basis: 'book', src: [{ book: 'TGH', ch: 9 }, { book: 'TDR', ch: 42 }] },
    { what: 'There is no sign that flowers ever grew anywhere near it.', basis: 'book', src: [{ book: 'TGH', ch: 9 }] },
    { what: 'On the way to it, inns and warehouses take the place of towers and palaces, and the stone is often left rough. The air smells of hemp, pitch and harbour mud.', basis: 'book', src: [{ book: 'TGH', ch: 9 }, { book: 'TDR', ch: 42 }] },
    { what: 'How wide the canal is, murky water, and which house stands where.', basis: 'guess', why: 'The book gives only the smell. Hemp, timber and casks of pitch are laid out here to go with it.' },
    BOOK.finish, BOOK.canals, BOOK.stone, FILL.size,
  ],
  build(whole) {
    const b = whole.from(-20, 0, 0), LONG = 186, street = crossing(b, LONG, 114, true, 74), turn = (s: number) => -s * (Math.PI / 2);
    // Ahead, at +x, lies the Perfumed Quarter. The near side is docks already.
    any(street.from(-WIDE - 30, 0, -52, turn(-1)), 'illian-dock-house', 4, { w: 34, deep: 32, storeys: 3, h: 30, body: WHITE, roof: BLUE }); any(street.from(-WIDE - 30, 0, 50, turn(-1)), 'illian-warehouse', 9, { w: 38, deep: 32, body: ROSY, roof: TEAL });
    any(street.from(WIDE + 76, 0, -62), 'illian-warehouse', 3, { w: 42, deep: 32, body: GRAY }); any(street.from(WIDE + 84, 0, 58, Math.PI), 'illian-warehouse', 6, { w: 37, deep: 30, body: ROSY });
    any(street.from(WIDE + 24, 0, 62, Math.PI), 'illian-dock-house', 7, { w: 34, deep: 30, storeys: 3, h: 29, body: GREENISH });
    const yard = street.from(WIDE + 18, 0, -46);
    yard.put('timber', WOOD, 6, 0, -30, { shade: 1.15 }).put('timber', WOOD, 5, 0, -20, { shade: 1 }); for (const [x, z] of [[-8, -6], [-3.4, -7], [-6, -2.4]]) yard.put('coil', 'sail', x, 0, z, { shade: 0.85 });
    for (let i = 0; i < 4; i++) yard.put('barrel', DARK, 4 + (i % 4) * 2.7, 0, -6 + Math.floor(i / 4) * 2.8, { shade: 1.2 });
    for (const [x, z, t] of [[18, -58, 0.03], [-17, 62, -0.03], [18, 52, 0.02]] as const) b.from(x, 0.3, z, Math.PI / 2 + t).put('barge', WOOD, 0, 0, 0, { size: [38, undefined, 8.6], seen: 0, shade: b.between(0.8, 1.1) });
    const edge = b.from(WIDE, 0, -48, -Math.PI / 2); edge.put('landing', GRAY, 0, 0.1, 4.4, { size: [12, 3.1, undefined], shade: 0.6 }); for (const x of [-16, 14]) edge.put('mooring', WOOD, x, 0, 4);
  },
};

const assemblage: Building = {
  id: 'palace-of-the-assemblage', name: 'The Palace of the Assemblage', place: 'illian-city', ground: [420, 330], sign: null,
  says: [
    { what: 'Ogier masons from Stedding Shangtai built it, and they come back to repair it.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] },
    { what: 'Here sits the Assemblage, chosen by and from among the merchants and shipowners of Illian.', basis: 'inferred', src: [{ book: 'TDR', ch: 'glossary' }], why: 'The glossary tells who the Assemblage are. That they meet in the palace with their name is our reading.' },
    { what: 'Window and gate frames that flow as if water had worn them.', basis: 'inferred', src: [{ book: 'TGH', ch: 35 }], why: 'That is how Ogier frame windows in a stedding of their own. Nothing is told of their work on this palace.' },
    { what: 'A round hall for the meetings, curved rows of columns, two wings, slender towers, and a landing for members who come by boat.', basis: 'guess', why: 'No one in the books describes it. It had to differ from the twin palaces, and owners of ships might well want a landing.' },
    BOOK.canals, BOOK.tiles,
  ],
  build(b) {
    const Q = 104, up = b.from(0, DOWN, 0);
    b.put('terrace', PAVING, 0, 0, (Q - 160) / 2, { size: [410, DOWN, Q + 160], seen: 0 }).put('strip', WATER, 0, 0, Q + 28, { size: [410, 0.3, 56], seen: 0 });
    b.put('block', GRAY, 0, 0, Q - 2, { size: [410, DOWN + 0.06, 4], seen: 0, shade: 0.58 }); const edge = b.from(0, 0, Q); for (const x of spread(20, 410)) edge.put('ashlar', GRAY, x, 0, 0.02, { size: [20.5, 6.7, undefined], shade: 0.62 }); for (const x of spread(30, 410)) edge.put('quay', GRAY, x, DOWN - 1.5, -1.3, { size: [13.7, undefined, undefined], seen: 0, shade: 0.74 });
    for (const x of [-60, 60]) edge.put('landing', GRAY, x, 0.1, 4.4, { size: [12, 3.1, undefined], shade: 0.74 }); for (const x of [-120, -84, -30, 30, 84, 120]) edge.put('mooring', WOOD, x, 0, 4);
    for (const [x, m] of [[-104, 1.2], [104, 0.95], [6, 1.1]]) b.from(x, 0.3, Q + 16, 0.02).put('barge', WOOD, 0, 0, 0, { size: [38, undefined, 8.6], seen: 0, shade: m });
    // The round hall: a drum of five tall bays of columns, a second drum above, and a cone over both.
    const hall = up.from(0, 0, -34), R = 50, n = 20; hall.put('drum-hall', WHITE, 0, 0, 0, { size: [2 * R, 46, 2 * R], seen: 0 }).put('drum-hall', WHITE, 0, 46, 0, { size: [74, 28, 74], seen: 0 }).put('cone-hall', PURPLE, 0, 74, 0, { size: [78, 46, 78], seen: 0, shade: tone(PURPLE) });
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 2 * Math.PI, side = hall.from(Math.sin(a) * (R - 0.6), 0, Math.cos(a) * (R - 0.6), a), behind = Math.cos(a) < -0.2;
      if (Math.cos(a) > 0.2 && i !== 0 && i !== n - 1) worn(side, 0, 7, 0.4, 9.6, 9);
      worn(side, 0, 30, 0.4, 9.6, 9).put(behind ? 'course' : 'colonnade', MARBLE, 0, behind ? 23 : 0, 1, { size: [behind ? 15.4 : 15.4, undefined, undefined], seen: 0 });
      worn(hall.from(Math.sin(a) * 36.4, 0, Math.cos(a) * 36.4, a), 0, 54, 0.5, 8, 11);
    }
    const gate = hall.from(0, 0, R + 12); gate.put('frame-hall', MARBLE, 0, 0, 0, { seen: 0, shade: 1.05 }).put('door-hall', WOOD, 0, 0, -10, { seen: 0 }); for (let i = 0; i < 3; i++) gate.put('box', MARBLE, 0, 0, 7 + i * 1.6, { size: [40, 2.1 - i * 0.7, 1.7], seen: 1.5, shade: 1.03 });
    // Two wings bend forward from it, each of two lengths.
    for (const s of [-1, 1]) {
      const length = (x: number, z: number, turn: number, w: number) => { const box = { w, deep: 56, h: 38 }, at = up.from(x, 0, z, turn), v = at.put('block', WHITE, 0, 0, 0, { size: [w, 38, 56], seen: 0 }).walls(w, 56); hip(at, { w, deep: 56, rise: 20, up: 38 }, PURPLE); corners(v, box, WHITE, ['front', 'back'], 0.02); for (const k of SIDES) { const wide = along(k, box); line(v[k], 'cornice', WHITE, wide, 35.8); line(v[k], 'course', WHITE, wide, 18.6); for (const y of [5, 23]) for (const u of spread(Math.round(wide / 25), wide)) worn(v[k], u, y, 0.1, 8, 9.4); } };
      length(s * 89, -40, -s * 0.3, 92); length(s * 158, -2, -s * 1.05, 74);
      for (const [x, z, h, w] of [[125, -28, 92, 17], [184, 36, 70, 14], [50, -74, 112, 17]]) up.put('shaft', WHITE, s * x, 0, z, { size: [w, h, w], seen: 0 }).put('tower-ring', WHITE, s * x, h * 0.66, z, { size: [w * 1.09, 6, w * 1.09], seen: 0 }).put('tower-cone', PURPLE, s * x, h, z, { size: [w * 1.14, w * 1.95, w * 1.14], seen: 0, shade: tone(PURPLE) });
      for (const z of [44, 72]) { up.put('trunk', 'trunk', s * 70, 0, z, { size: [2, 8, 2] }).put('crown', 'leaf', s * 70, 5, z, { size: [17, 12, 17], shade: 1.1 }); }
    }
  },
};
export const grandPlaces: Building[] = [square, flowers, assemblage];
