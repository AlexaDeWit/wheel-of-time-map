// What grows on the ground near the eye: grass, flowers, ferns, brambles, reeds, fallen leaves and crops, all in cloth (src/trees).
// It stands on one lattice for the whole world, like the trees. Points of the lattice have ranks. The many of the lowest rank
// show for some fifty feet, the few of the next for twice as far, and so on, so that the ground looks equally thick from
// near to far. Each tuft rises out of the ground by its own distance from the eye, and keeps its true size once it stands.
// Nothing is swapped for anything else, so squares of one rank never wait for those of another.
import { Frustum, Vector2, Vector3, Vector4, type BufferGeometry, type Material } from 'three/webgpu';
import { sightOf } from '../../core/view';
import { Loop, cos, float, int, length, mix, renderGroup, select, sin, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';
import { Color } from 'three/webgpu';
import { Biome, FEET_PER_MILE, type Ctx, type Layer, type Placing, type StylePack, type XY } from '../../contracts';
import { deadline } from '../../core/motion';
import { globe } from '../../core/globe';
import { isFilled, type Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { Picked, type Thing } from '../../core/picked';
import { sceneUniforms, turned, warm, type F, type V3 } from '../../core/shader';
import { roomOf, type Room } from '../../trees/clear';
import { dyeTrees, grownTree, herbShapes, levelAt, LUSH, wind } from '../../trees/grow';
import { HERBS, sizeOfHerb } from '../../trees/herbs';
import { meadowOf, type Ground, type Meadow } from '../../trees/meadow';
import { gardenWood } from '../../trees/woods';
import { footprints, inSpots, onFootprint, sector } from '../settlements/footprint';
import { isWorked } from '../../farmland/plots';
import { fieldsOf, inwards, tuftAt, type Fields } from '../../farmland/standing';
import { coverAt } from '../settlements/site';
import { dice } from '../vegetation';

const FT = 1 / FEET_PER_MILE;
/** Feet between points of the lattice, and how far from the eye its lowest rank shows. */
const SPACING = { low: 6.5, mid: 4.6, high: 3 } as const, REACH = { low: 50, mid: 58, high: 64 } as const;
/** Each rank has half as many to a side and shows twice as far. */
const RANKS = 5, CELLS = 8;
/** A tuft begins to rise at this distance, as a share of its rank's reach, and is whole at WHOLE of it. */
const WHOLE = 0.62;
/** Feet within which a tuft has its bent blades, and its single blades. Low things: some twenty and five points tall then. */
const DETAIL = { low: [14, 45], mid: [22, 75], high: [32, 110] } as const;
const SLOTS = { low: 360, mid: 420, high: 640 } as const;
const SLICE_MS = { low: 1, mid: 1.5, high: 2 } as const;
/** Feet kept clear beside a road, and the strip along a river where reeds stand. */
const VERGE = 3, BANK = 16;
/** Tree cover of a wood, and of its edge. */
const WOOD = 0.35, EDGE = 0.12;
const SHAPES = 3, FIELDS = 12;

interface Patch { rank: number; i: number; j: number; key: number; slot: number; x: number; y: number; stale: boolean; /** Bit k for herb k. */ kinds: number; elev: number }

/** uReach: miles from the eye to which each rank shows. */
const uReach = uniformArray(Array.from({ length: RANKS }, () => 1), 'float').setGroup(renderGroup), uDetail = uniform(new Vector2()).setGroup(renderGroup);
const uSizes = uniformArray(HERBS.map((h) => new Vector2(...sizeOfHerb(h)).multiplyScalar(FT)), 'vec2');
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);

function standing({ own: [a, b, c], slot: [from] }: Thing) {
  const up = sceneUniforms.uExaggeration, root = vec3(a.x, a.y.mul(up), a.z).add(from.xyz).toVar() as V3, away = length(root).toVar() as F;
  const reach = (uReach.element(int(c.z)) as any).mul(float(1).sub(b.w.mul(0.3))).toVar() as F;
  const wide = (uSizes.element(int(b.y)) as any).mul(a.w).toVar();
  // Whoever walks here pushes through: what is taller than the eye's own height lies down right at its foot.
  const stay = float(1).sub(smoothstep(WHOLE, 1, away.div(reach))).mul(mix(1, smoothstep(0.4, 1, length(root.xz).div(wide.x)), smoothstep(3 * FT, 4 * FT, wide.y))).toVar() as F;
  return { root, away, kind: b.y as F, stay, size: vec3(wide.x, wide.y, wide.x).toVar() as V3 };
}
function pick(t: Thing) {
  const { root: flat, away, kind, stay, size } = standing(t), root = globe!.closeBy(flat).toVar(), seen = stay.greaterThan(0.01).and(t.own[0].w.greaterThan(0)).toVar() as any, wide = size.x.add(size.y);
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(wide.negate()))); });
  return select(seen, int(kind).mul(SHAPES).add(int(2).sub(levelAt(away, uDetail.y, uDetail.x, t.own[1].w) as any)), int(-1)) as any;
}
const rooted = (pool: Picked): Placing => (p) => {
  const t = pool.thing(), { root, stay, size, away } = standing(t), [, b, slope] = t.own, c = cos(b.x), s = sin(b.x);
  const axes: [V3, V3, V3] = [vec3(c.mul(size.x), 0, s.mul(size.x)), vec3(0, size.y, 0), vec3(s.negate().mul(size.x), 0, c.mul(size.x))];
  const { at, tint } = grownTree(p, away, uDetail.y, uDetail.x, b.w, t.own[0].y.mul(FEET_PER_MILE)), blown = wind(at, b.w, float(1).sub(smoothstep(uDetail.x, uDetail.y, away)), axes, vec3(9, 3, 9));
  const flat = turned(axes, at.add(blown)).toVar() as V3; // it rises straight up, and lies with the slope
  return { fromEye: root.add(vec3(flat.x, flat.y.mul(stay).add(flat.x.mul(slope.x).add(flat.z.mul(slope.y)).mul(sceneUniforms.uExaggeration)), flat.z)), axes, seed: b.w, tint: tint.mul(b.z), local: at };
};

