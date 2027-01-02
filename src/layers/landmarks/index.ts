// Finds each model by folder name, stands it on the ground and swaps its detail by distance. Building a model and
// fitting it to the ground take far longer than a frame, so both are done between frames, a little at a time and
// before they are needed. What is on screen stays as it is until its successor is complete.
import { DoubleSide, NodeMaterial, type BufferGeometry, type Mesh, type Object3D } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type XY } from '../../contracts';
import { fromThere } from '../../core/bound';
import { padsOf } from '../../core/pads';
import type { Pad } from '../../core/pad';
import { layGround, standingFt } from '../../core/ground';
import { layWays } from '../../core/ways';
import { forget, wake } from '../../core/motion';
import { openCave, openDeck, type Cave } from '../../core/caves';
import { layRooms } from '../../core/rooms';
import { addCave } from '../../core/doors';
import { frameAt, lumped, putModel } from '../../core/hull';
import { Instances, warm, warmth } from '../../core/shader';
import { laySolids, type Source } from '../../core/solids';
import { deckUnder, groundData, isSolid, type Ground, type Part, type PlacedLandmark, type Steps } from '../../landmarks/kit';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import type { When } from '../../story/when';
import { Footing, levelFor, milesTo, modelToWorld, standAt, worldToModel, type Level, type Stand } from './place';

const RESEAT_EVERY = 0.5; // seconds, while tiles are streaming in
const PULL = 0.016;
const found = import.meta.glob<{ default: PlacedLandmark }>('../../landmarks/*/index.ts');
const folder = (id: string) => `../../landmarks/${id}/index.ts`;

/** A landmark, or one part of it, which stands by itself. */
type Model3D = Pick<PlacedLandmark, 'build' | 'sizeFt' | 'levelOverFt' | 'river' | 'dated' | 'decks'>;
interface Model {
  object: Object3D; riders: Object3D[]; level: Level;
  /** Its height above the sea, which its riders were fitted to. */
  levelFt: number;
  /** The ground has changed since it was fitted. */
  stale: boolean;
  /** Its shaders are made and it has been fitted to the ground. */
  ready: boolean; gone: boolean;
}
interface Standing {
  landmark: Model3D; stand: Stand; levelFt: number; stale: boolean; models: (Model | undefined)[];
  /** On screen. After a change of style or quality this is the old model, until the new one is ready. */
  shown: Model | null;
  /** The model for this distance, the one to have ready for when the camera comes closer, and the distance in miles. */
  want: Level; ahead: Level; miles: number;
  pad?: Pad;
  /** How the subjects that it goes by stand. */
  look: string;
}
let ctx: Ctx;
let all: Standing[] = [];
let stops: (() => void)[] = [];
let waited = 0;
/** The date that models are built for: where the map last came to rest. */
let day: When;
/** The one piece of work in hand. */
let job: { of: Standing; work: Steps<void> } | null = null;
let counted = false; // in warmth.waiting

function free(m: Model) {
  m.gone = true;
  m.object.removeFromParent();
  m.object.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    // The pack owns and shares its own materials. Those of crowds and the shaders built in the kit belong to one model.
    if (mesh instanceof Instances || groundData(mesh).own || (groundData(mesh).exaggerated && mesh.material instanceof NodeMaterial)) (mesh.material as NodeMaterial).dispose();
  });
}
/** Has every model built again. What is on screen stays there until its successor is ready. */
function renew(which = all) {
  if (job && which.includes(job.of)) job = null;
  for (const s of which) {
    for (const m of s.models) if (m && m !== s.shown) free(m);
    s.models = [];
  }
}
const lookNow = ({ dated = [] }: Model3D, now: When) => dated.map((id) => stateOf(id, now)).join();

