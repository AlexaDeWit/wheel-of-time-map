// Animals that live: they graze, look about, walk and lie down, each at its true size. homes.ts and fields.ts say where they are at home,
// mind.ts what they do next, and src/kits/beasts/living.ts how they move. A herd is there only while the camera is near it.
import { Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type StylePack, type XY } from '../../contracts';
import { deadline } from '../../core/motion';
import { standingFt } from '../../core/ground';
import { Crowd, clothOf, type Person } from '../../people/crowd';
import type { Living } from '../../kits/beasts/living';
import LivingWorker from './living.worker?worker&inline';
import type { Cloth } from '../../people/dyes';
import { seeded } from '../settlements/random';
import { nightNow } from '../traffic/light';
import { herds, type Grazer } from '../../farmland/herds';
import { birdOf, wingAt, type Bird } from './air';
import { beside, kept } from './fields';
import { homes, onWatch, type Kept } from './homes';
import { isThere } from '../../story/changes';
import { story } from '../../story/date';
import { allStreets, type Streets } from '../settlements/footprint';
import { BEASTS, Guard } from '../settlements/acts';
import { coverAt, isWet } from '../settlements/stand';
import { gather, live, rowOf, type Herd } from './mind';
import { abroad, isOut, type Dark } from './shadow';
import { CELL, dwellers } from './wild';

const FT = 1 / FEET_PER_MILE;
/** Miles at which a herd comes, before any of it can be seen, and at which it goes. */
const COME = 0.55, GO = 0.75;
/** The same for wild ones, which stand alone or in a few, and for birds, which show from further off. Nobody sees a hare at half a mile. */
const WILD = { come: 0.24, go: 0.34 }, WING = { come: 0.4, go: 0.55 };
/** Kinds that are kept at hand with nobody of them about, and the seconds after which the others are let go. Each holds about a megabyte. */
const IDLE = 3, FORGET = 20;
/** Frames after which one that stands still asks again how high the ground is, as it comes in finer. */
const ASK = 30;
/** Frames after which the fields are asked again. */
const LISTEN = 10;
type Kinds = typeof import('../../kits/beasts/living') & typeof import('../../kits/beasts/list');
const SLICE_MS = 1.5, /** Seconds. */ RISE = 0.5;

/** A herd that is there, and its middle on the map. */
interface Group { pos: XY; herd: Herd; /** Those on the wing, in place of the herd's animals. */ birds: Bird[]; life: Living; people: Person[]; /** Feet above the sea. */ fts: number[]; crowd: Crowd; /** 0 to 1: how far it has come up, where the camera was there first. */ come: number }
/** A herd that could be. */
interface Lair { pos: XY; home: Kept; seed: number; group: Group | null; /** Of a field: its name, and what it was made from. */ field?: string; from?: readonly Grazer[]; /** On guard in a town, as it was laid out. */ town?: Streets; /** Of a square of the wild. */ wild?: string; /** Kept there only for a while. */ when?: string; /** Of the Shadow, and there only in some chapters. */ dark?: Dark }
let ctx: Ctx, style: StylePack, kinds: Kinds | null = null, cloth: Cloth | null = null, asked = false, worker: Worker | null = null, lairs: Lair[] = [], turn = 0;
/** Squares of the wild that have been looked at, near the camera. */
const squares = new Set<string>(), idle = new Map<string, number>();
let clock = 0, since = NaN, night: boolean | null = null;
const at = new Vector3(), ready = new WeakSet<Crowd>(), sent = new Set<string>(), crowds = new Map<string, Crowd>(), lives = new Map<string, Living>(), making = new Map<string, ReturnType<Kinds['livingSteps']>>();

