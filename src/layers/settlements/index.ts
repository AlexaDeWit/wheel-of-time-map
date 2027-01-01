// Towns, villages, fortresses, ruins, holds and stedding, each built in its own culture's way.
// plan.ts lays a town out, kits.ts says how a culture builds, pool.ts draws them all together.
import { Frustum, Matrix4, Sphere, Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Landmark, type Layer, type Place, type XY } from '../../contracts';
import { sector, SECTORS, setFootprint } from './footprint';
import { FLOOR, isDrawn, isTown, planSteps, radiusFt, Use } from './plan';
import { batches, colour, LEANS, Pool, STOPS, WET, type Batch, type Show } from './pool';
import { isWet, survey, type Clear } from './site';

const BUDGET = { low: 7_000, mid: 14_000, high: 42_000 } as const; // parts drawn at once
const SLICE_MS = { low: 3, mid: 4, high: 5 } as const;             // building time a frame

/** Miles from the place: x0, y0, x1, y1. */
type Box = [number, number, number, number];

interface TownState {
  place: Place; slot: number; R: number; pos: XY; /** Feet to the farthest part. */ reach: number; elevFt: number; clear: Clear[]; fixed: boolean;
  /** The new layout while it is being drawn up. The old one stays on screen until it is ready. */
  draft: Generator<void, void> | null;
  batches: Batch[] | null; houses: number; others: number; floors: number; fields: number;
  /** Has the ground here arrived, does the town need laying out, does it need seating again? */
  known: boolean; stale: boolean; unseated: boolean; seated: number; part: number; ready: boolean; inView: boolean; /** Share of the ground that is water: when it was laid out, and now. */
  wetness: number; wet: number;
  /** The ground that has changed since the town was last seated, for each of STOPS. `job` is being worked on. */
  box: Box[]; job: Box[];
  grown: number; px: number; show: Show | null;
}

const ALL = [-Infinity, -Infinity, Infinity, Infinity] as const, NONE = [Infinity, Infinity, -Infinity, -Infinity] as const;
const every = (b: readonly [number, number, number, number]): Box[] => STOPS.map(() => [...b]);

let ctx: Ctx, pool: Pool, towns: TownState[] = [], stop: (() => void) | undefined;
let checkAt = 0, filled = '';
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

function* layOut(t: TownState): Generator<void, void> {
  t.wetness = wetness(t);
  const { shift, set } = survey(ctx, t.place.pos, t.R, t.clear, t.fixed), plan = yield* planSteps(t.place, set);
  yield;
  t.pos = [t.place.pos[0] + shift[0] / FEET_PER_MILE, t.place.pos[1] - shift[1] / FEET_PER_MILE];
  t.batches = batches(plan.parts);
  colour(t.batches, ctx.style);
  pool.prepare(t.batches);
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
  t.houses = t.others = t.fields = 0;
  t.floors = plan.parts.filter((p) => p.shape === 'floor').length;
  for (const b of t.batches) {
    t.houses += b.ends[1] - b.ends[0];
    t.others += b.ends[0] + b.ends[2] - b.ends[1];
    t.fields += b.ends[3] - b.ends[2];
  }
  t.stale = false;
  t.unseated = true;
  t.seated = t.part = 0;
  t.box = every(ALL);
  t.ready = false;
  t.show = null;
}

/** Stores the ground under every part, at each of the scales the town can be drawn at. */
function seat(t: TownState, until: number): boolean {
  const { terrain } = ctx, half = 60 / FEET_PER_MILE, drowned = isWet(terrain, t.pos);
  t.elevFt = terrain.elevFt(t.pos);
  const p: [number, number] = [0, 0], height = () => terrain.elevFt(p) / FEET_PER_MILE;
  if (t.seated === 0 && t.part === 0) { t.job = t.box; t.box = every(NONE); } // changes from here on wait for the next round
  const sx = t.pos[0] - t.place.pos[0], sy = t.pos[1] - t.place.pos[1];
  let done = 0;
  for (; t.seated < t.batches!.length; t.seated++, t.part = 0) {
    const b = t.batches![t.seated], lean = LEANS.has(b.part[0].shape);
    for (; t.part < b.n; t.part++) {
      const i = t.part;
      if (++done % 64 === 0 && performance.now() > until) return false; // carry on next frame
      const { use } = b.part[i], dx = b.part[i].x / FEET_PER_MILE, dy = -b.part[i].z / FEET_PER_MILE;
      let near = false;
      for (let k = 0; k < 4; k++) {
        const [x0, y0, x1, y1] = t.job[k], bx = sx + dx * STOPS[k], by = sy + dy * STOPS[k];
        if (bx < x0 || bx > x1 || by < y0 || by > y1) continue;
        near ||= k === 0;
        p[0] = t.pos[0] + dx * STOPS[k]; p[1] = t.pos[1] + dy * STOPS[k];
        b.elev[i * 4 + k] = !drowned && (k > 0 || (use === Use.House && t.wet > 0)) && isWet(terrain, p) ? WET : height(); // docks stand in the water
      }
      if (!lean || !near) continue;
      // Tilt by the slope across the part's own length and depth.
      const m = b.matrix, o = i * 16;
      p[0] = t.pos[0] + dx; p[1] = t.pos[1] + dy;
      const slope = (ux: number, uz: number) => {
        const len = Math.max(half, Math.hypot(ux, uz)), n = Math.hypot(ux, uz) || 1, x0 = p[0], y0 = p[1], hx = (ux / n) * len * 0.5, hy = (-uz / n) * len * 0.5;
        p[0] = x0 + hx; p[1] = y0 + hy; const a = height();
        p[0] = x0 - hx; p[1] = y0 - hy; const c = height();
        p[0] = x0; p[1] = y0;
        return ((a - c) / len) * n;
      };
      m[o + 1] = slope(m[o], m[o + 2]);
      m[o + 9] = slope(m[o + 8], m[o + 10]);
    }
  }
  t.unseated = t.box.some((b) => b[0] <= b[2]);
  t.ready = true;
  t.seated = 0;
  return true;
}