const groundOf = (s: Standing): Ground => ({ levelFt: s.levelFt, at: (x, z) => ctx.terrain.elevFt(modelToWorld(s.stand, x, z)) });
function findLevel(s: Standing) {
  const { at } = groundOf(s), r = s.landmark.levelOverFt ?? 0;
  s.levelFt = s.pad?.floorFt ?? at(0, 0);
  if (r) for (let i = 0; i < 96; i++) {
    const a = i * Math.PI / 12, d = (r * (1 + Math.floor(i / 24))) / 4;
    s.levelFt = Math.max(s.levelFt, at(d * Math.cos(a), d * Math.sin(a)));
  }
  s.levelFt += r * 0.0015; // the drawn ground can bulge a little between samples
  s.stale = false;
  for (const m of [...s.models, s.shown]) if (m) m.stale = true;
}

function* build(s: Standing, level: Level): Steps<void> {
  const made = s.landmark.build(level, ctx.style, ctx.quality.tier !== 'low', day), object = 'next' in made ? yield* made : made, riders: Object3D[] = [];
  object.rotation.y = s.stand.turn;
  object.traverse((o) => { if (groundData(o).reseat) riders.push(o); });
  object.visible = false;
  const m: Model = { object, riders, level, levelFt: s.levelFt, stale: true, ready: false, gone: false };
  s.models[level] = m;
  ctx.scene.add(object);
  const shaders = warm(object, ctx, () => !m.gone);
  yield;
  yield* seat(s, m);
  for (const o of riders) if (isFooting(o)) { footingOf(o as Mesh); yield; }
  const solid: Mesh[] = [];
  if (level < 2) object.traverse((o) => { if ((o as Mesh).isMesh && isSolid(o)) solid.push(o as Mesh); });
  for (const o of solid) { yield* lumped(o.geometry); yield; }
  shaders.then(() => { m.ready = true; });
}
/** Fits a model to the ground. Everything moves at once, at the end. */
function* seat(s: Standing, m: Model): Steps<void> {
  const ground = groundOf(s), moves: (() => void)[] = [];
  m.stale = false; // if the ground changes meanwhile, it is done again afterwards
  for (const o of m.riders) moves.push(yield* groundData(o).reseat!(ground));
  for (const move of moves) move();
  m.levelFt = ground.levelFt;
}
/** What to do next: first what is missing from the picture, nearest first, then what is out of date, then what will be wanted soon. */
function next(): typeof job {
  const near = [...all].sort((a, b) => a.miles - b.miles), start = (s: Standing, l: Level) => ({ of: s, work: build(s, l) });
  for (const s of near) if (!s.models[s.want]) return start(s, s.want);
  for (const s of near) for (const m of [s.shown, s.models[s.want]]) if (m?.stale && !m.gone) return { of: s, work: seat(s, m) };
  for (const s of near) {
    const m = s.models[s.ahead];
    if (!m) return start(s, s.ahead);
    if (m.stale) return { of: s, work: seat(s, m) };
  }
  return null;
}
/** A model that fails must not fail again every frame. */
function drop(s: Standing) {
  all = all.filter((o) => o !== s);
  for (const m of [...s.models, s.shown]) if (m && !m.gone) free(m);
}
function workOn(until: number): boolean {
  while (performance.now() < until) {
    job ??= next();
    if (!job) return false;
    const mine = job;
    try { if (mine.work.next().done && job === mine) job = null; } catch (e) { job = null; drop(mine.of); throw e; }
  }
  return true;
}

