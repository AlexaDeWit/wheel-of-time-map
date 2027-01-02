// What makes the Blight feel wrong and alive close by: what grows underfoot, lights that drift over it at night, and how foul
// the air is round the camera, which the style's haze shows. The ground's own sickness is the style's, and the trees
// belong to the vegetation layer.
//
// From the books: the plants (see plants.ts), and groups of sickly green lights, like glowing insects, that pass over the
// trees after dark (AMoL 34). That plants lean towards whoever comes near is ours, after trees there that snatch at
// travellers (EotW 49, AMoL 35), and so are all sizes and paths.
//
// Plants stand on one lattice for the whole world, in squares that are made as they come near and then stay on the
// graphics card (core/picked.ts). None changes size with the camera's height: they only sink into the ground with distance.
import { Color, Frustum, Matrix4, Vector3, Vector4, type Material } from 'three/webgpu';
import { sightOf } from '../../core/view';
import { Loop, attribute, cos, float, floor, fract, int, length, normalize, renderGroup, select, sin, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';
import { Biome, FEET_PER_MILE as MILE, type Ctx, type Layer, type Placing, type StylePack, type XY } from '../../contracts';
import { deadline } from '../../core/motion';
import { globe } from '../../core/globe';
import { isFilled, type Pad } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { Picked, type Thing } from '../../core/picked';
import { Instances, instance, sceneUniforms, turned, warm, type F, type V3, type V4 } from '../../core/shader';
import { coverAt, isWet } from '../settlements/site';
import { DYES, plantShapes, spark } from './plants';
import { makeGarden, type Garden } from './garden';
import { makeLurker, type Lurker } from './lurker';
import { makeStorm, type Storm } from './storm';

const SIDE = 24, STEP = 4.5 / MILE, WIDE = SIDE * STEP;                // plants along a square, and miles between them
const REACH = { low: 0.045, mid: 0.07, high: 0.1 } as const;          // miles at which the last has sunk away
const SOON = WIDE * 1.5;                                              // squares are made this much before they are seen
const STRAY = 0.14;                                                   // miles over which growth thins out at the Blight's edge
const SLICE_MS = 1.5, FIELDS = 8;
const SWARMS = 14, SPARKS = 36, CELL = 0.24, FAR = 0.55;               // lights: one swarm to a cell of this many miles, some empty
const TAU = Math.PI * 2;

/** Even hash of a lattice point, 0 to 1. */
export function dice(i: number, j: number, k: number): number {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 101, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
/** Smooth, 0 to 1, one swell to a whole number. */
const swell = (x: number, y: number, k: number) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (dice(i, j, k) * (1 - s) + dice(i + 1, j, k) * s) * (1 - t) + (dice(i, j + 1, k) * (1 - s) + dice(i + 1, j + 1, k) * s) * t;
};
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What grows at a place, as a number in PLANTS, or -1. Patches of a kind keep together. */
export function plantAt(x: number, y: number, biome: Biome, trees: number, r: number, k: number): number {
  const bare = biome === Biome.Rock || biome === Biome.Hills;
  if (biome !== Biome.Blight && !bare) return -1;
  const lush = swell(x * 70, y * 70, 1), patch = swell(x * 45, y * 45, 2);
  if (r > (bare ? 0.1 + 0.35 * lush : 0.4 + 0.55 * lush)) return -1;
  if (bare) return 0; // stone, speckled with knife-grass (ToM epilogue)
  const shade = Math.min(1, trees * 1.3), w = [0.5 * (1.4 - shade) * (patch > 0.5 ? 1.6 : 0.5), 0.36 * (patch > 0.5 ? 0.5 : 1.6), 0.12 + 0.16 * shade, 0.05 + 0.09 * shade * lush, 0.03 + 0.07 * shade];
  let left = k * w.reduce((a, b) => a + b);
  for (let i = 0; i < w.length; i++) { left -= w[i]; if (left <= 0) return i; }
  return 0;
}

interface Square { key: number; x: number; y: number; slot: number; away: number; stale: boolean; /** 0..1, as it comes up. */ up: number; low: number; high: number; bare: boolean }
let ctx: Ctx, storm: Storm | null = null, lurker: Lurker | null = null, garden: Garden | null = null, pool: Picked, material: Material | undefined, glow: Material | undefined, lights: Instances, pads: Pad[] = [], stop = () => {}, foul = 0, reach = 0, asked = 0, wanted = 0, some = false, rings: readonly (readonly XY[])[] = [], first = true;
const squares = new Map<number, Square>(), out = new Float32Array(SIDE * SIDE * FIELDS);
const uFar = uniform(0.1).setGroup(renderGroup), uNight = uniform(0).setGroup(renderGroup);
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);
const swarms = Array.from({ length: SWARMS }, () => new Vector4()), uSwarms = uniformArray(swarms, 'vec4').setGroup(renderGroup);
const cells: (number | undefined)[] = Array(SWARMS).fill(undefined);
const dyes = DYES.map(() => new Vector3()), uDyes = uniformArray(dyes, 'vec3'), made = new Color();
const frustum = new Frustum(), view = new Matrix4(), at = new Vector3();

