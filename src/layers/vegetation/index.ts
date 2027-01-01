// Trees, from the tree cover in the terrain's tiles. They stand on one lattice for the whole world, and only
// low flight shows them: from higher up the style's cloth draws the woods, so that no tree is a loose speck on
// it. With distance every second row and column shrinks away while the rest grow to at most four times their size and join into one canopy,
// and at the end the last ones sink into the ground. They stand in woods, never alone on open land.
//
// Trees grow on the page once, when their ground comes into view, and stay on the graphics card, which picks each frame
// which to draw and how finely (core/picked.ts). So nothing already seen near by is sent again.
import { Frustum, Matrix4, Sphere, Vector2, Vector3, Vector4, type BufferGeometry, type Material } from 'three/webgpu';
import { Loop, attribute, clamp, cos, float, int, length, log2, max, min, pow, renderGroup, select, sin, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';
import { Biome, FEET_PER_MILE, type Ctx, type Layer, type Placing, type Role, type StylePack } from '../../contracts';
import { Picked, type Thing } from '../../core/picked';
import { sceneUniforms, turned, warm, type F, type V3 } from '../../core/shader';
import { isFilled, type Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { footprints, onFootprint, sector } from '../settlements/footprint';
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
/** Within this many miles a tree has its trunk and all its boughs, give or take a fifth, so that no line shows. */
const DETAIL = { low: 0.2, mid: 0.25, high: 0.35 } as const;
/** Squares of trees kept: enough for all round the camera, and some to come back to. */
const SLOTS = { low: 3_000, mid: 4_800, high: 7_000 } as const;
/** Trees drawn at once. With more in view, they start to grow and thin out nearer by. */
const BUDGET = { low: 7_000, mid: 18_000, high: 40_000 } as const;
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;

type Kind = 'broad' | 'conifer' | 'dead' | 'scrub';
/** Each has a near and a far shape, but the last has one for both. */
const KINDS: Kind[] = ['broad', 'conifer', 'dead', 'scrub'], SCRUB = 3;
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
  key: number; level: number; i: number; j: number; x: number; y: number; size: number;
  /** Where its trees are, or -1. */
  slot: number; /** Its ground in feet, as last known. */ elev: number; stale: boolean; seen: number; away: number;
}
/** Numbers of a tree: x, elevation, z from the chunk's south-west corner in miles, size; turn, rank and kind, shade, seed. */
const FIELDS = 8, RANKS = 8;
const TREE_FT: Record<Kind, [wide: number, tall: number]> = { broad: [100, 76], conifer: [70, 100], scrub: [38, 22], dead: [60, 84] };

// uGrow: distance where trees start to grow, and how fast.
const uGrow = uniform(new Vector2(1, POWER)).setGroup(renderGroup), uCut = uniform(100).setGroup(renderGroup), uDetail = uniform(0.2).setGroup(renderGroup);
/** The sides of the view, from the eye. */
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);

/** Where a tree stands from the eye, and what distance has made of it. */
function standing({ own: [a, b], slot: [from] }: Thing) {
  const root = vec3(a.x, a.y.mul(sceneUniforms.uExaggeration), a.z).add(from.xyz).toVar() as V3, away = length(root).toVar() as F;
  const grow = max(1, pow(away.div(uGrow.x), uGrow.y)).toVar(), big = min(grow, BIGGEST), rank = b.y.mod(RANKS), kind = b.y.div(RANKS).floor().toVar() as F;
  const stay = clamp(rank.add(1).sub(log2(grow)), 0, 1).mul(float(1).sub(smoothstep(uCut.mul(0.5), uCut, away)));
  return { root, away, kind, big, stay };
}
/** Of a kind: how wide and how tall, in miles. */
const sized = (kind: F): V3 => KINDS.reduceRight((rest: V3, k, i) => { const [w, h] = TREE_FT[k]; return select(kind.equal(i), vec3(w, h, w).div(FEET_PER_MILE), rest) as V3; }, vec3(0));
/** The card's choice: out of sight or shrunk away, or else near or far. */
function pick(t: Thing) {
  const { root, away, kind, big, stay } = standing(t), seen = stay.greaterThan(0.01).toVar() as any, wide = big.mul(130 / FEET_PER_MILE).mul(t.own[0].w);
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(wide.negate()))); });
  const near = away.lessThan(uDetail.mul(float(0.8).add(t.own[1].w.mul(0.4))));
  return select(seen, select(kind.equal(SCRUB), int(SCRUB * 2), int(kind).mul(2).add(select(near, int(0), int(1)))), int(-1)) as any;
}
const rooted = (pool: Picked): Placing => (p) => {
  const t = pool.thing(), { root, kind, big, stay } = standing(t), [a, b] = t.own, size = sized(kind).mul(a.w).toVar(), c = cos(b.x).mul(size.x), s = sin(b.x).mul(size.x);
  const axes: [V3, V3, V3] = [vec3(c, 0, s), vec3(0, size.y, 0), vec3(s.negate(), 0, c)];
  return { fromEye: root.add(turned(axes, p).mul(big).mul(stay).mul(vec3(1, pow(big, -0.5), 1))), axes, seed: b.w, tint: vec3(b.z.mul(attribute<'float'>('aBand', 'float'))) };
};

