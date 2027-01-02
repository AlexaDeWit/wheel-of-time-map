// How each culture builds. Facts follow the `look` and `architecture` records in research/. What those
// leave open follows real towns that match on climate and materials, and is a guess for this map.
// No colours here: a tint names a ground colour from the style pack.
import { Biome, type Dye, type Role } from '../../contracts';
import type { Dress } from './dress';

/** A material: a role, or a role dyed with one of the pack's ground colours. */
/** A style's material, one dyed like a kind of land, the cloth of a banner, or that of the trees in trees.ts, which bring their own colours. */
export type Mat = Role | `${Role}|${number}` | `sail|${Dye}` | 'tree';
const dyed = (role: Role, b: Biome): Mat => `${role}|${b}`;
/** Things to choose from, repeated to weight them. */
type Mix<T> = readonly T[];

export const THATCH = dyed('roof', Biome.Steppe), SLATE = dyed('stone', Biome.Rock), TURF = dyed('leaf', Biome.Grassland);
export const PLASTER: Mat = 'whitestone', /** Red, as in Whitebridge and along the Caemlyn Road. */ BRICK = dyed('wall', Biome.Rock), DARK = dyed('stone', Biome.BlastedLands);
const BLUE = dyed('roof', Biome.Ocean), GREEN = dyed('roof', Biome.Forest), TEAL = dyed('roof', Biome.Shallows);
const OCHRE = dyed('roof', Biome.Desert), PLUM = dyed('roof', Biome.Blight), CLAY = dyed('wall', Biome.Desert);
/** Stone that has stood in a wood for a few hundred years. */
export const MOSSY = dyed('stone', Biome.Swamp);
export const WATER = dyed('metal', Biome.Shallows), PAVING: Mat = 'road', /** Paving that can start out as trodden ground. */ LANE = dyed('road', Biome.Beach), GROUND = dyed('road', Biome.City);
export const GRASS = TURF, TILE = dyed('roof', Biome.Rock), // the roof role alone may come out in several colours
  WORN = dyed('leaf', Biome.Steppe), WOODLAND = dyed('leaf', Biome.Forest), CONIFER = dyed('leaf', Biome.Conifer), EARTH = dyed('leaf', Biome.Hills), REEDS = dyed('leaf', Biome.Swamp);
export const CROPS: Mix<Mat> = [dyed('leaf', Biome.Farmland), dyed('leaf', Biome.Farmland), dyed('leaf', Biome.Grassland), dyed('leaf', Biome.Steppe), dyed('leaf', Biome.Hills)];

export type Mark =
  | 'palace' | 'sun-palace' | 'domes' | 'keep' | 'bells' | 'spires' | 'square-towers' | 'banners' | 'masts' | 'arena' | 'black-towers' | 'inn';

export interface Look { body: Mix<Mat>; roof: Mix<Mat> }
export interface Kit extends Look {
  /** The houses it takes from the building kits, if it does. */
  dress?: Dress;
  layout: 'streets' | 'grid' | 'hold' | 'stedding';
  shape: Mix<'gable' | 'hip' | 'flat' | 'stack' | 'cone'>;
  /** Roof height against the house's depth. Steep sheds snow. */
  pitch: number;
  storeys: [number, number];
  /** House front and depth in feet, and the gap to the next. Large ones stand for a terrace. */
  front: [number, number]; depth: number; gap: number;
  /** Walled when it is a: */
  walled: Mix<'city' | 'town' | 'village' | 'fortress' | 'ruin'>;
  wall: { mat: Mat; height: number; thick: number; shade?: number; tower: 'tower' | 'square' | 'none'; cap?: Mat; every: number };
  marks: Mix<Mark>;
  markMat: Mat; markRoof: Mix<Mat>;
  /** Share of side streets that are canals. */
  canals?: number;
  fields: { hedge: Mat | null; orchards: number };
}

