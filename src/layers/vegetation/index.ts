// Trees, from the tree cover in the terrain's tiles. They stand on one lattice for the whole world, and only
// low flight shows them: from higher up the style's cloth draws the woods, so that no tree is a loose speck on
// it. Every tree keeps its true size. With distance every second row and column shrinks away, while the rest come to stand
// for the wood round them: a low canopy over the same ground, no taller than a tree. At the end it sinks into the ground. They stand in woods, never alone on open land.
//
// Trees grow on the page once, when their ground comes into view, and stay on the graphics card, which picks each frame
// which to draw and how finely (core/picked.ts). So nothing already seen near by is sent again.
import { Frustum, Sphere, Vector2, Vector3, Vector4, Color, type BufferGeometry, type Material } from 'three/webgpu';
import { sightOf } from '../../core/view';
import { Loop, clamp, cos, float, int, length, log2, max, min, mod, pow, renderGroup, select, sin, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';
import { Biome, FEET_PER_MILE, type Ctx, type Layer, type Placing, type StylePack } from '../../contracts';
import { deadline } from '../../core/motion';
import { bent, globe } from '../../core/globe';
import { Picked, type Thing } from '../../core/picked';
import { sceneUniforms, turned, warm, type F, type V3 } from '../../core/shader';
import { isFilled, type Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { laySolids, type Source } from '../../core/solids';
import { bole } from '../settlements/solid';
import { changedSpots, footprints, inSpots, onFootprint, sector } from '../settlements/footprint';
import { coverAt } from '../settlements/site';
import { roomOf } from '../../trees/clear';
import { VERGE } from '../traffic/rounds';
import { cornerOf, dyeTrees, geometry, grownTree, LUSH, shapeAt, shapesOf, wind, writhe } from '../../trees/grow';
import { cutClump, sizeOf, SPECIES } from '../../trees/species';
import { gardenWood, steddingWoods, stunted, woodsOf, type Woods } from '../../trees/woods';

const SPACING = 74 / FEET_PER_MILE;   // between trees up close
const CELLS = 8;                      // trees along a chunk's side
const TOP = 3;                        // coarsest level
/** Tree cover from which there is a wood. */
const WOOD = 0.35;
const BIGGEST = 4;                    // times as wide as a tree is the wood it may stand for
const REACH = 7, FARTHEST = 4.2;      // where the last trees sink away: times `near`, and miles
const POWER = 0.75;                   // how fast they come to stand for more with distance
const NEAR = { low: 1.2, mid: 1.5, high: 1.8 } as const;               // miles before they start to stand for others
/** Within so many miles a tree of 80 ft has its leaves, its boughs, and more than an outline. Taller ones have them from
 *  farther off, and no two at quite the same distance. Leaves and boughs ease out of the plainer tree (trees/sheets.ts).
 *  Where the outline takes over, a tree is some 16 points tall: small enough to change shape without being noticed. */
const DETAIL = { low: [0.05, 0.2, 0.5], mid: [0.08, 0.3, 0.6], high: [0.12, 0.4, 0.8] } as const;
/** Squares of trees kept: enough for all round the camera, and some to come back to. */
const SLOTS = { low: 3_000, mid: 4_800, high: 7_000 } as const;
/** Triangles drawn at once. With more in view, trees start to stand for their neighbours nearer by. */
const BUDGET = { low: 300_000, mid: 900_000, high: 2_200_000 } as const;
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;

/** Each species comes near by, in the middle distance, from afar, in outline, and as four crowns in one. */
const SHAPES = 5, CLUMP = 4;
/** Feet: no tree is taller. */
const TALLEST = 400;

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
  /** The widest chunk round it. */
  square: Square; key: number; level: number; i: number; j: number; x: number; y: number; size: number;
  /** Where its trees are, or -1. */
  slot: number; /** Its lowest and highest tree, in feet. */ low: number; high: number; /** The species in it, one bit each. */ kinds: number; stale: boolean; seen: number; away: number;
  /** Its trees once more on the page, while the camera is among them. */ boles?: Float32Array;
}
/** Numbers of a tree: x, elevation, z from the chunk's south-west corner in miles, size; turn, rank and kind, shade, seed. */
const FIELDS = 8, RANKS = 8;

// uGrow: distance where trees start to stand for others, and how fast.
const uGrow = uniform(new Vector2(1, POWER)).setGroup(renderGroup), uCut = uniform(100).setGroup(renderGroup), uDetail = uniform(new Vector3()).setGroup(renderGroup);
/** How wide and how tall each species is, in miles. */
const uSizes = uniformArray(SPECIES.map((s) => new Vector2(...sizeOf(s)).divideScalar(FEET_PER_MILE)), 'vec2');
/** The sides of the view, from the eye. */
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);

