<<<<<<< HEAD
// STUB, owned by the Terrain piece. Loads every tile and draws each one wherever nothing finer exists.
// It has no level of detail and shows cracks where depths meet. Its elevFt() is exact enough to build on.
import { BufferAttribute, BufferGeometry, Color, Mesh, type Node, type NodeMaterial } from 'three/webgpu';
import { attribute, dot, float, int, positionGeometry, sqrt, uniformArray, varying, vec3, vec4 } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type ServiceLayer, type StylePack, type Terrain, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { modelAt, sceneUniforms, sight, styledMaterial, surface, tilted, toClip, type V3 } from '../../core/shader';
=======
// The ground. One grid is drawn many times in a single call, each copy a quarter of a tile, with heights and
// cover read from two texture arrays that hold one tile a layer. tree.ts picks the tiles, prepare.ts makes them.
>>>>>>> 6e20f473ff8f8a88335f7a50ef3e6ca10aa610acc6d2a14a70e9f02a2ae74e08
import {
  BufferAttribute, DataArrayTexture, DataTexture, Frustum, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, Matrix4, Mesh, RGBAFormat, Box3, Vector3, DynamicDrawUsage, UnsignedByteType, type ShaderMaterial, type TextureDataType, type WebGLRenderer,
} from 'three';
import { FEET_PER_MILE, type Ctx, type Quality, type ServiceLayer, type StylePack, type Terrain } from '../../contracts';
import { fetchTile, sampleHeightFt, tileSize, tileSource, TILE_STRIDE } from '../../core/tiles';
import { terrainMaterial, type TerrainUniforms } from './material';
import { TileTree, type Node, type View } from './tree';
import { Workshop } from './workshop';

const N = TILE_STRIDE;
const FADE_SECONDS = 0.35;
const MAX_PATCHES = 1024;
/** grid: cells along a patch. reach: see tree.ts. growTo: finest depth grown where nothing is baked. */
const TIERS: Record<Quality['tier'], { grid: number; reach: number; growTo: number; triangles: number; uploads: number }> = {
  low: { grid: 24, reach: 1.9, growTo: 11, triangles: 230_000, uploads: 2 },
  mid: { grid: 24, reach: 2.2, growTo: 12, triangles: 500_000, uploads: 2 },
  high: { grid: 24, reach: 2.7, growTo: 12, triangles: 1_000_000, uploads: 3 },
};

const watchers = new Set<Parameters<Terrain['onRefine']>[0]>();
let ctx: Ctx | undefined;
<<<<<<< HEAD
let material: NodeMaterial;
=======
let tree: TileTree, shop: Workshop, renderer: WebGLRenderer;
let mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
let uniforms: TerrainUniforms;
let tier = TIERS.low, reach = 0, frame = 0, fetching = 0, stopQuality = () => {}, disposed = false;
let limit = 0;                      // tiles held at once
const free: number[] = [];          // unused texture layers
const finished: Node[] = [];        // prepared, waiting for upload
const at = { x: 0, y: 0, z: 0 };
const frustum = new Frustum(), matrix = new Matrix4(), box = new Box3(), corner = new Vector3();
>>>>>>> 6e20f473ff8f8a88335f7a50ef3e6ca10aa610acc6d2a14a70e9f02a2ae74e08

const service: Terrain = {
  elevFt(p) {
    const n = ctx && tree?.finest(p);
    return n ? sampleHeightFt(n.id, n.data!, tree.wrappedX, p[1]) : 0;
  },
  cover(p) {
    const n = ctx && tree?.finest(p);
    if (!n) return null;
    const size = tileSize(n.id.z), step = size / 256, d = n.data!;
    const c = Math.round((tree.wrappedX - n.id.tx * size) / step) + 1, r = Math.round(((n.id.ty + 1) * size - p[1]) / step) + 1;
    const i = r * N + c;
    return { biome: d.biome[i], trees: d.trees[i] / 255, shore: ((d.shore[i] - 128) / 16) * step };
  },
  onRefine(cb) { watchers.add(cb); return () => { watchers.delete(cb); }; },
};

