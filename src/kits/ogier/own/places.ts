// What a working stedding would have besides its houses. None of it is described in the books. They do tell of wood sung
// into shape, of masons who wander off to build, of books that Ogier lose themselves in, of human guests and of tended
// trees, and all of these need a place. The mounds are those of the kit. Trees trained into roofs and roots led over water
// until they bear people are taken from real life: from the bent limes of European greens, and the bridges of the Khasi hills.
import { Biome, type HistorySource } from '../../../contracts';
import { WATER } from '../../../layers/settlements/kits';
import type { Building, Raise, Say } from '../../format';
import { HOUSE, SAYS, house, src, tree, window } from '../build';
import { BEECH, BLUE, GRASS, GRAY, LANE, ROSE, STONE, SUNG, TROD, WHITE, YELLOW } from '../stuffs';

/** One of them. Its front is at +z, where `door` feet from its middle a path comes up, and all of it lies inside `r`. */
export interface Place { id: string; r: number; door: number; /** One for so many homes, and at least one if `sure`. */ per: number; sure?: true; make(b: Raise): void }

/** Trodden ground. What lies away from the middle of a place gets a foot of its own, or it would hang over a slope. */
const yard = (b: Raise, x: number, z: number, w: number, d: number) => b.apart(x, z).put('yard', LANE, 0, 0.03, 0, { shade: TROD, size: [w, undefined, d], seen: 0 });
/** Young beeches bent together into a roof, with earth trodden hard beneath. They hold their brown leaves until spring, as hedges of beech do. */
function bower(b: Raise, wide = 1) {
  const size: [number, number, number] = [34 * wide, 8.6, 24], tone = b.between(0.95, 1.12);
  yard(b, 0, 0, 33 * wide, 23);
  b.put('bower-stems', 'trunk', 0, 0, 0, { size: [29 * wide, 15.8, 22], seen: 0 }).put('bower-leaves', GRASS, 0, 9.4, 0, { size, seen: 0, shade: tone });
}
export function bed(b: Raise, big = b.between(0.85, 1.1)) {
  const size = (w: number, h: number, d: number): [number, number, number] => [w * big, h, d * big];
  b.put('bed-soil', LANE, 0, 0, 0, { size: size(13, 1.1, 9.4), seen: 1, shade: 0.5 }).put('bed-rim', STONE, 0, 0, 0, { size: size(15, 1.5, 11), seen: 1, shade: GRAY }).put('bed-greens', BEECH, 0, 0, 0, { size: size(12, 2.8, 8.5), seen: 2, shade: b.between(0.9, 1.15) });
}

