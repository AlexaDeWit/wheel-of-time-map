// Plain stone bridges over narrow rivers: rows of one arch, one draw call a bridge, only the nearest few.
import { type Material, BufferGeometry, ExtrudeGeometry, Matrix4, Shape } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { spans } from '../../core/ground';
import { frameAt, putMesh } from '../../core/hull';
import { Instances, seated } from '../../core/shader';
import type { Source } from '../../core/solids';
import type { Crossing } from './crossings';
import { isKeptOpen, toldOf } from './landings';
import { WIDEST } from './span';

const ARCH_FT = 60, WIDE_FT = 34, DECK_FT = 26, HUMP_FT = 10, NEAR = 14;
/** Arches at each end that slope down to the bank and sink into it. */
const RAMP = 2;
const PULL = 0.02;

/** One arch, in feet: x along the bridge from -30 to 30, the deck at y = DECK_FT, footings well below water. */
function arch(): BufferGeometry {
  const h = ARCH_FT / 2, s = new Shape();
  s.moveTo(-h, -40);
  s.lineTo(-h, DECK_FT + 4);
  s.lineTo(h, DECK_FT + 4);
  s.lineTo(h, -40);
  s.lineTo(h - 6, -40);
  s.lineTo(h - 6, 0);
  s.absellipse(0, 0, h - 6, DECK_FT - 5, 0, Math.PI, false, 0);
  s.lineTo(-h + 6, -40);
  s.closePath();
  return new ExtrudeGeometry(s, { depth: WIDE_FT, bevelEnabled: false, curveSegments: 8 })
    .translate(0, 0, -WIDE_FT / 2).scale(1 / FEET_PER_MILE, 1 / FEET_PER_MILE, 1 / FEET_PER_MILE);
}

/** One arch of a bridge, k arches from the middle with `half` arches of water each way: a gentle hump over
 *  the water, then straight down to the bank. `rise` is in feet, `tilt` in feet a foot. */
export function seatOf(k: number, half: number): { rise: number; tilt: number } {
  const out = Math.abs(k) - half;
  return out < 0
    ? { rise: HUMP_FT * (1 - (k / half) ** 2), tilt: (-2 * k * HUMP_FT) / (half * half) / ARCH_FT }
    : { rise: (-DECK_FT * out) / RAMP, tilt: (-Math.sign(k) * DECK_FT) / RAMP / ARCH_FT };
}

export class Bridges {
  private readonly groups: { at: XY; mesh: Instances; c: Crossing }[] = [];
  private readonly anchors = new Anchors();
  private readonly geometry = arch();
  private stone!: Material;
  private stale = true;
  private wait = 0;
  private readonly unwatch: () => void;

  constructor(private readonly ctx: Ctx, all: Crossing[]) {
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    // No plain bridge near one with its own model, where the books have a ferry, or over the way of tall ships.
    const taken = ctx.world.places.filter((p) => p.landmark?.includes('bridge') || /\bferry\b/i.test(`${p.name} ${p.look} ${p.terrain}`));
    const mine = all.filter((c) => c.span <= WIDEST && !isKeptOpen(c) && !toldOf(c) && !taken.some(({ pos: [x, y] }) =>
      Math.hypot(c.x - x - Math.round((c.x - x) / lap) * lap, c.y - y) < 3));
    const stone = this.material(ctx.style);
    for (const c of mine) {
      const n = this.arches(c), at: XY = [c.x - Math.floor((c.x - ctx.world.meta.xMin) / lap) * lap, c.y];
      const mesh = new Instances(this.geometry, stone, n);
      mesh.visible = false;
      this.groups.push({ at, mesh, c });
      this.anchors.add(mesh, at, () => 0);
      ctx.scene.add(mesh);
    }
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }

  private material(style: StylePack) { return (this.stone = style.material('stone', { place: seated })); }
  private arches(c: Crossing) { return Math.ceil((c.span * FEET_PER_MILE) / ARCH_FT) + 2 * RAMP; }

  private seat() {
    const m = new Matrix4();
    for (const { mesh, c } of this.groups) {
      const ft = c.river.waterFt(c.downstream), n = mesh.most, step = ARCH_FT / FEET_PER_MILE;
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2, { rise, tilt } = seatOf(k, n / 2 - RAMP);
        // Columns: along the road (tilted with the hump), up, across, then the seat.
        m.set(
          c.dx, 0, c.dy, k * step * c.dx,
          tilt, 1, 0, (ft + rise) / FEET_PER_MILE,
          -c.dy, 0, c.dx, -k * step * c.dy,
          0, 0, 0, 1);
        mesh.setMatrixAt(i, m);
      }
      mesh.show(n);
    }
  }

  /** For laySolids(). */
  readonly solids: Source = (a, put) => {
    const { xMin, xMax } = this.ctx.world.meta;
    for (const { at, mesh } of this.groups) if (mesh.visible) putMesh(mesh, frameAt(a, at, 0, xMax - xMin, FEET_PER_MILE), a, put);
  };
  /** Height for layGround(): the deck at a point, or null beside every bridge and for an eye that is under it. */
  deckFt([x, y]: XY, eyeFt?: number): number | null {
    const { xMin, xMax } = this.ctx.world.meta, lap = xMax - xMin;
    for (const { at, mesh, c } of this.groups) {
      let ex = x - at[0];
      ex -= Math.round(ex / lap) * lap;
      const ey = y - at[1], along = ((ex * c.dx + ey * c.dy) * FEET_PER_MILE) / ARCH_FT;
      const aside = Math.abs(ex * c.dy - ey * c.dx) * FEET_PER_MILE;
      if (aside > WIDE_FT / 2 || Math.abs(along) > mesh.most / 2) continue;
      // On the arch as drawn.
      const n = mesh.most, k = Math.min(n - 1, Math.floor(along + n / 2)) - (n - 1) / 2, { rise, tilt } = seatOf(k, n / 2 - RAMP);
      const water = c.river.waterFt(c.downstream);
      return spans(water + rise + (tilt * ARCH_FT * (along - k) + DECK_FT + 4), () => Math.max(water, this.ctx.terrain.elevFt([x, y])), eyeFt);
    }
    return null;
  }

  update(dt: number) {
    this.wait -= dt;
    if (this.stale && this.wait <= 0) { this.seat(); this.stale = false; this.wait = 0.5; }
    this.anchors.update(this.ctx.space);
    const cam = this.ctx.camera.position;
    // Only the nearest few, so a land full of streams stays inside the phone budget.
    const near = this.groups.map((g) => ({ g, d: Math.hypot(g.mesh.position.x - cam.x, g.mesh.position.z - cam.z, cam.y) })).sort((a, b) => a.d - b.d);
    near.forEach(({ g: { mesh }, d }, i) => {
      mesh.visible = i < 6 && d < NEAR;
      if (!mesh.visible) return;
      // The river is lifted and pulled towards the eye (see ribbons.ts), so do a little more to stay above it.
      // Shrinking towards the camera looks the same and is nearer.
      mesh.position.y += 0.003 * d;
      mesh.position.lerp(cam, PULL);
      mesh.scale.setScalar(1 - PULL);
    });
  }
  restyle(style: StylePack) {
    this.stone.dispose();
    const m = this.material(style);
    for (const { mesh } of this.groups) mesh.material = m;
  }
  dispose() {
    this.unwatch();
    for (const { mesh } of this.groups) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.stone.dispose();
    this.geometry.dispose();
    this.anchors.clear();
  }
}