/** Where a tree stands from the eye, and what distance has made of it. */
function standing({ own: [a, b], slot: [from] }: Thing) {
  const root = vec3(a.x, a.y.mul(sceneUniforms.uExaggeration), a.z).add(from.xyz).toVar() as V3, away = length(root).toVar() as F;
  const grow = max(1, pow(away.div(uGrow.x), uGrow.y)).toVar(), big = min(grow, BIGGEST), rank = b.y.mod(RANKS), kind = b.y.div(RANKS).floor().toVar() as F;
  const stay = clamp(rank.add(1).sub(log2(grow)), 0, 1).mul(float(1).sub(smoothstep(uCut.mul(0.5), uCut, away)));
  const grown = (uSizes.element(int(kind)) as any).mul(a.w).toVar(), size = vec3(grown.x, grown.y, grown.x).toVar() as V3;
  return { root, away, kind, big, stay, size, /** What its distance is to one of 80 ft. */ far: away.mul(80 / FEET_PER_MILE).div(max(size.y, 15 / FEET_PER_MILE)).toVar() as F };
}
/** The card's choice: out of sight or shrunk away, or else which shape. */
function pick(t: Thing) {
  const { root: flat, far, kind, big, stay, size } = standing(t), seed = t.own[1].w, root = globe!.closeBy(flat).toVar(), seen = stay.greaterThan(0.01).toVar() as any, wide = max(big.mul(size.x).mul(0.8), size.y.mul(1.1));
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(wide.negate()))); });
  const many = big.greaterThan(float(1).add(seed.mul(0.15)));
  const shape = select(many, int(CLUMP), shapeAt(far, uDetail as any, seed) as any);
  return select(seen, int(kind).mul(SHAPES).add(shape as any), int(-1)) as any;
}
const rooted = (pool: Picked): Placing => (p) => {
  const t = pool.thing(), { root, big, stay, size, far, kind } = standing(t), [, b] = t.own, c = cos(b.x), s = sin(b.x);
  const axes: [V3, V3, V3] = [vec3(c.mul(size.x), 0, s.mul(size.x)), vec3(0, size.y, 0), vec3(s.negate().mul(size.x), 0, c.mul(size.x))];
  const { at, tint } = grownTree(p, far, uDetail.y, uDetail.x, b.w, t.own[0].y.mul(FEET_PER_MILE));
  // No tree grows taller with distance. The four crowns of a far one move apart until they cover the ground of four trees,
  // each still a tree wide. Farther off, where a crown is a few pixels, they spread over the ground of sixteen.
  const corner = cornerOf().toVar(), one = corner.sub(1), wide = select(corner.lessThan(0.5), 1, max(1, big.div(2))).toVar();
  const apart = vec3(select(mod(one, 2).lessThan(0.5), -1, 1), 0, select(one.lessThan(1.5), -1, 1)).mul(select(corner.lessThan(0.5), 0, big.sub(wide).div(2)));
  const sick = select(kind.equal(SPECIES.indexOf('blighted')).or(kind.equal(SPECIES.indexOf('clawing'))), float(1).sub(smoothstep(uDetail.z.mul(0.5), uDetail.z.mul(0.8), far)), 0) as F;
  const blown = wind(at, b.w, float(1).sub(smoothstep(uDetail.x, uDetail.y, far)), axes).add(writhe(at, b.w, sick));
  return { fromEye: root.add(turned(axes, at.add(blown).mul(vec3(wide, 1, wide)).add(apart)).mul(stay)), axes, seed: b.w, tint: tint.mul(b.z), local: at };
};

let ctx: Ctx, stops: (() => void)[] = [], near = 1, limit = 1, asked = false, some = false, pool: Picked, shapes: BufferGeometry[] = [], woods: Woods, clearing: ReturnType<typeof roomOf>;
/** How many chunks that stand hold each species. */
const held = new Int32Array(SPECIES.length);
/** A widest chunk and all those inside it. Each square is looked at on its own, an even share of them every
 *  frame, so that no frame costs more than its neighbours. */
