// Every part of every town lies in one pool on the graphics card (core/picked.ts), in blocks of a few dozen. The
// page decides, a few times a second, how much of each district to show, and brings in the blocks that takes. The
// card decides for each part, every frame: in view or not, and how far it has grown.
import { Color, Vector2, Vector4, type BufferGeometry, type Camera, type Frustum, type Material, type Mesh } from 'three/webgpu';
import { Loop, abs, attribute, clamp, float, floor, fract, int, length, mix, mod, renderGroup, select, uniform, uniformArray, vec3 } from 'three/tsl';
import type { Biome, Ctx, Placing, Role, StylePack } from '../../contracts';
import { globe } from '../../core/globe';
import { Picked, type Thing } from '../../core/picked';
import { eyed, sceneUniforms, seedOf, turned, warm, type F, type V3 } from '../../core/shader';
import { SEEN as OWN } from './close';
import { Use, USES, type Mat, type Part } from './plan';
import { seedAt } from './random';
import { shape, type Shape } from './shapes';

const FT = 1 / 6000;
/** Stored in place of a height where the ground is water: nothing stands there. */
export const WET = -9;

// ---------- How parts grow ----------
// Nothing in a town may switch on or off where people can see it, so every part grows by itself, by its own
// distance from the eye. What a part is stays fixed once it is placed. What changes is in the row of its block and
// in `uSeen`. look() in index.ts leaves out blocks that come to nothing here, and must use the same numbers.
/** Feet from the eye at which something one foot big begins to show. */
export const uSeen = uniform(300).setGroup(renderGroup);
/** Feet from the eye at which houses have given way to the blocks of a quarter, and those to the blocks of a ward. */
export const uBlocks = uniform(new Vector2(15_000, 50_000)).setGroup(renderGroup);
/** A block has risen by this share of that distance, before the houses inside it begin to sink. */
export const RISEN = 0.8;
/** Height of the camera, in the scene's miles. */
const uEyeY = uniform(0).setGroup(renderGroup);
/** The sides of the view, from the eye. */
const sides = Array.from({ length: 6 }, () => new Vector4()), uSides = uniformArray(sides, 'vec4').setGroup(renderGroup);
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
/** What blocks replace sinks into the ground between RISEN and all of a distance, each at its own. */
const sunk = (feet: F, by: F, seed: F): F => ease(feet.div(by).sub(float(RISEN).add(seed.mul(0.1))).div(1 - RISEN - 0.1));
/** And they rise just before. */
const risen = (feet: F, by: F, seed: F): F => ease(feet.div(by).sub(float(RISEN - 0.2).add(seed.mul(0.1))).div(0.1));
/** The same as grown() for one of a town's far parts, which shows while its order is within the share its district draws. */
const within = (order: F, share: F): F => select(share.greaterThan(0), ease(share.mul(1 + EASE).sub(order).div(share.mul(EASE))), 0);

/** Stands for Use.Ground in a part's use for ground laid close by. Its heights hold other things: the height of the ground
 *  under it, that of the far tile it lies on, and how that tile leans along the part's width and depth. */
const LAYERED = 7;
const layered = (p: Part) => p.use === Use.Ground && !!p.far;

/** Numbers in a part, of which some are named here. In groups of four, as the card reads them:
 *  its axis along its width, and its height; its axis along its depth, and how high it stands;
 *  x and z from the town's centre in miles, its kind, its order; the ground under it, and three more numbers for LAYERED;
 *  its colour, and its colour from afar packed into one; then the size it is seen at (below 0 for panes), height
 *  from afar over its own, base from afar in miles, and use and seed packed into one. */
export const PART = 24, AT = { wide: 0, tall: 3, deep: 4, up: 7, x: 8, z: 9, kind: 10, order: 11, ground: 12, tint: 16, far: 19, seen: 20, use: 23 } as const;
/** Numbers in a block's row: the town's centre from the camera (x, z), one that is free, 1 if it shows; two
 *  that are free, growth, how far its near parts have come in; then 1 if its houses may show, and the shares of its fields, ground and walls. */
