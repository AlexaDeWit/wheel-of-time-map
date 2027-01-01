// Every town on screen shares one instanced mesh per part and material, so the number of draw calls
// depends on how many kinds of part are in view and not on how many towns.
import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat, type BufferGeometry, type Material, type Scene } from 'three/webgpu';
import { attribute, float, int, ivec2, min, mix, select, textureLoad, vec3 } from 'three/tsl';
import type { Biome, Ctx, Placing, Role, StylePack } from '../../contracts';
import { instance, Instances, sceneUniforms, seedOf, turned, warm, type V4 } from '../../core/shader';
import { Use, USES, type Part } from './plan';
import { shape, type Shape } from './shapes';

const FT = 1 / 6000;
/** Town scales at which each part's ground height is stored. Between them it runs in a straight line. */
export const STOPS = [1, 3, 10, 40] as const;
/** Stored in place of a height where the ground is water. */
export const WET = -9;

/** Puts a part on the ground. Like seated() in core/shader.ts, but a town grows as one thing round its centre
 *  when the camera climbs. `towns` holds two texels a town: centre from the camera (x, z), town scale, camera
 *  height; then house swell, mark swell, growth. */
const placing = (towns: DataTexture): Placing => (p) => {
  const town = attribute<'vec2'>('aTown', 'vec2'), elev = attribute<'vec4'>('aElev', 'vec4'), { uExaggeration } = sceneUniforms, { axes, at } = instance();
  const texel = (x: number): V4 => textureLoad(towns, ivec2(int(x), int(town.x.add(0.5)))) as unknown as V4, t0 = texel(0), t1 = texel(1), ts = t0.z;
  const pair = select(ts.lessThan(3), elev.xy, select(ts.lessThan(10), elev.yz, elev.zw));
  const part = select(ts.lessThan(3), ts.sub(1).div(2), select(ts.lessThan(10), ts.sub(3).div(7), min(1, ts.sub(10).div(30))));
  // Water at one end: the part shrinks away towards it and keeps the height of the dry end.
  const wet0 = pair.x.lessThan(-5), wet1 = pair.y.lessThan(-5);
  const dry = select(wet0, select(wet1, 0, part), select(wet1, float(1).sub(part), 1));
  const ground = mix(select(wet0, pair.y, pair.x), select(wet1, pair.x, pair.y), part);
  const swell = select(town.y.lessThan(0.5), t1.y, select(town.y.lessThan(1.5), t1.x, 1));
  const flat = turned(axes, vec3(p.x, 0, p.z)).mul(vec3(1, uExaggeration, 1)), up = p.y.mul(axes[1].y).add(at.y).mul(t1.z);
  const local = flat.add(vec3(0, up, 0)).mul(swell).mul(ts).mul(dry);
  return {
    fromEye: local.add(vec3(t0.x.add(at.x.mul(ts)), ground.mul(uExaggeration).sub(t0.w), t0.y.add(at.z.mul(ts)))),
    axes, seed: seedOf(at), tint: attribute<'vec3'>('aTint', 'vec3').mul(attribute<'float'>('aBand', 'float')),
  };
};

/** One town's parts of one kind, ready to copy to the GPU. Sorted by use, then order. */
export interface Batch {
  /** Shape and role. Dyed parts of a shape share one white material and carry their colour themselves. */
  key: string;
  /** Never the same for two batches. */
  id: number;
  n: number;
  matrix: Float32Array; elev: Float32Array; tint: Float32Array; order: Float32Array;
  /** First index after each use. */
  ends: number[];
  part: Part[];
}
let made = 0;
const DYED = 'dyed';
const dye = new Color();
/** Colours each part: its own brightness, times its dye if it has one. */
export function colour(list: Batch[], style: StylePack) {
  const dyes = new Map<string, Color>();
  for (const b of list) b.part.forEach((p, i) => {
    const bar = p.mat.indexOf('|');
    let c = dyes.get(p.mat);
    if (!c) dyes.set(p.mat, (c = bar < 0 ? new Color(1, 1, 1) : new Color(style.biomeColor[Number(p.mat.slice(bar + 1)) as Biome])));
    dye.copy(c).multiplyScalar(p.shade).toArray(b.tint, i * 3);
  });
}
export function batches(parts: Part[]): Batch[] {
  const by = new Map<string, Part[]>();
  for (const p of parts) {
    const key = `${p.shape}/${p.mat.includes('|') ? DYED : p.mat}`, list = by.get(key);
    if (list) list.push(p); else by.set(key, [p]);
  }
  return [...by].map(([key, part]) => {
    part.sort((a, b) => a.use - b.use || a.order - b.order);
    const n = part.length, out: Batch = {
      key, id: ++made, n, part, matrix: new Float32Array(n * 16), elev: new Float32Array(n * 4), tint: new Float32Array(n * 3), order: new Float32Array(n), ends: new Array<number>(USES).fill(0),
    };
    part.forEach((p, i) => {
      const c = Math.cos(p.turn), s = Math.sin(p.turn), m = out.matrix, o = i * 16;
      m[o] = c * p.w * FT; m[o + 2] = s * p.w * FT;
      m[o + 5] = p.h * FT;
      m[o + 8] = -s * p.d * FT; m[o + 10] = c * p.d * FT;
      m[o + 12] = p.x * FT; m[o + 13] = p.up * FT; m[o + 14] = p.z * FT; m[o + 15] = 1;
      out.order[i] = p.order;
      for (let u: number = p.use; u < USES; u++) out.ends[u] = i + 1;
    });
    return out;
  });
}
/** Parts that lean with the ground instead of standing upright on it. */
export const LEANS: ReadonlySet<Shape> = new Set<Shape>(['curtain', 'field', 'strip', 'floor']);