// ---------- Drawing
/** A flat grid with a flap hanging from its rim. z is 1 on the flap. */
function grid(cells: number): InstancedBufferGeometry {
  const pos: number[] = [], index: number[] = [], w = cells + 1;
  for (let r = 0; r < w; r++) for (let c = 0; c < w; c++) pos.push(c, r, 0);
  for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) {
    const a = r * w + c, b = a + w;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const rim: number[] = [];           // clockwise seen from above
  for (let c = 0; c < cells; c++) rim.push(c);
  for (let r = 0; r < cells; r++) rim.push(r * w + cells);
  for (let c = cells; c > 0; c--) rim.push(cells * w + c);
  for (let r = cells; r > 0; r--) rim.push(r * w);
  const low = pos.length / 3;
  for (const v of rim) pos.push(pos[v * 3], pos[v * 3 + 1], 1);
  rim.forEach((v, i) => {
    const j = (i + 1) % rim.length;
    index.push(v, rim[j], low + i, rim[j], low + j, low + i);
  });
  const g = new InstancedBufferGeometry();
  g.setIndex(index).setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  for (const [name, size] of [['aPatch', 4], ['aOwn', 4], ['aFar', 4], ['aMore', 3], ['aClip', 4]] as const) {
    g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(MAX_PATCHES * size), size).setUsage(DynamicDrawUsage));
  }
  g.instanceCount = 0;
  return g;
}

<<<<<<< HEAD
function makeMaterial(style: StylePack): NodeMaterial {
  const colours = uniformArray(Object.values(style.biomeColor).map((c) => new Color(c)), 'color');
  const grad = attribute<'vec2'>('aGrad', 'vec2'), info = attribute<'vec4'>('aInfo', 'vec4'), elev = positionGeometry.y;
  const at = modelAt(vec3(positionGeometry.x, 0, positionGeometry.z)), scene = vec3(at.x, elev.div(6000).mul(sceneUniforms.uExaggeration), at.z);
  const biome = int(info.x.add(0.5)), vScene = varying(scene), vGrad = varying(grad), vInfo = varying(info), vElev = varying(elev), vBase = varying(colours.element(biome) as unknown as V3);
  const vBiome = varying(biome) as unknown as Node<'int'>;
  (vBiome as any).setInterpolation('flat', 'first');
  return styledMaterial({
    clip: toClip(scene),
    color: () => {
      const { miles, dir } = sight(vScene);
      const c = style.shade.terrain(surface(vScene, miles, {
        normal: tilted(vGrad.x, vGrad.y), elevFt: vElev, slope: float(1).sub(float(1).div(sqrt(dot(vGrad, vGrad).add(1)))),
        shore: vInfo.z, trees: vInfo.y, guess: vInfo.w, biomeA: vBiome, baseColor: vBase,
      })).toVar();
      return vec4(style.shade.haze(c.rgb, miles, dir), c.a);
    },
  });
=======
function dress(style: StylePack) {
  const m = terrainMaterial(style, uniforms);
  m.defines = { ...m.defines, GRID: `${tier.grid}.0` };
  return m;
}

function draw(time: number) {
  const g = mesh.geometry, of = (name: string) => g.getAttribute(name) as InstancedBufferAttribute;
  const patch = of('aPatch'), own = of('aOwn'), far = of('aFar'), more = of('aMore'), clip = of('aClip');
  const count = Math.min(tree.patches.length, MAX_PATCHES), cells = tier.grid;
  for (let i = 0; i < count; i++) {
    const { node: n, quarter: q, x0, z0, size, clip0, clip1 } = tree.patches[i];
    const u = (q & 1) * 128, v = (1 - (q >> 1)) * 128, p = n.parent;
    patch.setXYZW(i, x0, z0, size / cells, reach * tileSize(n.id.z));
    own.setXYZW(i, u, v, 128 / cells, n.layer);
    if (p) far.setXYZW(i, (n.id.tx & 1) * 128 + u / 2, (1 - (n.id.ty & 1)) * 128 + v / 2, 64 / cells, p.layer);
    else far.setXYZW(i, u, v, 128 / cells, n.layer);
    more.setXYZ(i, n.baseFt, (p ?? n).baseFt, Math.min(1, (time - n.readyAt) / FADE_SECONDS));
    clip.setXYZW(i, clip0, clip1, (n.id.tx & 63) * 256, (-n.id.ty & 63) * 256);
  }
  g.instanceCount = count;
  for (const a of [patch, own, far, more, clip]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, count * a.itemSize);
    a.needsUpdate = true;
  }
}