let ctx: Ctx, pool: Picked, material: Material | undefined, shapes: BufferGeometry[] = [], stops: (() => void)[] = [], pads: Pad[] = [], meadow: Meadow, fields: Fields, room: (p: XY, into: Room) => Room;
const patches = new Map<number, Patch>(), near: Room = { road: 0, water: 0, middle: 0 };
let wanted: Patch[] = [], spot: XY = [Infinity, 0], height = 0;
const out = new Float32Array(CELLS * CELLS * FIELDS), frustum = new Frustum(), at = new Vector3();

function dress(style: StylePack) {
  material?.dispose();
  dyeTrees(style);
  const mine = (material = style.material('leaf', { place: rooted(pool), tint: `#${new Color(1, 1, 1).getHexString()}` }));
  for (const m of pool.meshes) m.material = mine;
  warm(pool.meshes[0], ctx, () => material === mine);
}
const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin, wrapNear = (dx: number) => dx - Math.round(dx / lap()) * lap();
const spacing = () => SPACING[ctx.quality.tier] * FT, across = (rank: number) => spacing() * CELLS * 2 ** rank, reach = (rank: number) => REACH[ctx.quality.tier] * 2 ** rank * FT;

/** Is this in a field that somebody works? */
const isTilled = ([x, y]: XY) => { const q = inwards(x, y); return isWorked(q[0], q[1], coverAt(ctx.terrain, q)?.tilled ?? 0); };
/** Seeds a patch: what grows at each of its points, and how the ground lies there. */
function grow(c: Patch) {
  if (c.slot < 0) c.slot = pool.take();
  if (c.slot < 0) return;
  const step = spacing() * 2 ** c.rank, size = across(c.rank), mid: XY = [c.x + size / 2, c.y + size / 2];
  const towns = [...footprints.values()].filter((t) => Math.abs(wrapNear(t.pos[0] - mid[0])) < size + t.fields && Math.abs(t.pos[1] - mid[1]) < size + t.fields), p: [number, number] = [0, 0], e: [number, number] = [0, 0];
  out.fill(0);
  c.kinds = 0; c.stale = false;
  c.elev = ctx.terrain.elevFt(mid);
  for (let a = 0; a < CELLS; a++) for (let b = 0; b < CELLS; b++) {
    // Points that a higher rank has too are left to it.
    const u = c.i * CELLS + a, v = c.j * CELLS + b;
    if (c.rank < RANKS - 1 && !((u | v) & 1)) continue;
    const i = u * 2 ** c.rank, j = v * 2 ** c.rank;
    p[0] = u * step + (dice(i, j, 21) - 0.5) * step * 0.9; p[1] = v * step + (dice(i, j, 22) - 0.5) * step * 0.9;
    const cover = coverAt(ctx.terrain, p);
    if (!cover || cover.shore < 0 || cover.biome === Biome.City) continue;
    // In a field the crop stands instead, moved into its row.
    const crop = isTilled(p) ? tuftAt(fields, p[0], p[1], dice(i, j, 23), dice(i, j, 24)) : undefined;
    if (crop === null || (crop?.rows && c.rank > 2)) continue; // a few plants of a row, far apart, look like shrubs
    if (crop) { p[0] = crop.x; p[1] = crop.y; }
    if (isFilled(pads, wrapNear(p[0]), p[1])) continue;
    room(p, near);
    if (near.road < VERGE || near.water < 0) continue;
    const bank = near.water < BANK || (cover.biome !== Biome.Beach && cover.shore * FEET_PER_MILE < BANK && cover.shore > 0);
    if (towns.some((t) => { const dx = wrapNear(p[0] - t.pos[0]), dy = p[1] - t.pos[1]; return t.spots ? inSpots(t.spots, dx, dy, true) : Math.hypot(dx, dy) < t.toward[sector(Math.atan2(dy, dx))]; })) continue;
    const ground: Ground = bank ? 'Bank' : cover.biome === Biome.Conifer || cover.biome === Biome.Jungle ? cover.biome : cover.trees >= WOOD ? 'Wood' : cover.trees >= EDGE && cover.biome !== Biome.Farmland ? 'Edge' : cover.biome === Biome.Forest ? 'Edge' : cover.biome;
    const kind = crop ? HERBS.indexOf(crop.herb) : meadow(p, ground, dice(i, j, 23), dice(i, j, 24));
    if (kind < 0) continue;
    const ft = ctx.terrain.elevFt(p), d = 3 * FT, rise = (dx: number, dy: number) => { e[0] = p[0] + dx * d; e[1] = p[1] + dy * d; return ctx.terrain.elevFt(e); }, slope = (v: number) => Math.min(1.2, Math.max(-1.2, v / 6));
    out.set([p[0] - c.x, ft * FT, c.y - p[1], crop ? crop.size * (0.88 + 0.24 * dice(i, j, 25)) : 0.72 + 0.5 * dice(i, j, 25), dice(i, j, 26) * 6.28, kind, 0.84 + 0.32 * dice(i, j, 27), Math.max(1e-4, dice(i, j, 28)), slope(rise(1, 0) - rise(-1, 0)), slope(rise(0, -1) - rise(0, 1)), c.rank, 0], (a * CELLS + b) * FIELDS);
    c.kinds |= 1 << kind;
  }
  pool.send(c.slot, out);
}
function drop(c: Patch) { if (c.slot >= 0) pool.give(c.slot); c.slot = -1; patches.delete(c.key); }

