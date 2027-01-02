// Merchants' trains, farm carts and riders on the roads, at their true size and pace. stretches.ts says who goes where, rounds.ts
// where each one is at this moment, and teams.ts what it looks like.
import { BufferAttribute, Vector2, BufferGeometry, Color, Vector3, type Material } from 'three/webgpu';
import { abs, attribute, clamp, cos, max, sign, sin, tan, vec3 } from 'three/tsl';
import { FEET_PER_MILE, type Ctx, type Layer, type Placing, type XY } from '../../contracts';
import { standingFt } from '../../core/ground';
import { forget, wake } from '../../core/motion';
import { instance, Instances, turned, warm, type F, type V3 } from '../../core/shader';
import { LIGHT, dotFt, dyed, ease, Lanterns, lightOf, nightNow, own, spreadOf } from './light';
import type { Passage } from './ferries';
import { Afoot } from './afoot';
import { Meeting } from './giveway';
import { chance, gone, SORTS, type How, type Party, type Stand, type Way } from './rounds';
import { PACES, Timetable, type Spot, type Trip } from './timetable';
import { wayfarers } from './stretches';
import { LAMP, LONG, TEAMS, WHEEL, cartOr, isFlock, riderOf, type Team } from './rigs';
import { INK, INKS } from './inks';
import type { teamsOf } from './teams';
import type { Cloth } from '../../people/dyes';

type Forms = ReturnType<typeof teamsOf>;
const FT = 1 / FEET_PER_MILE;
/** Pixels at which a team begins to show. At twice that it is all there. */
const SEEN = 2;
/** The simple form stands in once about this many feet are less than a pixel. */
const FINE = 0.45;
const MOST = 260, ALL = 900;
/** Bridges, and the road lines seen from high up, are drawn a little above the ground and nearer the eye (roads/bridges.ts,
 *  water/ribbons.ts). On those, these do slightly more, to stay above them. Shares of the distance. */
const PULL = 0.022, LIFT = 0.003;
/** Miles above the ground between which that comes in for all, just before the road lines do: see roads/index.ts. */
const HIGH = [0.9, 1.3] as const;
/** Nearer than this, in miles, they lean with the ground to both sides too. */
const LEAN = 0.3;
/** Seconds for what arrives late to come in. */
const COME = 0.35;
/** How far a leg swings either way, and how high it lifts on the way forward. */
const SWING = 0.27, STEP = 0.3;

/** All legs and wheels go by one angle, that of a wagon's wheel: see `Move` in teams.ts. */
const moved = (p: V3): V3 => {
  const move = attribute<'vec3'>('aMove', 'vec3'), turn = own().z, stride = turn.mul(3).mul(abs(move.z) as F) as F, down = max(0, move.y.sub(p.y)) as F;
  const swing = tan(sin(stride).mul(sign(move.z) as F).mul(SWING)), share = clamp(down.div(move.y.max(0.1)), 0, 1);
  const leg = vec3(p.x.add(swing.mul(down)), p.y.add(max(0, cos(stride).mul(sign(move.z) as F)).mul(STEP).mul(share)), p.z);
  const a = turn.mul(WHEEL).div(move.z.max(0.1)).negate(), x = p.x.sub(move.y), y = p.y.sub(move.z);
  // A rider's back: see seated.ts.
  const sway = sin(turn.mul(6)), body = vec3(p.x.add(move.y.mul(sway)), p.y.add(move.z.mul(sway)), p.z);
  const wheel = vec3(move.y.add(x.mul(cos(a))).sub(y.mul(sin(a))), move.z.add(x.mul(sin(a))).add(y.mul(cos(a))), p.z);
  return move.x.lessThan(0.5).select(p, move.x.lessThan(1.5).select(leg, move.x.lessThan(2.5).select(wheel, body))) as V3;
};
const placing: Placing = (p) => {
  const { axes, at } = instance(), o = own();
  return { fromEye: at.add(turned(axes, moved(p))), axes, seed: o.x, tint: attribute<'vec3'>('aDye', 'vec3').mul(attribute<'float'>('aBand', 'float')).mul(o.w) };
};