const footings = new WeakMap<BufferGeometry, Footing>();
const isFooting = (o: Object3D) => (o as Mesh).isMesh && !!groundData(o).exaggerated && !!(o as Mesh).geometry.index && ((o as Mesh).material as NodeMaterial).side !== DoubleSide; // fog is no footing
function footingOf(mesh: Mesh): Footing {
  const { geometry: g } = mesh, { footing } = groundData(mesh);
  let f = footings.get(g);
  if (!f) footings.set(g, (f = new Footing(g.attributes.position.array, footing ?? g.index!.array)));
  return f;
}
/** The height of ground that a model has laid over the terrain, for the camera to stand on. */
function laidAt(p: XY): number | null {
  const { xMin, xMax } = ctx.world.meta;
  let top: number | null = null;
  for (const s of all) {
    if (!s.shown) continue;
    const [x, z] = worldToModel(s.stand, p, xMax - xMin);
    if (Math.hypot(x, z) > s.landmark.sizeFt) continue;
    for (const o of s.shown.riders) {
      if (!isFooting(o)) continue;
      const h = footingOf(o as Mesh).at(x, z);
      if (h !== null) top = Math.max(top ?? -Infinity, h + s.shown.levelFt);
    }
  }
  return top;
}
/** The rooms in the ground that stand open now. */
function caveAt(p: XY, ft: number): Cave | null {
  const { xMin, xMax } = ctx.world.meta;
  for (const s of all) for (const o of s.shown?.riders ?? []) {
    const { cave } = groundData(o), c = cave?.(...worldToModel(s.stand, p, xMax - xMin), ft);
    if (c) return c;
  }
  for (const s of all) for (const d of s.landmark.decks ?? []) {
    const base = baseOf(s), c = deckUnder(d, ...worldToModel(s.stand, p, xMax - xMin), ft - base);
    if (c) return { ...c, floorFt: c.floorFt + base };
  }
  return null;
}
/** The models that the camera is at. */
const solids: Source = (a, put) => {
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  for (const s of all) {
    if (!s.shown) continue;
    const { pos, turn, grow } = s.stand, far = s.landmark.sizeFt * grow + a.reach, frame = frameAt(a, pos, s.shown.levelFt, lap, grow, turn);
    if (Math.abs(frame.elements[12]) > far || Math.abs(frame.elements[14]) > far) continue;
    for (const o of s.shown.object.children) { o.updateMatrix(); putModel(o, frame.clone().multiply(o.matrix), a, put, isSolid); }
  }
};
/** Feet above the sea of a model's own y = 0, as it is drawn. */
const baseOf = (s: Standing) => s.shown?.levelFt ?? s.levelFt;
function deckAt(p: XY): number | null {
  const { xMin, xMax } = ctx.world.meta;
  for (const s of all) for (const { x, z, y } of s.landmark.decks ?? []) { const [u, v] = worldToModel(s.stand, p, xMax - xMin); if (u >= x[0] && u <= x[1] && v >= z[0] && v <= z[1]) return y + baseOf(s); }
  return null;
}

