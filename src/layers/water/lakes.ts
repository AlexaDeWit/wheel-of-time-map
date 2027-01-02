// Lakes: a flat sheet per lake at its own height, with neighbours joined into one mesh. The ground around it rises through the sheet and cuts the shore.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, type NodeMaterial } from 'three/webgpu';
import { Discard, attribute, clamp, float, fwidth, int, max, min, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import { Biome, FEET_PER_MILE, type Ctx, type Region, type StylePack, type XY } from '../../contracts';
import { hollowsIn, waterRadius } from '../../core/hollows';
import { datedLakes, type DatedLake } from '../../core/reshape/dated';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';
import { modelAt, pull, sceneUniforms, sight, styledMaterial, surface, toClip } from '../../core/shader';

const CELLS = 28, MOST_CELLS = 96;

/** The sides of a ring that it runs along twice, there and back: the way over to an island, which is no shore. */
export function seamsOf(ring: readonly XY[]): Set<number> {
  const at = new Map(ring.map(([x, y], i) => [`${x},${y},${ring[(i + ring.length - 1) % ring.length]}`, i]));
  return new Set(ring.flatMap(([x, y], i) => { const back = at.get(`${ring[(i + ring.length - 1) % ring.length]},${x},${y}`); return back === undefined ? [] : [i]; }));
}
/** Miles inside a ring, negative outside. */
export function insideBy(ring: readonly XY[], x: number, y: number, seams?: ReadonlySet<number>): number {
  let best = Infinity, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j], ax = a[0], ay = a[1], bx = b[0], by = b[1], dx = bx - ax, dy = by - ay; // a million sides are asked for while the map opens
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), u = x - ax - t * dx, v = y - ay - t * dy, far = u * u + v * v;
    if (far < best && !seams?.has(i)) best = far;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  best = Math.sqrt(best);
  return inside ? best : -best;
}

/** `level` in feet, or null in a world that doesn't record it: the lake then lies on the ground at `levelAt`. */
interface Lake { mid: XY; levelAt: XY; level: number | null; at: number[]; shore: number[]; index: number[] }
/** Lakes within reach of each other: one draw call. */
interface Group { mesh: Mesh<BufferGeometry, NodeMaterial>; mid: XY; lakes: Lake[]; /** The place that is gone once there is water here. */ after?: string; /** A lake that the story fills, and how full it is, 0 to 1. */ tide?: { of: DatedLake; full: number } }
const REACH = 250;
/** Seconds that the story takes to fill a lake, or to empty it. */
const FILLS = 9, DRAINS = 2;

export class Lakes {
  private readonly groups: Group[] = [];
  private material!: NodeMaterial;
  /** The same, but not drawn a little nearer than it is: that would flood plates of ice a few feet high. */
  private exact!: NodeMaterial;
  private stale = true;
  private readonly unwatch: () => void;
  private readonly lap: number;

  constructor(private readonly ctx: Ctx) {
    this.restyle(ctx.style);
    const lap = this.lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    this.lay(ctx.world.regions.filter((r) => r.type === 'lake'), lap);
    for (const h of hollowsIn(ctx.world.places)) {
      const r = waterRadius(h) * 1.02, ring = Array.from({ length: 48 }, (_, i): XY => [h.x + r * Math.cos((i * Math.PI) / 24), h.y + r * Math.sin((i * Math.PI) / 24)]);
      this.lay([{ rings: [ring], levelsFt: [h.waterFt] }], lap, h.place);
    }
    for (const d of datedLakes(ctx.world)) this.lay([{ rings: [d.ring], levelsFt: [d.levelFt] }], lap, undefined, { of: d, full: d.full(story.now) ? 1 : 0 });
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }

  private lay(regions: readonly Pick<Region, 'rings' | 'levelsFt'>[], lap: number, after?: string, tide?: Group['tide']) {
    const { ctx } = this, lakes: Lake[] = [];
    for (const region of regions) for (const [k, raw] of region.rings.entries()) {
      if (raw.length < 3) continue;
      const ring = raw.map(([x, y]): XY => [x - Math.round((x - raw[0][0]) / lap) * lap, y]);
      const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const mid: XY = [(x0 + x1) / 2, (y0 + y1) / 2], side = Math.max(x1 - x0, y1 - y0) * 1.1;
      // A long thin lake needs cells smaller than it is wide: about twice its area over its shoreline.
      let area = 0, around = 0;
      ring.forEach(([ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % ring.length];
        area += (ax * by - bx * ay) / 2;
        around += Math.hypot(bx - ax, by - ay);
      });
      const width = (2 * Math.abs(area)) / around;
      if (!(width > 0)) continue;
      const cells = Math.min(MOST_CELLS, Math.max(CELLS, Math.ceil((side / width) * 2), Math.ceil(side / 6))), cell = side / cells;
      const at: number[] = [], shore: number[] = [], index: number[] = [], seams = seamsOf(ring);
      let deepest = -Infinity, levelAt = mid;
      for (let r = 0; r <= cells; r++) for (let c = 0; c <= cells; c++) {
        const x = (c - cells / 2) * cell, y = (cells / 2 - r) * cell, d = insideBy(ring, mid[0] + x, mid[1] + y, seams);
        if (d > deepest) { deepest = d; levelAt = [mid[0] + x, mid[1] + y]; }
        at.push(x, 0, -y);
        shore.push(d);
      }
      for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) {
        const a = r * (cells + 1) + c, b = a + cells + 1;
        if (Math.max(shore[a], shore[a + 1], shore[b], shore[b + 1]) > 0) index.push(a, b, a + 1, a + 1, b, b + 1);
      }
      lakes.push({ mid, levelAt, level: region.levelsFt?.[k] ?? null, at, shore, index });
    }
    const east = (a: XY, b: XY) => b[0] - a[0] - Math.round((b[0] - a[0]) / lap) * lap;
    while (lakes.length) {
      const { mid } = lakes[0], near = lakes.filter((l) => Math.hypot(east(mid, l.mid), l.mid[1] - mid[1]) < REACH);
      const at: number[] = [], shore: number[] = [], index: number[] = [];
      for (const l of near) {
        lakes.splice(lakes.indexOf(l), 1);
        const base = shore.length, dx = east(mid, l.mid), dz = mid[1] - l.mid[1];
        for (let i = 0; i < l.at.length; i += 3) at.push(l.at[i] + dx, 0, l.at[i + 2] + dz);
        for (const d of l.shore) shore.push(d);
        for (const i of l.index) index.push(i + base);
      }
      const g = new BufferGeometry().setIndex(index)
        .setAttribute('position', new Float32BufferAttribute(at, 3)).setAttribute('aIn', new Float32BufferAttribute(shore, 1));
      const mesh = new Mesh(g, after ? this.exact : this.material);
      mesh.renderOrder = 1;
      this.groups.push({ mesh, mid, lakes: near, after, tide });
      ctx.scene.add(mesh);
    }
  }

  restyle(style: StylePack) {
    this.material?.dispose();
    this.exact?.dispose();
    const lake = new Color(style.biomeColor[Biome.Lake]), flat = modelAt(vec3(positionGeometry.x, 0, positionGeometry.z));
    const at = vec3(flat.x, positionGeometry.y.mul(sceneUniforms.uExaggeration), flat.z), vScene = varying(at), vIn = varying(attribute<'float'>('aIn', 'float'));
    const make = (clip: ReturnType<typeof toClip>) => styledMaterial({
      clip, transparent: true, depthWrite: false,
      color: () => {
        const alpha = clamp(vIn.div(max(fwidth(vIn), 1e-6)).add(0.5), 0, 1).toVar(), { miles, dir } = sight(at);
        Discard(alpha.lessThanEqual(0));
        const s = surface(vScene, miles, { shore: min(0, vIn.negate()), biomeA: int(Biome.Lake), baseColor: vec3(lake.r, lake.g, lake.b) });
        const c = style.shade.water(s, clamp(vIn.mul(60), 0, 300), float(0)).toVar();
        return vec4(style.shade.haze(c.rgb, miles, dir), alpha);
      },
    });
    this.material = make(toClip(at).add(pull(0.004)));
    this.exact = make(toClip(at));
    for (const { mesh, after } of this.groups) mesh.material = after ? this.exact : this.material;
  }

  /** Feet above sea level of a lake that comes with the story, for whoever walks into it. The bed of every other lies just under its water. */
  feetAt([x, y]: XY): number | null {
    for (const { mid, tide } of this.groups) if (tide?.full) {
      const at = x - Math.round((x - mid[0]) / this.lap) * this.lap;
      if (Math.hypot(at - mid[0], y - mid[1]) < 20 && insideBy(tide.of.ring, at, y) > 0) return levelOf(tide);
    }
    return null;
  }

  update(dt = 0) {
    const { space, terrain } = this.ctx;
    for (const { mesh, mid, lakes, after, tide } of this.groups) {
      let moved = this.stale;
      if (after && story.settled) mesh.visible = stateOf(after, story.now) === 'gone'; // as the ground does
      if (tide) {
        const will = tide.of.full(story.now), want = will && !story.settled ? tide.full : Number(will), was = tide.full;
        tide.full = want > was ? Math.min(want, was + dt / FILLS) : Math.max(want, was - dt / DRAINS);
        mesh.visible = tide.full > 0;
        moved ||= tide.full !== was;
        lakes[0].level = levelOf(tide);
      }
      if (moved) {
        const at = mesh.geometry.getAttribute('position');
        let i = 0;
        for (const l of lakes) {
          const h = (l.level === null ? terrain.elevFt(l.levelAt) + 2 : l.level + 1) / FEET_PER_MILE;
          for (const end = i + l.shore.length; i < end; i++) at.setY(i, h);
        }
        at.needsUpdate = true;
        mesh.geometry.computeBoundingSphere();
        mesh.geometry.boundingSphere!.radius += 10; // room for its height
      }
      space.toScene(mid, 0, mesh.position);
    }
    this.stale = false;
  }

  dispose() {
    this.unwatch();
    for (const { mesh } of this.groups) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.material.dispose();
    this.exact.dispose();
  }
}

/** It fills quickly while only the deepest part is wet, and ever more slowly as it spreads. */
const levelOf = ({ of, full }: { of: DatedLake; full: number }) => of.bedFt + (of.levelFt - of.bedFt) * (1 - (1 - full) ** 2);
