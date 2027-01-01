// Towns, villages, fortresses, ruins, holds and stedding, each built in its own culture's way.
// plan.ts lays a town out, kits.ts says how a culture builds, pool.ts draws them all together.
//
// A town is split into districts, and each picks its own detail. Far off, a few big shapes stand for many
// houses. Nearer, every terrace is there at its own size. Within a short walk, close.ts builds the real thing.
import { Frustum, Matrix4, Sphere, Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Landmark, type Layer, type Place, type XY } from '../../contracts';
import type { PlacedLandmark } from '../../landmarks/kit';
import { sizeFactor } from '../landmarks/place';
import { sector, SECTORS, setFootprint, setWays } from './footprint';
import { closeUp, FLOOR_FT, floorSteps, SEEN, type Floored } from './close';
import { districtFt, FLOOR, THICK, isDrawn, isTown, planSteps, radiusFt, Use, type Home, type Part, type Town } from './plan';
import { WATER } from './kits';
import { Walkable } from './spot';
import { batches, colour, EASE, layered, LEANS, Pool, ROW, STOPS, uSeen, WET, upTo, type Batch, type Show } from './pool';
import { isWet, survey, type Clear } from './site';

const BUDGET = { low: 9_500, mid: 14_000, high: 42_000 } as const; // far parts drawn at once
/** Near parts drawn at once. Over this, details come in later. */
const NEAR = { low: 18_000, mid: 28_000, high: 60_000 } as const;
/** How many pixels high a thing is when it begins to show. It is fully there at twice that. */
const BEGINS = { low: 2.6, mid: 2, high: 1.6 } as const;
const ROWS = 3000;  // districts drawn at once, at most
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;             // building time a frame

/** Miles from the place: x0, y0, x1, y1. */
type Box = [number, number, number, number];

/** What a district looks like from its own streets. */
interface Close { job: Generator<void, Part[]> | null; batches: Batch[] | null; batch: number; part: number; stale: boolean; /** Seated at least once. */ ready: boolean; /** Seconds since it was first drawn. */ age: number }
interface District {
  id: number;
  /** Middle, half its side and its ground. Feet from the town's centre, and feet above the sea. */
  x: number; z: number; half: number; elevFt: number;
  batches: Batch[]; houses: number; others: number; fields: number; ground: number; homes: Home[]; /** What close.ts doesn't build again: broken walls, banners, squares. */ rest: Part[]; /** Feet from the camera to its nearest part, at the town's own size. */ feet: number; inView: boolean; close: Close | null;
}

interface TownState {
  place: Place; slot: number; R: number; pos: XY; /** Feet to the farthest part. */ reach: number; elevFt: number; clear: Clear[]; fixed: boolean;
  /** The new layout while it is being drawn up. The old one stays on screen until it is ready. */
  draft: Generator<void, void> | null;
  batches: Batch[] | null; houses: number; plan: Town | null; floored: Floored; /** Its far fields, and the districts that hold them. */ fields: number; quilts: number; districts: District[];
  /** Has the ground here arrived, does the town need laying out, does it need seating again? */
  known: boolean; stale: boolean; unseated: boolean; seated: number; part: number; ready: boolean; inView: boolean; /** Share of the ground that is water: when it was laid out, and now. */
  wetness: number; wet: number;
  /** The ground that has changed since the town was last seated, for each of STOPS. `job` is being worked on. */
  box: Box[]; job: Box[];
  grown: number; px: number; shown: boolean;
  /** For a town on level ground that a landmark lays: nothing is wet there, and it grows as the landmark does. */
  level?: boolean; scale?: () => number;
}

const ALL = [-Infinity, -Infinity, Infinity, Infinity] as const, NONE = [Infinity, Infinity, -Infinity, -Infinity] as const;
const every = (b: readonly [number, number, number, number]): Box[] => STOPS.map(() => [...b]);