/** Where a plant stands from the eye, and how much of it is up. */
function standing({ own: [a, b], slot: [row] }: Thing) {
  const root = vec3(a.x, a.y.mul(sceneUniforms.uExaggeration), a.z).add(row.xyz).toVar() as V3, away = length(root).toVar() as F;
  const far = uFar.mul(float(0.3).add(b.w.mul(b.w).mul(0.7))); // most are there near by only, and none go along one line
  return { root, away, kind: b.y as F, stay: row.w.mul(float(1).sub(smoothstep(far.mul(0.5), far, away))).mul(a.w) as F };
}
function pick(t: Thing) {
  const { root: flat, kind, stay } = standing(t), root = (globe ? globe.closeBy(flat) : flat).toVar(), seen = stay.greaterThan(0.02).toVar() as any;
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(-5 / MILE))); });
  return select(seen, int(kind), int(-1)) as any;
}
const rooted: Placing = (p) => {
  const t = pool.thing(), { root, away, stay } = standing(t), [, b] = t.own, c = cos(b.x), s = sin(b.x), k = stay.div(MILE);
  const axes: [V3, V3, V3] = [vec3(c, 0, s).mul(k), vec3(0, k, 0), vec3(s.negate(), 0, c).mul(k)];
  const give = attribute<'vec4'>('aFrom', 'vec4') as V4, band = attribute<'float'>('aBand', 'float') as F, dye = floor(band.div(4)).toVar(), { uTime } = sceneUniforms, own = b.w.mul(50);
  const beat = sin(uTime.mul(1.9).add(own)), swollen = attribute<'vec3'>('normal', 'vec3').mul(beat.mul(beat).mul(give.y).mul(0.11));
  const crawl = vec3(sin(uTime.mul(0.55).add(give.z.mul(5)).add(own)), cos(uTime.mul(0.8).add(give.z.mul(7)).add(own)).mul(0.35).add(0.2), cos(uTime.mul(0.45).add(give.z.mul(4)).add(own))).mul(give.z.mul(0.34));
  const blown = vec3(sin(uTime.mul(1.1).add(own)).mul(0.05), 0, cos(uTime.mul(0.8).add(own.mul(1.3))).mul(0.04)).mul(give.x);
  // Within some forty feet everything leans the way of whoever is there.
  const near = float(1).sub(smoothstep(8 / MILE, 40 / MILE, away)), lean = normalize(vec3(root.x, 0, root.z).negate().add(1e-9)).mul(near.mul(give.x).mul(0.3)).mul(k);
  return { fromEye: root.add(turned(axes, p.add(swollen).add(crawl).add(blown))).add(lean), axes, size: vec3(stay), seed: b.w, tint: (uDyes.element(int(dye)) as unknown as V3).mul(band.sub(dye.mul(4))).mul(b.z) as V3 };
};
/** A light: its swarm's middle, and a path of its own round it. */
const flying: Placing = (p) => {
  const { at: n } = instance(), swarm = uSwarms.element(int(n.x)) as unknown as V4, { uTime } = sceneUniforms, r = (k: number): F => fract(sin(n.y.mul(12.989).add(n.x.mul(3.7)).add(k * 7.13)).mul(4375.5)) as F;
  const turn = (k: number): F => uTime.mul(r(k).mul(0.9).add(0.35)).add(r(k + 1).mul(TAU)) as F, wide = r(9).mul(0.8).add(0.2);
  const off = vec3(sin(turn(1)).mul(70).add(sin(turn(3).mul(2.3)).mul(14)), sin(turn(5)).mul(16).add(sin(turn(7).mul(3.1)).mul(5)), cos(turn(1)).mul(50).add(cos(turn(2).mul(1.7)).mul(18))).mul(wide);
  const k = swarm.w.mul(uNight).mul(r(4).mul(1.1).add(0.7)).mul(sin(uTime.mul(r(6).mul(3).add(1.5)).add(r(8).mul(TAU))).mul(0.3).add(0.8)).mul(3.6 / MILE).toVar();
  const axes: [V3, V3, V3] = [vec3(k, 0, 0), vec3(0, k, 0), vec3(0, 0, k)];
  return { fromEye: swarm.xyz.add(off.div(MILE)).add(p.mul(k)), axes, size: vec3(1), seed: r(4) };
};

