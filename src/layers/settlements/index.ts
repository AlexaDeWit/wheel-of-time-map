// Towns, villages, fortresses, ruins, holds and stedding, each built in its own culture's way.
// plan.ts lays a town out, kits.ts says how a culture builds, draft.ts turns that into numbers in a worker, and
// pool.ts draws them all together.
//
// A town is split into districts, and each picks its own detail. Far off, a few big shapes stand for many
// houses. Nearer, every terrace is there at its own size. Within a short walk, close.ts builds the real thing.
import { Frustum, Sphere, Vector3 } from 'three/webgpu';
import { sightOf } from '../../core/view';
import { deadline } from '../../core/motion';
import { bent } from '../../core/globe';
import { bound, fromThere } from '../../core/bound';
import { FEET_PER_MILE, type Ctx, type Layer, type Place, type XY } from '../../contracts';
import { warmth } from '../../core/shader';
import { isFilled, type Pad } from '../../core/pad';
import { digGround, standingFt } from '../../core/ground';
import { dugAt } from './dig';
import { layWays, PIT, SHAPE } from '../../core/ways';
import { COUNTRY, FLOOR, SEEN, STONES_SEEN, Use } from './basics';
import type { Neighbour } from './country';
import { drawer, layRooms } from '../../core/rooms';
import { dropFootprint, planned, setFootprint, setWays } from './footprint';
import { farmedOf, Tilth } from '../../farmland/tilth';
import { bareFt, livedIn, suburbs, type Lived } from './lived';
import { LONE } from './lone-places';
import { Desk, type Job } from './desk';
import type { QuietNumbers, CloseNumbers, DistrictNumbers, TownNumbers } from './draft';
import type { Shown } from './file';
import { lookAt } from '../../story/towns';
import { story } from '../../story/date';
import type { When } from '../../story/when';
import { surveyOf, townsOf, type Settled } from './who';
import { Files, type Opening } from './filed';
import { solidsIn } from './solid';
import { laySolids, type Source } from '../../core/solids';
import { liftAt, WORKS } from './works';
import { Walkable } from './spot';
import { colour, EASE, Pool, type Claim, RISEN, stocked, uBlocks, uSeen, WET, type Show, type Stock } from './pool';
import { AT, BLOCK, PART, RISES, ROW, useIn } from './stock';
import { isWet, readLines, shoresMoved, shoresOf, surveyCountry, wetNow, type Shores, type Clear, type Site } from './site';

const BUDGET = { low: 16_000, mid: 24_000, high: 50_000 } as const; // far parts in view at once
/** Triangles drawn at once. Over this, details come in later. */
const NEAR = { low: 550_000, mid: 800_000, high: 1_300_000 } as const;
/** How many pixels high a thing is when it begins to show. It is fully there at twice that. */
const BEGINS = { low: 1.3, mid: 1.4, high: 1.2 } as const;
/** How many pixels wide a house of 55 ft is when it has given way to a block. */
const SMALLEST = { low: 3.2, mid: 2.6, high: 2 } as const;
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;             // building time a frame

/** Miles from the place: x0, y0, x1, y1. */
type Box = [number, number, number, number];

/** What a district looks like from its own streets, or the stones of those streets. */
interface Close { job: Job<CloseNumbers> | null; /** Taking in what the job brought. */ taking: Generator<false, Stock> | null; /** Its kinds, until the stock has them. */ claim: Claim | null; stock: Stock | null; part: number; stale: boolean; /** Seated at least once. */ ready: boolean; /** Seconds since it was first drawn. */ age: number }
interface District extends Omit<DistrictNumbers, 'far'> {
  town: TownState; /** Its place in the town's list. */ nth: number; /** Its town has been laid out anew, or is far behind. */ gone?: true;
  /** Feet above the sea. */
  elevFt: number; far: Stock;
  /** Feet from the camera to its nearest part, at the town's own size. */ feet: number; /** The same from the end of the trip that the camera is on. */ soon: number; inView: boolean; close: Close | null; /** Its paving, from so near that stones can be told apart. */ stones: Close | null;
  /** 1 if its houses may show, and the shares of its fields, ground and walls. */
  row: [houses: number, fields: number, ground: number, walls: number];
}
/** A town as it was laid out. `key` is what the desk knows it by. */
interface Laid { key: number; /** If it came from a file of the bake: what the desk draws up the same town from. */ filed: { site: Site; now: When; /** Tells whether that is the same town: see gist.ts. */ gist: number; /** Which look of the place it has: the date may have moved on since. */ look: string } | null; /** What the file lacks, while it is being drawn up. */ backing: Job<QuietNumbers> | null; /** Has the desk its plan, so that it can be asked for districts? */ planned: boolean; /** Without its houses, for now. */ distant: boolean; urban: boolean; /** Feet to the last part that is no field. */ built: number; /** The ground was too coarse to tell land from water. */ drowned: boolean; /** What takes its streets and rooms off the land. */ lifts: (() => void)[] }

interface TownState extends Settled {
  pos: XY; /** Feet to the farthest part. */ reach: number; elevFt: number;
  /** The new layout while it is being drawn up. The old one stays on screen until it is ready. */
  draft: Generator<boolean, void> | null; /** What it is waiting for, and the number it was asked for under. */ job: Job<TownNumbers> | Job<QuietNumbers> | null; asked: number;
  laid: Laid | null; /** Its far fields, and the districts that hold them. */ fields: number; quilts: number; districts: District[];
  /** Has the ground here arrived, does the town need laying out, does it need seating again? */
  known: boolean; stale: boolean; unseated: boolean; seated: number; part: number; ready: boolean; inView: boolean; /** Share of the ground that is water: when it was laid out, and now. */
  wetness: number; wet: number; /** Is there water anywhere about it, where its outer houses may have been put before the shore was known? */ damp: boolean; /** What a town's own plan took for water. */ shores?: Shores;
  /** The ground that has changed since the town was last seated. `now` is being worked on. */
  box: Box; now: Box;
  grown: number; /** Its radius in pixels. */ px: number; /** The same from the end of the trip that the camera is on, and 0 without one. */ then: number; /** From 1 in the middle of the view to 0 at its edge. */ mid: number; /** Miles along a side of the finest ground that has come for it, and how many seconds longer it may wait for finer. */ grain: number; patience: number; /** Feet from the camera to its middle. */ away: number; /** The same from the end of the trip that the camera is on. */ soon: number; /** 1 while its largest blocks are all it has, and then back to 0. */ hold: number; shown: boolean; /** What was drawn before it was laid out anew, until the new one is ready. */ old: District[];
  /** For a square of open country: how settled it is, and whether it ever was. */
  country?: { level: number; once: boolean };
  /** What the story had made of it when it was last laid out (story/changes.ts). */
  look: string;
  /** The same, if the file for that turned out to hold another town than the one that is drawn up here. */
  refuted?: string;
}

