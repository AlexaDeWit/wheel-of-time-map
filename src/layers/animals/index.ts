// Animals that live: they graze, look about, walk and lie down, each at its true size. homes.ts and fields.ts say where they are at home,
// mind.ts what they do next, and src/kits/beasts/living.ts how they move. A herd is there only while the camera is near it.
import { Vector3 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type StylePack, type XY } from '../../contracts';
import { deadline } from '../../core/motion';
import { standingFt } from '../../core/ground';
import { Crowd, clothOf, type Person } from '../../people/crowd';
import type { Living } from '../../kits/beasts/living';
import type { Cloth } from '../../people/dyes';
import { seeded } from '../settlements/random';
import { nightNow } from '../traffic/light';
import { herds, type Grazer } from '../../farmland/herds';
import { kept } from './fields';
import { homes, onWatch, type Kept } from './homes';
import { isThere } from '../../story/changes';
import { story } from '../../story/date';
import { allStreets, type Streets } from '../settlements/footprint';
import { BEASTS, Guard } from '../settlements/acts';
import { gather, live, rowOf, type Herd } from './mind';

const FT = 1 / FEET_PER_MILE;
/** Miles at which a herd comes, before any of it can be seen, and at which it goes. */
const COME = 0.55, GO = 0.75;
/** Frames after which one that stands still asks again how high the ground is, as it comes in finer. */
const ASK = 30;
/** Frames after which the fields are asked again. */
const LISTEN = 10;
type Kinds = typeof import('../../kits/beasts/living') & typeof import('../../kits/beasts/list');
const SLICE_MS = 1.5, /** Seconds. */ RISE = 0.5;

/** A herd that is there, and its middle on the map. */
interface Group { pos: XY; herd: Herd; people: Person[]; /** Feet above the sea. */ fts: number[]; crowd: Crowd; /** 0 to 1: how far it has come up, where the camera was there first. */ come: number }
/** A herd that could be. */
interface Lair { pos: XY; home: Kept; seed: number; group: Group | null; /** Of a field: its name, and what it was made from. */ field?: string; from?: readonly Grazer[]; /** On guard in a town, as it was laid out. */ town?: Streets; /** Kept there only for a while. */ when?: string }
let ctx: Ctx, style: StylePack, kinds: Kinds | null = null, cloth: Cloth | null = null, asked = false, worker: Worker | null = null, lairs: Lair[] = [], turn = 0;
const at = new Vector3(), ready = new WeakSet<Crowd>(), sent = new Set<string>(), crowds = new Map<string, Crowd>(), lives = new Map<string, Living>(), making = new Map<string, ReturnType<Kinds['livingSteps']>>();

const wrap = (dx: number) => { const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin; return dx - Math.round(dx / lap) * lap; };
/** Animals are made in a worker. Where there is none, the page makes them in slices. */
let hired: Promise<void> | undefined;
const hire = () => hired ??= import('./living.worker?worker&inline').then(({ default: LivingWorker }) => {
  worker = new LivingWorker();
  worker.onmessage = ({ data }: MessageEvent<{ key: string; life: Living }>) => { lives.set(data.key, data.life); };
  worker.onerror = () => { worker?.terminate(); worker = null; };
}).catch(() => { worker = null; });
/** Sets one herd in its place, or gets on with making its kind of animal and gives null. */
function settle({ home, pos, seed }: Lair): Group | null {
  const { beastOf, livingSteps, dyeOf } = kinds!, { patch, gap, habits, night, bare = [] } = home, beast = beastOf(home.beast), rears = 'rear' in habits, key = [beast.id, ...bare, ...(rears ? ['rears'] : [])].join('-'), rng = seeded(seed);
  let life = lives.get(key), crowd = crowds.get(key);
  if (!life) {
    const gaits = ['graze', 'peck', 'walk', 'lie', ...(rears ? ['rear'] : [])].filter((g) => beast.gaits.some((q) => q.id === g));
    let steps = making.get(key);
    if (worker) { if (!sent.has(key)) { sent.add(key); worker.postMessage({ key, beast: beast.id, gaits, bare }); } return null; }
    if (!steps) making.set(key, (steps = livingSteps(beast, gaits, bare)));
    for (const until = deadline(SLICE_MS); performance.now() < until;) { const s = steps.next(); if (s.done) { lives.set(key, s.value); making.delete(key); break; } }
    return null;
  }
  if (!crowd) { crowds.set(key, (crowd = new Crowd(ctx, style, cloth!, life.bones))); const mine = crowd; void mine.model(life.model).then(() => { ready.add(mine); }); }
  const { model, dyes, acts } = life, herd = gather(home.many, { patch, gap, habits, night, acts, rng }, nightNow(style) > 0.5);
  if (home.yaw !== undefined) for (const a of herd.animals) a.yaw = home.yaw;
  const people = herd.animals.map((a) => crowd.add({
    model: model.id, x: 0, y: 0, z: 0, yaw: a.yaw, tall: beast.high * a.k, girth: 0.96 + 0.1 * rng(), move: 0, beat: 0, pace: 0,
    dyes: { ...dyes, a: dyeOf(beast.coats[home.coat ?? Math.floor(rng() ** 1.5 * beast.coats.length)]) }, seed: 0.2, // the seed for plain white: see paints.ts
  }));
  return { pos, herd, people, fts: herd.animals.map((a) => ground(pos, a.x, a.z)), crowd, come: 0 };
}
const ground = ([x, y]: XY, e: number, s: number) => standingFt(ctx.terrain, [x + e * FT, y - s * FT]);
function leave(l: Lair) { if (l.group) for (const p of l.group.people) l.group.crowd.remove(p); l.group = null; }
/** Follows what the fields near by say. A field that says the same again, as when its ground comes in finer, keeps its herd as it is. */
function follow() {
  const known = new Map(lairs.flatMap((l) => (l.field ? [[l.field, l] as const] : [])));
  for (const [field, from] of herds) {
    const was = known.get(field);
    if (was && (was.from === from || (was.from!.length === from.length && was.from!.every((g, i) => g.seed === from[i].seed)))) { was.from = from; known.delete(field); continue; }
    lairs.push({ ...kept(from), group: null, field, from });
  }
  for (const gone of known.values()) { leave(gone); lairs.splice(lairs.indexOf(gone), 1); }
  // Beasts on guard come and go with the town that they stand in.
  const guarded = new Set<Streets>(), has = new Set(lairs.map((l) => l.town));
  for (const on of allStreets()) if (on.walkable.walk.posts) guarded.add(on);
  lairs = lairs.filter((l) => { if (!l.town || guarded.has(l.town)) return true; leave(l); return false; });
  for (const on of guarded) if (!has.has(on)) { const { posts } = on.walkable.walk; for (let i = 0; i < posts!.length; i += 4) { const kind = BEASTS[posts![i] - Guard.Beast]; if (kind) lairs.push({ pos: [on.pos[0] + posts![i + 1] * FT, on.pos[1] - posts![i + 2] * FT], home: onWatch(kind.beast, posts![i + 3], kind.habits), seed: 5 + i, group: null, town: on }); } }
}
function clear() { for (const l of lairs) l.group = null; for (const c of crowds.values()) c.dispose(); crowds.clear(); cloth = null; asked = false; }