/** How much of a town to draw. */
export interface Show { slot: number; houses: number; walls: number; fields: number; ground: number }
/** How many of a batch's parts have an order below `share`, within one use. */
export function upTo(b: Batch, use: Use, share: number): number {
  let lo = use === 0 ? 0 : b.ends[use - 1], hi = b.ends[use];
  const start = lo;
  if (share >= 1) return hi - lo;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (b.order[mid] < share) lo = mid + 1; else hi = mid; }
  return lo - start;
}

const EXTRA = { aElev: 4, aTown: 2, aTint: 3 };
class Bin {
  private count = 0;
  private mesh: Instances | null = null;
  constructor(private readonly scene: Scene, private readonly base: BufferGeometry, private material: Material) {}
  begin(need: number) {
    this.count = 0;
    if (need <= (this.mesh?.most ?? 0)) return;
    this.dispose();
    this.mesh = new Instances(this.base, this.material, Math.ceil(need * 1.4) + 16, EXTRA);
    this.mesh.matrixAutoUpdate = false;
    this.scene.add(this.mesh);
  }
  copy(b: Batch, from: number, n: number, slot: number, use: Use) {
    if (!n) return;
    const at = this.count, { matrices, extra } = this.mesh!, t = extra.aTown;
    matrices.set(b.matrix.subarray(from * 16, (from + n) * 16), at * 16);
    extra.aTint.set(b.tint.subarray(from * 3, (from + n) * 3), at * 3);
    extra.aElev.set(b.elev.subarray(from * 4, (from + n) * 4), at * 4);
    for (let i = 0; i < n; i++) { t[(at + i) * 2] = slot; t[(at + i) * 2 + 1] = use; }
    this.count += n;
  }
  end() { this.mesh?.show(this.count); }
  restyle(m: Material) { this.material = m; if (this.mesh) this.mesh.material = m; }
  dispose() { this.mesh?.removeFromParent(); this.mesh?.geometry.dispose(); this.mesh = null; }
}

export class Pool {
  private readonly bins = new Map<string, Bin>();
  private readonly materials = new Map<string, Material>();
  /** One part in each material, never drawn: it holds the material's shader ready. */
  private samples: Instances[] = [];
  readonly data: Float32Array;
  private readonly texture: DataTexture;
  constructor(private readonly ctx: Pick<Ctx, 'renderer' | 'camera' | 'scene'>, private style: StylePack, towns: number) {
    this.data = new Float32Array(Math.max(1, towns) * 8);
    this.texture = new DataTexture(this.data, 2, Math.max(1, towns), RGBAFormat, FloatType);
    this.texture.minFilter = this.texture.magFilter = NearestFilter;
  }
  private material(mat: string): Material {
    let m = this.materials.get(mat);
    if (!m) {
      const place = placing(this.texture);
      m = mat === DYED ? this.style.material('wall', { tint: `#${new Color(1, 1, 1).getHexString()}`, place }) : this.style.material(mat as Role, { place });
      this.materials.set(mat, m);
      const sample = new Instances(shape('block'), m, 1, EXTRA);
      sample.show(1);
      warm(sample, this.ctx);
      this.samples.push(sample);
    }
    return m;
  }
  /** Gets ready to draw these. */
  prepare(list: Batch[]) { for (const b of list) this.material(b.key.split('/')[1]); }
  /** Copies the chosen parts of the chosen towns to the GPU. */
  fill(shows: { batches: Batch[]; show: Show }[]) {
    type Run = [b: Batch, from: number, n: number, slot: number, use: Use];
    const runs = new Map<string, { n: number; list: Run[] }>();
    for (const { batches: list, show } of shows) for (const b of list) {
      for (let use: Use = 0; use < USES; use++) {
        const n = upTo(b, use, use === Use.House ? show.houses : use === Use.Wall ? show.walls : use === Use.Field ? show.fields : use === Use.Ground ? show.ground : 1);
        if (!n) continue;
        let r = runs.get(b.key);
        if (!r) runs.set(b.key, (r = { n: 0, list: [] }));
        r.n += n;
        r.list.push([b, use === 0 ? 0 : b.ends[use - 1], n, show.slot, use]);
      }
    }
    for (const [key, r] of runs) {
      let bin = this.bins.get(key);
      const [part, mat] = key.split('/') as [Shape, string];
      if (!bin) this.bins.set(key, (bin = new Bin(this.ctx.scene, shape(part), this.material(mat))));
      bin.begin(r.n);
      for (const run of r.list) bin.copy(...run);
      bin.end();
    }
    for (const [key, bin] of this.bins) if (!runs.has(key)) { bin.begin(0); bin.end(); }
  }
  /** Sends the towns' places and scales. Once a frame. */
  flush() { this.texture.needsUpdate = true; }
  restyle(style: StylePack) {
    this.style = style;
    this.forget();
    for (const [key, bin] of this.bins) bin.restyle(this.material(key.split('/')[1]));
  }
  dispose() {
    for (const b of this.bins.values()) b.dispose();
    this.forget();
    this.texture.dispose();
  }
  private forget() {
    for (const s of this.samples) s.geometry.dispose();
    for (const m of this.materials.values()) m.dispose();
    this.samples = [];
    this.materials.clear();
  }
}
