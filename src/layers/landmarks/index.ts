// Finds each model by folder name, stands it on the ground and swaps its detail by distance.
import { DoubleSide, NodeMaterial, type BufferGeometry, type Mesh, type Object3D } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type Layer, type XY } from '../../contracts';
import { padsOf } from '../../core/pads';
import type { Pad } from '../../core/pad';
import { layGround } from '../../core/ground';
import { Instances, warm } from '../../core/shader';
import { groundData, type Ground, type PlacedLandmark } from '../../landmarks/kit';
import { Footing, levelFor, milesTo, modelToWorld, sizeFactor, standAt, worldToModel, type Level, type Stand } from './place';

const RESEAT_EVERY = 0.5; // seconds, while tiles are streaming in
const PULL = 0.016;
const found = import.meta.glob<{ default: PlacedLandmark }>('../../landmarks/*/index.ts');
const folder = (id: string) => `../../landmarks/${id}/index.ts`;

interface Model {
  object: Object3D; riders: Object3D[]; level: Level; stale: boolean;
  /** Its shaders are made. */
  ready: boolean; gone: boolean;
}
interface Standing {
  landmark: PlacedLandmark; stand: Stand; levelFt: number; stale: boolean; models: (Model | undefined)[];
  /** On screen. After a change of style or quality this is the old model, until the new one is ready. */
  shown: Model | null;
  pad?: Pad;
}
let ctx: Ctx;
let all: Standing[] = [];
let stops: (() => void)[] = [];
let waited = 0;

function free(m: Model) {
  m.gone = true;
  m.object.removeFromParent();
  m.object.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    // The pack owns and shares its own materials. Those of crowds and the shaders built in the kit belong to one model.
    if (mesh instanceof Instances || (groundData(mesh).exaggerated && mesh.material instanceof NodeMaterial)) (mesh.material as NodeMaterial).dispose();
  });
}
/** Has every model built again. What is on screen stays there until its successor is ready. */
function renew() {
  for (const s of all) {
    for (const m of s.models) if (m && m !== s.shown) free(m);
    s.models = [];
  }
}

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

function build(s: Standing, level: Level): Model {
  const object = s.landmark.build(level, ctx.style, ctx.quality.tier !== 'low'), riders: Object3D[] = [];
  object.rotation.y = s.stand.turn;
  object.traverse((o) => { if (groundData(o).reseat) riders.push(o); });
  object.visible = false;
  const m: Model = { object, riders, level, stale: true, ready: false, gone: false };
  seat(s, m);
  ctx.scene.add(object);
  warm(object, ctx, () => !m.gone).then(() => { m.ready = true; });
  return m;
}
function seat(s: Standing, m: Model) {
  const ground = groundOf(s);
  for (const o of m.riders) groundData(o).reseat!(ground);
  m.stale = false;
}

const footings = new WeakMap<BufferGeometry, Footing>();
/** The height of ground that a model has laid over the terrain, for the camera to stand on. */
function laidAt(p: XY): number | null {
  const { xMin, xMax } = ctx.world.meta;
  let top: number | null = null;
  for (const s of all) {
    if (!s.shown) continue;
    const [x, z] = worldToModel(s.stand, p, xMax - xMin);
    if (Math.hypot(x, z) > s.landmark.sizeFt) continue;
    for (const o of s.shown.riders) {
      const mesh = o as Mesh;
      if (!mesh.isMesh || !groundData(o).exaggerated || (mesh.material as NodeMaterial).side === DoubleSide) continue; // fog is no footing
      let f = footings.get(mesh.geometry);
      if (!f) footings.set(mesh.geometry, (f = new Footing(mesh.geometry.attributes.position.array, mesh.geometry.index!.array)));
      const h = f.at(x, z);
      if (h !== null) top = Math.max(top ?? -Infinity, h + s.levelFt);
    }
  }
  return top;
}

const landmarks: Layer = {
  name: 'landmarks',
  async init(c) {
    ctx = c;
    // A place may name a landmark that nobody has modelled yet. That is normal. Without a name, its id will do.
    const wanted = c.world.places.flatMap((p) => {
      const path = folder(p.landmark ?? p.id);
      return path in found ? [{ pos: p.pos as XY, path, pad: padsOf(c.world).get(p.landmark ?? p.id) }] : [];
    });
    const lap = c.world.meta.xMax - c.world.meta.xMin, rivers = c.world.lines.filter((l) => l.type === 'river');
    all = await Promise.all(wanted.map(async ({ pos, path, pad }): Promise<Standing> => {
      const landmark = (await found[path]()).default;
      return { landmark, stand: standAt(landmark, pos, rivers, lap), levelFt: 0, models: [], shown: null, stale: true, pad };
    }));
    stops = [
      layGround(laidAt),
      c.terrain.onRefine((x0, y0, x1, y1) => {
        for (const s of all) {
          const [x, y] = s.stand.pos, r = s.landmark.sizeFt / FEET_PER_MILE;
          if (y + r > y0 && y - r < y1 && [-lap, 0, lap].some((k) => x + k + r > x0 && x + k - r < x1)) s.stale = true;
        }
      }),
      c.bus.on('quality', renew), // phones get lighter models
    ];
  },
  update({ dt, altitudeMiles }) {
    const { space, camera } = ctx, reseat = (waited += dt) > RESEAT_EVERY;
    if (reseat) waited = 0;
    let built = false;
    for (const s of all) {
      if (s.stale && (reseat || s.shown === null)) findLevel(s);
      const size = sizeFactor(s.landmark, space.propScale, altitudeMiles) * s.stand.grow, miles = milesTo(space, camera.position, s.stand.pos, s.levelFt);
      const level = levelFor(miles, (s.landmark.sizeFt / FEET_PER_MILE) * size, s.shown?.level ?? null);
      if (!s.models[level] && !built) { s.models[level] = build(s, level); built = true; } // one a frame
      const m = s.models[level]?.ready ? s.models[level]! : s.shown ?? s.models.find((o) => o?.ready);
      if (!m) continue;
      if (s.shown && s.shown !== m) {
        s.shown.object.visible = false;
        if (!s.models.includes(s.shown)) free(s.shown);
      }
      s.shown = m;
      if (m.stale) seat(s, m);
      const { object, riders } = m, tall = space.exaggeration / size;
      object.visible = true;
      object.scale.setScalar(size / FEET_PER_MILE);
      space.toScene(s.stand.pos, s.levelFt, object.position);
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
  },
  restyle: renew,
  dispose() { renew(); for (const s of all) if (s.shown) free(s.shown); for (const stop of stops) stop(); all = []; },
};
export default landmarks;
