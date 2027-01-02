// The ground. One grid is drawn many times in a single call, each copy a quarter of a tile, with heights and
// cover read from three texture arrays that hold one tile a layer. tree.ts picks the tiles, prepare.ts makes them.
import {
  BufferAttribute, DataArrayTexture, DataTexture, Frustum, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute,
  LinearFilter, Mesh, RedFormat, RGBAFormat, RGFormat, Sphere, Vector3, UnsignedByteType, type NodeMaterial, type PixelFormat, type TextureDataType, type WebGPURenderer,
} from 'three/webgpu';
import { sightOf } from '../../core/view';
import { renderGroup, uniform } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type Place, type Quality, type ServiceLayer, type StylePack, type Terrain, type XY } from '../../contracts';
import { globe } from '../../core/globe';
import { late } from '../../core/motion';
import { SHALLOW } from '../../core/caves';
import { dryRadius, floorFt, hollowsNear, knowHollows, type Hollow } from '../../core/hollows';
import { laidOver, type Pad } from '../../core/pad';
import { bound } from '../../core/bound';
import { hillsIn, hillsNear, type Raised } from '../../core/hills';
import { padsOf } from '../../core/pads';
import { finerNear, lookOfShaped, shapedNear, type Shaped } from '../../core/reshape';
import { shapedIn } from '../../core/reshape/dated';
import { updateWays } from '../../core/waypaint';
import { fetchTile, tileSize, tileSource, TILE_STRIDE } from '../../core/tiles';
import { isWorked } from '../../farmland/plots';
import { setLands, standAt } from '../../farmland/shader';
import { farmedOf } from '../../farmland/tilth';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import type { When } from '../../story/when';
import { Beds } from './beds';
import { Channels } from './channels';
import { ReliefMap } from './relief';
import { terrainMaterial, type TerrainUniforms } from './material';
import { sample, type Kept, type KeptTile } from './keep';
import { isFarmed } from './prepare';
import { drawnFt } from './surface';
import { TileTree, type Node, type View } from './tree';
import { Workshop } from './workshop';

const N = TILE_STRIDE;
const FADE_SECONDS = 0.35;
/** How long land takes that the story changes, from its old shape to the new one. */
const CHANGE_SECONDS = 2.5;
const MAX_PATCHES = 1024;
/** Fast flight: this many times the height above ground in a second. A finger dragging the ground stays below it. */
const HURRY = 6;
/** Seconds of flight to load ahead. */
const AHEAD = 1.2;
/** Cells along a patch. elevFt() reads the same triangles, so things stand on the ground as it is drawn. */
export const GRID = 24;
/** Where a patch lies in the tiles two, three and four depths up, which tell how the land lies as a whole
 *  (Surface.broad). A tile's ancestors are loaded as long as it is. */
const ABOVE = ['aAbove2', 'aAbove3', 'aAbove4'] as const;
/** reach: see tree.ts. With quality.ts's maxTiles it leaves room for the tiles all round the camera. growTo: finest depth grown where nothing is baked. */
const TIERS: Record<Quality['tier'], { reach: number; growTo: number; uploads: number }> = {
  low: { reach: 1.5, growTo: 11, uploads: 2 },
  mid: { reach: 1.7, growTo: 12, uploads: 2 },
  high: { reach: 2.2, growTo: 12, uploads: 3 },
};

const watchers = new Set<Parameters<Terrain['onRefine']>[0]>();
let ctx: Ctx | undefined;
let tree: TileTree, shop: Workshop, renderer: WebGPURenderer;
let mesh: Mesh<InstancedBufferGeometry, NodeMaterial>;
let uniforms: TerrainUniforms;
let tier = TIERS.low, reach = 0, frame = 0, fetching = 0, stopQuality = () => {}, stopStory = () => {}, disposed = false;
let hurried = false, last = { x: 0, y: 0, up: 0 };
/** Miles a second, smoothed, in the scene's axes. */
const pace = { x: 0, z: 0, up: 0 };
let pads: Pad[] = [], hills: Raised[] = [];
/** Holes in the land, those that are open at the map's date, land that a place shapes for itself, and a number that changes with them. */
let hollows: Hollow[] = [], open: Hollow[] = [], shaped: Shaped[] = [], era = 0, behind = false, shallow: Place | undefined;
let channels: Channels, relief: ReliefMap, beds: Beds;
let limit = 0;                      // tiles held at once
const free: number[] = [];          // unused texture layers
const finished: Node[] = [];        // prepared, waiting for upload
const frustum = new Frustum(), corner = new Vector3(), ball = new Sphere();

