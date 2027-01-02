// Boats that move: what goes up and down the trading rivers, at its true size and speed. world/trade.json says who sails
// where, trips.ts where each one is at this moment, and hulls.ts what it looks like.
import { BufferAttribute, BufferGeometry, Color, Vector2, type Material, type NodeMaterial } from 'three/webgpu';
import { abs, attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cos, float, int, length, mat3, max, mix, positionGeometry, sin, smoothstep, varying, vec3, vec4 } from 'three/tsl';
import { Biome, FEET_PER_MILE, type Ctx, type Layer, type Placing, type StylePack, type XY } from '../../contracts';
import { forget, wake } from '../../core/motion';
import { isFilled } from '../../core/pad';
import { padsOf } from '../../core/pads';
import { galeAt, winterAt } from '../../core/season';
import { eyed, instance, Instances, styledMaterial, surface, turned, warm, type F, type V3 } from '../../core/shader';
import trade from '../../../world/trade.json';
import { landings } from '../roads/landings';
import { livedIn } from '../settlements/lived';
import { Course } from '../water/course';
import { Ferry, seedOf } from './ferries';
import { boatsOf, peopleOf } from './busy';
import { Crews } from './crews';
import { Fishing, Shoal, berths, groundAt, outNow } from './fishing';
import { chance } from './rounds';
import type { Cut } from './cut';
import type { Cuts } from './hulls';
import { FERRY, MPH, SIZE, hookOf, type Kind } from './kinds';
import { LIGHT, dotFt, dyed, ease, Lanterns, lightOf, nightNow, own, spreadOf } from './light';
import { Track, legsOf, nearest } from './track';
import { atSea, putsOut, Trips, type Mover, type Pose } from './trips';

const FT = 1 / FEET_PER_MILE;
/** Pixels at which a vessel begins to show. At twice that it is all there. */
const SEEN = 2;
/** The simple form stands in for the rich one once about this many feet are less than a pixel, for some ships sooner than for others. */
const FINE = 2.2;
/** Of one kind in reach at once, and of all. */
const MOST = 160, ALL = 400;
/** Rivers are drawn a little above the ground and nearer the eye (water/ribbons.ts). These do slightly more, to stay above them:
 *  shrinking towards the eye looks the same and is nearer. Shares of the distance. */
const PULL = 0.016, WAKE_PULL = 0.014, LIFT = 0.003;
/** Miles that a route ends short of a town, past its docks. */
const CLEAR = 0.45;
/** Miles across a lane at sea. */
const LANE = 1.2;

