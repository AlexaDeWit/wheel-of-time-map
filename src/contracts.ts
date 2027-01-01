// Shared contracts for the fly-through. Owned by the foundation piece (F).
// Everyone imports from here; nobody else edits it. Ask F's thread for a change.
import type { Camera, Material, Object3D, Scene, Texture, WebGLRenderer } from 'three';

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
  /** One vertical exaggeration for the whole scene; it varies with camera altitude. Never hard-code another. */
  readonly exaggeration: number;
  /** One size multiplier for buildings, trees and landmarks; it also varies with camera altitude. */
  readonly propScale: number;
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
  tiles: Record<string, string>;       // "z/tx/ty" -> content hash, or a place in a pack once published:
                                       // read it with tileSource() in core/tiles. Depth differs by area and by spot
  areas: Area[];
  spots: Spot[];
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
/** An invented detail that fills what the books leave open. */
export interface Fill {
  what: string; why: string;            // why it suits this place and its culture
  basis: 'history' | 'guess';
  src: HistorySource[];                 // required for 'history'
}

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
}
export interface World { meta: WorldMeta; places: Place[]; lines: Line[]; regions: Region[] }

// ---------- Runtime services ----------
export interface Terrain {
  /** Height in feet of what one stands on: the ground exactly as drawn near the camera, from the finest loaded tile,
   *  or a landmark's own ground laid over it (core/pad.ts). Never throws; sea level if nothing is loaded.
   *  Missing fine tiles are normal: use the finest ancestor that exists. Any x is fine: it wraps. */
  elevFt(p: XY): number;
  /** What the ground is, from the finest loaded tile, or null if none is loaded. `trees` is 0..1 and `shore` is
   *  miles from the shore, positive on land, reaching 8 samples of that tile at most. As cheap as elevFt. */
  cover(p: XY): { biome: Biome; trees: number; shore: number } | null;
  /** Fires when elevFt() changes in an area, because it sharpened or its finest tile was let go. */
  onRefine(cb: (minX: number, minY: number, maxX: number, maxY: number) => void): () => void;
}
export interface Flight {
  readonly pos: XY;
  /** Camera height above sea level in scene units, so ground at exaggeration e sits at elevFt / 6000 * e. */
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
  renderer: WebGLRenderer; scene: Scene; camera: Camera; ui: HTMLElement;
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
  | 'trunk' | 'leaf' | 'road' | 'sail' | 'blighted';

/** The only place a visual style lives: src/styles/<id>/index.ts.
 *  Layers own shape and position. The pack owns colour, light, line and texture. */
export interface StylePack {
  id: string; name: string;
  /** GLSL ES 3.00 chunks, spliced into shaders that the layers own. */
  glsl: {
    /** Helpers shared by the chunks below. */
    common: string;
    /** vec4 styleTerrain(Surface s) */
    terrain: string;
    /** vec4 styleWater(Surface s, float depthFt, float flow) */
    water: string;
    /** vec3 styleSky(vec3 dir) */
    sky: string;
    /** vec3 styleHaze(vec3 color, float miles, vec3 dir) */
    haze: string;
    /** Optional full-screen pass: vec4 stylePost(vec2 uv). Reads tColor, tDepth. Skipped when quality.post is false. */
    post?: string;
    /** Optional. vec4 styleSmoke(vec2 p, float miles): a whole plume, p in vent radii across the view from the vent;
     *  miles is from the eye to the vent, the same for the whole plume. Linear colour, alpha 0 or 1. The chunk declares
     *  uPuffs[18] (vec3: x, y, radius, youngest first), uPuffAge (vec3: the youngest's age 0..1, how much older each
     *  next one is, the youngest's number) and uVentMiles (float: the vent's radius in miles). */
    smoke?: string;
    /** Optional. vec4 styleCloud(vec2 at, vec2 middle, float radius, float seed, float miles): one billow of a cloud
     *  bank. `at` is this pixel's place in the bank's picture plane, in miles; middle and radius place the billow
     *  there; seed is a whole number that differs between neighbours; miles is from the eye to the bank's centre, the
     *  same for the whole bank. Linear colour, alpha 0 or 1. */
    cloud?: string;
  };
  uniforms: Record<string, { value: unknown }>;
  textures?: () => Promise<Record<string, Texture>>;
  /** Materials for buildings, trees and landmarks, cached by role and tint. With `instanced`, the layer
   *  passes the result through seated() in core/shader.ts, so keep three's <project_vertex> chunk. A style may vary
   *  colour from one instance to the next, by the instanced attribute `aSeed` (above 0, up to 1) or else by the
   *  matrix's place. A layer whose matrices are measured from the camera must give `aSeed`. */
  material(role: Role, opts?: { tint?: string; instanced?: boolean }): Material;
  biomeColor: Record<Biome, string>;
  roads: { color: string; dash?: [number, number]; minPixels: number };
  /** CSS custom properties for labels, cards and controls. */
  css: Record<string, string>;
  labelFont: { family: string; url?: string };
  sun: { dir: [number, number, number]; color: string; intensity: number; ambient: string };
  update?(f: Frame): void;
}

/** Injected ahead of the style chunks by the terrain and water layers. */
export const SURFACE_GLSL = /* glsl */ `
struct Surface {
  vec2 world;      // miles, wrapped to 1024 so patterns stay precise
  vec3 normal;     // after vertical exaggeration
  float elevFt;
  float slope;     // 0 flat, 1 vertical, before exaggeration
  float shore;     // samples from the shore, positive on land
  float trees;     // 0..1
  float guess;     // 0 well sourced, 1 guessed
  float viewMiles;
  int biomeA; int biomeB; float biomeMix;
  vec3 baseColor;  // biomeColor of A and B, already mixed
};`;

// ---------- Landmarks ----------
/** src/landmarks/<id>/index.ts, default export. Units: feet, y up, base at 0, north is -z. */
export interface Landmark {
  id: string; placeId: string;
  sizeFt: number;
  /** level 0 near, 1 mid, 2 far silhouette. Merge by role: at most 6 draw calls a level. */
  build(level: 0 | 1 | 2, style: StylePack): Object3D;
}
