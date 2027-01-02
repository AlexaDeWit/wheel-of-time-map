// What every shader shares. Shaders are three.js shader nodes (TSL), which three turns into WGSL.
import {
  BufferGeometry, DoubleSide, FrontSide, InstancedBufferAttribute, InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, Matrix4, Mesh, NodeMaterial, Sphere, Vector2, Vector3,
  type Material, type Node, type Object3D, type WebGPURenderer,
} from 'three/webgpu';
import {
  Fn, attribute, clamp, faceDirection, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, dot, fract, highpModelViewMatrix, length, log2, mat3, max, mod, modelWorldMatrix, normalize, positionGeometry, normalGeometry,
  renderGroup, sRGBTransferOETF, sin, transpose, uniform, varying, vec2, vec3, vec4,
} from 'three/tsl';
import type { Ctx, Placing, Surface } from '../contracts';
import { globe } from './globe';
import { afterFrame, breath } from './motion';

export type F = Node<'float'>; export type V2 = Node<'vec2'>; export type V3 = Node<'vec3'>; export type V4 = Node<'vec4'>;

/** Set once a frame by the app. Uploaded once a frame for all shaders together. */
export const sceneUniforms = {
  uExaggeration: uniform(1).setGroup(renderGroup),
  uTime: uniform(0).setGroup(renderGroup),
  /** Scene origin in miles, wrapped to 1024. For patterns only. */
  uOrigin: uniform(new Vector2()).setGroup(renderGroup),
};
const { uExaggeration, uOrigin } = sceneUniforms;

/** Scene position to Surface.world. */
export const worldAt = (at: V3): V2 => mod(uOrigin.add(vec2(at.x, at.z.negate())), 1024);
/** Scene position to clip space. */
export const toClip = (at: V3): V4 => (globe ? cameraProjectionMatrix.mul(vec4(fromEye(at), 1)) : cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(at, 1)));
/** How clip space changes with a step along the scene at a point. */
export const toClipAlong = (at: V3, step: V3): V4 => (globe ? toClip(at.add(step)).sub(toClip(at)) : cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(step, 0)));
/** Scene position to view space. Always go through this or toClip(): on the globe the camera's matrix alone is wrong. */
export const toView = (at: V3): V3 => (globe ? fromEye(at) : cameraViewMatrix.mul(vec4(at, 1)).xyz);
const fromEye = (at: V3): V3 => mat3(cameraViewMatrix).mul(eyed(at.sub(cameraPosition)));
/** From the eye in the flat scene to from the eye as drawn, along the scene's axes. */
export const eyed = (v: V3): V3 => (globe ? globe.eyed(v) : v);
/** A direction in view space, along the scene's axes. */
export const unview = (v: V3): V3 => transpose(mat3(cameraViewMatrix)).mul(v);
/** A column of a matrix: its axes are 0 to 2, and where it stands is 3. */
export const columnOf = (m: Node<'mat4'>, i: number): V3 => (m as any).element(i).xyz;
/** Clip depth that pulls a thing towards the eye, as a share of its distance. */
export const pull = (share: number): V4 => vec4(0, 0, columnOf(cameraProjectionMatrix, 3).z.mul(share), 0);
/** Clip space behind everything else, for a sheet over the whole screen. Depth runs from 1 near the eye to 0 far off: docs/ENGINE.md, "Depth". */
export const farthest = (at: V2): V4 => vec4(at, 0, 1);
/** The model's place in the scene, without the vertex's own height. */
export const modelAt = (p: V3): V3 => modelWorldMatrix.mul(vec4(p, 1)).xyz;
/** How far and which way from the camera a scene position is. Takes the vertex's own, not a varying. */
export function sight(at: V3) {
  const toEye = (globe ? varying(eyed(at.sub(cameraPosition))) : varying(at).sub(cameraPosition)).toVar(), miles = length(toEye).toVar();
  return { miles, dir: toEye.div(miles) };
}
/** A flat, bare, well-sourced surface, for a shader to fill in. */
export const surface = (at: V3, miles: F, rest: Partial<Surface> & Pick<Surface, 'biomeA' | 'baseColor'>): Surface => ({
  world: worldAt(at), part: vec2(at.x, at.z.negate()), viewMiles: miles, normal: vec3(0, 1, 0), broad: rest.normal ?? vec3(0, 1, 0), elevFt: at.y.div(uExaggeration).mul(6000), slope: zero(), shore: zero(), trees: zero(), guess: zero(),
  biomeB: rest.biomeA, biomeMix: zero(), ...rest,
});
const zero = (): F => uExaggeration.mul(0);
/** Hands a vertex's value to the whole triangle, without blending. */
export const perFace = <N extends Node>(v: N): N => { const o = (varying as any)(v); o.setInterpolation('flat', 'first'); return o; };
/** The normal of ground with this rise over run along scene x and z. */
export const tilted = (gx: F, gz: F): V3 => normalize(vec3(gx.negate().mul(uExaggeration), 1, gz.negate().mul(uExaggeration)));