/** Same for everyone in a lane, so none runs into the next. */
export function* fleets(world: Ctx['world'], flat: { elevFt(p: XY): number }): Generator<Mover | void> {
  const lap = world.meta.xMax - world.meta.xMin, courses = new Map<string, Course>(), pads = [...padsOf(world).values()];
  const river = (id: string) => {
    let c = courses.get(id);
    if (!c) { const l = world.lines.find((o) => o.id === id); if (l) courses.set(id, (c = new Course(l, lap, flat))); }
    return c;
  };
  const place = (id: string) => world.places.find((p) => p.id === id);
  /** Out of a town's own docks and of ground that a landmark lays. */
  const clear = (c: Course, from: number, to: number, [x, y]: XY) => {
    const on = Math.sign(to - from);
    let s = from;
    for (; (to - s) * on > 2; s += on * 0.05) { const p = c.place(s); if (Math.hypot(p.x - x, p.y - y) > CLEAR && !isFilled(pads, p.x, p.y)) break; }
    return s + on * 0.2;
  };
  let seed = 0;
  const docks = new Map<string, number>();
  /** The fleets of one route, each in its own lane and with its own berths at both ends. */
  function* sail(track: Track, r: { from: string; to: string; slot: number; ships: object }, down: number, sea?: Course) {
    yield* track.ready();
    let slot = r.slot;
    for (const [kind, count] of Object.entries(r.ships) as [Kind, number][]) {
      const taken = Math.max(docks.get(r.from) ?? 0, docks.get(r.to) ?? 0), t = new Trips({ kind, track, count, out: MPH[kind][down], back: MPH[kind][1 - down], slot: slot++, taken, seed: (seed += 0.137) % 1, sea });
      for (const at of [r.from, r.to]) docks.set(at, taken + t.berths + (count % t.berths));
      yield t;
    }
  }
  for (const r of trade.routes) {
    const rivers = r.rivers.map(river), a = place(r.from), b = place(r.to);
    yield;
    if (!a || !b || !rivers.every((c) => c)) continue;
    const legs = yield* legsOf(rivers as Course[], a.pos, b.pos, lap), first = legs[0], last = legs.at(-1)!;
    first.from = clear(first.course, first.from, first.to, a.pos) + ((r as { past?: number }).past ?? 0) * Math.sign(first.to - first.from);
    last.to = clear(last.course, last.to, last.from, b.pos);
    yield;
    yield* sail(new Track(legs, lap), r, trackDown(legs) ? 0 : 1);
  }
  for (const r of trade.sea) {
    const points = world.lanes?.find((l) => l.id === r.id)?.points, a = place(r.from), by = 'fromRiver' in r && r.fromRiver ? river(r.fromRiver) : undefined;
    yield;
    if (!points || points.length < 2 || !a) continue;
    const lane = new Course({ id: r.id, name: '', type: 'river', importance: 5, confidence: 'low', points: points.map(([x, y]) => [x, y, 0, LANE]) }, lap, flat), legs = [{ course: lane, from: 0, to: lane.length }];
    if (by) legs.unshift({ course: by, from: clear(by, (yield* nearest(by, a.pos, lap)).s, by.length, a.pos), to: by.length });
    yield* sail(new Track(legs, lap), r, 0, lane);
  }
  const landed = yield* landings(world, flat);
  for (const land of landed) yield* new Ferry(land, lap, flat).fleets();
  for (const f of trade.ferries) {
    if ('road' in f) continue; // above
    const c = river(f.river), at = place(f.near);
    if (!c || !at) continue;
    const { s } = yield* nearest(c, at.pos, lap), p = c.place(s), out = p.halfWidth - 70 * FT;
    const across = new Course({ id: f.id, name: '', type: 'river', importance: 5, confidence: 'high', points: [-out, out].map((w) => [p.x + p.nx * w, p.y + p.ny * w, p.own, 0]) }, lap, flat);
    const track = new Track([{ course: across, from: 0, to: across.length }], lap);
    yield* track.ready();
    yield new Trips({ kind: 'barge', track, count: f.boats, out: FERRY.mph, back: FERRY.mph, slot: 0, seed: (seed += 0.137) % 1, ferry: FERRY.rest, water: { course: c, s } });
  }
  // Fishing boats, off every town and village on a river, by the people there. Between those that the map names, others live.
  const lived = livedIn(world), crossed = new Map<string, number[]>(), { miles, people, settled } = trade.busy.market;
  for (const { c } of landed) crossed.set(c.river.line.id, [...(crossed.get(c.river.line.id) ?? []), c.downstream]);
  const spots = new Map<Course, { s: number; low: number; high: number; many: number }[]>(), homes = world.places.filter((p) => peopleOf(p) > 0);
  const moor = (c: Course, s: number, many: number, up = BOATS.least + many * BOATS.each, down = up) => { const at = { s, low: Math.max(0.3, s - up), high: Math.min(c.length - 0.3, s + down), many }; if (at.high > at.low) spots.set(c, [...(spots.get(c) ?? []), at]); };
  const lanterns: { c: Course; from: number; to: number }[] = [];
  for (const p of homes) {
    yield;
    const told = trade.fishing.find((f) => f.near === p.id);
    let c: Course | undefined, least: number = BOATS.off;
    if (told) c = river(told.river); else for (const l of world.lines) if (l.type === 'river') for (let i = 1; i < l.points.length; i++) { const off = toSegment(p.pos, l.points[i - 1], l.points[i], lap) - l.points[i][3]! / 2; if (off < least) { least = off; c = river(l.id); } }
    if (!c) continue;
    const { s } = yield* nearest(c, p.pos, lap), many = told?.boats ?? Math.round(boatsOf(peopleOf(p)));
    if (told && 'lantern' in told) lanterns.push({ c, from: s - told.up, to: s + told.down });
    if (c.place(s).halfWidth * 2 >= BOATS.wide) moor(c, s, many, told?.up, told?.down);
  }
  for (const l of world.lines) {
    if (l.type !== 'river' || !river(l.id)) continue;
    const c = river(l.id)!, named = [...(spots.get(c) ?? [])];
    // Here and there is one, and some have hardly a boat.
    const own = seedOf(l.id);
    for (let n = 0; (n + 0.5) * miles < c.length; n++) {
      yield;
      const s = Math.min(c.length - 0.5, (n + 0.1 + 0.8 * chance(n, own)) * miles), much = Math.max(0, 1.7 * chance(n, own + 0.37) - 0.25);
      const p = c.place(s);
      if (p.halfWidth * 2 < BOATS.wide || named.some((o) => Math.abs(o.s - s) < miles)) continue;
      if (lived.level([p.x - Math.floor((p.x - world.meta.xMin) / lap) * lap, p.y]) >= settled && much) moor(c, s, Math.round(boatsOf(people) * much));
    }
  }
  const ships = new Set(trade.routes.flatMap((r) => r.rivers));
  for (const [c, list] of spots) {
    yield;
    const mouths = yield* mouthsOf(c, world.lines, lap), grounds = new Map<number, ReturnType<typeof groundAt>>(), ground = (s: number) => { const k = Math.round(s * 20); let g = grounds.get(k); if (!g) grounds.set(k, (g = groundAt(c, k / 20, mouths))); return g; };
    const track = new Track([{ course: c, from: 0, to: c.length }], lap), ferries = crossed.get(c.line.id) ?? [], free = (s: number) => {
      const p = c.place(s);
      return p.halfWidth * 2 >= BOATS.wide && !isFilled(pads, p.x, p.y) && !ferries.some((f) => Math.abs(f - s) < BOATS.ferry) && !homes.some((h) => Math.hypot(h.pos[0] - p.x, h.pos[1] - p.y) < CLEAR);
    };
    yield* track.ready();
    const all = yield* berths(list, free, ground, !ships.has(c.line.id), (seed += 0.137) % 1, (s, side) => { const p = c.place(Math.min(c.length, Math.max(0, s))); return [p.x + p.nx * side * p.halfWidth, p.y + p.ny * side * p.halfWidth]; });
    // A few at a time, so that only those of waters near by are looked at.
    for (let i = 0; i < all.length;) {
      let n = 1;
      while (n < BOATS.few && i + n < all.length && all[i + n].s - all[i].s < BOATS.long) n++;
      const at = all.slice(i, (i += n)), mid = (at[0].s + at[n - 1].s) / 2, { x, y } = c.place(mid);
      yield;
      yield new Fishing({ kind: 'fisher', track, count: n, out: 0, back: 0, slot: 0, seed: (seed += 0.137) % 1 }, at, { x, y, r: BOATS.long }, lanterns.some((o) => o.c === c && mid > o.from && mid < o.to));
    }
  }
  for (const s of world.shoals ?? []) yield new Shoal(s, (seed += 0.137) % 1);
}
/** Where fishers work on a river, and how many are kept in one group, within how many miles. Miles: how far it may be from a town's middle to the bank, how far they go up and down for few boats and for each more, how wide it must be, and how far they keep from a ferry. */
const BOATS = { off: 2.5, least: 1.2, each: 0.04, wide: 180 * FT, ferry: 0.15, few: 32, long: 6 };
/** Where other rivers run into one: miles along it, and the side they come from, 1 for its left. */
function* mouthsOf(c: Course, lines: Ctx['world']['lines'], lap: number): Generator<void, { s: number; side: number }[]> {
  const out: { s: number; side: number }[] = [], { points } = c.line;
  for (const l of lines) {
    if (l.type !== 'river' || l.id === c.line.id || l.points.length < 2) continue;
    const end = l.points.at(-1)!, from = l.points.at(-2)!, at: XY = [end[0], end[1]];
    if (!points.some((p, i) => i > 0 && toSegment(at, points[i - 1], p, lap) < 0.3 + p[3]! / 2)) continue;
    const { s } = yield* nearest(c, at, lap), p = c.place(s);
    out.push({ s, side: Math.sign((from[0] - p.x - Math.round((from[0] - p.x) / lap) * lap) * p.nx + (from[1] - p.y) * p.ny) || 1 });
  }
  return out;
}
const toSegment = ([x, y]: XY, [ax, ay]: readonly number[], [bx, by]: readonly number[], lap: number) => {
  const px = x - ax - Math.round((x - ax) / lap) * lap, dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, (px * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - t * dx, y - ay - t * dy);
};
/** Does most of the way go with the stream? */
const trackDown = (legs: { from: number; to: number }[]) => legs.reduce((n, l) => n + l.to - l.from, 0) > 0;