const service: Terrain = {
  elevFt(p) {
    const n = ctx && tree?.finest(p);
    return n ? drawnFt(n.id, n.data!, GRID, tree.wrappedX, p[1]) + laidOver(pads, tree.wrappedX, p[1]) : 0;
  },
  cover(p) {
    const n = ctx && tree?.finest(p);
    if (!n) return null;
    const size = tileSize(n.id.z), step = size / 256, d = n.data!;
    const c = Math.round((tree.wrappedX - n.id.tx * size) / step) + 1, r = Math.round(((n.id.ty + 1) * size - p[1]) / step) + 1;
    const i = r * N + c;
    const wood = sample(d.trees, i), much = d.tilled ? sample(d.tilled, i) : 0, trees = wood / 255, tilled = isFarmed(wood, much) ? much / 255 : 0;
    return { biome: sample(d.biome, i), trees: trees && isWorked(tree.wrappedX, p[1], tilled) ? 0 : trees, tilled, shore: ((sample(d.shore, i) - 128) / 16) * step };
  },
  onRefine(cb) { watchers.add(cb); return () => { watchers.delete(cb); }; },
};

// ---------- Drawing
/** A flat grid with a flap hanging from its rim. z is 1 on the flap. */
export function grid(cells: number): InstancedBufferGeometry {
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
    g.setAttribute(name, new InstancedBufferAttribute(new Float32Array(MAX_PATCHES * size), size));
  }
  // In one buffer, as a graphics card promises only eight.
  const above = new InstancedInterleavedBuffer(new Float32Array(MAX_PATCHES * 12), 12);
  ABOVE.forEach((name, k) => g.setAttribute(name, new InterleavedBufferAttribute(above, 4, k * 4)));
  g.instanceCount = 0;
  return g;
}

const dress = (style: StylePack) => terrainMaterial(style, uniforms, GRID);

