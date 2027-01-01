// Every town on screen shares one instanced mesh per part and material, so the number of draw calls
// depends on how many kinds of part are in view and not on how many towns.
import { Color, DataTexture, DynamicDrawUsage, FloatType, InstancedBufferAttribute, InstancedMesh, NearestFilter, RGBAFormat, type BufferGeometry, type Material, type Scene } from 'three';
import type { Biome, Role, StylePack } from '../../contracts';
import { Use, USES, type Part } from './plan';
import { placed } from './seat';
import { shape, type Shape } from './shapes';

const FT = 1 / 6000;
/** Town scales at which each part's ground height is stored. Between them it runs in a straight line. */
export const STOPS = [1, 3, 10, 40] as const;
/** Stored in place of a height where the ground is water. */
export const WET = -9;

const HEAD = /* glsl */ `
  uniform highp sampler2D uTowns;
  attribute vec4 aElev; attribute vec2 aTown; attribute float aBand;`;
// Texel 0: centre from the camera (x, z), town scale, camera height. Texel 1: house swell, mark swell, growth.
const PROJECT = /* glsl */ `
  vColor.rgb *= aBand;
  ivec2 tw = ivec2(0, int(aTown.x + 0.5));
  vec4 t0 = texelFetch(uTowns, tw, 0), t1 = texelFetch(uTowns, tw + ivec2(1, 0), 0);
  float ts = t0.z;
  vec2 pair = ts < 3.0 ? aElev.xy : ts < 10.0 ? aElev.yz : aElev.zw;
  float part = ts < 3.0 ? (ts - 1.0) / 2.0 : ts < 10.0 ? (ts - 3.0) / 7.0 : min(1.0, (ts - 10.0) / 30.0);
  // Water at one end: the part shrinks away towards it and keeps the height of the dry end.
  float dry = pair.x < -5.0 ? (pair.y < -5.0 ? 0.0 : part) : pair.y < -5.0 ? 1.0 - part : 1.0;
  if (pair.x < -5.0) pair.x = pair.y; else if (pair.y < -5.0) pair.y = pair.x;
  float swell = aTown.y < 0.5 ? t1.y : aTown.y < 1.5 ? t1.x : 1.0;
  mat3 townTurn = mat3(instanceMatrix);
  vec3 local = townTurn * vec3(transformed.x, 0.0, transformed.z) * vec3(1.0, uExaggeration, 1.0) + vec3(0.0, transformed.y * townTurn[1].y * t1.z, 0.0);
  local = (local + vec3(0.0, instanceMatrix[3].y * t1.z, 0.0)) * swell * ts * dry;
  vec3 fromEye = local + vec3(t0.x + instanceMatrix[3].x * ts, mix(pair.x, pair.y, part) * uExaggeration - t0.w, t0.y + instanceMatrix[3].z * ts);
  vec4 mvPosition = vec4(mat3(viewMatrix) * fromEye, 1.0);
  gl_Position = projectionMatrix * mvPosition;`;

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

class Bin {
  private size = 0;
  private count = 0;
  private mesh!: InstancedMesh;
  private elev!: InstancedBufferAttribute;
  private town!: InstancedBufferAttribute;
  constructor(private readonly scene: Scene, private readonly base: BufferGeometry, private material: Material) {}
  begin(need: number) {
    this.count = 0;
    if (need <= this.size) return;
    this.dispose();
    this.size = Math.ceil(need * 1.4) + 16;
    const g = this.base.clone(), of = (n: number) => new InstancedBufferAttribute(new Float32Array(this.size * n), n).setUsage(DynamicDrawUsage);
    g.setAttribute('aElev', (this.elev = of(4)));
    g.setAttribute('aTown', (this.town = of(2)));
    this.mesh = new InstancedMesh(g, this.material, this.size);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.instanceColor = of(3);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.scene.add(this.mesh);
  }
  copy(b: Batch, from: number, n: number, slot: number, use: Use) {
    if (!n) return;
    const at = this.count;
    this.mesh.instanceMatrix.array.set(b.matrix.subarray(from * 16, (from + n) * 16), at * 16);
    this.mesh.instanceColor!.array.set(b.tint.subarray(from * 3, (from + n) * 3), at * 3);
    this.elev.array.set(b.elev.subarray(from * 4, (from + n) * 4), at * 4);
    const t = this.town.array;
    for (let i = 0; i < n; i++) { t[(at + i) * 2] = slot; t[(at + i) * 2 + 1] = use; }
    this.count += n;
  }
  end() {
    if (!this.size) return;
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    for (const a of [this.mesh.instanceMatrix, this.mesh.instanceColor!, this.elev, this.town]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }
  restyle(m: Material) { this.material = m; if (this.size) this.mesh.material = m; }
  dispose() { if (this.size) { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.dispose(); } this.size = 0; }
}

export class Pool {
  private readonly bins = new Map<string, Bin>();
  private readonly materials = new Map<string, Material>();
  readonly data: Float32Array;
  private readonly texture: DataTexture;
  constructor(private readonly scene: Scene, private style: StylePack, towns: number) {
    this.data = new Float32Array(Math.max(1, towns) * 8);
    this.texture = new DataTexture(this.data, 2, Math.max(1, towns), RGBAFormat, FloatType);
    this.texture.minFilter = this.texture.magFilter = NearestFilter;
  }
  private material(mat: string): Material {
    let m = this.materials.get(mat);
    if (!m) {
      const plain = mat === DYED ? this.style.material('wall', { tint: `#${new Color(1, 1, 1).getHexString()}`, instanced: true }) : this.style.material(mat as Role, { instanced: true });
      m = placed(plain, 'town', { uTowns: { value: this.texture } }, HEAD, PROJECT);
      this.materials.set(mat, m);
    }
    return m;
  }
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
      if (!bin) this.bins.set(key, (bin = new Bin(this.scene, shape(part), this.material(mat))));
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
    for (const m of this.materials.values()) m.dispose();
    this.materials.clear();
    for (const [key, bin] of this.bins) bin.restyle(this.material(key.split('/')[1]));
  }
  dispose() {
    for (const b of this.bins.values()) b.dispose();
    for (const m of this.materials.values()) m.dispose();
    this.texture.dispose();
  }
}
