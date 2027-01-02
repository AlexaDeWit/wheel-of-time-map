// Where the kits' named buildings (src/kits) stand in the towns of the Westlands. Which quarter, street or hill, and what
// stands beside what, is from the novels where they tell it: the chapters are in research/structures under `where`. The
// exact spot is always ours, and so is everything about a building that has no line here: it gets a street by chance.
// Large ones take their ground before the streets are laid (plots.ts), the others a plot with its front on a street.
import type { Place } from '../../contracts';
import { allKits } from '../../kits/found';
import type { Building } from '../../kits/format';
import type { P2 } from './basics';
import type { Mark } from './kits';
import { hashText, seeded } from './random';

/** `at`: in shares of the town's radius, x east and z south. `by`: on the waterside, on the chief market, near `at`, or next to another named building. */
export interface Address { at?: P2; by?: 'water' | 'market' | (string & {}); /** In radians. Without it the front is towards the middle. */ turn?: number; /** The town's plain building that it stands for. */ instead?: Mark; /** How many there are of it. */ times?: number; /** Or where each of the others stands. */ also?: readonly P2[]; /** Feet of level foundation. */ up?: number; /** Before the streets, though it is small, or the other way round. */ seat?: boolean }

/** So many of a building, spread over a city as the seeds are in a sunflower. `which` of `kinds` there are, in turn. */
const sown = (many: number, kinds: number, which: number): readonly P2[] => Array.from({ length: many }, (_, i): P2 => { const k = i * kinds + which, r = 0.17 + 0.62 * Math.sqrt((k + 0.5) / (many * kinds)), a = k * 2.39996 + 0.4; return [r * Math.cos(a), r * Math.sin(a)]; });
/** The Topless Towers of Cairhien mark the points of a grid, each on a hill of its own: world/hills.json has those. In shares of 12,500 feet. */
const TOWERS = [-0.63, -0.21, 0.21, 0.63].flatMap((z) => [-0.63, -0.21, 0.21, 0.63].map((x): P2 => [x, z]));

