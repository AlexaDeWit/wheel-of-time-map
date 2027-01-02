// People in the streets, near enough to be seen: who.ts says who they are and how many, rounds.ts where each one walks,
// and src/people what they look like. Where somebody is follows from the clock, and who they are from where they live, so
// nothing is kept of a street that is out of sight. docs/FIGURES.md
import { Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type StylePack } from '../../contracts';
import { standingFt } from '../../core/ground';
import { warmth } from '../../core/shader';
import type { Crowd, Person } from '../../people/crowd';
import { shown } from '../../people/room';
import type { Folk, Look } from '../../people/format';
import type { MoveName } from '../../people/moves';
import { dressed, type Dressed } from '../../people/dresser';
import { CAMPS, circlesOf } from '../settlements/camps';
import { allStreets, type Streets } from '../settlements/footprint';
import { hashText } from '../settlements/random';
import { story } from '../../story/date';
import type { When } from '../../story/when';
import { gatheringsAt } from './gatherings';
import { acting, atDoor, atStall, atWell, dancing, guest, held, isGuest, lookingOn, onBench, onGuard, peopled, standOf, stretchSteps, type Does, type Loop, type Stand, type Walker } from './rounds';
import { CAMPED, CROWD, SHOWS, THRONG, folkOf, fullness, handsFor, heldAt, MAIN, meets, outAt, sizeOf, type Held, type Size } from './who';
import { ACTS, Guard } from '../settlements/acts';

/** Of all in view at once. Over it, people show only from nearer by. */
const MOST = { low: 250, mid: 600, high: 1500 } as const;
/** Milliseconds a frame for putting people in new stretches, seconds between two looks round, and seconds in which they come. */
const SLICE = 1.5, ROUND = 0.25, COME = 0.6;
/** Heights of the ground read again in a frame. */
const READS = 600;
/** Side of a cell, in feet. */
const CELL = 800;
/** The tallest of them, and the most that a stretch reaches from its middle. */
const TALL = 6.3, REACH = 420;

/** People that come and go together: those of a stretch, or at the doors of a cell. */
interface Group { town: Town; /** Feet that they stand above the land, on paving. */ up: number; x: number; z: number; make(): Walker[]; folk: Walker[]; people: (Person | null)[]; /** The share of them that was out when it was made. */ out: number; here: number; live: boolean; /** Was it in front of the camera, and so drawn? */ seen: boolean }
interface Town { on: Streets; dress: string; /** The date it is peopled for. */ now: When; /** Which gatherings are on, to see when that changes. */ met: string; /** Who holds it, if somebody does. */ held?: Held; size: Size; /** Their miles from the scene's middle, in this frame. */ x: number; z: number; plan: Plan | null; /** The plan as it is being made. */ making: ReturnType<typeof planOf> | null }

/** What is only loaded once somebody comes near a street. */
type Kit = typeof import('./wardrobe');
let ctx: Ctx, kit: Kit | null = null, asked = false, crowd: Crowd | null = null, gone = true;
/** What was sewn, by people, and which of them can be drawn. */
let sewn = new Map<string, Dressed>(), wanted = new Set<string>(), ready = new Set<string>();
let towns = new Map<Streets, Town>(), live = new Set<Group>(), queue: Group[] = [], now = 0, wait = 0, grounds = 0, reads = 0, counted = false, stop: (() => void) | undefined;
const ahead = new Vector3(), stand: Stand = { x: 0, z: 0, yaw: 0, a: 0, b: 0, k: 0 }, mid = { x: 0, y: 0, z: 0 };

const onShow = () => { if (!document.hidden) now = Date.now() / 1000; };
const outNow = (): number => { const to = ctx.style.uniforms.uWheelDir?.value as { y: number } | undefined; return to ? outAt(to.y) : 1; };

// ---------- Their clothes ----------
function load() {
  if (asked) return;
  asked = true;
  const mine = ctx;
  void import('./wardrobe').then((m) => { if (!gone && ctx === mine) kit = m; });
}
function sew(folk: string) {
  const mine = ctx;
  void dressed(folk).then((d) => { if (gone || ctx !== mine) return; sewn.set(folk, d); void open(ctx.style); });
}
/** Hands the crowd what it has not had yet. Nobody appears before their shaders are there. */
async function open(style: StylePack) {
  const bones = sewn.values().next().value?.bones;
  if (!bones || !kit) return;
  if (!crowd) {
    const cloth = await kit.clothOf(style.id);
    if (gone || ctx.style !== style) return;
    crowd ??= new kit.Crowd(ctx, style, cloth, bones);
  }
  const mine = crowd;
  for (const [id, { models }] of sewn) if (!ready.has(id)) void Promise.all(models.map((m) => mine.model(m))).then(() => { if (crowd === mine) ready.add(id); });
}

