// Every town on screen shares one instanced mesh per part and material, so the number of draw calls
// depends on how many kinds of part are in view and not on how many towns.
import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat, type BufferGeometry, type Material, type Scene } from 'three/webgpu';
import { abs, attribute, clamp, float, floor, fract, int, ivec2, length, min, mix, mod, renderGroup, select, textureLoad, uniform, vec3 } from 'three/tsl';
import type { Biome, Ctx, Placing, Role, StylePack } from '../../contracts';
import { instance, Instances, sceneUniforms, seedOf, turned, warm, type F, type V3, type V4 } from '../../core/shader';
import { SEEN as OWN } from './close';
import { Use, USES, type Mat, type Part } from './plan';
import { seedAt } from './random';
import { shape, type Shape } from './shapes';

const FT = 1 / 6000;
/** Town scales at which each part's ground height is stored. Between them it runs in a straight line. */
export const STOPS = [1, 3, 10, 40] as const;
/** Stored in place of a height where the ground is water. */
export const WET = -9;

// ---------- How parts grow ----------
// Nothing in a town may switch on or off where people can see it, so every part grows by itself, by its own
// distance from the eye. What a part is stays fixed once it is placed. What changes is in the table of rows and
// in `uSeen`. choose() in index.ts leaves out parts that come to nothing here, and must use the same numbers.
/** Feet from the eye at which something one foot big begins to show. */
export const uSeen = uniform(300).setGroup(renderGroup);
/** Parts of the same size start within this share of that distance, each at its own. */
const SPREAD = 0.2;
/** The last part of a town's share that is still growing. */
export const EASE = 0.3;
const ease = (v: F): F => { const t = clamp(v, 0, 1).toVar(); return t.mul(t).mul(float(3).sub(t.mul(2))); };
/** How far something has grown, 0 to 1: nothing where it begins to show, and all of it at half that distance. */
export const grown = (big: F, feet: F, seed: F): F => {
  const from = big.mul(uSeen).mul(float(1).sub(seed.mul(SPREAD)));
  return ease(from.sub(feet).div(from.mul(0.5)));
};
/** The same for one of a town's far parts, which shows while its order is within the share its district draws. */
const within = (order: F, share: F): F => ease(share.mul(1 + EASE).sub(order).div(share.mul(EASE)));

/** Stands for Use.Ground in aLod for ground laid close by. Its aElev holds other things: the height of the ground
 *  under it, that of the far tile it lies on, and how that tile leans along the part's width and depth. */
const LAYERED = 5;
export const layered = (p: Part) => p.use === Use.Ground && !!p.far;

/** Puts a part on the ground. Like seated() in core/shader.ts, but a town grows as one thing round its centre
 *  when the camera climbs. `towns` holds three texels a row: centre from the camera (x, z), town scale, camera
 *  height; then house swell, mark swell, growth, how far its near parts have come in; then the shares of its houses and fields.
 *  A part's own numbers, aLod: order if it is a far house or field, else the size it is seen at, below 0 for
 *  panes; height from afar over its own; base from afar in miles; row, use and seed packed into one. */