/** Decides how much of each town to draw, from its size on screen, within the budget. */
function choose(): { batches: Batch[]; show: Show }[] {
  const { camera, quality } = ctx, s = ctx.space.propScale;
  frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const seen: TownState[] = [];
  for (const t of towns) {
    ctx.space.toScene(t.pos, t.elevFt, at);
    ball.set(at, (t.reach * s) / FEET_PER_MILE + camera.position.distanceTo(at) * 0.12);
    t.show = null;
    t.inView = t.px > 3.5 && // smaller than this a town is a loose speck, and its name says enough
      frustum.intersectsSphere(ball);
    if (t.inView && t.batches && t.ready) seen.push(t);
  }
  const wants = (t: TownState, thin: number) => {
    // One house for every patch of screen a few pixels across, so a small town is a few swollen houses.
    const houses = Math.min(t.houses, Math.max(14, t.px * t.px * 0.16 * thin));
    return { houses: t.houses ? houses / t.houses : 0, walls: t.px * thin > 11 ? 1 : t.px * Math.sqrt(thin) > 3.5 ? FLOOR : 0, fields: s < 5 && t.px > 22 ? Math.min(1, (t.px * t.px * (quality.tier === 'low' ? 0.12 : 0.25) * thin) / Math.max(1, t.fields)) : 0 };
  };
  const total = (thin: number) => seen.reduce((n, t) => { const w = wants(t, thin); return n + w.houses * t.houses + (w.walls === 1 ? t.others : w.walls ? t.floors : 0) + w.fields * t.fields; }, 0);
  let thin = 1;
  for (let i = 0; i < 6 && total(thin) > BUDGET[quality.tier]; i++) thin *= Math.min(0.85, BUDGET[quality.tier] / total(thin));
  return seen.map((t) => {
    const w = wants(t, thin), step = (v: number) => (v >= 1 ? 1 : v <= 0 ? 0 : Math.min(1, 1.22 ** Math.ceil(Math.log(v) / Math.log(1.22))));
    t.show = { slot: t.slot, houses: step(w.houses), walls: w.walls, fields: step(w.fields) };
    return { batches: t.batches!, show: t.show };
  });
}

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
        place, slot: towns.length, R, reach: R * 1.6, pos: place.pos, elevFt: place.elevFt, clear, fixed: !!mine || isDrawn(place), draft: null, batches: null, houses: 0, others: 0, floors: 0, fields: 0,
        known: false, stale: true, unseated: true, seated: 0, part: 0, ready: false, inView: false, wetness: 0, wet: 0, box: every(ALL), job: every(ALL), grown: 0, px: 0, show: null,
      });
    }
    pool = new Pool(c, c.style, towns.length);
    stop = c.terrain.onRefine((x0, y0, x1, y1) => {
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
        });
      }
    });
    // The ground may have come in before this layer was ready to hear of it.
    for (const t of towns) if (c.terrain.elevFt(t.place.pos) !== 0) t.known = true;
  },
  update(f) {
    const { camera, space, renderer, quality } = ctx, s = space.propScale;
    const k = renderer.domElement.clientHeight / 2 / Math.tan((55 / 2) * (Math.PI / 180));
    let next: TownState | undefined, rank = 0;
    for (const t of towns) {
      space.toScene(t.pos, t.elevFt, at);
      const away = Math.max(1e-3, at.distanceTo(camera.position));
      t.px = (((t.R * s) / FEET_PER_MILE) / away) * k;
      if (t.known && (t.stale || t.unseated) && urgency(t) > rank) { rank = urgency(t); next = t; }
      if (t.show && t.grown < 1) t.grown = Math.min(1, t.grown + f.dt / 1.1);
      const o = t.slot * 8, d = pool.data, share = t.show?.houses || 1, grow = 1 - (1 - t.grown) ** 3;
      d[o] = at.x - camera.position.x; d[o + 1] = at.z - camera.position.z; d[o + 2] = s; d[o + 3] = camera.position.y;
      d[o + 4] = Math.min(9, 1 / Math.sqrt(share)); d[o + 5] = Math.min(2.6, share ** -0.25); d[o + 6] = grow;
    }
    // Lay out and seat towns a few milliseconds at a time, the largest on screen first.
    const until = performance.now() + Math.max(SLICE_MS[quality.tier], f.dt * 200);
    let changed = false;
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
      for (const t of towns) if (t.known && (t.stale || t.unseated) && urgency(t) > rank) { rank = urgency(t); next = t; }
    }
    checkAt -= f.dt;
    if (checkAt <= 0) {
      checkAt = 0.2;
      const shows = choose(), sign = shows.map(({ show: w }) => `${w.slot},${w.houses.toFixed(3)},${w.walls},${w.fields.toFixed(2)}`).join(';');
      if (changed || dirty || sign !== filled) { pool.fill(shows); filled = sign; dirty = false; }
    } else if (changed) dirty = true;
    pool.flush();
  },
  restyle(style) {
    pool.restyle(style);
    for (const t of towns) if (t.batches) colour(t.batches, style);
    dirty = true;
  },
  dispose() { stop?.(); pool.dispose(); towns = []; filled = ''; },
};
let dirty = true;
export default settlements;