interface Square { i: number; j: number; chunks: Map<number, Chunk>; /** Standing now. */ shown: Chunk[]; /** To grow, those that look largest first. */ wanted: Chunk[]; /** The last news it knows. */ heard: number }
const squares = new Map<number, Square>(), WIDE = SPACING * CELLS * 2 ** TOP;
/** Changes under the trees, as far as trees stand, and the widest chunk each one matters to. */
interface News { n: number; x0: number; y0: number; x1: number; y1: number; wide: number }
let news: News[] = [], told = 0;
/** Squares left in this round, how many a round has, and the seconds it takes. */
let todo: Square[] = [], round = 0, count = 0, pads: Pad[] = [], material: Material | undefined;
const ROUND = 0.15;
const frustum = new Frustum(), at = new Vector3(), ball = new Sphere();

function dress(style: StylePack) {
  material?.dispose();
  dyeTrees(style);
  // One material for all: a tree's own colours come with its shape.
  const mine = (material = style.material('leaf', { place: rooted(pool), tint: `#${new Color(1, 1, 1).getHexString()}` }));
  for (const m of pool.meshes) m.material = mine;
  // Left to the first tree in view, making the shader stops a phone.
  warm(pool.meshes[0], ctx, () => material === mine);
}

const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin;
const wrapNear = (dx: number) => dx - Math.round(dx / lap()) * lap();
/** The distance at which a level is the finest one needed. */
const STEPS = Array.from({ length: TOP + 1 }, (_, level) => (level === 0 ? 0 : 2 ** (level / POWER)));
const reach = (level: number) => near * STEPS[level];

/** A slot for a chunk: a free one, or else one from the farthest square with chunks out of use. */
function room(): number {
  const slot = pool.take(), [px, py] = ctx.flight.pos;
  if (slot >= 0) return slot;
  const idle = (c: Chunk) => c.slot >= 0 && c.seen < round - 1;
  let from: Square | undefined, far = -1;
  for (const s of squares.values()) {
    const d = Math.hypot((s.i + 0.5) * WIDE - px, (s.j + 0.5) * WIDE - py);
    if (d > far && [...s.chunks.values()].some(idle)) { from = s; far = d; }
  }
  if (!from) return -1;
  for (const c of from.chunks.values()) if (idle(c)) drop(c);
  return pool.take();
}
function drop(c: Chunk) { if (c.slot >= 0) pool.give(c.slot); c.slot = -1; c.square.chunks.delete(c.key); }
function forget() { for (const s of squares.values()) { hide(s); for (const c of s.chunks.values()) drop(c); } squares.clear(); news = []; }
function hide(s: Square) { for (const c of s.shown) if (c.slot >= 0) pool.rows[c.slot * 4 + 3] = 0; s.shown = []; s.wanted = []; }

