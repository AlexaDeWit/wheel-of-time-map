import type { Camera } from 'three/webgpu';
import { FEET_PER_MILE, type Space, type WorldMeta, type XY } from '../contracts';
import { globe } from './globe';
import { exaggerationAt, propScaleAt } from './scale';

const REBASE_AT = 256;  // miles from the origin before it moves, seen from high up
const NEAREST = 1;      // and from a street, where 32-bit positions must tell inches apart
// Origins are whole miles, so shader patterns stay exact.

export class MovingSpace implements Space {
  origin: XY = [0, 0];
  exaggeration = 2;
  propScale = 1;
  /** The origin without the jump of a lap at the seam, so shader patterns run on across it. */
  readonly patternOrigin = { x: 0, y: 0 };
  private readonly lap: number;
  private readonly listeners = new Set<(dx: number, dy: number) => void>();

  constructor(private readonly meta: WorldMeta) { this.lap = meta.xMax - meta.xMin; }

  /** Bring x into [xMin, xMax). */
  wrapX(x: number): number {
    const { xMin } = this.meta;
    return x - Math.floor((x - xMin) / this.lap) * this.lap;
  }

  /** Always gives the copy of `p` nearest to the origin, whichever way round the world that is. */
  toScene(p: XY, elevFt = 0, out = { x: 0, y: 0, z: 0 }) {
    const dx = p[0] - this.origin[0];
    out.x = dx - Math.round(dx / this.lap) * this.lap;
    out.y = (elevFt / FEET_PER_MILE) * this.exaggeration;
    out.z = this.origin[1] - p[1];
    return out;
  }

  toWorld(sceneX: number, sceneZ: number): XY {
    return [this.wrapX(this.origin[0] + sceneX), this.origin[1] - sceneZ];
  }

  /** The camera in the scene, for bend(). */
  private readonly eye = { x: 0, y: 0, z: 0 };
  /** Called by the app once the camera stands still for this frame. */
  settle({ position: { x, y, z } }: Camera) {
    Object.assign(this.eye, { x, y, z });
    globe?.look([this.origin[0] + x, this.origin[1] - z], y);
  }
  bend<P extends { x: number; y: number; z: number }>(at: P): P {
    if (!globe) return at;
    const { eye } = this;
    globe.seen(this.origin[0] + at.x, this.origin[1] - at.z, at.y, at);
    at.x += eye.x; at.y += eye.y; at.z += eye.z;
    return at;
  }

  onRebase(cb: (dx: number, dy: number) => void) {
    this.listeners.add(cb);
    return () => { this.listeners.delete(cb); };
  }

  /** Called by the app once a frame, after flight has placed the camera. clear: miles above the ground. */
  follow(camera: Camera, clear = Infinity) {
    const c = camera.position;
    this.exaggeration = globe ? 2 : exaggerationAt(c.y); // a globe shows at its edge how tall things are
    this.propScale = globe ? 1 : propScaleAt(c.y);
    if (Math.max(Math.abs(c.x), Math.abs(c.z)) < Math.min(REBASE_AT, Math.max(NEAREST, clear * 1000))) return;
    const dx = Math.round(c.x), dy = Math.round(-c.z);
    this.origin = [this.wrapX(this.origin[0] + dx), this.origin[1] + dy];
    this.patternOrigin.x += dx;
    this.patternOrigin.y += dy;
    c.x -= dx;
    c.z += dy;
    for (const cb of this.listeners) cb(dx, dy);
  }
}
