// Towns, villages, fortresses, ruins, holds and stedding, each built in its own culture's way.
// plan.ts lays a town out, kits.ts says how a culture builds, pool.ts draws them all together.
//
// A town is split into districts, and each picks its own detail. Far off, a few big shapes stand for many
// houses. Nearer, every terrace is there at its own size. Within a short walk, close.ts builds the real thing.
import { Frustum, Matrix4, Sphere, Vector3 } from 'three/webgpu';
import { bent } from '../../core/globe';
import { FEET_PER_MILE, type Ctx, type Landmark, type Layer, type Place, type XY } from '../../contracts';
import type { PlacedLandmark } from '../../landmarks/kit';
import { sizeFactor } from '../landmarks/place';
import { sector, SECTORS, setFootprint, setWays } from './footprint';
import { closeUp, FLOOR_FT, floorSteps, SEEN, type Floored } from './close';
import { districtFt, FLOOR, THICK, isDrawn, isTown, planSteps, radiusFt, Use, type Home, type Part, type Town } from './plan';
import { WATER } from './kits';
import { Walkable } from './spot';
import { AT, BLOCK, colour, EASE, PART, Pool, ROW, STOPS, stockSteps, uSeen, WET, type Stock } from './pool';
import { isWet, survey, type Clear } from './site';

const BUDGET = { low: 9_500, mid: 14_000, high: 42_000 } as const; // far parts in view at once
/** Triangles drawn at once. Over this, details come in later. */
const NEAR = { low: 300_000, mid: 600_000, high: 1_300_000 } as const;
/** How many pixels high a thing is when it begins to show. It is fully there at twice that. */
const BEGINS = { low: 2.6, mid: 2, high: 1.6 } as const;
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;             // building time a frame

/** Miles from the place: x0, y0, x1, y1. */
type Box = [number, number, number, number];

/** What a district looks like from its own streets. */
interface Close { job: Generator<void, Stock> | null; stock: Stock | null; part: number; stale: boolean; /** Seated at least once. */ ready: boolean; /** Seconds since it was first drawn. */ age: number }
interface District {
  town: TownState; /** Its town has been laid out anew, or is far behind. */ gone?: true;
  /** Middle, half its side and its ground. Feet from the town's centre, and feet above the sea. */
  x: number; z: number; half: number; elevFt: number;
  far: Stock; houses: number; others: number; fields: number; ground: number; homes: Home[]; /** Its piece of the town's floor. */ tiles: Part[]; /** What close.ts doesn't build again: broken walls, banners, squares. */ rest: Part[];
  /** Feet from the camera to its nearest part, at the town's own size. */ feet: number; inView: boolean; close: Close | null;
  /** How its houses and marks swell, and the shares of its houses, fields, ground and walls. */
  row: [houses: number, marks: number, share: number, fields: number, ground: number, walls: number];
}

interface TownState {
  place: Place; R: number; pos: XY; /** Feet to the farthest part. */ reach: number; elevFt: number; clear: Clear[]; fixed: boolean;
  /** The new layout while it is being drawn up. The old one stays on screen until it is ready. */
  draft: Generator<void, void> | null;
  houses: number; plan: Town | null; floored: Floored; /** Its far fields, and the districts that hold them. */ fields: number; quilts: number; districts: District[];
  /** Has the ground here arrived, does the town need laying out, does it need seating again? */
  known: boolean; stale: boolean; unseated: boolean; seated: number; part: number; ready: boolean; inView: boolean; /** Share of the ground that is water: when it was laid out, and now. */
  wetness: number; wet: number;
  /** The ground that has changed since the town was last seated, for each of STOPS. `job` is being worked on. */
  box: Box[]; job: Box[];
  grown: number; px: number; shown: boolean; /** What was drawn before it was laid out anew, until the new one is ready. */ old: District[];
  /** For a town on level ground that a landmark lays: nothing is wet there, and it grows as the landmark does. */
  level?: boolean; scale?: () => number;
}