// ---------- Streaming
function report(n: Node, e: unknown, time: number) {
  n.state = 'failed';
  n.retryAt = time + 2 ** ++n.tries;
  if (n.tries === 4) console.error(`Tile ${n.key} will not load`, e);
}

async function fetchPng(n: Node, time: number) {
  n.state = 'fetching';
  fetching++;
  try {
    const source = tileSource(n.id, ctx!.world.meta.tiles[n.key]);
    n.png = await fetchTile(ctx!.asset(source.path), source);
    n.state = 'fetched';
  } catch (e) { report(n, e, time); }
  fetching--;
}

async function make(n: Node, time: number) {
  n.state = 'preparing';
  try {
    n.prepared = await shop.run({ id: n.id, png: n.png, parent: n.open || !n.baked ? n.parent?.data ?? null : null, open: n.open });
    n.png = null;
    n.state = 'prepared';
    finished.push(n);
  } catch (e) { if (!disposed) report(n, e, time); }
}

/** Lets the other layers know that elevFt() has changed inside a tile. */
function tell({ id: { z, tx, ty } }: Node) {
  const s = tileSize(z);
  for (const cb of watchers) {
    try { cb(tx * s, ty * s, (tx + 1) * s, (ty + 1) * s); } catch (e) { console.error('A layer failed to re-seat itself', e); }
  }
}

const held = () => uniforms.tGround.value.image.depth - free.length;

function letGo(n: Node): number {
  const { layer } = n;
  tree.drop(n);
  tell(n);
  return layer;
}

/** Finds a texture layer, letting go of a tile if it must. */
function layerFor(n: Node): number | undefined {
  if (free.length && held() < limit) return free.pop();
  const old = tree.oldest(frame, n.used !== frame);
  if (!old) return undefined;
  return letGo(old);
}

function upload(n: Node, time: number): boolean {
  const p = n.prepared!;
  if (n.wanted < frame - 1 || (n.parent && n.parent.state !== 'ready')) { tree.drop(n); return false; } // the camera has moved on
  const layer = layerFor(n);
  if (layer === undefined) { tree.drop(n); return false; }
  corner.set(0, 0, layer);
  const ground = new DataTexture(p.ground, N, N, RGBAFormat, HalfFloatType);
  const cover = new DataTexture(p.cover, N, N);
  renderer.copyTextureToTexture(ground, uniforms.tGround.value, null, corner);
  renderer.copyTextureToTexture(cover, uniforms.tCover.value, null, corner);
  Object.assign(n, { state: 'ready', prepared: null, data: p.data, layer, readyAt: time, range: p.range, baseFt: p.baseFt, land: p.land, tries: 0 });
  tell(n);
  return true;
}

function stream(time: number, dt: number) {
  // Slow frames take in more tiles each, so loading takes no longer in seconds.
  for (let left = Math.min(12, Math.ceil(tier.uploads * dt * 50)); left > 0 && finished.length;) if (upload(finished.shift()!, time)) left--;
  while (held() > limit) { // the device dropped to a lower tier
    const old = tree.oldest(frame, false);
    if (!old) break;
    free.push(letGo(old));
  }
  if (frame % 600 === 0) tree.sweep(frame - 600);
  // Tiles out of view are fetched only into room that nothing in view needs.
  let room = limit - tree.held - tree.missing - 2, siblings: Node | null = null;
  for (const n of tree.wants) {
    if (n.used !== frame && room-- <= 0) break;
    if (n.state === 'failed' && time >= n.retryAt) n.state = 'empty';
    if (n.state === 'empty' && n.baked) {
      if (fetching >= 8 && n.parent !== siblings) continue; // four from one parent may travel together
      siblings = n.parent;
      void fetchPng(n, time);
    } else if ((n.state === 'fetched' || (n.state === 'empty' && !n.baked)) && (!n.parent || n.parent.state === 'ready') && shop.load < 6) {
      void make(n, time);
    }
  }
}

