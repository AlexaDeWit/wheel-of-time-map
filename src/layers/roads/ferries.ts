// Ferry landings where a road comes to water too wide for a plain bridge: a timber jetty on either bank. The
// traffic layer has the boats. Ours. The books tell of few great bridges, so a road across such a river needs a boat.
import { type Material, BoxGeometry, Matrix4 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { Instances, seated } from '../../core/shader';
import type { Crossing } from './crossings';
import { ferriesAt, landingOf } from './landings';

const FT = 1 / FEET_PER_MILE, NEAR = 5, PULL = 0.02;
/** Boxes of one landing in feet: middle along the road outwards from the bank, middle above the water, middle to the side, then sizes. */
type Box = readonly [out: number, up: number, side: number, long: number, tall: number, wide: number];
const JETTY: readonly Box[] = [
  [70, 4.4, 0, 240, 1.2, 18], ...[-44, -8, 28, 64, 100, 136, 172, 187].flatMap((x) => [-9, 9].map((z): Box => [x, -3, z, 1.6, 20, 1.6])),
];

export class Ferries {
  private readonly groups: { mesh: Instances; c: Crossing; /** Towards the middle of the river, east and north. */ out: XY; /** Feet to draw it back where the water is narrow, so that ships can pass. */ back: number }[] = [];
  private readonly anchors = new Anchors();
  private readonly geometry = new BoxGeometry(1, 1, 1);
  private wood: Material;
  private stale = true;
  private wait = 0;
  private readonly unwatch: () => void;

  constructor(private readonly ctx: Ctx, all: readonly Crossing[]) {
    const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin;
    this.wood = ctx.style.material('wood', { place: seated });
    for (const c of ferriesAt(ctx, all)) {
      const land = landingOf(c, lap);
      for (const side of [0, 1] as const) {
        const [x, y] = land.ends[side], on = side ? -1 : 1, mesh = new Instances(this.geometry, this.wood, JETTY.length);
        mesh.visible = false;
        this.groups.push({ mesh, c, out: [land.dir[0] * on, land.dir[1] * on], back: 190 - land.head });
        this.anchors.add(mesh, [x - Math.floor((x - xMin) / lap) * lap, y], () => 0);
        ctx.scene.add(mesh);
      }
    }
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }
  /** Sets them on the water, whose height comes with the ground. */
  private seat() {
    const m = new Matrix4();
    for (const { mesh, c, out: [ux, north], back } of this.groups) {
      const uz = -north, water = c.river.waterFt(c.downstream);
      JETTY.forEach(([along, up, aside, long, tall, wide], i) => {
        const out = along - back;
        m.set(
          long * FT * ux, 0, -wide * FT * uz, (out * ux - aside * uz) * FT,
          0, tall * FT, 0, (water + up) * FT,
          long * FT * uz, 0, wide * FT * ux, (out * uz + aside * ux) * FT,
          0, 0, 0, 1);
        mesh.setMatrixAt(i, m);
      });
      mesh.show(mesh.most);
    }
  }
  update(dt: number) {
    if (!this.groups.length) return;
    this.wait -= dt;
    if (this.stale && this.wait <= 0) { this.seat(); this.stale = false; this.wait = 0.5; }
    this.anchors.update(this.ctx.space);
    const cam = this.ctx.camera.position;
    for (const { mesh } of this.groups) {
      const d = Math.hypot(mesh.position.x - cam.x, mesh.position.z - cam.z, cam.y);
      mesh.visible = d < NEAR;
      if (!mesh.visible) continue;
      // Above the river, which is pulled towards the eye: see bridges.ts.
      mesh.position.y += 0.003 * d;
      mesh.position.lerp(cam, PULL);
      mesh.scale.setScalar(1 - PULL);
    }
  }
  restyle(style: StylePack) {
    this.wood.dispose();
    this.wood = style.material('wood', { place: seated });
    for (const { mesh } of this.groups) mesh.material = this.wood;
  }
  dispose() {
    this.unwatch();
    for (const { mesh } of this.groups) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.wood.dispose(); this.geometry.dispose(); this.anchors.clear();
  }
}
