// Trees, from the tree cover in the terrain's tiles. They stand on one lattice for the whole world, and only
// low flight shows them: from higher up the style's cloth draws the woods, so that no tree is a loose speck on
// it. With distance every second row and column shrinks away while the rest grow to at most four times their size and join into one canopy,
// and at the end the last ones sink into the ground. They stand in woods, never alone on open land.
import { DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector2, Vector3, type BufferGeometry, type Material } from 'three';
import { Biome, FEET_PER_MILE, type Ctx, type Layer, type Role, type StylePack } from '../../contracts';
import { isFilled, type Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { footprints, onFootprint, sector } from '../settlements/footprint';
import { placed } from '../settlements/seat';
import { Sheet, treeFar, treeNear } from '../settlements/shapes';
import { coverAt } from '../settlements/site';

const SPACING = 74 / FEET_PER_MILE;   // between trees up close
const CELLS = 8;                      // trees along a chunk's side
const TOP = 3;                        // coarsest level
/** Tree cover from which there is a wood. */
const WOOD = 0.35;
const BIGGEST = 4;                    // times a tree's own size
const REACH = 7, FARTHEST = 4.2;      // where the last trees sink away: times `near`, and miles
const POWER = 0.75;                   // how fast trees grow with distance
const NEAR = { low: 0.7, mid: 1.2, high: 1.8 } as const;               // miles before they start to
const BUDGET = { low: 2_300, mid: 10_000, high: 20_000 } as const;     // trees drawn at once
/** Within this many miles a tree has its trunk and all its boughs. It counts for as many of the others. */
const DETAIL = { low: 0.12, mid: 0.16, high: 0.25 } as const, WEIGHT = 5;
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;

type Kind = 'broad' | 'conifer' | 'scrub' | 'dead';
const KINDS: Kind[] = ['broad', 'conifer', 'scrub', 'dead'];
const ROLE: Record<Kind, Role> = { broad: 'leaf', conifer: 'leaf', scrub: 'leaf', dead: 'blighted' };
const PLAIN: Partial<Record<Kind, [number, number][]>> = { scrub: [[0.5, -0.1], [0.42, 0.6], [0, 1]] };
function treeShape(kind: Kind, close: boolean): BufferGeometry {
  const rings = PLAIN[kind], needles = kind === 'conifer' || kind === 'dead';
  return rings ? new Sheet().lathe(rings, 5, 0.14).build() : close ? treeNear(needles) : treeFar(needles);
}

/** Even hash of a lattice point, 0 to 1. */
export function dice(i: number, j: number, k: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
/** The coarsest level at which a lattice point still has a tree. */
export function rankOf(i: number, j: number): number {
  const v = i | j;
  return v === 0 ? TOP : Math.min(TOP, 31 - Math.clz32(v & -v));
}

interface Chunk {
  key: string; level: number; i: number; j: number; x: number; y: number; size: number;
  trees: Record<Kind, Float32Array> | null; // x, elevation, z from the chunk's south-west corner in miles; size; turn; rank; shade; seed
  high: number; stale: boolean; seen: number; away: number;
}
const FIELDS = 8;

const HEAD = /* glsl */ `
  uniform vec3 uBase; uniform vec2 uGrow; uniform float uCut;
  attribute float aRank; attribute float aBand;`;
// uGrow: distance where trees start to grow, and how fast.
const PROJECT = /* glsl */ `
  vColor.rgb *= aBand;
  vec3 root = vec3(instanceMatrix[3].x + uBase.x, instanceMatrix[3].y * uExaggeration + uBase.y, instanceMatrix[3].z + uBase.z);
  float away = length(root), big = max(1.0, pow(away / uGrow.x, uGrow.y));
  float stay = clamp(aRank + 1.0 - log2(big), 0.0, 1.0) * (1.0 - smoothstep(uCut * 0.5, uCut, away));
  big = min(big, ${BIGGEST.toFixed(1)});
  vec3 grown = mat3(instanceMatrix) * transformed * big * stay;
  grown.y *= pow(big, -0.5);
  vec4 mvPosition = vec4(mat3(viewMatrix) * (root + grown), 1.0);
  gl_Position = projectionMatrix * mvPosition;`;

let ctx: Ctx, stops: (() => void)[] = [], near: number, limit = 0, timer = 0, drawnNear = 1, dirty = true, shown = '';
const uBase = { value: new Vector3() }, uGrow = { value: new Vector2(1, POWER) }, uCut = { value: 100 };
const chunks = new Map<string, Chunk>(), base = { x: 0, y: 0 };
let queue: Chunk[] = [], tick = 0, pads: Pad[] = [];
interface Drawn { kind: Kind; close: boolean; mesh: InstancedMesh; rank: InstancedBufferAttribute; seed: InstancedBufferAttribute; size: number }
const drawn = new Map<string, Drawn>();
let materials = new Map<Kind, Material>();
const frustum = new Frustum(), view = new Matrix4(), ball = new Sphere(), at = new Vector3();

function makeMaterials(style: StylePack) {
  for (const m of materials.values()) m.dispose();
  materials = new Map(KINDS.map((k) => [k, placed(
    style.material(ROLE[k], { instanced: true, tint: k === 'broad' ? style.biomeColor[Biome.Forest] : k === 'conifer' ? style.biomeColor[Biome.Conifer] : k === 'scrub' ? style.biomeColor[Biome.Hills] : undefined }),
    'tree', { uBase, uGrow, uCut }, HEAD, PROJECT)]));
}

const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin;
const wrapNear = (dx: number) => dx - Math.round(dx / lap()) * lap();
/** The distance at which a level is the finest one needed. */
const reach = (level: number) => (level === 0 ? 0 : near * 2 ** (level / POWER));

function kindAt(biome: Biome, elevFt: number, y: number, r: number): Kind {
  if (biome === Biome.Blight || biome === Biome.BlastedLands) return 'dead';
  if (biome === Biome.Conifer) return r < 0.93 ? 'conifer' : 'broad';
  if (biome === Biome.Desert || biome === Biome.Steppe) return 'scrub';
  if (biome === Biome.Jungle || biome === Biome.Swamp) return 'broad';
  // Needles take over up high and towards the Borderlands.
  const cold = Math.min(1, Math.max(0, (elevFt - 2500) / 4500) + Math.max(0, (y - 150) / 1100));
  return r < cold ? 'conifer' : 'broad';
}

function grow(c: Chunk) {
  const out: Record<Kind, number[]> = { broad: [], conifer: [], scrub: [], dead: [] }, step = 2 ** c.level, p: [number, number] = [0, 0];
  const swell = Math.max(1, (reach(c.level) / 6) ** 0.6), mid = c.size / 2;
  const by = [...footprints.values()].filter((t) => Math.abs(wrapNear(t.pos[0] - c.x - mid)) < mid + t.fields * swell && Math.abs(t.pos[1] - c.y - mid) < mid + t.fields * swell);
  c.high = 0;
  for (let a = 0; a < CELLS; a++) for (let b = 0; b < CELLS; b++) {
    const i = c.i * CELLS * step + a * step, j = c.j * CELLS * step + b * step, rank = rankOf(i, j), wide = SPACING * 2 ** Math.min(rank, 6);
    p[0] = i * SPACING + (dice(i, j, 1) - 0.5) * wide * 0.85; p[1] = j * SPACING + (dice(i, j, 2) - 0.5) * wide * 0.85;
    const cover = coverAt(ctx.terrain, p);
    if (!cover || isFilled(pads, wrapNear(p[0]), p[1]) || cover.shore < 0 || cover.trees < WOOD || cover.biome === Biome.City || dice(i, j, 3) > 0.55 + cover.trees) continue;
    // None among houses and fields: towns plant their own.
    if (by.some((t) => { const dx = wrapNear(p[0] - t.pos[0]), dy = p[1] - t.pos[1]; return Math.hypot(dx, dy) / swell < t.toward[sector(Math.atan2(dy, dx))]; })) continue;
    const elev = ctx.terrain.elevFt(p), kind = kindAt(cover.biome, elev, p[1], dice(i, j, 4));
    c.high = Math.max(c.high, elev);
    out[kind].push(p[0] - c.x, elev / FEET_PER_MILE, c.y - p[1], 0.75 + 0.55 * dice(i, j, 5), dice(i, j, 6) * 6.28, rank, 0.84 + 0.42 * dice(i, j, 7), Math.max(1e-4, dice(i, j, 8)));
  }
  c.trees = Object.fromEntries(KINDS.map((k) => [k, new Float32Array(out[k])])) as Record<Kind, Float32Array>;
  c.stale = false;
}

const TREE_FT: Record<Kind, [wide: number, tall: number]> = { broad: [100, 76], conifer: [70, 100], scrub: [38, 22], dead: [60, 84] };

/** Copies the trees to the GPU and says how many there are. */
function draw(list: Chunk[]): number {
  // Everything hangs off a point near the camera, so that single precision holds.
  base.x = ctx.flight.pos[0]; base.y = ctx.flight.pos[1];
  const over = heightOver();
  drawnNear = near;
  ctx.camera.getWorldDirection(facing);
  let total = 0;
  ctx.space.toScene([base.x, base.y], 0, at);
  const home = { x: at.x, z: at.z }, high = ctx.space.exaggeration;
  const detail = DETAIL[ctx.quality.tier];
  for (const kind of KINDS) for (const close of kind in PLAIN ? [false] : [true, false]) {
    const need = list.reduce((n, c) => n + (c.trees ? c.trees[kind].length / FIELDS : 0), 0);
    const id = `${kind}${close}`;
    let d = drawn.get(id);
    if (!d && !need) continue;
    if (!d || d.size < need) {
      const size = Math.ceil(need * 1.4) + 64, g = d ? d.mesh.geometry : treeShape(kind, close);
      if (d) { d.mesh.removeFromParent(); d.mesh.dispose(); }
      const rank = new InstancedBufferAttribute(new Float32Array(size), 1).setUsage(DynamicDrawUsage), seed = new InstancedBufferAttribute(new Float32Array(size), 1).setUsage(DynamicDrawUsage), fresh = g.clone().setAttribute('aRank', rank).setAttribute('aSeed', seed);
      g.dispose();
      const mesh = new InstancedMesh(fresh, materials.get(kind)!, size);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(size * 3), 3).setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      ctx.scene.add(mesh);
      drawn.set(id, (d = { kind, close, mesh, rank, seed, size }));
    }
    const m = d.mesh.instanceMatrix.array, tint = d.mesh.instanceColor!.array, rank = d.rank.array, seed = d.seed.array, [wide, tall] = TREE_FT[kind];
    let n = 0;
    for (const c of list) {
      const t = c.trees?.[kind];
      if (!t) continue;
      const ox = wrapNear(c.x - base.x), oz = base.y - c.y;
      for (let q = 0; q < t.length; q += FIELDS) {
        // Leave out trees that have shrunk away, with room for the camera to come closer before the next look.
        const x = ox + t[q], z = oz + t[q + 2], far = Math.sqrt(x * x + z * z + over * over), big = far * 0.85 / near;
        if (!(kind in PLAIN) && far < detail !== close) continue;
        if (big > 1 && POWER * Math.log2(big) > t[q + 5] + 1) continue;
        // Nor those out of sight, with room for a turn of the head.
        ball.center.set(home.x + x, t[q + 1] * high, home.z + z); ball.radius = 0.03 + far * 0.22;
        if (!frustum.intersectsSphere(ball)) continue;
        const o = n * 16, s = t[q + 3], cs = (Math.cos(t[q + 4]) * s * wide) / FEET_PER_MILE, sn = (Math.sin(t[q + 4]) * s * wide) / FEET_PER_MILE;
        m[o] = cs; m[o + 2] = sn; m[o + 5] = (s * tall) / FEET_PER_MILE; m[o + 8] = -sn; m[o + 10] = cs;
        m[o + 12] = x; m[o + 13] = t[q + 1]; m[o + 14] = z; m[o + 15] = 1;
        rank[n] = t[q + 5];
        seed[n] = t[q + 7];
        tint[n * 3] = tint[n * 3 + 1] = tint[n * 3 + 2] = t[q + 6];
        n++;
      }
    }
    d.mesh.count = n;
    d.mesh.visible = n > 0;
    for (const a of [d.mesh.instanceMatrix, d.mesh.instanceColor!, d.rank, d.seed]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    total += close ? n * WEIGHT : n;
  }
  return total;
}

/** Has the camera turned far enough since the last look to bring in trees that were left out? */
const facing = new Vector3(0, 0, 1), now = new Vector3();
function turned(): boolean {
  ctx.camera.getWorldDirection(now);
  return now.dot(facing) < 0.995;
}
const heightOver = () => Math.max(0, ctx.camera.position.y - (ctx.terrain.elevFt(ctx.flight.pos) / FEET_PER_MILE) * ctx.space.exaggeration - 0.5);

/** Walks down from the coarsest chunks and stops where one is fine enough for its distance. */
function choose(): Chunk[] {
  const { camera, space, flight } = ctx, out: Chunk[] = [], [px, py] = flight.pos, cut = uCut.value, over = heightOver();
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const wanted = new Set<Chunk>();
  /** The best trees at hand for a square: null while there are none. A coarse chunk holds some of the very
   *  same trees as the finer ones inside it, so it stands in for them until they have grown. */
  const visit = (level: number, i: number, j: number): Chunk[] | null => {
    const size = SPACING * CELLS * 2 ** level, x = i * size, y = j * size, dx = Math.max(x - px, 0, px - x - size), dy = Math.max(y - py, 0, py - y - size);
    const d = Math.hypot(dx, dy, over), key = `${level}/${i}/${j}`;
    if (d > cut) return [];
    let c = chunks.get(key);
    space.toScene([x + size / 2, y + size / 2], c?.trees && c.high ? c.high : ctx.terrain.elevFt([x + size / 2, y + size / 2]), at);
    ball.set(at, size * 0.75 + 0.3 * d ** 0.5);
    if (!frustum.intersectsSphere(ball)) return [];
    if (!c) chunks.set(key, (c = { key, level, i, j, x, y, size, trees: null, high: 0, stale: true, seen: tick, away: d }));
    c.seen = tick; c.away = d;
    if (c.stale) wanted.add(c);
    const own = c.trees ? [c] : null;
    if (level === 0 || d >= reach(level)) return own;
    const parts: Chunk[] = [];
    let whole = true;
    for (const a of [0, 1]) for (const b of [0, 1]) {
      const part = visit(level - 1, i * 2 + a, j * 2 + b);
      if (part) parts.push(...part); else whole = false;
    }
    return whole || !own ? parts : own;
  };
  const top = SPACING * CELLS * 2 ** TOP, n = Math.ceil(cut / top);
  const ci = Math.floor(px / top), cj = Math.floor(py / top);
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) out.push(...(visit(TOP, i, j) ?? []));
  queue = [...wanted].sort((a, b) => Number(!!a.trees) - Number(!!b.trees) || (a.away + 0.2) / a.size - (b.away + 0.2) / b.size); // those that look largest first
  return out;
}

const vegetation: Layer = {
  name: 'vegetation',
  init(c) {
    ctx = c;
    pads = [...padsOf(c.world).values()];
    near = limit = drawnNear = NEAR[c.quality.tier];
    makeMaterials(c.style);
    stops = [onFootprint((_, was, now) => {
      for (const k of chunks.values()) for (const f of was ? [was, now] : [now]) {
        const mid = k.size / 2, r = mid + f.fields * Math.max(1, (reach(k.level) / 6) ** 0.6);
        if (Math.abs(wrapNear(f.pos[0] - k.x - mid)) < r && Math.abs(f.pos[1] - k.y - mid) < r) k.stale = true;
      }
    }), c.terrain.onRefine((x0, y0, x1, y1) => {
      for (const k of chunks.values()) {
        const far = wrapNear(k.x + k.size / 2 - (x0 + x1) / 2);
        // Ground much finer than a chunk's own spacing hardly moves its trees.
        if (Math.abs(far) < (x1 - x0 + k.size) / 2 && k.y < y1 && k.y + k.size > y0 && x1 - x0 > k.size * 0.4) k.stale = true;
      }
    })];
  },
  update(f) {
    const { quality, camera, flight, space } = ctx, cap = BUDGET[quality.tier];
    // Seen from above, single trees are specks on the cloth, so they all sink as the camera climbs.
    const edge = Math.min(FARTHEST, near * REACH), up = Math.min(1, Math.max(0, heightOver() / edge / 0.22 - 1));
    uCut.value = edge * (1 - 0.8 * up * up * (3 - 2 * up));
    limit = Math.min(limit, NEAR[quality.tier]);
    const until = performance.now() + Math.max(SLICE_MS[quality.tier], f.dt * 200); // a slow frame can spare more
    timer -= f.dt;
    let list: Chunk[] | undefined;
    if (timer <= 0) {
      timer = 0.15; tick++;
      list = heightOver() < uCut.value ? choose() : (queue = []);
      const sign = list.map((k) => k.key).join(), moved = Math.hypot(wrapNear(flight.pos[0] - base.x), flight.pos[1] - base.y);
      if (sign !== shown || dirty || Math.abs(near / drawnNear - 1) > 0.08 || moved > 0.12 * heightOver() + 0.03 || turned()) {
        const total = draw(list), most = NEAR[quality.tier];
        if (total > cap) limit = Math.max(most * 0.2, near * Math.max(0.6, (cap / total) ** 0.6));
        else if (total < cap * 0.75) limit = Math.min(most, near * 1.15);
        if (total > cap * 1.5) near = limit;
        shown = sign; dirty = false;
      }
      if (chunks.size > 5000) for (const [key, k] of chunks) if (k.seen < tick - 40) chunks.delete(key);
    }
    near += (limit - near) * Math.min(1, f.dt * 2);
    while (queue.length && performance.now() < until) { grow(queue.shift()!); dirty = true; }
    uGrow.value.x = near;
    space.toScene([base.x, base.y], 0, at);
    uBase.value.set(at.x - camera.position.x, -camera.position.y, at.z - camera.position.z);
  },
  restyle(style) { makeMaterials(style); for (const d of drawn.values()) d.mesh.material = materials.get(d.kind)!; },
  dispose() {
    for (const stop of stops) stop();
    stops = [];
    for (const d of drawn.values()) { d.mesh.removeFromParent(); d.mesh.geometry.dispose(); d.mesh.dispose(); }
    for (const m of materials.values()) m.dispose();
    drawn.clear(); materials.clear(); chunks.clear(); queue = []; dirty = true; shown = '';
  },
};
export default vegetation;