const out = new Float32Array(CELLS * CELLS * FIELDS), edges = { road: 0, water: 0, middle: 0 };
function grow(c: Chunk) {
  const slot = c.slot < 0 ? room() : c.slot;
  if (slot < 0) return; // all in use: a coarser chunk stands in
  Object.assign(c, plant(c, out), { slot, stale: false });
  c.boles = undefined;
  pool.send(slot, out);
}
/** Writes down the trees of a chunk, a row for each point of its lattice. */
function plant(c: Chunk, out: Float32Array): Pick<Chunk, 'low' | 'high' | 'kinds'> {
  const step = 2 ** c.level, p: [number, number] = [0, 0];
  const mid = c.size / 2;
  let low = Infinity, high = -Infinity, kinds = 0;
  const by = [...footprints.values()].filter((t) => Math.abs(wrapNear(t.pos[0] - c.x - mid)) < mid + t.fields && Math.abs(t.pos[1] - c.y - mid) < mid + t.fields);
  out.fill(0); // a tree of size 0 is none
  for (let a = 0; a < CELLS; a++) for (let b = 0; b < CELLS; b++) {
    const i = c.i * CELLS * step + a * step, j = c.j * CELLS * step + b * step, rank = rankOf(i, j), wide = SPACING * 2 ** Math.min(rank, 6);
    p[0] = i * SPACING + (dice(i, j, 1) - 0.5) * wide * 0.85; p[1] = j * SPACING + (dice(i, j, 2) - 0.5) * wide * 0.85;
    const cover = coverAt(ctx.terrain, p);
    if (!cover || isFilled(pads, wrapNear(p[0]), p[1]) || cover.shore < 0 || cover.trees < WOOD || cover.biome === Biome.City || dice(i, j, 3) > 0.55 + cover.trees) continue;
    // None on a road or in the water.
    clearing(p, edges);
    if (edges.road < 2 || edges.middle < VERGE + 6 || edges.water < 1) continue;
    // None among houses and fields: towns plant their own.
    if (by.some((t) => { const dx = wrapNear(p[0] - t.pos[0]), dy = p[1] - t.pos[1]; return t.spots ? inSpots(t.spots, dx, dy) : Math.hypot(dx, dy) < t.toward[sector(Math.atan2(dy, dx))]; })) continue;
    const elev = ctx.terrain.elevFt(p), kind = woods(p, cover.biome, elev, dice(i, j, 4));
    kinds |= 1 << kind;
    low = Math.min(low, elev); high = Math.max(high, elev);
    out.set([p[0] - c.x, elev / FEET_PER_MILE, c.y - p[1], (0.75 + 0.55 * dice(i, j, 5)) * stunted(elev), dice(i, j, 6) * 6.28, rank + RANKS * kind, 0.84 + 0.42 * dice(i, j, 7), Math.max(1e-4, dice(i, j, 8))], (a * CELLS + b) * FIELDS);
  }
  return { low, high, kinds };
}
const trunk = bole();
/** The boles of the trees about the camera, for it to slide round. The card alone keeps the trees, so those of a chunk that one comes to are worked out again. */
const solids: Source = (a, put) => {
  const far = a.reach / FEET_PER_MILE, x = ctx.flight.pos[0] + wrapNear(a.p[0] - ctx.flight.pos[0]), y = a.p[1];
  for (const s of squares.values()) for (const c of s.shown) {
    if (c.level || x + far < c.x - SPACING || x - far > c.x + c.size + SPACING || y + far < c.y - SPACING || y - far > c.y + c.size + SPACING || a.ft - a.reach > c.high + TALLEST) continue;
    const rows = (c.boles ??= (() => { const own = new Float32Array(CELLS * CELLS * FIELDS); plant(c, own); return own; })());
    for (let o = 0; o < rows.length; o += FIELDS) {
      const size = rows[o + 3], dx = rows[o] + c.x - x, dz = rows[o + 2] + y - c.y;
      if (!size || Math.abs(dx) > far + SPACING / 4 || Math.abs(dz) > far + SPACING / 4) continue;
      const [wide, tall] = sizeOf(SPECIES[Math.floor(rows[o + 5] / RANKS)]), w = wide * size;
      put(trunk, [w, 0, 0], [0, tall * size, 0], [0, 0, w], [dx * FEET_PER_MILE, rows[o + 1] * FEET_PER_MILE - a.ft, dz * FEET_PER_MILE]);
    }
  }
};

const heightOver = () => Math.max(0, ctx.camera.position.y - (ctx.terrain.elevFt(ctx.flight.pos) / FEET_PER_MILE) * ctx.space.exaggeration - 0.5);

/** Asks the card how many triangles of trees it drew, and keeps that within the budget. */
function weigh() {
  const mine = pool, most = NEAR[ctx.quality.tier], cap = BUDGET[ctx.quality.tier], then = near;
  asked = true;
  mine.counted(ctx.renderer).then(() => {
    if (mine !== pool) return;
    const total = mine.triangles;
    if (total > cap) limit = Math.max(most * 0.2, then * Math.max(0.6, (cap / total) ** 0.6));
    else if (total < cap * 0.75) limit = Math.min(most, then * 1.15);
    if (total > cap * 1.5) near = limit; // a turn into a deep wood
  }).catch(() => { /* the card was taken away */ }).finally(() => { if (mine === pool) asked = false; });
}
/** Starts a round: lets go of what was left behind, and lists the squares within reach. */
function begin() {
  const [px, py] = ctx.flight.pos, ci = Math.floor(px / WIDE), cj = Math.floor(py / WIDE), n = Math.ceil(uCut.value / WIDE), keep = Math.ceil(FARTHEST / WIDE) + 1;
  round++;
  for (const [key, s] of squares) {
    const off = Math.max(Math.abs(s.i - ci), Math.abs(s.j - cj));
    if (off > keep) { hide(s); for (const c of s.chunks.values()) drop(c); squares.delete(key); } else if (off > n) todo.push(s);
  }
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
    const key = (i + 262144) * 524288 + j + 262144;
    let s = squares.get(key);
    if (!s) squares.set(key, (s = { i, j, chunks: new Map(), shown: [], wanted: [], heard: told }));
    todo.push(s);
  }
  const old = Math.min(...[...squares.values()].map((s) => s.heard));
  news = news.filter((e) => e.n > old); // what every square has heard can go
  count = todo.length;
}