function dress(style: StylePack) {
  material?.dispose(); glow?.dispose();
  DYES.forEach((d, i) => { made.set(style.blight[d]); dyes[i].set(made.r, made.g, made.b); });
  const mine = (material = style.material('leaf', { place: rooted, tint: `#${new Color(1, 1, 1).getHexString()}` }));
  glow = style.material('glow', { place: flying, tint: style.blight.light });
  for (const m of pool.meshes) m.material = mine;
  lights.material = glow;
  warm(pool.meshes[0], ctx, () => material === mine);
  warm(lights, ctx, () => material === mine);
}

const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin;
const wrapNear = (dx: number) => dx - Math.round(dx / lap()) * lap();
const inside = (ring: readonly XY[], x: number, y: number) => {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }
  return odd;
};

/** Plants a square. */
function plant(s: Square) {
  const i0 = Math.round(s.x / STEP), j0 = Math.round(s.y / STEP), mid = coverAt(ctx.terrain, [s.x + WIDE / 2, s.y + WIDE / 2]);
  let n = 0;
  s.low = Infinity; s.high = -Infinity;
  out.fill(0);
  // A few looks at the ground round a square are enough to leave healthy country alone. Where they differ, each plant looks
  // for itself, a little way off, so that the growth thins out at the edge and doesn't stop along a line.
  const round = [mid, ...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => coverAt(ctx.terrain, [s.x + a * STRAY, s.y + b * STRAY]))];
  const sick = round.some((c) => c && (c.biome === Biome.Blight || ((c.biome === Biome.Rock || c.biome === Biome.Hills) && rings.some((r) => inside(r, s.x, s.y))))), mixed = round.some((c) => c?.biome !== mid?.biome);
  if (sick) for (let a = 0; a < SIDE; a++) for (let b = 0; b < SIDE; b++) {
    const i = i0 + a, j = j0 + b, p: XY = [(i + 0.5 + 0.9 * (dice(i, j, 11) - 0.5)) * STEP, (j + 0.5 + 0.9 * (dice(i, j, 12) - 0.5)) * STEP];
    const c = mixed ? coverAt(ctx.terrain, [p[0] + (dice(i, j, 19) * 2 - 1) * STRAY, p[1] + (dice(i, j, 20) * 2 - 1) * STRAY]) : mid, kind = c ? plantAt(p[0], p[1], c.biome, c.trees, dice(i, j, 13), dice(i, j, 14)) : -1;
    if (kind < 0 || (garden && !garden.overrun(...p)) || isWet(ctx.terrain, p) || isFilled(pads, wrapNear(p[0]), p[1])) continue;
    const ft = ctx.terrain.elevFt(p);
    s.low = Math.min(s.low, ft); s.high = Math.max(s.high, ft);
    out.set([p[0] - s.x, ft / MILE, s.y - p[1], 0.7 + 0.75 * dice(i, j, 15) ** 1.5, dice(i, j, 16) * TAU, kind, 0.82 + 0.4 * dice(i, j, 17), Math.max(1e-4, dice(i, j, 18))], (a * SIDE + b) * FIELDS);
    n++;
  }
  s.bare = !n; s.stale = false;
  if (!n) { if (s.slot >= 0) pool.give(s.slot); s.slot = -1; return; }
  if (s.slot < 0) { s.slot = pool.take(); s.up = first ? 1 : 0; }
  if (s.slot >= 0) pool.send(s.slot, out); else s.stale = true;
}