// ---------- How they are drawn ----------
/** An instance stands from the eye already, in miles. Its extra numbers: a seed, how fast it goes, where its sweeps are, and how dark it is. */
const placing: Placing = (p0) => {
  const { axes, at } = instance(), o = own(), out = attribute<'float'>('aSweep', 'float'), pull = max(0, out).mul(o.y);
  // The crew walk to and fro with the inner ends, and the blades go the other way, lifted on the way back.
  const inner = out.lessThan(0).select(out, 0).mul(o.y).mul(0.3), p = p0.add(vec3(sin(o.z).mul(pull.add(inner)).mul(0.28), max(0, cos(o.z)).mul(pull).mul(0.16), 0)) as V3;
  return { fromEye: at.add(turned(axes, p)), axes, seed: o.x, tint: attribute<'vec3'>('aDye', 'vec3').mul(attribute<'float'>('aBand', 'float')).mul(o.w) };
};
/** Cloth is hauled up to its yards at anchor, and let fall as the ship gathers way. */
const hoisted: Placing = (p0) => { const set = smoothstep(0.03, 0.5, own().y).mul(0.9).add(0.1), y = mix(attribute<'float'>('aYard', 'float'), p0.y, set); return placing(vec3(p0.x, y, p0.z) as V3); };

/** Foam from the bow and a trail of smoother water behind, lying on the river. */
function wakeMaterial(style: StylePack): NodeMaterial {
  const { axes, at } = instance(), o = own(), foam = new Color(style.biomeColor[Biome.Ice]), lake = new Color(style.biomeColor[Biome.Lake]);
  const rel = at.add(turned(axes, positionGeometry)), eye = eyed(rel), seen = varying(eye), scene = varying(rel.add(cameraPosition)), uv = varying(attribute<'vec2'>('aAlong', 'vec2')), way = varying(o.y);
  return styledMaterial({
    transparent: true, depthWrite: false, doubleSided: true, clip: cameraProjectionMatrix.mul(vec4(mat3(cameraViewMatrix).mul(eye), 1)),
    color: () => {
      const miles = length(seen).toVar(), u = uv.x, v = abs(uv.y).toVar(), c = style.shade.water(surface(scene, miles, { shore: float(-0.1), biomeA: int(Biome.Lake), baseColor: vec3(lake.r, lake.g, lake.b) }), float(30), float(0)).toVar();
      const arms = smoothstep(0.62, 0.8, v).mul(float(1).sub(smoothstep(0.86, 1, v))), trail = float(1).sub(smoothstep(0.1, 0.5, v)).mul(smoothstep(0.24, 0.32, u)).mul(0.6);
      const gone = float(1).sub(u), much = clamp(arms.add(trail), 0, 1).mul(gone).mul(gone.mul(0.6).add(0.4)).mul(way) as F;
      return vec4(style.shade.haze(mix(c.rgb, vec3(foam.r, foam.g, foam.b), 0.55) as V3, miles, seen.div(miles) as V3), much.mul(0.75));
    },
  });
}
/** One unit long and one wide at the vessel: it starts at the bow and runs on behind, widening. */
function wakeShape(): BufferGeometry {
  const at: number[] = [], along: number[] = [], n = 10, x = (u: number) => 0.46 - 3.4 * u, w = (u: number) => 0.5 + 2.6 * u;
  const put = (u: number, v: number) => { at.push(x(u), 0, v * w(u)); along.push(u, v); };
  for (let i = 0; i < n; i++) for (const [v0, v1] of [[-1, 0], [0, 1]]) { const a = i / n, b = (i + 1) / n; put(a, v0); put(a, v1); put(b, v1); put(a, v0); put(b, v1); put(b, v0); }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3)).setAttribute('aAlong', new BufferAttribute(new Float32Array(along), 2));
}