/** Lists the patches within reach of the eye, the nearest for its reach first, and lets go of those left behind. */
function look() {
  const [px, py] = ctx.flight.pos, over = Math.max(0, ctx.camera.position.y - ctx.terrain.elevFt(ctx.flight.pos) * FT * ctx.space.exaggeration);
  spot = [px, py]; height = ctx.camera.position.y;
  wanted = [];
  const away = (c: Patch) => { const s = across(c.rank); return Math.hypot(Math.max(c.x - px, 0, px - c.x - s), Math.max(c.y - py, 0, py - c.y - s), over) / reach(c.rank); };
  for (const c of patches.values()) if (away(c) > 1.6) drop(c);
  for (let rank = 0; rank < RANKS; rank++) {
    const size = across(rank), far = reach(rank) * 1.25; // a little early, so that it is there before it shows
    if (over > far) continue;
    for (let i = Math.floor((px - far) / size); i * size < px + far; i++) for (let j = Math.floor((py - far) / size); j * size < py + far; j++) {
      const key = ((i + 2 ** 23) * 2 ** 24 + j + 2 ** 23) * RANKS + rank;
      let c = patches.get(key);
      if (!c) { c = { rank, i, j, key, slot: -1, x: i * size, y: j * size, stale: true, kinds: 0, elev: 0 }; if (away(c) > 1.25) continue; patches.set(key, c); }
      if (c.stale) wanted.push(c);
    }
  }
  const order = new Map(wanted.map((c) => [c, away(c)]));
  wanted.sort((a, b) => order.get(b)! - order.get(a)!); // the last is the next
}