/** Under the leaves, wood is sung into chairs and bowls, or stone is worked. */
function work(b: Raise, stone: boolean) {
  house(b.from(-24, 0, -4), { wide: 0.84, windows: [-1.4, -0.62, 0.62], chimneys: [[-0.3, -0.25]] });
  const at = b.apart(35, 6, -0.12);
  bower(at);
  if (stone) for (const [x, z, k] of [[-9, -3, 1], [0, 3, 0.8], [9, -2, 1.15]] as const) at.put('stone-begun', STONE, x, 0, z, { size: [6.2 * k, 7 * k, 5 * k], turn: b.rng() * 6, seen: 1, shade: GRAY * b.between(1.05, 1.3) });
  else { for (const x of [-10, -3]) at.put('chair-growing', SUNG, x, 0, b.between(-3, 2), { turn: b.between(-0.5, 0.5), shade: 1.15, seen: 1 }); at.put('table-sung', SUNG, 7, 0, 0, { turn: b.between(-0.3, 0.3), shade: 1.2, seen: 1 }); }
  at.from(13.5, 0, 9.1, Math.PI).put('tools', SUNG, 0, 0, 0, { shade: 1.1 });
  yard(b, 8, 44, 74, 12);
}
/** A long low hill of rooms, with more windows than any house. The wings turn their clefts into the middle mound, which hides them. */
function books(b: Raise) {
  const w = 0.96, h = 0.84;
  for (const s of [-1, 1]) {
    const turn = s * (Math.PI / 2), f = b.apart(s * 62, -12, turn);
    f.put('earth-house', GRASS, 0, 0, 0, { size: [HOUSE.rx * 2 * w, HOUSE.h * h, HOUSE.out * 2 * w], seen: 0 }).put('grass-house', GRASS, 0, 0, 0, { size: [HOUSE.rx * 2 * w, HOUSE.h * h, HOUSE.out * 2 * w], seen: 2, shade: 1.1 }).put('flowers-house-2', s < 0 ? BLUE : ROSE, 0, 0, 0, { size: [HOUSE.rx * 2 * w, HOUSE.h * h, HOUSE.out * 2 * w], seen: 5 });
    for (const a of [0.15, 0.7, 1.25]) window(f, turn + s * a, w, h, 1.15);
  }
  house(b, { wide: 1.25, high: 1.1, windows: [-1, -0.55, 0.55, 1], chimneys: [], dyes: [WHITE, YELLOW, BLUE] });
  yard(b, 0, 66, 84, 20);
  for (const s of [-1, 1]) { const at = b.apart(s * 30, 65); at.put('table-sung', SUNG, 0, 0, 0, { shade: 1.2, seen: 1 }); for (const k of [-1, 1]) at.put('bench-sung', SUNG, 0, 0, k * 5.6, { turn: k > 0 ? Math.PI : 0, shade: 1.15 }); }
}
/** Three small mounds round a yard, with doors and steps that people can use. */
function lodge(b: Raise) {
  for (const [x, z, t] of [[0, -42, 0], [-47, 8, -1.25], [47, 8, 1.25]] as const) house(b.apart(x, z, t), { wide: 0.66, high: 0.74, windows: [-1.25, 1.25], chimneys: [[-0.3, -0.2]] });
  yard(b, 0, 12, 34, 64);
  for (const s of [-1, 1]) b.put('bench', SUNG, s * 13, 0, 31, { turn: -s * 1.4, shade: 1.15 });
  b.put('table', SUNG, 0, 0, 14, { shade: 1.15 });
  b.apart(0, 42).put('hitchrail', SUNG, -11, 0, 0, { shade: 1.05 }).put('trough', STONE, 11, 0, 0, { shade: GRAY * 1.1 });
}
/** Fruit trees in rings, with a way in from the path. */
function orchard(b: Raise) {
  for (const [r, n, open] of [[31, 6, 0.7], [58, 12, 0.94]] as const) { const from = b.rng(); for (let i = 0; i < n; i++) { const a = ((i + from) / n) * 2 * Math.PI, d = r + b.between(-3, 3); if (Math.cos(a) < open) b.apart(Math.sin(a) * d, Math.cos(a) * d).tree(0, 0, b.between(20, 27), { kind: 'fruit' }); } }
  yard(b, 0, 35, 8, 50);
  yard(b, 0, 0, 24, 24).put('table-sung', SUNG, 0, 0, 0, { turn: b.rng() * 3, shade: 1.2, seen: 1 });
  for (const s of [-1, 1]) b.put('bench-sung', SUNG, s * 9, 0, 0, { turn: s * 1.57, shade: 1.15 });
}
/** A still pond between two trees, with a bridge of their roots, and beds of herbs beyond it. */
function pond(b: Raise) {
  b.put('wild-pond-sand', `road|${Biome.Beach}`, 0, 0, 0, { seen: 0, shade: 1.06 }).put('wild-pond', WATER, 0, 0, 0, { seen: 0 });
  b.put('bridge-grown', 'trunk', 0, 0, 0, { seen: 0, shade: 1.05 });
  yard(b, 0, -36, 40, 18).put('bench-sung', SUNG, 0, 0, -7, { shade: 1.2 });
  for (const s of [-1, 1]) { bed(b.apart(s * 27, -37, s * 0.3)); tree(b.apart(s * 12, s * 31), 0, 0, b.between(53, 62), 'paperbark'); }
}
/** A house with a smaller one grown on to it, for a son or for a grandmother. */
function pair(b: Raise) {
  house(b.from(-20, 0, 0), { windows: [-2.3, -1.3, -0.62, 0.62], chimneys: [[-0.3, -0.2]] });
  house(b.apart(38, 6, 0.3), { wide: 0.66, high: 0.82, windows: [1, 2.2], chimneys: [[0.2, -0.2]] });
  yard(b, 6, 47, 60, 10);
}
/** A house whose people eat out of doors, under leaves. */
function table(b: Raise) {
  house(b.from(-24, 0, -4), { wide: 0.88, windows: [-2, -0.62, 0.62], chimneys: [[0.25, -0.3]] });
  const at = b.apart(35, 6, -0.12);
  bower(at);
  at.put('table-sung', SUNG, 0, 0, 0, { shade: 1.2, seen: 1 }); for (const k of [-1, 1]) at.put('bench-sung', SUNG, 0, 0, k * 5.8, { turn: k > 0 ? Math.PI : 0, shade: 1.15 });
  bed(b.apart(36, -24)); yard(b, 8, 44, 74, 12);
}
export const PLACES: readonly Place[] = [
  { id: 'books', r: 111, door: 74, per: 900, sure: true, make: books },
  { id: 'lodge', r: 80, door: 46, per: 700, sure: true, make: lodge },
  { id: 'orchard', r: 78, door: 58, per: 90, sure: true, make: orchard },
  { id: 'sung', r: 76, door: 48, per: 450, sure: true, make: (b) => work(b, false) },
  { id: 'stone', r: 76, door: 48, per: 260, sure: true, make: (b) => work(b, true) },
  { id: 'pair', r: 76, door: 48, per: 12, make: pair },
  { id: 'table', r: 76, door: 48, per: 14, make: table },
  { id: 'pond', r: 60, door: 26, per: 260, sure: true, make: pond },
];

