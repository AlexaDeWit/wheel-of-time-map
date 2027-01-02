// Shared contracts for the fly-through. Owned by the foundation piece (F).
// Everyone imports from here; nobody else edits it. Ask F's thread for a change.
import type { Crop } from './farmland/crops';
import type { Stock } from './farmland/stock';
import type { Herb } from './trees/herbs';
import type { Species } from './trees/species';
import type { Camera, Material, Node, Object3D, Scene, Texture, WebGPURenderer } from 'three/webgpu';

// ---------- Coordinates ----------
/** Book miles (6,000 ft). x east, y north, [0,0] = White Tower. */
export type XY = readonly [x: number, y: number];
export const FEET_PER_MILE = 6000;

/** Scene units are book miles relative to a moving origin, so phones keep precision.
 *  scene.x = x - origin.x;  scene.z = -(y - origin.y);  scene.y = displayed height. */
export interface Space {
  readonly origin: XY;
  toScene(p: XY, elevFt?: number, out?: { x: number; y: number; z: number }): { x: number; y: number; z: number };
  toWorld(sceneX: number, sceneZ: number): XY;
  /** How much taller than real the whole scene is: 1, at every height. Never add one of your own. */
  readonly exaggeration: number;
  /** Fires when the origin moves. Layers shift or rebuild their root objects. */
  onRebase(cb: (dx: number, dy: number) => void): () => void;
}

// ---------- Baked world data (written by tools/, read by src/) ----------
export interface WorldMeta {
  format: 1;
  xMin: number; xMax: number;          // xMax - xMin = one trip round the world
  yMin: number; yMax: number;          // poles
  equatorY: number;
  minZoom: 0; maxZoom: number;
  release: number;                     // goes up by one with every publish
  page?: string;                       // the script of the page it was published with: see core/fresh
  tiles: Record<string, string>;       // "z/tx/ty" -> content hash, or a place in a pack once published:
                                       // read it with tileSource() in core/tiles. Depth differs by area and by spot
  /** Feet from valley floor to crest in low country, one byte of `unitFt` a point, `cell` miles apart from
   *  (xMin, yMin) eastward, then north, in base64. `cities`: where the middle of each great city is and the miles
   *  from there to its edge, by place id. */
  relief?: { cell: number; cols: number; unitFt: number; data: string; cities?: Record<string, [x: number, y: number, miles: number]>; /** Points along shores drawn by hand, where a city built its quay: they run smooth. */ quays?: XY[] };
  areas: Area[];
  spots: Spot[];
  /** Notes for "what's new" from news/, added when the map is published. `at` holds area or place ids; empty is the whole map. */
  news?: { release: number; note: string; at: string[] }[];
  start: { pos: XY; altitudeMiles: number; headingDeg: number; pitchDeg: number };
}

/** A part of the world that is refined on its own. Every feature belongs to exactly one area. */
export interface Area {
  id: string; name: string;
  ring: XY[];
  level: 0 | 1 | 2 | 3 | 4;            // see BUILD.md, "Fidelity levels"
  maxZoom: number;                     // finest tiles baked here
  improved: { release: number; note: string }[]; // newest first, drives "what's new"
}

/** One place raised above its area, e.g. a rich Emond's Field in a plain Two Rivers.
 *  Its extra geometry and deeper tiles stop at radiusMiles and blend into the area there. */
export interface Spot {
  placeId: string;                     // also the spot's id
  area: string;
  radiusMiles: number;
  level: 0 | 1 | 2 | 3 | 4;            // at or above the area's level
  maxZoom: number;                     // finest tiles inside the radius
  improved: { release: number; note: string }[];
}

/** Tile z,tx,ty covers x in [tx*S, (tx+1)*S], y in [ty*S, (ty+1)*S], S = TILE_ROOT / 2^z.
 *  tx and ty are signed. File: public/world/tiles/{z}/{tx}_{ty}.{hash}.png, RGBA8, 518 x 259:
 *  left 259 columns are height, right 259 are masks. 257 samples span the tile, edges shared
 *  with neighbours, plus a 1-sample border for normals. Row 0 is the north border.
 *  Height: feet = R*256 + G - 20000 (B = 0, A = 255).
 *  Masks:  R = biome id, G = tree cover 0..255, B = shore distance (128 = shore, above = land,
 *          16 steps per sample), A = 255 - guess level (255 = well sourced).
 *  Decode with a JS PNG decoder in a worker, never canvas readback: some browsers add noise to it. */
