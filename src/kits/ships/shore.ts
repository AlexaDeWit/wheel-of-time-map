// What sails the rivers and the coasts of the Westlands, and the boats that crowd a harbour.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { BROWN, CANVAS, FLAX, GRAY, OAK, PAINT, PINE, SEA, TARRED, afloat, water } from './afloat';

const CANE: Mat = `roof|${Biome.Beach}`, GRAIN: Mat = `sail|${Biome.Beach}`, FRUIT: Mat = `leaf|${Biome.Farmland}`, SILVER: Mat = `metal|${Biome.Ice}`, NET: Mat = `sail|${Biome.Rock}`, REEDS: Mat = `leaf|${Biome.Steppe}`, WHITE: Mat = `sail|${Biome.Snow}`;
const OURS: Say = { what: 'Woods, paint, and how the ropes run.', basis: 'guess', why: 'The books leave these out.' };
const RIVER: Say = { what: 'River boats carry triangular sails on long slanted booms, and long sweeps for when the wind fails. They steer with a tiller.', basis: 'book', src: [{ book: 'TDR', ch: 32 }, { book: 'TDR', ch: 36 }] };
/** One trader's boat, full of whatever sells. */
export function bumboat(b: Raise, x: number, z: number, turn: number) {
  const at = afloat(b, 'bumboat', x, z, turn, { wood: b.pick([BROWN, OAK, GRAY, PINE, 'wood']), shade: b.between(0.85, 1.2), oars: true }), y = 0.75;
  if (b.rng() < 0.6) at.put('boat-awning', b.pick([PAINT.red, PAINT.blue, PAINT.green, WHITE, GRAIN]), -1, y, 0, { size: [7.4, undefined, 6.6], seen: 2 });
  for (const [u, v] of [[-3.4, -1.4], [-0.4, 1.3], [2.6, -1], [4.6, 1.2]]) { const k = b.rng(); if (k < 0.3) at.put('baskets', CANE, u, y, v, { size: [6, 1.6, 3], turn: 0.2, seen: 1.5 }).put('fruit', FRUIT, u, y + 0.9, v, { size: [5, 2.1, 3.6], seen: 1.5, shade: 1.2 }); else if (k < 0.55) at.put('barrel', 'wood', u, y, v, { size: [1.9, 2.6, 1.9] }); else if (k < 0.8) at.put('sacks', GRAIN, u, y, v, { size: [5, 2.5, 3], seen: 1.5 }); else at.put('baskets', CANE, u, y, v, { size: [6, 1.6, 3], seen: 1.5 }).put('fish', SILVER, u, y, v, { size: [6, 1.6, 3], seen: 1.5 }); }
}
/** A fishing boat at work, with its nets out on poles. */
export function fishing(b: Raise, x: number, z: number, turn: number, wood: Mat) {
  const at = afloat(b, 'fisher', x, z, turn, { wood, shade: 1.05 });
  at.put('poles-out', PINE, 1.5, 0.7, 0, { seen: 2 }).put('net-out', NET, 1.5, 0.2, 0, { seen: 2, shade: 1.1 }).put('baskets', CANE, -5.5, 0.7, 0, { size: [5.9, 1.5, 3], turn: 1.57, seen: 1.5 }).put('fish', SILVER, -5.5, 0.7, 0, { size: [5.9, 1.5, 3], turn: 1.57, seen: 1.5 });
}
export const shore: Building[] = [
  {
    id: 'spray', name: 'Spray, Bayle Domon’s ship', place: null, ground: [140, 100], sign: null,
    says: [
      { what: 'This river trader also sails the coast. She is eighty feet long, broad for her length, and has two masts. The top of a mast is fifty feet above the water.', basis: 'book', src: [{ book: 'TGH', ch: 9 }, { book: 'EotW', ch: 24 }] },
      { what: 'Triangular sails on booms, a tiller, and a shallow draft that takes her where large ships cannot follow.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 43 }] },
      { what: 'The captain’s cabin takes the whole width of the stern, and the bow is raised.', basis: 'book', src: [{ book: 'EotW', ch: 20 }, { book: 'EotW', ch: 24 }] },
      { what: 'A row of windows in the stern, and the step in the deck above the cabin.', basis: 'guess', why: 'The cabin lies down a short ladder. No window or raised deck is told of.' }, OURS,
    ],
    build(b) { water(b, 130, 90); afloat(b, 'spray', 0, 0, 0, { wood: BROWN, band: PAINT.green, sails: 'set', cloth: FLAX }); },
  },
  {
    id: 'river-runner', name: 'A slim river runner', place: null, ground: [160, 100], sign: null,
    says: [
      { what: 'From the river off Aringill, Mat sees such a ship run north, long and narrow as a splinter, with a sharp bow and two triangular sails. Ahead of her is a wide one with a bluff bow and square sails.', basis: 'book', src: [{ book: 'TDR', ch: 40 }] },
      RIVER, { what: 'She is ninety feet long.', basis: 'guess', why: 'No measure is given.' }, OURS,
    ],
    build(b) { water(b, 150, 90); afloat(b, 'runner', -4, 0, 0, { wood: GRAY, shade: 1.05, band: PAINT.white, sails: 'set', cloth: CANVAS }); },
  },
  {
    id: 'round-river-trader', name: 'The Darter of Jurene', place: null, ground: [130, 100], sign: null,
    says: [
      { what: 'She is no darter but for her name. She has double the width of the Blue Crane, the last ship the three women took, and her bow is as round as her captain.', basis: 'book', src: [{ book: 'TDR', ch: 39 }] },
      { what: 'One square sail hangs from her one mast.', basis: 'inferred', src: [{ book: 'TDR', ch: 40 }, { book: 'TDR', ch: 33 }, { book: 'LoC', ch: 5 }], why: 'Wide ships with bluff bows carry square sails on the rivers, and many have one mast or two. Hers is not described.' },
      { what: 'She measures seventy feet from end to end.', basis: 'guess', why: 'No measure is given.' }, OURS,
    ],
    build(b) { water(b, 120, 90); afloat(b, 'tub', 0, 0, 0, { wood: OAK, shade: 0.95, band: PAINT.blue, sails: 'set', cloth: FLAX }); },
  },
  {
    id: 'shorebound-three-master', name: 'A three-master of the coast', place: null, ground: [200, 130], sign: null,
    says: [
      { what: 'A ship bound for Illian’s breakwater has three masts and something like a high rig, with every large sail square. She is squat, and wallows through the swells in fountains of spray.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] },
      { what: 'That is how a Wavemistress of the Sea Folk sees her. Most other craft there are small, with triangular sails.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] },
      { what: 'She is a hundred and thirty feet long, with raised decks at both ends.', basis: 'guess', why: 'No measure is given.' }, OURS,
    ],
    build(b) { water(b, 190, 120); afloat(b, 'squat', 0, 0, 0, { wood: TARRED, shade: 1.9, band: PAINT.white, sails: 'set', cloth: FLAX }); },
  },
  {
    id: 'so-habor-barge', name: 'A grain barge of So Habor', place: null, ground: [140, 90], sign: null,
    says: [
      { what: 'The barge is broad, with a bluff bow and no place for a mast. Men move her with sweeps.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
      { what: 'Grain is covered for the journey, whatever the sign of the Golden Barge shows.', basis: 'book', src: [{ book: 'CoT', ch: 26 }] },
      { what: 'She is eighty-five feet long, with four sweeps on a side, and carries the grain in sacks.', basis: 'guess', why: 'The book counts none of it.' }, OURS,
    ],
    build(b) {
      water(b, 130, 80); const at = afloat(b, 'barge', 0, 0, 0, { wood: BROWN, shade: 0.9, oars: true }); for (let i = 0; i < 22; i++) at.put('sacks', GRAIN, -24 + (i % 11) * 5, 0.9, i < 11 ? -5 : 5, { size: [6.6, 3.4, 5], turn: b.between(-0.2, 0.2), shade: b.between(0.85, 1.1) });
      for (const x of [-16, 0, 16]) at.put('box', FLAX, x, 3.6, 0, { size: [15.6, 0.7, 17], seen: 2, shade: 0.9 });
    },
  },
  {
    id: 'ebou-dar-harbour-boats', name: 'Harbour boats of Ebou Dar', place: 'ebou-dar', ground: [200, 130], sign: null,
    says: [
      { what: 'Small boats without a mast take people out to the ships. Each has a high sharp peak forward and a low flat house aft, and from one to three pairs of oars.', basis: 'book', src: [{ book: 'ACoS', ch: 13 }] },
      { what: 'The house has no windows. Carved scrollwork pierces its walls under the ceiling.', basis: 'book', src: [{ book: 'ACoS', ch: 13 }] },
      { what: 'Another is long and narrow, with some twenty oars to a side.', basis: 'book', src: [{ book: 'ACoS', ch: 13 }] },
      { what: 'Every length, and the paint on the houses.', basis: 'guess', why: 'The book gives no measure.' },
    ],
    build(b) {
      water(b, 190, 120); afloat(b, 'many', -8, -28, 0.06, { wood: TARRED, shade: 2, band: PAINT.teal, oars: true });
      for (const [x, z, t, m, o] of [[-52, 18, 0.2, OAK, true], [-6, 12, -0.15, BROWN, true], [42, 20, 0.5, PINE, true], [20, 42, 2.9, GRAY, true], [-34, 44, 0.02, 'wood', false]] as const) afloat(b, 'peaked', x, z, t, { wood: m, shade: 1.1, oars: o });
    },
  },
  {
    id: 'illian-fishing-boats', name: 'Fishing boats of Illian', place: 'illian-city', ground: [220, 150], sign: null,
    says: [
      { what: 'Small fishing boats work along the edge of the marsh in Illian’s harbour. Two or three men drag nets on long poles that swing out from both sides.', basis: 'book', src: [{ book: 'TDR', ch: 41 }, { book: 'KoD', ch: 22 }] },
      { what: 'Long-legged birds wade in the tall marsh grass: small white cranes, larger blue ones, and crested birds in red and rose.', basis: 'book', src: [{ book: 'TDR', ch: 41 }] },
      { what: 'The boats are twenty-five feet long and sharp at both ends. The men are not shown.', basis: 'guess', why: 'The book says small, and no more.' },
    ],
    build(b) {
      water(b, 210, 140); reeds(b, 210, [-70, -30], 30);
      for (const [x, z, t, m] of [[-58, 8, 0.1, BROWN], [14, -2, -0.08, GRAY], [70, 26, 0.16, OAK]] as const) fishing(b, x, z, t, m);
      waders(b, [[-80, -26], [-76, -29], [-30, -27], [8, -28], [11, -31], [44, -27], [88, -26]]);
    },
  },
  {
    id: 'illian-bumboats', name: 'Bumboats round a skimmer', place: 'illian-city', ground: [330, 210], sign: null,
    says: [
      { what: 'Ships of the Sea Folk lie at anchor off Illian as far as one can see, and boats rowed out from the city crowd round them. They are so cluttered with goods that they look like a fair.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] },
      { what: 'They sell everything from dried fruit, beef and mutton to nails, blades, trinkets and gems of glass.', basis: 'book', src: [{ book: 'KoD', ch: 22 }] },
      { what: 'That this ship is a skimmer, her rolled sails, the awnings and the number of boats.', basis: 'guess', why: 'All four kinds of ship lie there, and any would do.' },
    ],
    build(b) {
      water(b, 320, 200); const s = afloat(b, 'skimmer', -6, -14, 0, { wood: BROWN, band: PAINT.teal }); for (const x of [-30, 34]) s.put('rope-ladder', FLAX, x, 0.3, x > 0 ? 20.4 : 20.9, { size: [undefined, 13, undefined], seen: 2 });
      for (const [x, z, t] of [[-62, 20, 0.1], [-34, 18, 0.05], [-4, 21, -0.06], [26, 19, 0.02], [58, 24, 2.9], [-48, 44, 0.5], [-14, 42, 2.7], [18, 46, 0.3], [50, 52, -0.4], [-20, -48, 0.08], [20, -50, 3.1], [-96, 52, 0.7], [92, 62, 2.4]] as const) bumboat(b, x, z, t);
    },
  },
];
/** Tall marsh grass over a strip of water, from z to z. */
export function reeds(b: Raise, w: number, [z0, z1]: readonly [number, number], count: number, y = 0, skip: (x: number, z: number) => boolean = () => false) {
  const rows = Math.max(1, Math.round((z1 - z0) / 19)), cols = Math.max(1, Math.round(count / rows));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = ((i + 0.5) / cols - 0.5) * w + b.between(-4, 4), z = z0 + ((j + 0.5) / rows) * (z1 - z0) + b.between(-4, 4), k = b.between(0.85, 1.3), t = b.rng() * 6.28, h = b.between(4.6, 7.6), shade = b.between(0.85, 1.15); if (Math.abs(x) < w / 2 - 6 && !skip(x, z)) b.put('wild-reeds', b.rng() < 0.3 ? `leaf|${Biome.Grassland}` : REEDS, x, y, z, { size: [24 * k, h, 24 * k], turn: t, seen: 3, shade }); }
}
/** Cranes white and blue, and a red one now and then. */
export const waders = (b: Raise, at: readonly (readonly [number, number])[], y = SEA) => { for (const [x, z] of at) b.put('beast-wader', b.pick([WHITE, WHITE, PAINT.blue, PAINT.red]), x, y, z, { turn: b.rng() * 6.28, seen: 2, size: [3.4 * 1.15, 4.8, 0.9] }); };