function draw(time: number) {
  const g = mesh.geometry, of = (name: string) => g.getAttribute(name) as InstancedBufferAttribute;
  const patch = of('aPatch'), own = of('aOwn'), far = of('aFar'), more = of('aMore'), clip = of('aClip'), above = (g.getAttribute(ABOVE[0]) as InterleavedBufferAttribute).data as InstancedInterleavedBuffer;
  const count = Math.min(tree.patches.length, MAX_PATCHES), cells = GRID;
  for (let i = 0; i < count; i++) {
    const { node: n, quarter: q, x0, z0, size, clip0, clip1 } = tree.patches[i];
    const u = (q & 1) * 128, v = (1 - (q >> 1)) * 128, p = n.parent;
    patch.setXYZW(i, x0, z0, size / cells, reach * tileSize(n.id.z));
    own.setXYZW(i, u, v, 128 / cells, n.layer);
    if (n.was) far.setXYZW(i, u, v, 128 / cells, n.was.layer);
    else if (p) far.setXYZW(i, (n.id.tx & 1) * 128 + u / 2, (1 - (n.id.ty & 1)) * 128 + v / 2, 64 / cells, p.layer);
    else far.setXYZW(i, u, v, 128 / cells, n.layer);
    more.setXYZ(i, n.baseFt, (n.was ?? p ?? n).baseFt, Math.min(1, n.was ? (time - n.was.since) / CHANGE_SECONDS : (time - n.readyAt) / FADE_SECONDS));
    let at: Node = n, x = u, y = v, side = 128;
    for (let up = 1; up <= 4; up++) {
      if (at.parent) { x = (at.id.tx & 1) * 128 + x / 2; y = (1 - (at.id.ty & 1)) * 128 + y / 2; side /= 2; at = at.parent; }
      if (up > 1) above.array.set([x, y, side / cells, at.layer], i * 12 + (up - 2) * 4);
    }
    clip.setXYZW(i, clip0, clip1, (n.id.tx & 63) * 256, (-n.id.ty & 63) * 256);
  }
  g.instanceCount = count;
  for (const a of [patch, own, far, more, clip, above]) {
    a.clearUpdateRanges();
    a.addUpdateRange(0, count * ('stride' in a ? a.stride : a.itemSize));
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

const job = (n: Node, png: Uint8Array | null) => ({ id: n.id, png, parent: n.open || !n.baked ? n.parent?.data ?? null : null, open: n.open, plain: n.id.z > tree.growTo, pads, hills: hillsNear(hills, n.id), hollows: hollowsNear(open, n.id), shaped: shapedNear(shaped, n.id), channels: channels.near(n.id), relief: relief.near(n.id), roads: beds.near(n.id) });
/** Does the story change anything in this tile, or in any that lie in it? */
const dated = ({ id }: Node, within = false) => hollowsNear(hollows, id).length > 0 || shapedNear(shaped, id, within).length > 0;

async function make(n: Node, time: number) {
  n.state = 'preparing';
  n.era = era;
  try {
    n.prepared = await shop.run(job(n, n.png));
    n.png = null;
    n.state = 'prepared';
    finished.push(n);
  } catch (e) { if (!disposed) report(n, e, time); }
}

/** The story has opened or closed a hole, or given a place other land. */
function redate(now: When, settled: boolean) {
  if (!settled) return;
  const then = hollows.filter((h) => stateOf(h.place, now) === 'gone'), forms = shapedIn(ctx!.world, now);
  if (then.length === open.length && then.every((h) => open.includes(h)) && lookOfShaped(forms) === lookOfShaped(shaped)) return;
  open = then;
  shaped = forms;
  era++;
  behind = true;
}
const remade: { n: Node; from: Kept; made: KeptTile; era: number }[] = [];
let remaking = 0, turning: Node[] = [];
/** Makes loaded tiles again that are behind the date. What they show stays until all are made, and then they turn into their
 *  new shape together, a few each frame. What a tile grows from holds nothing of the story, so they can be made in any order. */
function catchUp(time: number, most: number) {
  behind = false;
  let waits = remaking > 0;
  const look = (n: Node) => {
    if (!dated(n, true)) return;
    if (n.state !== 'ready') { behind ||= n.state === 'preparing' || n.state === 'prepared'; return; }
    if (n.era !== era && dated(n)) {
      behind = true;
      if (!n.again) { waits ||= n.tries < 4; if (time >= n.retryAt && remaking < 6) void remake(n, time); }
    }
    for (const k of n.kids) if (k) look(k);
  };
  tree.roots.forEach(look);
  while (!waits && most-- > 0 && remade.length) {
    const { n, from, made, era: its } = remade.shift()!;
    n.again = false;
    n.tries = 0;
    if (n.tree !== tree || n.state !== 'ready' || n.data !== from || its !== era) continue; // let go meanwhile, or too old already
    // Both shapes are needed while the one turns into the other. Without room for that it changes at once.
    const old = n.was || free.length ? null : tree.oldest(frame, true), spare = n.was ? undefined : free.pop() ?? (old && old !== n ? letGo(old) : undefined);
    if (spare !== undefined) { n.was = { layer: n.layer, baseFt: n.baseFt, since: time }; turning.push(n); }
    show(n, made, spare ?? n.layer);
    n.era = its;
    tell(n);
  }
}
async function remake(n: Node, time: number) {
  const from = n.data!, its = era, source = n.baked ? tileSource(n.id, ctx!.world.meta.tiles[n.key]) : null;
  n.again = true;
  remaking++;
  try { remade.push({ n, from, made: await shop.run(job(n, source && await fetchTile(ctx!.asset(source.path), source))), era: its }); }
  catch (e) { n.again = false; n.retryAt = time + 2 ** ++n.tries; if (!disposed && n.tries === 4) console.warn(`Tile ${n.key} could not be made again`, e); }
  remaking--;
}

/** Lets the other layers know that elevFt() has changed inside a tile. */
function tell({ id: { z, tx, ty } }: Node) {
  const s = tileSize(z);
  for (const cb of watchers) {
    try { cb(tx * s, ty * s, (tx + 1) * s, (ty + 1) * s); } catch (e) { console.error('A layer failed to re-seat itself', e); }
  }
}

const held = () => uniforms.ground.image.depth - free.length;

function letGo(n: Node): number {
  const { layer } = n;
  if (n.was) free.push(n.was.layer);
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

/** Brings a tile's contents to the graphics card. */
function show(n: Node, p: KeptTile, layer: number) {
  corner.set(0, 0, layer);
  for (const part of ['height', 'ground', 'cover'] as const) {
    const to = uniforms[part], from = new DataTexture(p[part], N, N, to.format as PixelFormat, to.type);
    from.needsUpdate = true;
    renderer.copyTextureToTexture(from, to, null, corner);
    from.dispose();
  }
  Object.assign(n, { data: p.data, layer, range: p.range, baseFt: p.baseFt, land: p.land });
}

function upload(n: Node, time: number): boolean {
  const p = n.prepared;
  if (!p || n.tree !== tree) return false; // from before the GPU's memory was lost
  if (n.wanted < frame - 1 || (n.parent && n.parent.state !== 'ready')) { tree.drop(n); return false; } // the camera has moved on
  const layer = layerFor(n);
  if (layer === undefined) { tree.drop(n); return false; }
  show(n, p, layer);
  Object.assign(n, { state: 'ready', prepared: null, readyAt: time, tries: 0 });
  tell(n);
  return true;
}

function stream(time: number, dt: number) {
  // Slow frames take in more tiles each, so loading takes no longer in seconds.
  const most = Math.min(12, Math.ceil(tier.uploads * dt * 50)), unseen: Node[] = [];
  let left = most;
  while (left > 0 && finished.length) {
    const n = finished.shift()!;
    if (n.used < frame && n.wanted === frame) unseen.push(n);
    else if (upload(n, time)) left--;
  }
  if (turning.length) turning = turning.filter((n) => {
    if (n.was && time - n.was.since > CHANGE_SECONDS) { free.push(n.was.layer); n.was = null; }
    return n.was;
  });
  if (behind) catchUp(time, most * 4);
  // Tiles out of view wait for a frame with nothing better to do.
  for (let spare = left === most ? Math.ceil(most / 2) : 0; spare > 0 && unseen.length;) if (upload(unseen.shift()!, time)) spare--;
  finished.unshift(...unseen);
  while (held() > limit) { // the device dropped to a lower tier
    const old = tree.oldest(frame, false);
    if (!old) break;
    free.push(letGo(old));
  }
  if (frame % 600 === 0) tree.sweep(frame - 600);
  // Tiles out of view are fetched only into room that nothing in view needs, and not in fast flight, which
  // would leave most of them behind before anyone turned to look. Those it is heading for are the exception.
  let room = limit - tree.held - tree.missing - 2, siblings: Node | null = null;
  for (const n of tree.wants) {
    if (n.used !== frame && ((hurried && n.ahead !== frame) || room-- <= 0)) break;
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
  tree.finer = (id) => finerNear(shaped, id);
  finished.length = free.length = remade.length = turning.length = 0;
  for (let i = uniforms.ground.image.depth - 1; i >= 0; i--) free.push(i);
}

function applyQuality(q: Quality) {
  tier = TIERS[q.tier];
  reach = tier.reach;
  tree.growTo = tier.growTo;
  limit = Math.min(q.maxTiles, uniforms.ground.image.depth);
  mesh.geometry.dispose();
  mesh.geometry = grid(GRID);
  mesh.material.dispose();
  mesh.material = dress(ctx!.style);
}

const view: View = {
  frame: 0, space: null!, eyeX: 0, eyeZ: 0, eyeUp: 0, reach: 0, soon: { x: 0, z: 0, up: 0 },
  sees(x0, y0, z0, x1, y1, z1) {
    const { origin } = ctx!.space; // a ball round the whole square, which is part of a fixed grid
    ball.radius = globe!.ball(origin[0] + x0, origin[1] - z1, x1 - x0, z1 - z0, y0, y1, ball.center);
    if (globe!.behind(ball.center, ball.radius)) return false;
    ball.center.add(ctx!.camera.position);
    return frustum.intersectsSphere(ball);
  },
};

function look(dt: number) {
  const { camera, space } = ctx!, eye = camera.position;
  const under = floorFt(space.toWorld(eye.x, eye.z), service.elevFt(space.toWorld(eye.x, eye.z))) / FEET_PER_MILE * space.exaggeration;
  sightOf(camera, frustum);
  Object.assign(view, { frame, space, eyeX: eye.x, eyeZ: eye.z, eyeUp: Math.max(0.02, eye.y - under), reach });
  Object.assign(uniforms.eye.value, { x: eye.x, y: view.eyeUp, z: eye.z });
  for (const h of hollows) { const at = space.toScene([h.x, h.y]); uniforms.hollow.value.set(at.x, at.z, dryRadius(h)); } // one so far
  if (shallow) { const at = space.toScene(shallow.pos as XY); uniforms.cave.value.set(at.x, at.z, SHALLOW[shallow.id]); }
  const [x, y] = space.toWorld(eye.x, eye.z), lap = ctx!.world.meta.xMax - ctx!.world.meta.xMin;
  let dx = x - last.x;
  dx -= Math.round(dx / lap) * lap;
  const step = Math.hypot(dx, y - last.y), ease = Math.min(1, dt * 6), jumped = step > view.eyeUp;
  hurried = step > HURRY * view.eyeUp * dt;
  // Where the camera will be by the time a tile asked for now has come. Never so far that it crowds out what is near.
  const to = (speed: number, by: number) => (jumped || !(dt > 0) ? 0 : speed + (by / dt - speed) * ease);
  Object.assign(pace, { x: to(pace.x, dx), z: to(pace.z, last.y - y), up: to(pace.up, view.eyeUp - last.up) });
  const k = Math.min(AHEAD, (4 * view.eyeUp) / (Math.hypot(pace.x, pace.z) || 1));
  Object.assign(view.soon, { x: eye.x + pace.x * k, z: eye.z + pace.z * k, up: Math.max(view.eyeUp * 0.4, Math.min(view.eyeUp, view.eyeUp + pace.up * k)) });
  if (bound.to) { // somebody on a trip will be at its end
    const { pos, up } = bound.to, at = space.toScene(pos);
    Object.assign(view.soon, { x: at.x, z: at.z, up: Math.max(0.02, up * space.exaggeration - (service.elevFt(pos) / FEET_PER_MILE) * space.exaggeration) });
  }
  last = { x, y, up: view.eyeUp };
  tree.select(view);
}

const terrain: ServiceLayer<Terrain> = {
  name: 'terrain', service,
  async init(c) {
    ctx = c;
    renderer = c.renderer;
    pads = [...padsOf(c.world).values()];
    hills = hillsIn(c.world);
    hollows = knowHollows(c.world);
    shallow = c.world.places.find((p) => p.id in SHALLOW); // one so far
    redate(story.now, true);
    stopStory = story.on(redate);
    channels = new Channels(c.world);
    relief = new ReliefMap(c.world);
    beds = new Beds(c.world);
    const depth = Math.min(c.quality.maxTiles, (renderer.backend as unknown as { device: GPUDevice }).device.limits.maxTextureArrayLayers); // see core/app.ts
    const array = (format: PixelFormat, type: TextureDataType) => {
      const t = new DataArrayTexture(null, N, N, depth);
      t.format = format;
      t.type = type;
      t.magFilter = t.minFilter = LinearFilter; // the shader reads biomes one sample at a time, which never blends
      t.source.dataReady = false; // reserve the memory only: tiles are copied in one by one
      t.needsUpdate = true;
      return t;
    };
    uniforms = { height: array(RedFormat, HalfFloatType), ground: array(RGBAFormat, UnsignedByteType), cover: array(RGFormat, UnsignedByteType), eye: uniform(new Vector3()).setGroup(renderGroup), hollow: uniform(new Vector3()).setGroup(renderGroup), cave: uniform(new Vector3()).setGroup(renderGroup) };
    empty();
    shop = new Workshop(c.quality.tier === 'high' ? 3 : 2, farmedOf(c.world));
    setLands(c.world);
    mesh = new Mesh(grid(GRID), dress(c.style));
    mesh.frustumCulled = false;
    c.scene.add(mesh);
    applyQuality(c.quality);
    stopQuality = c.bus.on('quality', applyQuality);
  },
  update({ time, dt }) {
    standAt(ctx!.space.origin, ctx!.world.meta);
    frame++;
    look(dt);
    updateWays(ctx!, view.eyeUp, dt);
    stream(time, dt);
    late.ground = tree.missing + Number(behind);
    draw(time);
    // Too much for this device? Draw detail a little less far out, until it fits. This must not depend on what is
    // in view: everything round the camera stays loaded, so that turning it changes nothing on the ground.
    if (tree.around > limit * 0.96) reach = Math.max(0.8, reach * 0.99);
    else if (tree.around < limit * 0.85) reach = Math.min(tier.reach, reach * 1.005);
  },
  restyle(style) {
    mesh.material.dispose();
    mesh.material = dress(style);
  },
  dispose() {
    disposed = true;
    stopQuality();
    stopStory();
    shop.dispose();
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    uniforms.height.dispose();
    uniforms.ground.dispose();
    uniforms.cover.dispose();
    ctx = undefined;
  },
};
export default terrain;