const ALL = [-Infinity, -Infinity, Infinity, Infinity] as const, NONE = [Infinity, Infinity, -Infinity, -Infinity] as const;
const every = (b: readonly [number, number, number, number]): Box[] => STOPS.map(() => [...b]);

let ctx: Ctx, pool: Pool, towns: TownState[] = [], stop: (() => void) | undefined;
const at = new Vector3(), frustum = new Frustum(), view = new Matrix4(), ball = new Sphere();

const models = import.meta.glob<{ default: Landmark }>('../../landmarks/*/index.ts');
async function clearCircles(places: Place[]): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  await Promise.all(places.map(async (p) => {
    const load = p.landmark && models[`../../landmarks/${p.landmark}/index.ts`];
    if (!load) return;
    try { sizes.set(p.id, (await load()).default.sizeFt); } catch { /* the landmarks layer reports it */ }
  }));
  return sizes;
}

function wetness(t: TownState): number {
  let n = 0;
  for (let i = 0; i < 24; i++) {
    const r = (t.R * 1.3 * Math.sqrt((i + 0.5) / 24)) / FEET_PER_MILE, a = i * 2.4;
    if (isWet(ctx.terrain, [t.place.pos[0] + r * Math.cos(a), t.place.pos[1] + r * Math.sin(a)])) n++;
  }
  return n / 24;
}

/** Sorts a plan's parts into districts. Fields go into larger ones. */
function* split(town: TownState, plan: Town): Generator<void, District[]> {
  const size = districtFt(plan.radius), by = new Map<string, { x: number; z: number; half: number; part: Part[]; homes: Home[] }>(), out: District[] = [];
  const find = (x: number, z: number, step: number) => {
    const i = Math.floor(x / step), j = Math.floor(z / step), key = `${step}/${i}/${j}`;
    let c = by.get(key);
    if (!c) by.set(key, (c = { x: (i + 0.5) * step, z: (j + 0.5) * step, half: step / 2, part: [], homes: [] }));
    return c;
  };
  let n = 0;
  for (const p of plan.parts) { if (++n % 2000 === 0) yield; find(p.x, p.z, p.use === Use.Field ? size * 6 : size).part.push(p); }
  for (const h of plan.homes) { if (++n % 2000 === 0) yield; find(h.x, h.z, size).homes.push(h); }
  for (const { part, ...d } of by.values()) {
    yield;
    const rest = part.filter((p) => p.use === Use.House && !p.home).map((p): Part => ({ ...p, use: Use.Wall, order: 0 }));
    // Squares and avenues come down with the floor.
    if (plan.urban) for (const p of part) if (p.use === Use.Ground && p.up === THICK && p.mat !== WATER) rest.push({ ...p, up: FLOOR_FT, order: 0, far: p });
    const count = (use: Use) => part.reduce((k, p) => k + (p.use === use ? 1 : 0), 0), houses = count(Use.House), fields = count(Use.Field), ground = count(Use.Ground);
    const far = yield* stockSteps(part, pool.kind);
    colour(far, part, ctx.style);
    out.push({ ...d, town, elevFt: 0, far, houses, fields, ground, others: part.length - houses - fields - ground, tiles: part.filter((p) => p.shape === 'floor'), rest, feet: Infinity, inView: false, close: null, row: [1, 1, 0, 0, 0, 0] });
  }
  return out;
}
/** Takes districts off the graphics card. */
function letGo(list: District[]) { for (const d of list) { pool.drop(d.far); leave(d); near.delete(d); d.gone = true; } }
function leave(d: District) { if (d.close?.stock) pool.drop(d.close.stock); d.close = null; }