let ctx: Ctx, stops: (() => void)[] = [], near = 1, limit = 1, timer = 0, asked = false, pool: Picked, shapes: BufferGeometry[] = [], shown: Chunk[] = [];
const chunks = new Map<number, Chunk>();
/** Changes under the trees since the last look, as far as trees stand, and the widest chunk each one matters to. */
interface News { x0: number; y0: number; x1: number; y1: number; wide: number }
let news: News[] = [];
let queue: Chunk[] = [], tick = 0, pads: Pad[] = [], materials: Material[] = [];
const frustum = new Frustum(), view = new Matrix4(), at = new Vector3(), ball = new Sphere();

function dress(style: StylePack) {
  for (const m of materials) m.dispose();
  const tint: Partial<Record<Kind, Biome>> = { broad: Biome.Forest, conifer: Biome.Conifer, scrub: Biome.Hills };
  materials = KINDS.map((k) => style.material(ROLE[k], { place: rooted(pool), tint: tint[k] === undefined ? undefined : style.biomeColor[tint[k]] }));
  pool.meshes.forEach((m, i) => { m.material = materials[i >> 1]; });
}

const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin;
const wrapNear = (dx: number) => dx - Math.round(dx / lap()) * lap();
/** The distance at which a level is the finest one needed. */
const STEPS = Array.from({ length: TOP + 1 }, (_, level) => (level === 0 ? 0 : 2 ** (level / POWER)));
const reach = (level: number) => near * STEPS[level];

function kindAt(biome: Biome, elevFt: number, y: number, r: number): Kind {
  if (biome === Biome.Blight || biome === Biome.BlastedLands) return 'dead';
  if (biome === Biome.Conifer) return r < 0.93 ? 'conifer' : 'broad';
  if (biome === Biome.Desert || biome === Biome.Steppe) return 'scrub';
  if (biome === Biome.Jungle || biome === Biome.Swamp) return 'broad';
  // Needles take over up high and towards the Borderlands.
  const cold = Math.min(1, Math.max(0, (elevFt - 2500) / 4500) + Math.max(0, (y - 150) / 1100));
  return r < cold ? 'conifer' : 'broad';
}

/** A slot for a chunk: a free one, or that of the chunk out of use for longest. */
function room(): number {
  const slot = pool.take();
  if (slot >= 0) return slot;
  let old: Chunk | undefined;
  for (const k of chunks.values()) if (k.slot >= 0 && k.seen < tick - 1 && (!old || k.seen < old.seen)) old = k;
  if (!old) return -1;
  drop(old);
  return pool.take();
}
function drop(c: Chunk) { if (c.slot >= 0) pool.give(c.slot); chunks.delete(c.key); }