// ---------- Who is where ----------
const metAt = (on: Streets): string => gatheringsAt(on.place.id, story.now).map((g) => `${g.x} ${g.z} ${g.from}`).join();
function townOf(on: Streets): Town | null {
  const dress = folkOf(on.place, story.now);
  return dress ? { on, dress, now: story.now, met: metAt(on), held: heldAt(on.place.id, story.now), size: sizeOf(on.place), x: 0, z: 0, plan: null, making: null } : null;
}
/** How high the stones of a street stand out of the ground, in feet: see standing() in kits/streets/street.ts. */
const STONES = 0.15;
/** What makes a group: a stretch of street, a door, a stall, a bench, a well, a fire, somebody on guard, a gathering, a row of onlookers or a ring of dancers. A cell holds numbers that say which, and the
 *  groups themselves from when somebody comes near: a great city has tens of thousands. */
type Cells = Map<string, number[] | Group[]>;
const SORTS = 10;
interface Plan { cells: Cells; group(which: number): Group }
const isGroups = (c: number[] | Group[]): c is Group[] => typeof c[0] === 'object';
function groupsAt({ cells, group }: Plan, key: string): Group[] {
  const c = cells.get(key);
  if (!c || isGroups(c)) return c ?? [];
  const made = c.map(group);
  cells.set(key, made);
  return made;
}
/** Sorts a town's people into cells, some at a time. */
function* planOf(t: Town): Generator<void, Plan> {
  const cells = new Map<string, number[]>(), { walkable } = t.on, { ways, stony, doors, stalls, benches, wells, posts, crowds, dances } = walkable.walk, seed = hashText(t.on.place.id), few = fullness(t.on.place) * (t.held?.full ?? 1), much = t.on.place.id in CAMPS ? { main: CAMPED, lane: CAMPED, door: 0 } : t.on.place.id in SHOWS ? THRONG : CROWD[t.size], solid = (x: number, z: number, room: number) => walkable.solid(x, z, room);
  let n = 0;
  const put = (x: number, z: number, which: number) => { const key = `${Math.floor(x / CELL)}/${Math.floor(z / CELL)}`, c = cells.get(key); if (c) c.push(which); else cells.set(key, [which]); return ++n % 500 === 0; };
  const streets = yield* stretchSteps(ways, seed, stony), fires = ways.length ? circlesOf(t.on.place.id) : [];
  for (const [k, s] of streets.entries()) if (put(s.x, s.z, k * SORTS)) yield;
  if (much.door) for (let i = 0; i < doors.length; i += 3) if (put(doors[i], doors[i + 1], i * SORTS + 1)) yield;
  if (stalls) for (let i = 0; i < stalls.length; i += 5) if (put(stalls[i], stalls[i + 1], i * SORTS + 2)) yield;
  if (benches) for (let i = 0; i < benches.length; i += 4) if (put(benches[i], benches[i + 1], i * SORTS + 3)) yield;
  if (wells) for (let i = 0; i < wells.length; i += 5) if (put(wells[i + 1], wells[i + 2], i * SORTS + 9)) yield;
  if (crowds) for (let i = 0; i < crowds.length; i += 5) if (put(crowds[i], crowds[i + 1], i * SORTS + 7)) yield;
  if (posts) for (let i = 0; i < posts.length; i += 4) if (isGuest(posts[i]) || t.held && (posts[i] === Guard.Soldier || posts[i] === Guard.Suldam || posts[i] >= Guard.Act)) put(posts[i + 1], posts[i + 2], i * SORTS + 5);
  if (dances) for (let i = 0; i < dances.length; i += 2) put(dances[i], dances[i + 1], i * SORTS + 8);
  fires.forEach(({ fire: [x, z] }, k) => put(x, z, k * SORTS + 4));
  const met = gatheringsAt(t.on.place.id, t.now);
  met.forEach(({ x, z }, k) => put(x, z, k * SORTS + 6));
  const make = (x: number, z: number, all: () => Walker[], up = 0): Group => ({ town: t, up, x, z, make: t.held ? () => held(all(), t.held!) : all, folk: [], people: [], out: 0, here: 0, live: false, seen: false });
  return { cells, group(which) {
    const i = Math.floor(which / SORTS);
    switch (which % SORTS) {
      case 0: { const s = streets[i]; return make(s.x, s.z, () => peopled(s, few * (s.width >= MAIN ? much.main * Math.min(2.2, Math.max(1, s.width / 45)) : much.lane), solid), s.stony ? STONES : 0); }
      case 1: { const [x, z, turn] = doors.subarray(i, i + 3); return make(x, z, () => atDoor(x, z, turn, (seed + i * 7919) >>> 0, much.door, solid)); }
      case 2: { const [x, z, turn, up, deep] = stalls!.subarray(i, i + 5); return make(x, z, () => atStall(x, z, turn, deep, (seed + i * 6271) >>> 0, solid), up); }
      case 3: { const [x, z, turn, up] = benches!.subarray(i, i + 4); return make(x, z, () => onBench(x, z, turn, (seed + i * 5443) >>> 0), up); }
      case 5: { const [kind, x, z, yaw] = posts!.subarray(i, i + 4), act = ACTS[kind - Guard.Act]; if (isGuest(kind)) { const { walker, up } = guest(kind, x, z, yaw, (seed + i * 4801) % 1e6, t.dress); return make(x, z, () => [walker], up); } if (act) return make(x, z, () => [acting(x, z, yaw, (seed + i * 4801) % 1e6, act)], act.up); return make(x, z, () => [onGuard(x, z, yaw, (seed + i * 4801) % 1e6, [t.held!.folk, kind === Guard.Suldam ? 'suldam' : 'soldier'])]); }
      case 6: { const g = met[i]; return make(g.x, g.z, () => g.make(solid, seed + i * 3313)); }
      case 7: { const [x, z, turn, up, long] = crowds!.subarray(i, i + 5); return make(x, z, () => lookingOn(x, z, turn, long, (seed + i * 3571) >>> 0), up); }
      case 8: { const [x, z] = dances!.subarray(i, i + 2); return make(x, z, () => dancing(x, z, (seed + i * 2957) >>> 0, solid), STONES); }
      case 9: { const [sort, x, z, turn, up] = wells!.subarray(i, i + 5); return make(x, z, () => atWell(sort, x, z, turn, (seed + i * 7247) >>> 0, solid), up); }
      default: { const [x, z] = fires[i].fire; return make(x, z, () => dancing(x, z, seed + i, solid)); }
    }
  } };
}
const closets = new Map<string, { look: Look; moves: readonly MoveName[]; to: number }[]>();
const SUITS: Record<Does, readonly MoveName[]> = { walk: ['walk', 'carry', 'shoulder', 'staff'], stand: ['stand', 'guard', 'squat'], talk: ['talk'], listen: ['listen', 'stand'], work: ['hoe'], dance: ['dance'], pipe: ['pipe'], sell: ['talk', 'listen', 'stand'], shop: ['stand', 'listen'], sit: ['sit'], guard: ['guard'], juggle: ['juggle'], balance: ['balance'], prop: ['prop'], teeter: ['teeter'], draw: ['draw'], squat: ['squat'], wash: ['wash'], crank: ['crank'] };
/** Of what weight a look is at least, for somebody to sell things in it: lords and officers are rarer. And the feet from the ground to a bench. */
const PLAIN = 1, BENCH = 1.6;
/** Somebody of another people, in a look of theirs. A soldier walks with the spear in hand. */
function stranger([id, name]: NonNullable<Walker['as']>, does: Does, seed: number, go: number): Person {
  const folk = kit!.allFolk.find((f) => f.id === id)!, look = folk.looks.find((l) => l.id === name)!, suits = look.moves.filter((m) => SUITS[does].includes(m)), p = kit!.somebody(folk, look, seed, suits[0] ?? look.moves[0]);
  if (does === 'walk' || does === 'teeter') p.pace = go / kit!.strideOf(look.build.frame, p.tall);
  return p;
}
/** Somebody of this people who does this, by how common their look is. */
function person(folk: Folk, size: Size, { does, seed, go, as }: Walker): Person {
  if (as) return stranger(as, does, seed, go);
  const amble = does !== 'walk' || go < 2.6, key = `${folk.id}/${size}/${does}/${amble}`;
  let list = closets.get(key);
  if (!list) {
    let to = 0;
    list = [];
    if (does === 'wash' || does === 'crank') for (const look of handsFor(folk, size, does)) list.push({ look, moves: SUITS[does], to: (to += look.weight ?? 1) });
    // Those with no such habit stand there instead.
    else for (const suits of [SUITS[does], SUITS.stand]) { for (const look of folk.looks) { const moves = look.moves.filter((m) => suits.includes(m)); if (moves.length && meets(look, size) && (amble && does !== 'sell' || look.build.frame !== 'child') && (does !== 'sell' || (look.weight ?? 1) >= PLAIN)) list.push({ look, moves, to: (to += look.weight ?? 1) }); } if (list.length) break; }
    closets.set(key, list);
  }
  const draw = ((seed * 0.618034) % 1) * list.at(-1)!.to, { look, moves } = list.find((l) => l.to > draw) ?? list[0];
  const move = moves[seed % moves.length], p = kit!.somebody(folk, look, seed, move);
  if (does === 'walk' || does === 'dance') p.pace = go / kit!.strideOf(look.build.frame, p.tall);
  if (move === 'sit') p.y += BENCH - kit!.seatOf(look.build.frame, move) * p.tall;
  return p;
}
function leave(g: Group) { for (const p of g.people) if (p) crowd?.remove(p); g.people = []; g.folk = []; g.live = false; g.here = 0; live.delete(g); }
function come(g: Group) {
  const { town } = g, folk = kit!.allFolk.find((f) => f.id === town.dress)!;
  g.out = outNow(); g.folk = g.make().filter((w) => w.order < g.out && (w.does !== 'wash' && w.does !== 'crank' || handsFor(folk, town.size, w.does).length > 0)); g.live = true; live.add(g);
  g.people = g.folk.map((w) => { const p = person(folk, town.size, w); return crowd!.add({ ...p, here: 0, y: p.y }); });
  g.folk.forEach((w, i) => { lifts.set(w, g.people[i]!.y + g.up); });
}
/** Feet that they stand above the ground, on clogs. */
let lifts = new WeakMap<Walker, number>();