const everywhere = (): Box => [-Infinity, -Infinity, Infinity, Infinity], nowhere = (): Box => [Infinity, Infinity, -Infinity, -Infinity];

let ctx: Ctx, pool: Pool, desk: Desk, files: Files, keys = 0, towns: TownState[] = [], stop: (() => void) | undefined;
const at = new Vector3(), frustum = new Frustum(), ball = new Sphere();

/** The share of a town that may turn out to be land after all, or water, before it is laid out again. */
const MOVED = 0.06;
function wetness(t: TownState): number {
  let n = 0;
  for (let i = 0; i < 24; i++) {
    const r = (t.R * 1.3 * Math.sqrt((i + 0.5) / 24)) / FEET_PER_MILE, a = i * 2.4;
    if (isWet(ctx.terrain, [t.place.pos[0] + r * Math.cos(a), t.place.pos[1] + r * Math.sin(a)])) n++;
  }
  return n / 24;
}

function dampness(t: TownState): boolean {
  if (t.wet > 0) return true;
  for (let i = 0; i < 60; i++) {
    const r = (t.R + ((t.reach - t.R) * (i + 0.5)) / 60) / FEET_PER_MILE, a = i * 2.4;
    if (isWet(ctx.terrain, [t.pos[0] + r * Math.cos(a), t.pos[1] + r * Math.sin(a)])) return true;
  }
  return false;
}

/** Takes districts off the graphics card. */
function letGo(list: District[]) { for (const d of list) { pool.drop(d.far); leaveAll(d); d.gone = true; } }
/** The two things that a district has only near by, and who waits for which. */
const NEARBY = ['close', 'stones'] as const;
type Nearby = (typeof NEARBY)[number];
function leave(d: District, what: Nearby) { const c = d[what]; if (c?.job) desk.cancel(c.job); if (c?.stock) pool.drop(c.stock); c?.claim?.free(); d[what] = null; }
function leaveAll(d: District) { for (const what of NEARBY) { leave(d, what); near[what].delete(d); } }

/** Can water be told from land here? */
const dryLand = (t: TownState) => !t.level && !!t.laid && !t.laid.drowned;
/** Is a town so far off that its largest blocks are all there is to see of its houses? Great cities are seen from
 *  hundreds of miles, and all their houses would fill the memory of a phone. They are sent for from four times the
 *  distance at which the first of them could show, so that they are there in time. */
function distant(t: TownState): boolean {
  if (t.port) return false;
  const first = (190 * pixels()) / SMALLEST[ctx.quality.tier];
  return Math.min(t.away, t.soon) - t.reach > first * (t.laid && !t.laid.distant ? 8 : 4);
}
/** Gives up a draft that nobody will see. */
function abandon(t: TownState) {
  if (t.job) desk.cancel(t.job);
  if (t.asked) desk.drop(t.asked);
  t.draft?.return();
  t.draft = t.job = null;
  t.asked = 0;
}
const filed = (t: TownState) => files.has(t.place.id, t.look) && t.refuted !== t.look;
/** Feet from a town's middle to its edge from which several workers share its streets. */
const GREAT = 4000;
/** Will its streets be wanted as soon as it stands? */
const atOnce = (t: TownState) => t.R > GREAT && Math.min(t.away, t.soon) - t.reach < SEEN * uSeen.value;
/** Yields true while there is nothing to do but wait for the worker. */
function* layOut(t: TownState): Generator<boolean, void> {
  t.wetness = wetness(t);
  const { now } = story, key = ++keys, far = distant(t);
  t.look = lookAt(t.place, now);
  let ready: { site: Site; shift: [number, number] } | undefined, seenHere = true;
  // The release has laid it out already, on finer ground than the page has yet.
  if (files.has(t.place.id, t.look)) {
    const opening: Opening = files.get(t.place.id, t.look, far);
    while (!opening.done && !opening.failed) yield true;
    if (opening.done && filed(t)) {
      const { site, shift, town, gist } = opening.done, shapes = desk.shapes(town.keys.map((k) => k.split('/')[0])), from = { site, now, gist, look: t.look }, plan = !far && isClose(t) ? (t.job = planOf(t, key, from)) : null;
      if (plan) t.asked = key;
      try {
        while (!shapes.done) yield desk.waits(shapes);
        yield* stand(t, { key, distant: far, filed: from, drowned: site.drowned }, town, shift, shapes);
      } finally { desk.cancel(shapes); }
      t.laid!.backing = plan;
      t.job = null;
      t.asked = 0;
      return;
    }
    if (opening.done) { ready = opening.done; seenHere = false; }
  }
  if (!ready) {
    const looking = t.country ? surveyCountry(ctx, t.place.pos, t.country.level, t.country.once, ...beside(t.place.pos), (p) => isFilled(pads, p[0], p[1]), tilth!.steadsIn(...boxOf(t.place.pos))) : surveyOf(ctx, t);
    let seen = looking.next();
    while (!seen.done) { yield false; seen = looking.next(); }
    ready = seen.value;
  }
  const { site, shift } = ready, job = (t.job = desk.town({ key, place: t.place, site, now, distant: far, soon: !far && atOnce(t) }));
  t.asked = key;
  while (!job.done) yield desk.waits(job);
  t.job = null;
  yield* stand(t, { key, distant: far, filed: null, drowned: site.drowned }, job.done, shift, job);
  t.asked = 0;
  t.shores = t.port || t.country || !seenHere ? undefined : shoresOf(site, t.R); // a file's shores are finer than what the page sees at first, and comparing them would have it start over
  letIn(t, job.done);
}
/** Puts up what was laid out, in place of what stood there. `job` is what brought its shapes. */
function* stand(t: TownState, laid: Pick<Laid, 'key' | 'distant' | 'filed' | 'drowned'>, { urban, paint, districts, reach, built, toward, spots, keys: names, mats }: Shown, shift: [number, number], job: Job<unknown>): Generator<boolean, void> {
  const style = ctx.style, list: District[] = [], claims: Claim[] = [];
  try {
  for (const d of districts) { claims.push(pool.claim(names, d.far.uses)); yield false; }
  for (const c of claims) while (!pool.made(c)) yield true;
  for (const [nth, d] of districts.entries()) {
    list.push({ ...d, town: t, nth, elevFt: 0, far: Object.assign(yield* stocked(d.far, claims[nth].kinds, mats, style), { claim: claims[nth] }), feet: Infinity, soon: Infinity, inView: false, close: null, stones: null, row: [0, 0, 0, 0] });
    yield false;
  }
  if (ctx.style !== style) for (const d of list) { colour(d.far, ctx.style); yield false; }
  claims.length = 0; // the districts have them now
  } finally { desk.taken(job); for (const c of claims) c.free(); }
  t.reach = reach;
  const was = t.pos;
  t.pos = [t.place.pos[0] + shift[0] / FEET_PER_MILE, t.place.pos[1] - shift[1] / FEET_PER_MILE];
  // The country round a town that moved to its bank makes way for it.
  if (!t.country && Math.hypot(was[0] - t.pos[0], was[1] - t.pos[1]) > 0.02) for (const s of squares.values()) if (Math.hypot(s.pos[0] - t.pos[0], s.pos[1] - t.pos[1]) < (t.R * 3 + COUNTRY + 9000) / FEET_PER_MILE) { abandon(s); s.stale = true; }
  if (!t.port) setFootprint(t.place.id, { pos: t.pos, houses: built / FEET_PER_MILE, fields: t.reach / FEET_PER_MILE, toward, ...(spots && { spots: spots.map((s) => ({ x: s.x / FEET_PER_MILE, y: -s.z / FEET_PER_MILE, r: s.r / FEET_PER_MILE, ...(s.grassy && { grassy: true }) })) }) });
  takeUp(t); // from here to the end without a pause: a draft given up half done would keep its claims
  setWays(t.place.id, null);
  t.laid = { ...laid, urban, backing: null, planned: false, built, lifts: paint.length ? [laying(t, paint)] : [] };
  if (t.ready) { t.old = t.districts; for (const d of t.old) for (const what of NEARBY) if (d[what] && !d[what].stock) leave(d, what); } else letGo(t.districts);
  t.districts = list;
  t.fields = list.reduce((n, d) => n + d.fields, 0);
  t.quilts = list.filter((d) => d.fields).length;
  t.shores = undefined;
  t.stale = false;
  t.unseated = true;
  t.seated = t.part = 0;
  t.box = everywhere();
  t.ready = false;
}
/** Takes what was laid out off the land, and out of the desk. */
function takeUp({ laid }: TownState) {
  if (!laid) return;
  if (laid.backing) desk.cancel(laid.backing);
  desk.drop(laid.key);
  for (const lift of laid.lifts) lift();
}
/** Lets people into the streets and rooms of a town that stands, and its districts be built as from there. */
function letIn(t: TownState, { walk, insides }: Pick<QuietNumbers, 'walk' | 'insides'>) {
  const walkable = new Walkable(walk!), laid = t.laid!, { pos } = t, { built } = laid;
  const from = ([x, y]: XY): [number, number] => {
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin, far = x - t.pos[0];
    return [(far - Math.round(far / lap) * lap) * FEET_PER_MILE, (t.pos[1] - y) * FEET_PER_MILE];
  };
  if (!t.port) setWays(t.place.id, {
    streets: { place: t.place, pos, reach: built, walkable },
    built: () => t.ready && !t.laid?.distant && t.grown > 0.5,
    blocked(p) { const [x, z] = from(p); return Math.hypot(x, z) < built && walkable.solid(x, z); },
    spot(p) {
      const [x, z] = from(p), spot = Math.hypot(x, z) < built * 1.2 + 600 ? walkable.spot(x, z, (u, v) => dryLand(t) && isWet(ctx.terrain, [t.pos[0] + u / FEET_PER_MILE, t.pos[1] - v / FEET_PER_MILE])) : null;
      // Country answers only for what is right there: nobody who asked for a town should land in the next hamlet.
      if (spot && t.country && Math.hypot(spot.x - x, spot.z - z) > 1200) return null;
      return spot && { pos: [t.pos[0] + spot.x / FEET_PER_MILE, t.pos[1] - spot.z / FEET_PER_MILE], headingDeg: ((spot.look * 180) / Math.PI + 450) % 360, miles: Math.hypot(spot.x - x, spot.z - z) / FEET_PER_MILE };
    },
  });
  for (const { id, x, z, turn, up, ground } of insides ?? []) { const at: XY = [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE]; laid.lifts.push(layRooms({ id, pos: at, turn, ground, elevFt: () => ctx.terrain.elevFt(at) + up })); }
  laid.planned = true;
}
/** Feet from the last house within which a town from a file gets what the file lacks: streets to walk, rooms, and a plan for its
 *  districts. Farther off nobody would notice, and a city's plan keeps a worker busy for seconds and takes 65 MB. */
