// Finds each model by folder name, stands it on the ground and swaps its detail by distance.
import { DoubleSide, ShaderMaterial, type BufferGeometry, type InstancedMesh, type Mesh, type Object3D } from 'three';
import { FEET_PER_MILE, type Ctx, type Layer, type StylePack, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { padsOf } from '../../core/pads';
import type { Pad } from '../../core/pad';
import { layGround } from '../../core/ground';
import { groundData, type Ground, type PlacedLandmark } from '../../landmarks/kit';
import { Footing, levelFor, milesTo, modelToWorld, sizeFactor, standAt, worldToModel, type Level, type Stand } from './place';

const RESEAT_EVERY = 0.5; // seconds, while tiles are streaming in
const PULL = 0.016;
const found = import.meta.glob<{ default: PlacedLandmark }>('../../landmarks/*/index.ts');
const folder = (id: string) => `../../landmarks/${id}/index.ts`;

interface Model { object: Object3D; riders: Object3D[]; stale: boolean }
interface Standing {
  landmark: PlacedLandmark; stand: Stand; levelFt: number; models: (Model | undefined)[]; shown: Level | null;
  stale: boolean; anchor: Anchors; pad?: Pad;
}
let ctx: Ctx;
let all: Standing[] = [];
let stops: (() => void)[] = [];
let waited = 0;

function free({ object }: Model) {
  object.removeFromParent();
  object.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    if ((mesh as InstancedMesh).isInstancedMesh) (mesh as InstancedMesh).dispose();
    mesh.geometry.dispose();
    // The pack owns and shares its own materials. The shaders built in the kit belong to one model.
    if (groundData(mesh).exaggerated && mesh.material instanceof ShaderMaterial) mesh.material.dispose();
  });
}
function clear() {
  for (const s of all) {
    for (const m of s.models) if (m) free(m);
    s.models = [];
    s.shown = null;
    s.anchor.clear();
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
  for (const m of s.models) if (m) m.stale = true;
}

function modelAt(s: Standing, level: Level, style: StylePack): Model {
  let m = s.models[level];
  if (!m) {
    const object = s.landmark.build(level, style, ctx.quality.tier !== 'low'), riders: Object3D[] = [];
    object.rotation.y = s.stand.turn;
    object.traverse((o) => { if (groundData(o).reseat) riders.push(o); });
    s.anchor.add(object, s.stand.pos, () => s.levelFt, false);
    ctx.scene.add(object);
    s.models[level] = m = { object, riders, stale: true };
  }
  if (m.stale) {
    const ground = groundOf(s);
    for (const o of m.riders) groundData(o).reseat!(ground);
    m.stale = false;
  }
  return m;
}

const footings = new WeakMap<BufferGeometry, Footing>();
/** The height of ground that a model has laid over the terrain, for the camera to stand on. */
function laidAt(p: XY): number | null {
  const { xMin, xMax } = ctx.world.meta;
  let top: number | null = null;
  for (const s of all) {
    if (s.shown === null) continue;
    const [x, z] = worldToModel(s.stand, p, xMax - xMin);
    if (Math.hypot(x, z) > s.landmark.sizeFt) continue;
    for (const o of s.models[s.shown]!.riders) {
      const mesh = o as Mesh;
      if (!mesh.isMesh || !groundData(o).exaggerated || (mesh.material as ShaderMaterial).side === DoubleSide) continue; // fog is no footing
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
      return { landmark, stand: standAt(landmark, pos, rivers, lap), levelFt: 0, models: [], shown: null, stale: true, anchor: new Anchors(), pad };
    }));
    stops = [
      layGround(laidAt),
      c.terrain.onRefine((x0, y0, x1, y1) => {
        for (const s of all) {
          const [x, y] = s.stand.pos, r = s.landmark.sizeFt / FEET_PER_MILE;
          if (y + r > y0 && y - r < y1 && [-lap, 0, lap].some((k) => x + k + r > x0 && x + k - r < x1)) s.stale = true;
        }
      }),
      c.bus.on('quality', clear), // phones get lighter models
    ];
  },
  update({ dt, altitudeMiles }) {
    const { space, camera } = ctx, reseat = (waited += dt) > RESEAT_EVERY;
    if (reseat) waited = 0;
    for (const s of all) {
      if (s.stale && (reseat || s.shown === null)) findLevel(s);
      const size = sizeFactor(s.landmark, space.propScale, altitudeMiles) * s.stand.grow, miles = milesTo(space, camera.position, s.stand.pos, s.levelFt);
      const level = levelFor(miles, (s.landmark.sizeFt / FEET_PER_MILE) * size, s.shown);
      if (s.shown !== null && s.shown !== level) s.models[s.shown]!.object.visible = false;
      const { object, riders } = modelAt(s, level, ctx.style), tall = space.exaggeration / size;
      s.shown = level;
      object.visible = true;
      object.scale.setScalar(size / FEET_PER_MILE);
      s.anchor.update(space);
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
  restyle: clear, // rebuilt in the new style on the next frame
  dispose() { clear(); for (const stop of stops) stop(); all = []; },
};
export default landmarks;
