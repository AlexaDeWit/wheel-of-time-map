// Lakes: a flat sheet per lake at its own height, with neighbours joined into one mesh. The ground around it rises through the sheet and cuts the shore.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, type ShaderMaterial } from 'three';
import { Biome, FEET_PER_MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { styledMaterial } from '../../core/shader';

const CELLS = 28, MOST_CELLS = 96;

/** Miles inside a ring, negative outside. */
export function insideBy(ring: readonly XY[], x: number, y: number): number {
  let best = Infinity, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j], dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? best : -best;
}

/** `level` in feet, or null in a world that doesn't record it: the lake then lies on the ground at `levelAt`. */
interface Lake { mid: XY; levelAt: XY; level: number | null; at: number[]; shore: number[]; index: number[] }
/** Lakes within reach of each other: one draw call. */
interface Group { mesh: Mesh<BufferGeometry, ShaderMaterial>; mid: XY; lakes: Lake[] }
const REACH = 250;

export class Lakes {
  private readonly groups: Group[] = [];
  private material!: ShaderMaterial;
  private stale = true;
  private readonly unwatch: () => void;

  constructor(private readonly ctx: Ctx) {
    this.restyle(ctx.style);
    const lakes: Lake[] = [];
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    for (const region of ctx.world.regions) if (region.type === 'lake') for (const [k, raw] of region.rings.entries()) {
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
      const cells = Math.min(MOST_CELLS, Math.max(CELLS, Math.ceil((side / width) * 2))), cell = side / cells;
      const at: number[] = [], shore: number[] = [], index: number[] = [];
      let deepest = -Infinity, levelAt = mid;
      for (let r = 0; r <= cells; r++) for (let c = 0; c <= cells; c++) {
        const x = (c - cells / 2) * cell, y = (cells / 2 - r) * cell, d = insideBy(ring, mid[0] + x, mid[1] + y);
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
      const mesh = new Mesh(g, this.material);
      mesh.renderOrder = 1;
      this.groups.push({ mesh, mid, lakes: near });
      ctx.scene.add(mesh);
    }
    this.unwatch = ctx.terrain.onRefine(() => { this.stale = true; });
  }

  restyle(style: StylePack) {
    this.material?.dispose();
    this.material = styledMaterial({
      style, chunks: ['water'], transparent: true, depthWrite: false,
      uniforms: { uLake: { value: new Color(style.biomeColor[Biome.Lake]) } },
      vertex: /* glsl */ `
        attribute float aIn; varying vec3 vScene; varying float vIn;
        void main() {
          vec4 p = modelMatrix * vec4(position.x, 0.0, position.z, 1.0); p.y = position.y * uExaggeration; vScene = p.xyz; vIn = aIn;
          gl_Position = projectionMatrix * viewMatrix * p;
          gl_Position.z += projectionMatrix[3][2] * 0.004;
        }`,
      fragment: {
        head: 'varying vec3 vScene; varying float vIn; uniform vec3 uLake;',
        main: /* glsl */ `
          vec3 toEye = vScene - cameraPosition;
          float alpha = clamp(vIn / max(fwidth(vIn), 1e-6) + 0.5, 0.0, 1.0);
          if (alpha <= 0.0) discard;
          Surface s;
          s.world = worldAt(vScene); s.normal = vec3(0.0, 1.0, 0.0); s.elevFt = vScene.y / uExaggeration * 6000.0; s.slope = 0.0;
          s.shore = min(0.0, -vIn); s.trees = 0.0; s.guess = 0.0; s.viewMiles = length(toEye);
          s.biomeA = ${Biome.Lake}; s.biomeB = ${Biome.Lake}; s.biomeMix = 0.0; s.baseColor = uLake;
          vec4 c = styleWater(s, clamp(vIn * 60.0, 0.0, 300.0), 0.0);
          gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), alpha);`,
      },
    });
    for (const { mesh } of this.groups) mesh.material = this.material;
  }

  update() {
    const { space, terrain } = this.ctx;
    for (const { mesh, mid, lakes } of this.groups) {
      if (this.stale) {
        const at = mesh.geometry.getAttribute('position');
        let i = 0;
        for (const l of lakes) {
          const h = (l.level === null ? terrain.elevFt(l.levelAt) + 2 : l.level + 1) / FEET_PER_MILE;
          for (const end = i + l.shore.length; i < end; i++) at.setY(i, h);
        }
        at.needsUpdate = true;
        mesh.geometry.computeBoundingSphere();
        mesh.geometry.boundingSphere!.radius += 100; // room for exaggeration
      }
      space.toScene(mid, 0, mesh.position);
    }
    this.stale = false;
  }

  dispose() {
    this.unwatch();
    for (const { mesh } of this.groups) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    this.material.dispose();
  }
}