/** The swarms round the camera. Each keeps to its own cell of the world and goes round in it by the clock. */
function drift(time: number, over: number) {
  const [px, py] = ctx.flight.pos, ci = Math.floor(px / CELL), cj = Math.floor(py / CELL), near = new Map<number, { d: number; x: number; y: number; ft: number }>();
  if (uNight.value > 0) for (let i = ci - 3; i <= ci + 3; i++) for (let j = cj - 3; j <= cj + 3; j++) {
    if (dice(i, j, 21) > 0.45) continue;
    const t = time * (0.01 + 0.008 * dice(i, j, 22)) + dice(i, j, 23) * TAU, x = (i + 0.5 + 0.34 * Math.sin(t)) * CELL, y = (j + 0.5 + 0.34 * Math.cos(t * 0.73)) * CELL, d = Math.hypot(x - px, y - py);
    if (d < FAR && coverAt(ctx.terrain, [(i + 0.5) * CELL, (j + 0.5) * CELL])?.biome === Biome.Blight) near.set(i * 1e6 + j, { d, x, y, ft: ctx.terrain.elevFt([x, y]) + 95 });
  }
  // A swarm's lights fly by its number here, so a cell keeps the number it got until it is out of sight.
  cells.forEach((c, k) => { if (c !== undefined && !near.has(c)) cells[k] = undefined; });
  for (const c of near.keys()) if (!cells.includes(c)) { const k = cells.indexOf(undefined); if (k >= 0) cells[k] = c; }
  swarms.forEach((s, k) => {
    const n = near.get(cells[k] ?? NaN);
    if (!n) { s.w = 0; return; }
    ctx.space.toScene([n.x, n.y], n.ft, at);
    at.sub(ctx.camera.position);
    s.set(at.x, at.y, at.z, 1 - ease(FAR * 0.6, FAR, Math.hypot(n.d, over)));
  });
}

/** How much of the country within a mile or two is Blight, and how far the camera is above it. */
function breathe() {
  const [px, py] = ctx.flight.pos, up = ctx.camera.position.y - ctx.terrain.elevFt([px, py]) / MILE;
  if (up > 5) return 0;
  let sick = 0;
  for (let k = 0; k < 9; k++) { const r = k ? (k % 2 ? 0.6 : 1.6) : 0, a = (k / 8) * TAU; if (coverAt(ctx.terrain, [px + r * Math.cos(a), py + r * Math.sin(a)])?.biome === Biome.Blight) sick += 1 / 9; }
  return sick * (1 - ease(1, 5, up)) * (1 - (garden?.clean(px, py) ?? 0));
}