const BACKED = 4 * FEET_PER_MILE;
const isClose = (t: TownState) => Math.min(t.away, t.soon) - t.reach < BACKED;
const planOf = (t: TownState, key: number, { site, now }: NonNullable<Laid['filed']>) => desk.town({ key, place: t.place, site, now, quiet: 'check', soon: atOnce(t) });
function back(until: number) {
  for (const t of towns) {
    const { laid } = t;
    if (!laid?.filed || laid.distant || laid.planned) continue;
    const job = (laid.backing ??= isClose(t) ? planOf(t, laid.key, laid.filed) : null);
    if (!job) continue;
    while (!job.done && !desk.waits(job) && performance.now() < until);
    if (!job.done) continue;
    laid.backing = null;
    if (job.done.gist === laid.filed.gist) letIn(t, job.done);
    else { t.refuted = laid.filed.look; t.stale = true; laid.filed = null; } // what stands there stays until the new one is ready
  }
}

/** Puts a town's ways on the land, and its great pit in it. Gives back what takes both away. */
function laying(t: TownState, paint: Float32Array): () => void {
  const lift = layWays({ pos: t.pos, reach: farthest(paint) / FEET_PER_MILE, shapes: paint }), { dig } = LONE[t.place.id] ?? {};
  if (!dig || !paint.some((v, i) => i % SHAPE === 5 && v >= PIT)) return lift;
  const fill = digGround(dugAt(dig, t.pos, ctx.world.meta.xMax - ctx.world.meta.xMin));
  return () => { lift(); fill(); };
}
/** Feet to the end of the farthest way. */
const farthest = (paint: Float32Array) => { let n = 0; for (let i = 0; i < paint.length; i += SHAPE) n = Math.max(n, Math.hypot(paint[i], paint[i + 1]) + paint[i + 4] * 1.5, Math.hypot(paint[i + 2], paint[i + 3]) + paint[i + 4] * 1.5); return n; };

