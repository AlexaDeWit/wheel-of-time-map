// Ferry landings where a road comes to water too wide for a plain bridge: a timber jetty on either bank, and a flat
// boat at one of them. Ours. The books tell of few great bridges, so a road across such a river needs a boat.
import { type Material, BoxGeometry, Matrix4 } from 'three/webgpu';
import { FEET_PER_MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { Anchors } from '../../core/anchors';
import { padsOf } from '../../core/pads';
import { isFilled } from '../../core/pad';
import { Instances, seated } from '../../core/shader';
import trade from '../../../world/trade.json';
import { isKeptOpen } from './bridges';
import { WIDEST } from './span';
import type { Crossing } from './crossings';

const FT = 1 / FEET_PER_MILE, NEAR = 5, PULL = 0.02;
/** Boxes of one landing in feet: middle along the road outwards from the bank, middle above the water, middle to the side, then sizes. */
type Box = readonly [out: number, up: number, side: number, long: number, tall: number, wide: number];
const JETTY: readonly Box[] = [
  [70, 4.4, 0, 240, 1.2, 18], ...[-44, -8, 28, 64, 100, 136, 172, 187].flatMap((x) => [-9, 9].map((z): Box => [x, -3, z, 1.6, 20, 1.6])),
];
const BOAT: readonly Box[] = [
  [218, 1, 0, 50, 2.4, 20], ...[-10, 10].map((z): Box => [218, 3.6, z, 50, 3, 1]), [244, 3, 0, 8, 1, 18], [192, 3, 0, 8, 1, 18],
];

/** Crossings that need a boat: water too wide for a plain bridge, or kept open for masts, with no great bridge of its own. */
export function ferriesAt({ world }: Pick<Ctx, 'world'>, all: readonly Crossing[]): Crossing[] {
  const lap = world.meta.xMax - world.meta.xMin, pads = [...padsOf(world).values()], spans = world.places.filter((p) => p.landmark?.includes('bridge'));
  const wide = all.filter((c) => (c.span > WIDEST || isKeptOpen(c)) && !isFilled(pads, c.x - Math.floor((c.x - world.meta.xMin) / lap) * lap, c.y)
    && !spans.some(({ pos: [x, y] }) => Math.hypot(c.x - x - Math.round((c.x - x) / lap) * lap, c.y - y) < 3));
  // Roads that come to the water together share one landing.
  return wide.filter((c, i) => !wide.slice(0, i).some((d) => d.river === c.river && Math.abs(d.downstream - c.downstream) < 0.1));
}
/** Where the road leaves the water on either side, in miles along it. Near a bend that is not half the span from the middle. */
export function banksOf({ road, along, river, downstream, span }: Crossing, lap: number): [from: number, to: number] {
  const near: { x: number; y: number; half: number }[] = [], reach = span * 2 + 0.2, mid = road.place(along);
  for (let s = Math.max(0, downstream - reach); s <= Math.min(river.length, downstream + reach); s += 0.01) {
    const p = river.place(s);
    near.push({ x: p.x - Math.round((p.x - mid.x) / lap) * lap, y: p.y, half: p.halfWidth });
  }
  const end = (way: 1 | -1) => {
    let s = along;
    for (const last = Math.min(span * 2, way > 0 ? road.length - along : along); Math.abs(s - along) < last; s += way * 0.004) {
      const p = road.place(s);
      if (!near.some((r) => Math.hypot(r.x - p.x, r.y - p.y) < r.half)) break;
    }
    return Math.max(0, Math.min(road.length, s));
  };
  return [end(-1), end(1)];
}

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
    // The traffic layer has boats of its own under way at some towns.
    const busy = trade.ferries.flatMap((f) => ctx.world.places.filter((p) => p.id === f.near));
    for (const c of ferriesAt(ctx, all)) for (const [side, shore] of banksOf(c, lap).entries()) {
      // Just where the road stops, which may bend on its way to the middle of the river.
      const { x, y } = c.road.place(shore), long = Math.hypot(x - c.x, y - c.y) || 1;
      const at: XY = [x - Math.floor((x - xMin) / lap) * lap, y], out: XY = [(c.x - x) / long, (c.y - y) / long];
      const mesh = new Instances(this.geometry, this.wood, !side && !busy.some((p) => Math.hypot(p.pos[0] - at[0], p.pos[1] - at[1]) < 3) ? JETTY.length + BOAT.length : JETTY.length);
      mesh.visible = false;
      this.groups.push({ mesh, c, out, back: Math.max(0, 190 - 0.13 * c.span * FEET_PER_MILE) });
      this.anchors.add(mesh, at, () => 0);
      ctx.scene.add(mesh);
    }
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }
  /** Sets them on the water, whose height comes with the ground. */
  private seat() {
    const m = new Matrix4();
    for (const { mesh, c, out: [ux, north], back } of this.groups) {
      const uz = -north, water = c.river.waterFt(c.downstream);
      [...JETTY, ...BOAT].slice(0, mesh.most).forEach(([along, up, aside, long, tall, wide], i) => {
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
