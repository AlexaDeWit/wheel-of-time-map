// What stands in and round the fields near the eye: hedges, stone walls, rail fences, haycocks, orchards, olive groves and
// grazing beasts. Where each thing stands hangs on the place alone (src/farmland/standing.ts), on the lines the ground shows.
// The crops themselves grow in the undergrowth layer. A field's low things and its trees come separately, as trees show from farther off.
// Each thing rises out of the ground at a distance that suits its height, when it is a few pixels tall, and then keeps its true size.
import { Color, Frustum, Vector2, Vector3, Vector4, type BufferGeometry, type Material } from 'three/webgpu';
import { sightOf } from '../../core/view';
import { Loop, cos, float, int, length, min, renderGroup, select, sin, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';
import { Biome, FEET_PER_MILE, type Ctx, type Layer, type Placing, type StylePack, type XY } from '../../contracts';
import { deadline } from '../../core/motion';
import { globe } from '../../core/globe';
import { isFilled, type Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { Picked, type Thing } from '../../core/picked';
import { sceneUniforms, turned, warm, type F, type V3 } from '../../core/shader';
import { BEASTS, type Beast } from '../../farmland/crops';
import { herds } from '../../farmland/herds';
import { isWorked, plotsOf, unbend, type Plot } from '../../farmland/plots';
import { fieldsOf, squaresNear, standingIn, TREES, type Fields, type Kind, type Standing } from '../../farmland/standing';
import { cutStock, sizeOfStock, STOCK } from '../../farmland/stock';
import { roomOf, type Room } from '../../trees/clear';
import { dyeTrees, geometry, grownTree, levelAt, LUSH, shapeAt, shapesOf, wind } from '../../trees/grow';
import { sizeOf } from '../../trees/species';
import { laySolids, type Source } from '../../core/solids';
import { bole } from '../settlements/solid';
import { footprints, inSpots, onFootprint, sector } from '../settlements/footprint';
import { coverAt } from '../settlements/site';

const FT = 1 / FEET_PER_MILE;
const KINDS: readonly Kind[] = [...TREES, ...STOCK], TREE_SHAPES = 4, STOCK_SHAPES = 3;
/** The kind that a shape of the pool belongs to. */
const kindOf = (shape: number) => { const k = shape - TREES.length * TREE_SHAPES; return k < 0 ? Math.floor(shape / TREE_SHAPES) : TREES.length + Math.floor(k / STOCK_SHAPES); };
/** A thing rises at so many times its own height, and is whole at WHOLE of that. */
const REACH = { low: 210, mid: 280, high: 340 } as const, WHOLE = 0.66;
/** Miles within which a field gets its low things, and its trees. */
const NEAR = { low: 0.21, mid: 0.28, high: 0.34 } as const, FAR = { low: 0.45, mid: 0.6, high: 0.8 } as const;
/** Times its own height within which a thing has its leaves or stones, its boughs, and for a tree more than an outline. */
const DETAIL = { low: [6, 20, 45], mid: [9, 32, 60], high: [13, 44, 80] } as const;
const SLOTS = { low: 420, mid: 640, high: 1_000 } as const, SLICE_MS = { low: 1, mid: 1.5, high: 2 } as const;
const HELD = 64, FIELDS = 12;

/** A field's low things, or its trees. */
interface Patch { plot: Plot; i: number; j: number; tall: boolean; key: string; /** Its middle, and miles from there to its corners. */ x: number; y: number; r: number; elev: number; slots: number[]; stale: boolean; /** Bit k for kind k. */ kinds: number; /** What stands in it once more on the page, while the camera is in it. */ solid?: Float32Array }
const uFar = uniform(1).setGroup(renderGroup), uReach = uniform(1).setGroup(renderGroup), uDetail = uniform(new Vector3()).setGroup(renderGroup);
const sizes = KINDS.map((k) => [...((TREES as readonly string[]).includes(k) ? sizeOf(k as (typeof TREES)[number]) : sizeOfStock(k as (typeof STOCK)[number]))] as [number, number]);
const uSizes = uniformArray(sizes.map((s) => new Vector2(...s).multiplyScalar(FT)), 'vec2');
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);

function standing({ own: [a, b], slot: [from] }: Thing) {
  const root = vec3(a.x, a.y.mul(sceneUniforms.uExaggeration), a.z).add(from.xyz).toVar() as V3, wide = (uSizes.element(int(b.y)) as any).mul(a.w).toVar(), tall = wide.y as F;
  const reach = min(tall.mul(uReach), uFar).mul(float(1).sub(b.w.mul(0.2))), stay = float(1).sub(smoothstep(WHOLE, 1, length(root).div(reach))).toVar() as F;
  return { root, stay, kind: b.y as F, size: vec3(wide.x, wide.y, wide.x).toVar() as V3, /** In times its own height. */ away: length(root).div(tall).toVar() as F };
}
function pick(t: Thing) {
  const { root: flat, away, kind, stay, size } = standing(t), seed = t.own[1].w, root = globe!.closeBy(flat).toVar(), seen = stay.greaterThan(0.01).and(t.own[0].w.greaterThan(0)).toVar() as any, wide = size.x.add(size.y);
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(wide.negate()))); });
  const tree = int(kind).mul(TREE_SHAPES).add(shapeAt(away, uDetail as any, seed) as any), other = int(kind).sub(TREES.length).mul(STOCK_SHAPES).add(TREES.length * TREE_SHAPES).add(int(2).sub(levelAt(away, uDetail.y, uDetail.x, seed) as any));
  return select(seen, select(kind.lessThan(TREES.length - 0.5), tree as any, other as any), int(-1)) as any;
}
const rooted = (pool: Picked): Placing => (p) => {
  const t = pool.thing(), { root, stay, size, away, kind } = standing(t), [, b, slope] = t.own, c = cos(b.x), s = sin(b.x);
  const axes: [V3, V3, V3] = [vec3(c.mul(size.x), 0, s.mul(size.x)), vec3(0, size.y, 0), vec3(s.negate().mul(size.x), 0, c.mul(size.x))];
  const { at, tint } = grownTree(p, away, uDetail.y, uDetail.x, b.w), sways = select(kind.lessThan(TREES.length + 0.5), 1, 0) as unknown as F; // trees and hedges
  const flat = turned(axes, at.add(wind(at, b.w, float(1).sub(smoothstep(uDetail.x, uDetail.y, away)).mul(sways) as F, axes))).toVar() as V3;
  // It rises straight up. What runs along the ground lies with the slope, and a tree stands upright.
  return { fromEye: root.add(vec3(flat.x, flat.y.mul(stay).add(flat.x.mul(slope.x).add(flat.z.mul(slope.y)).mul(sceneUniforms.uExaggeration)), flat.z)), axes, seed: b.w, tint: tint.mul(b.z), local: at };
};