export const ADDRESS: Record<string, Address> = {
  // Caemlyn. Its palace was modelled with north to the front.
  // Its front gate looks over the plaza where the great streets end.
  'royal-palace-caemlyn': { at: [0, -0.00378], turn: Math.PI, instead: 'palace' }, 'queens-blessing': { at: [-0.45, -0.3], seat: false }, 'crown-and-lion': { at: [0.52, 0.1] }, 'crown-of-roses': { at: [-0.3, -0.36], seat: false },
  'dusty-wheel': { at: [-0.3, 0.42] }, 'hoop-and-arrow': { at: [-0.2, 0.5] }, 'culains-hound': { at: [-0.78, 0.06] }, 'seven-striped-lass': { at: [-0.6, 0.15] }, 'dead-mans-breath': { at: [-0.7, 0.3] }, 'two-apples': { at: [-0.72, -0.14] }, 'silver-swan': { at: [0.34, 0.25], seat: false },
  'red-bull': { at: [0.55, -0.1] }, 'caemlyn-waygate-cellar': { at: [0.206, -0.298], seat: false }, 'lady-shiaines-house': { at: [0.5, -0.32] }, 'caemlyn-road-market': { at: [-0.8, -0.72] },
  // Cairhien: the palace on the hill in the middle, the Foregate outside three walls.
  'sun-palace': { at: [0, 0], turn: 0, instead: 'sun-palace' }, 'barthanes-manor': { at: [0.3, -0.3], turn: 0 }, 'the-long-man': { at: [0.05, 0.14] }, 'topless-towers': { at: TOWERS[0], also: TOWERS.slice(1), turn: 0, instead: 'square-towers' }, 'arilyns-palace': { turn: 0 }, 'cairhien-royal-library': { turn: 0 },
  'bunch-of-grapes': { at: [0.925, 0.032], turn: 0.3, seat: true }, 'foregate-hall': { at: [0.93, -0.09], turn: 1.4, also: [[-0.05, -0.95], [0.09, 0.94], [0.93, 0.36], [-0.5, 0.93]], seat: true },
  'foregate-house': { at: [0.99, 0.075], turn: -0.5, also: [[0.96, -0.2], [0.94, -0.52], [0.93, 0.56], [0.99, -0.03], [0.04, -1], [0.33, -0.94], [-0.36, -0.95], [0.02, 0.985], [-0.24, 0.94], [0.42, 0.95], [-0.62, 0.94]], seat: true }, 'illuminators-house-cairhien': { at: [1.3, 0.05] },
  // Tear: the Star between the weaver and the smith, the potter beside Mother Guenna, both in the Maule by the docks.
  'star-inn': { at: [0.1, 0.6] }, 'tear-weavers-shop': { by: 'star-inn' }, 'ajalas-smithy': { by: 'star-inn' }, 'mother-guennas-house': { by: 'water' }, 'tear-potter': { by: 'mother-guennas-house' }, 'three-moons': { by: 'the-dragon-tear' }, 'golden-cup': { at: [-0.2, 0.8] }, 'white-crescent': { at: [0.1, -0.88] },
  'tear-palace': { at: [0.25, -0.2], times: 3 },
  // Illian: the palace and the Council's hall face each other across the Square of Tammaz in its heart.
  'square-of-tammaz': { at: [0, 0], turn: 0, instead: 'palace' }, 'easing-the-badger': { by: 'water' }, 'silver-dolphin': { by: 'water' },
  // Ebou Dar: the palace fills a side of the Mol Hara, and the Wandering Woman looks at it across the square. The Chelsaine Palace is on the left street
  // after the bridge, not far from the Three Towers Gate (ACoS 14, 17), and the Silver Circuit close by the Moldine Gate (ACoS 14). charts.ts turns the plan by 0.61.
  'tarasin-palace': { at: [0.02661, 0.0186], turn: 2.1808, instead: 'palace' }, 'wandering-woman': { at: [-0.01609, -0.01124], turn: -0.9608, seat: true }, 'stranded-goose': { at: [0.258, 0.126] }, 'chelsaine-palace': { at: [-0.541, -0.242] }, 'oarsmans-pride': { by: 'water', seat: false }, 'rose-of-the-eldar': { by: 'water' }, 'silver-circuit': { at: [-0.797, 0.285], turn: 0.61 },
  ...Object.fromEntries(['ebou-dar-great-house', 'ebou-dar-columned-palace', 'ebou-dar-spired-palace'].map((id, i) => { const [at, ...also] = sown(12, 3, i); return [id, { at, also }]; })),
  'circuit-of-heaven': { at: [0.674, -0.5214], turn: 0.61 }, 'circuit-of-the-sun': { at: [-0.744, -0.8114], turn: 2.1808 },
  // Bandar Eban, from the rich quarter down to the docks.
  'bandar-eban-palace': { at: [0, -0.2], instead: 'palace' }, 'chadmar-mansion': { at: [0.1, -0.55] }, 'winds-favor': { at: [0.05, 0.15] }, 'gulls-feast': { by: 'water' },
  // Chachin and Canluum.
  'aesdaishar-palace': { at: [0, 0], turn: 0, instead: 'palace' }, 'evening-star': { at: [0.3, 0.3] }, 'chachin-bank': { at: [0.22, 0.2] }, 'ruffled-goose': { at: [-0.5, 0.35] }, 'blind-pig': { by: 'ruffled-goose' }, 'silver-penny': { by: 'blind-pig' }, 'blue-rose': { at: [0.05, -0.8] },
  // Maradon.
  'cordamora-palace': { at: [0, 0], instead: 'keep' }, 'torkumens-house': { at: [0.1, -0.75] }, 'maradon-council-hall': { at: [-0.1, -0.65] }, 'maradon-avenue': { at: [0.6, 0] }, 'maradon-hill-fort': { at: [0, -1.25] },
  'royal-palace-fal-moran': { at: [0, 0], turn: 0, instead: 'keep' },
  'fal-dara-keep': { at: [0, 0], turn: 0, instead: 'keep' }, 'heeth-tower': { at: [0, 0], instead: 'keep' }, 'silverwall-keeps': { at: [0, 0], instead: 'keep' }, 'shol-arbela-bell-tower': { times: 9, instead: 'bells' },
  // Tar Valon: what belongs to sailors and grain near Southharbor (TDR 30 to 32). Its own plan puts all of them on lanes. The other sides are guesses.
  'woman-of-tanchico': { at: [0.03, 0.72] }, 'tremalking-splice': { at: [0.06, 0.74] }, 'great-fish-market': { at: [0.14, 0.56], seat: false },
  'blue-cat': { at: [0.1, -0.2], seat: false }, 'golden-birds-bank': { at: [0.13, 0.05] }, 'kandori-guild-hall': { at: [-0.1, 0.12], seat: false }, 'upriver-run': { at: [-0.05, -0.62] },
  // Far Madding: the Hall in the middle, the Heights over the water.
  'hall-of-the-counsels': { at: [0, 0], turn: 0, instead: 'keep' }, 'einion-avharin-statue': { at: [0, -0.6], turn: 0 }, 'golden-wheel': { at: [0.08, -0.55] },
  // Savion stands 4,500 feet inside the Tear Gate, turned so that her left hand points at it. The Counsel's Head looks over the third market.
  'savion-amhara-statue': { at: [0.319, 0.354], turn: 0.06, seat: true }, 'counsels-head': { at: [-0.3332, 0.3994] }, 'heart-of-the-plain': { at: [0.42, -0.62] }, // two miles on foot from there (WH 32)
  'great-palace-far-madding': { at: [1.0057, 0.0744], also: [[1.0072, -0.0493]] }, 'small-palace-far-madding': { at: [1.0075, 0.0417], also: [[1.0083, -0.0165], [1.0051, -0.0820], [1.0027, 0.1070]], seat: true }, 'zerams-boot-shop': { at: [-0.58, 0.64], seat: false }, 'three-ladies-of-maredo': { by: 'heart-of-the-plain' }, 'barsalla-palace': { at: [1.0083, 0.0126] },
  // Most are on the great streets, three of them on the Street of Joy.
  'far-madding-watchstand': { at: [0.1, 0.11], also: [[0.17, 0.19], [0.24, 0.265], [0.47, 0.52], [0.56, 0.62], [0, -0.2], [0, -0.4], [0, -0.8], [-0.2, 0.222], [-0.5, 0.555], [0.5, 0.05], [-0.5, -0.1], [-0.3, -0.45]] },
  // Tanchico, west to east: the Calpene, the Maseta, the Verana. The hill of the palace is in the easternmost.
  'panarchs-palace': { at: [0.68, 0.18], instead: 'palace' }, 'carridins-palace-tanchico': { at: [0.82, 0.05] }, 'liandrins-house-tanchico': { at: [0.55, 0.05] }, 'garden-of-silver-breezes': { at: [-0.5, 0.05] }, 'three-plum-court': { at: [-0.5, 0.2] },
  'fortress-of-the-light': { at: [0, 0], instead: 'keep' }, 'seranda-palace': { at: [0.9, -0.95] }, 'amadician-merchant-house': { seat: true },
  'jehannah-palace': { at: [0, -0.15], instead: 'square-towers' }, 'telabins-palace': { at: [0, -0.3], instead: 'square-towers' }, 'ghealdan-farm': { at: [1.25, 0.2] },
  'mayene-palace': { by: 'water', instead: 'palace' }, 'mayene-oil-works': { by: 'water' },
  'malden-fortress': { at: [0, -0.6], instead: 'keep' }, 'so-habor-warehouse': { by: 'water' }, 'damane-house-falme': { at: [0.3, 0.1] }, 'turaks-house': { at: [0.35, 0] }, 'three-plum-blossoms': { by: 'water' }, 'falme-merchants-inn': { at: [0.75, 0] }, 'parley-pavilion-falme': { at: [1.15, 0.1], seat: true },
  'mardecin-cutler': { by: 'macuras-shop' }, 'tipsy-gelding': { at: [-0.6, -0.45] }, 'stag-and-lion': { at: [0.1, -0.3], seat: false }, 'dancing-cartman': { at: [0.85, 0] }, 'taren-ferry-inn': { by: 'water' }, 'waylands-forge': { by: 'water' },
  // Whitebridge: the inn is on the square where the bridge comes down, and so are the houses of merchants (EotW 26).
  'wayfarers-rest': { at: [0.2, 0.1], by: 'market' }, 'whitebridge-merchant-house': { at: [0.28, -0.18], by: 'market' },
  'bryne-manor': { at: [1.15, 0.5] }, 'vandene-adeleas-cottage': { at: [1.15, 0.2], seat: true }, 'golden-stag': { at: [-0.5, 0] }, 'river-gate': { at: [0.5, 0] },
};