export const TILE_ROOT = 8192;
export const TILE_SAMPLES = 257;
export const HEIGHT_OFFSET_FT = 20000;

export enum Biome {
  Ocean, Shallows, Lake, Beach, Farmland, Grassland, Forest, Conifer, Jungle, Swamp,
  Hills, Rock, Snow, Desert, Steppe, Blight, BlastedLands, Drowned, City, Ice,
}

export type Confidence = 'high' | 'medium' | 'low';
export interface Source { book: string; ch?: number | string; note?: string; via?: string }

/** Where a detail comes from. Never blur these together on screen.
 *  book: the text says it. inferred: follows from the text. history: invented to fit, modelled on
 *  real places or scholarship. guess: invented with nothing behind it but judgement. */
export type Basis = 'book' | 'inferred' | 'history' | 'guess';
export interface HistorySource { work: string; author?: string; url?: string; note: string }
/** A detail that fills what the books leave open: invented, or worked out from what they do say. */
export type Fill = {
  what: string; why: string;            // why it suits this place and its culture
} & ({ basis: 'history' | 'guess'; src: HistorySource[] } // required for 'history'
  | { basis: 'inferred'; src: Source[] });                // the passages it follows from

export interface Place {
  id: string; name: string; aliases: string[];
  type: string;                         // FORMAT.md place types
  region: string | null;
  pos: XY; posErr: number;              // miles; drawn as uncertainty, shown on the card
  elevFt: number;
  area: string;
  importance: 1 | 2 | 3 | 4 | 5;
  status: string;
  culture: string;                      // key into the settlement kit
  landmark?: string;                    // folder name in src/landmarks
  look: string; terrain: string;
  confidence: Confidence; stated: boolean; src: Source[];
  fills: Fill[];
}
export interface Line {
  id: string; name: string; type: 'river' | 'road' | 'coast' | 'wall' | 'cliff' | 'border';
  importance: 1 | 2 | 3 | 4 | 5; confidence: Confidence;
  points: [x: number, y: number, elevFt: number, widthMiles: number][]; // rivers source to mouth
  look?: string; src?: Source[];
  /** true: the text says it. false: inferred. Missing: not recorded, and the card must say so. */
  stated?: boolean;
}
export interface Region {
  id: string; name: string; type: string; importance: 1 | 2 | 3 | 4 | 5;
  rings: XY[][]; labelAt: XY; labelAngleDeg: number;
  /** Lakes only: height of the water in each ring. */
  levelsFt?: number[];
  look: string; confidence: Confidence; src: Source[];
  /** As on Line. */
  stated?: boolean;
  /** As on Place. Missing: none. */
  fills?: Fill[];
}
/** What lies in the water at a place. tools/harbours works it out from world/harbours.json when the world is baked, on the
 *  ground as the map draws it. Feet from the place: x east, z south. Turns are in radians, a quarter turn from east to south. */
export interface Harbour {
  place: string; docks: 'stone' | 'wood';
  /** How far the water lies under the ground that a landmark lays here. 0 if missing. */
  downFt?: number;
  /** From the land out into the water. */
  piers: [x: number, z: number, turn: number, long: number, wide: number][];
  /** Kinds are those of src/kits/ships. Under sail, sails rolled up, a boat with its oars out, on fire, or burned out and aground. `when`: there only while this
   *  subject of src/story/changes.ts is. */
  ships: [kind: string, x: number, z: number, turn: number, way: 'set' | 'furled' | 'oars' | 'burning' | 'wreck', when?: string][];
  /** Docks, shipyards, landings, bridges and forts of the kits, by the id of the building: see src/layers/settlements/works.ts. `turn` takes their own z from south. `over`: feet to the far bank, for ropes that reach it. */
  works?: [id: string, x: number, z: number, turn: number, over?: number][];
}
export interface World {
  meta: WorldMeta; places: Place[]; lines: Line[]; regions: Region[];
  /** Missing in a coarse world. */
  harbours?: Harbour[];
  /** The ways of ships over the open sea, found by the bake (tools/roads/lanes.ts). `id` is a route's in world/trade.json. */
  lanes?: { id: string; points: XY[] }[];
  /** Fields where wagons and riders turn round, kept clear of trees and houses: a middle and a radius in miles. From the bake too. */
  clearings?: [x: number, y: number, radius: number][];
  /** Shores that people fish from, and their boats: x and y of the shore in miles, then for each boat how far east and north of there it lies, in hundredths of a mile. From the bake too (tools/roads/shoals.ts). */
  shoals?: number[][];
}