export const ROW = 12;

/** Where a part stands from the eye, and what distance has made of it. */
function standing({ own: [ax, az, place, elev, paint, lod], slot: [t0, t1, t2] }: Thing) {
  const { uExaggeration } = sceneUniforms, at = vec3(place.x, az.w, place.y);
  const use = floor(lod.w).toVar() as F, seed = fract(lod.w);
  const laid = use.equal(LAYERED), dry = laid.or(elev.x.greaterThan(-5)), stored = elev.x;
  const rootAt = (height: F) => vec3(t0.x.add(at.x), height.mul(uExaggeration).sub(uEyeY), t0.y.add(at.z));
  const feet = length(rootAt(select(laid, elev.y, stored))).div(FT).toVar();
  const own = grown(float(OWN), feet, seed).mul(t1.w).toVar() as F; // how far a near part is from standing in for a far one
  const root = rootAt(select(laid, mix(elev.y, elev.x, own), stored)).toVar() as V3;
  const shows = select(lod.x.equal(0), 1, grown(abs(lod.x), feet, seedOf(at)).mul(t1.w)).toVar();
  const shared = (share: F) => within(place.w, share);
  const size = select(use.equal(Use.House), select(t2.x.greaterThan(0), float(1).sub(sunk(feet, uBlocks.x, seed)), 0), select(use.equal(Use.Quarter), risen(feet, uBlocks.x, seed).mul(float(1).sub(sunk(feet, uBlocks.y, seed))), select(use.equal(Use.Ward), risen(feet, uBlocks.y, seed), select(use.equal(Use.Field), shared(t2.y), select(use.equal(Use.Ground), shows.mul(shared(t2.z)), select(use.equal(Use.Wall), shows.mul(t2.w), shows)))))).toVar() as F;
  // Houses and blocks keep their width, and rise from the ground or sink into it. Grass is too thin for that.
  const stands = use.equal(Use.House).or(use.greaterThan(4.5).and(use.lessThan(6.5))).and(ax.w.greaterThan(4 * FT));
  return { ax, az, elev, paint, lod, t1, use, seed, laid, dry, own, root, size, stands };
}
/** The card's choice: out of sight or not grown at all, or else its own kind. */
function pick(t: Thing) {
  const { ax, az, lod, root: flat, size, dry } = standing(t), root = globe ? eyed(flat).toVar() : flat, seen = size.greaterThan(0.004).and(dry).toVar() as any;
  const wide = length(ax.xz).add(length(az.xz)).mul(0.5), high = ax.w.mul(lod.y.max(1)).add(az.w.max(lod.z)), reach = wide.add(high).toVar();
  Loop(6, ({ i }: any) => { const side = uSides.element(i) as any; seen.assign(seen.and(side.xyz.dot(root).add(side.w).greaterThan(reach.negate()))); });
  return select(seen, int(t.own[2].z), int(-1)) as any;
}
/** Puts a part on the ground. A town covers the same ground from every height. Houses too
 *  small to tell apart give way to blocks in their place. */
const placing = (pool: Picked): Placing => (p0) => {
  const { uExaggeration } = sceneUniforms, band = attribute<'float'>('aBand', 'float');
  const { ax, az, elev, paint, lod, t1, use, seed, laid, own, root, size, stands } = standing(pool.thing());
  const axes: [V3, V3, V3] = [ax.xyz, vec3(0, ax.w, 0), az.xyz];
  // Doors and windows grow each round its own middle, which shapes.ts packs into the brightness.
  const pane = lod.x.lessThan(0).and(use.equal(Use.Wall)), packed = band.sub(2), middle = vec3(floor(packed).add(0.5).div(64).sub(0.5), fract(packed), p0.z);
  const p = select(pane, mix(middle, p0, size), vec3(p0.x, p0.y, p0.z).mul(vec3(select(stands, 1, size), size, select(stands, 1, size)))) as unknown as V3;

  const level = turned(axes, vec3(p.x, 0, p.z)).mul(vec3(1, uExaggeration, 1)).toVar();
  const lean = p.x.mul(elev.z).add(p.z.mul(elev.w)).mul(uExaggeration);
  const flat = vec3(level.x, select(laid, mix(lean, level.y, own), level.y), level.z);
  const up = p.y.mul(ax.w).mul(mix(lod.y, 1, own)).add(mix(lod.z, az.w, own).mul(select(stands, size, 1))).mul(t1.z);
  const local = flat.add(vec3(0, up, 0));
  const unpack = vec3(mod(paint.w, 256), mod(floor(paint.w.div(256)), 256), floor(paint.w.div(65536))).div(127);
  return {
    fromEye: root.add(local), axes, seed,
    tint: mix(unpack.mul(unpack), paint.xyz, own).mul(select(pane, 1, band)),
  };
};