function* layOut(t: TownState): Generator<void, void> {
  t.wetness = wetness(t);
  const { shift, set } = survey(ctx, t.place.pos, t.R, t.clear, t.fixed), plan = yield* planSteps(t.place, set);
  yield;
    const tileAt = yield* floorSteps(plan.parts);
  let built = 0, reach = 0, n = 0;
  const toward = new Array<number>(SECTORS).fill(0);
  for (const p of plan.parts) {
    if (++n % 2000 === 0) yield;
    if (!plan.floored && p.home && p.shape === 'strip') p.on = tileAt(p.x, p.z);
    const far = Math.hypot(p.x, p.z) + p.w / 2;
    reach = Math.max(reach, far);
    for (const u of [-1, 1]) { const k = sector(Math.atan2(-p.z, p.x) + (u * p.w) / 2 / Math.max(p.w, far)); toward[k] = Math.max(toward[k], far / FEET_PER_MILE); }
    if (p.use !== Use.Field) built = Math.max(built, far);
  }
  const districts = yield* split(t, plan);
  t.reach = reach;
  t.pos = [t.place.pos[0] + shift[0] / FEET_PER_MILE, t.place.pos[1] - shift[1] / FEET_PER_MILE];
  setFootprint(t.place.id, { pos: t.pos, houses: built / FEET_PER_MILE, fields: t.reach / FEET_PER_MILE, toward });
  let walkable: Walkable | undefined;
  const from = ([x, y]: XY): [number, number] => {
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin, far = x - t.pos[0];
    return [(far - Math.round(far / lap) * lap) * FEET_PER_MILE, (t.pos[1] - y) * FEET_PER_MILE];
  };
  setWays(t.place.id, {
    blocked(p) { const [x, z] = from(p); return Math.hypot(x, z) < built && (walkable ??= new Walkable(plan)).solid(x, z); },
    spot(p) {
      const [x, z] = from(p), spot = Math.hypot(x, z) < built * 1.2 + 600 ? (walkable ??= new Walkable(plan)).spot(x, z) : null;
      return spot && { pos: [t.pos[0] + spot.x / FEET_PER_MILE, t.pos[1] - spot.z / FEET_PER_MILE], headingDeg: ((spot.look * 180) / Math.PI + 450) % 360, miles: Math.hypot(spot.x - x, spot.z - z) / FEET_PER_MILE };
    },
  });
  yield;
  t.plan = plan; t.floored = plan.floored ?? tileAt;
  if (t.ready) t.old = t.districts; else letGo(t.districts);
  t.districts = districts;
  t.houses = districts.reduce((n, d) => n + d.houses, 0);
  t.fields = districts.reduce((n, d) => n + d.fields, 0);
  t.quilts = districts.filter((d) => d.fields).length;
  t.stale = false;
  t.unseated = true;
  t.seated = t.part = 0;
  t.box = every(ALL);
  t.ready = false;
}

/** Close districts are drawn at the town's own size only, but the table wants a second height beside it. */
const CLOSE_STOPS = [0] as const, ALL_STOPS = [0, 1, 2, 3] as const;
const point: [number, number] = [0, 0];
const ground = () => ctx.terrain.elevFt(point) / FEET_PER_MILE;
/** Goes up when finer ground arrives. */
let grounds = 0;
const lies = new WeakMap<Part, { grounds: number; up: number; x: number; z: number }>();
/** The height in miles of the middle of a floor tile, and its rise for every mile east and south. */
function lieOf(t: TownState, tile: Part) {
  let lie = lies.get(tile);
  if (lie?.grounds === grounds) return lie;
  const x0 = t.pos[0] + tile.x / FEET_PER_MILE, y0 = t.pos[1] - tile.z / FEET_PER_MILE, w = tile.w / FEET_PER_MILE, d = tile.d / FEET_PER_MILE;
  const g = (dx: number, dy: number) => { point[0] = x0 + dx; point[1] = y0 + dy; return ground(); };
  lie = { grounds, up: g(0, 0), x: (g(w / 2, 0) - g(-w / 2, 0)) / w, z: (g(0, -d / 2) - g(0, d / 2)) / d };
  lies.set(tile, lie);
  return lie;
}