interface Crowd { meshes: [Instances, Instances]; forms: Forms; /** Wears dyes of the cloth. */ inked: boolean; ready: boolean; come: number }
/** All parties on one round, by how far round they are, and when that came to be known. */
interface Group { round: Way; parties: Party[]; long: number; come: number }
/** All that goes on one road. `runs` are pieces of it, each in the circle that holds it, to find what is near. */
interface Road { groups: Group[]; tables: { t: Timetable; n: number; come: number }[]; runs: { s: number; x: number; y: number; r: number }[]; length: number }
let ctx: Ctx, roads = new Map<string, Road>(), tables = 0, afoot: Afoot | undefined, crowds = new Map<Team, Crowd>(), lamps: Lanterns | undefined, mat: Material, worker: Worker | null = null, making: ReturnType<typeof wayfarers> | null = null, // what wakes it is plan()
  now = 0;
const size = new Vector2(), a = {} as Stand, b = {} as Stand, c = {} as Stand, m = {} as Stand, spot = {} as Spot, spot2 = {} as Spot, ahead3 = new Vector3(), at = { x: 0, y: 0, z: 0 }, counts = new Map<Instances, number>();

const onShow = () => { if (!document.hidden) now = Date.now() / 1000; };
const white = () => `#${new Color(1, 1, 1).getHexString()}`;
const material = () => ctx.style.material('wall', { tint: white(), place: placing });
/** Bright paints are those of the style's cloth, which comes a moment later. */
let cloth: Cloth | undefined;
const clothOf = async (style: string) => (await import('../../people/crowd')).clothOf(style), paint = (code: number) => (code >= INK ? cloth?.[INKS[code - INK]] : undefined);
const made = (mesh: Instances) => warm(mesh, ctx, () => !!mesh.parent);
function add(mesh: Instances) { mesh.frustumCulled = false; mesh.visible = false; ctx.scene.add(mesh); return mesh; }
/** Colours everything anew: for another style, or once its cloth is there. */
function redye() { for (const { meshes, forms } of crowds.values()) meshes.forEach((mesh, i) => mesh.geometry.setAttribute('aDye', new BufferAttribute(dyed(forms[i], ctx.style, paint), 3))); }
/** Until the cloth of this style is there, painted wagons stay out of sight. */
function dress(tries = 0) {
  const { id } = ctx.style, mine = lamps, wanted = () => ctx.style.id === id && lamps === mine;
  cloth = undefined;
  clothOf(id).then((c) => { if (wanted()) { cloth = c; redye(); } }, () => { if (tries < 4) setTimeout(() => { if (wanted()) dress(tries + 1); }, 2000 * 2 ** tries); });
}
function launch({ kind, forms }: { kind: Team; forms: Forms }) {
  const meshes = forms.map((cut) => {
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(cut.at, 3)).setAttribute('normal', new BufferAttribute(cut.normal, 3)).setAttribute('aBand', new BufferAttribute(cut.shade, 1)), mesh = new Instances(g, mat, MOST, { aOwn: 4 });
    mesh.geometry.setAttribute('aMove', new BufferAttribute(cut.move, 3)); mesh.geometry.setAttribute('aDye', new BufferAttribute(dyed(cut, ctx.style, paint), 3));
    return add(mesh);
  }) as Crowd['meshes'], crowd: Crowd = { meshes, forms, inked: forms[0].dye.some((d) => d >= INK), ready: false, come: 0 };
  crowds.set(kind, crowd);
  void Promise.all(meshes.map(made)).then(() => { crowd.ready = true; });
}
/** Miles of road in a run, and between two looks at where it goes. */
const RUN = 8, LOOK = 0.5;
function roadOf(course: Way['road']): Road {
  let road = roads.get(course.line.id);
  if (road) return road;
  road = { groups: [], tables: [], runs: [], length: course.length };
  for (let s = 0; s < course.length; s += RUN) {
    const at = Array.from({ length: RUN / LOOK + 1 }, (_, i) => course.place(Math.min(course.length, s + i * LOOK))), mid = at[at.length >> 1];
    road.runs.push({ s, x: mid.x, y: mid.y, r: at.reduce((n, p) => Math.max(n, Math.hypot(p.x - mid.x, p.y - mid.y)), 0) + LOOK });
  }
  roads.set(course.line.id, road);
  return road;
}
function plan(until: number): boolean {
  while (making && performance.now() < until) {
    const { value, done } = making.next();
    if (done) making = null;
    else if (value instanceof Timetable) roadOf(value.office.road).tables.push({ t: value, n: tables++, come: 0 });
    else if (value?.length) roadOf(value[0].round.road).groups.push({ round: value[0].round, parties: [...value].sort((p, q) => p.phase - q.phase), long: value.reduce((n, p) => Math.max(n, p.long), 0), come: 0 });
  }
  return !!making;
}
/** Calls `each` for the parties that may be between two places on the road. */
function among({ round, parties, long }: Group, from: number, to: number, each: (p: Party) => void) {
  const { length } = round, way = round.to - round.from, slack = long * FT + 0.1, lo = from - round.from, hi = to - round.from;
  if (hi < -slack || lo > way + slack) return;
  // A ferry's few riders, and short rounds, are all looked at.
  if (round.gone || (hi - lo + 2 * slack) * 2 > length * 0.9) { parties.forEach(each); return; }
  const base = gone({ ...parties[0], phase: 0 }, now), turn = length / 2 - way;
  // On the way out and on the way home. Near either end the two meet, and nobody is to be met twice.
  const out = [lo - 0.1, hi + slack], back = [Math.max(2 * way + turn - hi - 0.1, out[1]), Math.min(2 * way + turn - lo + slack, out[0] + length)];
  for (const [a, b] of [out, back]) {
    if (b <= a) continue;
    const first = ((((a - base) / length) % 1) + 1) % 1, span = (b - a) / length, n = parties.length;
    let l = 0, h = n;
    while (l < h) { const m = (l + h) >> 1; if (parties[m].phase % 1 < first) l = m + 1; else h = m; }
    for (let k = 0; k < n; k++) { const p = parties[(l + k) % n]; if ((((p.phase % 1) - first + 1) % 1) > span) break; each(p); }
  }
}
function write(mesh: Instances, m: readonly number[], own: readonly number[]) {
  const n = counts.get(mesh) ?? 0;
  if (n >= mesh.most) return;
  mesh.matrices.set(m, n * 16); mesh.extra.aOwn.set(own, n * 4);
  counts.set(mesh, n + 1);
}