/** Buildings that no town shows yet, and why. */
export const LEFT_OUT: Record<string, readonly string[]> = {
  'is a corner of the wall that the town draws itself': ['cairhien-walls'],
  'is laid out with the harbour: see works.ts': ['tear-docks', 'tear-shipyards', 'illian-shipyards', 'illian-breakwater', 'illian-fishing-boats', 'illian-bumboats', 'bandar-eban-docks', 'falme-docks', 'watchers-towers', 'medo-docks', 'mayene-shipyard', 'cairhien-docks', 'tanchico-ring-fort', 'taren-ferry-landing', 'carysford-bridge', 'far-madding-bridge'],
  'is part of the bridges of Far Madding': ['far-madding-bridge-fort'],
  'belongs on or over the water': ['causeway-northern-star',
    'illian-canal-bridge', 'bridge-of-flowers'],
  'is part of the Square of Tammaz': ['illian-kings-palace', 'illian-council-hall'],
  'stands in a world that might have been': ['portal-stone-hollow'],
  'is laid out by hand with its village or farm': ['goose-and-pipe', 'white-boar', 'aybara-farm', 'aybara-graves', 'al-seen-farm', 'whitecloak-camp-watch-hill',
    'little-tower', 'salidar-old-inn', 'salidar-kitchens', 'salidar-wash-yard', 'salidar-stable', 'nynaeves-house-salidar', 'logains-house-salidar'],
  'is laid out by hand with the White Tower, its grounds, the Grove and the squares': ['white-tower', 'white-tower-holed', 'tower-library', 'tower-north-gate', 'tower-practice-yard', 'tower-palace-works', 'tower-water-garden', 'tower-spring-garden', 'tower-west-stable', 'tower-barracks', 'grove-waygate', 'tar-valon-squares', 'tar-valon-snail-house', 'tar-valon-scallop-hall', 'tar-valon-wind-cliff', 'tar-valon-breakers'],
  'is drawn by the town itself': ['tar-valon-gate', 'tar-valon-bridge', 'northharbor', 'southharbor', 'harbor-granary', 'panarchs-circle', 'far-madding-countinghouses', 'seven-towers-broken', 'bowl-house', 'golden-crown-of-heaven', 'mol-hara', 'ebou-dar-shop-bridge', 'ebou-dar-harbour-boats', 'kins-farm', 'bowl-of-the-winds', 'redstone-doorway', 'red-crystal-chair', 'gray-rings', 'access-keys', 'dumais-wells-ring', 'dumais-wells-camp',
    'merrilor-pavilion', 'merrilor-palisade', 'merrilor-command-post', 'rebel-hall', 'rebel-study', 'rebel-quarter', 'rebel-stockade', 'rebel-snow-tents', 'frozen-lake-pavilion', 'salidar-army',
    'mountain-huts', 'winged-guards-lines', 'perrins-tent', 'wise-ones-tents', 'brytan-stakes'],
  'is drawn by the garden itself': ['green-mans-garden', 'green-mans-oak'],
  'stands indoors, where no visitor can go yet': ['callandor', 'callandor-in-the-floor', 'callandor-on-its-stand', 'far-madding-guardian', 'turaks-rooms'],
  'stands in a landmark': ['heart-of-the-stone', 'stone-river-gate'],
  'shows another time': ['seven-towers', 'abila-burnt-house', 'abila-pulled-down', 'bowl-of-the-winds-after'],
};
/** A gate from the kits that stands in its town's own wall. */
interface Gate {
  id: string;
  /** Half the length of the wall it brings, in feet from its middle, and how far the middle of that wall lies before its own. A gate with a moat tells that itself. */
  half: number; line?: number;
  /** The way out it is for, in radians clockwise from east: the gate that lies nearest takes it. Without, it stands at every gate that is left. */
  faces?: number;
}
const E = 0, S = Math.PI / 2, N = -Math.PI / 2;
export const GATES: Record<string, { outer?: readonly Gate[]; inner?: readonly Gate[] }> = {
  caemlyn: { outer: [{ id: 'caemlyn-gate', half: 160, line: 0 }], inner: [{ id: 'origan-gate', half: 123, line: 0, faces: -2.36 }] }, // no book says on which side the Origan Gate lies
  'cairhien-city': { outer: [{ id: 'jangai-gate', half: 161, line: 0, faces: E }] }, // TFoH 46
  'ebou-dar': { outer: [{ id: 'moldine-gate', half: 165, line: 0, faces: S }] }, // ACoS 14
  'far-madding': { outer: [{ id: 'far-madding-gate', half: 206, line: 36 }] },
  lugard: { outer: [{ id: 'shilene-gate', half: 198, line: 0, faces: S }] }, // a guess: Shilen lies south
  baerlon: { outer: [{ id: 'baerlon-caemlyn-gate', half: 74, line: 14, faces: E }, { id: 'baerlon-gate', half: 74, line: 44, faces: N }] }, // the road to Caemlyn runs east, and Taren Ferry lies the other way
  'fal-dara': { outer: [{ id: 'fal-dara-gate', half: 172, line: 11 }] }, samara: { outer: [{ id: 'samara-gate', half: 144, line: 1 }] },
  chachin: { outer: [{ id: 'chachin-ringwalls', half: 232 }] }, // two dozen bridges (NS 22)
  canluum: { outer: [{ id: 'canluum-gate', half: 205 }] }, maradon: { outer: [{ id: 'maradon-wall', half: 215 }] }, // five bridges (NS 15), two gates, in the north and the south (Companion)
};
export interface InWall extends Gate { line: number; w: number; d: number; moat?: Building['moat'] }
const sized = (list: readonly Gate[] = []) => list.map((g): InWall => { const { ground: [w, d], moat } = allKits.flatMap((k) => k.buildings).find((b) => b.id === g.id)!; 
  // Of a gate with a moat, the town may show only the front: see `standing` in dress.ts.
  const back = moat?.back, deep = back === undefined ? d : d / 2 - back; return { ...g, w, d: deep, moat, line: moat ? moat.wall - (d - deep) / 2 : g.line ?? 0 }; });