interface Drawn { mesh: Instances; cut: Cut }
/** Both forms of each kind: hull and sails. `come` runs from 0 to 1 once its shaders are made, so that it never stands there all at once. */
type Crowd = { rich: Drawn[]; plain: Drawn[]; ready: boolean; come: number };
/** Seconds for what arrives late to come in. */
const COME = 0.35;
let ctx: Ctx, all: { trips: Mover; come: number }[] = [], crowds = new Map<Kind, Crowd>(), wakes: Instances | undefined, lamps: Lanterns | undefined, crews: Crews | undefined, hullMat: Material, sailMat: Material;
let worker: Worker | null = null, making: ReturnType<typeof fleets> | null = null, now = 0;
const size = new Vector2(), at = { x: 0, y: 0, z: 0 }, counts = new Map<Instances, number>(), pose = { x: 0, y: 0, heading: 0, way: 0, s: 0 } as Pose;

/** A hidden page stands still. The ships sailed on meanwhile. */
const onShow = () => { if (!document.hidden) now = Date.now() / 1000; };
const white = () => `#${new Color(1, 1, 1).getHexString()}`;
function materials() { hullMat = ctx.style.material('wall', { tint: white(), place: placing }); sailMat = ctx.style.material('sail', { tint: white(), place: hoisted }); }
const made = (mesh: Instances) => warm(mesh, ctx, () => !!mesh.parent);
function add(mesh: Instances) { mesh.frustumCulled = false; mesh.visible = false; ctx.scene.add(mesh); return mesh; }
function launch({ kind, hull, sails }: Cuts) {
  const of = (cut: Cut, mat: Material): Drawn => {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(cut.at, 3)).setAttribute('normal', new BufferAttribute(cut.normal, 3)).setAttribute('aBand', new BufferAttribute(cut.shade, 1));
    const mesh = new Instances(g, mat, MOST, { aOwn: 4 });
    mesh.geometry.setAttribute('aSweep', new BufferAttribute(cut.sweep, 1)); mesh.geometry.setAttribute('aDye', new BufferAttribute(dyed(cut, ctx.style), 3));
    if (cut.yard) mesh.geometry.setAttribute('aYard', new BufferAttribute(cut.yard, 1));
    return { mesh: add(mesh), cut };
  };
  const form = (k: 0 | 1) => [of(hull[k], hullMat), ...(sails ? [of(sails[k], sailMat)] : [])];
  const crowd: Crowd = { rich: form(0), plain: form(1), ready: false, come: 0 };
  crowds.set(kind, crowd);
  void Promise.all([...crowd.rich, ...crowd.plain].map((d) => made(d.mesh))).then(() => { crowd.ready = true; });
}
/** Lays out the routes, a little at a time. */
function plan(until: number): boolean {
  while (making && performance.now() < until) { const { value, done } = making.next(); if (done) making = null; else if (value) all.push({ trips: value, come: 0 }); }
  return !!making;
}