const animals: Layer = {
  name: 'animals',
  init(given) {
    ctx = given; style = given.style;
    lairs = homes.flatMap((home, i) => { const p = ctx.world.places.find((q) => q.id === home.at); return p ? [{ home, pos: p.pos, seed: 7 + i * 131, group: null, when: home.when }] : []; });
  },
  update({ dt }) {
    const { camera, flight, space, terrain } = ctx, { pos } = flight, away = (p: XY) => Math.hypot(wrap(p[0] - pos[0]), p[1] - pos[1], flight.altitudeMiles - terrain.elevFt(p) * FT);
    if (turn % LISTEN === 0) follow();
    let next: Lair | undefined, some = false;
    for (const l of lairs) { const far = isThere(l.when, story.now) ? away(l.pos) : Infinity; if (l.group && far > GO) leave(l); if (!l.group && far < COME) next ??= l; some ||= !!l.group; }
    if (next && !asked) {
      asked = true;
      const of = style;
      void Promise.all([import('../../kits/beasts/living'), import('../../kits/beasts/list'), clothOf(of.id), hire()]).then(([a, b, c]) => { if (of === style) { kinds = { ...a, ...b }; cloth = c; } }).catch(() => { setTimeout(() => { if (of === style) asked = false; }, 5000); }); // it may load the next time
    }
    if (next && kinds && cloth && (next.group = settle(next))) some = true;
    const dark = nightNow(style) > 0.5, step = Math.min(dt, 0.1);
    turn++;
    if (some) for (const { group } of lairs) if (group) {
      const { herd, people, fts } = group, dx = wrap(group.pos[0] - pos[0]) * FEET_PER_MILE, dz = (pos[1] - group.pos[1]) * FEET_PER_MILE;
      if (ready.has(group.crowd)) group.come = Math.min(1, group.come + dt / RISE);
      live(herd, step, dark);
      herd.animals.forEach((a, i) => {
        if (a.goal || (turn + i) % ASK === 0) fts[i] = ground(group.pos, a.x, a.z);
        Object.assign(people[i], { x: dx + a.x, y: fts[i], z: dz + a.z, yaw: a.yaw, beat: kinds!.beatOf(a.beat, a.phase === 'round'), move: rowOf(herd, a).row, here: group.come });
      });
    }
    space.toScene(pos, 0, at); // all are measured from below the camera
    for (const c of crowds.values()) { c.at.copy(at); c.update(camera, 0); }
  },
  restyle(next) { style = next; clear(); }, // they come again in the next frames
  dispose() { clear(); lairs = []; lives.clear(); making.clear(); sent.clear(); worker?.terminate(); worker = null; hired = undefined; },
};
export default animals;