/** The gates for a town's outer wall, and for the wall of its inner city. */
export const gatesOf = (place: string) => ({ outer: sized(GATES[place]?.outer), inner: sized(GATES[place]?.inner) });
const inWalls = new Set(Object.values(GATES).flatMap((t) => [...t.outer ?? [], ...t.inner ?? []]).map((g) => g.id));
const left = new Set(Object.values(LEFT_OUT).flat());
/** Peoples whose places are laid out in their own way: Seanchan in named.ts, the Black Tower in black-tower.ts, the holds of the Aiel and the stedding not yet. */
export const APART: readonly string[] = ['seanchan-home', 'black-tower', 'aiel', 'ogier'];

export interface Addressed extends Address { id: string; w: number; d: number; seat: boolean; /** See Building in src/kits/format.ts. */ covers?: Building['covers'] }
/** The named buildings of a town, those that others stand beside first. */
export function addressed(place: Pick<Place, 'id'>): Addressed[] {
  const found = allKits.filter((k) => !APART.includes(k.id)).flatMap((k) => k.buildings).filter((b) => b.place === place.id && !left.has(b.id) && !inWalls.has(b.id)).flatMap((b): Addressed[] => {
    const { also = [], times = 1 + also.length, ...to } = ADDRESS[b.id] ?? {}, [w, d] = b.ground, seat = to.seat ?? Math.max(w, d) > 215;
    return Array.from({ length: times }, (_, i) => ({ ...to, ...(i && { at: also[i - 1] }), id: b.id, w, d, seat, ...(b.covers && { covers: b.covers }) }));
  });
  const depth = (a: Addressed): number => { const by = found.find((b) => b.id === a.by); return by && by !== a ? 1 + depth(by) : 0; };
  return found.map((a, i) => ({ a, i, n: depth(a) })).sort((p, q) => p.n - q.n || p.i - q.i).map((p) => p.a);
}
/** Where chance puts a building that no book places, in shares of the radius: the same spot every time. */
export function somewhere(id: string, nth: number): P2 {
  const rng = seeded(hashText(`${id}/${nth}`)), a = rng() * Math.PI * 2, r = 0.2 + 0.4 * rng();
  return [r * Math.cos(a), r * Math.sin(a)];
}