/** Makes an object's shaders in the background, so that it can be drawn without a wait when it first comes into view.
 *  three.js forgets a shader once nothing that used it is left, so keep the object. `soon` puts it ahead of whatever is made
 *  only in case: for what somebody is looking at, or flying to. */
export function warm(object: Object3D, ctx: Pick<Ctx, 'renderer' | 'camera' | 'scene'>, wanted = () => true, soon = false): Promise<void> {
  warmth.waiting++;
  return new Promise<void>((done) => {
    (soon ? urgent : others).push(async () => {
      if (!wanted()) { done(); return; }
      const card: Promise<unknown>[] = onCard = [];
      try { await prepare(object, ctx); } catch (e) { console.warn('Shaders could not be made ahead', e); }
      void Promise.all(card).then(() => done());
    });
    if (!writing) void write();
  }).then(() => { warmth.waiting--; });
}
const urgent: (() => Promise<void>)[] = [], others: (() => Promise<void>)[] = [];
let writing = false;
/** Writes one shader's text after another, as three.js can't do two at a time. */
async function write() {
  writing = true;
  await null; // so that all that is asked for together is sorted first
  let spent = 0;
  for (let next; (next = urgent.shift() ?? others.shift());) {
    const from = performance.now();
    await next();
    // three.js lets a frame through after 8 ms, but counts anew for each object, and here several may follow at once.
    if ((spent += performance.now() - from) > 8) { spent = 0; await (warmth.opening ? breath() : afterFrame()); }
    while (making.size >= (urgent.length ? 2 * ABREAST : ABREAST)) await Promise.race(making);
  }
  writing = false;
}
/** How many objects wait for their shaders, and how many were left out of the last frame for want of them. While the map is
 *  `opening`, behind its bar, frames leave out what has no shader yet, and the card makes them all side by side. Later a frame
 *  would rather be late than lack the ground, as when the style changes. */
export const warmth = { waiting: 0, missed: 0, opening: false };
/** How many shaders the graphics card's driver makes side by side. Each keeps a core busy, and the page and the towns need some too. */
const ABREAST = Math.max(2, Math.min(8, (globalThis.navigator?.hardwareConcurrency ?? 4) - 2));
/** Those that it is making, and those that the object being written waits for. */
const making = new Set<Promise<unknown>>();
let onCard: Promise<unknown>[] = [];
/** Writing a shader's text takes some milliseconds, and making it on the card up to some seconds. By itself three.js waits for the
 *  card before it writes the next. Here warm() goes on with the next text while the card works. */
export function sideBySide(renderer: WebGPURenderer) {
  const shared = (renderer as any)._pipelines, ask = shared.getForRender, begun = new WeakMap<object, Promise<unknown>>();
  shared.getForRender = function (object: object, promises: Promise<unknown>[] | null = null) {
    if (!promises && !warmth.opening) return ask.call(this, object);
    const mine: Promise<unknown>[] = [], pipeline = ask.call(this, object, mine);
    if (mine.length) {
      const all = Promise.all(mine).finally(() => { making.delete(all); begun.delete(pipeline); });
      making.add(all);
      begun.set(pipeline, all);
      if (promises && making.size >= 16) promises.push(all); // for an object of many materials: three.js then holds back, as it would at 16 by itself
    }
    const on = begun.get(pipeline); // perhaps begun for another object, which doesn't make it ready for this one
    if (on) { if (promises) onCard.push(on); else warmth.missed++; }
    return pipeline;
  };
}
function prepare(object: Object3D, { renderer, camera, scene }: Pick<Ctx, 'renderer' | 'camera' | 'scene'>): Promise<void> {
  const culled: Object3D[] = [], unseen: Object3D[] = [], { visible } = object;
  object.visible = true;
  object.traverse((o) => {
    if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; }
    if (!o.layers.isEnabled(0)) { unseen.push(o); o.layers.enable(0); } // see view.ts
  });
  const made = renderer.compileAsync(object, camera, scene); // it lists the objects at once
  for (const o of culled) o.frustumCulled = true;
  for (const o of unseen) o.layers.disable(0);
  object.visible = visible;
  return made;
}