function grow(c: Chunk) {
  const slot = c.slot < 0 ? room() : c.slot;
  if (slot < 0) return; // all in use: a coarser chunk stands in
  const out = pool.things, step = 2 ** c.level, p: [number, number] = [0, 0], first = slot * CELLS * CELLS * FIELDS;
  const swell = Math.max(1, (reach(c.level) / 6) ** 0.6), mid = c.size / 2;
  let tall = -Infinity;
  const by = [...footprints.values()].filter((t) => Math.abs(wrapNear(t.pos[0] - c.x - mid)) < mid + t.fields * swell && Math.abs(t.pos[1] - c.y - mid) < mid + t.fields * swell);
  out.fill(0, first, first + CELLS * CELLS * FIELDS); // a tree of size 0 is none
  for (let a = 0; a < CELLS; a++) for (let b = 0; b < CELLS; b++) {
    const i = c.i * CELLS * step + a * step, j = c.j * CELLS * step + b * step, rank = rankOf(i, j), wide = SPACING * 2 ** Math.min(rank, 6);
    p[0] = i * SPACING + (dice(i, j, 1) - 0.5) * wide * 0.85; p[1] = j * SPACING + (dice(i, j, 2) - 0.5) * wide * 0.85;
    const cover = coverAt(ctx.terrain, p);
    if (!cover || isFilled(pads, wrapNear(p[0]), p[1]) || cover.shore < 0 || cover.trees < WOOD || cover.biome === Biome.City || dice(i, j, 3) > 0.55 + cover.trees) continue;
    // None among houses and fields: towns plant their own.
    if (by.some((t) => { const dx = wrapNear(p[0] - t.pos[0]), dy = p[1] - t.pos[1]; return Math.hypot(dx, dy) / swell < t.toward[sector(Math.atan2(dy, dx))]; })) continue;
    const elev = ctx.terrain.elevFt(p), kind = KINDS.indexOf(kindAt(cover.biome, elev, p[1], dice(i, j, 4)));
    tall = Math.max(tall, elev);
    out.set([p[0] - c.x, elev / FEET_PER_MILE, c.y - p[1], 0.75 + 0.55 * dice(i, j, 5), dice(i, j, 6) * 6.28, rank + RANKS * kind, 0.84 + 0.42 * dice(i, j, 7), Math.max(1e-4, dice(i, j, 8))], first + (a * CELLS + b) * FIELDS);
  }
  pool.sent(slot);
  c.slot = slot;
  c.elev = tall > -Infinity ? tall : ctx.terrain.elevFt([c.x + mid, c.y + mid]);
  c.stale = false;
}

const heightOver = () => Math.max(0, ctx.camera.position.y - (ctx.terrain.elevFt(ctx.flight.pos) / FEET_PER_MILE) * ctx.space.exaggeration - 0.5);

/** Asks the card how many trees it drew, and keeps that within the budget. */
function weigh() {
  const mine = pool, most = NEAR[ctx.quality.tier], cap = BUDGET[ctx.quality.tier], then = near;
  asked = true;
  mine.counted(ctx.renderer).then((each) => {
    if (mine !== pool) return;
    const total = each.reduce((a, b) => a + b, 0);
    if (total > cap) limit = Math.max(most * 0.2, then * Math.max(0.6, (cap / total) ** 0.6));
    else if (total < cap * 0.75) limit = Math.min(most, then * 1.15);
    if (total > cap * 1.5) near = limit; // a turn into a deep wood
  }).catch(() => { /* the card was taken away */ }).finally(() => { if (mine === pool) asked = false; });
}
/** Lets go of chunks left behind, and marks those whose ground has changed. */
function catchUp() {
  const [px, py] = ctx.flight.pos, far = FARTHEST + 1;
  for (const c of chunks.values()) {
    const dx = c.x + c.size / 2 - px, dy = c.y + c.size / 2 - py;
    if (Math.abs(dx) > far + c.size || Math.abs(dy) > far + c.size) { if (c.seen < tick - 1) drop(c); continue; }
    for (const e of news) if (c.size < e.wide && e.x0 < c.x + c.size && e.x1 > c.x && e.y0 < c.y + c.size && e.y1 > c.y) { c.stale = true; break; }
  }
  news = [];
}