const GRAY_WALL: Kit['wall'] = { mat: 'stone', height: 45, thick: 22, tower: 'tower', every: 620 };
const ANDOR: Kit = {
  // Brick, stone and timber under slate, tile or thatch; hedged or stone-walled fields, orchards.
  layout: 'streets', body: ['wall', BRICK, 'stone', 'wood'], roof: ['roof', 'roof', SLATE, THATCH], shape: ['gable', 'gable', 'gable', 'hip'],
  pitch: 0.55, storeys: [1, 3], front: [34, 62], depth: 32, gap: 14, walled: ['city', 'town', 'fortress'], wall: GRAY_WALL,
  marks: ['palace'], markMat: 'whitestone', markRoof: ['whitestone', 'metal'],
  fields: { hedge: 'leaf', orchards: 0.16 },
};
const BORDER: Kit = {
  // City-fortresses on high ground: plain strong walls, many towers, steep shingles almost to the ground.
  ...ANDOR, body: ['stone', 'stone', 'wood'], roof: ['wood', 'wood', SLATE], shape: ['gable'], pitch: 1.35, storeys: [1, 2],
  wall: { mat: 'stone', height: 60, thick: 30, tower: 'square', every: 380 }, marks: ['keep'], markMat: 'stone', markRoof: [SLATE],
  walled: ['city', 'town', 'village', 'fortress'],
  fields: { hedge: null, orchards: 0.03 },
};