let ctx: Ctx, pool: Picked, material: Material | undefined, shapes: BufferGeometry[] = [], stops: (() => void)[] = [], pads: Pad[] = [], fields: Fields, room: (p: XY, into: Room) => Room;
const patches = new Map<string, Patch>(), squares = new Map<string, Patch[]>(), near: Room = { road: 0, water: 0, middle: 0 }, out = new Float32Array(HELD * FIELDS);
let wanted: Patch[] = [], spot: XY = [Infinity, 0], height = 0;
const frustum = new Frustum(), at = new Vector3();

function dress(style: StylePack) {
  material?.dispose();
  dyeTrees(style);
  const mine = (material = style.material('leaf', { place: rooted(pool), tint: `#${new Color(1, 1, 1).getHexString()}` }));
  for (const m of pool.meshes) m.material = mine;
  warm(pool.meshes[0], ctx, () => material === mine);
}
const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin, wrapNear = (dx: number) => dx - Math.round(dx / lap()) * lap();
const reachOf = (tall: boolean) => (tall ? FAR : NEAR)[ctx.quality.tier];

/** The fields of a square mile, each twice: once for its low things and once for its trees. */
function fieldsIn(i: number, j: number): Patch[] {
  const key = `${i}/${j}`;
  let all = squares.get(key);
  if (!all) {
    if (squares.size > 60) squares.clear();
    squares.set(key, (all = plotsOf(i, j).flatMap((plot) => {
      const [x, y] = unbend(i + plot.x0 + plot.w / 2, j + plot.y0 + plot.h / 2), r = Math.hypot(plot.w, plot.h) * 0.72;
      return [false, true].map((tall): Patch => ({ plot, i, j, tall, key: `${i}/${j}/${plot.node}/${+tall}`, x, y, r, elev: 0, slots: [], stale: true, kinds: 0 }));
    })));
  }
  return all;
}