/** Stores the ground under one part, at some of the scales the town can be drawn at. */
function seatOne(t: TownState, b: Stock, i: number, stops: readonly number[], box?: Box[], drowned = false) {
  const own = b.data, r = i * PART, dx = own[r + AT.x], dy = -own[r + AT.z], e = r + AT.ground, lean = r + AT.deep + 1, sx = t.pos[0] - t.place.pos[0], sy = t.pos[1] - t.place.pos[1], house = Math.floor(own[r + AT.use]) === Use.House;
  let near = !box;
  for (const k of stops) {
    if (box) {
      const [x0, y0, x1, y1] = box[k], bx = sx + dx * STOPS[k], by = sy + dy * STOPS[k];
      if (bx < x0 || bx > x1 || by < y0 || by > y1) continue;
      near ||= k === 0;
    }
    b.stale[Math.floor(i / BLOCK)] = 1;
    point[0] = t.pos[0] + dx * STOPS[k]; point[1] = t.pos[1] + dy * STOPS[k];
    own[e + k] = !drowned && (k > 0 || (house && t.wet > 0)) && !t.level && isWet(ctx.terrain, point) ? WET : ground(); // docks stand in the water
  }
  if (stops.length === 1) own.fill(own[e], e + 1, e + 4);
  if (!near || !b.leans[i]) return;
  const on = b.on[i], laid = b.layered[i];
  if (on) {
    const lie = lieOf(t, on), up = lie.up + (dx - on.x / FEET_PER_MILE) * lie.x + (-dy - on.z / FEET_PER_MILE) * lie.z;
    const along = own[r] * lie.x + own[r + 2] * lie.z, across = own[lean - 1] * lie.x + own[lean + 1] * lie.z;
    if (laid) { own[e + 1] = up; own[e + 2] = along; own[e + 3] = across; }
    // A village keeps its green when people come near, so its yards stay on it.
    if (!laid || !t.plan!.urban) {
      if (own[e] !== WET) own[e] = up;
      own[r + 1] = along; own[lean] = across;
      return;
    }
  }
  // Tilt by the slope across the part's own length and depth.
  const half = 60 / FEET_PER_MILE, x0 = t.pos[0] + dx, y0 = t.pos[1] + dy;
  const slope = (ux: number, uz: number) => {
    const n = Math.hypot(ux, uz) || 1, len = Math.max(half, n), hx = (ux / n) * len * 0.5, hy = (-uz / n) * len * 0.5;
    point[0] = x0 + hx; point[1] = y0 + hy; const a = ground();
    point[0] = x0 - hx; point[1] = y0 - hy;
    return ((a - ground()) / len) * n;
  };
  own[r + 1] = slope(own[r], own[r + 2]);
  own[lean] = slope(own[lean - 1], own[lean + 1]);
  if (laid && !on) { own[e + 2] = own[r + 1]; own[e + 3] = own[lean]; }
}

function seat(t: TownState, until: number): boolean {
  const drowned = !!t.level || isWet(ctx.terrain, t.pos);
  t.elevFt = ctx.terrain.elevFt(t.pos);
  if (t.seated === 0 && t.part === 0) { t.job = t.box; t.box = every(NONE); } // changes from here on wait for the next round
  let done = 0;
  for (; t.seated < t.districts.length; t.seated++, t.part = 0) {
    const b = t.districts[t.seated].far;
    for (; t.part < b.n; t.part++) {
      if (++done % 64 === 0 && performance.now() > until) return false; // carry on next frame
      seatOne(t, b, t.part, ALL_STOPS, t.job, drowned);
    }
  }
  for (const d of t.districts) { point[0] = t.pos[0] + d.x / FEET_PER_MILE; point[1] = t.pos[1] - d.z / FEET_PER_MILE; d.elevFt = ground() * FEET_PER_MILE; }
  t.unseated = t.box.some((b) => b[0] <= b[2]);
  t.ready = true;
  t.seated = 0;
  return true;
}

const scaleOf = (t: TownState) => t.scale?.() ?? ctx.space.propScale;
/** How many pixels high something is that is as high as it is far away. */
const pixels = () => ctx.renderer.domElement.clientHeight / 2 / Math.tan((55 / 2) * (Math.PI / 180));