export const kits = {
  andoran: ANDOR,
  // Frame houses on brick or stone, mostly thatched, no walls; sheep, tabac, apples.
  'two-rivers': { ...ANDOR, body: ['wall', 'wood', 'wood', 'stone'], roof: [THATCH], shape: ['gable', 'gable', 'hip'], pitch: 0.85, storeys: [1, 2], walled: [], marks: ['inn'], fields: { hedge: 'stone', orchards: 0.2 } },
  shienaran: BORDER,
  arafellin: { ...BORDER, pitch: 1, roof: [SLATE, 'roof', 'wood'], marks: ['bells', 'keep'], markRoof: ['metal'] },
  // Bright glazed roof tiles over stone.
  kandori: { ...BORDER, pitch: 0.8, body: ['stone', BRICK], roof: ['roof', BLUE, GREEN, TEAL, OCHRE], storeys: [1, 3], marks: ['palace', 'keep'], markRoof: [BLUE, 'roof'] },
  saldaean: { ...BORDER, pitch: 0.65, body: ['stone', 'wall'], roof: [SLATE, 'roof'], wall: { ...BORDER.wall, height: 75, thick: 45 }, marks: ['keep'] },
  malkieri: { ...BORDER, marks: ['keep'] },
  // Straight lines, right angles, exact proportion, dark and plain; terraced square farms.
  cairhienin: {
    ...ANDOR, layout: 'grid', body: ['stone', DARK, 'stone'], roof: [SLATE, DARK], shape: ['hip', 'flat'], pitch: 0.3, storeys: [2, 4], front: [56, 56], depth: 56, gap: 12,
    wall: { mat: 'stone', height: 55, thick: 26, tower: 'square', every: 700 }, marks: ['square-towers', 'palace'], markMat: 'stone', markRoof: [SLATE],
    fields: { hedge: null, orchards: 0.1 },
  },
  // White stone first, with brick among it, under tile and slate.
  'tar-valon': { ...ANDOR, body: ['whitestone', 'whitestone', BRICK, 'wall'], roof: ['roof', 'roof', SLATE, TEAL], shape: ['gable', 'hip'], pitch: 0.5, storeys: [2, 4], walled: [], marks: [] },
  // Tall square timber boxes, stacked, hung with banners on packed-earth streets.
  domani: { ...ANDOR, body: ['wood', 'wood', 'wall'], roof: ['wood'], shape: ['stack', 'stack', 'stack', 'hip'], storeys: [3, 5], front: [34, 46], depth: 38, gap: 20, pitch: 0.35, marks: ['banners', 'palace'], markMat: 'wood', markRoof: ['roof'] },
  taraboner: { ...ANDOR, body: [PLASTER, 'wall', CLAY], roof: ['roof', PLASTER, OCHRE], shape: ['flat', 'flat', 'hip', 'gable'], pitch: 0.3, storeys: [1, 3], marks: ['domes', 'spires'], markRoof: ['whitestone', 'metal'], fields: { hedge: null, orchards: 0.3 } },
  amadician: { ...ANDOR, body: ['stone', 'wood', 'wall'], roof: [SLATE, THATCH, 'roof'], walled: ['city', 'fortress'], marks: ['keep'], markRoof: ['whitestone'] },
  ghealdanin: { ...ANDOR, body: ['wall', 'stone', 'wood'], roof: [SLATE], marks: ['square-towers'], markMat: 'stone', markRoof: [SLATE] },
  // White plaster on the coast, stone or brick under reddish tile inland; olive groves.
  altaran: { ...ANDOR, body: ['stone', BRICK, 'wall', PLASTER], roof: ['roof', 'roof', OCHRE], shape: ['hip', 'gable', 'flat'], pitch: 0.32, storeys: [1, 3], marks: ['domes'], markRoof: ['roof', BLUE, OCHRE], fields: { hedge: 'stone', orchards: 0.42 } },
  // Gray stone under tiles of every colour, often neglected.
  murandian: { ...ANDOR, body: ['stone', 'stone', 'wall'], roof: [BLUE, 'roof', PLUM, GREEN], marks: ['keep'], wall: { ...GRAY_WALL, height: 32, every: 900 } },
  // Pale stone, towers and palaces under red and green tiles, purple on the greatest, cut by canals, no wall.
  illianer: { ...ANDOR, body: ['whitestone', 'wall', 'whitestone'], roof: ['roof', GREEN], shape: ['hip', 'gable'], pitch: 0.4, storeys: [2, 4], walled: [], marks: ['palace', 'spires', 'spires'], markMat: 'whitestone', markRoof: [PLUM, 'roof', GREEN], canals: 0.5, fields: { hedge: null, orchards: 0.12 } },
  // Narrow winding streets under slate and tile; towers and white-domed palaces within a dark gray wall.
  // The timber in the outer town is a guess.
  tairen: { ...ANDOR, body: ['wood', 'stone', 'wall'], roof: ['roof', SLATE], shape: ['hip', 'gable'], pitch: 0.35, storeys: [1, 3], front: [30, 50], gap: 6, walled: ['city', 'fortress'], wall: { ...GRAY_WALL, mat: DARK, height: 55 }, marks: ['domes', 'spires'], markMat: 'whitestone', markRoof: ['whitestone'], fields: { hedge: null, orchards: 0.3 } },
  mayener: { ...ANDOR, body: ['whitestone', 'stone', 'wall'], roof: ['roof', TEAL], shape: ['hip', 'gable'], pitch: 0.35, marks: ['palace', 'masts'], wall: { ...GRAY_WALL, height: 60 } },
  // Falme: dark stone, slate roofs, steep streets, no wall.
  'toman-head': { ...ANDOR, body: [DARK, DARK, 'stone'], roof: [SLATE], pitch: 0.6, walled: [], marks: ['masts'], storeys: [1, 2] },
  // A hold hides against the rock on both sides of a cleft, with gardens between.
  aiel: { ...ANDOR, layout: 'hold', body: [CLAY, dyed('stone', Biome.Desert)], roof: [CLAY], shape: ['flat'], storeys: [1, 1], front: [30, 54], depth: 30, gap: 8, walled: [], marks: [], fields: { hedge: null, orchards: 0 } },
  // Walls too high to see over.
  sharan: { ...ANDOR, body: [CLAY, 'wall'], roof: ['roof', PLUM], shape: ['flat', 'flat', 'hip'], pitch: 0.3, storeys: [1, 2], walled: ['city', 'town', 'village', 'fortress'], wall: { mat: CLAY, height: 130, thick: 40, tower: 'square', every: 1100 }, marks: ['square-towers'], markMat: CLAY, markRoof: [PLUM], fields: { hedge: null, orchards: 0.1 } },
  // Little is described. Sweeping hipped roofs and tall towers are this map's guess.
  seanchan: { ...ANDOR, body: ['whitestone', 'wall', 'wood'], roof: [TEAL, 'roof', GREEN], shape: ['hip', 'hip', 'cone'], pitch: 0.6, storeys: [1, 4], marks: ['palace', 'spires', 'square-towers'], markMat: 'whitestone', markRoof: [TEAL, 'metal'], wall: { ...GRAY_WALL, mat: 'whitestone', height: 70 }, fields: { hedge: null, orchards: 0.12 } },
  // Thatched huts on posts are this map's guess.
  seafolk: { ...ANDOR, body: ['wood', 'sail'], roof: [THATCH], shape: ['hip'], pitch: 0.7, storeys: [1, 1], walled: [], marks: ['masts'], fields: { hedge: null, orchards: 0.5 } },
  // Turf mounds in flower under the Great Trees.
  ogier: { ...ANDOR, layout: 'stedding', body: [TURF], roof: [TURF], walled: [], marks: [], fields: { hedge: null, orchards: 0 } },
  // Shadar Logoth: enormous breached walls, pale marble palaces, a dome on almost every building, broken towers.
  aridhol: { ...ANDOR, walled: ['ruin'], wall: { ...GRAY_WALL, mat: 'whitestone', height: 75, thick: 40 }, body: ['whitestone', 'whitestone', 'stone'], roof: ['whitestone'], shape: ['flat', 'hip'], pitch: 0.3, storeys: [3, 7], front: [60, 110], depth: 60, marks: ['domes', 'palace', 'spires', 'domes'], markMat: 'whitestone', markRoof: ['whitestone'], fields: { hedge: null, orchards: 0 } },
  shadow: { ...BORDER, body: ['blighted', DARK], roof: ['blighted'], wall: { ...BORDER.wall, mat: DARK, height: 90 }, marks: ['keep', 'black-towers'], markMat: DARK, markRoof: ['blighted'], fields: { hedge: null, orchards: 0 } },
  generic: { ...ANDOR, marks: ['keep'] },
} satisfies Record<string, Kit>;
export type Culture = keyof typeof kits;