/** Shaders share numbers on the graphics card, and three.js counts who uses them. It also counts down for an object that
 *  is thrown away while its shader is still being made, which never counted up. Numbers still in use then go, and the
 *  next frame fails. So such an object must leave without counting. Seen in three.js 0.187 and 0.188. */
export function countRight(renderer: WebGPURenderer) {
  const shared = (renderer as any)._bindings, leave = shared.deleteForRender;
  shared.deleteForRender = function (object: object) {
    if (this.get(object).initialized) leave.call(this, object);
    else this.delete(object);
  };
}

export interface StyledShader {
  /** Clip position. Use varying() to hand values on to `color`. */
  clip: V4;
  /** Linear colour and alpha. Called inside the fragment shader, so If(), Discard() and toVar() work. */
  color: () => V4;
  transparent?: boolean; depthWrite?: boolean; depthTest?: boolean; doubleSided?: boolean;
}

/** Joins a layer's shader with the picture. To restyle, build a new one and dispose the old.
 *  Shaders write screen colours themselves, which saves a phone a full-screen pass. */
export function styledMaterial(o: StyledShader): NodeMaterial {
  const m = new NodeMaterial();
  m.vertexNode = o.clip;
  m.fragmentNode = Fn(() => { const c = o.color().toVar(); return vec4(sRGBTransferOETF(c.rgb.clamp(0, 1)) as V3, c.a); })();
  m.transparent = o.transparent ?? false;
  m.forceSinglePass = true; // or three draws see-through two-sided things twice
  m.depthWrite = o.depthWrite ?? true;
  m.depthTest = o.depthTest ?? true;
  m.side = o.doubleSided ? DoubleSide : FrontSide;
  m.lights = false; m.fog = false;
  return m;
}

/** What a style needs to colour a building, tree or landmark at one point. */
export interface Solid {
  /** From the camera, in miles. */
  eye: V3;
  /** Along the object's own axes, in its own size. */
  local: V3; face: V3;
  normal: V3;
  seed: F; tint: V3;
  /** In a room: see Placing. */
  indoors?: V2;
}
/** In view space, worked out in double precision so that near things don't shake. */
const onModel = (p: V3): V3 => (highpModelViewMatrix as any).mul(vec4(p, 1)).xyz;
/** Where a mesh that holds still puts its points. */
export const still: Placing = (position) => {
  const fromEye = unview(onModel(position)), m = mat3(modelWorldMatrix) as any;
  return { fromEye, axes: [m.element(0), m.element(1), m.element(2)], seed: zero() };
};
/** How much nearer a thing counts when its depth is compared, as a share of its distance, for each halving of its width,
 *  height and depth. Where two things share a plane the smaller then always shows, and nothing flickers. It is some ten
 *  times what depth can tell apart, and under a tenth of a pixel. See docs/ENGINE.md, "Depth". */
const FIRST = 4e-6;
/** Halvings, from a thing 2 miles across. Two of one size differ by their seeds. */
const firstOf = (lengths: [F, F, F], seed: F): F => clamp(log2(max(lengths[0].mul(lengths[1]).mul(lengths[2]), 1e-24)).div(-3).add(1), 0, 27).add(fract(seed.mul(7.31))) as unknown as F;
/** For style packs: a material for solid things, from a function that gives the linear colour. */
export function solidMaterial(shade: (p: Solid) => V3, { place, doubleSided }: { place?: Placing; doubleSided?: boolean } = {}): NodeMaterial {
  const { fromEye: flat, axes, size: own, seed, tint, local, first, indoors, lamp } = (place ?? still)(positionGeometry), fromEye = eyed(flat), lengths = axes.map((a) => length(a)) as [F, F, F];
  const size = own ?? (place ? vec3(...lengths) : vec3(1)), n = normalGeometry;
  const normal = axes[0].mul(n.x.div(dot(axes[0], axes[0]))).add(axes[1].mul(n.y.div(dot(axes[1], axes[1])))).add(axes[2].mul(n.z.div(dot(axes[2], axes[2]))));
  const p = { eye: varying(fromEye), local: varying((local ?? positionGeometry).mul(size)), face: varying(n), normal: varying(normal), seed: varying(seed), tint: varying(tint ?? vec3(1)), ...(indoors && { indoors: varying(indoors) }) };
  const at = cameraProjectionMatrix.mul(vec4(mat3(cameraViewMatrix).mul(fromEye), 1)), clip = place ? vec4(at.xy, at.z.mul((first as F | undefined ?? firstOf(lengths, seed)).mul(FIRST).add(1) as F), at.w) : at;
  return styledMaterial({
    clip, doubleSided,
    color: () => { const faces = normalize(doubleSided ? p.normal.mul(faceDirection) : p.normal) as unknown as V3; return vec4(shade({ ...p, normal: faces, ...(lamp && { indoors: lamp(p.eye as unknown as V3, faces) }) } as Solid), 1); },
  });
}

