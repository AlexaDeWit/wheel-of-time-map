// The docks of Tear: stone fingers out into the Erinin, warehouses behind, and a raker of the Sea Folk; and the weaver's shop by the Star.
import { Biome } from '../../contracts';
import { GROUND, PAVING, SLATE, TILE, WATER, type Mat } from '../../layers/settlements/kits';
import { signs, type Building, type Plot, type Raise } from '../format';
import { plotFor } from '../plots';
import { BLUE, BOOK, CANE, GREEN, GUESS, PALE, RED, YELLOW, entry, face, hipped, pitched, plinth, spread } from './build';
import { BROWN, OAK, PAINT, afloat } from '../ships/afloat';
import { house, houses } from './houses';

const LIGHT: Mat = `stone|${Biome.Snow}`, BLACK: Mat = `wood|${Biome.BlastedLands}`, FRUIT: Mat = `leaf|${Biome.Farmland}`, SILVER: Mat = `metal|${Biome.Ice}`;
const DOWN = 7; // from the quay to the water
/** A warehouse: long, of stone, with wide doors and hardly a window. */
export function store(b: Raise, w: number, d: number, h: number, roof: Mat, light: boolean) {
  const mat: Mat = light ? LIGHT : 'stone', s = b.walls(w, d), t = { w, deep: d, rise: d * 0.5, up: h }; b.put('body', mat, 0, 0, 0, { size: [w, h, d], seen: 0 }); if (w < 62) pitched(b, t, roof, mat); else hipped(b, t, roof);
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : d; face(s[k], 'ashlar', mat, wide, h - 1.6, 1.6); plinth(s[k], wide); }
  for (const x of spread(Math.round(w / 24), w)) { s.front.put('barn-door', 'wood', x, 0, 0.35, { size: [11, 10.4, undefined], shade: b.between(0.95, 1.2) }); s.front.put('window-small', PALE, x, h - 5.4, 0.35); }
  for (const x of spread(3, d)) s.left.put('window-small', PALE, x, h - 5.4, 0.35);
}
const docks: Building = {
  id: 'tear-docks', name: 'The docks of Tear', place: 'tear-city', ground: [640, 620], sign: null,
  says: [
    { what: 'Long docks of stone reach out into the Erinin like broad fingers, with stone warehouses behind them.', basis: 'book', src: [{ book: 'TDR', ch: 48 }, { book: 'TSR', ch: 19 }] },
    { what: 'A ship of the Sea Folk, a hundred paces long, lies across the end of one dock. She has three great masts, and a shorter one on the raised deck at her stern.', basis: 'book', src: [{ book: 'TSR', ch: 19 }] },
    { what: 'Booms swing horses ashore in slings. Dock workers push barrows, and heaps of long fruit between yellow and green wait to be moved.', basis: 'book', src: [{ book: 'TDR', ch: 48 }, { book: 'TSR', ch: 19 }] },
    { what: 'The fishing docks hold dozens of small boats, and baskets of bright fish.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
    { what: 'The streets behind are dirt, and mud when it rains.', basis: 'book', src: [{ book: 'TDR', ch: 48 }] },
    { what: 'Only three docks are shown, one of them for fishing. All sizes but the raker’s length are ours.', basis: 'guess', why: 'The books tell of many docks along the river, and of three in a row for fishing boats, next to the ships.' },
    BOOK.roofs,
  ],
  build(b) {
    const Q = -96, q = b.from(0, DOWN, 0); // where the quay ends and the water starts
    b.put('strip', WATER, 0, 0, 102, { size: [630, 0.3, 398], seen: 0 }).put('terrace', 'stone', 0, 0, Q - 23, { size: [630, DOWN, 46], seen: 0, shade: 0.92 }).put('terrace', GROUND, 0, 0, Q - 129, { size: [630, DOWN - 0.1, 166], seen: 0 });
    const quay = (x: number, z: number, long: number, turn: number) => { const at = b.from(x, 0, z, turn); for (const u of spread(Math.ceil(long / 21), long)) at.put('ashlar', 'stone', u, 0, 0, { size: [long / Math.ceil(long / 21), DOWN, undefined], shade: 0.8 }); };
    quay(0, Q, 630, 0);
    const docked: readonly (readonly [x: number, long: number, wide: number])[] = [[-196, 250, 36], [18, 300, 40], [214, 190, 30]];
    for (const [x, long, wide] of docked) {
      b.put('terrace', 'stone', x, 0, Q + long / 2, { size: [wide, DOWN, long], seen: 0, shade: 0.9 }); quay(x - wide / 2, Q + long / 2, long, Math.PI / 2); quay(x + wide / 2, Q + long / 2, long, -Math.PI / 2); quay(x, Q + long, wide, 0);
      for (const s of [-1, 1]) for (const z of spread(Math.round(long / 40), long - 16)) q.put('bollard', 'stone', x + s * (wide / 2 - 2), 0, Q + long / 2 + z, { shade: 0.85 });
    }
    // The raker lies across the end of the middle dock, and a gangway comes down from her rail.
    afloat(b, 'raker', 0, Q + 300 + 21, 0.02, { wood: BLACK, shade: 1.7, band: PAINT.white });
    q.from(18, 0, Q + 291, 0).put('box', PALE, -4, 0, 0, { size: [4.4, 0.6, 16], seen: 2 });
    // River boats at the other docks, and the fishing boats.
    afloat(b, 'spray', -158, 66, -1.57, { wood: OAK, band: PAINT.green, cloth: 'sail' }); afloat(b, 'runner', -168, -30, 1.57, { wood: BROWN, band: PAINT.red, cloth: 'sail' }); afloat(b, 'tub', -234, 50, 1.6, { wood: 'wood', shade: 0.9, band: PAINT.blue, cloth: 'sail' });
    for (const [x, z, t] of [[-222, -50, 1.57], [-222, 118, 1.6], [46, 20, 1.58], [-9, 60, 1.57], [-9, 130, 1.54]] as const) { const c = b.from(x, 0.3, z, t); c.put('ferry', 'wood', 0, 0, 0, { size: [34, 9.6, 9], seen: 0, shade: b.between(0.85, 1.3) }); }
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2); b.from(214 + s * (26 + 22 * Math.floor(row / 9)), 0.3, Q + 14 + (row % 9) * 20 + b.between(-2, 2), b.between(-0.14, 0.14) + (s > 0 ? 0 : Math.PI)).put('skiff', b.pick(['wood', PALE, 'wood']), 0, 0, 0, { size: [b.between(15, 20), undefined, undefined], seen: 0, shade: b.between(0.8, 1.3) }); }
    for (let i = 0; i < 12; i++) { const at = q.from(206 + (i % 2) * 15, 0, Q + 18 + Math.floor(i / 2) * 27, b.between(-0.3, 0.3) + Math.PI / 2); at.put('baskets', CANE, 0, 0, 0, { shade: 1.1 }).put('fish', i % 3 ? SILVER : RED, 0, 0, 0, { shade: i % 3 ? 1 : 1.2 }); }
    // What lies about: fruit, sacks, casks, barrows, and the booms.
    for (const [x, z, k] of [[10, -40, 1], [25, -36, 0.9], [14, -22, 1.2], [-190, -50, 1], [-204, -38, 0.85]] as const) q.put('fruit', FRUIT, x, 0, z, { size: [7 * k, 3 * k, 5 * k], turn: x, shade: 1.25 });
    for (const [x, z] of [[28, 30], [-186, 20], [-60, -118], [110, -112]]) q.put('sacks', 'sail', x, 0, z, { shade: 0.85 });
    for (const [x, z] of [[8, 70], [-206, 70], [-100, -112], [150, -118]]) for (let i = 0; i < 6; i++) q.put('barrel', 'wood', x + (i % 3) * 2.5, 0, z + Math.floor(i / 3) * 2.6, { shade: b.between(0.85, 1.15) });
    for (const [x, z, t] of [[20, 0, 1.4], [14, 104, -1.5], [-196, 52, 1.7], [-196, -14, -1.6], [70, -116, 0.2], [-130, -122, 3]]) q.from(x, 0, z, t).put('barrow', 'wood', 0, 0, 0, { shade: 1.1 });
    for (const [x, z, t] of [[18, 150, 1.57], [-196, 130, -1.57]] as const) q.from(x, 0, z, t).put('crane', 'wood', 0, 0, 0, { seen: 0 });
    for (const [x, z] of [[24, 176], [-188, 6]]) q.from(x, 0, z, 1.2).put('beast-horse', 'wood', 0, 0, 0, { shade: 1.1 });
    // The warehouses, along the quay and again behind a street of mud.
    const line: readonly (readonly [number, number, number, Mat, boolean])[] = [[-268, 72, 27, SLATE, true], [-178, 84, 24, TILE, false], [-88, 72, 30, SLATE, false], [4, 88, 25, TILE, true], [98, 76, 28, SLATE, false], [184, 72, 24, TILE, true], [270, 78, 27, SLATE, false]];
    for (const [x, w, h, roof, light] of line) store(q.from(x, 0, Q - 64), w, 38, h, roof, light);
    for (const [x, w, h, roof, light] of line) store(q.from(-x, 0, Q - 158, 0), w - 2, 36, h - 2, roof, !light);
    for (const x of [-60, 120]) q.from(x, 0, Q - 104, x > 0 ? 0.1 : -0.05).put('barrow', 'wood', 0, 0, 0, { shade: 1 });
  },
};