const point: [number, number] = [0, 0];
const ground = () => ctx.terrain.elevFt(point) / FEET_PER_MILE;
let counted = false; // in warmth.waiting
/** Goes up when finer ground arrives. */
let grounds = 0;
/** The ground under a whole building, in miles. */
function rootOf(t: TownState, { roots, rootFt, read }: Stock, k: number): number {
  if (read[k] === grounds) return rootFt[k];
  read[k] = grounds;
  point[0] = t.pos[0] + roots[k * 2] / FEET_PER_MILE; point[1] = t.pos[1] - roots[k * 2 + 1] / FEET_PER_MILE;
  if (!t.port) return (rootFt[k] = ground());
  // A bridge mustn't stand on its own roadway, which the roads lay as ground.
  const ft = standingFt(ctx.terrain, point), over = liftAt(t.port.works, roots[k * 2], roots[k * 2 + 1]), own = over && ft > ctx.terrain.elevFt(point) + over / 2 ? over : 0;
  return (rootFt[k] = (ft - own - (t.port.downFt ?? 0)) / FEET_PER_MILE);
}
/** Stores the ground under one part. With a box, only if it stands in there. */
function seatOne(t: TownState, b: Stock, i: number, box?: Box, drowned = false) {
  const own = b.data, r = i * PART, dx = own[r + AT.x], dy = -own[r + AT.z], e = r + AT.ground, lean = r + AT.deep + 1, use = useIn(own[r + AT.what]), house = use === Use.House || use === Use.Quarter || use === Use.Ward;
  if (box) {
    const x = t.pos[0] - t.place.pos[0] + dx, y = t.pos[1] - t.place.pos[1] + dy;
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return;
  }
  b.stale[Math.floor(i / BLOCK)] = 1;
  point[0] = t.pos[0] + dx; point[1] = t.pos[1] + dy;
  own[e] = !drowned && house && t.damp && !t.level && isWet(ctx.terrain, point) ? WET : b.root[i * 2] < 0 ? ground() : rootOf(t, b, b.root[i * 2]); // docks stand in the water
  own[e + 1] = b.root[i * 2 + 1] < 0 ? own[e] : rootOf(t, b, b.root[i * 2 + 1]);
  if (!b.leans[i] || t.port) return; // what stands in a harbour brings its own level floor
  // Tilt by the slope across the part's own length and depth.
  const half = (use === RISES ? 16 : 60) / FEET_PER_MILE, x0 = t.pos[0] + dx, y0 = t.pos[1] + dy;
  const slope = (ux: number, uz: number) => {
    const n = Math.hypot(ux, uz) || 1, len = Math.max(half, n), hx = (ux / n) * len * 0.5, hy = (-uz / n) * len * 0.5;
    point[0] = x0 + hx; point[1] = y0 + hy; const a = ground();
    point[0] = x0 - hx; point[1] = y0 - hy;
    return ((a - ground()) / len) * n;
  };
  own[r + 1] = slope(own[r], own[r + 2]);
  own[lean] = slope(-own[r + 2] * own[r + AT.deep], own[r] * own[r + AT.deep]);
}

/** Blocks sent ahead in a frame, of 2.5 KB each. */
const SENT = 150;
function seat(t: TownState, until: number): boolean {
  const drowned = !!t.level || isWet(ctx.terrain, t.pos);
  t.elevFt = ctx.terrain.elevFt(t.pos);
  if (t.seated === 0 && t.part === 0) { t.now = t.box; t.box = nowhere(); } // changes from here on wait for the next round
  let done = 0;
  for (; t.seated < t.districts.length; t.seated++, t.part = 0) {
    const b = t.districts[t.seated].far;
    for (; t.part < b.n; t.part++) {
      if (++done % 64 === 0 && performance.now() > until) return false; // carry on next frame
      seatOne(t, b, t.part, t.now, drowned);
    }
  }
  for (const d of t.districts) { point[0] = t.pos[0] + d.x / FEET_PER_MILE; point[1] = t.pos[1] - d.z / FEET_PER_MILE; d.elevFt = ground() * FEET_PER_MILE; }
  // What takes the place of an older self does so in one frame, so it is sent ahead.
  if (t.old.length) for (let left = SENT; t.part < t.districts.length; t.part++) {
    if (performance.now() > until) return false;
    const d = t.districts[t.part], show = look(d, true);
    if (show && (left -= pool.bring(d.far, show, left)) <= 0) return false;
  }
  t.unseated = t.box[0] <= t.box[2];
  t.ready = true;
  t.seated = t.part = 0;
  return true;
}

/** Scene miles to a foot. A town is this size from every height: it must never grow over its river and its fields. */
const FT = 1 / FEET_PER_MILE;
/** Miles round the world. */
const lap = () => ctx.world.meta.xMax - ctx.world.meta.xMin;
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
let finer = 1, wanted = 1, thinned = 1, give = 1, /** How boldly `thinned` changes (up to 2, as a city that is a little too much would take half a minute to rest), and which way it last went. */ gain = 1, lately = 1;
/** The same two for `finer`. */
let tuned = 1, turned = 1;
/** Houses give way to blocks where a small one comes to about 3 pixels, and those to larger ones where they do. */
function swapAt() {
  const far = (pixels() / SMALLEST[ctx.quality.tier]) * give;
  uBlocks.value.set(55 * far, 190 * far);
}
const stood: { pos: XY; miles: number } = { pos: [0, 0], miles: Infinity };

/** Seconds in which every district has been looked at once. Each frame looks at an even share of them, so that
 *  none costs more than its neighbours. */
const ROUND = 0.15;
let todo: District[] = [], count = 0, drawn = 0, asked = false;
/** Districts to build as from their streets, and those to pave. */
const near: Record<Nearby, Set<District>> = { close: new Set(), stones: new Set() };
/** Where the camera looked when the round began. */
const facing = new Vector3(), aim = new Vector3();
function begin(whole = true) {
  // Too much in view thins out the far houses of every town alike.
  const cap = BUDGET[ctx.quality.tier];
  const off = drawn > cap ? Math.max(0.8, cap / drawn) : drawn < cap * 0.8 ? Math.min(1.06, 1 / thinned) : 1;
  // Not while the last change is still easing in. Seen from straight above, a whole city changes over at one
  // distance, so the steps get smaller each time one went too far, or this would swing for ever.
  if (whole && off !== 1 && Math.abs(give - Math.sqrt(thinned)) < 0.01) {
    gain = off < 1 === lately < 1 ? Math.min(2, gain * 1.3) : gain * 0.4;
    lately = off;
    thinned *= off ** gain;
  }
  drawn = 0;
  for (const t of towns) if (t.ready && (t.px > SPECK || t.shown)) { t.shown = t.px > SPECK; todo.push(...t.districts); }
  count = todo.length;
  ctx.camera.getWorldDirection(facing);
}
const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

/** Decides how much of a district to draw, from its size on screen and within the budget. The card does the rest.
 *  With `ahead` it only says how much that would be, for a district that doesn't stand yet. */