/** Parts of a town that come and go together, ready to send. Sorted by use, then order. */
export interface Stock {
  n: number; data: Float32Array<ArrayBuffer>;
  /** Does each part lean with the ground, and is it ground laid close by? And the floor tiles that parts lie on. */
  leans: Uint8Array; layered: Uint8Array; on: (Part | undefined)[];
  /** The parts themselves, to colour them again. What is built close by is built anew instead, as they take much memory. */
  part: Part[] | null;
  /** First part after each use. */
  ends: number[];
  /** For each block of parts: its place on the card, or -1, and whether it has changed since it was sent. */
  slots: Int32Array; stale: Uint8Array;
  /** The blocks that show now. */
  shown: number[]; /** When it last showed. */ seen: number;
}
/** Parts in a block. */
export const BLOCK = 32;
const blank = new Float32Array(BLOCK * PART);
const DYED = 'dyed', dye = new Color();
const keyOf = (p: Part) => `${p.shape}/${p.mat.includes('|') ? DYED : p.mat}`;
/** Colours each part: its own brightness, times its dye if it has one. Dyed parts share one white material. */
export function colour({ data, stale }: Stock, part: Part[], style: StylePack) {
  const dyes = new Map<string, Color>();
  const of = (mat: Mat, shade: number) => {
    const bar = mat.indexOf('|');
    let c = dyes.get(mat);
    if (!c) dyes.set(mat, (c = bar < 0 ? new Color(1, 1, 1) : new Color(style.biomeColor[Number(mat.slice(bar + 1)) as Biome])));
    return dye.copy(c).multiplyScalar(shade);
  };
  const root = (v: number) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 127));
  part.forEach((p, i) => {
    const o = i * PART, far = p.far ? of(p.far.mat, p.far.shade) : of(p.mat, p.shade);
    data[o + AT.far] = (root(far.b) * 256 + root(far.g)) * 256 + root(far.r); // square roots, each in steps of 1/127
    of(p.mat, p.shade).toArray(data, o + AT.tint);
  });
  stale.fill(1);
}
/** Gets parts ready, a few at a time. `kind` gives the number of a shape and its material. */
export function* stockSteps(part: Part[], kind: (key: string) => number): Generator<void, Stock> {
  // Near parts come in by size, so what is seen from furthest off goes first.
  for (const p of part) if (p.seen) p.order = 1 / p.seen;
  part.sort((a, b) => a.use - b.use || a.order - b.order);
  const n = part.length, blocks = Math.ceil(n / BLOCK), leans = new Uint8Array(n), laid = new Uint8Array(n), data = new Float32Array(n * PART), ends = new Array<number>(USES).fill(0);
  for (let i = 0; i < n; i++) {
    if (i % 256 === 255) yield;
    const p = part[i], c = Math.cos(p.turn), s = Math.sin(p.turn), o = i * PART;
    data[o] = c * p.w * FT; data[o + 2] = s * p.w * FT; data[o + AT.tall] = p.h * FT;
    data[o + AT.deep] = -s * p.d * FT; data[o + AT.deep + 2] = c * p.d * FT; data[o + AT.up] = p.up * FT;
    data[o + AT.x] = p.x * FT; data[o + AT.z] = p.z * FT; data[o + AT.kind] = kind(keyOf(p)); data[o + AT.order] = p.order;
    data[o + AT.seen] = p.use === Use.House || p.use === Use.Field || p.use >= Use.Quarter ? 0 : p.shape.startsWith('front') ? -(p.seen ?? 0) : p.seen ?? 0;
    data[o + AT.seen + 1] = p.far ? p.far.h / p.h : 1; data[o + AT.seen + 2] = (p.far ? p.far.up : p.up) * FT;
    data[o + AT.use] = (layered(p) ? LAYERED : p.use) + Math.min(0.998, Math.max(0.002, seedAt(p)));
    for (let u: number = p.use; u < USES; u++) ends[u] = i + 1;
    leans[i] = +LEANS.has(p.shape); laid[i] = +layered(p);
  }
  return { n, part, data, ends, leans, layered: laid, on: part.map((p) => p.on), slots: new Int32Array(blocks).fill(-1), stale: new Uint8Array(blocks), shown: [], seen: 0 };
}
/** Parts that lean with the ground instead of standing upright on it. */
const LEANS: ReadonlySet<Shape> = new Set<Shape>(['curtain', 'field', 'strip', 'floor']);