// ---------- Runtime services ----------
export interface Terrain {
  /** Height in feet of what one stands on: the ground exactly as drawn near the camera, from the finest loaded tile,
   *  or a landmark's own ground laid over it (core/pad.ts). Never throws; sea level if nothing is loaded.
   *  Missing fine tiles are normal: use the finest ancestor that exists. Any x is fine: it wraps. */
  elevFt(p: XY): number;
  /** What the ground is, from the finest loaded tile, or null if none is loaded. `trees` is 0..1 and `shore` is
   *  miles from the shore, positive on land, reaching 8 samples of that tile at most. `tilled`, 0..1, is how much of the
   *  ground round there is worked; which fields those are, say farmland/plots.ts. As cheap as elevFt. */
  cover(p: XY): { biome: Biome; trees: number; tilled: number; shore: number } | null;
  /** Fires when elevFt() changes in an area, because it sharpened or its finest tile was let go. */
  onRefine(cb: (minX: number, minY: number, maxX: number, maxY: number) => void): () => void;
}
export interface Flight {
  readonly pos: XY;
  /** Camera height above sea level in scene units, so ground sits at elevFt / 6000 * exaggeration. */
  readonly altitudeMiles: number; readonly headingDeg: number;
  /** look: end with p in the middle of the screen, not straight below. Heading is kept. */
  flyTo(p: XY, opts?: { altitudeMiles?: number; seconds?: number; look?: boolean }): Promise<void>;
  /** Comes down to eye height in the nearest street to p, or below the middle of the screen. Resolves on arrival
   *  or when a hand takes over. */
  land(p?: XY): Promise<void>;
  enabled: boolean;                     // panels switch it off while open
}
export interface Quality {
  tier: 'low' | 'mid' | 'high';         // chosen at start, lowered if frames run slow
  pixelRatio: number; maxTiles: number; maxInstances: number; post: boolean;
}
export interface Events {
  select: { placeId: string | null };
  style: { id: string };
  quality: Quality;
}
export interface Bus {
  on<K extends keyof Events>(k: K, cb: (e: Events[K]) => void): () => void;
  emit<K extends keyof Events>(k: K, e: Events[K]): void;
}
export interface Ctx {
  renderer: WebGPURenderer; scene: Scene; camera: Camera; ui: HTMLElement;
  world: World; space: Space; terrain: Terrain; flight: Flight; style: StylePack;
  quality: Quality; bus: Bus;
  /** URL of a file in the loaded world's folder, e.g. asset('tiles/0/0_0.abc.png'). */
  asset(path: string): string;
}
export interface Frame { dt: number; time: number; altitudeMiles: number }

/** Every visible part is a layer: src/layers/<name>/index.ts, default export. */
export interface Layer {
  name: string;
  init(ctx: Ctx): Promise<void> | void;
  update(f: Frame): void;
  /** Swap look in place, without reloading data. */
  restyle(style: StylePack): void;
  dispose(): void;
}

/** src/layers/terrain and src/flight also provide a service that other layers reach through ctx.
 *  The service must be safe to call before init has finished. */
export interface ServiceLayer<S> extends Layer { readonly service: S }

// ---------- Style ----------
export type Role =
  | 'wall' | 'roof' | 'stone' | 'whitestone' | 'wood' | 'metal' | 'glow'
  | 'trunk' | 'leaf' | 'road' | 'sail' | 'blighted'
  /** Clear crystal and glass. It is drawn solid, and the style shows in it what would be seen through it. From a brightness of about 1.2 up it shines by itself. */
  | 'crystal';