let ctx: Ctx, pool: Pool, towns: TownState[] = [], stop: (() => void) | undefined;
let ids = 0, checkAt = 0, filled = '';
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
function* split(plan: Town): Generator<void, District[]> {
  const size = districtFt(plan.radius), by = new Map<string, { part: Part[]; d: District }>();
  const find = (x: number, z: number, step: number) => {
    const i = Math.floor(x / step), j = Math.floor(z / step), key = `${step}/${i}/${j}`;
    let c = by.get(key);
    if (!c) by.set(key, (c = { part: [], d: { id: ids++, x: (i + 0.5) * step, z: (j + 0.5) * step, half: step / 2, elevFt: 0, batches: [], houses: 0, others: 0, fields: 0, ground: 0, homes: [], rest: [], feet: Infinity, inView: false, close: null } }));
    return c;
  };
  for (const p of plan.parts) find(p.x, p.z, p.use === Use.Field ? size * 6 : size).part.push(p);
  for (const h of plan.homes) find(h.x, h.z, size).d.homes.push(h);
  let n = 0;
  for (const { part, d } of by.values()) {
    if (++n % 8 === 0) yield;
    d.rest = part.filter((p) => p.use === Use.House && !p.home).map((p) => ({ ...p, use: Use.Wall, order: 0 }));
    // Squares and avenues come down with the floor.
    if (plan.urban) for (const p of part) if (p.use === Use.Ground && p.up === THICK && p.mat !== WATER) d.rest.push({ ...p, up: FLOOR_FT, order: 0, far: p });
    d.batches = batches(part);
    colour(d.batches, ctx.style);
    pool.prepare(d.batches);
    for (const p of part) if (p.use === Use.House) d.houses++; else if (p.use === Use.Field) d.fields++; else if (p.use === Use.Ground) d.ground++; else d.others++;
  }
  return [...by.values()].map((c) => c.d);
}