/** Walks down from the coarsest chunks and stops where one is fine enough for its distance. */
function choose(): Chunk[] {
  const out: Chunk[] = [], [px, py] = ctx.flight.pos, cut = uCut.value, over = heightOver();
  const wanted = new Set<Chunk>();
  /** The best trees at hand for a square: null while there are none. A coarse chunk holds some of the very
   *  same trees as the finer ones inside it, so it stands in for them until they have grown. */
  const visit = (level: number, i: number, j: number): Chunk[] | null => {
    const size = SPACING * CELLS * 2 ** level, x = i * size, y = j * size, dx = Math.max(x - px, 0, px - x - size), dy = Math.max(y - py, 0, py - y - size);
    const d = Math.hypot(dx, dy, over), key = ((i + 262144) * 524288 + j + 262144) * (TOP + 1) + level;
    if (d > cut) return [];
    let c = chunks.get(key);
    // Out of sight, with room for a turn of the head before the next look.
    ctx.space.toScene([x + size / 2, y + size / 2], !c || c.stale ? ctx.terrain.elevFt([x + size / 2, y + size / 2]) : c.elev, at);
    ball.set(at, size * 0.75 + 0.3 * d ** 0.5 + 0.15 * d);
    if (!frustum.intersectsSphere(ball)) return [];
    if (!c) chunks.set(key, (c = { key, level, i, j, x, y, size, slot: -1, elev: 0, stale: true, seen: tick, away: d }));
    c.seen = tick; c.away = d;
    if (c.stale) wanted.add(c);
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
  const top = SPACING * CELLS * 2 ** TOP, n = Math.ceil(cut / top);
  const ci = Math.floor(px / top), cj = Math.floor(py / top);
  for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) out.push(...(visit(TOP, i, j) ?? []));
  queue = [...wanted].sort((a, b) => Number(a.slot >= 0) - Number(b.slot >= 0) || (a.away + 0.2) / a.size - (b.away + 0.2) / b.size); // those that look largest first
  return out;
}

const vegetation: Layer = {
  name: 'vegetation',
  init(c) {
    ctx = c;
    pads = [...padsOf(c.world).values()];
    near = limit = NEAR[c.quality.tier];
    shapes = KINDS.flatMap((k) => (k in PLAIN ? [treeShape(k, false)] : [treeShape(k, true), treeShape(k, false)]));
    pool = new Picked({ slots: SLOTS[c.quality.tier], perSlot: CELLS * CELLS, own: FIELDS / 4, slot: 1, shapes, room: BUDGET[c.quality.tier] * 4, pick });
    dress(c.style);
    for (const m of pool.meshes) c.scene.add(m);
    warm(pool.meshes[0], c); // the others share its shader
    const tell = (x0: number, y0: number, x1: number, y1: number, wide: number) => {
      const x = ctx.flight.pos[0] + wrapNear((x0 + x1) / 2 - ctx.flight.pos[0]), half = (x1 - x0) / 2, [px, py] = ctx.flight.pos, far = FARTHEST + 1 + 2 * SPACING * CELLS * 2 ** TOP; // as far as catchUp() keeps chunks
      if (Math.abs(x - px) > half + far || y0 > py + far || y1 < py - far) return;
      news.push({ x0: x - half, x1: x + half, y0, y1, wide });
    };
    stops = [onFootprint((_, was, now) => {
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
    const until = performance.now() + Math.max(SLICE_MS[quality.tier], f.dt * 200); // a slow frame can spare more
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    timer -= f.dt;
    if (timer <= 0) {
      timer = 0.15; tick++;
      const was = shown;
      catchUp();
      if (was.length && !asked) weigh();
      shown = heightOver() < uCut.value ? choose() : (queue = []);
      for (const c of was) if (c.slot >= 0) pool.rows[c.slot * 4 + 3] = 0;
    }
    while (queue.length && performance.now() < until) grow(queue.shift()!);
    for (const c of shown) {
      space.toScene([c.x, c.y], 0, at);
      pool.rows.set([at.x - camera.position.x, -camera.position.y, at.z - camera.position.z, 1], c.slot * 4);
    }
    uGrow.value.x = near;
    uDetail.value = DETAIL[quality.tier];
    frustum.planes.forEach(({ normal: n, constant }, i) => sides[i].set(n.x, n.y, n.z, constant + n.dot(camera.position)));
    if (shown.length) pool.flush(renderer); else pool.rest();
  },
  restyle: dress,
  dispose() {
    for (const stop of stops) stop();
    stops = [];
    pool.dispose(ctx.renderer);
    for (const m of materials) m.dispose();
    for (const s of shapes) s.dispose();
    asked = false; materials = []; shapes = []; shown = []; queue = []; news = []; chunks.clear();
  },
};
export default vegetation;