// ---------- Many of the same thing ----------
const column = (i: number) => attribute<'vec4'>(`aM${i}`, 'vec4');
/** An instance's own matrix, from Instances below: its three axes and where it stands. */
export const instance = () => ({ axes: [column(0).xyz, column(1).xyz, column(2).xyz] as [V3, V3, V3], at: column(3).xyz as V3 });
/** A number for each instance, from where it stands. */
export const seedOf = (at: V3): F => fract(sin(dot(at.xz, vec2(12.98, 78.23))).mul(4375.5));
export const turned = ([x, y, z]: [V3, V3, V3], p: V3): V3 => x.mul(p.x).add(y.mul(p.y)).add(z.mul(p.z));

/** Places Instances as their matrices say, inside the mesh's own. */
export const inMesh: Placing = (p) => {
  const { axes, at } = instance(), m = mat3(modelWorldMatrix);
  return { fromEye: unview(onModel(turned(axes, p).add(at))), axes: axes.map((a) => m.mul(a)) as [V3, V3, V3], size: vec3(length(axes[0]), length(axes[1]), length(axes[2])), seed: seedOf(at) };
};
/** Applies exaggeration on the GPU, so matrices are written once. Each matrix holds: position in
 *  miles from the mesh's anchor with y = elevFt / 6000, plus the object's own turn and size in miles. Put the
 *  mesh at its anchor with Anchors at elevation 0. */
export const seated: Placing = (p) => {
  const { axes, at } = instance();
  const local = at.mul(vec3(1, uExaggeration, 1)).add(turned(axes, p));
  return { fromEye: unview(onModel(local)), axes, seed: seedOf(at) };
};

/** One shape drawn many times in one call, for materials placed by inMesh, seated or a layer's own Placing.
 *  Write `matrices`, 16 numbers each, and any `extra`
 *  attributes, then call show(). A shape's own `aBand` comes along. */
export class Instances extends Mesh<InstancedBufferGeometry> {
  readonly matrices: Float32Array;
  /** The extra attributes by name, one entry an instance. */
  readonly extra: Record<string, Float32Array> = {};
  private readonly more: InstancedBufferAttribute[] = [];
  private readonly buffer: InstancedInterleavedBuffer;
  constructor(shape: BufferGeometry, material: Material, readonly most: number, extra: Record<string, number> = {}) {
    const g = new InstancedBufferGeometry();
    g.index = shape.index;
    for (const k of ['position', 'normal', 'aBand']) if (shape.attributes[k]) g.setAttribute(k, shape.attributes[k]);
    super(g, material);
    this.matrices = new Float32Array(most * 16);
    this.buffer = new InstancedInterleavedBuffer(this.matrices, 16);
    for (let i = 0; i < 4; i++) g.setAttribute(`aM${i}`, new InterleavedBufferAttribute(this.buffer, 4, i * 4));
    for (const [name, size] of Object.entries(extra)) {
      const a = new InstancedBufferAttribute((this.extra[name] = new Float32Array(most * size)), size);
      g.setAttribute(name, a);
      this.more.push(a);
    }
    this.frustumCulled = false;
    this.show(0);
  }
  setMatrixAt(i: number, m: Matrix4) { m.toArray(this.matrices, i * 16); }
  /** Draws the first `n` and sends their matrices, if they changed. */
  show(n: number, changed = true) {
    this.geometry.instanceCount = n;
    this.visible = n > 0;
    if (!changed || !n) return;
    this.buffer.clearUpdateRanges();
    this.buffer.addUpdateRange(0, n * 16);
    this.buffer.needsUpdate = true;
    for (const a of this.more) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
  /** Lets three skip it off screen. Only for inMesh, where matrices say where things are drawn. */
  bound() {
    const g = this.geometry, each = new Sphere(), all = new Sphere(new Vector3(), -1), m = new Matrix4();
    g.boundingSphere = null;
    const shape = new Sphere().setFromPoints(Array.from({ length: g.attributes.position.count }, (_, i) => new Vector3().fromBufferAttribute(g.attributes.position, i)));
    for (let i = 0; i < g.instanceCount; i++) { each.copy(shape).applyMatrix4(m.fromArray(this.matrices, i * 16)); if (i) all.union(each); else all.copy(each); }
    g.boundingSphere = all;
    this.frustumCulled = true;
    return this;
  }
}