/** Names other pieces may use for the same people. */
const ALSO: Record<string, Culture> = { borderland: 'shienaran', tarabon: 'taraboner', 'sea-folk': 'seafolk', stedding: 'ogier' };
/** Used when a place has no culture of its own. */
const BY_REGION: Record<string, Culture> = {
  andor: 'andoran', shienar: 'shienaran', arafel: 'arafellin', kandor: 'kandori', saldaea: 'saldaean', malkier: 'malkieri', cairhien: 'cairhienin',
  'arad-doman': 'domani', tarabon: 'taraboner', amadicia: 'amadician', ghealdan: 'ghealdanin', altara: 'altaran', murandy: 'murandian',
  illian: 'illianer', tear: 'tairen', 'toman-head': 'toman-head', 'aiel-waste': 'aiel', shara: 'sharan', 'great-blight': 'shadow', 'two-rivers': 'two-rivers',
  seanchan: 'seanchan', 'seanchan-north': 'seanchan', 'seanchan-south': 'seanchan',
};
export function cultureOf(p: { culture: string; region: string | null; type: string }): Culture {
  if (p.type === 'stedding') return 'ogier';
  if (p.culture in kits && p.culture !== 'generic') return p.culture as Culture;
  return ALSO[p.culture] ?? BY_REGION[p.region ?? ''] ?? 'generic';
}

/** What the books say about one place, where it differs from its culture's habit. Ring walls are fractions of its radius.
 *
 *  Radii are in feet and at real size. Those of the great cities are in world/cities.json, with what each rests on. */