/** A cart of a timetable, as something that goes along: its middle is at 0. */
let table: Timetable, way: Trip;
const along = { at: (d: number, aside: number, out: Stand, how?: How) => { const q = table.at(way, -d * FEET_PER_MILE, aside, spot2, how); out.x = q.x; out.y = q.y; out.s = q.s; return out; }, middle: (d: number, out: Stand) => along.at(d, 0, out) };
const rolling = (t: Timetable, trip: Trip) => { table = t; way = trip; return along; };

/** Who is near on one road at this moment, and how far each has given way. */
const meeting = new Meeting(), met: { party?: Party; d: number; come: number; e?: Road['tables'][number]; trip: Trip; how: How }[] = [], lean: How = { time: 0, by: 0, rate: 0 };
let many = 0;
const note = (how: How, d: number, come: number, party?: Party, e?: Road['tables'][number], trip?: Trip) => { const o = (met[many++] ??= { trip: {} } as (typeof met)[number]); o.how = how; o.d = d; o.come = come; o.party = party; o.e = e; if (trip) Object.assign(o.trip, trip); };

const layer: Layer = {
  name: 'wayfarers',
  init(given) {
    ctx = given;
    now = Date.now() / 1000;
    mat = material();
    afoot = new Afoot(ctx);
    lamps = new Lanterns(ctx.style, ALL);
    dress();
    for (const mesh of lamps.meshes) void made(add(mesh));
    document.addEventListener('visibilitychange', onShow);
    making = wayfarers(ctx.world, ctx.terrain);
    wake(plan);
    const mine = lamps, onPage = () => { void import('./teams').then((m) => { for (const kind of TEAMS) if (!crowds.has(kind) && lamps === mine) launch({ kind, forms: m.teamsOf(kind) }); }); };
    void import('./teams.worker?worker&inline').then(({ default: TeamWorker }) => {
      if (lamps !== mine) return;
      worker = new TeamWorker();
      worker.onmessage = ({ data }: MessageEvent<{ kind: Team; forms: Forms } | null>) => { if (data) launch(data); else { worker?.terminate(); worker = null; } };
      worker.onerror = () => { worker?.terminate(); worker = null; onPage(); };
    }).catch(onPage);
  },
  update({ dt, altitudeMiles }) {
    now += dt;
    counts.clear(); lamps!.begin();
    const { camera, renderer, space, terrain } = ctx, eye = camera.position, pixels = (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(size).y) / 2;
    const [ex, ey] = space.toWorld(eye.x, eye.z), look = camera.getWorldDirection(ahead3), lap = ctx.world.meta.xMax - ctx.world.meta.xMin, night = nightNow(ctx.style), dot = dotFt(size.y, pixels), off = (x: number) => x - ex - Math.round((x - ex) / lap) * lap;
    for (const o of crowds.values()) if (o.ready) o.come = Math.min(1, o.come + dt / COME);
    const high = ease((altitudeMiles - HIGH[0]) / (HIGH[1] - HIGH[0]));
    const reachOf = (team: Team) => (LONG[team] * pixels * FT) / SEEN, most = Math.max(reachOf('wagon'), night > 0 ? LIGHT.far : 0);
    const draw = (round: Pick<Way, 'middle' | 'at' | 'onBoards'>, sort: Team, seed: number, s: number, aside: number, rolled: number, come: number, how: How, mph: number) => {
      const team = sort === 'rider' ? riderOf(seed) : sort, lamp = LAMP[team];
      const crowd = crowds.get(team);
      if (!crowd?.ready || (!cloth && crowd.inked)) return;
      const p = round.at(s, aside, a, how), at0: XY = [p.x, p.y];
      // Over a bridge all go by what lies under the middle of the road, so that nobody hangs over its edge.
      const mid = round.middle(s, m), boards = round.onBoards?.(s), aboard = boards?.much ?? 0, deck = standingFt(terrain, [mid.x, mid.y]), over = Math.min(1, Math.max(0, (deck - Math.max(0, terrain.elevFt([mid.x, mid.y]))) / 8)), feet = over ? (d: number) => { const q = round.middle(s + d * FT, c); return standingFt(terrain, [q.x, q.y]); } : aboard > 0 ? () => ft : null;
      const on = aboard > 0 ? (round as Passage).ferry.land.c : undefined, ground = over ? deck : terrain.elevFt(at0), ft = on ? ground + Math.max(0, on.river.waterFt(on.downstream) + boards!.ft - ground) * aboard : ground;
      space.toScene([p.x, p.y], ft, at);
      const x = at.x - eye.x, y = at.y - eye.y, z = at.z - eye.z, far = Math.hypot(x, y, z), here = Math.min(crowd.come, come), grown = here * ease(reachOf(team) / far - 1), spread = here * night * spreadOf(far, dot);
      if ((grown <= 0.01 && spread <= 0.01) || x * look.x + y * look.y + z * look.z < -LONG[team] * FT) return; // too far, or behind the eye
      // Its front is where the whole of it will be in a moment, so it turns as it gives way.
      const half = LONG[team] * 0.32, soon = (half * 3600) / (mph * FEET_PER_MILE), tip = (k: number) => { lean.time = how.time; lean.by = Math.min(1, Math.max(0, how.by + how.rate * soon * k)); return lean; };
      const f = round.at(s + half * FT, aside, b, tip(1)), r = round.at(s - half * FT, aside, c, tip(-1)), run = Math.hypot(f.x - r.x, f.y - r.y) || 1, cx = (f.x - r.x) / run, cy = (f.y - r.y) / run;
      const fore = feet ? feet(half) : terrain.elevFt([f.x, f.y]), rear = feet ? feet(-half) : terrain.elevFt([r.x, r.y]), pitch = (fore - rear) / (2 * half), sit = ((fore + rear) / 2 + ft) / 2 - ft; // half way between the middle and both ends, so neither floats much
      const roll = far < LEAN && !over && !aboard ? (terrain.elevFt([p.x - cy * 3 * FT, p.y + cx * 3 * FT]) - terrain.elevFt([p.x + cy * 3 * FT, p.y - cx * 3 * FT])) / 6 : 0;
      const ahead = [cx, pitch, -cy], up = [-pitch * cx + roll * cy, 1, pitch * cy + roll * cx], side = [cy, -roll, cx], Y = y + sit * FT;
      const turn = ((rolled * FEET_PER_MILE) / WHEEL + seed * 40) % (12 * Math.PI), extra = [seed, 1, turn, 0.82 + 0.34 * ((seed * 7.7) % 1)];
      const above = Math.max(over, high, aboard), near = 1 - PULL * above, rise = LIFT * above * far;
      const put = (size: number) => { const k = size * near; return [...ahead.map((v) => v * k), 0, ...up.map((v) => v * k), 0, ...side.map((v) => v * k), 0, x * near, (Y + rise) * near, z * near, 1]; };
      if (grown > 0.01) write(crowd.meshes[far > FINE * (0.75 + seed / 2) * pixels * FT ? 1 : 0], put(FT * grown), extra);
      if (!lamp) return;
      const light = lightOf(grown, night, spread), [X, H, Z] = lamp, hook = (i: number) => (ahead[i] * X + up[i] * H + side[i] * Z) * FT;
      lamps!.hang([(x + hook(0)) * near, (Y + rise + hook(1)) * near, (z + hook(2)) * near], cx, -cy, 0.09 * Math.sin(turn * 6 + 1), grown > 0.01 ? FT * grown * near : 0, night > 0.01 && light > 0.01 ? FT * light * near : 0, extra);
    };
    afoot!.begin(dt);
    const walk = afoot!.reach;
    if (altitudeMiles < most + 4) for (const { groups, tables, runs, length } of roads.values()) {
      let from = Infinity, to = -Infinity, near = Infinity;
      for (const r of runs) { const far = Math.hypot(off(r.x), r.y - ey) - r.r; if (far < most) { from = Math.min(from, r.s); to = Math.max(to, r.s + RUN); } near = Math.min(near, far); }
      if (to < from) continue;
      meeting.clear(now); many = 0;
      for (const g of groups) {
        g.come = Math.min(1, g.come + dt / COME);
        among(g, from, to, (party) => {
          const { round, long } = party, d = gone(party, now), mid = round.at(d - (long / 2) * FT, 0, a);
          if (Math.hypot(off(mid.x), mid.y - ey) > most + long * FT) return;
          note(meeting.party(party, d), d, g.come, party);
          if (party.foot && Math.hypot(off(mid.x), mid.y - ey) < walk + long * FT) afoot!.follow(party, d, PULL, LIFT, (x, y) => Math.hypot(off(x), y - ey) < walk);
        });
      }
      for (const e of tables) {
        const { t } = e, { office } = t, carts = office.pace === PACES.carts, lo = office.way > 0 ? office.gate : office.gate - office.room;
        e.come = Math.min(1, e.come + dt / COME);
        if (lo > to || lo + office.room < from || (!carts && near > walk)) continue;
        // The piece of road within reach, looked for more closely: those on foot show only from near by.
        const reach = carts ? most : walk;
        let s0 = Infinity, s1 = -Infinity;
        for (let s = Math.max(lo, from, 0); ; s = Math.min(s + Math.max(LOOK / 2, reach / 8), lo + office.room, to, length)) {
          const q = office.road.place(s);
          if (Math.hypot(off(q.x), q.y - ey) < reach + LOOK / 2) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); }
          if (s >= Math.min(lo + office.room, to, length)) break;
        }
        if (s1 < s0) continue;
        t.visit(now, s0 - LOOK / 2, s1 + LOOK / 2, 60, (trip) => {
          const q = t.at(trip, 0, 0, spot), far = Math.hypot(off(q.x), q.y - ey);
          if (far > reach) return;
          note(meeting.trip(t, trip), far, e.come, undefined, e, trip);
        });
      }
      meeting.settle();
      for (let i = 0; i < many; i++) {
        const { party, d, come, e, trip, how } = met[i];
        if (party) {
          const { round, members, long, sort } = party;
          for (const { team, behind, aside, seed } of members) { const s = d - behind * FT; draw(round, team, seed, s, aside, round.walked ? round.walked(d - (long / 2) * FT) + (long / 2 - behind) * FT : s, come, how, SORTS[sort].mph); }
          continue;
        }
        const { t, n } = e!, { office } = t;
        if (office.pace === PACES.carts) {
          const team = cartOr(trip, office);
          t.at(trip, 0, 0, spot);
          draw(rolling(t, trip), team, chance(trip.slot + trip.turn * 131, office.seed), 0, 0, spot.walked * FT, isFlock(team) ? come * afoot!.day : come, how, PACES.carts.mph);
        }
        if (d < walk) afoot!.show(t, n, trip, how);
      }
    }
    afoot!.end();
    for (const { meshes } of crowds.values()) for (const mesh of meshes) mesh.show(counts.get(mesh) ?? 0);
    lamps!.end();
  },
  restyle(style) {
    afoot!.restyle(style);
    const old = mat;
    mat = material(); lamps!.restyle(style);
    for (const { meshes } of crowds.values()) for (const mesh of meshes) mesh.material = mat;
    dress();
    redye();
    for (const mesh of [...lamps!.meshes, ...[...crowds.values()].flatMap((o) => o.meshes)]) void made(mesh);
    old.dispose();
  },
  dispose() {
    forget(plan); making = null; document.removeEventListener('visibilitychange', onShow); worker?.terminate(); worker = null;
    for (const mesh of [...crowds.values()].flatMap((o) => o.meshes)) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    lamps?.dispose(); (mat as Material | undefined)?.dispose();
    crowds = new Map(); roads = new Map(); tables = 0; lamps = undefined; afoot?.dispose(); afoot = undefined;
  },
};
export default layer;