/** What stands in a field, where the ground lets it. */
function found(c: Patch) {
  const known = new Map<number, boolean>();
  const worked = (q: Plot) => {
    let yes = known.get(q.node);
    if (yes === undefined) { const m = unbend(c.i + q.x0 + q.w / 2, c.j + q.y0 + q.h / 2); known.set(q.node, (yes = isWorked(m[0], m[1], coverAt(ctx.terrain, m)?.tilled ?? 0))); }
    return yes;
  };
  const towns = [...footprints.values()].filter((t) => Math.abs(wrapNear(t.pos[0] - c.x)) < c.r + t.fields && Math.abs(t.pos[1] - c.y) < c.r + t.fields);
  /** No road, water, house or yard here. */
  const free = (p: XY, half: number) => {
    const cover = coverAt(ctx.terrain, p);
    if (!cover || cover.shore < 0 || cover.biome === Biome.City || isFilled(pads, wrapNear(p[0]), p[1])) return false;
    room(p, near);
    return near.road > half && near.water > half && !towns.some((t) => { const dx = wrapNear(p[0] - t.pos[0]), dy = p[1] - t.pos[1]; return t.spots ? inSpots(t.spots, dx, dy) : Math.hypot(dx, dy) < t.toward[sector(Math.atan2(dy, dx))]; });
  };
  /** Steep parts of a field are left alone: is the ground tilled here, on either hand of a line? */
  const tilled = ({ x, y }: { x: number; y: number }) => {
    const k = 0.018 / Math.max(0.018, Math.hypot(c.x - x, c.y - y)), at = (way: number) => (coverAt(ctx.terrain, [x + (c.x - x) * k * way, y + (c.y - y) * k * way])?.tilled ?? 0) > 0;
    return at(1) || at(-1);
  };
  return standingIn(fields, c.plot, c.i, c.j, worked, c.tall).filter((s) => tilled(s) && free([s.x, s.y], 7));
}
const isBeast = (s: { kind: string }) => (BEASTS as readonly string[]).includes(s.kind);
/** Writes down a thing in a field: FIELDS numbers. */
function row(c: Patch, s: Standing, into: Float32Array, o: number) {
  const d = 5 * FT, p: XY = [s.x, s.y], rise = (dx: number, dy: number) => ctx.terrain.elevFt([s.x + dx * d, s.y + dy * d]), slope = (v: number) => (c.tall ? 0 : Math.min(1.2, Math.max(-1.2, v / 10)));
  into.set([s.x - c.x, ctx.terrain.elevFt(p) * FT, c.y - s.y, s.size, -s.turn, KINDS.indexOf(s.kind), s.shade, s.seed, slope(rise(1, 0) - rise(-1, 0)), slope(rise(0, -1) - rise(0, 1)), 0, 0], o);
}
/** What of a thing is in the camera's way: walls, rails and haycocks as they are from afar, and the boles of trees. Hedges are leaves. */
const skins = KINDS.map((k) => (k === 'hedge' ? null : (STOCK as readonly string[]).includes(k) ? cutStock(k as (typeof STOCK)[number], 0).at : bole()));
const solids: Source = (a, put) => {
  const far = a.reach * FT, x = ctx.flight.pos[0] + wrapNear(a.p[0] - ctx.flight.pos[0]), y = a.p[1];
  for (const c of patches.values()) {
    if (!c.slots.length || Math.hypot(c.x - x, c.y - y) > c.r + far * 1.5 || Math.abs(a.ft - c.elev) > 400 + a.reach) continue;
    const rows = (c.solid ??= (() => { const all = found(c).filter((s) => !isBeast(s)), own = new Float32Array(all.length * FIELDS); all.forEach((s, k) => row(c, s, own, k * FIELDS)); return own; })());
    for (let o = 0; o < rows.length; o += FIELDS) {
      const dx = (rows[o] + c.x - x) * FEET_PER_MILE, dz = (rows[o + 2] + y - c.y) * FEET_PER_MILE, kind = rows[o + 5], skin = skins[kind];
      if (!skin || Math.abs(dx) > a.reach + 20 || Math.abs(dz) > a.reach + 20) continue;
      const w = sizes[kind][0] * rows[o + 3], u = Math.cos(rows[o + 4]) * w, v = Math.sin(rows[o + 4]) * w, lean = (e: number, s: number) => e * rows[o + 8] + s * rows[o + 9];
      put(skin, [u, lean(u, v), v], [0, sizes[kind][1] * rows[o + 3], 0], [-v, lean(-v, u), u], [dx, rows[o + 1] * FEET_PER_MILE - a.ft, dz]);
    }
  }
};
/** Sets up what stands in a field. */
function grow(c: Patch) {
  c.stale = false;
  c.solid = undefined;
  c.elev = ctx.terrain.elevFt([c.x, c.y]);
  const here = found(c), beasts = here.filter(isBeast), all = here.filter((s) => !isBeast(s)), need = Math.ceil(all.length / HELD);
  if (beasts.length) herds.set(c.key, beasts.map(({ kind, x, y, turn, size, seed }) => ({ kind: kind as Beast, x, y, ft: ctx.terrain.elevFt([x, y]), turn, size, seed }))); else herds.delete(c.key);
  while (c.slots.length > need) pool.give(c.slots.pop()!);
  while (c.slots.length < need) { const slot = pool.take(); if (slot < 0) break; c.slots.push(slot); }
  c.kinds = 0;
  c.slots.forEach((slot, n) => {
    out.fill(0);
    for (let k = 0; k < HELD && n * HELD + k < all.length; k++) {
      const s = all[n * HELD + k];
      c.kinds |= 1 << KINDS.indexOf(s.kind);
      row(c, s, out, k * FIELDS);
    }
    pool.send(slot, out);
  });
}
function drop(c: Patch) { for (const s of c.slots) pool.give(s); c.slots = []; c.stale = true; patches.delete(c.key); herds.delete(c.key); }