function* layOut(t: TownState): Generator<void, void> {
  t.wetness = wetness(t);
  const { shift, set } = survey(ctx, t.place.pos, t.R, t.clear, t.fixed), plan = yield* planSteps(t.place, set);
  yield;
  t.pos = [t.place.pos[0] + shift[0] / FEET_PER_MILE, t.place.pos[1] - shift[1] / FEET_PER_MILE];
  const districts = yield* split(plan);
  const tileAt = yield* floorSteps(plan.parts);
  if (!plan.floored) for (const p of plan.parts) if (p.home && p.shape === 'strip') p.on = tileAt(p.x, p.z);
  let built = 0;
  t.reach = 0;
  const toward = new Array<number>(SECTORS).fill(0);
  for (const p of plan.parts) {
    const far = Math.hypot(p.x, p.z) + p.w / 2;
    t.reach = Math.max(t.reach, far);
    for (const u of [-1, 1]) { const k = sector(Math.atan2(-p.z, p.x) + (u * p.w) / 2 / Math.max(p.w, far)); toward[k] = Math.max(toward[k], far / FEET_PER_MILE); }
    if (p.use !== Use.Field) built = Math.max(built, far);
  }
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
  t.districts = districts;
  t.batches = districts.flatMap((d) => d.batches);
  t.houses = districts.reduce((n, d) => n + d.houses, 0);
  t.fields = districts.reduce((n, d) => n + d.fields, 0);
  t.quilts = districts.filter((d) => d.fields).length;
  t.stale = false;
  t.unseated = true;
  t.seated = t.part = 0;
  t.box = every(ALL);
  t.ready = false;
  t.shown = false;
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
function seatOne(t: TownState, b: Batch, i: number, stops: readonly number[], box?: Box[], drowned = false) {
  const q = b.part[i], dx = q.x / FEET_PER_MILE, dy = -q.z / FEET_PER_MILE, sx = t.pos[0] - t.place.pos[0], sy = t.pos[1] - t.place.pos[1];
  let near = !box;
  for (const k of stops) {
    if (box) {
      const [x0, y0, x1, y1] = box[k], bx = sx + dx * STOPS[k], by = sy + dy * STOPS[k];
      if (bx < x0 || bx > x1 || by < y0 || by > y1) continue;
      near ||= k === 0;
    }
    point[0] = t.pos[0] + dx * STOPS[k]; point[1] = t.pos[1] + dy * STOPS[k];
    b.elev[i * 4 + k] = !drowned && (k > 0 || (q.use === Use.House && t.wet > 0)) && !t.level && isWet(ctx.terrain, point) ? WET : ground(); // docks stand in the water
  }
  if (stops.length === 1) b.elev.fill(b.elev[i * 4], i * 4 + 1, i * 4 + 4);
  if (!near || !LEANS.has(q.shape)) return;
  const own = b.matrix, r = i * 16, e = i * 4;
  if (q.on) {
    const lie = lieOf(t, q.on), up = lie.up + ((q.x - q.on.x) * lie.x + (q.z - q.on.z) * lie.z) / FEET_PER_MILE;
    const along = own[r] * lie.x + own[r + 2] * lie.z, across = own[r + 8] * lie.x + own[r + 10] * lie.z;
    if (layered(q)) { b.elev[e + 1] = up; b.elev[e + 2] = along; b.elev[e + 3] = across; }
    // A village keeps its green when people come near, so its yards stay on it.
    if (!layered(q) || !t.plan!.urban) {
      if (b.elev[e] !== WET) b.elev[e] = up;
      own[r + 1] = along; own[r + 9] = across;
      return;
    }
  }
  // Tilt by the slope across the part's own length and depth.
  const m = b.matrix, o = i * 16, half = 60 / FEET_PER_MILE, x0 = t.pos[0] + dx, y0 = t.pos[1] + dy;
  const slope = (ux: number, uz: number) => {
    const n = Math.hypot(ux, uz) || 1, len = Math.max(half, n), hx = (ux / n) * len * 0.5, hy = (-uz / n) * len * 0.5;
    point[0] = x0 + hx; point[1] = y0 + hy; const a = ground();
    point[0] = x0 - hx; point[1] = y0 - hy;
    return ((a - ground()) / len) * n;
  };
  m[o + 1] = slope(m[o], m[o + 2]);
  m[o + 9] = slope(m[o + 8], m[o + 10]);
  if (layered(q) && !q.on) { b.elev[e + 2] = m[o + 1]; b.elev[e + 3] = m[o + 9]; }
}

function seat(t: TownState, until: number): boolean {
  const drowned = !!t.level || isWet(ctx.terrain, t.pos);
  t.elevFt = ctx.terrain.elevFt(t.pos);
  if (t.seated === 0 && t.part === 0) { t.job = t.box; t.box = every(NONE); } // changes from here on wait for the next round
  let done = 0;
  for (; t.seated < t.batches!.length; t.seated++, t.part = 0) {
    const b = t.batches![t.seated];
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
/** The rows of the pool's table in use: which town, and how its houses and marks swell. */
let rows: { t: TownState; houses: number; marks: number; share: number; fields: number; close: Close | null }[] = [];
/** How far off things begin to show, as a share of what BEGINS asks for, and how thinly far houses stand. Both
 *  move slowly, so that a busy view loses detail without a jump. */
let finer = 1, thinned = 1;
/** Where the camera looked when the picture was last chosen, and how far it turned in that time, doubled. */
const facing = new Vector3(), aim = new Vector3();
let turning = 0, since = 0;
const stood: { pos: XY; miles: number } = { pos: [0, 0], miles: 0 };

/** Decides how much of each district to draw, from its size on screen, within the budget. */
function choose(): { batches: Batch[]; show: Show }[] {
  const { camera, quality } = ctx;
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const seen: { t: TownState; d: District; px: number; feet: number; /** In the picture, and not just beside it. */ front: boolean }[] = [];
  for (const t of towns) {
    const s = scaleOf(t), k = s / FEET_PER_MILE;
    ctx.space.toScene(t.pos, t.elevFt, at);
    ctx.space.bend(ball.center.copy(at));
    ball.set(ball.center, t.reach * k + camera.position.distanceTo(ball.center) * 0.12);
    t.shown = false;
    t.inView = t.px > 3.5 && // smaller than this a town is a loose speck, and its name says enough
      frustum.intersectsSphere(ball);
    if (!t.batches || !t.ready) continue;
    if (t.px <= 3.5) { for (const d of t.districts) { d.close = null; d.feet = Infinity; d.inView = false; } continue; }
    for (const d of t.districts) {
      ball.center.set(at.x + d.x * k, (d.elevFt / FEET_PER_MILE) * ctx.space.exaggeration, at.z + d.z * k);
      ctx.space.bend(ball.center);
      const away = camera.position.distanceTo(ball.center);
      d.feet = Math.max(1, away / k - d.half * 1.45); // from its nearest corner
      const front = frustum.intersectsSphere((ball.radius = (d.half * 1.45 + 60) * k + away * SLACK, ball));
      ball.radius += away * turning; // room for a turn of the head before the next look
      d.inView = t.inView && (t.px < SMALL || front || (turning > 0 && frustum.intersectsSphere(ball)));
      if (d.inView) seen.push({ t, d, px: ((2 * d.half * k) / Math.max(away, d.half * k)) * pixels(), feet: d.feet, front });
    }
  }
  if (seen.length > ROWS) { seen.sort((a, b) => a.feet - b.feet); seen.length = ROWS; }
  seen.sort((a, b) => a.d.id - b.d.id); // steady, so that the picture is sent again only when it changes
  const near = ({ t, d }: { t: TownState; d: District }) => d.close?.ready && scaleOf(t) < 1.6 && d.feet < SEEN * uSeen.value ? d.close.batches : null;
  const wants = ({ t, d, px }: typeof seen[number], thin: number, up: boolean) => {
    // One house for every patch of screen a few pixels across, so a small town is a few swollen houses.
    const houses = up || !d.houses ? 0 : t.px < SMALL ? Math.min(1, Math.max(14, t.px * t.px * 0.16 * thin) / t.houses) : Math.min(1, Math.max(14 / t.houses, (px * px * 0.055 * thin) / d.houses));
    // Fields go by the whole town while it is small, and slowly each district by itself as it comes near.
    const begun = Math.min(1, Math.max(0, (t.px - FIELDS) / (SMALL - FIELDS))) ** 2, wide = ((2 * d.half) / t.R) * t.px, apart = Math.min(1, Math.max(0, t.px / SMALL - 1)), tilled = (quality.tier === 'low' ? 0.04 : 0.08) * thin;
    return {
      houses, walls: t.px * thin > 11 ? 1 : 0, ground: up && t.plan!.urban ? 0 : t.px * thin > 11 ? 1 : t.px * Math.sqrt(thin) > 3.5 ? FLOOR : 0,
      fields: scaleOf(t) < 5 && t.px > FIELDS && d.fields ? (1 - apart) * begun * Math.min(1, (wide * wide * tilled * t.quilts) / t.fields) + apart * Math.min(1, (px * px * tilled) / d.fields) : 0,
    };
  };
  const close = seen.map(near), cap = BUDGET[quality.tier];
  const total = (thin: number) => seen.reduce((n, e, i) => { const w = wants(e, thin, !!close[i]); return n + w.houses * e.d.houses + (w.walls ? e.d.others : 0) + (w.ground ? e.d.ground : 0) + w.fields * e.d.fields; }, 0);
  let thin = 1;
  for (let i = 0; i < 8 && total(thin) > cap; i++) thin *= Math.min(0.9, cap / total(thin));
  // At once after a jump, and slowly while flying.
  const { pos, altitudeMiles } = ctx.flight, jumped = !rows.length || Math.hypot(pos[0] - stood.pos[0], pos[1] - stood.pos[1], altitudeMiles - stood.miles) > 0.1 + altitudeMiles;
  stood.pos = [pos[0], pos[1]]; stood.miles = altitudeMiles;
  const pace = Math.min(1, since / 0.2);
  thinned = jumped ? thin : thinned + (thin - thinned) * 0.2 * pace;
  thin = thinned;
  rows = [];
  const shared = new Map<TownState, number>(), up = (v: number) => (v >= 1 ? 1 : v <= 0 ? 0 : Math.min(1, 1.22 ** Math.ceil(Math.log(v) / Math.log(1.22))));
  const out: { batches: Batch[]; show: Show }[] = [];
  let parts = 0;
  seen.forEach((e, i) => {
    const w = wants(e, thin, !!close[i]), one = e.t.px < SMALL && !close[i], slot = (one ? shared.get(e.t) : undefined) ?? rows.length;
    // Marks swell with the town as a whole, so that a palace is never two sizes at once.
    const all = Math.min(1, Math.max(14, e.t.px * e.t.px * 0.16 * thin) / Math.max(1, e.t.houses)), share = one ? all : w.houses || 1;
    if (one) shared.set(e.t, slot);
    if (slot < rows.length) rows[slot].fields ||= w.fields; // the first of a town's districts may have none
    else rows.push({ t: e.t, houses: Math.min(9, 1 / Math.sqrt(share)), marks: Math.min(2.6, all ** -0.25), share, fields: w.fields, close: close[i] && e.d.close });
    e.t.shown = true;
    // A little more than shows, so that new parts are sent seldom. The shader grows each one in as the share rises.
    out.push({ batches: e.d.batches, show: { slot, houses: up(w.houses && w.houses * (1 + EASE)), walls: w.walls, ground: w.ground, fields: up(w.fields && w.fields * (1 + EASE)) } });
    if (!close[i]) return;
    const walls = up(uSeen.value / e.feet);
    out.push({ batches: close[i]!, show: { slot, houses: 1, walls, ground: 1, fields: 1 } });
    if (e.front) for (const b of close[i]!) parts += upTo(b, Use.Wall, walls) + upTo(b, Use.Ground, 1);
  });
  const full = parts / NEAR[quality.tier]; // at rest anywhere between 0.8 and 1, or the picture would never settle
  if (full > 1 || (full < 0.8 && finer < 1)) finer = Math.min(1, Math.max(0.35, finer * Math.min(1.03, Math.max(0.94, full ** -0.5)) ** pace));
  return out;
}

/** How far beyond the edge of the picture districts are drawn, in radians: always, and at most while turning. */
const SLACK = 0.07, TURNING = 0.35;
/** Feet within which a district is built even behind the camera. */
const BEHIND = 700;
/** Builds the nearest district that needs it, as from its streets, and lets go of those left behind. */
function comeClose(until: number): boolean {
  const reach = SEEN * uSeen.value;
  let best: { t: TownState; d: District } | undefined, changed = false;
  for (const t of towns) {
    if (!t.ready || !t.plan) continue;
    if (scaleOf(t) >= 1.6) { for (const d of t.districts) d.close = null; continue; }
    for (const d of t.districts) {
      if (d.close && d.feet > reach * (d.inView ? 1.4 : 1.1)) { d.close = null; continue; }
      if (d.feet > (d.inView ? reach * 1.15 : BEHIND) || d.close && !d.close.stale && !d.close.job && d.close.batch >= d.close.batches!.length) continue;
      if (!d.homes.length && !(t.plan.urban && d.ground)) continue;
      if (!best || d.feet < best.d.feet) best = { t, d };
    }
  }
  while (best && performance.now() < until) {
    const { t, d } = best, c = (d.close ??= { job: closeUp(t.plan!, d.homes, t.floored, { x0: d.x - d.half, z0: d.z - d.half, x1: d.x + d.half, z1: d.z + d.half }), batches: null, batch: 0, part: 0, stale: false, ready: false, age: 0 });
    if (c.job) {
      const step = c.job.next();
      if (!step.done) continue;
      c.batches = batches([...step.value, ...d.rest]);
      colour(c.batches, ctx.style);
      pool.prepare(c.batches);
      c.job = null;
      continue;
    }
    if (c.stale) { c.stale = false; c.batch = c.part = 0; }
    for (; c.batch < c.batches!.length; c.batch++, c.part = 0) for (const b = c.batches![c.batch]; c.part < b.n; c.part++) {
      if (c.part % 64 === 63 && performance.now() > until) return changed;
      seatOne(t, b, c.part, CLOSE_STOPS);
    }
    return (c.ready = true);
  }
  return changed;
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
        place, slot: towns.length, R, reach: R * 1.6, pos: place.pos, elevFt: place.elevFt, clear, fixed: !!mine || isDrawn(place), draft: null, batches: null, houses: 0, fields: 0, quilts: 0, plan: null, floored: () => false, districts: [],
        known: false, stale: true, unseated: true, seated: 0, part: 0, ready: false, inView: false, wetness: 0, wet: 0, box: every(ALL), job: every(ALL), grown: 0, px: 0, shown: false,
      });
    }
    // Tar Valon stands on its landmark's island, which is level and keeps its true width for longer.
    const island = towns.find((t) => t.place.id === 'tar-valon'), model = (await models['../../landmarks/white-tower/index.ts']?.())?.default as PlacedLandmark | undefined;
    if (island && model) {
      island.level = true;
      island.scale = () => sizeFactor(model, c.space.propScale, c.flight.altitudeMiles);
    }
    pool = new Pool(c, c.style, ROWS);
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
          if (k === 0) for (const d of t.districts) if (d.close) d.close.stale = true;
        });
      }
    });
    // The ground may have come in before this layer was ready to hear of it.
    for (const t of towns) if (c.terrain.elevFt(t.place.pos) !== 0) t.known = true;
  },
  update(f) {
    const { camera, space, quality } = ctx, k = pixels();
    let next: TownState | undefined, rank = 0;
    for (const t of towns) {
      space.bend(space.toScene(t.pos, t.elevFt, at) as Vector3);
      t.px = (((t.R * scaleOf(t)) / FEET_PER_MILE) / Math.max(1e-3, at.distanceTo(camera.position))) * k;
      if (t.px < 1 && t.batches && !t.draft) { // far behind: let go of it
        t.batches = t.plan = null; t.districts = []; t.ready = t.shown = false; t.stale = true; t.grown = 0;
        setWays(t.place.id, null);
      }
      if (due(t) && urgency(t) > rank) { rank = urgency(t); next = t; }
      if (t.shown && t.grown < 1) t.grown = Math.min(1, t.grown + f.dt / 1.1);
    }
    // Lay out and seat towns a few milliseconds at a time, the largest on screen first.
    const until = performance.now() + Math.max(SLICE_MS[quality.tier], f.dt * 200);
    let changed = comeClose(performance.now() + (until - performance.now()) * 0.6); // the street in front of the eye comes first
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
      changed = true;
      next = undefined;
      rank = 0;
      for (const t of towns) if (due(t) && urgency(t) > rank) { rank = urgency(t); next = t; }
    }
    uSeen.value = (pixels() / BEGINS[quality.tier]) * finer;
    checkAt -= f.dt; since += f.dt;
    camera.getWorldDirection(aim);
    const turn = aim.angleTo(facing);
    if (turn > SLACK * 0.7 + turning * 0.9) checkAt = 0;
    if (checkAt <= 0) {
      checkAt = 0.2;
      const rate = turn / Math.max(since, 1 / 120); // a slow pan needs no more than the slack
      turning = Math.min(TURNING, Math.max(rate * 0.25 - 0.02, 0)); facing.copy(aim);
      const shows = choose(), sign = shows.map(({ show: w }) => `${w.slot},${w.houses.toFixed(3)},${w.walls.toFixed(3)},${w.ground},${w.fields.toFixed(3)}`).join(';') + shows.map(({ batches: b }) => b[0]?.id).join();
      if (changed || dirty || sign !== filled) { pool.fill(shows); filled = sign; dirty = false; }
      since = 0;
    } else if (changed) dirty = true;
    rows.forEach(({ t, houses, marks, share, fields, close }, i) => {
      const o = i * ROW, d = pool.data;
      if (close) close.age += f.dt;
      space.toScene(t.pos, t.elevFt, at);
      d[o] = at.x - camera.position.x; d[o + 1] = at.z - camera.position.z; d[o + 2] = scaleOf(t); d[o + 3] = camera.position.y;
      d[o + 4] = houses; d[o + 5] = marks; d[o + 6] = 1 - (1 - t.grown) ** 3; d[o + 7] = close ? Math.min(1, close.age / 0.8) : 0; d[o + 8] = share; d[o + 9] = fields;
    });
    pool.flush();
  },
  restyle(style) {
    pool.restyle(style);
    for (const t of towns) if (t.batches) { colour(t.batches, style); for (const d of t.districts) if (d.close?.batches) colour(d.close.batches, style); }
    dirty = true;
  },
  dispose() { stop?.(); pool.dispose(); towns = []; filled = ''; },
};
let dirty = true;
export default settlements;
