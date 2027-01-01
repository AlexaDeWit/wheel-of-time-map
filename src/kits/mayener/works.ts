// What Mayene lives by: pressing the oil out of its fish, and building ships.
import type { Building, Raise, Say } from '../format';
import { BOOK, colours, entry, glazed, lamp, spread } from './build';
import { CANVAS, FISH, GLOW, GOLD_CLOTH, GROUND, NET, PAVING, PINK, PLASTER, SAND, STONE, TEAL, TIMBER, WATER, WOOD, tone } from './stuffs';

const S = tone(STONE);
/** Rough stone over a wall of a shed. */
const rough = (wall: Raise, wide: number, high: number) => { const n = Math.ceil(wide / 22), m = Math.ceil(high / 14); for (let j = 0; j < m; j++) for (const x of spread(n, wide)) wall.put('fieldstone', STONE, x, (j * high) / m, 0, { size: [wide / n, Math.min(13.5, high / m), undefined], shade: S }); };
/** A boat at the quay, her waterline at y. */
function boat(b: Raise, x: number, y: number, z: number, turn: number, shade = 1) { b.from(x, y - 2.4, z, turn).put('boat-hull', WOOD, 0, 0, 0, { seen: 0, shade }).put('boat-mast', TIMBER, 0, 3, 2, { seen: 3 }).put('boat-sail', CANVAS, 0, 12, 2, { seen: 4 }).put('catch', FISH, 0, 3.8, -5, { size: [6, 1.6, 6], seen: 4 }); }