/** How much of a stock to draw, by use. */
export interface Show { houses: number; quarters?: number; wards?: number; walls: number; fields: number; ground: number }
/** How many of a stock's parts have an order below `share`, within one use. */
export function upTo({ ends, data }: Stock, use: Use, share: number): number {
  let lo = use === 0 ? 0 : ends[use - 1], hi = ends[use];
  const start = lo;
  if (share >= 1) return hi - lo;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (data[mid * PART + AT.order] < share) lo = mid + 1; else hi = mid; }
  return lo - start;
}

/** Blocks on the card at once: all of a great city, and everything near the camera in full. */
const BLOCKS = { low: 5_500, mid: 8_000, high: 12_000 } as const;
/** The most of one kind in view at once. */
const ROOM = { low: 14_000, mid: 20_000, high: 32_000 } as const;
/** Kinds there can be: a shape and its material each. */
const KINDS = 104;

export class Pool {
  readonly picked: Picked;
  private readonly most: number;
  private readonly kinds = new Map<string, number>();
  private readonly materials = new Map<string, Material>();
  /** How many blocks that show hold each kind. */
  private readonly held = new Int32Array(KINDS);
  private readonly stocks = new Set<Stock>();
  private now = 0;
  private some = false;
  constructor(private readonly ctx: Pick<Ctx, 'renderer' | 'camera' | 'scene' | 'quality'>, private style: StylePack) {
    const { tier } = ctx.quality;
    this.most = ROOM[tier];
    this.picked = new Picked({ slots: BLOCKS[tier], perSlot: BLOCK, own: PART / 4, slot: ROW / 4, shapes: [], most: KINDS, room: ROOM[tier], pick });
    this.picked.flush(ctx.renderer); // the buffers are made now, not on the way
  }
  private material(mat: string, mesh: Mesh<BufferGeometry>) {
    let m = this.materials.get(mat);
    if (m) { mesh.material = m; return; }
    const place = placing(this.picked);
    m = mat === DYED ? this.style.material('wall', { tint: `#${new Color(1, 1, 1).getHexString()}`, place }) : this.style.material(mat as Role, { place });
    this.materials.set(mat, m);
    mesh.material = m;
    warm(mesh, this.ctx); // other shapes of this material share its shader
  }
  /** The number of a shape and its material. Makes them ready the first time. */
  kind = (key: string): number => {
    let k = this.kinds.get(key);
    if (k === undefined) {
      if (this.kinds.size === KINDS) { console.error(`No room for ${key}: raise KINDS in settlements/pool.ts`); return 0; }
      const [part, mat] = key.split('/') as [Shape, string], mesh = this.picked.add(shape(part));
      this.kinds.set(key, (k = this.kinds.size));
      this.material(mat, mesh);
      this.ctx.scene.add(mesh);
    }
    return k;
  };
  /** Shows so much of a stock from now on, or none of it. */
  want(s: Stock, show: Show | null) {
    for (const b of s.shown) { this.hold(s, b, -1); this.picked.rows[s.slots[b] * ROW + 3] = 0; }
    s.shown.length = 0;
    if (!show) return;
    s.seen = ++this.now;
    this.stocks.add(s);
    let last = -1;
    for (let use: Use = 0; use < USES; use++) {
      const n = upTo(s, use, use === Use.House ? show.houses : use === Use.Wall ? show.walls : use === Use.Field ? show.fields : use === Use.Ground ? show.ground : use === Use.Quarter ? show.quarters ?? 0 : use === Use.Ward ? show.wards ?? 0 : 1), from = use === 0 ? 0 : s.ends[use - 1];
      if (n) for (let b = Math.max(last + 1, Math.floor(from / BLOCK)); b * BLOCK < from + n; b++) {
        last = b;
        if (s.slots[b] < 0) { s.slots[b] = this.room(s); s.stale[b] = 1; }
        if (s.slots[b] >= 0) { s.shown.push(b); this.hold(s, b, 1); }
      }
    }
  }
  private hold(s: Stock, b: number, by: number) { for (let i = b * BLOCK; i < Math.min(s.n, (b + 1) * BLOCK); i++) this.held[s.data[i * PART + AT.kind]] += by; }
  /** A place for a block. When all are taken, what has not shown for longest makes way. */
  private room(mine: Stock): number {
    const slot = this.picked.take();
    if (slot >= 0) return slot;
    let freed = 0;
    for (const s of [...this.stocks].sort((a, b) => a.seen - b.seen)) {
      if (freed > this.picked.rows.length / ROW / 20) break;
      if (s === mine) continue;
      const on = new Set(s.shown);
      s.slots.forEach((at, b) => { if (at >= 0 && !on.has(b)) { this.picked.give(at); s.slots[b] = -1; freed++; } });
      if (!on.size) this.stocks.delete(s);
    }
    return this.picked.take();
  }
  /** Takes a stock off the card for good. */
  drop(s: Stock) {
    this.want(s, null);
    s.slots.forEach((at) => { if (at >= 0) this.picked.give(at); });
    s.slots.fill(-1);
    this.stocks.delete(s);
  }
  /** Sets the rows of what shows of a stock, and sends what has changed in it. Every frame. */
  place(s: Stock, row: Float32Array) {
    const { rows } = this.picked, size = BLOCK * PART;
    for (const b of s.shown) {
      const at = s.slots[b];
      rows.set(row, at * ROW);
      this.some = true;
      if (!s.stale[b]) continue;
      s.stale[b] = 0;
      const part = s.data.subarray(b * size, (b + 1) * size);
      if (part.length < size) { // the rest are none
        blank.fill(0); blank.set(part);
        for (let o = part.length; o < size; o += PART) { blank[o + AT.use] = Use.Field; blank[o + AT.order] = 9; }
      }
      this.picked.send(at, part.length < size ? blank : part);
    }
  }
  /** How much the card drew, as a share of `cap` triangles or of the room for one kind, whichever is fuller. */
  async fullness(cap: number): Promise<number> {
    const each = await this.picked.counted(this.ctx.renderer);
    return Math.max(this.picked.triangles / cap, Math.max(...each) / this.most);
  }
  /** Lets the card pick. Once a frame, after place(). */
  flush(camera: Camera, view: Frustum) {
    uEyeY.value = camera.position.y;
    view.planes.forEach(({ normal: n, constant }, i) => sides[i].set(n.x, n.y, n.z, constant + n.dot(camera.position)));
    if (!this.some) { this.picked.rest(); return; }
    this.some = false;
    this.picked.flush(this.ctx.renderer);
    this.picked.meshes.forEach((m, k) => { m.visible = this.held[k] > 0; });
  }
  restyle(style: StylePack) {
    this.style = style;
    const old = [...this.materials.values()];
    this.materials.clear();
    for (const [key, k] of this.kinds) this.material(key.split('/')[1], this.picked.meshes[k]);
    for (const m of old) m.dispose();
  }
  dispose() {
    this.picked.dispose(this.ctx.renderer);
    for (const m of this.materials.values()) m.dispose();
  }
}