function look(d: District, ahead = false): Show | null {
  if (d.gone) return null;
  const { camera, quality, space } = ctx, t = d.town, k = FT, thin = thinned;
  if (t.px <= SPECK) { d.inView = false; d.feet = Infinity; if (!ahead) { pool.want(d.far, null); leaveAll(d); } return null; }
  space.toScene(t.pos, t.elevFt, at);
  ball.center.set(at.x + d.x * k, (d.elevFt / FEET_PER_MILE) * space.exaggeration, at.z + d.z * k);
  bent(ball.center);
  const away = camera.position.distanceTo(ball.center);
  const deep = LONE[t.place.id]?.dig?.deep ?? 0; // what stands in a pit is as far under the ground as this
  d.feet = Math.max(1, away / k - d.half * 1.45 - deep); // from its nearest corner
  ball.radius = (d.half * 1.45 + 60 + deep) * k + away * 0.05;
  const front = frustum.intersectsSphere(ball);
  ball.radius += away * 0.45; // room for a turn of the head before the next look
  d.inView = front || frustum.intersectsSphere(ball);

  const reach = SEEN * uSeen.value;
  d.soon = t.then ? fromThere([t.pos[0] + d.x * k, t.pos[1] - d.z * k], d.elevFt * k, lap()) / k - d.half * 1.45 : Infinity;
  const feet = Math.min(d.feet, d.soon);
  for (const what of NEARBY) {
    const c = d[what], from = what === 'close' ? reach : STONES_SEEN * uSeen.value;
    if (c && feet > from * (d.inView ? AHEAD + 0.15 : 1.1) && feet > (what === 'close' ? BEHIND : from)) leave(d, what);
    const due = d[what] ? !d[what].ready || d[what].stale || d[what].part < d[what].stock!.n : (d.soon < from || d.feet < (d.inView ? from * AHEAD : Math.min(from, BEHIND))) && (what === 'close' ? d.lived : d.paved);
    if (due && !ahead) near[what].add(d); else near[what].delete(d);
  }
  const s = d.stones?.ready ? d.stones.stock : null;
  if (d.stones?.stock && (!s || !d.inView || d.feet > STONES_SEEN * uSeen.value)) pool.want(d.stones.stock, null); else if (s && !ahead) pool.want(s, { houses: 0, walls: (uSeen.value / d.feet) * 1.25, ground: 0, fields: 0 });

  const c = d.close?.ready && d.feet < reach * 1.05 ? d.close : null;
  if (d.close?.stock && (!c || !d.inView)) pool.want(d.close.stock, null);
  if (!d.inView) { if (!ahead) pool.want(d.far, null); return null; }
  const px = ((2 * d.half * k) / Math.max(away, d.half * k)) * pixels(), { x: first, y: second } = uBlocks.value, last = d.feet + d.half * 3.2;
  // The card swaps houses for blocks by distance. Here, only which of them a district can need at all.
  const houses = !c && d.feet < first ? 1 : 0, quarters = last > first * (RISEN - 0.2) && d.feet < second ? 1 : 0, wards = t.hold > 0 || last > second * (RISEN - 0.2) ? 1 : 0;
  // Fields go by the whole town while it is small, and slowly each district by itself as it comes near.
  const begun = ramp(t.px, FIELDS, SMALL) ** 2, wide = ((2 * d.half) / t.R) * t.px, apart = ramp(t.px, SMALL, SMALL * 2), tilled = (quality.tier === 'low' ? 0.04 : 0.08) * thin;
  const fields = t.px > FIELDS && d.fields ? (1 - apart) * begun * Math.min(1, (wide * wide * tilled * t.quilts) / t.fields) + apart * Math.min(1, (px * px * tilled) / d.fields) : 0;
  const walls = ramp(t.px * thin, 9, 13), ground = c && t.laid!.urban ? 0 : ramp(t.px * thin, 9, 13) * (1 - FLOOR) + FLOOR * ramp(t.px * Math.sqrt(thin), SPECK, SPECK + 1);
  // To count them, by how much of its depth lies within each distance, or the count would jump as one is crossed.
  const within = (feet: number) => Math.min(1, Math.max(0, (feet - d.feet) / (last - d.feet)));
  if (front && !ahead) drawn += (c ? 0 : within(first)) * d.houses + Math.max(0, within(second) - within(first * (RISEN - 0.1))) * d.amount[0] + (1 - within(second * (RISEN - 0.1))) * d.amount[1] + (walls ? d.others : 0) + ground * d.ground + fields * d.fields;
  d.row = [houses, fields, ground, walls];
  const grow = (share: number) => share * (1 + EASE) * 1.05;
  const show = { houses, quarters, wards, walls: walls && 1, ground: grow(ground), fields: grow(fields) };
  if (ahead) return show;
  pool.want(d.far, show);
  // With some to spare, as the card looks again every frame.
  if (c) pool.want(c.stock!, { houses: 1, walls: (uSeen.value / d.feet) * 1.25, ground: 1, fields: 1 });
  return show;
}
/** All districts at once, after a jump. */
function lookAll() { todo = []; for (let i = 0; i < 5; i++) { begin(); give = Math.sqrt(thinned); swapAt(); for (const d of todo) look(d); todo = []; if (drawn <= BUDGET[ctx.quality.tier]) break; } }

/** Asks the card how much it drew, and lets details come in later if that is too much. */
function weigh() {
  const mine = pool, cap = NEAR[ctx.quality.tier], then = finer;
  asked = true;
  mine.fullness(cap).then((full) => { // at rest anywhere between 0.8 and 1, or the picture would never settle
    if (mine !== pool) return;
    const off = full > 1 || (full < 0.8 && then < 0.99) ? Math.min(1.1, Math.max(0.6, full ** -0.5)) : 1;
    // Not while the last change is still easing in, unless it makes things worse. Smaller steps each time one went too far, as in begin().
    if (off === 1 || (Math.abs(wanted - then) > 0.01 && !(off < 1 && wanted > then))) return;
    tuned = off < 1 === turned < 1 ? Math.min(1, tuned * 1.3) : Math.max(0.02, tuned * 0.4);
    turned = off;
    wanted = Math.min(1, Math.max(0.35, then * off ** tuned));
  }).catch(() => { /* the card was taken away */ }).finally(() => { if (mine === pool) asked = false; });
}

/** How much farther out than its first detail shows a district is asked for, so that it is ready when it does. */
const AHEAD = 1.2;
/** Feet within which a district is built even behind the camera. */
const BEHIND = 1_800;
/** Points along a side of a district at which its ground is looked at again. */
const LOOKS = 24;
/** Builds the nearest districts that need it, as from their streets. */
function comeClose(until: number, what: Nearby) {
  const mine = near[what];
  for (const o of mine) if (!o.town.ready || !o.town.laid) mine.delete(o);
  const first = [...mine].filter((d) => d.town.laid!.planned).sort((a, b) => Math.min(a.feet, a.soon) - Math.min(b.feet, b.soon)).slice(0, desk.ahead);
  let fresh = 0;
  for (const d of first) {
    if (!d[what] && fresh++ && performance.now() > until) continue; // looking at its ground takes a moment
    const t = d.town, c = (d[what] ??= { job: desk.close({ key: t.laid!.key, district: d.nth, ...(what === 'stones' && { stones: true }), wet: dryLand(t) ? { n: LOOKS, at: wetNow(ctx.terrain, t.pos, d, LOOKS) } : undefined }), taking: null, claim: null, stock: null, part: 0, stale: false, ready: false, age: 0 });
    while (c.job && !c.job.done) { if (performance.now() > until) return; if (desk.waits(c.job)) break; }
    if (c.job) {
      if (!c.job.done) continue;
      const { stock, keys, mats } = c.job.done;
      c.claim ??= pool.claim(keys, stock.uses);
      desk.taken(c.job);
      if (!pool.made(c.claim)) continue;
      c.taking = stocked(stock, c.claim.kinds, mats, ctx.style);
      c.job = null;
    }
    while (c.taking) {
      if (performance.now() > until) return;
      const step = c.taking.next();
      if (step.done) { c.stock = step.value; c.stock.claim = c.claim!; c.taking = c.claim = null; }
    }
    const b = c.stock!;
    if (c.stale && (c.ready || c.part)) { c.stale = false; c.part = 0; }
    for (; c.part < b.n; c.part++) {
      if (c.part % 64 === 63 && performance.now() > until) return;
      seatOne(t, b, c.part);
    }
    c.stale = false;
    c.ready = true;
    mine.delete(d);
    look(d); // in the same frame it takes the place of the far houses, which it looks just like at first
    if (performance.now() > until) return;
  }
}