/** The dyes of banners. Few and strong, so that a banner is known from far off. */
export type Dye = 'red' | 'blue' | 'navy' | 'sky' | 'green' | 'pale' | 'gold' | 'white' | 'silver' | 'black';

/** The only place a visual style lives: src/styles/<id>/index.ts.
 *  Layers own shape and position. The pack owns colour, light, line and texture. */
export interface StylePack {
  id: string; name: string;
  /** What the layers' shaders ask the style for, as three.js shader nodes (TSL). See docs/ENGINE.md. */
  shade: Shade;
  /** Values that change while the map runs, such as `uWheelDir`. */
  uniforms: Record<string, { value: unknown }>;
  textures?: () => Promise<Record<string, Texture>>;
  /** Materials for buildings, trees and landmarks. Shared between callers by role and tint, unless the caller
   *  places the vertices itself with `place`: then it gets its own, and disposes it.
   *  A style may vary colour from one thing to the next by the placing's `seed`, so that must not change when the
   *  camera moves: never take it from a matrix that is measured from the camera. */
  material(role: Role, opts?: { tint?: string; place?: Placing; /** Snow may lie on it, as on a roof. */ snowy?: boolean }): Material;
  biomeColor: Record<Biome, string>;
  /** What banners are dyed with. `pale` is a light green. */
  dyes: Record<Dye, string>;
  /** By species, as in src/trees/species.ts: its leaves, the leaves of some of its trees, and its bark. */
  trees: Record<Species, readonly [leaves: string, others: string, bark: string]>;
  /** What grows in a field: two dyes for its strips. */
  crops: Record<Crop, readonly [string, string]>;
  /** What grows at their feet and in open country, as in src/trees/herbs.ts: its blades or leaves, those of some, and its flowers or stalks. */
  herbs: Record<Herb, readonly [blades: string, others: string, accent: string]>;
  /** What stands in and round the fields, as in src/farmland/stock.ts: its body, that of some, and its face and legs. */
  stock: Record<Stock, readonly [body: string, others: string, accent: string]>;
  /** The same for whatever looks different in a late winter: bare trees, dead grass. */
  winter?: Partial<Record<Species | Herb | Stock, readonly [string, string, string]>>;
  /** Snow on all that grows and in the air, two dyes of autumn leaves, evergreens that a drought has scorched, and falling rain. */
  weather?: Record<'snow' | 'gold' | 'rust' | 'sere' | 'rain', string>;
  /** What grows in the Blight, by part, as in src/layers/blight/plants.ts, and the lights that drift over it by night. */
  blight: Record<'blade' | 'sawleaf' | 'leaf' | 'yellow' | 'black' | 'bloom' | 'heart' | 'vine' | 'light' | 'blue' | 'red' | 'stone' | 'gleam', string>;
  roads: { color: string; dash?: [number, number] };
  /** CSS custom properties for labels, cards and controls. */
  css: Record<string, string>;
  labelFont: { family: string; url?: string };
  sun: { dir: [number, number, number]; color: string; intensity: number; ambient: string };
  update?(f: Frame): void;
}

/** The paving at a point of the ground, for a style to draw its stones. Feet along the street, then feet to one side, for the point
 *  itself and not for an `offset`. `told` is what paving() in core/ways.ts made, and `half` half the street's width. `way` is which way
 *  it runs, in the scene's x and z. `grain` is how many feet of ground a pixel covers, along and across, and `sight` how far the line
 *  to the eye goes over the ground while it rises by a foot. It only holds where `stone` shows. */
