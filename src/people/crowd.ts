// Draws a crowd. Each look is one shape in three degrees of detail, and each of those is one draw call for everybody who
// wears it. The card bends the shape: it reads the bones' table (rig.ts) at each person's own moment of a movement, so
// a walking crowd costs the page a few numbers for each person in view.
import { Color, Frustum, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, BufferAttribute, Mesh, StorageBufferAttribute, Vector3, type Material, type Camera, type Node } from 'three/webgpu';
import { sightOf } from '../core/view';
import { attribute, cos, dot, float, floor, int, mix, mod, normalGeometry, normalize, renderGroup, select, sin, storage, uniform, uniformArray, vec3, vec4 } from 'three/tsl';
import type { Ctx, Placing, StylePack } from '../contracts';
import { warm, type F, type V3, type V4 } from '../core/shader';
import { DYES, SLOTS, dyeIndex, type Cloth, type Dye, type Slot } from './dyes';
import { MOMENTS } from './rig';
import type { Skin } from './shape';

const FT = 1 / 6000;
/** Seconds in which somebody goes over from one movement to another, and the most moments that a table of bones may have. */
const SHIFTS = 0.35, ROWS = 4096;
/** A figure shows its fine shape above so many pixels tall, its middle one above so many, and nothing below the last. */
const PIXELS = { low: [260, 44, 4], mid: [170, 32, 3], high: [130, 26, 2.5] } as const;

const force = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('level'); // for looking at one degree of detail from close by
const packs = import.meta.glob<{ default: Cloth }>('../styles/*/cloth.ts');
/** The style's dyes for people. A style without its own borrows Woven's. */
export const clothOf = async (style: string): Promise<Cloth> => (await (packs[`../styles/${style}/cloth.ts`] ?? packs['../styles/woven/cloth.ts'])()).default;

/** The bones of everybody in a crowd: how many, and their movements, as bake() gives them. */
export interface Bones { count: number; table: Float32Array }
/** A shape in its three degrees of detail, and its height as modelled, in feet. */
export interface Model { id: string; tall: number; levels: readonly [Skin, Skin, Skin] }
export interface Person {
  model: string;
  /** Feet from the crowd's own middle, y up, and the way they face: 0 is +z, and more is to the left. */
  x: number; y: number; z: number; yaw: number;
  tall: number; /** Feet across, for what is much wider than it is tall, such as a bird in flight. It counts for how far off one still sees it. */ wide?: number; /** Width against what their height gives. */ girth: number;
  /** Row of the movement in the table, where in it they are (0 to 1), and how many rounds they make in a second. */
  move: number; beat: number; pace: number;
  dyes: Partial<Record<Slot, Dye>>; /** 0 to 1. */ seed: number;
  /** In a room: the day and the lamplight on them, and how much more comes from +x than from -x, and from +z than from -z. See Placing. */
  lit?: [day: number, lamp: number, x: number, z: number];
  /** The moment they go over from, and how far they are: see shift(). */ was?: { row: number; done: number };
  /** 0 to 1: how far they have come up, for somebody who arrives in view. All the way if not given. */ here?: number;
}
interface Kind { model: Model; people: Member[]; meshes: Mesh<InstancedBufferGeometry>[]; buffers: (InstancedInterleavedBuffer | null)[]; shown: number[] }
interface Member extends Person { ink: [number, number] }

const packed = (d: Person['dyes'], from: number): number => { let n = 0; for (let i = 3; i >= 0; i--) n = n * 64 + dyeIndex[d[SLOTS[from + i]] ?? 'undyed']; return n; };

/** Lets somebody go over into another movement without a jump. */
export function shift(p: Person, move: number, pace: number, beat = 0) { p.was = { row: p.move * MOMENTS + (Math.round(p.beat * MOMENTS) % MOMENTS), done: 0 }; p.move = move; p.pace = pace; p.beat = beat; }

export class Crowd {
  /** Where its middle is in the scene, in miles. */
  readonly at = new Vector3();
  /** What the last frame drew. */
  readonly stats = { people: 0, triangles: 0, calls: 0 };
  /** Over 1, people show only from nearer by. */
  sparse = 1;
  /** How far a figure reaches from its middle, against its height. A beast with spread wings is much wider than it is high. */
  wide = 0.8;
  private readonly kinds = new Map<string, Kind>();
  private readonly material: Material;
  private readonly eye = uniform(new Vector3()).setGroup(renderGroup);
  private readonly dyes: ReturnType<typeof uniformArray>;
  /** Numbers for each of them. */ private readonly own: number;
  private readonly frustum = new Frustum(); private readonly v = new Vector3();

