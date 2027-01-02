// One of the three bridges to the island, at its whole length, with the Caemlyn Gate at one end and a fort at the other.
import type { Building, Raise, Say } from '../format';
import { GRASS } from '../../layers/settlements/kits';
import { curtain, gateway, parapet, roundTower } from '../shienar/forts';
import { DECK } from './civic-parts';
import { book, DARK, GRAY, grayed, LANE, PAVING, STONE, WATER } from './build';

/** Three quarters of a mile, at 6,000 feet to the mile. */
const LONG = 4500, N = 90;
/** Land or island, raised to the level of the roadway. */
const ground = (b: Raise, x: number, z: number, w: number, d: number) => b.put('terrace', STONE, x, -6, z, { size: [w, DECK + 6, d], seen: 0, shade: GRAY * 0.9 });

/** A mound of close-fitted stone thirty feet high with a tower at each corner. Its door is towards -x. */
function fort(b: Raise, w = 110, d = 84) {
  const H = 30;
  grayed(b, GRAY, () => {
    b.put('block', 'stone', 0, 0, 0, { size: [w, H, d], seen: 0 });
    const s = b.walls(w, d);
    for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : d; s[k].bays('ashlar-great', 'stone', wide, 0, { size: [undefined, H - 0.5, undefined] }); s[k].bays('batter', 'stone', wide, 0, { seen: 5 }); parapet(s[k], wide, H); s[k].put('arrowslit-row', 'stone', 0, 17, 0.4, { size: [Math.min(70, wide * 0.7), 7, undefined] }); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) roundTower(b, (x * w) / 2, (z * d) / 2, 27, 41, { slits: 2, face: Math.atan2(x, z) });
    s.left.put('archway', 'stone', 0, 0, 2.6, { size: [18, 21, undefined], seen: 0 });
  });
  for (const x of [-1, 1]) b.from(-w / 2 - 2.9, 0, x * 2.75, Math.PI / 2).put('gate-leaf', DARK, 0, 0, 0, { size: [5.4, 13.8, undefined], shade: 1.25, seen: 4 });
}
/** The end of the bridge on the shore. The road runs past the fort. */
function shore(b: Raise) {
  ground(b, 30, 110, 320, 220); const up = b.from(0, DECK, 0);
  up.put('strip', GRASS, 30, 0, 110, { size: [319, 0.1, 219], seen: 0 }).put('strip', PAVING, 0, 0, 110, { size: [30, 0.14, 220], seen: 0 }).put('strip', LANE, 44, 0, 62, { size: [60, 0.12, 18], seen: 0 });
  // A quarter turn, so that its door looks back along the road to the bridge.
  fort(up.from(96, 0, 96, Math.PI / 2));
  for (const s of [-1, 1]) up.put('hitchrail', 'wood', s * 20, 0, 120);
  up.put('barrel', 'wood', 21, 0, 40).put('barrel', 'wood', 23.6, 0, 41).put('crates', 'wood', 27, 0, 36).put('table', 'wood', 20, 0, 52); up.from(-20, 0, 30, 0.3).put('sedan-chair', 'wood', 0, 0, 0);
}
/** Feet up to the walk of the city's wall. */
const WALK = 46;
/** The gate in the city's wall, between two tall towers. Its front looks along the bridge, towards +z. */
function gate(b: Raise, deck = DECK) {
  if (deck) ground(b, 0, -60, 420, 120); const up = b.from(0, deck, -16);
  grayed(b, GRAY, () => {
    const g = gateway(up, 0, 30, WALK + 8, { k: 1.5 }); parapet(up, g.w, WALK + 8);
    for (const s of [-1, 1]) { const x = s * (g.w / 2 + 17); roundTower(up, x, -14, 40, 84, { slits: 3, face: 0 }); curtain(up.from(0, 0, -8), (s * (Math.abs(x) + 16 + 206)) / 2, 206 - Math.abs(x) - 16, WALK, { thick: 16 }); roundTower(up, s * 190, -14, 34, 62, { slits: 2 }); }
  });
  up.put('strip', PAVING, 0, 0, -14, { size: [26, 0.14, 88], seen: 0 });
}
const FORT: Say[] = [
  { what: 'Soldiers watch from towers at the corners of a mound of close-fitted stone, five spans high. A large door plated with iron is at the end nearest the bridge.', basis: 'book', src: book(23) },
  { what: 'The Wall Guards come out of it to seal swords and search packhorses before anyone may cross.', basis: 'book', src: book(23) },
  { what: 'Across the road lie the gray houses of a village, with the water behind them. The fort stands alone here, and the map has the village too.', basis: 'book', src: book(23) },
  { what: 'A span is two paces, so the fort is thirty feet high.', basis: 'inferred', src: book(23), why: 'Five spans, at the measure this map uses throughout.' },
  { what: 'Round towers, its ground plan, and the battlements.', basis: 'guess', why: 'Only its height, its corner towers and its door are told.' },
];
export const bridge: Building = {
  id: 'far-madding-bridge', name: 'A bridge of Far Madding', place: 'far-madding', ground: [430, 4900], sign: null,
  says: [
    { what: 'The bridge is flat, as wide as the road, straight as an arrow and perhaps three quarters of a mile long. Its stone copings would stop a wagon but would hide no attacker.', basis: 'book', src: book(23) },
    { what: 'Tall towers flank the gate, which is strapped with iron. The northern one is the Caemlyn Gate.', basis: 'book', src: book(23, 35) },
    { what: 'High walls studded with towers go round the whole island.', basis: 'book', src: book(23) },
    { what: 'Three broad bridges are the only way into the city.', basis: 'book', src: [{ book: 'TGS', ch: 44 }] },
    { what: 'The other two are like this one, and have a fort too.', basis: 'inferred', src: [...book(23), { book: 'TGS', ch: 44 }], why: 'Only the northern one is described.' },
    ...FORT,
    { what: 'The other two lead to the Tear Gate and the Illian Gate.', basis: 'inferred', src: book(22, 23, 32), why: 'Three bridges, and three gates that are named.' },
    { what: 'Ninety low arches on pointed piers. Walls of forty-six feet, and towers of eighty-four at the gate.', basis: 'guess', why: 'How the bridge stands in the lake is not told, and neither are these heights.' },
  ],
  build(b) {
    const end = LONG / 2;
    b.put('strip', WATER, 0, 0, 0, { size: [420, 0.3, LONG], seen: 0 });
    for (let i = 0; i < N; i++) b.from(0, 0, -end + (i + 0.5) * (LONG / N), Math.PI / 2).put('span', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 1.04 });
    b.put('strip', STONE, 0, DECK, 0, { size: [28.6, 0.14, LONG], seen: 0, shade: GRAY * 1.2 });
    gate(b.from(0, 0, -end)); shore(b.from(0, 0, end));
  },
};
/** The gate by itself, as it stands in the town's own wall. Its front lies at the near end of a bridge. */
export const cityGate: Building = {
  id: 'far-madding-gate', name: 'A gate of Far Madding', place: 'far-madding', ground: [420, 120], sign: null,
  says: [
    { what: 'Tall towers flank the gate, which is strapped with iron. Guards stand here with a golden sword worked on the left shoulder.', basis: 'book', src: book(23) },
    { what: 'The island has the Caemlyn Gate in the north, the Tear Gate and the Illian Gate.', basis: 'book', src: book(22, 23, 32, 35) },
    { what: 'All three are built alike, with walls of forty-six feet and towers of eighty-four.', basis: 'guess', why: 'Only the Caemlyn Gate is described, and its height is not told.' },
  ],
  build(b) { gate(b.from(0, 0, 60), 0); },
};
export const bridgeFort: Building = {
  id: 'far-madding-bridge-fort', name: 'The fort at the end of the bridge', place: 'far-madding', ground: [340, 400], sign: null, says: [...FORT, { what: 'The arches of the bridge are low.', basis: 'guess', why: 'How it stands in the lake is not told.' }],
  build(b) { const at = b.from(-20, 0, -30); at.put('strip', WATER, 30, 0, -75, { size: [300, 0.3, 150], seen: 0 }); for (let i = 0; i < 3; i++) at.from(0, 0, -25 - i * 50, Math.PI / 2).put('span', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 1.04 }); at.put('strip', STONE, 0, DECK, -75, { size: [28.6, 0.14, 150], seen: 0, shade: GRAY * 1.2 }); shore(at); },
};