const placing = (towns: DataTexture): Placing => (p0) => {
  const lod = attribute<'vec4'>('aLod', 'vec4'), elev = attribute<'vec4'>('aElev', 'vec4'), paint = attribute<'vec4'>('aTint', 'vec4'), band = attribute<'float'>('aBand', 'float');
  const { uExaggeration } = sceneUniforms, { axes, at } = instance();
  const code = floor(lod.w).toVar(), seed = fract(lod.w), row = floor(code.div(8)), use = code.sub(row.mul(8)).toVar();
  const texel = (x: number): V4 => (textureLoad(towns, ivec2(int(x), int(row.add(0.5)))) as unknown as V4).toVar(), t0 = texel(0), t1 = texel(1), t2 = texel(2), ts = t0.z;
  const pair = select(ts.lessThan(3), elev.xy, select(ts.lessThan(10), elev.yz, elev.zw));
  const part = select(ts.lessThan(3), ts.sub(1).div(2), select(ts.lessThan(10), ts.sub(3).div(7), min(1, ts.sub(10).div(30))));
  // Water at one end: the part shrinks away towards it and keeps the height of the dry end.
  const wet0 = pair.x.lessThan(-5), wet1 = pair.y.lessThan(-5);
  const dry = select(wet0, select(wet1, 0, part), select(wet1, float(1).sub(part), 1));
  const laid = use.equal(LAYERED);
  const stored = mix(select(wet0, pair.y, pair.x), select(wet1, pair.x, pair.y), part);
  const rootAt = (height: F) => vec3(t0.x.add(at.x.mul(ts)), height.mul(uExaggeration).sub(t0.w), t0.y.add(at.z.mul(ts)));
  const feet = length(rootAt(select(laid, elev.y, stored))).div(ts.mul(FT)).toVar();
  const own = grown(float(OWN), feet, seed).mul(t1.w).toVar(); // how far a near part is from standing in for a far one
  const root = rootAt(select(laid, mix(elev.y, elev.x, own), stored)).toVar();
  const shows = select(lod.x.equal(0), 1, grown(abs(lod.x), feet, seedOf(at)).mul(t1.w));
  const size = select(use.equal(Use.House), within(lod.x, t2.x), select(use.equal(Use.Field), within(lod.x, t2.y), shows)).toVar();
  // Doors and windows grow each round its own middle, which shapes.ts packs into the brightness.
  const pane = lod.x.lessThan(0).and(use.equal(Use.Wall)), packed = band.sub(2), middle = vec3(floor(packed).add(0.5).div(64).sub(0.5), fract(packed), p0.z);
  const p = select(pane, mix(middle, p0, size), p0.mul(size)) as unknown as V3;

  const swell = select(use.lessThan(0.5), t1.y, select(use.lessThan(1.5), t1.x, 1));
  const level = turned(axes, vec3(p.x, 0, p.z)).mul(vec3(1, uExaggeration, 1)).toVar();
  const lean = p.x.mul(elev.z).add(p.z.mul(elev.w)).mul(uExaggeration);
  const flat = vec3(level.x, select(laid, mix(lean, level.y, own), level.y), level.z);
  const up = p.y.mul(axes[1].y).mul(mix(lod.y, 1, own)).add(mix(lod.z, at.y, own)).mul(t1.z);
  const local = flat.add(vec3(0, up, 0)).mul(swell).mul(ts).mul(select(laid, 1, dry));
  const unpack = vec3(mod(paint.w, 256), mod(floor(paint.w.div(256)), 256), floor(paint.w.div(65536))).div(127);
  return {
    fromEye: root.add(local), axes, seed,
    tint: mix(unpack.mul(unpack), paint.xyz, own).mul(select(pane, 1, band)),
  };
};

