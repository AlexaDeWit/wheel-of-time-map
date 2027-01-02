// The far end of Illian's harbour, where great ships are built, the breakwater before it, and the road through the marsh.
import { Biome } from '../../contracts';
import { MOSSY, type Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { plotFor } from '../plots';
import { BROWN, OAK, PAINT, PINE, TARRED, afloat } from '../ships/afloat';
import { reeds, waders } from '../ships/shore';
import { HARD } from '../ships/sources';
import { stocks } from '../ships/yard';
import { BOOK, spread } from './build';
import { houses } from './houses';
import { BLUE, GRAY, GREENISH, GROUND, PAVING, ROSY, TEAL, GOLD, WATER, tone } from './stuffs';

const DOWN = 5, ROPE: Mat = `sail|${Biome.Beach}`, MUD: Mat = `road|${Biome.Swamp}`, EARTH: Mat = GROUND, src = (book: 'TDR' | 'TPoD' | 'KoD' | 'TGH' | 'ACoS', ch: number) => ({ book, ch });
const BIRDS: Say = { what: 'Long-legged birds wade in the tall grass: small white cranes, larger blue ones, and others in red and rose.', basis: 'book', src: [src('TDR', 41)] };
/** A quay of gray stone along the water, from x0 to x1. */
const quay = (edge: Raise, x0: number, x1: number) => { const w = x1 - x0, at = edge.from((x0 + x1) / 2, 0, 0); at.put('block', GRAY, 0, 0, -2, { size: [w, DOWN + 0.06, 4], seen: 0, shade: 0.58 }); for (const x of spread(Math.max(1, Math.round(w / 18)), w)) at.put('ashlar', GRAY, x, 0, 0.02, { size: [w / Math.max(1, Math.round(w / 18)), 6.7, undefined], shade: 0.62 }); const n = Math.max(1, Math.round(w / 13.5)); for (const x of spread(n, w)) at.put('quay', GRAY, x, DOWN - 1.5, -1.3, { size: [w / n, undefined, undefined], seen: 0, shade: 0.74 }); };
const shed = (b: Raise, w: number, deep: number, high: number, roof: Mat) => { for (const x of spread(Math.round(w / 16) + 1, w + 13)) for (const s of [-1, 1]) b.put('box', GRAY, x, 0, s * (deep / 2 - 1), { size: [1.8, high + 0.4, 1.8], seen: 2, shade: 0.7 }); const t = { w, deep, rise: deep * 0.42, up: high }; b.roof(deep < 26 ? 'low' : 'tile', roof, { ...t, shade: tone(roof) }).gables(GRAY, { ...t, shade: 0.75 }); };

const W = 620, D = 470, EDGE = 90;
const shipyards: Building = {
  id: 'illian-shipyards', name: 'The shipyards of Illian', place: 'illian-city', ground: [W + 6, D + 6], sign: null,
  says: [
    { what: 'Shipyards fill the end of the city. Great ships are there in every stage, some of them bare ribs of thick timber, and some all but ready for the harbour.', basis: 'book', src: [src('TDR', 41)] },
    { what: 'A smell of hemp and pitch hangs over the yards and docks.', basis: 'book', src: [src('TGH', 9)] },
    { what: 'They rest on timber ways that run down into the water, held up by rows of props.', basis: 'history', read: [HARD], why: 'Such ways were dug up at an English yard. The book only says that the ships will slide into the harbour.' },
    { what: 'There is a rope shed, and there are pans of pitch.', basis: 'inferred', src: [src('TGH', 9)], why: 'The smells are in the book. The work behind them must be near.' },
    { what: 'Four ships on the stocks and one in the water, each some hundred and sixty feet long. The plan, the lofts and the smithy.', basis: 'guess', why: 'The book gives neither a number nor a measure.' },
    BOOK.stone, BOOK.tiles,
  ],
  build(b) {
    const SLIPS = [-236, -146, -56, 34] as const, bow = -Math.PI / 2;
    b.put('strip', WATER, 0, 0, EDGE + (D / 2 - EDGE) / 2, { size: [W, 0.3, D / 2 - EDGE], seen: 0 }).put('terrace', GROUND, 0, 0, (EDGE - D / 2) / 2, { size: [W, DOWN, D / 2 + EDGE], seen: 0 });
    const land = b.from(0, DOWN, 0), edge = b.from(0, 0, EDGE); land.put('strip', PAVING, 0, 0, -140, { size: [W - 8, 0.14, 34], seen: 0, shade: 0.95 });
    const ends = [-W / 2, ...SLIPS.flatMap((x) => [x - 20, x + 20]), W / 2]; for (let i = 0; i < ends.length; i += 2) quay(edge, ends[i], ends[i + 1]);
    SLIPS.forEach((x, i) => {
      b.from(x, 0, EDGE + 36, Math.PI / 2).put('terrace-slip', OAK, 0, 0, 0, { size: [74, DOWN + 0.3, 40], seen: 0, shade: 0.8 });
      stocks(land.from(x, 0, EDGE - 88, bow), 'great', (['keel', 'ribs', 'planks', 'whole'] as const)[i], { wood: [PINE, PINE, BROWN, TARRED][i], shade: i === 3 ? 1.9 : 1 });
      if (i < 3) land.from(x + 42, 0, EDGE - 100 + i * 14, 1.3).put('shears', OAK, 0, 0, 0, { seen: 3, shade: 1.15 });
    });
    // One is afloat, and waits at the quay for her sails.
    afloat(b, 'squat', 190, EDGE + 30, 0, { wood: TARRED, shade: 1.9, band: PAINT.white, sails: 'down' }); land.put('crane', 'wood', 176, 0, EDGE - 10, { turn: -Math.PI / 2, seen: 0 });
    // Lofts and stores along the street, and the rope shed.
    const loft = (x: number, w: number, storeys: number, body: Mat, roof: Mat, seed: number) => { const h = houses.find((k) => k.id === 'illian-warehouse')!; h.build!(land.from(x, 0, -186), { ...plotFor(h, seed), place: 'alone', w, deep: 36, storeys, h: storeys * 9.8, body, roof }); };
    loft(-270, 52, 3, GRAY, BLUE, 3); loft(-206, 48, 2, ROSY, TEAL, 5); loft(-146, 54, 3, GRAY, GOLD, 8); loft(262, 54, 3, GREENISH, BLUE, 4);
    const walk = land.from(64, 0, -186); shed(walk, 300, 24, 11, TEAL); for (const x of spread(7, 286)) walk.put('rope-lines', ROPE, x, 0, 0, { seen: 3 });
    // The smithy, for bolts and anchors, is open to the yard.
    const forge = land.from(250, 0, -84); shed(forge, 60, 32, 12, BLUE); forge.put('try-pot', GRAY, -14, 0, -6, { seen: 3, shade: 0.7 }).put('embers', 'glow', -16.5, 0, -1.8, { seen: 1 }).put('embers', 'glow', -11.5, 0, -1.8, { seen: 1 }); for (const [x, z, t] of [[8, 4, 0.5], [16, 6, 0.9], [22, -6, 0.1]] as const) forge.put('anchor', `metal|${Biome.Rock}`, x, 0, z, { turn: t, seen: 2, shade: 0.6 });
    for (const [x, z, t] of [[98, -60, 1.5], [112, -58, 1.6], [126, -60, 1.57], [104, -24, 0.1], [180, -70, 0], [180, -54, 0.05], [-286, -60, 1.5], [-290, 0, 1.57], [150, -104, 0]] as const) land.put('timber-stack', b.pick([OAK, PINE, BROWN]), x, 0, z, { turn: t, seen: 4, shade: 1.1 });
    for (const [x, z, t] of [[176, -22, 0.3], [150, -4, 1.1], [-286, 40, 1.5], [-92, -110, 0.1]] as const) land.put('crooks', OAK, x, 0, z, { turn: t, seen: 4 });
    for (const [x, z, t] of [[142, -30, 1.5], [214, 0, 0.1]] as const) land.put('sawpit', OAK, x, 0, z, { turn: t, seen: 3, shade: 1.1 });
    for (const [x, z] of [[-100, 66], [-10, 62], [110, 40]] as const) { land.put('try-pot', GRAY, x, 0, z, { seen: 3, shade: 0.7 }); for (const s of [-2.5, 2.5]) land.put('embers', 'glow', x + s, 0, z + 4.2, { seen: 1 }); for (let i = 0; i < 6; i++) land.put('barrel', TARRED, x - 4 + (i % 3) * 2.6, 0, z - 10 + Math.floor(i / 3) * 2.7, { shade: b.between(1.2, 1.9) }); }
    for (const [x, z] of [[150, 74], [156, 70], [232, 72], [-192, 70]] as const) land.put('rope-coil', ROPE, x, 0, z, { seen: 2, shade: 1.05 });
    for (const x of [96, 130, 250, 290]) edge.put('mooring', OAK, x, 0, 4);
  },
};

const LONG = 340;
const breakwater: Building = {
  id: 'illian-breakwater', name: 'The breakwater of Illian', place: 'illian-city', ground: [LONG + 4, 180], sign: null,
  says: [
    { what: 'A long, heavy wall of gray stone guards the harbour. Dark slime and long hanging weed cover it where the waves break.', basis: 'book', src: [src('KoD', 22)] },
    { what: 'Ships wait inside for the tide to turn, so that they can sail out past it.', basis: 'book', src: [src('TDR', 41)] },
    { what: 'Only its end is shown. Its height, the flat top, and the loose stones at its foot are ours.', basis: 'guess', why: 'The book gives no measure, and tells of no light or tower on it.' },
  ],
  build(b) {
    b.put('strip', WATER, 0, 0, 0, { size: [LONG, 0.3, 176], seen: 0 }); const x0 = -LONG / 2, long = 262, H = 15, mid = x0 + long / 2, n = 12;
    b.put('terrace', GRAY, mid, 0, 0, { size: [long, H, 30], seen: 0, shade: 0.56 }).put('terrace', MOSSY, mid, 0, 0, { size: [long + 1, 6.2, 31], seen: 0, shade: 0.5 });
    const wall = (at: Raise, w: number, m: number) => { for (const x of spread(m, w)) at.put('ashlar', GRAY, x, 6.2, 0, { size: [w / m, 7, undefined], shade: 0.6 }); for (const x of spread(Math.round(w / 9), w)) at.put('weed', `leaf|${Biome.Swamp}`, x + b.between(-1, 1), b.between(-0.6, 0.6), 0.5, { size: [b.between(8, 11), b.between(6, 8.6), 0.9], seen: 2, shade: b.between(0.45, 0.7) }); for (const x of spread(Math.round(w / 13), w)) at.put('quay', GRAY, x, H - 1.5, -1.3, { size: [13, undefined, undefined], seen: 0, shade: 0.7 }); };
    wall(b.from(mid, 0, 15), long, n); wall(b.from(mid, 0, -15, Math.PI), long, n); wall(b.from(x0 + long, 0, 0, -Math.PI / 2), 30, 2);
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = i < 40 ? x0 + 8 + (i * long) / 40 : x0 + long + 5 + 3 * b.rng(), z = i < 40 ? s * b.between(19, 25) : (i - 43) * 7; b.put('rubble', i % 3 ? MOSSY : GRAY, x, -0.4, z, { size: [b.between(8, 13), b.between(2.4, 4.4), 9], turn: b.rng() * 6, seen: 2, shade: i % 3 ? 0.55 : 0.5 }); }
    afloat(b, 'squat', 74, 58, 0.06, { wood: BROWN, band: PAINT.blue, sails: 'set', cloth: 'sail' }); afloat(b, 'fisher', -96, 46, 0.4, { wood: OAK }); afloat(b, 'fisher', 128, -42, 2.7, { wood: PINE });
  },
};

