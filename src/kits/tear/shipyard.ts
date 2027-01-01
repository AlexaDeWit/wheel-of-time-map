// The shipyards down the river from Tear. The book gives them a smell and a place. The rest is how such yards worked.
import { Biome } from '../../contracts';
import { GROUND, SLATE, TILE, WATER, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { BROWN, OAK, PAINT, PINE, TARRED, afloat } from '../ships/afloat';
import { stocks } from '../ships/yard';
import { HARD } from '../ships/sources';
import { BOOK, pitched, spread } from './build';
import { store } from './docks';

const DOWN = 7, W = 430, D = 380, EDGE = 50, ROPE: Mat = `sail|${Biome.Beach}`, EMBER: Mat = 'glow';
/** A roof on posts, open all round. */
function shed(b: Raise, w: number, deep: number, high: number, roof: Mat) {
  for (const x of spread(Math.round(w / 15) + 1, w + 13)) for (const s of [-1, 1]) b.put('box', OAK, x, 0, s * (deep / 2 - 0.8), { size: [1.1, high + 0.6, 1.1], seen: 2, shade: 0.9 });
  for (const s of [-1, 1]) b.put('box', OAK, 0, high - 1, s * (deep / 2 - 0.8), { size: [w, 1.1, 1.2], seen: 2, shade: 0.95 });
  pitched(b, { w, deep, rise: deep * (deep < 30 ? 0.57 : 0.5), up: high }, roof, 'wood');
}
export const shipyards: Building[] = [{
  id: 'tear-shipyards', name: 'The shipyards of Tear', place: 'tear-city', ground: [W + 6, D + 6], sign: null,
  says: [
    { what: 'The shipyards lie further south along the river. A wind from there brings pitch, wood and hempen rope to the city.', basis: 'book', src: [{ book: 'TDR', ch: 50 }] },
    { what: 'Ships stand on timber ways that run down into the water, held up by rows of props.', basis: 'history', read: [HARD], why: 'Such ways were dug up at an English yard. The book names the yards and does not go there.' },
    { what: 'Pitch is boiled in pans, and rope is laid out on trestles under a long roof.', basis: 'inferred', src: [{ book: 'TDR', ch: 50 }], why: 'The smells of both are in the book. The work behind them must be near.' },
    { what: 'River boats and one large hull, the sheds, the plan, and every size.', basis: 'guess', why: 'The book does not say what is built here.' }, BOOK.roofs,
  ],
  build(b) {
    b.put('strip', WATER, 0, 0, EDGE + (D / 2 - EDGE) / 2, { size: [W, 0.3, D / 2 - EDGE], seen: 0 }).put('terrace', GROUND, 0, 0, (EDGE - D / 2) / 2, { size: [W, DOWN, D / 2 + EDGE], seen: 0 });
    const land = b.from(0, DOWN, 0), edge = b.from(0, 0, EDGE);
    for (const x of spread(54, W)) if (![-140, -60, 70].some((c, i) => Math.abs(x - c) < (i === 2 ? 20 : 13))) edge.put('box', OAK, x, -1, 0.5, { size: [8.1, DOWN + 1.5 + 1.2 * b.rng(), 1.2], seen: 2, shade: b.between(0.7, 1) }); // the bank is held up with timber
    const slip = (x: number, wide: number, long: number) => b.from(x, 0, EDGE + long / 2 - 1, Math.PI / 2).put('terrace-slip', OAK, 0, 0, 0, { size: [long, DOWN + 0.2, wide], seen: 0, shade: 0.85 });
    const bow = -Math.PI / 2; // away from the river: a ship goes in stern first
    slip(-140, 24, 60); stocks(land.from(-140, 0, EDGE - 46, bow), 'small', 'keel'); slip(-60, 24, 60); slip(70, 38, 72);
    stocks(land.from(70, 0, EDGE - 86, bow), 'great', 'planks', { wood: BROWN });
    // The next to go in stands under a roof.
    const dry = land.from(-60, 0, EDGE - 46, bow); stocks(dry, 'small', 'whole', { wood: PINE }); shed(dry, 92, 39, 31, TILE);
    // Masts and sails go in once a boat floats.
    afloat(b, 'spray', -30, EDGE + 92, 0.04, { wood: PINE, band: PAINT.green, cloth: 'sail' }); afloat(b, 'runner', 128, EDGE + 64, 3.1, { wood: BROWN, band: PAINT.blue, sails: 'down' });
    // The rope shed along the back, and a warehouse at each end.
    const walk = land.from(-12, 0, -158); shed(walk, 236, 24, 10, TILE); for (const x of spread(5, 220)) walk.put('rope-lines', ROPE, x, 0, 0, { size: [43, undefined, undefined], seen: 3 }); walk.put('windlass', OAK, 124, 0, 0, { turn: Math.PI / 2, seen: 3 });
    store(land.from(-172, 0, -152), 62, 36, 22, TILE, false); store(land.from(160, 0, -152), 76, 40, 26, SLATE, true);
    // Timber, pitch, iron and tools between the slips.
    for (const [x, z, t] of [[-186, -80, 1.5], [-176, -46, 1.62], [-102, -62, 1.57], [130, -60, 1.5], [146, -58, 1.6], [186, -100, 0.1], [180, -84, 0]] as const) land.put('timber-stack', b.pick([OAK, PINE, BROWN]), x, 0, z, { turn: t, seen: 4, shade: 1.1 });
    for (const [x, z, t] of [[-184, 10, 0.3], [124, -14, 1.2], [16, -122, 0.1]] as const) land.put('crooks', OAK, x, 0, z, { turn: t, seen: 4 });
    for (const [x, z, t] of [[-100, -12, 1.5], [14, -40, 1.6]] as const) land.put('sawpit', OAK, x, 0, z, { turn: t, seen: 3, shade: 1.1 });
    land.from(110, 0, -96, 1.2).put('shears', OAK, 0, 0, 0, { seen: 3, shade: 1.1 });
    for (const [x, z] of [[-18, 24], [156, 14]] as const) { land.put('try-pot', 'stone', x, 0, z, { seen: 3, shade: 0.8 }); for (const s of [-2.5, 2.5]) land.put('embers', EMBER, x + s, 0, z + 4.2, { seen: 1 }); for (let i = 0; i < 6; i++) land.put('barrel', TARRED, x - 9 + (i % 3) * 2.6 - 2, 0, z - 8 + Math.floor(i / 3) * 2.7, { shade: b.between(1.2, 1.9) }); }
    for (const [x, z] of [[128, 34], [134, 38], [-10, 2], [-106, 30]] as const) land.put('rope-coil', ROPE, x, 0, z, { seen: 2, shade: 1.05 });
    for (const [x, z, t] of [[190, 30, 0.4], [182, 36, 0.9]] as const) land.put('anchor', `metal|${Biome.Rock}`, x, 0, z, { turn: t, seen: 2, shade: 0.6 });
    for (const [x, z, t] of [[-20, -70, 0.6], [150, -116, 2.8], [-110, -112, 1]] as const) land.put('barrow', 'wood', x, 0, z, { turn: t, seen: 2 });
  },
}];