const wrap = (dx: number) => { const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin; return dx - Math.round(dx / lap) * lap; };
/** Animals are made in a worker. Where there is none, the page makes them in slices. */
function hire() {
  try {
    worker = new LivingWorker();
    worker.onmessage = ({ data }: MessageEvent<{ key: string; life: Living }>) => { lives.set(data.key, data.life); };
    worker.onerror = () => { worker?.terminate(); worker = null; };
  } catch { worker = null; }
}
/** What farm animals do. All of a kind that only do this share one crowd. */
const TAME = ['graze', 'peck', 'walk', 'lie', 'stand'];
const wings = new WeakMap<Living, number>();
/** Feet from tip to tip. The skin is modelled with its wings out. */
function wingsOf(l: Living): number {
  let w = wings.get(l);
  if (w === undefined) { const { pos } = l.model.levels[2]; w = 0; for (let i = 0; i < pos.length; i += 3) w = Math.max(w, Math.abs(pos[i]) * 2); wings.set(l, w); }
  return w;
}
/** The height that birds over a place are measured from: its highest ground near by. */
const overhead = ([x, y]: XY) => Math.max(...[[0, 0], [0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]].map(([a, b]) => standingFt(ctx.terrain, [x + a, y + b])));
/** Looks at the squares of the wild round the camera, and forgets those that it has left. */
function roam(low: boolean) {
  const { now } = story, dark = nightNow(style) > 0.5;
  // On another date or after dusk others are about. Those in sight stay until the camera leaves them.
  if (now !== since || dark !== night) { since = now; night = dark; squares.clear(); lairs = lairs.filter((l) => !l.wild || l.group); for (const l of lairs) if (l.wild) squares.add(l.wild); }
  const [x, y] = ctx.flight.pos, reach = WING.come + CELL, i0 = Math.floor((x - reach) / CELL), i1 = Math.floor((x + reach) / CELL), j0 = Math.floor((y - reach) / CELL), j1 = Math.floor((y + reach) / CELL);
  const near = new Set<string>();
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) near.add(`${i},${j}`);
  for (const q of squares) if (!low || !near.has(q)) squares.delete(q);
  lairs = lairs.filter((l) => !l.wild || l.group || squares.has(l.wild));
  if (!low) return;
  const until = deadline(SLICE_MS);
  for (const q of near) {
    if (squares.has(q)) continue;
    if (performance.now() > until) break; // the rest next time
    const [i, j] = q.split(',').map(Number), all = dwellers(ctx, i, j, now, dark);
    if (!all) continue; // its ground is still on the way
    squares.add(q);
    for (const l of all) if (!lairs.some((o) => o.wild === q && o.seed === l.seed)) lairs.push({ ...l, group: null, wild: q });
  }
}
/** Lets go of kinds that nobody is of any more, so that a long flight doesn't gather all there are. */
function forget() {
  const empty = [...crowds].filter(([, c]) => !lairs.some((l) => l.group?.crowd === c));
  for (const k of idle.keys()) if (!empty.some(([q]) => q === k)) idle.delete(k);
  for (const [k] of empty) if (!idle.has(k)) idle.set(k, clock);
  for (const [k, c] of empty.sort(([a], [b]) => idle.get(b)! - idle.get(a)!).slice(IDLE)) if (clock - idle.get(k)! > FORGET) { c.dispose(); crowds.delete(k); lives.delete(k); sent.delete(k); idle.delete(k); }
}
/** Sets one herd in its place, or gets on with making its kind of animal and gives null. */
function settle({ home, pos, seed, dark }: Lair): Group | null {
  const { beastOf, livingSteps, dyeOf } = kinds!, { gap, habits, night, air, shy, size = 1, bare = [] } = home, beast = beastOf(home.beast), rng = seeded(seed);
  if (dark && 'cover' in ctx.terrain && !coverAt(ctx.terrain, pos)) return null; // its ground is still on the way
  // No Trolloc goes into deep water.
  const patch = dark ? { ...home.patch, free: (x: number, z: number) => home.patch.free(x, z) && !isWet(ctx.terrain, [pos[0] + x * FT, pos[1] - z * FT]) } : home.patch;
  const doing = air ? ['fly', 'glide'] : [...new Set([...Object.keys(habits), ...Object.keys(night), ...(shy ? [shy[1]] : [])])], gaits = (shy || air || !doing.every((g) => TAME.includes(g)) ? doing : TAME).filter((g) => beast.gaits.some((q) => q.id === g));
  const key = [beast.id, ...bare, ...(gaits.every((g) => TAME.includes(g)) ? [] : ['wild', ...[...gaits].sort()])].join('-');
  let life = lives.get(key), crowd = crowds.get(key);
  if (!life) {
    let steps = making.get(key);
    if (worker) { if (!sent.has(key)) { sent.add(key); worker.postMessage({ key, beast: beast.id, gaits, bare }); } return null; }
    if (!steps) making.set(key, (steps = livingSteps(beast, gaits, bare)));
    for (const until = deadline(SLICE_MS); performance.now() < until;) { const s = steps.next(); if (s.done) { lives.set(key, s.value); making.delete(key); break; } }
    return null;
  }
  if (!crowd) { crowds.set(key, (crowd = new Crowd(ctx, style, cloth!, life.bones))); const mine = crowd; void mine.model(life.model).then(() => { ready.add(mine); }); }
  const { model, dyes, acts } = life, herd = air ? { animals: [], patch, gap, habits, night, acts, rng } : gather(home.many, { patch, gap, habits, night, acts, rng, shy }, nightNow(style) > 0.5);
  for (const a of herd.animals) a.k *= size;
  const birds = air ? Array.from({ length: home.many }, () => birdOf(rng)) : [];
  if (home.yaw !== undefined) for (const a of herd.animals) a.yaw = home.yaw;
  const people = (air ? birds.map((b) => ({ yaw: 0, k: 0.94 + 0.12 * b.a })) : herd.animals).map((a) => crowd!.add({
    model: model.id, x: 0, y: 0, z: 0, yaw: a.yaw, tall: beast.high * a.k, wide: air && (wingsOf(life!) * a.k), girth: 0.96 + 0.1 * rng(), move: 0, beat: 0, pace: 0,
    dyes: { ...dyes, a: dyeOf(beast.coats[home.coat ?? Math.floor(rng() ** 1.5 * beast.coats.length)]) }, seed: 0.2, // the seed for plain white: see paints.ts
  }));
  return { pos, herd, birds, life, people, fts: air ? birds.map(() => overhead(pos)) : herd.animals.map((a) => ground(pos, a.x, a.z)), crowd, come: 0 };
}
const ground = ([x, y]: XY, e: number, s: number) => standingFt(ctx.terrain, [x + e * FT, y - s * FT]);
function leave(l: Lair) { if (l.group) for (const p of l.group.people) l.group.crowd.remove(p); l.group = null; }
/** Follows what the fields near by say. A field that says the same again, as when its ground comes in finer, keeps its herd as it is. */
function follow() {
  const known = new Map(lairs.flatMap((l) => (l.field && l.from ? [[l.field, l] as const] : []))), fresh: Lair[] = [];
  for (const [field, from] of herds) {
    const was = known.get(field);
    if (was && (was.from === from || (was.from!.length === from.length && was.from!.every((g, i) => g.seed === from[i].seed)))) { was.from = from; known.delete(field); continue; }
    fresh.push({ ...kept(from), group: null, field, from }, ...beside(from, story.now).map((l) => ({ ...l, group: null, field })));
  }
  // A field goes with all that is in it, and then the new ones come, of which some have the name of one that went.
  const gone = new Set([...known.keys()]);
  if (gone.size) lairs = lairs.filter((l) => { if (!l.field || !gone.has(l.field)) return true; leave(l); return false; });
  lairs.push(...fresh);
  // Beasts on guard come and go with the town that they stand in.
  const guarded = new Set<Streets>(), has = new Set(lairs.map((l) => l.town));
  for (const on of allStreets()) if (on.walkable.walk.posts) guarded.add(on);
  lairs = lairs.filter((l) => { if (!l.town || guarded.has(l.town)) return true; leave(l); return false; });
  for (const on of guarded) if (!has.has(on)) { const { posts } = on.walkable.walk; for (let i = 0; i < posts!.length; i += 4) { const kind = BEASTS[posts![i] - Guard.Beast]; if (kind) lairs.push({ pos: [on.pos[0] + posts![i + 1] * FT, on.pos[1] - posts![i + 2] * FT], home: onWatch(kind.beast, posts![i + 3], kind.habits), seed: 5 + i, group: null, town: on }); } }
}
function clear() { for (const l of lairs) l.group = null; for (const c of crowds.values()) c.dispose(); crowds.clear(); idle.clear(); cloth = null; asked = false; }