const landmarks: Layer = {
  name: 'landmarks',
  async init(c) {
    ctx = c;
    // A place may name a landmark that nobody has modelled yet. That is normal. Without a name, its id will do.
    const wanted = c.world.places.flatMap((p) => {
      const path = folder(p.landmark ?? p.id);
      return path in found ? [{ id: p.id, pos: p.pos as XY, path, pad: padsOf(c.world).get(p.landmark ?? p.id) }] : [];
    });
    const lap = c.world.meta.xMax - c.world.meta.xMin, rivers = c.world.lines.filter((l) => l.type === 'river');
    const ways: (() => void)[] = [], homes: (() => void)[] = [];
    all = (await Promise.all(wanted.map(async ({ id: place, pos, path, pad }): Promise<Standing[]> => {
      const landmark = (await found[path]()).default, stand = standAt(landmark, pos, rivers, lap);
      if (landmark.ways) ways.push(layWays({ pos: stand.pos, ...landmark.ways }));
      const on = (landmark: Model3D, stand: Stand): Standing => ({ landmark, stand, levelFt: 0, models: [], shown: null, stale: true, want: 2, ahead: 2, miles: Infinity, pad, look: '' });
      const whole = on(landmark, stand);
      for (const { id, x, y, z, turn, ground } of landmark.rooms ?? []) homes.push(layRooms({ id, place, pos: modelToWorld(stand, x, z), turn: turn - stand.turn, elevFt: () => baseOf(whole) + y, ground }));
      for (const { id, name, x, z, up } of landmark.mouths ?? []) { const at = modelToWorld(stand, x, z); homes.push(addCave({ id, name, place, rooms: [], fronts: [], mouth: { pos: at, elevFt: () => (standingFt(c.terrain, at) || 0) + up } })); }
      return [whole, ...(landmark.parts ?? []).map((part: Part) => on(part, { ...stand, pos: modelToWorld(stand, ...part.at) }))];
    }))).flat();
    day = story.now; // it may have moved while the models loaded
    for (const s of all) s.look = lookNow(s.landmark, day);
    stops = [
      ...ways,
      layGround(laidAt), laySolids(solids),
      openCave(caveAt), openDeck(deckAt), ...homes,
      story.on((now, settled) => {
        if (!settled) return; // while someone drags the strip, nothing is built
        day = now;
        const other = all.filter((s) => s.look !== (s.look = lookNow(s.landmark, now)));
        if (other.length) renew(other);
      }),
      c.terrain.onRefine((x0, y0, x1, y1) => {
        for (const s of all) {
          const [x, y] = s.stand.pos, r = s.landmark.sizeFt / FEET_PER_MILE;
          if (y + r > y0 && y - r < y1 && [-lap, 0, lap].some((k) => x + k + r > x0 && x + k - r < x1)) s.stale = true;
        }
      }),
      c.bus.on('quality', () => renew()), // phones get lighter models
    ];
  },
  update({ dt }) {
    const { space, camera, world: { meta } } = ctx, lap = meta.xMax - meta.xMin, reseat = (waited += dt) > RESEAT_EVERY;
    if (reseat) waited = 0;
    for (const s of all) {
      if (s.stale && job?.of !== s && (reseat || s.miles === Infinity)) findLevel(s);
      const size = s.stand.grow, miles = (s.miles = milesTo(space, camera.position, s.stand.pos, s.levelFt)), sizeMiles = (s.landmark.sizeFt / FEET_PER_MILE) * size;
      s.want = levelFor(miles, sizeMiles, s.shown?.level ?? null);
      s.ahead = Math.min(s.want, levelFor(Math.min(miles / 2, fromThere(s.stand.pos, s.levelFt / FEET_PER_MILE, lap)), sizeMiles, null)) as Level;
      const due = s.models[s.want], m = due?.ready && (!due.stale || !s.shown) ? due : s.shown ?? s.models.find((o) => o?.ready);
      if (!m) continue;
      if (s.shown && s.shown !== m) {
        s.shown.object.visible = false;
        if (!s.models.includes(s.shown)) free(s.shown);
      }
      s.shown = m;
      const { object, riders } = m, tall = space.exaggeration / size;
      object.visible = true;
      object.scale.setScalar(size / FEET_PER_MILE);
      space.toScene(s.stand.pos, m.levelFt, object.position);
      if (s.landmark.river === 'span') {
        // Rivers are drawn a little above the ground and nearer the eye (water/ribbons.ts). Do slightly more to stay
        // above them: shrinking towards the camera looks the same and is nearer.
        object.position.y += 0.0035 * miles;
        object.position.lerp(camera.position, PULL);
        object.scale.multiplyScalar(1 - PULL);
      }
      for (const o of riders) {
        const { rideFt, exaggerated } = groundData(o);
        if (rideFt !== undefined) o.position.y = rideFt * tall;
        if (exaggerated) o.scale.y = tall;
      }
    }
    if (job || next()) wake(workOn);
    // Pictures taken by the checks wait for what is missing.
    const missing = job !== null || all.some((s) => !s.models[s.want]?.ready);
    if (missing !== counted) { warmth.waiting += missing ? 1 : -1; counted = missing; }
  },
  restyle: () => renew(),
  dispose() { forget(workOn); renew(); if (counted) { warmth.waiting--; counted = false; } for (const s of all) if (s.shown) free(s.shown); for (const stop of stops) stop(); all = []; },
};
export default landmarks;