export interface Own {
  /** How many gates it has at least, or which ways they look, in radians clockwise from east. */
  ways?: number | readonly number[];
  /** Its walls stand in a rectangle: half its breadth and half its length from north to south, in shares of the radius. */
  box?: readonly [number, number];
  radius?: number; walls?: number[]; wall?: Partial<Kit['wall']>; kit?: Partial<Kit>;
  /** The middle of town: an open square or green, in feet. */
  heart?: number;
  /** A finer quarter inside: its share of the radius and what it is built of. */
  inner?: { radius: number; body: Mix<Mat>; roof: Mix<Mat>; wall?: Mat; /** Feet of its wall. */ high?: number };
  /** Docks along the water. */
  docks?: boolean;
  /** The bearing, in radians, of a side with no such quarter outside. */
  bare?: number;
  /** A crowded quarter outside the wall, and what it is built of. */
  outside?: Look;
}
const KANDOR_STONE = { mat: dyed('stone', Biome.Ice), shade: 0.62 };
export const own: Record<string, Own> = {
  // Streets in tar-valon.ts. The landmark model brings everything else.
  'tar-valon': { radius: 26_000 },
  // Gray silver-streaked wall with round towers; a white Inner City of purple, white and gold domes; Low Caemlyn
  // outside. The wall's height is a guess.
  caemlyn: { wall: { height: 50, thick: 16, shade: 1.28 }, inner: { radius: 0.25, high: 38, body: ['whitestone'], roof: ['whitestone', PLUM, OCHRE] }, kit: { marks: ['palace', 'domes', 'spires'], markRoof: [OCHRE, PLUM, 'whitestone'] }, outside: ANDOR },
  // High gray walls in an exact square round a strict grid; the timber Foregate crowds
  // round the three sides away from the river. The Sun Palace stands where the two avenues cross.
  'cairhien-city': { docks: true, bare: Math.PI, wall: { height: 30, thick: 16 }, kit: { marks: ['sun-palace', 'square-towers'] }, outside: { body: ['wood', 'wall', 'wood'], roof: ['wood', 'roof'] } },
  'tear-city': { walls: [0.52], docks: true, inner: { radius: 0.5, body: ['whitestone', 'stone'], roof: ['whitestone', 'roof'] } },
  'illian-city': { docks: true },
  'ebou-dar': { docks: true, wall: { mat: PLASTER, height: 52, thick: 60 }, kit: { body: [PLASTER], roof: [PLASTER, PLASTER, 'roof'], storeys: [2, 4], canals: 0.4, marks: ['palace', 'domes', 'domes', 'spires'] } },
  // White, with hundreds of thin towers and pointed domes, some gilded, and three great open-air circles.
  tanchico: { docks: true, kit: { body: [PLASTER, PLASTER, 'wall'], marks: ['palace', 'arena', 'domes', 'spires', 'domes', 'spires', 'spires'], markRoof: ['whitestone', OCHRE, 'whitestone'] } },
  'bandar-eban': { docks: true },
  // Tiled in blue, red, purple and green; gray walls crumbling, the inner ones worse.
  lugard: { walls: [1, 0.5], wall: { mat: dyed('stone', Biome.Ice), shade: 0.58, height: 42 } },
  // Three tall ringwalls.
  // More than a hundred paces lie between its walls, and the city proper is all inside the third (NS 22).
  'smoke-springs-hold': { radius: 1250 }, // see hold.ts
  'kins-farm': { radius: 560 },
  chachin: { ways: 24, walls: [1, 0.93, 0.86], wall: { height: 48, thick: 20, tower: 'tower', cap: GREEN, ...KANDOR_STONE } },
  // As high as their gates in src/kits.
  canluum: { ways: 5, wall: { height: 52, thick: 20, tower: 'tower', cap: GREEN, ...KANDOR_STONE } }, maradon: { box: [0.76, 1.04], ways: [-Math.PI / 2, Math.PI / 2], wall: { height: 62, thick: 24, tower: 'tower', cap: DARK, mat: dyed('stone', Biome.Ice), shade: 0.54 } },
  'shol-arbela': { kit: { marks: ['bells', 'bells', 'bells', 'palace'] } },
  'fal-dara': { radius: 1900, wall: { height: 50, thick: 18 } }, samara: { wall: { height: 30, thick: 12 } },
  mayene: { docks: true }, godan: { docks: true, kit: { walled: ['town'] } },
  // A log wall nearly twenty feet high with timber watchtowers; stone and wood under slate and tile, no thatch.
  baerlon: { radius: 1900, wall: { mat: 'wood', height: 20, thick: 6, tower: 'square', every: 420 }, kit: { body: ['wood', 'stone'], roof: ['roof', SLATE], marks: [] } },
  // Tall brick and stone houses round a paved square at the bridge foot.
  whitebridge: { radius: 1900, heart: 260, docks: true, kit: { body: [BRICK, 'stone'], storeys: [2, 3] } },
  aringill: { radius: 1500, docks: true }, maerone: { docks: true }, 'four-kings': { radius: 1000, kit: { walled: [], body: ['wood', 'wall'], marks: [] } }, // no palace: inns, stables and wagon yards
  falme: { docks: true },
  // Laid out by hand in emonds-field.ts. The radius reaches from the Wagon Bridge past the last houses.
  'emonds-field': { radius: 1100 }, 'watch-hill': { radius: 560 },
  // Close-set houses on tall redstone footings, above the floods.
  'taren-ferry': { radius: 480, docks: true, kit: { body: [BRICK, 'wood'], gap: 6, storeys: [2, 3] } },
  abila: { heart: 170, kit: { walled: [], storeys: [2, 4] } }, sienda: { kit: { walled: [] } }, tremonsien: { radius: 620 },
  jurador: { radius: 1700 }, maderin: { radius: 2000, kit: { body: [BRICK, BRICK, 'stone'], storeys: [3, 4] } },
  malden: { radius: 1300, kit: { body: ['wood', 'stone'], roof: [SLATE], marks: ['keep'] } },
  'cold-rocks-hold': { radius: 1700 },
  // Thirteen fortresses of unpolished black marble. Standing them in a ring is a guess.
  // The ring of towers in towers-of-midnight.ts, and the bare plain round it.
  'towers-of-midnight': { radius: 2500 }, seandar: { docks: true },
  'shadar-logoth': { radius: 5200 },
  // To the corners of its wall, two miles on a side.
  'black-tower': { radius: 7600 },
};
/** Never drawn here: a landmark's own model fills them, hardly anything is left to see, or, for Rhuidean, fog hides it. */
export const absent = new Set(['stone-of-tear', 'manetheren-city', 'rhuidean']);