const weaver: Building = {
  id: 'tear-weavers-shop', name: 'The weaver’s shop by the Star', place: 'tear-city', ground: [156, 90],
  sign: { what: 'A loom.', basis: 'inferred', src: [{ book: 'TDR', ch: 48 }], why: 'Weavers’ signs in the streets by the docks show one.' },
  says: [
    { what: 'A shop of wood next to the Star, with a narrow alley between the two. Looms rattle inside.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'Past the inn, on its other side, is a smithy.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'Two storeys, cloth hung out of the upper windows, and all sizes. Only the near end of the Star is shown, in plain boards.', basis: 'guess', why: 'The book tells no more of the shop. The Star has an entry of its own.' },
    BOOK.roofs, { what: 'Inside the wall the streets are paved with stone.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] }, GUESS.curve, GUESS.openings,
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 33, { size: [150, 0.14, 22], seen: 0 });
    const plot = (id: string, seed: number, more: Partial<Plot>): Plot => ({ ...plotFor(houses.find((h) => h.id === id)!, seed), place: 'alone', body: 'wood', roof: TILE, ...more });
    const shop = b.from(-20, 0, 0), s = shop.walls(40, 38); house(shop, plot('wooden-house', 8, { w: 40, deep: 38, storeys: 2, h: 21, rise: 19 }), {});
    signs(s.front, -7, 11, [['emblem-loom', 'wood', 1.1], ['emblem-loom-cloth', RED, 1.1]], 'whitestone');
    for (const [x, m] of [[-15, RED], [-9, BLUE]] as const) s.back.put('dyed-cloth', m, x, 7.4, 0.4, { size: [4.6, 10.5, undefined], shade: 1.2 }); for (const [x, m] of [[9, GREEN], [15, YELLOW]] as const) s.left.put('dyed-cloth', m, x - 4, 7.4, 0.4, { size: [4.6, 10.5, undefined], shade: 1.2 });
    for (const x of [-12, -6]) s.back.put('sacks', LIGHT, x + 18, 0, 3.4, { size: [6.4, 3.2, 4], shade: 1 });
    house(b.from(30, 0, -1), plot('wooden-house', 12, { w: 44, deep: 40, storeys: 4, h: 40, rise: 20 }), {}); // the Star's near end
    const next = b.from(-62, 0, 0); house(next, plot('stone-house', 5, { w: 30, deep: 32, storeys: 2, h: 20, rise: 14, body: 'stone' }), {});
    entry(s.right, -6, { wide: 4.2, high: 7.4, clogs: 0 }); b.put('barrel', 'wood', 6.4, 0, 12).put('barrel', 'wood', 6.5, 0, 9.4, { shade: 0.9 });
  },
};
export const waterside: Building[] = [docks, weaver];