const WATER_DOWN = 6;
/** The face of a quay, from the water up, and its edge stones. Its middle is at x, and the water lies towards +z. */
function quay(b: Raise, x: number, z: number, long: number) { const at = b.from(x, -WATER_DOWN, z), n = Math.ceil(long / 22); for (const u of spread(n, long)) at.put('fieldstone', STONE, u, -0.8, 0, { size: [long / n, 8, undefined], seen: 0, shade: 0.9 * S }); at.from(0, WATER_DOWN - 1.4, -1.2).bays('quay', STONE, long, 0, { seen: 0, shade: S }); }
function shore(b: Raise, wide: number, deep: number, sea: number) {
  b.put('terrace', GROUND, 0, 0, -sea / 2, { size: [wide, WATER_DOWN, deep - sea], seen: 0, shade: 0.95 }).put('strip', WATER, 0, 0, deep / 2 - sea / 2, { size: [wide, 0.3, sea], seen: 0 });
  return b.from(0, WATER_DOWN, 0);
}
function oilWorks(whole: Raise) {
  const W = 150, D = 180, SEA = 44, b = shore(whole, W, D, SEA), edge = D / 2 - SEA;
  quay(b, 0, edge, W);
  b.put('strip', PAVING, 0, 0, -14, { size: [74, 0.15, 92], seen: 0 });
  // The back range: casks below, nets and sails above.
  const back = b.from(0, 0, -74), H = 22, r = back.put('block', STONE, 0, 0, 0, { size: [132, H, 28], seen: 0, shade: S }).walls(132, 28);
  back.roof('tile', TEAL, { w: 132, deep: 28, rise: 10.5, up: H, shade: tone(TEAL) }).gables(STONE, { w: 132, deep: 28, rise: 10.5, up: H, shade: S });
  rough(r.front, 132, H); rough(r.left, 28, H); rough(r.right, 28, H); rough(r.back, 132, H);
  for (const x of [-44, 0, 44]) r.front.put('barn-door', WOOD, x, 0, 0.35, { size: [10, 9.4, undefined] });
  for (const x of spread(8, 124)) { if (Math.abs(x) > 9) r.front.put('window-small', WOOD, x, 13.5, 0.35); r.back.put('window-small', WOOD, x, 13.5, 0.35); }
  r.front.put('hoist', WOOD, 0, H - 9.4, 0.3);
  // To the left the presses: a wall with a row of holes, and a beam out of each, under an open roof.
  const press = b.from(-51, 0, -14, -Math.PI / 2); // its front looks over the court
  press.put('block', STONE, 0, 0, -12, { size: [92, 17, 3], seen: 0, shade: S }); rough(press.from(0, 0, -10.5), 92, 15); rough(press.from(0, 0, -13.5, Math.PI), 92, 17);
  press.from(0, 0, -1).roof('low', TEAL, { w: 92, deep: 23, rise: 8, up: 14, shade: tone(TEAL) }); for (const s of [-1, 1]) press.put('block', STONE, s * 45, 0, -1, { size: [2, 14, 21], seen: 0, shade: S });
  press.from(0, 0, -1).gables(STONE, { w: 92, deep: 23, rise: 8, up: 14, shade: S });
  for (const x of spread(9, 88)) press.put('press-beam', WOOD, x, 0, -10.2, { seen: 4, shade: 0.95 + 0.1 * Math.sin(x) });
  for (const x of spread(6, 90)) press.put('box', WOOD, x + 4, 0, 9.3, { size: [0.9, 14.4, 0.9], seen: 3 });
  // To the right the boiling house, with its chimney.
  const boil = b.from(51, 0, -14, Math.PI / 2);
  boil.put('block', STONE, 0, 0, -12, { size: [92, 17, 3], seen: 0, shade: S }); rough(boil.from(0, 0, -13.5, Math.PI), 92, 17); rough(boil.from(0, 0, -10.5), 92, 15);
  const roof = { w: 92, deep: 23, rise: 8, up: 14, shade: tone(TEAL) }; boil.from(0, 0, -1).roof('low', TEAL, roof).gables(STONE, { ...roof, shade: S }); for (const s of [-1, 1]) boil.put('block', STONE, s * 45, 0, -1, { size: [2, 14, 21], seen: 0, shade: S });
  for (const x of spread(6, 90)) boil.put('box', WOOD, x + 4, 0, 9.3, { size: [0.9, 14.4, 0.9], seen: 3 });
  for (const x of [-30, -12]) { boil.put('try-pot', PINK, x, 0, -5.8, { seen: 3, shade: 1.4 }); for (const s of [-2.5, 2.5]) boil.put('embers', GLOW, x + s, 0, -1.6, { seen: 1 }); }
  boil.put('chimney-great', STONE, -21, 0, -17, { size: [14, 50, 6], seen: 0, shade: S });
  for (const x of [8, 20, 32]) boil.put('tub', WOOD, x, 0, -3, { seen: 3 }).put('tub-oil', GOLD_CLOTH, x, 3.3, -3, { seen: 2, shade: 1.15 });
  // The court: the catch comes in, and casks go out.
  for (const [x, z] of [[-16, 6], [-4, 10], [-14, -8]] as const) b.put('tub', WOOD, x, 0, z, { seen: 3 }).put('catch', FISH, x, 3, z, { size: [6.6, 1.9, 6.6], seen: 2, shade: 1.1 });
  for (let i = 0; i < 20; i++) b.put('barrel', WOOD, 11 + (i % 5) * 2.5, i >= 10 ? 3 : 0, 18 - Math.floor((i % 10) / 5) * 2.5, { shade: 0.85 + 0.3 * b.rng() });
  // A wall to the quay with a way in, and the master's gallery over it.
  const gate = b.from(0, 0, 36);
  for (const s of [-1, 1]) { gate.put('block', STONE, s * 45, 0, 0, { size: [58, 14, 5], seen: 0, shade: S }); rough(gate.from(s * 45, 0, 2.5), 58, 14); rough(gate.from(s * 45, 0, -2.5, Math.PI), 58, 14); }
  for (const t of [0, Math.PI]) gate.from(0, 0, 0, t).put('archway', STONE, 0, 0, 10, { size: [32, 20, 2.8], seen: 0, shade: S });
  for (const s of [-1, 1]) gate.put('block', STONE, s * 13, 0, 0, { size: [6, 20, 20.5], seen: 0, shade: S });
  gate.put('box', WOOD, 0, 18.6, 0, { size: [32, 1.4, 20.5], seen: 0 }).put('box', PLASTER, 0, 20, 0, { size: [32, 11, 23], seen: 0, shade: tone(PLASTER) });
  gate.hip('hip-tile', TEAL, { w: 32, deep: 23, rise: 9, up: 31, shade: tone(TEAL) }); const g = gate.walls(32, 23);
  for (const k of ['front', 'back'] as const) glazed(g[k], 0, 20, 28, 9, { roof: TEAL });
  for (const k of ['left', 'right'] as const) g[k].put('window', WOOD, 0, 22.5, 0.02);
  for (const s of [-1, 1]) lamp(gate.from(0, 0, 11.6), s * 9.4, 8);
  // The quay.
  for (const x of [-66, -22, 22, 66]) b.put('mooring', WOOD, x, -WATER_DOWN, edge + 3, { size: [undefined, 10, undefined], seen: 3 });
  boat(b, -40, -WATER_DOWN + 0.3, edge + 13, Math.PI / 2); boat(b, 38, -WATER_DOWN + 0.3, edge + 14, -Math.PI / 2 + 0.06, 1.15);
  b.put('net-poles', WOOD, 46, 0, 44, { seen: 3 }).put('net-rack', NET, 46, 0, 44, { seen: 3, shade: 1.1 }).put('windlass', WOOD, -14, 0, 44, { seen: 3 }); for (let i = 0; i < 6; i++) b.put('barrel', WOOD, -52 + i * 2.6, 0, 43 + (i % 2), { shade: 0.85 + 0.3 * b.rng() });
}
function shipyard(whole: Raise) {
  const W = 190, D = 230, SEA = 50, b = shore(whole, W, D, SEA), edge = D / 2 - SEA;
  // The quay, but for the slip, where the ground runs down into the water.
  for (const s of [-1, 1]) quay(b, s * 54, edge, 82);
  const slope = 0.13;
  for (let i = 0; i < 12; i++) b.put('box', WOOD, 0, -i * slope * 8 - 1, edge + 2 + i * 4, { size: [22, 1.1, 1.5], seen: 2, shade: 0.8 }); for (const s of [-1, 1]) b.put('box', TIMBER, s * 5, -WATER_DOWN, edge + 11, { size: [1.6, WATER_DOWN - 0.6, 24], seen: 2, shade: 0.9 });
  b.put('yard', PAVING, 0, 0.1, 4, { size: [90, 0.1, 124], seen: 0, shade: 0.95 });
  // A ship on the stocks, her stern to the water.
  const hull = b.from(0, 0, 4, Math.PI); hull.put('cradle', TIMBER, 0, 0, 0, { seen: 0 }).put('hull-planks', WOOD, 0, 2, 0, { seen: 0 }).put('hull-ribs', TIMBER, 0, 2, 0, { seen: 0, shade: 1.3 });
  b.from(22, 0, -12, -Math.PI / 2).put('shears', TIMBER, 0, 0, 0, { seen: 3, shade: 1.2 }); b.from(38, 0, -12, Math.PI / 2).put('windlass', WOOD, 0, 0, 0, { seen: 3 });
  // The mould loft, where the ribs are drawn full size on the floor: all windows above, open below.
  const loft = b.from(-62, 0, -72), H = 25, l = loft.put('block', STONE, 0, 0, 0, { size: [60, 13, 36], seen: 0, shade: S }).put('block', PLASTER, 0, 13, 0, { size: [60, 12, 36], seen: 0, shade: tone(PLASTER) }).walls(60, 36);
  loft.hip('hip-wide', TEAL, { w: 60, deep: 36, rise: 13, up: H, shade: tone(TEAL) }); for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? 60 : 36; rough(l[k], wide, 13); l[k].bays('cornice', STONE, wide, H - 1.9, { shade: S }); }
  glazed(l.front, 0, 14, 54, 9, { roof: TEAL }); for (const x of [-18, 18]) l.front.put('barn-door', WOOD, x, 0, 0.35, { size: [11, 9.6, undefined] }); entry(l.front, 0, WOOD, { high: 9, shell: false, z: 0.3 });
  for (const x of spread(4, 52)) l.back.put('window', WOOD, x, 15.5, 0.02); for (const k of ['left', 'right'] as const) for (const x of [-9, 9]) l[k].put('window', WOOD, x, 15.5, 0.02);
  // The smithy, for bolts and anchors.
  const forge = b.from(66, 0, -76), f = forge.put('block', STONE, 0, 0, 0, { size: [42, 14, 28], seen: 0, shade: S }).walls(42, 28);
  forge.roof('tile', TEAL, { w: 42, deep: 28, rise: 10.5, up: 14, shade: tone(TEAL) }).gables(STONE, { w: 42, deep: 28, rise: 10.5, up: 14, shade: S }); for (const k of ['front', 'back', 'left', 'right'] as const) rough(f[k], k === 'front' || k === 'back' ? 42 : 28, 14);
  f.front.put('barn-door', WOOD, -8, 0, 0.35, { size: [11, 9.6, undefined] }).put('window-small', WOOD, 11, 4, 0.35); forge.put('chimney-great', STONE, 24, 0, 0, { size: [14, 40, 6], turn: Math.PI / 2, seen: 0, shade: S });
  // Timber, and the men who saw it.
  for (const [x, z, t] of [[-72, -22, 0.05], [-72, -8, -0.04], [-70, 8, 0.02], [70, -34, 0.06], [72, -20, 0]] as const) b.put('timber-stack', b.rng() < 0.5 ? TIMBER : WOOD, x, 0, z, { turn: t, seen: 4, shade: 1.1 });
  b.put('sawpit', TIMBER, -66, 0, 30, { seen: 3, turn: 0.1 }).put('sawpit', TIMBER, 68, 0, 8, { seen: 3, turn: -0.15 });
  for (let i = 0; i < 7; i++) b.put('barrel', WOOD, 50 + (i % 4) * 2.6, 0, 26 + Math.floor(i / 4) * 2.6, { shade: 0.5 + 0.4 * b.rng() }); // pitch
  b.put('try-pot', SAND, 66, 0, 34, { seen: 3 }).put('embers', GLOW, 63.5, 0, 38.2, { seen: 1 }).put('embers', GLOW, 68.5, 0, 38.2, { seen: 1 });
  for (const x of [-88, -50, -24, 24, 50, 88]) b.put('mooring', WOOD, x, -WATER_DOWN, edge + 3, { size: [undefined, 10, undefined], seen: 3 });
  boat(b, -60, -WATER_DOWN + 0.3, edge + 13, Math.PI / 2); colours(b, 34, 0, edge - 8, { home: false });
}
const CELLARS = { work: 'The Pilchard Palaces, Port Isaac heritage leaflet', url: 'https://www.portisaacheritage.co.uk/wp-content/uploads/2020/04/The-Pilchard-Palaces.pdf', note: 'Read for the court, the covered sides, the lofts, and beams set in holes in the wall.' };
const TRAIN = { work: 'Train oil, Roaringwater Journal', url: 'https://roaringwaterjournal.com/tag/train-oil/', note: 'Read for how oil was pressed out of fish and sold for lamps.' };
const HARD = { work: 'Excavations at Buckler’s Hard reveal 18th-century slipway, The Past', url: 'https://the-past.com/news/excavations-at-bucklers-hard-reveal-18th-century-slipway/', note: 'Read for what lies under a ship as she is built: groundways, slideways and walls of timber.' };
const sigil: Say = { what: 'The Golden Hawk flies here without its gold fringe, because the First is not present.', basis: 'inferred', src: [{ book: 'Companion' }], why: 'The fringe is only for where the First is. That the First is elsewhere is our choice.' };
export const works: Building[] = [
  {
    id: 'mayene-oil-works', name: 'An oil works by the harbour', place: 'mayene', ground: [156, 184], sign: null, build: oilWorks,
    says: [BOOK.oil, { what: 'The fish are brought ashore and pressed in sheds.', basis: 'inferred', src: [{ book: 'TDR', ch: 32 }, { book: 'TSR', ch: 6 }], why: 'The catch and the trade are told of. The work between them must happen somewhere.' },
      { what: 'A closed court with covered sides and lofts for nets. Beams fixed in a row of holes in the wall, with stones on their ends, press the oil from casks of fish.', basis: 'history', read: [CELLARS, TRAIN], why: 'The pilchard cellars of Cornwall and Ireland pressed fish for lamp oil in this way.' },
      { what: 'Pans to clear the oil over a fire, the gatehouse, and every size.', basis: 'guess', why: 'None of it is described.' }],
  },
  {
    id: 'mayene-shipyard', name: 'A shipyard in Mayene', place: 'mayene', ground: [194, 234], sign: null, build: shipyard,
    says: [BOOK.ships, { what: 'A ship stands on timber ways that run down into the water, with planks up to the turn of her hull and bare ribs above.', basis: 'history', read: [HARD], why: 'Such ways were dug up at an English yard that built for its navy. How far along this ship is, is our choice.' },
      { what: 'A loft with a wall of glass where the ribs are drawn at full size, a smithy, saw trestles and stacks of timber.', basis: 'guess', why: 'A yard needs all of these, and no book shows one here.' }, sigil],
  },
];