/** What the desk still owes it. */
const jobOf = (t: TownState) => { const job = t.job ?? t.laid?.backing; return job && !job.done ? job : undefined; };
/** Does this town need work, and is it close enough to be worth it? */
const due = (t: TownState) => t.known && (t.stale || t.unseated) && (t.px > SPECK * 0.7 || t.then > SPECK * 0.7) && !(t.stale && !t.draft && waitsForGround(t));
/** Plans drawn up for the end of a trip on ground too coarse to show a shore would be drawn up again a moment later. */
const waitsForGround = (t: TownState) => !t.country && !t.level && !filed(t) && t.then > SMALL && t.px < SMALL && t.grain > FINE && t.patience > 0;
const FINE = 40, PATIENCE = 1.5;
/** A town where a trip ends comes first, and then those in view, above all in the middle of it, as that is where people go. All of them come before open country, which is large on screen
 *  wherever the camera is. */
const urgency = (t: TownState) => (t.country ? Math.min(Math.max(t.px, t.then), 1000) * (t.inView ? 0.01 : 0.001) : Math.max(t.inView ? t.px * (1 + 9 * t.mid) : t.px, t.then * 100));

/** Seconds in which a town comes up once it is ready. */
const COMING = 1.8;
/** Towns whose draft is with the worker, so that there is nothing to do for them in this frame. */
const waiting = new Set<TownState>();
/** Drafts at once: one for the worker, and the next. Where a trip ends, nobody waits for a place in the line. Towns from files keep no worker busy. */
const DRAFTS = 2, OPENED = 6;
/** A town that stands already is often set down anew while the ground sharpens, sometimes in every frame of a descent, and then it
 *  would keep a city beside it from ever going up. So the other goes first, if it is no open country. */
const AGAIN = 0.01;
function choose(): TownState | undefined {
  let best: TownState | undefined, rank = 0, drafts = 0, opened = 0;
  for (const t of towns) if (t.draft && due(t)) { if (filed(t)) opened++; else drafts++; }
  for (const t of towns) {
    if (!due(t) || waiting.has(t)) continue;
    const much = urgency(t) * (t.ready && !t.stale ? AGAIN : 1);
    if (much > rank && (!t.stale || t.draft || (filed(t) ? opened < OPENED : drafts < DRAFTS) || (t.then > SMALL && !t.country))) { rank = much; best = t; }
  }
  return best;
}

/** How far off open country is laid out, in miles. Its houses are about a pixel there, and grow with the last third of the way. */
const OPEN = { low: 5, mid: 9, high: 12 } as const;
const squares = new Map<string, TownState>();
let lived: Lived | null = null, tilth: Tilth | null = null;
/** The corners of a square of open country. */
const boxOf = ([x, y]: XY): [number, number, number, number] => { const half = COUNTRY / 2 / FEET_PER_MILE; return [x - half, y - half, x + half, y + half]; };
/** Ground and water that landmarks lay, and the circles in feet of those that lay none. */
let models3d: { pos: XY; r: number }[] = [], pads: Pad[] = [];
const fresh = (place: Place, R: number, clear: Clear[], fixed: boolean): TownState => ({
  place, R, reach: R * 1.6, pos: place.pos, elevFt: place.elevFt, clear, fixed, draft: null, job: null, asked: 0, fields: 0, quilts: 0, laid: null, districts: [],
  known: false, stale: true, unseated: true, seated: 0, part: 0, ready: false, inView: false, wetness: 0, wet: 0, damp: false, box: everywhere(), now: everywhere(), grown: 0, px: 0, then: 0, mid: 0, grain: Infinity, patience: PATIENCE, away: Infinity, soon: Infinity, hold: 0, shown: false, old: [], look: lookAt(place, story.now),
});
/** Lets go of a town's plan and all that came of it. */
function forget(t: TownState) {
  if (t.draft) abandon(t);
  letGo(t.districts); letGo(t.old);
  takeUp(t);
  t.laid = null; t.districts = []; t.old = []; t.ready = t.shown = false; t.stale = true; t.grown = 0; t.grain = Infinity;
  setWays(t.place.id, null);
}
/** The towns beside a square, as they stand now, and the ground that they and the landmarks keep. */
function beside(at: XY): [Neighbour[], Clear[]] {
  const near: Neighbour[] = [], clear: Clear[] = [];
  for (const t of towns) if (!t.country && !t.port) {
    const x = (t.pos[0] - at[0]) * FEET_PER_MILE, z = (at[1] - t.pos[1]) * FEET_PER_MILE, run = t.R * suburbs(t.place), bare = bareFt(t.place.id);
    if (Math.max(Math.abs(x), Math.abs(z)) > COUNTRY / 2 + t.R * 1.5 + Math.max(9000, bare) + run * 3) continue;
    // planTown() builds this far out along the roads itself.
    near.push({ x, z, r: bare ? t.R + bare : t.R * 1.05 + Math.min(t.R * 0.38, 4000), run, fields: bare ? t.R + bare : t.R * 1.1 + Math.min(t.R * 1.8, 9000) });
    clear.push({ x, z, r: bare ? t.R + bare : t.R * 1.1 });
  }
  for (const { port, place } of towns) for (const [id, fx, fz] of port?.works ?? []) {
    const x = (place.pos[0] - at[0]) * FEET_PER_MILE + fx, z = (at[1] - place.pos[1]) * FEET_PER_MILE + fz, { land } = WORKS[id];
    if (land && Math.max(Math.abs(x), Math.abs(z)) < COUNTRY / 2 + land) clear.push({ x, z, r: land });
  }
  for (const { pos, r } of models3d) clear.push({ x: (pos[0] - at[0]) * FEET_PER_MILE, z: (at[1] - pos[1]) * FEET_PER_MILE, r });
  return [near, clear];
}
/** Lays open country out round the camera while it is low, and where its trip ends, one new square a frame, and lets go of what is behind. */
function roam() {
  const { flight: { pos, altitudeMiles }, world: { meta }, terrain, quality } = ctx, side = COUNTRY / FEET_PER_MILE, far = OPEN[quality.tier], whole = lap();
  const eyes = [{ pos, up: altitudeMiles }, ...(bound.to ? [bound.to] : [])].map(({ pos, up }) => ({ pos, up: up - terrain.elevFt(pos) / FEET_PER_MILE }));
  const beyond = ([x0, y0]: XY, [x, y]: XY) => { const d = x0 - x; return Math.hypot(Math.max(0, Math.abs(d - Math.round(d / whole) * whole) - side / 2), Math.max(0, Math.abs(y0 - y) - side / 2)); };
  for (const [id, t] of squares) if (eyes.every(({ pos, up }) => Math.hypot(beyond(t.place.pos, pos), up) > far * 1.25)) {
    forget(t); dropFootprint(id); squares.delete(id); towns.splice(towns.indexOf(t), 1);
  }
  let best: [number, number] | null = null, least = Infinity;
  for (const { pos, up } of eyes) {
    const wide = Math.sqrt(Math.max(0, far * far - up * up));
    if (!wide || best) continue; // what is round the camera itself comes first
    for (let i = Math.floor((pos[0] - wide) / side); i <= (pos[0] + wide) / side; i++) for (let j = Math.floor((pos[1] - wide) / side); j <= (pos[1] + wide) / side; j++) {
      const x = (i + 0.5) * side, y = (j + 0.5) * side, off = Math.hypot(Math.max(0, Math.abs(x - pos[0]) - side / 2), Math.max(0, Math.abs(y - pos[1]) - side / 2));
      if (off < wide && off < least && x > meta.xMin && x < meta.xMax && !squares.has(`country/${i}/${j}`)) { least = off; best = [i, j]; }
    }
  }
  if (!best) return;
  const [i, j] = best, at: XY = [(i + 0.5) * side, (j + 0.5) * side], id = `country/${i}/${j}`;
  lived ??= livedIn(ctx.world);
  tilth ??= new Tilth(farmedOf(ctx.world), lived);
  const level = lived.level(at), kin = lived.kin(at);
  const t = fresh({ id, name: '', aliases: [], type: 'country', region: kin?.region ?? null, pos: at, posErr: 0, elevFt: terrain.elevFt(at), importance: 5, status: 'inhabited', culture: kin?.culture ?? 'generic', look: '', terrain: '', confidence: 'low', stated: false, src: [], fills: [], area: '' } as unknown as Place, COUNTRY / 2, [], true);
  t.country = { level, once: lived.once(at) && terrain.elevFt(at) > 1 };
  t.known = terrain.elevFt(at) !== 0;
  squares.set(id, t);
  towns.push(t);
}