/** A town whose radius is fewer pixels than this is drawn as one, and not by districts. */
const SMALL = 90;
/** And one smaller than this shows no fields. From here to SMALL they come in a few at a time. */
const FIELDS = 22;
/** Smaller than this a town is a loose speck, and its name says enough. */
const SPECK = 3.5;
/** How far off things begin to show, as a share of what BEGINS asks for, and how thinly far houses stand. Both
 *  move slowly, so that a busy view loses detail without a jump. */
let finer = 1, wanted = 1, thinned = 1;
const stood: { pos: XY; miles: number } = { pos: [0, 0], miles: Infinity };

/** Seconds in which every district has been looked at once. Each frame looks at an even share of them, so that
 *  none costs more than its neighbours. */
const ROUND = 0.15;
let todo: District[] = [], count = 0, drawn = 0, asked = false;
/** Districts to build as from their streets. */
const near = new Set<District>();
/** Where the camera looked when the round began. */
const facing = new Vector3(), aim = new Vector3();
function begin(whole = true) {
  // Too much in view thins out the far houses of every town alike.
  const cap = BUDGET[ctx.quality.tier];
  if (!whole) { /* the last round was cut short */ } else if (drawn > cap) thinned *= Math.max(0.8, cap / drawn); else if (drawn < cap * 0.85) thinned = Math.min(1, thinned * 1.06);
  drawn = 0;
  for (const t of towns) if (t.ready && (t.px > SPECK || t.shown)) { t.shown = t.px > SPECK; todo.push(...t.districts); }
  count = todo.length;
  ctx.camera.getWorldDirection(facing);
}
const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** Decides how much of a district to draw, from its size on screen and within the budget. The card does the rest. */
function look(d: District) {
  if (d.gone) return;
  const { camera, quality, space } = ctx, t = d.town, s = scaleOf(t), k = s / FEET_PER_MILE, thin = thinned;
  if (t.px <= SPECK) { d.inView = false; d.feet = Infinity; pool.want(d.far, null); leave(d); near.delete(d); return; }
  space.toScene(t.pos, t.elevFt, at);
  ball.center.set(at.x + d.x * k, (d.elevFt / FEET_PER_MILE) * space.exaggeration, at.z + d.z * k);
  bent(ball.center);
  const away = camera.position.distanceTo(ball.center);
  d.feet = Math.max(1, away / k - d.half * 1.45); // from its nearest corner
  ball.radius = (d.half * 1.45 + 60) * k + away * 0.05;
  const front = frustum.intersectsSphere(ball);
  ball.radius += away * 0.45; // room for a turn of the head before the next look
  d.inView = front || frustum.intersectsSphere(ball);

  const reach = SEEN * uSeen.value;
  if (s >= 1.6 || (d.close && d.feet > reach * (d.inView ? 1.4 : 1.1))) leave(d);
  const due = d.close ? !d.close.ready || d.close.stale || d.close.part < d.close.stock!.n : s < 1.6 && d.feet < (d.inView ? reach * 1.15 : BEHIND) && (d.homes.length > 0 || (t.plan!.urban && d.ground > 0));
  if (due) near.add(d); else near.delete(d);

  const c = d.close?.ready && d.feet < reach * 1.05 ? d.close : null;
  if (d.close?.stock && (!c || !d.inView)) pool.want(d.close.stock, null);
  if (!d.inView) { pool.want(d.far, null); return; }
  // One house for every patch of screen a few pixels across, so a small town is a few swollen houses.
  const px = ((2 * d.half * k) / Math.max(away, d.half * k)) * pixels(), all = Math.min(1, Math.max(14, t.px * t.px * 0.16 * thin) / Math.max(1, t.houses));
  const houses = c || !d.houses ? 0 : t.px < SMALL ? all : Math.min(1, Math.max(14 / t.houses, (px * px * 0.055 * thin) / d.houses));
  // Fields go by the whole town while it is small, and slowly each district by itself as it comes near.
  const begun = ramp(t.px, FIELDS, SMALL) ** 2, wide = ((2 * d.half) / t.R) * t.px, apart = ramp(t.px, SMALL, SMALL * 2), tilled = (quality.tier === 'low' ? 0.04 : 0.08) * thin;
  const fields = s < 5 && t.px > FIELDS && d.fields ? (1 - apart) * begun * Math.min(1, (wide * wide * tilled * t.quilts) / t.fields) + apart * Math.min(1, (px * px * tilled) / d.fields) : 0;
  const walls = ramp(t.px * thin, 9, 13), ground = c && t.plan!.urban ? 0 : ramp(t.px * thin, 9, 13) * (1 - FLOOR) + FLOOR * ramp(t.px * Math.sqrt(thin), SPECK, SPECK + 1);
  if (front) drawn += houses * d.houses + (walls ? d.others : 0) + ground * d.ground + fields * d.fields;
  // Marks swell with the town as a whole, so that a palace is never two sizes at once.
  d.row = [Math.min(9, 1 / Math.sqrt(houses || 1)), Math.min(2.6, all ** -0.25), houses, fields, ground, walls];
  const grow = (share: number) => share * (1 + EASE) * 1.05;
  pool.want(d.far, { houses: grow(houses), walls: walls && 1, ground: grow(ground), fields: grow(fields) });
  // With some to spare, as the card looks again every frame.
  if (c) pool.want(c.stock!, { houses: 1, walls: (uSeen.value / d.feet) * 1.25, ground: 1, fields: 1 });
}
/** All districts at once: after a jump, or for a town that takes the place of its older self. */
function lookAll() { todo = []; for (let i = 0; i < 5; i++) { begin(); for (const d of todo) look(d); todo = []; if (drawn <= BUDGET[ctx.quality.tier]) break; } }