const ROAD = 720, MARSH = 300, GAPS = [-170, 150] as const;
const causeway: Building = {
  id: 'causeway-northern-star', name: 'The Causeway of the Northern Star', place: 'illian-city', ground: [ROAD + 4, MARSH + 4], sign: null,
  says: [
    { what: 'Mile after mile of brown marsh lies before Illian, and a wide dirt road, packed hard, goes straight as an arrow through it. Flat bridges of stone break it here and there.', basis: 'book', src: [src('TPoD', 21)] },
    { what: 'The Maredo Causeway, on the other way north, is such a road of dirt too, some two miles long.', basis: 'book', src: [src('TDR', 44)] },
    { what: 'The city at its end has no walls.', basis: 'book', src: [src('TDR', 41), src('TPoD', 21)] },
    BIRDS,
    { what: 'Seven hundred feet of it, sixty feet wide and five above the water. Two bridges, closer together than they may be, and their low walls.', basis: 'guess', why: 'No width or height is given. A thousand men on foot march down it in a column.' },
  ],
  build(b) {
    b.put('strip', MUD, 0, 0, 0, { size: [ROAD, 0.16, MARSH], seen: 0, shade: 0.9 });
    for (const x of GAPS) b.put('strip', WATER, x, 0, 0, { size: [54, 0.34, MARSH], seen: 0, shade: 0.8 }); for (const [x, z, w, d] of [[-20, 92, 120, 46], [-280, -96, 90, 50], [260, 100, 110, 40], [40, -112, 90, 44]] as const) b.put('strip', WATER, x, 0, z, { size: [w, 0.3, d], seen: 0, shade: 0.8 });
    const bays: number[] = []; let from = -ROAD / 2; for (const g of [...GAPS, ROAD / 2 + 30]) { const to = g - 30, n = Math.round((to - from) / 30), one = (to - from) / n; for (let i = 0; i < n; i++) b.put('terrace-bank', EARTH, from + (i + 0.5) * one, 0, 0, { size: [one, undefined, undefined], seen: 0 }); bays.push(n); from = g + 30; }
    for (const x of GAPS) b.put('terrace-bridge', GRAY, x, 0, 0, { seen: 0, shade: 0.72 });
    const wet = (x: number, z: number) => GAPS.some((g) => Math.abs(x - g) < 28) || ([[-20, 92, 60, 23], [-280, -96, 45, 25], [260, 100, 55, 20], [40, -112, 45, 22]] as const).some(([px, pz, w, d]) => Math.abs(x - px) < w && Math.abs(z - pz) < d);
    for (const s of [-1, 1]) reeds(b, ROAD, s > 0 ? [42, MARSH / 2 - 8] : [-MARSH / 2 + 8, -42], 165, 0, wet);
    waders(b, [[-30, 84], [-4, 96], [-16, 80], [12, 90], [-262, -84], [-290, -90], [250, 92], [272, 88], [40, -100], [58, -106], [-172, 66], [152, -70]]);
  },
};
export const waterfront: Building[] = [shipyards, breakwater, causeway];