const animals: Layer = {
  name: 'animals',
  init(given) {
    ctx = given; style = given.style;
    lairs = homes.flatMap((home, i) => { const p = ctx.world.places.find((q) => q.id === home.at); return p ? [{ home, pos: p.pos, seed: 7 + i * 131, group: null, when: home.when }] : []; });
    for (const d of abroad()) { const p = ctx.world.places.find((q) => q.id === d.at); if (p) lairs.push({ home: d.home, pos: [p.pos[0] + d.off[0] * FT, p.pos[1] - d.off[1] * FT], seed: d.seed, group: null, dark: d }); }
  },
  update({ dt }) {
    const { camera, flight, space, terrain } = ctx, { pos } = flight, away = (p: XY) => Math.hypot(wrap(p[0] - pos[0]), p[1] - pos[1], flight.altitudeMiles - terrain.elevFt(p) * FT);
    clock += dt;
    if (turn % LISTEN === 0) { follow(); roam(flight.altitudeMiles - terrain.elevFt(pos) * FT < WING.come); forget(); }
    const after = nightNow(style) > 0.5;
    let next: Lair | undefined, nearest = Infinity, some = false;
    for (const l of lairs) { const far = isThere(l.when, story.now) && (!l.dark || isOut(l.dark, story.now, after)) ? away(l.pos) : Infinity, { come, go } = !l.wild ? { come: COME, go: GO } : l.home.air ? WING : WILD; if (l.group && far > go) leave(l); if (!l.group && far < come && far < nearest) { next = l; nearest = far; } some ||= !!l.group; }
    if (next && !asked) {
      asked = true;
      if (!worker && !sent.size) hire();
      const of = style;
      void Promise.all([import('../../kits/beasts/living'), import('../../kits/beasts/list'), clothOf(of.id)]).then(([a, b, c]) => { if (of === style) { kinds = { ...a, ...b }; cloth = c; } }).catch(() => { setTimeout(() => { if (of === style) asked = false; }, 5000); }); // it may load the next time
    }
    if (next && kinds && cloth && (next.group = settle(next))) some = true;
    const dark = after, step = Math.min(dt, 0.1);
    turn++;
    if (some) for (const { group, home } of lairs) if (group) {
      const { herd, people, fts } = group, dx = wrap(group.pos[0] - pos[0]) * FEET_PER_MILE, dz = (pos[1] - group.pos[1]) * FEET_PER_MILE;
      if (ready.has(group.crowd)) group.come = Math.min(1, group.come + dt / RISE);
      if (group.birds.length) {
        const { fly, glide = fly } = group.life.acts; // a Draghkar never holds its wings still
        group.birds.forEach((b, i) => { const w = wingAt(home.air!, b, clock, fly.round, glide.round); Object.assign(people[i], { x: dx + w.x, y: fts[i] + w.up, z: dz + w.z, yaw: w.yaw, beat: w.beat, move: (w.beats ? fly : glide).round.row, here: group.come }); });
        continue;
      }
      live(herd, step, dark, herd.shy && { x: -dx, z: -dz, up: flight.altitudeMiles * FEET_PER_MILE - ground(group.pos, 0, 0) });
      herd.animals.forEach((a, i) => {
        if (a.goal || (turn + i) % ASK === 0) fts[i] = ground(group.pos, a.x, a.z);
        Object.assign(people[i], { x: dx + a.x, y: fts[i], z: dz + a.z, yaw: a.yaw, beat: kinds!.beatOf(a.beat, a.phase === 'round'), move: rowOf(herd, a).row, here: group.come });
      });
    }
    space.toScene(pos, 0, at); // all are measured from below the camera
    for (const c of crowds.values()) { c.at.copy(at); c.update(camera, 0); }
  },
  restyle(next) { style = next; clear(); }, // they come again in the next frames
  dispose() { clear(); lairs = []; squares.clear(); since = NaN; lives.clear(); making.clear(); sent.clear(); worker?.terminate(); worker = null; },
};
export default animals;