/** One town's parts of one kind, ready to copy to the GPU. Sorted by use, then order. */
export interface Batch {
  /** Shape and role. Dyed parts of a shape share one white material and carry their colour themselves. */
  key: string;
  /** Never the same for two batches. */
  id: number;
  n: number;
  matrix: Float32Array; elev: Float32Array; tint: Float32Array; lod: Float32Array; order: Float32Array;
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
  const of = (mat: Mat, shade: number) => {
    const bar = mat.indexOf('|');
    let c = dyes.get(mat);
    if (!c) dyes.set(mat, (c = bar < 0 ? new Color(1, 1, 1) : new Color(style.biomeColor[Number(mat.slice(bar + 1)) as Biome])));
    return dye.copy(c).multiplyScalar(shade);
  };
  /** Three square roots in one number, each in steps of 1/127. */
  const pack = (c: Color) => [c.b, c.g, c.r].reduce((n, v) => n * 256 + Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 127)), 0);
  for (const b of list) b.part.forEach((p, i) => {
    b.tint[i * 4 + 3] = pack(p.far ? of(p.far.mat, p.far.shade) : of(p.mat, p.shade));
    of(p.mat, p.shade).toArray(b.tint, i * 4);
  });
}
export function batches(parts: Part[]): Batch[] {
  const by = new Map<string, Part[]>();
  for (const p of parts) {
    const key = `${p.shape}/${p.mat.includes('|') ? DYED : p.mat}`, list = by.get(key);
    if (list) list.push(p); else by.set(key, [p]);
  }
  return [...by].map(([key, part]) => {
    // Near parts come in by size, so what is seen from furthest off goes first.
    for (const p of part) if (p.seen) p.order = 1 / p.seen;
    part.sort((a, b) => a.use - b.use || a.order - b.order);
    const n = part.length, out: Batch = {
      key, id: ++made, n, part, matrix: new Float32Array(n * 16), elev: new Float32Array(n * 4), tint: new Float32Array(n * 4), lod: new Float32Array(n * 4), order: new Float32Array(n), ends: new Array<number>(USES).fill(0),
    };
    part.forEach((p, i) => {
      const c = Math.cos(p.turn), s = Math.sin(p.turn), m = out.matrix, o = i * 16;
      m[o] = c * p.w * FT; m[o + 2] = s * p.w * FT;
      m[o + 5] = p.h * FT;
      m[o + 8] = -s * p.d * FT; m[o + 10] = c * p.d * FT;
      m[o + 12] = p.x * FT; m[o + 13] = p.up * FT; m[o + 14] = p.z * FT; m[o + 15] = 1;
      out.order[i] = p.order;
      const l = out.lod, q = i * 4, seed = seedAt(p);
      l[q] = p.use === Use.House || p.use === Use.Field ? p.order : p.shape.startsWith('front') ? -(p.seen ?? 0) : p.seen ?? 0;
      l[q + 1] = p.far ? p.far.h / p.h : 1; l[q + 2] = (p.far ? p.far.up : p.up) * FT; l[q + 3] = (layered(p) ? LAYERED : p.use) + Math.min(0.998, Math.max(0.002, seed)); // the row joins it when it is drawn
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

/** Numbers in a row of the towns' table. */
export const ROW = 12;
const EXTRA = { aElev: 4, aLod: 4, aTint: 4 };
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
  copy(b: Batch, from: number, n: number, slot: number) {
    if (!n) return;
    const at = this.count, { matrices, extra } = this.mesh!, l = extra.aLod;
    matrices.set(b.matrix.subarray(from * 16, (from + n) * 16), at * 16);
    extra.aTint.set(b.tint.subarray(from * 4, (from + n) * 4), at * 4);
    l.set(b.lod.subarray(from * 4, (from + n) * 4), at * 4);
    extra.aElev.set(b.elev.subarray(from * 4, (from + n) * 4), at * 4);
    for (let i = at; i < at + n; i++) l[i * 4 + 3] += slot * 8;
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
    this.data = new Float32Array(Math.max(1, towns) * ROW);
    this.texture = new DataTexture(this.data, ROW / 4, Math.max(1, towns), RGBAFormat, FloatType);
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
    type Run = [b: Batch, from: number, n: number, slot: number];
    const runs = new Map<string, { n: number; list: Run[] }>();
    for (const { batches: list, show } of shows) for (const b of list) {
      for (let use: Use = 0; use < USES; use++) {
        const n = upTo(b, use, use === Use.House ? show.houses : use === Use.Wall ? show.walls : use === Use.Field ? show.fields : use === Use.Ground ? show.ground : 1);
        if (!n) continue;
        let r = runs.get(b.key);
        if (!r) runs.set(b.key, (r = { n: 0, list: [] }));
        r.n += n;
        r.list.push([b, use === 0 ? 0 : b.ends[use - 1], n, show.slot]);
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