  constructor(private readonly ctx: Pick<Ctx, 'renderer' | 'scene' | 'camera' | 'quality'>, style: StylePack, cloth: Cloth, private readonly bones: Bones, /** They are in the rooms of a building, which are drawn before the world and have light of their own. */ private readonly indoors = false) {
    this.own = indoors ? 16 : 12;
    this.dyes = uniformArray(DYES.map((d) => { const c = new Color(cloth[d]); return new Vector3(c.r, c.g, c.b); }), 'vec3').setGroup(renderGroup) as any;
    this.material = style.material('sail', { tint: `#${new Color(1, 1, 1).getHexString()}`, place: this.placing() }); // the sails' cloth is seen from both sides
  }
  private placing(): Placing {
    const { count, table } = this.bones, rows = storage(new StorageBufferAttribute(table, 4), 'vec4', table.length / 4).toReadOnly() as any;
    return (p0) => {
      const a = attribute<'vec4'>('aWho', 'vec4'), b = attribute<'vec4'>('aHow', 'vec4'), c = attribute<'vec4'>('aInk', 'vec4'), which = attribute<'vec4'>('aBones', 'vec4') as any, share = attribute<'vec4'>('aShares', 'vec4') as any, paint = attribute<'vec2'>('aPaint', 'vec2');
      // Two moments of the table, and how far they are from the one to the other.
      const k = b.w as F, base = (row: F) => int(row.add(0.5)).mul(count * 3), from = base(mod(b.z, ROWS) as F).toVar() as any, to = base(floor(b.z.div(ROWS)) as F).toVar() as any;
      const row = (r: number): V4 => ['x', 'y', 'z', 'w'].map((s) => { const at = int(which[s]).mul(3).add(r); return mix(rows.element(from.add(at)), rows.element(to.add(at)), k).mul(share[s]) as any; }).reduce((x: any, y: any) => x.add(y)) as V4;
      const r0 = row(0).toVar() as V4, r1 = row(1).toVar() as V4, r2 = row(2).toVar() as V4, p = vec4(p0, 1);
      const s = sin(a.w), o = cos(a.w), size = b.xyx.mul(c.w).mul(FT).toVar() as V3;
      const turned = (v: V3): V3 => { const w = v.mul(size); return vec3(w.x.mul(o).add(w.z.mul(s)), w.y, w.z.mul(o).sub(w.x.mul(s))); };
      const own = (x: 'x' | 'y' | 'z') => turned(vec3(r0[x], r1[x], r2[x])).toVar() as V3;
      const slot = mod(paint.x, 4) as F, four = select(paint.x.lessThan(4), c.x, c.y) as F, one = mod(floor(four.div(select(slot.lessThan(0.5), 1, select(slot.lessThan(1.5), 64, select(slot.lessThan(2.5), 4096, 262144))))), 64);
      const axes = [own('x'), own('y'), own('z')] as [V3, V3, V3];
      let indoors;
      if (this.indoors) {
        const lit = attribute<'vec4'>('aLit', 'vec4'), n = normalGeometry, out = normalize(axes[0].mul(n.x).add(axes[1].mul(n.y)).add(axes[2].mul(n.z)));
        indoors = lit.xy.mul(out.x.mul(lit.z).add(out.z.mul(lit.w)).add(out.y.mul(0.16)).add(1).max(0.25)) as unknown as Node<'vec2'>;
      }
      return {
        ...(indoors && { indoors }), fromEye: this.eye.add(a.xyz.mul(FT)).add(turned(vec3(dot(r0, p), dot(r1, p), dot(r2, p)))), axes, seed: c.z,
        tint: (this.dyes as any).element(int(select(paint.x.lessThan(SLOTS.length), one, paint.x.sub(SLOTS.length)).add(float(0.5)))).mul(paint.y),
      };
    };
  }
  /** Takes in a shape. Its shaders are made in the background, and it can be drawn without a stall once they are. */
  async model(model: Model): Promise<void> {
    if (this.kinds.has(model.id)) return;
    const meshes = model.levels.map((skin) => {
      const g = new InstancedBufferGeometry(), set = (name: string, a: Float32Array, n: number) => g.setAttribute(name, new BufferAttribute(a, n));
      set('position', skin.pos, 3); set('normal', skin.normal, 3); set('aBones', skin.bones, 4); set('aShares', skin.shares, 4); set('aPaint', skin.paint, 2);
      g.setIndex(new BufferAttribute(skin.index, 1));
      const mesh = new Mesh(g, this.material);
      if (this.indoors) mesh.renderOrder = -100;
      mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.visible = false;
      return mesh;
    });
    const kind: Kind = { model, people: [], meshes, buffers: [null, null, null], shown: [0, 0, 0] };
    this.kinds.set(model.id, kind);
    meshes.forEach((_, i) => this.room(kind, i, 8));
    this.ctx.scene.add(...meshes);
    await warm(meshes[0], this.ctx, () => this.kinds.has(model.id));
  }
  /** Room for so many of one shape. */
  private room(kind: Kind, level: number, n: number): Float32Array {
    const had = kind.buffers[level];
    if (had && had.count >= n) return had.array as Float32Array;
    const all = new InstancedInterleavedBuffer(new Float32Array(2 ** Math.ceil(Math.log2(n)) * this.own), this.own), g = kind.meshes[level].geometry;
    ['aWho', 'aHow', 'aInk', ...(this.indoors ? ['aLit'] : [])].forEach((name, i) => g.setAttribute(name, new InterleavedBufferAttribute(all, 4, i * 4)));
    kind.buffers[level] = all;
    return all.array as Float32Array;
  }
  add(p: Person): Person {
    const kind = this.kinds.get(p.model);
    if (!kind) throw new Error(`Nobody has modelled ${p.model}`);
    const m: Member = { ...p, ink: [packed(p.dyes, 0), packed(p.dyes, 4)] };
    kind.people.push(m);
    return m;
  }
  remove(p: Person) {
    const list = this.kinds.get(p.model)?.people, i = list?.indexOf(p as Member) ?? -1;
    if (i >= 0) { list![i] = list!.at(-1)!; list!.pop(); }
  }
  /** Feet from which somebody this tall begins to show. */
  reach(tall: number): number { return (tall * this.pixels()) / (PIXELS[this.ctx.quality.tier][2] * this.sparse); }
  private pixels(): number { return (this.ctx.camera.projectionMatrix.elements[5] * this.ctx.renderer.domElement.height) / 2; }
  clear() { for (const k of this.kinds.values()) k.people.length = 0; }
  hide() { for (const { meshes } of this.kinds.values()) for (const m of meshes) m.visible = false; }
  /** Every frame, after the camera has moved: `dt` in seconds. */
  update(camera: Camera, dt: number) {
    const steps = PIXELS[this.ctx.quality.tier], least = steps[2] * this.sparse, { planes } = sightOf(camera, this.frustum);
    const eye = this.eye.value.copy(this.at).sub(camera.position), pixels = this.pixels(), off = planes.map((p) => p.constant + p.normal.dot(camera.position)), { v, stats } = this;
    const { own } = this;
    stats.people = stats.triangles = stats.calls = 0;
    for (const kind of this.kinds.values()) {
      const { people, meshes, shown, model } = kind;
      shown.fill(0);
      const into = meshes.map((_, i) => this.room(kind, i, Math.max(1, people.length)));
      for (const p of people) {
        if (p.here === 0) continue;
        if (p.was && (p.was.done += dt / SHIFTS) >= 1) p.was = undefined;
        if (!p.was) p.beat = (p.beat + p.pace * dt) % 1;
        v.set(eye.x + p.x * FT, eye.y + (p.y + p.tall / 2) * FT, eye.z + p.z * FT);
        const far = v.length() / FT, most = Math.max(p.tall, p.wide ?? 0), tall = (most * pixels) / Math.max(far, 0.1);
        if (tall < least) continue;
        let seen = true;
        for (let i = 0; i < 6 && seen; i++) seen = planes[i].normal.dot(v) + off[i] > -Math.max(p.tall * this.wide, most * 0.8) * FT;
        if (!seen) continue;
        const level = force ? Number(force) : tall > steps[0] ? 0 : tall > steps[1] ? 1 : 2, a = into[level], o = shown[level]++ * own, k = p.tall / model.tall;
        a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = p.yaw;
        a[o + 4] = k * p.girth; a[o + 5] = k;
        const t = (((p.beat % 1) + 1) % 1) * MOMENTS, i = Math.floor(t) % MOMENTS, row = p.move * MOMENTS;
        if (p.was) { const d = p.was.done; a[o + 6] = p.was.row + ROWS * (row + i); a[o + 7] = d * d * (3 - 2 * d); } else { a[o + 6] = row + i + ROWS * (row + ((i + 1) % MOMENTS)); a[o + 7] = t - Math.floor(t); }
        a[o + 8] = p.ink[0]; a[o + 9] = p.ink[1]; a[o + 10] = p.seed; a[o + 11] = Math.min(1, tall / least - 1) * (p.here ?? 1); // the furthest come up out of the ground over a few steps, when they are specks
        if (own > 12) { const { lit } = p; a[o + 12] = lit?.[0] ?? 0.5; a[o + 13] = lit?.[1] ?? 0.5; a[o + 14] = lit?.[2] ?? 0; a[o + 15] = lit?.[3] ?? 0; }
      }
      meshes.forEach((mesh, i) => {
        const n = shown[i], buffer = kind.buffers[i]!;
        mesh.visible = n > 0; mesh.geometry.instanceCount = n;
        if (!n) return;
        buffer.clearUpdateRanges(); buffer.addUpdateRange(0, n * own); buffer.needsUpdate = true;
        stats.people += n; stats.calls++; stats.triangles += (n * mesh.geometry.index!.count) / 3;
      });
    }
  }
  dispose() {
    for (const { meshes } of this.kinds.values()) for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); }
    this.kinds.clear();
    this.material.dispose();
  }
}