const blight: Layer = {
  name: 'blight',
  init(c) {
    ctx = c;
    first = true;
    pads = [...padsOf(c.world).values()];
    rings = c.world.regions.filter((r) => r.type === 'blight').flatMap((r) => r.rings);
    const around = Math.ceil(((REACH[c.quality.tier] + SOON) * 2) / WIDE + 2) ** 2;
    pool = new Picked({ slots: around, perSlot: SIDE * SIDE, own: FIELDS / 4, slot: 1, shapes: plantShapes(), pick });
    const shape = spark();
    lights = new Instances(shape, undefined as never, SWARMS * SPARKS);
    for (let i = 0; i < SWARMS * SPARKS; i++) lights.setMatrixAt(i, view.makeTranslation(Math.floor(i / SPARKS), i % SPARKS, 0));
    lights.show(SWARMS * SPARKS);
    lights.visible = false;
    dress(c.style);
    c.scene.add(lights, ...pool.meshes);
    stop = c.terrain.onRefine((x0, y0, x1, y1) => { for (const s of squares.values()) { const x = (x0 + x1) / 2 + wrapNear(s.x - (x0 + x1) / 2); if (x < x1 && x + WIDE > x0 && s.y < y1 && s.y + WIDE > y0) s.stale = true; } });
    pool.flush(c.renderer);
    pool.rest();
    storm = makeStorm(c);
    lurker = makeLurker(c);
    garden = makeGarden(c);
  },
  update(f) {
    storm?.update(f);
    const { camera, space, renderer, quality, terrain } = ctx, [px, py] = ctx.flight.pos, u = ctx.style.uniforms as Partial<Record<string, { value: any }>>;
    reach = first ? REACH[quality.tier] : Math.max(REACH[quality.tier], reach - f.dt * 0.03); // a lower quality draws it in little by little
    const far = reach;
    if (f.time > asked) { asked = f.time + 0.25; wanted = breathe(); }
    foul += (wanted - foul) * (first ? 1 : Math.min(1, f.dt * 0.9));
    if (u.uFoul) u.uFoul.value = foul;
    uNight.value = u.uWheelDir ? 1 - ease(-0.12, 0.04, u.uWheelDir.value.y) : 0;
    lurker?.update(f, uNight.value);
    garden?.update(f, uNight.value);
    const over = camera.position.y - terrain.elevFt([px, py]) / MILE;
    lights.visible = uNight.value > 0 && over < FAR && foul > 0.001;
    if (lights.visible) drift(f.time, over);

    if (over < far) {
      const n = Math.ceil((far + SOON) / WIDE), ci = Math.floor(px / WIDE), cj = Math.floor(py / WIDE), list: Square[] = [];
      for (const [key, s] of squares) { s.away = Math.hypot(Math.max(s.x - px, 0, px - s.x - WIDE), Math.max(s.y - py, 0, py - s.y - WIDE)); if (s.away > far + SOON + WIDE) { if (s.slot >= 0) pool.give(s.slot); squares.delete(key); } }
      for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) {
        const x = i * WIDE, y = j * WIDE, key = (i + 4_000_000) * 8_000_000 + j + 4_000_000;
        let s = squares.get(key);
        if (!s) { const away = Math.hypot(Math.max(x - px, 0, px - x - WIDE), Math.max(y - py, 0, py - y - WIDE)); if (away > far + SOON) continue; squares.set(key, (s = { key, x, y, slot: -1, away, stale: true, up: 0, low: 0, high: 0, bare: false })); }
        if (s.stale) list.push(s);
      }
      list.sort((a, b) => a.away - b.away);
      const until = f.dt > 0.05 ? performance.now() + f.dt * 60 : deadline(SLICE_MS);
      for (const s of list) { plant(s); if (performance.now() > until) break; }
    } else if (squares.size) { for (const s of squares.values()) if (s.slot >= 0) pool.give(s.slot); squares.clear(); }
    first = false;

    space.toScene([px, py], 0, at);
    const ex = at.x - camera.position.x - px, ez = at.z - camera.position.z + py;
    some = false;
    for (const s of squares.values()) if (s.slot >= 0) {
      s.up = Math.min(1, s.up + f.dt * 3);
      const o = s.slot * 4;
      pool.rows[o] = s.x + ex; pool.rows[o + 1] = -camera.position.y; pool.rows[o + 2] = ez - s.y; pool.rows[o + 3] = Math.max(1e-3, ease(0, 1, s.up));
      some = true;
    }
    uFar.value = far;
    sightOf(camera, frustum);
    frustum.planes.forEach(({ normal: m, constant }, i) => sides[i].set(m.x, m.y, m.z, constant + m.dot(camera.position)));
    if (some) pool.flush(renderer); else pool.rest();
  },
  restyle(style) { dress(style); storm?.restyle(style); lurker?.restyle(style); garden?.restyle(style); },
  dispose() {
    stop();
    storm?.dispose(); lurker?.dispose(); garden?.dispose(); storm = lurker = garden = null;
    pool.dispose(ctx.renderer);
    lights.removeFromParent(); lights.geometry.dispose();
    material?.dispose(); glow?.dispose();
    material = glow = undefined; squares.clear(); cells.fill(undefined); foul = wanted = asked = 0;
  },
};
export default blight;
