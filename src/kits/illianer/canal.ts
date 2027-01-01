// A bridge in Illian, with the canal it crosses and the houses at its ends.
import type { Building, Plot, Raise } from '../format';
import { BOOK, FILL, house, spread } from './build';
import { BLUE, GRAY, ORANGE, PAVING, ROSY, TEAL, WATER, WHITE, WOOD, tone } from './stuffs';
import { WATER_DOWN as DOWN, WIDE } from './parts';

const LONG = 156, WIDTH = 250, plot = (o: Partial<Plot>): Plot => ({ w: 40, deep: 32, h: 30, rise: 13, storeys: 3, place: 'alone', body: WHITE, roof: BLUE, ...o });
/** A canal from front to back with a low bridge over it, and a street on both banks. Returns the level of the street. */
export function crossing(b: Raise, LONG: number, land: number, foul = false, left = land): Raise {
  b.put('strip', WATER, 0, 0, 0, { size: [2 * WIDE, 0.3, LONG], seen: 0, shade: foul ? 0.6 : 1 });
  const street = b.from(0, DOWN, 0);
  for (const s of [-1, 1]) {
    const wide = s < 0 ? left : land;
    b.put('terrace', PAVING, s * (WIDE + wide / 2), 0, 0, { size: [wide, DOWN, LONG], seen: 0, shade: 0.94 });
    b.put('block', GRAY, s * (WIDE + 1.9), 0, 0, { size: [4, DOWN + 0.06, LONG], seen: 0, shade: 0.58 });
    const edge = b.from(s * WIDE, 0, 0, s * (Math.PI / 2)); // its front is to the water
    for (const x of spread(Math.ceil(LONG / 22.5), LONG)) edge.put('ashlar', GRAY, x, 0, 0.02, { size: [LONG / Math.ceil(LONG / 22.5), 6.7, undefined], shade: 0.62 }).put('quay', GRAY, x, DOWN - 1.5, -1.3, { size: [Math.min(13.9, LONG / 11), undefined, undefined], seen: 0, shade: 0.72 });
    for (const x of spread(6, LONG)) edge.put('quay', GRAY, x, DOWN - 1.55, -1.3, { size: [13.9, undefined, undefined], seen: 0, shade: 0.74 });
    street.put('parapet', foul ? GRAY : WHITE, 0, 0, s * 11.3, { seen: 0, shade: foul ? 0.6 : 1 });
  }
  street.put('span', foul ? GRAY : WHITE, 0, 0, 0, { seen: 0, shade: foul ? 0.58 : 0.97 });
  return street;
}
export const bridge: Building = {
  id: 'illian-canal-bridge', name: 'A canal bridge in Illian', place: 'illian-city', ground: [WIDTH + 4, LONG + 4], sign: null,
  says: [
    BOOK.canals,
    { what: 'The bridges are low arches of stone. The first that Perrin crosses spans no more than thirty paces of water.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] },
    { what: 'Streets are laid with rough, uneven stones.', basis: 'book', src: [{ book: 'TDR', ch: 42 }] },
    { what: 'From a tower the canals look blue-green.', basis: 'book', src: [{ book: 'ACoS', ch: 41 }] },
    { what: 'This one is twenty paces across, and its bridge a single arch wide enough for two wagons to pass.', basis: 'guess', why: 'The book gives the width of one canal and no more. Heavy wagons use the streets.' },
    { what: 'Solid parapets, stone edges, steps to the water and posts to tie boats to.', basis: 'guess', why: 'None is described.' },
    FILL.water, BOOK.stone, BOOK.tiles, FILL.chimneys, FILL.balcony,
  ],
  build(b: Raise) {
    const street = crossing(b, LONG, WIDTH / 2 - WIDE);
    // Three houses stand in the water. At the fourth corner boats unload.
    const at = (s: number, z: number, p: Plot, o: Parameters<typeof house>[2]) => house(street.from(s * (WIDE + p.deep / 2 + 0.6), 0, z, -s * (Math.PI / 2)), p, { ...o, water: DOWN });
    at(1, -44, plot({ w: 48, deep: 36, h: 40, rise: 15, storeys: 4, body: WHITE, roof: BLUE }), { finish: 'polished', balcony: true, turret: true });
    at(-1, -41, plot({ w: 42, h: 30, body: ROSY, roof: TEAL }), { finish: 'dressed', turret: false });
    at(-1, 43, plot({ w: 46, deep: 34, h: 31, rise: 14, body: GRAY, roof: ORANGE }), { finish: 'dressed', turret: false });
    const quay = b.from(WIDE, 0, 44, Math.PI / 2);
    quay.put('landing', GRAY, 10, 0.1, 4.4, { size: [12, 3.1, undefined], shade: 0.74 });
    for (const x of [-22, -4, 24]) quay.put('mooring', WOOD, x, 0, 4, { shade: b.between(0.85, 1.15) });
    const store = street.from(WIDE + 12, 0, 44);
    for (let i = 0; i < 9; i++) store.put('barrel', WOOD, -3 + (i % 3) * 2.7, 0, -14 + Math.floor(i / 3) * 2.8, { shade: b.between(0.8, 1.15) });
    for (const [x, z, y, k] of [[2, 4, 0, 4.4], [7, 5, 0, 4], [2.4, 4.3, 4.4, 3.2], [3, 15, 0, 3.6]]) store.put('box', WOOD, x, y, z, { size: [k, k, k], turn: k, shade: 1.1 });
    for (const [x, z, t] of [[18, 46, 0.03], [-9, -38, -0.05], [6, 14, 0.02]] as const) b.from(x, 0.3, z, Math.PI / 2 + t).put('barge', WOOD, 0, 0, 0, { size: [38, undefined, 8.6], seen: 0, shade: b.between(0.9, 1.25) });
    for (const z of [-26, 34]) street.put('bench', WOOD, WIDTH / 2 - 12, 0, z, { turn: Math.PI / 2, shade: tone(WOOD) });
  },
};