export interface Paving { at: Node<'vec2'>; told: Node<'float'>; half: Node<'float'>; way: Node<'vec2'>; grain: Node<'vec2'>; sight: Node<'vec2'> }
/** One point of ground or water, in the fragment shader. */
export interface Surface {
  world: Node<'vec2'>;      // miles, wrapped to 1024 so patterns stay precise
  part?: Node<'vec2'>;      // the same place in miles from uOrigin, which is whole miles: sharp enough for an inch. None if world is made up
  normal: Node<'vec3'>;     // in the map's flat frame, up is y
  broad: Node<'vec3'>;      // the same for the land as a whole there, without what is finer than about a hundredth of viewMiles
  elevFt: Node<'float'>;
  slope: Node<'float'>;     // 0 flat, 1 vertical
  shore: Node<'float'>;     // samples from the shore, positive on land
  trees: Node<'float'>;     // 0..1
  /** How much of the ground is worked, 0..1, so many miles east and north of there. None where nobody could. See src/farmland/. */
  tilled?(east: Node<'float'>, north: Node<'float'>): Node<'float'>;
  guess: Node<'float'>;     // 0 well sourced, 1 guessed
  /** Only on the globe, round the poles, where no book says anything: 0..1 how unfinished the map is there, how far
   *  round the world east of an edge (0..1), and the miles of a whole lap at this latitude. */
  bare?: { much: Node<'float'>; round: Node<'float'>; lap: Node<'float'> };
  /** Roads, streets and trodden ground, which are part of the land: how much of grass, trodden earth, dirt road and paving
   *  (x, y, z, w) lies there, and how much small water, such as a village stream or a canal.
   *  `garden` is how much yard or bed there is, what grows in it (Grows in core/ways.ts), and how light that is, 0 to 1.
   *  `stone` is paving whose lightness is known: how much of it, and that times how light it is, 0 to 1. The land itself is the rest. Ask once. `offset` is miles east and north of the point, for a
   *  style whose threads have one colour each. `rough`, from -1 to 1, moves the edge in or out by a foot. */
  ways?(offset: Node<'vec2'>, rough: Node<'float'>): { lie: Node<'vec4'>; wet: Node<'float'>; stone: Node<'vec2'>; paving: Paving; garden: Node<'vec3'> };
  viewMiles: Node<'float'>;
  biomeA: Node<'int'>; biomeB: Node<'int'>; biomeMix: Node<'float'>;
  baseColor: Node<'vec3'>;  // biomeColor of A and B, already mixed
}
/** All colours are linear. Each is called inside a shader function, so If() and toVar() work. */
export interface Shade {
  terrain(s: Surface): Node<'vec4'>;
  water(s: Surface, depthFt: Node<'float'>, flow: Node<'float'>): Node<'vec4'>;
  sky(dir: Node<'vec3'>): Node<'vec3'>;
  /** Called after terrain(), water() or smoke(), with their colour. */
  haze(color: Node<'vec3'>, miles: Node<'float'>, dir: Node<'vec3'>): Node<'vec3'>;
  /** Optional full-screen pass over the finished picture. Skipped when quality.post is false. */
  post?(uv: Node<'vec2'>, color: (uv: Node<'vec2'>) => Node<'vec3'>, depth: (uv: Node<'vec2'>) => Node<'float'>): Node<'vec3'>;
  /** Optional. One billow of a cloud bank. `at` is this pixel's place in the bank's picture plane, in miles; middle
   *  and radius place the billow there; seed is a whole number that differs between neighbours; miles is from the eye
   *  to the bank's centre, the same for the whole bank. `dark` is a storm's. Alpha 0 or 1. */
  cloud?(at: Node<'vec2'>, middle: Node<'vec2'>, radius: Node<'float'>, seed: Node<'float'>, miles: Node<'float'>, dark?: boolean): Node<'vec4'>;
  /** Optional. The face of a bank of fog that one can walk into, such as Rhuidean's. Alpha 0 or 1. A style that has it also has the uniforms
   *  `uBlind`, how thick the gray is round the eye, `uDome`, how much the eye is under its light, and `uPale`, whether the fog is a white one, all 0 to 1. */
  fog?(f: FogFace): Node<'vec4'>;
  /** Optional. A whole plume, p in vent radii across the view from the vent; miles is from the eye to the
   *  vent, the same for the whole plume. Alpha 0 or 1. */
  smoke?(p: Node<'vec2'>, miles: Node<'float'>, plume: Plume): Node<'vec4'>;
  /** Optional. The inside of Shayol Ghul, which no daylight reaches. Alpha 1. */
  pit?(f: PitFace): Node<'vec4'>;
  /** Optional. What lies under the Green Man's hill, lit by its own walls and crystals. Alpha 1. */
  cavern?(f: CavernFace): Node<'vec4'>;
}
export interface CavernFace {
  /** The seamless corridor, the living rock, all that is crystal, and what fills the pool. */
  face: 'corridor' | 'rock' | 'crystal' | 'pool';
  /** In feet from where the way down begins, y up. */
  at: Node<'vec3'>; normal: Node<'vec3'>;
  miles: Node<'float'>; /** From the eye. */ dir: Node<'vec3'>;
  /** How much light there is, 0 to 1. Of a crystal: how brightly it shines, a number of its own, from 1 up if it flickers, and its kind, 0 to 3. Kind 3 edges the pool. */
  own: Node<'vec3'>;
  /** In the pool: where the line of sight is at so many feet down, 0 over its middle and 1 at the line of its shore. */
  below(feet: number): Node<'float'>;
}
export interface PitFace {
  /** The rock, which has a pale light of its own; the molten lake and the flames over it; the sky that isn't the one outside; and the dark that takes its place. */
  face: 'rock' | 'lake' | 'flame' | 'sky' | 'nothing';
  /** In feet from the cave's mouth, y up. */
  at: Node<'vec3'>; normal: Node<'vec3'>;
  miles: Node<'float'>; /** From the eye. */ dir: Node<'vec3'>;
  /** In a flame, 0 at its foot and 1 at its tip. */
  up: Node<'float'>;
  /** The lake no longer burns, so nothing is red from it. */
  cold?: boolean;
}
export interface FogFace {
  /** In feet from the middle of the bank, y up, and the same laid flat along its face, for threads to follow. */
  at: Node<'vec3'>; along: Node<'vec2'>;
  normal: Node<'vec3'>; miles: Node<'float'>;
  /** The underside, which glows, as seen from within. */
  inside: boolean;
  /** 0 whole, 1 when it has come apart. */
  gone: Node<'float'>;
  /** White as bleached wool, where others are gray. */
  white?: boolean;
}
export interface Plume {
  count: number;
  /** x, y and radius, youngest first. */
  puff(i: Node<'int'>): Node<'vec3'>;
  /** The youngest's age 0..1, how much older each next one is, and the youngest's number. */
  age: Node<'vec3'>;
  ventMiles: Node<'float'>;
}
/** Where a vertex of a building or tree goes, in the vertex shader. Given the position in the model. */
export type Placing = (position: Node<'vec3'>) => {
  /** From the camera, in miles, along the scene's axes. */
  fromEye: Node<'vec3'>;
  /** The object's own axes in the scene, with their lengths, before any growing. */
  axes: [Node<'vec3'>, Node<'vec3'>, Node<'vec3'>];
  /** The object's own size along them, if that is not their lengths. The cloth's threads follow it. */
  size?: Node<'vec3'>;
  /** 0..1, different for each object, so that a style can vary them. */
  seed: Node<'float'>;
  tint?: Node<'vec3'>;
  /** For what is in a room, and lit by no sun: how much day comes in there, and how much light of fires and lamps, about 1 for plenty. */
  indoors?: Node<'vec2'>;
  /** The same where the light is carried about: worked out at each point, from the way to it from the eye and the way it faces. */
  lamp?(fromEye: Node<'vec3'>, normal: Node<'vec3'>): Node<'vec2'>;
  /** How far it comes first where it shares a plane with another: docs/ENGINE.md, "Depth". Worked out from `axes` and `seed` if left out. */
  first?: Node<'float'>;
  /** The position in the model that its cloth goes by, if that is not the one given. */
  local?: Node<'vec3'>;
};

// ---------- Landmarks ----------
/** src/landmarks/<id>/index.ts, default export. Units: feet, y up, base at 0, north is -z. */
export interface Landmark {
  id: string; placeId: string;
  sizeFt: number;
  /** level 0 near, 1 mid, 2 far silhouette. Merge by role: at most 6 draw calls a level. Write it as `*build` and
   *  `yield` every half millisecond or so of work: a model built in one go stops the picture. */
  build(level: 0 | 1 | 2, style: StylePack): Object3D | Generator<void, Object3D>;
}