/** Asks the card how much it drew, and lets details come in later if that is too much. */
function weigh() {
  const mine = pool, cap = NEAR[ctx.quality.tier], then = finer;
  asked = true;
  mine.fullness(cap).then((full) => { // at rest anywhere between 0.8 and 1, or the picture would never settle
    if (mine === pool && (full > 1 || full < 0.8)) wanted = Math.min(1, Math.max(0.35, then * Math.min(1.1, Math.max(0.6, full ** -0.5))));
  }).catch(() => { /* the card was taken away */ }).finally(() => { if (mine === pool) asked = false; });
}

/** Feet within which a district is built even behind the camera. */
const BEHIND = 700;
/** Builds the nearest district that needs it, as from its streets. */
function comeClose(until: number) {
  let d: District | undefined;
  for (const o of near) if (!o.town.ready || !o.town.plan) near.delete(o); else if (!d || o.feet < d.feet) d = o;
  if (!d) return;
  const t = d.town, c = (d.close ??= { job: build(d), stock: null, part: 0, stale: false, ready: false, age: 0 });
  while (c.job) {
    if (performance.now() > until) return;
    const step = c.job.next();
    if (step.done) { c.stock = step.value; c.job = null; }
  }
  const b = c.stock!;
  if (c.stale && (c.ready || c.part)) { c.stale = false; c.part = 0; }
  for (; c.part < b.n; c.part++) {
    if (c.part % 64 === 63 && performance.now() > until) return;
    seatOne(t, b, c.part, CLOSE_STOPS);
  }
  c.stale = false;
  c.ready = true;
  near.delete(d);
  look(d); // in the same frame it takes the place of the far houses, which it looks just like at first
}
function* build({ town: t, homes, tiles, rest, x, z, half }: District): Generator<void, Stock> {
  const parts = yield* closeUp(t.plan!, homes, t.floored, { x0: x - half, z0: z - half, x1: x + half, z1: z + half }, tiles);
  yield;
  const all = [...parts, ...rest], stock = yield* stockSteps(all, pool.kind);
  yield;
  colour(stock, all, ctx.style);
  stock.part = null;
  return stock;
}