const over = () => Math.max(0, ctx.camera.position.y - ctx.terrain.elevFt(ctx.flight.pos) * FT * ctx.space.exaggeration);
/** Lists the fields within reach of the eye, the nearest first, and lets go of those left behind. */
function look() {
  const [px, py] = ctx.flight.pos, high = over(), away = (c: Patch) => Math.hypot(Math.max(0, Math.hypot(c.x - px, c.y - py) - c.r), high) / reachOf(c.tall);
  spot = [px, py]; height = ctx.camera.position.y;
  wanted = [];
  for (const c of patches.values()) if (away(c) > 1.45) drop(c);
  if (high > reachOf(true) * 1.15) return;
  for (const [i, j] of squaresNear(px, py, reachOf(true) * 1.15)) for (const c of fieldsIn(i, j)) {
    if (away(c) > 1.15) continue; // a little early, so that it is there before it shows
    const { key } = c, now = patches.get(key) ?? c;
    if (now === c) patches.set(key, c);
    if (now.stale) wanted.push(now);
  }
  const order = new Map(wanted.map((c) => [c, away(c)]));
  wanted.sort((a, b) => order.get(b)! - order.get(a)!); // the last is the next
}

const farmland: Layer = {
  name: 'farmland',
  init(c) {
    ctx = c;
    const { tier } = c.quality;
    pads = [...padsOf(c.world).values()];
    fields = fieldsOf(c.world);
    room = roomOf(c.world);
    shapes = [...TREES.flatMap((k) => shapesOf(k, LUSH[tier])), ...STOCK.flatMap((k) => ([2, 1, 0] as const).map((l) => geometry(cutStock(k, l))))];
    pool = new Picked({ slots: SLOTS[tier], perSlot: HELD, own: FIELDS / 4, slot: 1, shapes, pick });
    dress(c.style);
    for (const m of pool.meshes) c.scene.add(m);
    const stale = (x0: number, y0: number, x1: number, y1: number) => {
      // A line between two fields hangs on both, so a field hears of changes a little way outside it too.
      for (const p of patches.values()) { const r = p.r + 0.1, x = (x0 + x1) / 2 + wrapNear(p.x - (x0 + x1) / 2); if (x + r > x0 && x - r < x1 && p.y - r < y1 && p.y + r > y0) p.stale = true; }
      spot = [Infinity, 0];
    };
    stops = [laySolids(solids), c.terrain.onRefine(stale), onFootprint((_, was, now) => { for (const f of was ? [was, now] : [now]) { const r = Math.max(f.fields, f.houses); stale(f.pos[0] - r, f.pos[1] - r, f.pos[0] + r, f.pos[1] + r); } })];
    pool.flush(c.renderer); // the buffers are made now, not on the way
  },
  update(f) {
    const { camera, quality, renderer, flight, space } = ctx, [px, py] = flight.pos;
    uFar.value = FAR[quality.tier]; uReach.value = REACH[quality.tier];
    uDetail.value.fromArray(DETAIL[quality.tier]);
    const until = f.dt > 0.05 ? performance.now() + f.dt * 40 : deadline(SLICE_MS[quality.tier]);
    if (Math.hypot(px - spot[0], py - spot[1], camera.position.y - height) > 0.02) look();
    while (wanted.length) { const c = wanted.pop()!; if (c.stale && patches.get(c.key) === c) grow(c); if (performance.now() > until) break; }
    const { rows } = pool, eye = camera.position.y;
    space.toScene([px, py], 0, at);
    const ex = at.x - camera.position.x - px, ez = at.z - camera.position.z + py;
    sightOf(camera, frustum);
    let kinds = 0;
    for (const c of patches.values()) for (const slot of c.slots) {
      const o = slot * 4, on = Math.abs(eye - c.elev * FT * space.exaggeration) < reachOf(c.tall) + 0.1;
      rows[o] = c.x + ex; rows[o + 1] = -eye; rows[o + 2] = ez - c.y; rows[o + 3] = +on;
      if (on) kinds |= c.kinds;
    }
    frustum.planes.forEach(({ normal: n, constant }, i) => sides[i].set(n.x, n.y, n.z, constant + n.dot(camera.position)));
    if (kinds) { pool.flush(renderer); pool.only((k) => ((kinds >> kindOf(k)) & 1) > 0); } else pool.rest();
  },
  restyle: dress,
  dispose() {
    for (const stop of stops) stop();
    stops = [];
    pool.dispose(ctx.renderer);
    material?.dispose();
    for (const s of shapes) s.dispose();
    material = undefined; shapes = []; wanted = []; patches.clear(); herds.clear(); squares.clear(); spot = [Infinity, 0];
  },
};
export default farmland;