function write(mesh: Instances, m: readonly number[], own: readonly number[]) {
  const n = counts.get(mesh) ?? 0;
  if (n >= mesh.most) return;
  mesh.matrices.set(m, n * 16); mesh.extra.aOwn.set(own, n * 4);
  counts.set(mesh, n + 1);
}
/** One vessel: where it stands from the eye, its bow, and how much of it there is. */
function draw(kind: Kind, seed: number, grown: number, plain: boolean, night: number, spread: number, gale: number, crew?: string, sea = false) {
  const { x, y, z } = at, far = Math.hypot(x, y, z), { long, beam } = SIZE[kind], hook = hookOf(kind), c = Math.cos(pose.heading), s = Math.sin(pose.heading);
  const swell = 1 + 3 * gale, roll = (Math.sin(now * 0.7 + seed * 40) * 0.012 + Math.sin(now * 0.43 + seed * 90) * 0.008) * swell, pitch = Math.sin(now * 0.55 + seed * 70) * 0.004 * swell, up = Math.sin(now * 0.62 + seed * 20) * 0.12 * FT * swell;
  const k = FT * grown * (1 - PULL), rise = LIFT * far;
  const fore = [c, pitch, -s], mast = [s * roll - c * pitch, 1, c * roll + s * pitch], side = [s, -roll, c], own = [seed, pose.way, (now * 1.15 + seed * 50) % (2 * Math.PI), 0.82 + 0.3 * ((seed * 7.7) % 1)];
  const X = x * (1 - PULL), Y = (y + rise + up) * (1 - PULL), Z = z * (1 - PULL), m = [...fore.map((v) => v * k), 0, ...mast.map((v) => v * k), 0, ...side.map((v) => v * k), 0, X, Y, Z, 1];
  const crowd = crowds.get(kind)!;
  if (grown > 0.01) for (const { mesh } of plain ? crowd.plain : crowd.rich) write(mesh, m, own);
  if (crew && grown > 0.5) { const near = (v: number[]) => v.map((e) => e * (1 - PULL)); crews!.show(crew, [pose.x, pose.y], seed, { x: X * FEET_PER_MILE, y: Y * FEET_PER_MILE, z: Z * FEET_PER_MILE, fore: near(fore), mast: near(mast), side: near(side) }, sea ? ((pose.work ?? 1) - 0.5) / 0.5 : (pose.work ?? 1) / 0.04); }
  const put = (i: number) => (fore[i] * hook.x + mast[i] * hook.y) * FT * (1 - PULL), light = lightOf(grown, night, spread, hook.big);
  lamps!.hang([X + put(0), Y + put(1), Z + put(2)], c, -s, (0.05 * Math.sin(now * 1.3 + seed * 30) + pitch) * swell, grown > 0.01 ? k * hook.big : 0, night > 0.01 && light > 0.01 ? FT * light * (1 - PULL) : 0, own);
  if (pose.way < 0.02 || grown <= 0.01) return;
  const w = FT * grown * (1 - WAKE_PULL);
  write(wakes!, [c * long * w, 0, -s * long * w, 0, 0, w, 0, 0, s * beam * w, 0, c * beam * w, 0, x * (1 - WAKE_PULL), (y + rise + 0.15 * FT) * (1 - WAKE_PULL), z * (1 - WAKE_PULL), 1], own);
}