/** Does this town need work, and is it close enough to be worth it? */
const due = (t: TownState) => t.known && (t.stale || t.unseated) && t.px > 2;
/** Towns in view come first. */
const urgency = (t: TownState) => (t.inView ? t.px * 10 : t.px);

const settlements: Layer = {
  name: 'settlements',
  async init(c) {
    ctx = c;
    const places = c.world.places, sizes = await clearCircles(places), lap = c.world.meta.xMax - c.world.meta.xMin;
    towns = [];
    for (const place of places) {
      const R = radiusFt(place), mine = sizes.get(place.id);
      // A model that is the whole place needs no town round it.
      if (!isTown(place) || (mine && (mine / 2 > R * 0.7 || place.type !== 'city' && place.type !== 'town' && place.type !== 'village'))) continue;
      const clear: Clear[] = [];
      for (const o of places) {
        const size = sizes.get(o.id);
        if (!size) continue;
        const dx = o.pos[0] - place.pos[0], x = (dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, z = (place.pos[1] - o.pos[1]) * FEET_PER_MILE;
        if (Math.hypot(x, z) < R * 2 + size) clear.push({ x, z, r: size / 2 + 40 });
      }
      towns.push({
        place, R, reach: R * 1.6, pos: place.pos, elevFt: place.elevFt, clear, fixed: !!mine || isDrawn(place), draft: null, houses: 0, fields: 0, quilts: 0, plan: null, floored: () => false, districts: [],
        known: false, stale: true, unseated: true, seated: 0, part: 0, ready: false, inView: false, wetness: 0, wet: 0, box: every(ALL), job: every(ALL), grown: 0, px: 0, shown: false, old: [],
      });
    }
    // Tar Valon stands on its landmark's island, which is level and keeps its true width for longer.
    const island = towns.find((t) => t.place.id === 'tar-valon'), model = (await models['../../landmarks/white-tower/index.ts']?.())?.default as PlacedLandmark | undefined;
    if (island && model) {
      island.level = true;
      island.scale = () => sizeFactor(model, c.space.propScale, c.flight.altitudeMiles);
    }
    pool = new Pool(c, c.style);
    stop = c.terrain.onRefine((x0, y0, x1, y1) => {
      grounds++;
      for (const t of towns) {
        const mid = (x0 + x1) / 2, x = mid + (t.place.pos[0] - mid) - Math.round((t.place.pos[0] - mid) / lap) * lap, y = t.place.pos[1], pad = 0.12;
        STOPS.forEach((stop, k) => {
          // A town can stand up to four times its radius from its place. Seen from high up it spreads over
          // miles, and there a small patch of finer ground no longer shows.
          const m = (t.reach * stop + t.R * 4) / FEET_PER_MILE;
          if (x < x0 - m || x > x1 + m || y < y0 - m || y > y1 + m) return;
          t.known ||= k === 0;
          if (k > 0 && x1 - x0 < (t.R * stop) / FEET_PER_MILE) return;
          const b = t.box[k];
          t.box[k] = [Math.min(b[0], x0 - x - pad), Math.min(b[1], y0 - y - pad), Math.max(b[2], x1 - x + pad), Math.max(b[3], y1 - y + pad)];
          t.unseated = true;
          if (k === 0) for (const d of t.districts) if (d.close) { d.close.stale = true; near.add(d); }
        });
      }
    });
    // The ground may have come in before this layer was ready to hear of it.
    for (const t of towns) if (c.terrain.elevFt(t.place.pos) !== 0) t.known = true;
  },
  update(f) {
    const { camera, space, quality } = ctx, k = pixels();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let next: TownState | undefined, rank = 0;
    for (const t of towns) {
      space.toScene(t.pos, t.elevFt, at);
      bent(at);
      const away = Math.max(1e-3, at.distanceTo(camera.position)), size = scaleOf(t) / FEET_PER_MILE;
      t.px = ((t.R * size) / away) * k;
      t.inView = t.px > SPECK && frustum.intersectsSphere(ball.set(at, t.reach * size + away * 0.12));
      if (t.px < 1 && t.plan && !t.draft) { // far behind: let go of it
        letGo(t.districts); letGo(t.old);
        t.plan = null; t.districts = []; t.old = []; t.ready = t.shown = false; t.stale = true; t.grown = 0;
        setWays(t.place.id, null);
      }
      if (due(t) && urgency(t) > rank) { rank = urgency(t); next = t; }
      if (t.shown && t.grown < 1) t.grown = Math.min(1, t.grown + f.dt / 1.1);
    }
    uSeen.value = (k / BEGINS[quality.tier]) * (finer += (wanted - finer) * Math.min(1, f.dt * 3));
    // Lay out and seat towns a few milliseconds at a time, the largest on screen first. A machine that draws only a
    // few frames a second may take longer, or its towns would never be done.
    const start = performance.now(), slice = f.dt > 0.05 ? f.dt * 100 : SLICE_MS[quality.tier], until = start + slice;
    let all = false;
    comeClose(start + slice * 0.6); // the street in front of the eye comes first
    while (next && performance.now() < until) {
      if (next.stale) {
        next.draft ??= layOut(next);
        let done = false;
        while (!done && performance.now() < until) done = next.draft.next().done!;
        if (!done) break;
        next.draft = null;
      }
      if (!next.seated && !next.part) { // a new round: the coast may have sharpened, also while the plan was drawn up
        next.wet = wetness(next);
        if (Math.abs(next.wet - next.wetness) > 0.2) { next.stale = true; continue; }
      }
      if (!seat(next, until)) break;
      if (next.old.length) { letGo(next.old); next.old = []; all = true; }
      next = undefined;
      rank = 0;
      for (const t of towns) if (due(t) && urgency(t) > rank) { rank = urgency(t); next = t; }
    }
    const { pos, altitudeMiles } = ctx.flight;
    if (all || Math.hypot(pos[0] - stood.pos[0], pos[1] - stood.pos[1], altitudeMiles - stood.miles) > 0.1 + altitudeMiles) lookAll();
    else if (camera.getWorldDirection(aim).angleTo(facing) > 0.3) { todo = []; begin(false); for (const d of todo) look(d); todo = []; } // a fast turn leaves the room that look() gives
    stood.pos = [pos[0], pos[1]]; stood.miles = altitudeMiles;
    if (!todo.length) { begin(); if (!asked) weigh(); }
    for (let n = Math.ceil(count * Math.min(1, f.dt / ROUND)); n > 0 && todo.length; n--) look(todo.pop()!);

    for (const t of towns) {
      const list = t.old.length ? t.old : t.districts;
      if (!t.shown || !list.length) continue;
      space.toScene(t.pos, t.elevFt, at);
      row[0] = at.x - camera.position.x; row[1] = at.z - camera.position.z; row[2] = scaleOf(t); row[3] = 1; row[6] = 1 - (1 - t.grown) ** 3;
      for (const d of list) {
        if (!d.far.shown.length && !d.close?.stock?.shown.length) continue;
        const { close } = d;
        row[4] = d.row[0]; row[5] = d.row[1]; row[7] = 0;
        for (let i = 0; i < 4; i++) row[8 + i] = d.row[2 + i];
        pool.place(d.far, row);
        if (!close?.stock?.shown.length) continue;
        close.age += f.dt;
        row[7] = Math.min(1, close.age / 0.8); row[10] = row[11] = 1;
        pool.place(close.stock, row);
      }
    }
    pool.flush(camera, frustum);
  },
  restyle(style) {
    pool.restyle(style);
    for (const t of towns) for (const d of [...t.districts, ...t.old]) { colour(d.far, d.far.part!, style); leave(d); } // the streets close by are built again
    lookAll();
  },
  dispose() { stop?.(); pool.dispose(); towns = []; todo = []; near.clear(); asked = false; finer = wanted = thinned = 1; stood.miles = Infinity; },
};
const row = new Float32Array(ROW);
export default settlements;