/** Looks for the stretches within reach, nearest first. */
function lookRound(reach: number) {
  const { camera, world } = ctx, lap = world.meta.xMax - world.meta.xMin, known = new Set<Streets>();
  camera.getWorldDirection(ahead);
  queue = [];
  const out = outNow();
  for (const on of allStreets()) {
    ctx.space.toScene(on.pos, 0, mid);
    const dx = mid.x - camera.position.x, cx = -(dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, cz = (camera.position.z - mid.z) * FEET_PER_MILE;
    if (Math.hypot(cx, cz) > on.reach * 1.5 + reach + CELL) continue;
    let t = towns.get(on);
    if (t && story.settled && (t.held !== heldAt(on.place.id, story.now) || t.met !== metAt(on))) { for (const g of live) if (g.town === t) leave(g); towns.delete(on); t = undefined; }
    if (!t) { const made = townOf(on); if (!made) continue; towns.set(on, (t = made)); }
    known.add(on);
    load();
    if (!kit) continue;
    if (!wanted.has(t.dress)) { wanted.add(t.dress); sew(t.dress); }
    if (t.held && !wanted.has(t.held.folk)) { wanted.add(t.held.folk); sew(t.held.folk); }
    if (!crowd || !ready.has(t.dress) || (t.held && !ready.has(t.held.folk))) continue;
    const r = reach + REACH;
    if (!t.plan) { t.making ??= planOf(t); continue; }
    for (let i = Math.floor((cx - r) / CELL); i <= (cx + r) / CELL; i++) for (let j = Math.floor((cz - r) / CELL); j <= (cz + r) / CELL; j++) for (const g of groupsAt(t.plan, `${i}/${j}`)) {
      const far = Math.hypot(g.x - cx, g.z - cz), behind = ((g.x - cx) * ahead.x + (g.z - cz) * ahead.z) < -REACH;
      // Nobody goes home before the eyes of the one who looks.
      if (g.live) { if (far > r * 1.15 || behind && Math.abs(g.out - out) > 0.1) leave(g); } else if (far < r) queue.push(g);
    }
  }
  for (const on of towns.keys()) if (!known.has(on)) towns.delete(on);
  for (const g of live) { const t = g.town; if (!known.has(t.on)) { leave(g); continue; } const [cx, cz] = from(t); if (Math.hypot(g.x - cx, g.z - cz) > (reach + REACH) * 1.15) leave(g); }
  const near = (g: Group) => { const [cx, cz] = from(g.town); return (g.x - cx) ** 2 + (g.z - cz) ** 2; };
  queue.sort((a, b) => near(b) - near(a)); // taken from the end
}
/** Where the camera is, in feet from the middle of a town. */
function from(t: Town): [number, number] {
  const { meta } = ctx.world, lap = meta.xMax - meta.xMin;
  ctx.space.toScene(t.on.pos, 0, mid);
  const dx = mid.x - ctx.camera.position.x;
  return [-(dx - Math.round(dx / lap) * lap) * FEET_PER_MILE, (ctx.camera.position.z - mid.z) * FEET_PER_MILE];
}
/** Feet above the sea at a point of a loop. */
function feetAt(t: Town, loop: Loop, i: number): number {
  if (loop.read[i] === grounds || loop.read[i] >= 0 && reads >= READS) return loop.feet[i];
  reads++;
  loop.read[i] = grounds;
  return (loop.feet[i] = standingFt(ctx.terrain, [t.on.pos[0] + loop.at[i * 2] / FEET_PER_MILE, t.on.pos[1] - loop.at[i * 2 + 1] / FEET_PER_MILE]));
}
const waits = (is: boolean) => { if (is !== counted) { warmth.waiting += is ? 1 : -1; counted = is; } };

const townsfolk: Layer = {
  name: 'townsfolk',
  init(c) {
    ctx = c;
    gone = false;
    now = Date.now() / 1000;
    document.addEventListener('visibilitychange', onShow);
    stop = c.terrain.onRefine(() => { grounds++; });
  },
  update({ dt }) {
    now += dt;
    const { camera, space, quality, terrain } = ctx, eye = camera.position, tall = camera.projectionMatrix.elements[5] * ctx.renderer.domElement.height / 2, full = (TALL * tall) / 2.5;
    const up = eye.y * FEET_PER_MILE / space.exaggeration - Math.max(0, terrain.elevFt(space.toWorld(eye.x, eye.z))), reach = crowd ? crowd.reach(TALL) : full;
    if (up > reach) { for (const g of live) leave(g); queue = []; waits(false); crowd?.update(camera, 0); return; }
    if ((wait -= dt) <= 0) { wait = ROUND; lookRound(Math.sqrt(reach * reach - Math.max(0, up) ** 2)); }
    const until = performance.now() + (dt > 0.05 ? dt * 60 : SLICE);
    for (const t of towns.values()) if (t.making) { // one step at least, and a look round once it is there
      let step = t.making.next();
      while (!step.done && performance.now() < until) step = t.making.next();
      if (!step.done) break;
      t.plan = step.value; t.making = null; wait = 0;
    }
    if (crowd) for (; queue.length && performance.now() < until;) { const g = queue.pop()!; if (!g.live) come(g); }
    waits(queue.length > 0 || [...towns.values()].some((t) => !ready.has(t.dress) || (t.held && !ready.has(t.held.folk)) || t.making));
    if (!crowd) return;
    reads = 0;
    camera.getWorldDirection(ahead);
    for (const t of towns.values()) [t.x, t.z] = from(t);
    for (const g of live) {
      const { town } = g;
      g.here = Math.min(1, g.here + dt / COME);
      // Nobody reckons where those behind the camera are.
      const ex = g.x - town.x, ez = g.z - town.z, seen = ex * ahead.x + ez * ahead.z > -REACH - 60;
      if (!seen) { if (g.seen) for (const p of g.people) p!.here = 0; g.seen = false; continue; }
      g.seen = true;
      for (let i = 0; i < g.folk.length; i++) {
        const w = g.folk[i], p = g.people[i]!, { loop } = w;
        standOf(w, now, stand);
        const y = feetAt(town, loop, stand.a), y1 = stand.k ? feetAt(town, loop, stand.b) : y;
        p.x = stand.x - town.x; p.z = stand.z - town.z; p.yaw = stand.yaw; p.here = g.here;
        p.y = (y + (y1 - y) * stand.k) * space.exaggeration - eye.y * FEET_PER_MILE + lifts.get(w)!;
      }
    }
    crowd.at.copy(eye);
    crowd.update(camera, dt);
    // Slowly, so that nobody jumps in or out of sight.
    const { people } = crowd.stats, most = MOST[quality.tier] - shown.roads;
    if (people > most) crowd.sparse = Math.min(4, crowd.sparse * (1 + 0.3 * dt)); else if (people < most * 0.8) crowd.sparse = Math.max(1, crowd.sparse * (1 - 0.15 * dt));
  },
  restyle(style) {
    for (const g of live) leave(g);
    crowd?.dispose(); crowd = null; ready = new Set();
    void open(style);
  },
  dispose() {
    gone = true; stop?.(); document.removeEventListener('visibilitychange', onShow); waits(false);
    crowd?.dispose(); crowd = null; kit = null; asked = false;
    sewn = new Map(); wanted = new Set(); ready = new Set(); towns = new Map(); live = new Set(); queue = []; lifts = new WeakMap(); closets.clear(); wait = 0;
  },
};
export default townsfolk;
