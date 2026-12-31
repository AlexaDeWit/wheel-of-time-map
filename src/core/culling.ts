import { Frustum, Matrix4, Sphere, Vector3, type PerspectiveCamera } from 'three';
import { FEET_PER_MILE, type Culling, type Group, type Solid, type Space, type Terrain, type XY } from '../contracts';
import { GroundCache } from './groundcache';
import { BINS, Horizon, type Ground } from './horizon';

const TAU = Math.PI * 2;
const GROUND_BELOW = 20;   // miles above ground up to which hills are worth testing
const SOLIDS_BELOW = 2;    // the same for buildings
const SOLIDS_WITHIN = 0.5; // miles. Farther ones hide hardly anything the near ones don't
const FILL_MS = 1;

interface Town { solids: readonly Solid[]; pos: XY; radius: number }

/** ctx.culling. The app calls update() once a frame, after the camera, exaggeration and prop scale are set. */
export class SkylineCulling implements Culling {
  /** For the smoothness check. */
  readonly stats = { ms: 0, asked: 0, offScreen: 0, hidden: 0 };
  /** `?cull=off` in the address: only skip what is off screen, to compare pictures. */
  occlusion = true;
  private readonly horizon = new Horizon();
  private readonly cache: GroundCache;
  private readonly towns = new Set<Town>();
  private readonly frustum = new Frustum();
  private readonly matrix = new Matrix4();
  private readonly sphere = new Sphere();
  private readonly eye = new Vector3();
  private readonly at = { x: 0, y: 0, z: 0 };
  private active = false;
  private stale = true;
  private clear = Infinity;
  private camera!: PerspectiveCamera;

  constructor(private readonly space: Space, terrain: Terrain, lap: number) {
    this.cache = new GroundCache(terrain);
    terrain.onRefine((minX, minY, maxX, maxY) => {
      for (const shift of [-lap, 0, lap]) this.cache.forget(minX + shift, minY, maxX + shift, maxY);
    });
  }

  addSolids(solids: readonly Solid[]) {
    if (!solids.length) return () => {};
    const pos = solids[0].pos, radius = Math.max(...solids.map((s) => Math.hypot(s.pos[0] - pos[0], s.pos[1] - pos[1])));
    const town = { solids, pos, radius };
    this.towns.add(town);
    return () => { this.towns.delete(town); };
  }

  /** `clear` is the camera's height above the ground, in scene units. The skyline waits until a layer asks. */
  update(camera: PerspectiveCamera, clear: number) {
    const { stats } = this;
    stats.ms = stats.asked = stats.offScreen = stats.hidden = 0;
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    this.eye.copy(camera.position);
    this.camera = camera;
    this.clear = clear;
    this.stale = true;
  }

  private build() {
    this.stale = false;
    this.active = this.occlusion && this.clear < GROUND_BELOW;
    if (!this.active) return;
    const start = performance.now(), { space, eye, horizon, cache, camera } = this;
    cache.update(space.toWorld(eye.x, eye.z), FILL_MS);
    const ground: Ground = { at: (d) => cache.at(d), low: (x, z) => cache.low(x, z) * space.exaggeration - eye.y };
    // Under the ground nothing has a skyline.
    if (ground.at(0) && ground.low(0, 0) > 0) this.active = false;
    else {
      const [from, bins] = binsInView(camera);
      horizon.begin(camera.near, Math.min(camera.far, GroundCache.reach), from, bins, ground);
      if (this.clear < SOLIDS_BELOW) this.addNearSolids();
      horizon.finish();
    }
    this.stats.ms = performance.now() - start;
  }

  private addNearSolids() {
    const { space, eye, at, horizon } = this, within = SOLIDS_WITHIN;
    for (const { solids, pos, radius } of this.towns) {
      space.toScene(pos, 0, at);
      if (Math.hypot(at.x - eye.x, at.z - eye.z) > radius + within) continue;
      for (const s of solids) {
        space.toScene(s.pos, s.groundFt, at);
        const x = at.x - eye.x, z = at.z - eye.z;
        if (x * x + z * z > within * within) continue;
        horizon.box(x, z, s.widthFt / 2 / FEET_PER_MILE, s.depthFt / 2 / FEET_PER_MILE, s.turn, at.y + (s.heightFt / FEET_PER_MILE) * space.propScale - eye.y);
      }
    }
  }

  sees({ pos, radiusMiles, groundFt, sizeFt }: Group): boolean {
    const { space, stats, at, eye, sphere } = this, size = (sizeFt / FEET_PER_MILE) * space.propScale;
    stats.asked++;
    space.toScene(pos, groundFt[1], at);
    const top = at.y + size, low = (groundFt[0] / FEET_PER_MILE) * space.exaggeration, radius = radiusMiles + size;
    sphere.center.set(at.x, (top + low) / 2, at.z);
    sphere.radius = Math.hypot(radius, (top - low) / 2);
    if (!this.frustum.intersectsSphere(sphere)) { stats.offScreen++; return false; }
    const x = at.x - eye.x, z = at.z - eye.z;
    if (this.stale) this.build(); // uses `at` as well
    if (this.active && this.horizon.hides(x, z, radius, top - eye.y)) { stats.hidden++; return false; }
    return true;
  }
}

const ray = new Vector3();
/** The compass directions on screen, as a first bin and a count. All of them when looking nearly straight up or down. */
export function binsInView(camera: PerspectiveCamera): [from: number, bins: number] {
  camera.getWorldDirection(ray);
  const halfDiagonal = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(1, camera.aspect) / camera.zoom);
  if (Math.asin(Math.min(1, Math.abs(ray.y))) + halfDiagonal >= Math.PI / 2 - 0.02) return [0, BINS];
  const middle = Math.atan2(ray.x, -ray.z);
  let lo = 0, hi = 0;
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) {
    ray.set(x, y, 0.5).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld);
    let d = Math.atan2(ray.x, -ray.z) - middle;
    if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
    lo = Math.min(lo, d); hi = Math.max(hi, d);
  }
  return [Math.floor(((middle + lo) / TAU) * BINS) - 4, Math.ceil(((hi - lo) / TAU) * BINS) + 8];
}