/** Starts over with nothing loaded: at the start, and after a phone has taken the GPU's memory back. */
function empty() {
  tree = new TileTree(ctx!.world.meta, tier.growTo);
  finished.length = free.length = 0;
  for (let i = uniforms.tGround.value.image.depth - 1; i >= 0; i--) free.push(i);
}

function applyQuality(q: Quality) {
  tier = TIERS[q.tier];
  reach = tier.reach;
  tree.growTo = tier.growTo;
  limit = Math.min(q.maxTiles, uniforms.tGround.value.image.depth);
  mesh.geometry.dispose();
  mesh.geometry = grid(tier.grid);
  mesh.material.dispose();
  mesh.material = dress(ctx!.style);
}

const view: View = {
  frame: 0, space: null!, eyeX: 0, eyeZ: 0, eyeUp: 0, reach: 0,
  sees(x0, y0, z0, x1, y1, z1) {
    box.min.set(x0, y0, z0);
    box.max.set(x1, y1, z1);
    return frustum.intersectsBox(box);
  },
};

function look() {
  const { camera, space } = ctx!, eye = camera.position;
  const under = Math.max(0, service.elevFt(space.toWorld(eye.x, eye.z))) / FEET_PER_MILE * space.exaggeration;
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  Object.assign(view, { frame, space, eyeX: eye.x, eyeZ: eye.z, eyeUp: Math.max(0.02, eye.y - under), reach });
  Object.assign(uniforms.uEye.value, { x: eye.x, y: view.eyeUp, z: eye.z });
  tree.select(view);
>>>>>>> 6e20f473ff8f8a88335f7a50ef3e6ca10aa610acc6d2a14a70e9f02a2ae74e08
}

const terrain: ServiceLayer<Terrain> = {
  name: 'terrain', service,
  async init(c) {
    ctx = c;
    renderer = c.renderer;
    const depth = Math.min(c.quality.maxTiles, 256); // every WebGL 2 device has 256 layers
    const array = (type: TextureDataType) => {
      const t = new DataArrayTexture(null, N, N, depth);
      t.type = type;
      t.magFilter = t.minFilter = LinearFilter; // the shader reads biomes with texelFetch, which never blends
      t.source.dataReady = false; // reserve the memory only: tiles are copied in one by one
      t.needsUpdate = true;
      return t;
    };
    uniforms = { tGround: { value: array(HalfFloatType) }, tCover: { value: array(UnsignedByteType) }, uEye: { value: at } };
    empty();
    renderer.domElement.addEventListener('webglcontextrestored', empty);
    shop = new Workshop(c.quality.tier === 'high' ? 3 : 2);
    mesh = new Mesh(grid(TIERS[c.quality.tier].grid), dress(c.style));
    mesh.frustumCulled = false;
    c.scene.add(mesh);
    applyQuality(c.quality);
    stopQuality = c.bus.on('quality', applyQuality);
  },
  update({ time, dt }) {
    frame++;
    look();
    stream(time, dt);
    draw(time);
    // Too much for this device? Draw detail a little less far out, until it fits.
    const triangles = tree.patches.length * tier.grid * (tier.grid + 4) * 2;
    if (tree.needed > limit * 0.95 || triangles > tier.triangles) reach = Math.max(0.8, reach * 0.97);
    else if (tree.needed < limit * 0.8 && triangles < tier.triangles * 0.85) reach = Math.min(tier.reach, reach * 1.005);
  },
  restyle(style) {
    mesh.material.dispose();
    mesh.material = dress(style);
  },
  dispose() {
    disposed = true;
    stopQuality();
    renderer.domElement.removeEventListener('webglcontextrestored', empty);
    shop.dispose();
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    uniforms.tGround.value.dispose();
    uniforms.tCover.value.dispose();
    ctx = undefined;
  },
};
export default terrain;