/** Picks the chunks of a square that stand: walks down from the widest and stops where one is fine enough for its distance. */
function look(square: Square) {
  const { chunks } = square, [px, py] = ctx.flight.pos, cut = uCut.value, over = heightOver();
  const fresh = news.filter((e) => e.n > square.heard);
  square.heard = told;
  if (fresh.length) for (const c of chunks.values()) c.stale ||= fresh.some((e) => c.size < e.wide && e.x0 < c.x + c.size && e.x1 > c.x && e.y0 < c.y + c.size && e.y1 > c.y);
  hide(square);
  const wanted = square.wanted;
  /** The best trees at hand for a chunk's ground: null while there are none. A coarse chunk holds some of the very
   *  same trees as the finer ones inside it, so it stands in for them until they have grown. */
  const visit = (level: number, i: number, j: number): Chunk[] | null => {
    const size = SPACING * CELLS * 2 ** level, x = i * size, y = j * size, dx = Math.max(x - px, 0, px - x - size), dy = Math.max(y - py, 0, py - y - size);
    const d = Math.hypot(dx, dy, over), wide = 2 ** (TOP - level), key = ((i - square.i * wide) * 8 + j - square.j * wide) * (TOP + 1) + level;
    if (d > cut) return [];
    let c = chunks.get(key);
    // Out of sight, with room for a turn of the head before the next look.
    const bare = !c || c.high < c.low, low = bare ? ctx.terrain.elevFt([x + size / 2, y + size / 2]) : c!.low, high = bare ? low : c!.high;
    ctx.space.toScene([x + size / 2, y + size / 2], (low + high) / 2, at);
    ball.set(at, size * 0.75 + 0.3 * d ** 0.5 + 0.15 * d + ((high - low) / 2 / FEET_PER_MILE) * ctx.space.exaggeration);
    bent(ball.center);
    if (!frustum.intersectsSphere(ball)) return [];
    if (!c) chunks.set(key, (c = { square, key, level, i, j, x, y, size, slot: -1, low: Infinity, high: -Infinity, kinds: 0, stale: true, seen: round, away: d }));
    c.seen = round; c.away = d;
    if (c.stale) wanted.push(c);
    const own = c.slot >= 0 ? [c] : null;
    if (level === 0 || d >= reach(level)) return own;
    const parts: Chunk[] = [];
    let whole = true;
    for (const a of [0, 1]) for (const b of [0, 1]) {
      const part = visit(level - 1, i * 2 + a, j * 2 + b);
      if (part) parts.push(...part); else whole = false;
    }
    return whole || !own ? parts : own;
  };
  square.shown = visit(TOP, square.i, square.j) ?? [];
  if (wanted.length > 1) wanted.sort(sooner);
}
/** How long a chunk can wait: what looks largest comes first. Trees that stand on ground which has changed since may wait
 *  three times as long as ground with none, but no longer, or after a jump those near by would hang in the air until the last
 *  far one has grown. */
const wait = (c: Chunk) => ((c.away + 0.2) / c.size) * (c.slot < 0 ? 1 : 3);
const sooner = (a: Chunk, b: Chunk) => wait(a) - wait(b);
function next(): Chunk | undefined {
  let best: Square | undefined;
  for (const s of squares.values()) if (s.wanted.length && (!best || sooner(s.wanted[0], best.wanted[0]) < 0)) best = s;
  return best?.wanted.shift();
}