/** A shape in each material that most towns use. Their shaders are made at the start, as three.js writes a shader in one
 *  piece, which holds up a phone in flight. A town with any other waits for it. */
const USUAL = ['gable/dyed', 'gable/roof', 'block/stone', 'body/whitestone', 'body/wall', 'body/wood', 'strip/road', 'tree-oak/tree'];

const settlements: Layer = {
  name: 'settlements',
  async init(c) {
    ctx = c;
    const found = await townsOf(c.world), { lap } = found;
    pads = found.pads; models3d = found.circles;
    towns = found.towns.map(({ place, R, clear, fixed, ...more }) => Object.assign(fresh(place, R, clear, fixed), more));
    planned.ids = new Set(towns.map((t) => t.place.id));
    desk = new Desk(c.quality.tier === 'low' ? 2 : 3);
    files = new Files(c);
    drawer.of = (id, now) => { const by = desk, job = by.rooms(id, now); return { done: () => { by.waits(job); return job.done; }, cancel: () => by.cancel(job) }; };
    await desk.ready; // null where a worker does the work
    pool = new Pool(c, c.style);
    pool.forget = (names) => pool.forgot(desk.forget(names));
    for (const key of USUAL) pool.kind(key);
    readLines(c);
    const offDate = story.on((now, settled) => {
      if (!settled) return; // time may run past a hundred chapters to get there
      for (const t of towns) {
        const look = lookAt(t.place, now);
        if (look === t.look) continue;
        t.look = look;
        if (t.draft) abandon(t);
        t.stale = true; // what stands there stays until the new one is ready
      }
    });
    const offGround = c.terrain.onRefine((x0, y0, x1, y1) => {
      grounds++;
      for (const t of towns) {
        const mid = (x0 + x1) / 2, x = mid + (t.place.pos[0] - mid) - Math.round((t.place.pos[0] - mid) / lap) * lap, y = t.place.pos[1], pad = 0.12;
        // A town can stand up to four times its radius from its place.
        const m = (t.reach + t.R * 4) / FEET_PER_MILE;
        if (x < x0 - m || x > x1 + m || y < y0 - m || y > y1 + m) continue;
        const b = t.box;
        t.known = t.unseated = true;
        t.grain = Math.min(t.grain, x1 - x0);
        t.box = [Math.min(b[0], x0 - x - pad), Math.min(b[1], y0 - y - pad), Math.max(b[2], x1 - x + pad), Math.max(b[3], y1 - y + pad)];
        for (const d of t.districts) for (const what of NEARBY) if (d[what]) { d[what].stale = true; near[what].add(d); }
      }
    });
    const offSolid = laySolids(solids);
    stop = () => { offDate(); offGround(); offSolid(); };
    // The ground may have come in before this layer was ready to hear of it.
    for (const t of towns) if (c.terrain.elevFt(t.place.pos) !== 0) t.known = true;
  },
  update(f) {
    const { camera, space, quality } = ctx, k = pixels(), round = lap();
    roam();
    sightOf(camera, frustum);
    camera.getWorldDirection(aim);
    for (const t of towns) {
      space.toScene(t.pos, t.elevFt, at);
      bent(at);
      const away = Math.max(1e-3, at.distanceTo(camera.position));
      t.px = ((t.R * FT) / away) * k;
      t.away = away / FT;
      t.soon = fromThere(t.pos, t.elevFt * FT, round) / FT;
      t.then = (t.R / Math.max(1, t.soon)) * k;
      if (t.laid && !t.draft && t.ready && distant(t) !== t.laid.distant) t.stale = true;
      if (!t.then) t.patience = PATIENCE; else if (t.known && t.then > SMALL) t.patience -= f.dt;
      t.mid = Math.max(0, at.sub(camera.position).dot(aim) / away) ** 24;
      at.add(camera.position);
      t.inView = t.px > SPECK && frustum.intersectsSphere(ball.set(at, t.reach * FT + away * 0.12));
      if (Math.max(t.px, t.then) < SPECK / 2) { if (t.draft) abandon(t); if (t.laid) forget(t); } // far behind
      // Its blocks stand until its houses are there, and then sink among them.
      if (t.laid?.distant || t.old.length) { if (t.laid?.distant) t.hold = 1; } else if (t.hold && t.ready) t.hold = Math.max(0, t.hold - f.dt / COMING);
      if (t.shown && t.grown < 1) t.grown = Math.min(1, t.grown + f.dt / COMING);
    }
    waiting.clear();
    give += (Math.sqrt(thinned) - give) * Math.min(1, f.dt);
    swapAt();
    uSeen.value = (k / BEGINS[quality.tier]) * (finer += (wanted - finer) * Math.min(1, f.dt * 3));
    // Lay out and seat towns a few milliseconds at a time, the largest on screen first. A machine that draws only a
    // few frames a second may take longer, or its towns would never be done.
    const start = performance.now(), until = f.dt > 0.05 ? start + f.dt * 100 : deadline(SLICE_MS[quality.tier]), slice = until - start;
    let next = choose();
    let lead: TownState | undefined;
    for (const t of towns) if (jobOf(t) && (!lead || urgency(t) > urgency(lead))) lead = t;
    if (lead) desk.first(jobOf(lead)!);
    back(start + slice * 0.25);
    comeClose(start + slice * 0.5, 'close'); // the street in front of the eye comes first
    comeClose(start + slice * 0.75, 'stones');
    for (let first = true; next && (first || performance.now() < until); first = false) { // one step at least, or a busy street would hold up every other town
      if (next.stale) {
        next.draft ??= layOut(next);
        let step = next.draft.next();
        while (!step.done && !step.value && performance.now() < until) step = next.draft.next();
        if (step.done) next.draft = null; else if (step.value) { waiting.add(next); next = choose(); continue; } else break;
      }
      if (!next.seated && !next.part) { // a new round: the coast may have sharpened, also while the plan was drawn up
        next.wet = wetness(next); next.damp = dampness(next);
        // Part of the tiles may have come between one look and the next, and left a quarter of the town out as if it were sea.
        if (!next.port && !next.laid!.filed && (Math.abs(next.wet - next.wetness) > 0.2 || (next.shores && shoresMoved(ctx.terrain, next.pos, next.shores) > MOVED))) { next.stale = true; continue; }
      }
      if (!seat(next, until)) break;
      if (next.old.length) { letGo(next.old); next.old = []; for (const d of next.districts) look(d); }
      next = choose();
    }
    const { pos, altitudeMiles } = ctx.flight;
    if (Math.hypot(pos[0] - stood.pos[0], pos[1] - stood.pos[1], altitudeMiles - stood.miles) > 0.1 + altitudeMiles) lookAll();
    else if (camera.getWorldDirection(aim).angleTo(facing) > 0.3) { todo = []; begin(false); for (const d of todo) look(d); todo = []; } // a fast turn leaves the room that look() gives
    stood.pos = [pos[0], pos[1]]; stood.miles = altitudeMiles;
    if (!todo.length) { begin(); if (!asked) weigh(); }
    for (let n = Math.ceil(count * Math.min(1, f.dt / ROUND)); n > 0 && todo.length; n--) look(todo.pop()!);

    let young = false; // are houses still growing into their own shape?
    for (const t of towns) {
      const list = t.old.length ? t.old : t.districts;
      if (!t.shown || !list.length) continue;
      space.toScene(t.pos, t.elevFt, at);
      row[0] = at.x - camera.position.x; row[1] = at.z - camera.position.z; row[2] = t.hold * t.hold * (3 - 2 * t.hold); row[3] = 1; row[4] = t.port ? AFLOAT : 0; row[6] = t.grown;
      for (const d of list) {
        const { close, stones } = d;
        if (!d.far.shown.length && !close?.stock?.shown.length && !stones?.stock?.shown.length) continue;
        row[7] = 1; // parts of great buildings come in by size from afar too
        if (t.country) { // it rises while it is far too small to see
          const away = Math.hypot(at.x + d.x * FT - camera.position.x, at.y - camera.position.y, at.z + d.z * FT - camera.position.z), from = OPEN[quality.tier];
          row[6] = t.grown * Math.min(1, Math.max(0, (from - away) / (from * 0.3)));
        }
        for (let i = 0; i < 4; i++) row[8 + i] = d.row[i];
        pool.place(d.far, row);
        if (stones?.stock?.shown.length) { stones.age += f.dt; young ||= stones.age < 0.8; row[7] = Math.min(1, stones.age / 0.8); row[10] = row[11] = 1; pool.place(stones.stock, row); }
        if (!close?.stock?.shown.length) continue;
        close.age += f.dt;
        young ||= close.age < 0.8;
        row[7] = Math.min(1, close.age / 0.8); row[10] = row[11] = 1;
        pool.place(close.stock, row);
      }
    }
    // Pictures taken by the checks wait for what is missing.
    const missing = near.close.size > 0 || near.stones.size > 0 || young || towns.some((t) => t.known && t.inView && t.px > SPECK && !(t.ready && t.grown === 1));
    if (missing !== counted) { warmth.waiting += missing ? 1 : -1; counted = missing; }
    pool.flush(camera, frustum);
  },
  restyle(style) {
    pool.restyle(style);
    for (const t of towns) for (const d of [...t.districts, ...t.old]) { colour(d.far, style); for (const what of NEARBY) if (d[what]?.taking) leave(d, what); else if (d[what]?.stock) colour(d[what].stock, style); }
    lookAll();
  },
  dispose() { drawer.of = null; planned.ids = null; stop?.(); for (const { place: { id } } of towns) { setWays(id, null); dropFootprint(id); } for (const t of towns) for (const lift of t.laid?.lifts ?? []) lift(); pool.dispose(); desk.dispose(); files.dispose(); waiting.clear(); if (counted) { warmth.waiting--; counted = false; } towns = []; todo = []; for (const what of NEARBY) near[what].clear(); squares.clear(); lived = tilth = null; asked = false; finer = wanted = tuned = turned = thinned = give = gain = lately = 1; stood.miles = Infinity; },
};
const row = new Float32Array(ROW);
/** Feet that a part may reach out of its district. */
const OVERHANG = 300;
/** What is solid near the camera: just what is drawn there, houses from their own parts as soon as those are in. */
const solids: Source = (a, put) => {
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  for (const t of towns) {
    const list = t.old.length ? t.old : t.districts, far = t.pos[0] - a.p[0], mid: [number, number] = [(far - Math.round(far / lap) * lap) * FEET_PER_MILE, (a.p[1] - t.pos[1]) * FEET_PER_MILE];
    if (!t.shown || Math.max(Math.abs(mid[0]), Math.abs(mid[1])) > t.reach + OVERHANG + a.reach) continue;
    for (const d of list) {
      if (Math.max(Math.abs(mid[0] + d.x), Math.abs(mid[1] + d.z)) > d.half + OVERHANG + a.reach) continue;
      const close = d.close?.ready ? d.close.stock : null;
      solidsIn(d.far, mid, a, put, pool.skin, !!close);
      if (close) solidsIn(close, mid, a, put, pool.skin);
    }
  }
};
/** Rivers are drawn a little nearer to the eye than they are (pull() in water/ribbons.ts), and that would fill low boats. So
 *  what floats is drawn nearer still: along its line of sight, where it looks the same. A share of its distance. */
const AFLOAT = 0.016;
export default settlements;
