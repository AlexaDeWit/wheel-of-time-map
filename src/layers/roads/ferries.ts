// Ferry landings where a road comes to water too wide for a plain bridge: a timber jetty on either bank. The
// traffic layer has the boats. Ours. The books tell of few great bridges, so a road across such a river needs a boat.
import { type Material, BoxGeometry, Matrix4 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { frameAt, putMesh } from '../../core/hull';
import { Instances, seated } from '../../core/shader';
import type { Source } from '../../core/solids';
import type { Crossing } from './crossings';
import { BOARDS, RAMP, ferriesAt, kitAt, kitSide, landingOf, toldOf } from './landings';

const FT = 1 / FEET_PER_MILE, NEAR = 5, PULL = 0.02;
/** Boxes of one landing in feet: middle along the road outwards from the bank, middle above the water, middle to the side, then sizes. */
type Box = readonly [out: number, up: number, side: number, long: number, tall: number, wide: number];
/** A jetty from `foot` feet in over the land to `head` feet out over the water. */
function jetty(head: number, foot: number): Box[] {
  const long = head + foot, n = Math.max(1, Math.round((long - 9) / 36));
  return [[(head - foot) / 2, BOARDS - 0.6, 0, long, 1.2, 18], ...Array.from({ length: n + 1 }, (_, i) => head - 3 - ((long - 9) * i) / n).flatMap((x) => [-9, 9].map((z): Box => [x, -3, z, 1.6, 20, 1.6])), [-foot - RAMP / 2, BOARDS - 0.6, 0, RAMP, 1.2, 18]];
}

export class Ferries {
  private readonly groups: { mesh: Instances; at: XY; c: Crossing; /** Towards the middle of the river, east and north. */ out: XY; boxes: readonly Box[]; shore: XY; foot: number }[] = [];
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
      const near = kitAt(c) && ctx.world.places.find((p) => p.id === toldOf(c)?.near), taken = near ? kitSide(land, near.pos, lap) : -1;
      for (const side of [0, 1] as const) {
        if (side === taken) continue; // the harbour there brings a landing of its own
        const [x, y] = land.ends[side], on = side ? -1 : 1, boxes = jetty(land.head, land.foot), mesh = new Instances(this.geometry, this.wood, boxes.length);
        mesh.visible = false;
        const at: XY = [x - Math.floor((x - xMin) / lap) * lap, y];
        this.groups.push({ mesh, at, c, out: [land.dir[0] * on, land.dir[1] * on], boxes, shore: [x, y], foot: land.foot });
        this.anchors.add(mesh, at, () => 0);
        ctx.scene.add(mesh);
      }
    }
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }
  /** Sets them on the water, whose height comes with the ground. */
  private seat() {
    const m = new Matrix4();
    for (const { mesh, c, shore: [x, y], foot, out: [ux, north], boxes } of this.groups) {
      const uz = -north, water = c.river.waterFt(c.downstream);
      // The last box is the ramp, which leads down to the ground there.
      const end = (foot + RAMP) * FT, down = Math.min(0, this.ctx.terrain.elevFt([x - ux * end, y - north * end]) - water - BOARDS);
      boxes.forEach(([out, up, aside, long, tall, wide], i) => {
        const fall = i === boxes.length - 1 ? down : 0;
        m.set(
          long * FT * ux, 0, -wide * FT * uz, (out * ux - aside * uz) * FT,
          -fall * FT, tall * FT, 0, (water + up + fall / 2) * FT,
          long * FT * uz, 0, wide * FT * ux, (out * uz + aside * ux) * FT,
          0, 0, 0, 1);
        mesh.setMatrixAt(i, m);
      });
      mesh.show(mesh.most);
    }
  }
  /** For laySolids(). */
  readonly solids: Source = (a, put) => {
    const { xMin, xMax } = this.ctx.world.meta;
    for (const { at, mesh } of this.groups) if (mesh.visible) putMesh(mesh, frameAt(a, at, 0, xMax - xMin, FEET_PER_MILE), a, put);
  };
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