const vegetation: Layer = {
  name: 'vegetation',
  init(c) {
    ctx = c;
    pads = [...padsOf(c.world).values()];
    near = limit = NEAR[c.quality.tier];
    clearing = roomOf(c.world);
    woods = woodsOf([...c.world.regions ?? [], ...steddingWoods(c.world.places), ...gardenWood(c.world.places)]);
    shapes = SPECIES.flatMap((s) => [...shapesOf(s, LUSH[c.quality.tier]), geometry(cutClump(s))]);
    pool = new Picked({ slots: SLOTS[c.quality.tier], perSlot: CELLS * CELLS, own: FIELDS / 4, slot: 1, shapes, pick });
    dress(c.style);
    for (const m of pool.meshes) c.scene.add(m);
    const tell = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
      const x = ctx.flight.pos[0] + wrapNear((x0 + x1) / 2 - ctx.flight.pos[0]), half = (x1 - x0) / 2, [px, py] = ctx.flight.pos, far = FARTHEST + 1 + 2 * WIDE; // as far as begin() keeps squares
      if (Math.abs(x - px) > half + far || y0 > py + far || y1 < py - far) return;
      news.push({ n: ++told, x0: x - half, x1: x + half, y0, y1, wide });
    };
    stops = [laySolids(solids), onFootprint((_, was, now) => {
      if (now.spots) { // what is the same as before has its clearing already
        const fresh = changedSpots(now.spots, was?.spots ?? []);
        if (fresh.length > 400) { // a stedding, or a great many fields: one word for all of it
          const ends = (v: (s: (typeof fresh)[number]) => number) => fresh.reduce((m, s) => Math.max(m, v(s)), -Infinity);
          tell(now.pos[0] - ends((s) => s.r - s.x), now.pos[1] - ends((s) => s.r - s.y), now.pos[0] + ends((s) => s.x + s.r), now.pos[1] + ends((s) => s.y + s.r), Infinity);
        } else for (const s of fresh) tell(now.pos[0] + s.x - s.r, now.pos[1] + s.y - s.r, now.pos[0] + s.x + s.r, now.pos[1] + s.y + s.r, Infinity);
        return;
      }
      for (const f of was ? [was, now] : [now]) { const r = f.fields * Math.max(1, (reach(TOP) / 6) ** 0.6); tell(f.pos[0] - r, f.pos[1] - r, f.pos[0] + r, f.pos[1] + r, Infinity); }
      // Ground much finer than a chunk's own spacing hardly moves its trees.
    }), c.terrain.onRefine((x0, y0, x1, y1) => tell(x0, y0, x1, y1, (x1 - x0) / 0.4))];
    pool.flush(c.renderer); // the buffers are made now, not on the way
  },
  update(f) {
    const { quality, camera, space, renderer } = ctx;
    limit = Math.min(limit, NEAR[quality.tier]); // the quality may have dropped
    near += (limit - near) * Math.min(1, f.dt * 2);
    // Seen from above, single trees are specks on the cloth, so they all sink as the camera climbs.
    const edge = Math.min(FARTHEST, near * REACH), up = Math.min(1, Math.max(0, heightOver() / edge / 0.22 - 1));
    uCut.value = edge * (1 - 0.8 * up * up * (3 - 2 * up));
    // A machine that draws only a few frames a second may take longer, or its trees would never be done.
    const until = f.dt > 0.05 ? performance.now() + f.dt * 100 : deadline(SLICE_MS[quality.tier]), low = heightOver() < uCut.value;
    sightOf(camera, frustum);
    if (low) {
      if (!todo.length) { begin(); if (!asked) weigh(); }
      for (let n = Math.ceil(count * Math.min(1, f.dt / ROUND)); n > 0 && todo.length; n--) look(todo.pop()!);
      for (let c = next(); c; c = performance.now() < until ? next() : undefined) grow(c);
    } else if (todo.length || some) { for (const s of squares.values()) hide(s); todo = []; }
    else if (news.length > 500) forget(); // a long flight above the trees: what stood below has changed anyway
    // Chunks run east and south from the flight's own spot, which the space knows exactly.
    const [px, py] = ctx.flight.pos, { rows } = pool;
    space.toScene([px, py], 0, at);
    const ex = at.x - camera.position.x - px, ez = at.z - camera.position.z + py;
    some = false;
    held.fill(0);
    for (const s of squares.values()) for (const c of s.shown) {
      const o = c.slot * 4;
      rows[o] = c.x + ex; rows[o + 1] = -camera.position.y; rows[o + 2] = ez - c.y; rows[o + 3] = 1;
      for (let k = 0; c.kinds >> k; k++) held[k] += (c.kinds >> k) & 1;
      some = true;
    }
    uGrow.value.x = near;
    uDetail.value.fromArray(DETAIL[quality.tier]);
    frustum.planes.forEach(({ normal: n, constant }, i) => sides[i].set(n.x, n.y, n.z, constant + n.dot(camera.position)));
    if (some) { pool.flush(renderer); pool.only((k) => held[Math.floor(k / SHAPES)] > 0); } else pool.rest();
  },
  restyle: dress,
  dispose() {
    for (const stop of stops) stop();
    stops = [];
    pool.dispose(ctx.renderer);
    material?.dispose();
    for (const s of shapes) s.dispose();
    asked = some = false; material = undefined; shapes = []; todo = []; news = []; squares.clear();
  },
};
export default vegetation;