const undergrowth: Layer = {
  name: 'undergrowth',
  init(c) {
    ctx = c;
    const { tier } = c.quality;
    pads = [...padsOf(c.world).values()];
    meadow = meadowOf([...c.world.regions, ...gardenWood(c.world.places)]);
    room = roomOf(c.world);
    fields = fieldsOf(c.world);
    shapes = HERBS.flatMap((h) => herbShapes(h, LUSH[tier]));
    pool = new Picked({ slots: SLOTS[tier], perSlot: CELLS * CELLS, own: FIELDS / 4, slot: 1, shapes, pick });
    dress(c.style);
    for (const m of pool.meshes) c.scene.add(m);
    const stale = (x0: number, y0: number, x1: number, y1: number) => {
      for (const p of patches.values()) { const s = across(p.rank), x = x0 + wrapNear(p.x + s / 2 - (x0 + x1) / 2) + (x1 - x0) / 2; if (x + s > x0 && x - s < x1 && p.y < y1 && p.y + s > y0) p.stale = true; }
      spot = [Infinity, 0];
    };
    stops = [c.terrain.onRefine(stale), onFootprint((_, was, now) => { for (const f of was ? [was, now] : [now]) { const r = Math.max(f.fields, f.houses); stale(f.pos[0] - r, f.pos[1] - r, f.pos[0] + r, f.pos[1] + r); } })];
    pool.flush(c.renderer); // the buffers are made now, not on the way
  },
  update(f) {
    const { camera, quality, renderer, flight, space } = ctx, [px, py] = flight.pos;
    for (let k = 0; k < RANKS; k++) uReach.array[k] = reach(k);
    uDetail.value.fromArray(DETAIL[quality.tier]).multiplyScalar(FT);
    const until = f.dt > 0.05 ? performance.now() + f.dt * 40 : deadline(SLICE_MS[quality.tier]);
    if (Math.hypot(px - spot[0], py - spot[1], camera.position.y - height) > across(0) / 4) look();
    while (wanted.length) { const c = wanted.pop()!; if (patches.has(c.key) && c.stale) grow(c); if (performance.now() > until) break; }
    const { rows } = pool, over = camera.position.y;
    space.toScene([px, py], 0, at);
    const ex = at.x - camera.position.x - px, ez = at.z - camera.position.z + py;
    sightOf(camera, frustum);
    let kinds = 0;
    for (const c of patches.values()) {
      if (c.slot < 0) continue;
      const o = c.slot * 4, on = c.kinds > 0 && Math.abs(over - c.elev * FT * space.exaggeration) < reach(c.rank) + 0.1;
      rows[o] = c.x + ex; rows[o + 1] = -over; rows[o + 2] = ez - c.y; rows[o + 3] = +on;
      if (on) kinds |= c.kinds;
    }
    frustum.planes.forEach(({ normal: n, constant }, i) => sides[i].set(n.x, n.y, n.z, constant + n.dot(camera.position)));
    if (kinds) { pool.flush(renderer); pool.only((k) => ((kinds >> Math.floor(k / SHAPES)) & 1) > 0); } else pool.rest();
  },
  restyle: dress,
  dispose() {
    for (const stop of stops) stop();
    stops = [];
    pool.dispose(ctx.renderer);
    material?.dispose();
    for (const s of shapes) s.dispose();
    material = undefined; shapes = []; wanted = []; patches.clear(); spot = [Infinity, 0];
  },
};
export default undergrowth;