const traffic: Layer = {
  name: 'traffic',
  init(c) {
    ctx = c;
    now = Date.now() / 1000;
    materials();
    crews = new Crews(c);
    wakes = new Instances(wakeShape(), wakeMaterial(c.style), ALL, { aOwn: 4 }); wakes.geometry.setAttribute('aAlong', wakeShape().getAttribute('aAlong')); wakes.renderOrder = 2.5;
    lamps = new Lanterns(c.style, ALL);
    for (const mesh of [wakes, ...lamps.meshes]) void made(add(mesh)); // before any kind's, so they are ready first
    document.addEventListener('visibilitychange', onShow);
    making = fleets(c.world, c.terrain);
    wake(plan);
    const mine = wakes, onPage = () => { void import('./hulls').then(async (m) => { const { KINDS } = await import('./kinds'); for (const k of KINDS) if (!crowds.has(k) && wakes === mine) launch(m.cutsOf(k)); }); };
    void import('./worker?worker&inline').then(({ default: HullWorker }) => {
      if (wakes !== mine) return;
      worker = new HullWorker();
      worker.onmessage = ({ data }: MessageEvent<Cuts | null>) => { if (data) launch(data); else { worker?.terminate(); worker = null; } };
      worker.onerror = () => { worker?.terminate(); worker = null; onPage(); };
    }).catch(onPage);
  },
  update({ dt, altitudeMiles }) {
    now += dt;
    counts.clear(); lamps!.begin();
    const { camera, renderer, space } = ctx, eye = camera.position, pixels = (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y) / 2;
    const [ex, ey] = space.toWorld(eye.x, eye.z), lap = ctx.world.meta.xMax - ctx.world.meta.xMin, night = nightNow(ctx.style), dot = dotFt(size.y, pixels);
    crews!.begin(dt);
    const aboard = crews!.reach, high = (ctx.style.uniforms.uWheelDir?.value as { y: number } | undefined)?.y ?? 0.3;
    for (const c of crowds.values()) if (c.ready) c.come = Math.min(1, c.come + dt / COME);
    for (const one of all) {
      const { trips } = one;
      const { fleet } = trips, { track: { rough }, kind } = fleet, crowd = crowds.get(kind), reach = (SIZE[kind].long * pixels * FT) / SEEN, seen = night > 0 ? Math.max(reach, LIGHT.far) : reach;
      if (!crowd?.ready) continue;
      const come = Math.min(crowd.come, (one.come = Math.min(1, one.come + dt / COME)));
      if (altitudeMiles > seen + 4) continue;
      if (trips.round) { const { x, y, r } = trips.round, dx = x - ex - Math.round((x - ex) / lap) * lap; if (Math.hypot(dx, y - ey) > seen + 2 + r) continue; }
      if (trips.work && trips.round) { const here: XY = [trips.round.x, trips.round.y]; trips.work.share = outNow(high, !!trips.lantern, winterAt(here), galeAt(here)); }
      for (let i = 0; i < fleet.count; i++) {
        const j = Math.min(rough.length / 2 - 1, Math.round(trips.roughly(i, now))) * 2, rx = rough[j] - ex, dx = rx - Math.round(rx / lap) * lap, dy = rough[j + 1] - ey;
        if (dx * dx + dy * dy > (seen + 2) ** 2) continue;
        pose.work = 1;
        trips.row?.(i, now);
        trips.pose(i, now, pose);
        const ft = fleet.water ? fleet.water.course.waterFt(fleet.water.s) : pose.course.waterFt(pose.s);
        space.toScene([pose.x, pose.y], ft, at);
        at.x -= eye.x; at.y -= eye.y; at.z -= eye.z;
        const far = Math.hypot(at.x, at.y, at.z), t = Math.min(1, (reach / far - 1)), seed = (fleet.seed * 13 + i * 0.618034) % 1, open = atSea(fleet, pose), gale = open && galeAt([pose.x, pose.y]), out = trips.work ? (fleet.sea ? pose.work : 1) : 1 - open * (1 - putsOut(seed, gale)), grown = come * out * ease(t);
        const lit = trips.work ? pose.work : 1, spread = come * out * lit * night * spreadOf(far, dot);
        if (grown > 0.01 || spread > 0.01) draw(kind, seed, grown, far > FINE * (0.75 + seed / 2) * pixels * FT, night * lit, spread, gale, trips.work && far < aboard ? `${all.indexOf(one)} ${i}` : undefined, !!fleet.sea);
      }
    }
    for (const { rich, plain } of crowds.values()) for (const { mesh } of [...rich, ...plain]) mesh.show(counts.get(mesh) ?? 0);
    crews!.end();
    wakes!.show(counts.get(wakes!) ?? 0); lamps!.end();
  },
  restyle(style) {
    const old = [hullMat, sailMat, wakes!.material] as Material[];
    materials(); crews!.restyle(style);
    for (const { rich, plain } of crowds.values()) for (const form of [rich, plain]) form.forEach(({ mesh, cut }, i) => { mesh.material = i ? sailMat : hullMat; mesh.geometry.setAttribute('aDye', new BufferAttribute(dyed(cut, style), 3)); });
    wakes!.material = wakeMaterial(style); lamps!.restyle(style);
    for (const mesh of [wakes!, ...lamps!.meshes, ...[...crowds.values()].flatMap((c) => [...c.rich, ...c.plain].map((d) => d.mesh))]) void made(mesh);
    for (const m of old) m.dispose();
  },
  dispose() {
    forget(plan); making = null; document.removeEventListener('visibilitychange', onShow); worker?.terminate(); worker = null;
    for (const mesh of [...[...crowds.values()].flatMap((c) => [...c.rich, ...c.plain].map((d) => d.mesh)), wakes]) { mesh?.removeFromParent(); mesh?.geometry.dispose(); }
    for (const m of [hullMat, sailMat, wakes?.material]) (m as Material | undefined)?.dispose();
    lamps?.dispose();
    crews?.dispose(); crews = undefined; crowds = new Map(); all = []; wakes = lamps = undefined;
  },
};
export default traffic;