const ROOTS: HistorySource = { work: 'Living bridges using aerial roots of ficus elastica: an interdisciplinary perspective', author: 'F. Ludwig, W. Middleton, F. Gallenmüller, P. Rogers, T. Speck', url: 'https://www.nature.com/articles/s41598-019-48652-w', note: 'Scientific Reports 9, 2019. How the Khasi and Jaintia peoples of Meghalaya grow footbridges.' };
const MOUND: readonly Say[] = [SAYS.mound, SAYS.frames, SAYS.steps, SAYS.glass, SAYS.door, SAYS.bank];
const BOWER: Say = { what: 'Young beeches bend together overhead into a roof, and keep their brown leaves until spring.', basis: 'guess', why: 'The books tell of wood sung into chairs and doors. A roof would be no harder.' };
const shown = (id: string, name: string, ground: readonly [number, number], says: readonly Say[], make: (b: Raise) => void): Building => ({ id, name, place: 'stedding-tsofu', ground, sign: null, says, build: make });
export const range: readonly Building[] = [
  shown('ogier-singers-work', 'Where a Treesinger works', [170, 140], [{ what: 'A Treesinger can sing wood into any shape, all in one piece and without the mark of a tool, and the tree takes no harm. Few are left who can.', basis: 'book', src: [...src('TGH', 15), ...src('TGH', 35)] }, { what: 'Two chairs still grow here, rooted in the ground and with twigs on their backs.', basis: 'guess', why: 'No book tells where the singing is done, or what wood looks like halfway.' }, BOWER, ...MOUND], (b) => work(b, false)),
  shown('ogier-masons-work', 'Mason’s yard', [170, 140], [{ what: 'The world knows Ogier as masons, though they say themselves that they only learned it in the Exile.', basis: 'book', src: src('EotW', 36) }, { what: 'Blocks of stone wait under the leaves, rough on one side and already flowing like water on the other.', basis: 'guess', why: 'The great work was done in the cities of humankind. That masons also keep a yard at home is invented.' }, BOWER, ...MOUND], (b) => work(b, true)),
  shown('ogier-book-house', 'House of books', [240, 180], [{ what: 'Three mounds grown into one, with a window for every reader and tables before the door.', basis: 'guess', why: 'Rand first meets Loial in the library of an inn (EotW 36). Someone who reads like that learned it somewhere.' }, ...MOUND], books),
  shown('ogier-guest-lodge', 'Lodge for human guests', [180, 170], [{ what: 'Three low mounds look on to one yard, where horses can be tied and the table is of a height for people.', basis: 'guess', why: 'Tsofu has a house for human guests, but the chairs in it still lift a man’s heels off the floor (TGH 35). Traders who come for sung wood might be glad of something lower.' }, ...MOUND], lodge),
  shown('ogier-orchard', 'Orchard in two rings', [170, 170], [{ what: 'Fruit trees grow in two rings round a table, with a gap in both where the path comes in.', basis: 'guess', why: 'Nothing is told of what the Ogier grow to eat.' }], orchard),
  shown('ogier-grown-bridge', 'Bridge of living roots', [120, 120], [{ what: 'From a tree on either bank the roots have been led across the water, until they grew together and could carry people.', basis: 'history', read: [ROOTS], why: 'No book tells of one in a stedding. In the hills of Meghalaya the Khasi grow such bridges from fig trees, and it takes them decades. Ogier have the time.' }, { what: 'Beds of herbs in rings of stone, and a bench to look at the water from.', basis: 'guess', why: 'They call the tending of trees their true work (EotW 36), and a garden is not far from that.' }], pond),
  shown('ogier-two-mounds', 'Two mounds side by side', [170, 130], [{ what: 'Beside a house of the usual size a smaller one has its own door and its own chimney.', basis: 'guess', why: 'Ogier live for centuries, and a grown child or a grandmother has to live somewhere.' }, ...MOUND], pair),
  shown('ogier-table-out-of-doors', 'Table under the leaves', [170, 140], [{ what: 'This household eats out of doors when it can, next to its bed of herbs.', basis: 'guess', why: 'The people of a stedding are seen strolling and making music among the trees. Supper would follow them outside.' }, BOWER, ...MOUND], table),
];
