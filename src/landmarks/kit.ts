// Shared tools for the landmark models. Units are feet, y up, north is -z.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  LatheGeometry, Matrix3, Matrix4, Mesh, Object3D, PlaneGeometry, Quaternion, Sphere, Vector2, Vector3, type Node, type NodeMaterial,
} from 'three/webgpu';
import {
  Discard, If, attribute, cameraProjectionMatrix, clamp, cos, dot, float, floor, int, length, modelWorldMatrix, normalize, positionGeometry, select, sin, sqrt, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { Biome, FEET_PER_MILE, type Dye, type Landmark, type Role, type StylePack } from '../contracts';
import type { Cave } from '../core/caves';
import type { When } from '../story/when';
import { mix, random } from './numbers';
import { waysAt } from '../core/waypaint';
import { columnOf, inMesh, Instances, modelAt, perFace, sceneUniforms, sight, styledMaterial, surface, tilted, toClip, toView, unview } from '../core/shader';

/** What the landmarks layer understands beyond the shared contract. All of it is optional. */
export interface PlacedLandmark extends Landmark {
  /** `rich` is false on phones: keep the whole model within 30,000 triangles then. `now` is the map's date, for those with `dated`. */
  build(level: 0 | 1 | 2, style: StylePack, rich?: boolean, now?: When): Object3D | Steps<Object3D>;
  /** The subjects in src/story/changes.ts that it goes by. It is built again when one of them changes. */
  dated?: readonly string[];
  /** Pieces that are drawn only from closer by than the whole, or from further off. */
  parts?: readonly Part[];
  /** Paths for the ground to paint, its own and the terrain's: shapes as in src/core/ways.ts, and the miles that they reach from its middle. */
  ways?: { reach: number; shapes(): Float32Array };
  /** The model stands level, on the highest ground within this many feet of its centre. */
  levelOverFt?: number;
  /** Buildings of a kit that stand in it and have an `inside`: docs/ROOMS.md. */
  rooms?: readonly LandmarkRooms[];
  /** Caves that one can walk into, in feet in the model's own axes, `up` over the ground there to the top of the opening. */
  mouths?: readonly { id: string; name: string; x: number; z: number; up: number }[];
  /** Terraces and quays of its own, far over the ground, that one can stand on. */
  decks?: readonly Deck[];
  /** span: moves to the nearest river, x running across it. face: turns so that -x looks at the river. */
  river?: 'span' | 'face';
  /** Feet of open water a `span` model clears. It grows as a whole over wider rivers. */
  spanFt?: number;
  /** The place is ground, not a building, so it keeps its true width from any height. */
  isGround?: boolean;
}

/** Where the recipe of a building has its middle, in feet in the model's own axes, and how far it is turned, as for Raise.from. */
export interface LandmarkRooms { id: string; x: number; y: number; z: number; turn: number; /** As for layRooms(). */ ground?: readonly [number, number] }
/** A level place to stand, in the model's own axes. Somebody on foot doesn't step off its edge, but for the sides in `open`, and the walls round it let them through at `gaps`. */
export interface Deck { x: readonly [number, number]; z: readonly [number, number]; y: number; open?: string; gaps?: readonly { x: number; z: number; r: number }[] }
/** Feet over a deck up to which one is on it, feet under it from which one is lifted onto it, and the height and thickness of what fences it in. */
const OVER = 90, UNDER = 60, FENCE = 12, DEEP = 24;
/** What a deck is to an eye at `ft`, both in feet over the model's base. */
export function deckUnder(d: Deck, x: number, z: number, ft: number): Cave | null {
  if (ft < d.y - UNDER || ft > d.y + OVER) return null;
  const sides: [string, number][] = [['-x', d.x[0] - x], ['+x', x - d.x[1]], ['-z', d.z[0] - z], ['+z', z - d.z[1]]], off = Math.max(...sides.map((s) => s[1]));
  if (off <= 0) return { floorFt: d.y, roofFt: Infinity };
  if (off > DEEP || ft > d.y + FENCE || sides.some(([name, by]) => by > 0 && d.open?.includes(name)) || d.gaps?.some((g) => Math.hypot(x - g.x, z - g.z) < g.r)) return null;
  return { floorFt: d.y, roofFt: Infinity, wall: true };
}

/** A piece of a landmark that comes and goes by a distance of its own. */
export interface Part extends Pick<PlacedLandmark, 'build' | 'dated'> {
  id: string;
  /** Its own middle, in feet east and south of the landmark's. Everything in it is counted from there. */
  at: readonly [x: number, z: number];
  /** Levels go by this, as for a landmark. A level with nothing in it is an empty group. */
  sizeFt: number;
}

/** Work that stops for breath every half millisecond or so, and gives its result at the end. */
export type Steps<T> = Generator<void, T>;
/** Does all of it at once. */
export function finish<T>(work: Steps<T>): T {
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}
/** Builds a whole model at once. For tests: the map builds models a little at a time. */
export const buildNow = (l: Landmark | Part, level: 0 | 1 | 2, style: StylePack, rich?: boolean, now?: When): Object3D => {
  const made = (l as PlacedLandmark).build(level, style, rich, now);
  return 'next' in made ? finish(made) : made;
};

/** Ground round a landmark. x and z are feet from its centre, in the model's own axes. */
export interface Ground { at(x: number, z: number): number; levelFt: number }
/** Works out how an object stands on the ground, and returns the function that puts it there. The layer calls those of
 *  a whole model together, so that its parts never stand apart. */
type Reseat = (ground: Ground) => Steps<() => void>;
/** Objects that follow the terrain. `rideFt` is height over the model's base. */
export interface GroundData {
  reseat?: Reseat; rideFt?: number; exaggerated?: boolean;
  /** Its material belongs to this model alone, and goes with it. */
  own?: boolean;
  /** Triangles to stand on, if they are not those that are drawn. */
  footing?: ArrayLike<number>;
  /** One goes through it: leaves, flames, light, steam. All else is solid. */
  soft?: boolean;
  /** A room in the ground. x and z as in the model, and the eye's height above the sea. */
  cave?: (x: number, z: number, ft: number) => Cave | null;
}
export const groundData = (o: Object3D) => o.userData as GroundData;
const SOFT: readonly Role[] = ['leaf', 'glow', 'blighted'];
/** Marks a mesh that nobody bumps into, by what it is made of. */
export const madeOf = <T extends Object3D>(role: string, mesh: T): T => { if ((SOFT as readonly string[]).includes(role)) groundData(mesh).soft = true; return mesh; };
/** Ground is stood on, clouds and light are flown through, and the rock round a cave keeps one in by its own rules. All else of a model stops the camera. */
export const isSolid = (o: Object3D) => { const { soft, exaggerated, cave } = groundData(o); return !soft && !exaggerated && !cave; };
/** Seats one object at once. For tests. */
export const seatNow = (o: Object3D, ground: Ground) => { const { reseat } = groundData(o); if (reseat) finish(reseat(ground))(); };

// ---------- Numbers ----------
export { mix, random };
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function hash(i: number, j: number) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
/** Sharp-crested noise, 0..1. */
export function ridges(x: number, y: number, octaves: number) {
  let sum = 0, amp = 0.5;
  for (let o = 0; o < octaves; o++, amp /= 2) {
    sum += amp * (1 - Math.abs(2 * noise(x, y) - 1));
    [x, y] = [x * 1.62 + y * 1.18 + 9.1, y * 1.62 - x * 1.18 + 3.7];
  }
  return sum;
}

// ---------- Shapes ----------
export const flat = (g: BufferGeometry) => {
  const out = g.index ? g.toNonIndexed() : g;
  out.computeVertexNormals();
  return out;
};
/** A block standing on 0 whose top is `top` times its base. */
export function block(w: number, h: number, d: number, top = 1): BufferGeometry {
  const g = new BoxGeometry(w, h, d).translate(0, h / 2, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setXYZ(i, p.getX(i) * top, h, p.getZ(i) * top);
  return flat(g);
}
export const drum = (rBase: number, rTop: number, h: number, sides: number) =>
  new CylinderGeometry(rTop, rBase, h, sides).translate(0, h / 2, 0);
export const cone = (r: number, h: number, sides: number) => flat(new CylinderGeometry(0, r, h, sides, 1, true).translate(0, h / 2, 0));
/** Turned on a lathe from [radius, height] pairs, bottom to top. */
export const turned = (profile: [number, number][], sides: number) => new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides);
export const at = (x: number, y: number, z: number, turn = 0, sx = 1, sy = 1, sz = 1) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn), new Vector3(sx, sy, sz));

/** A bar of rectangular section along a run of points, for walls, arches and ribs. */
export function bar(points: Vector3[], width: number, height: number): BufferGeometry {
  const pos: number[] = [], up = new Vector3(0, 1, 0), dir = new Vector3(), side = new Vector3(), over = new Vector3();
  const rings = points.map((p, i) => {
    dir.subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]).normalize();
    if (Math.abs(dir.y) > 0.999) side.set(0, 0, 1); else side.crossVectors(dir, up).normalize();
    over.crossVectors(side, dir);
    const corner = (s: number, h: number) => p.clone().addScaledVector(side, s * width / 2).addScaledVector(over, h * height / 2);
    return [corner(1, 1), corner(-1, 1), corner(-1, -1), corner(1, -1)];
  });
  const quad = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => { for (const v of [a, b, c, a, c, d]) pos.push(v.x, v.y, v.z); };
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < 4; k++) quad(rings[i - 1][k], rings[i][k], rings[i][(k + 1) % 4], rings[i - 1][(k + 1) % 4]);
  const [first, last] = [rings[0], rings[rings.length - 1]];
  quad(first[0], first[1], first[2], first[3]);
  quad(last[3], last[2], last[1], last[0]);
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}

/** Collects shapes and hands back one mesh for each role, plus one for each instanced shape. */
export class Kit {
  private readonly parts = new Map<Role, { shape: BufferGeometry; m: Matrix4 }[]>();
  private readonly cloths: { dye: Dye; shape: BufferGeometry; m: Matrix4 }[] = [];
  private readonly crowds: { role: Role; shape: BufferGeometry; list: Matrix4[] }[] = [];

  add(role: Role, shape: BufferGeometry, m = new Matrix4()): this {
    const part = this.parts.get(role);
    if (part) part.push({ shape, m }); else this.parts.set(role, [{ shape, m }]);
    return this;
  }
  /** Cloth in the dye of a banner. */
  cloth(dye: Dye, shape: BufferGeometry, m = new Matrix4()): this { this.cloths.push({ dye, shape, m }); return this; }
  /** The same shape many times over. Styles may vary colour from one to the next. */
  crowd(role: Role, shape: BufferGeometry, list: Matrix4[]): this {
    if (list.length) this.crowds.push({ role, shape, list });
    return this;
  }
  *build(style: StylePack): Steps<Group> {
    const out = new Group();
    for (const [role, list] of this.parts) {
      const mesh = madeOf(role, new Mesh(yield* merged(list), style.material(role)));
      out.add(mesh);
      yield;
    }
    for (const { dye, shape, m } of this.cloths) { out.add(new Mesh(yield* merged([{ shape, m }]), style.material('sail', { tint: style.dyes[dye] }))); yield; }
    for (const { role, shape, list } of this.crowds) {
      const g = shape.clone().deleteAttribute('uv'), mesh = madeOf(role, new Instances(g, style.material(role, { place: inMesh }), list.length));
      for (const [i, m] of list.entries()) { mesh.setMatrixAt(i, m); if (i % 500 === 499) yield; }
      mesh.show(list.length);
      out.add(mesh.bound());
      yield;
    }
    return out;
  }
}
/** One shape out of many, without indices. */
function* merged(list: { shape: BufferGeometry; m: Matrix4 }[]): Steps<BufferGeometry> {
  const corners = (g: BufferGeometry) => (g.index ?? g.attributes.position).count, n = list.reduce((sum, { shape }) => sum + corners(shape), 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), turn = new Matrix3(), v = new Vector3();
  let k = 0, rest = 0;
  for (const { shape, m } of list) {
    const { index, attributes: { position, normal } } = shape, count = corners(shape);
    turn.getNormalMatrix(m);
    for (let i = 0; i < count; i++, k += 3) {
      const j = index ? index.getX(i) : i;
      v.fromBufferAttribute(position, j).applyMatrix4(m).toArray(pos, k);
      v.fromBufferAttribute(normal, j).applyNormalMatrix(turn).toArray(nor, k);
    }
    if ((rest += count) > 2_000) { rest = 0; yield; }
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('normal', new BufferAttribute(nor, 3));
  yield;
  g.computeBoundingSphere(); // or it would be worked out in the frame that first draws it
  return g;
}

// ---------- Raised ground ----------
/** Give `a`, or give `layer` in a patch with `layers`: 1.5 is halfway between the second and the third. */
export interface Cover { a?: Biome; b?: Biome; mix?: number; layer?: number; trees?: number }
export interface PatchSpec {
  rings: number; segments: number;
  /** Grounds that follow one another, as up a mountainside. The style then joins each to the next its own way. */
  layers?: Biome[];
  /** For fog that one can fly beneath. */
  doubleSided?: boolean;
  /** It is a sheet and not a disc: its first and last spoke don't meet. */
  open?: boolean;
  /** It lies over pits (PIT in core/ways.ts) like a roof, and isn't left out there. */
  roofs?: boolean;
  /** Leaves the ground open there, between this ring and spoke and the next ones. One still stands on it. */
  hole?(ring: number, spoke: number): boolean;
  /** Feet from the centre. `ring` runs 0..rings, `turn` 0..1 starting north. */
  point(ring: number, turn: number): [x: number, z: number];
  /** Feet above sea level. */
  height(x: number, z: number, ground: Ground, ring: number): number;
  /** Lake draws as water. `slope` is rise over run. */
  cover(x: number, z: number, heightFt: number, slope: number, ring: number): Cover;
}
const isWater = (b: Biome) => b <= Biome.Lake;

/** A piece of land laid over the terrain and coloured by the style's own terrain and water. */
export function* patch(style: StylePack, spec: PatchSpec): Steps<Mesh> {
  const { rings, segments } = spec, row = segments + 1, n = (rings + 1) * row;
  const pos = new Float32Array(n * 3), grad = new Float32Array(n * 2), base = new Float32Array(n * 3), info = new Float32Array(n * 4);
  const index: number[] = [], drawn: number[] = [];
  for (let r = 0; r <= rings; r++, yield) for (let s = 0; s < row; s++) {
    const i = r * row + s, [x, z] = spec.point(r, s / segments);
    pos[i * 3] = x;
    pos[i * 3 + 2] = z;
    if (r === rings || s === segments) continue;
    index.push(i, i + 1, i + row, i + 1, i + row + 1, i + row);
    if (spec.hole && !spec.hole(r, s)) drawn.push(i, i + 1, i + row, i + 1, i + row + 1, i + row);
  }
  const g = new BufferGeometry().setIndex(spec.hole ? drawn : index)
    .setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('aGrad', new BufferAttribute(grad, 2))
    .setAttribute('aBase', new BufferAttribute(base, 3)).setAttribute('aInfo', new BufferAttribute(info, 4));
  const mesh = new Mesh(g, landMaterial(style, spec)), colours = Object.values(style.biomeColor).map((c) => new Color(c)), c = new Color();
  groundData(mesh).exaggerated = true;
  if (spec.hole) groundData(mesh).footing = index;
  groundData(mesh).reseat = function* (ground) {
    // Into arrays of its own: the old ground stays on screen until all of the new is ready.
    const high = new Float32Array(n), lean = new Float32Array(n * 2), dye = new Float32Array(n * 3), more = new Float32Array(n * 4), nor = new Float32Array(n * 3);
    for (let r = 0; r <= rings; r++, yield) for (let s = 0; s < row; s++) {
      const i = r * row + s;
      high[i] = spec.height(pos[i * 3], pos[i * 3 + 2], ground, r) - ground.levelFt;
    }
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2], bx = pos[b * 3], by = high[b], bz = pos[b * 3 + 2];
      const ux = pos[c * 3] - bx, uy = high[c] - by, uz = pos[c * 3 + 2] - bz, vx = pos[a * 3] - bx, vy = high[a] - by, vz = pos[a * 3 + 2] - bz;
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (let k = 0; k < 3; k++) { const o = index[t + k] * 3; nor[o] += x; nor[o + 1] += y; nor[o + 2] += z; }
      if (t % 6_000 === 5_997) yield;
    }
    for (let r = 0; r <= rings; r++, yield) {
      if (!spec.open) for (let k = 0, a = r * row * 3, b = a + segments * 3; k < 3; k++) nor[a + k] = nor[b + k] = nor[a + k] + nor[b + k]; // the first and last spoke are the same place
      for (let i = r * row; i < (r + 1) * row; i++) {
        const nx = nor[i * 3], nz = nor[i * 3 + 2], ny = Math.max(0.02 * Math.hypot(nx, nor[i * 3 + 1], nz), nor[i * 3 + 1], 1e-9), gx = -nx / ny, gz = -nz / ny, h = high[i] + ground.levelFt;
        const k = spec.cover(pos[i * 3], pos[i * 3 + 2], h, Math.hypot(gx, gz), r), t = k.b === undefined ? 0 : k.mix ?? 0;
        lean[i * 2] = gx; lean[i * 2 + 1] = gz;
        const l = k.layer ?? 0, at = Math.floor(l), a = k.a ?? spec.layers![at], b = k.b ?? spec.layers?.[at + 1] ?? a;
        c.copy(colours[a]).lerp(colours[b], spec.layers ? l - at : t).toArray(dye, i * 3);
        more[i * 4] = spec.layers ? l : t > 0.5 ? b : a; more[i * 4 + 1] = k.trees ?? 0; more[i * 4 + 2] = isWater(a) ? 1 : 0; more[i * 4 + 3] = h;
      }
    }
    return () => {
      for (let i = 0; i < n; i++) pos[i * 3 + 1] = high[i];
      grad.set(lean); base.set(dye); info.set(more);
      for (const a of Object.values(g.attributes)) (a as BufferAttribute).needsUpdate = true;
      g.computeBoundingSphere();
    };
  };
  return mesh;
}

const landMaterial = (style: StylePack, { layers, doubleSided, roofs }: PatchSpec): NodeMaterial => {
  const info = attribute<'vec4'>('aInfo', 'vec4'), grad = attribute<'vec2'>('aGrad', 'vec2'), x = columnOf(modelWorldMatrix, 0), z = columnOf(modelWorldMatrix, 2);
  const at = modelAt(positionGeometry), vScene = varying(at), vBase = varying(attribute<'vec3'>('aBase', 'vec3')), vInfo = varying(info);
  const vGrad = varying(x.xz.mul(grad.x).add(z.xz.mul(grad.y)).div(length(x))), vBiome = perFace(int(info.x.add(0.5)));
  return styledMaterial({
    clip: toClip(at), doubleSided,
    color: () => {
      const { miles, dir } = sight(at), wet = vInfo.z.greaterThan(0.5).toVar(), g = select(wet, vec2(0), vGrad).toVar();
      const s = surface(vScene, miles, {
        normal: tilted(g.x, g.y), slope: float(1).sub(float(1).div(sqrt(dot(g, g).add(1)))), elevFt: vInfo.w, trees: vInfo.y, shore: select(wet, -3, 40), biomeA: vBiome, baseColor: vBase, ways: doubleSided ? undefined : waysAt(vScene, miles, roofs),
      });
      if (layers) {
        // Every second pair runs backwards, so that the mix has no jump for the style's derivatives to trip on.
        const k = int(clamp(floor(vInfo.x), 0, layers.length - 2)).toVar(), odd = k.bitAnd(1).toVar(), up = vInfo.x.sub(float(k));
        const layer = (i: Node<'int'>) => layers.slice(1).reduce<Node<'int'>>((pick, b, j) => select(i.equal(j + 1), int(b), pick) as unknown as Node<'int'>, int(layers[0]));
        s.biomeA = layer(k.add(odd)); s.biomeB = layer(k.add(1).sub(odd)); s.biomeMix = select(odd.equal(1), float(1).sub(up), up);
      }
      const c = vec3(0).toVar();
      If(wet, () => { c.assign(style.shade.haze(style.shade.water(s, float(40), float(0)).rgb, miles, dir)); })
        .Else(() => { c.assign(style.shade.haze(style.shade.terrain(s).rgb, miles, dir)); });
      return vec4(c, 1);
    },
  });
};

// ---------- Clouds ----------
/** One billow of a bank: where its middle hangs, in feet (y above sea level), and its radius. `lift` raises it by a
 *  share of its radius. */
export interface Billow { x: number; y: number; z: number; r: number; lift: number }

/** A bank of cloud: round billows that face the eye and overlap into one shape. `speed` is radians a second round
 *  the centre. */
export function bank(style: StylePack, billows: Billow[], speed: number, dark = false): Mesh {
  const quad = new PlaneGeometry(2, 2), g = new InstancedBufferGeometry().setIndex(quad.index).setAttribute('position', quad.attributes.position);
  g.setAttribute('aBillow', new InstancedBufferAttribute(Float32Array.from(billows.flatMap(({ x, y, z, r }) => [x, y, z, r])), 4));
  g.setAttribute('aMore', new InstancedBufferAttribute(Float32Array.from(billows.flatMap(({ lift }, i) => [i, lift])), 2)); // number, lift
  g.instanceCount = billows.length;
  const billow = attribute<'vec4'>('aBillow', 'vec4'), more = attribute<'vec2'>('aMore', 'vec2'), seed = more.x, { uTime } = sceneUniforms, turn = uTime.mul(speed), cs = cos(turn), sn = sin(turn);
  const r = billow.w.mul(length(columnOf(modelWorldMatrix, 0))).mul(sin(uTime.mul(0.13).add(seed.mul(2.4))).mul(0.05).add(1));
  const p = vec3(cs.mul(billow.x).sub(sn.mul(billow.z)), billow.y, sn.mul(billow.x).add(cs.mul(billow.z)));
  const mid = toView(modelAt(p).add(vec3(0, more.y.mul(r), 0))), middle = toView(columnOf(modelWorldMatrix, 3)), view = mid.add(vec3(positionGeometry.xy.mul(r), 0));
  const vAt = varying(view.xy.sub(middle.xy)), vEye = varying(unview(view)), vLobe = perFace(vec3(mid.xy.sub(middle.xy), r)), vSeed = perFace(seed), vMiles = perFace(length(middle)), hue = dark ? Biome.BlastedLands : Biome.Ice, ice = new Color(style.biomeColor[hue]);
  const mesh = new Mesh(g, styledMaterial({
    clip: cameraProjectionMatrix.mul(vec4(view, 1)),
    color: () => {
      const miles = length(vEye).toVar(), c = vec4(0).toVar();
      if (style.shade.cloud) {
        c.assign(style.shade.cloud(vAt, vLobe.xy, vLobe.z, vSeed, vMiles, dark));
        Discard(c.a.lessThan(0.5));
      } else {
        const q = vAt.sub(vLobe.xy).div(vLobe.z).toVar();
        Discard(dot(q, q).greaterThan(1));
        c.assign(style.shade.terrain({
          ...surface(vEye, miles, { biomeA: int(hue), baseColor: vec3(ice.r, ice.g, ice.b), normal: normalize(vec3(q.x, q.y.add(1), 0.3)) }), world: vAt, part: undefined, elevFt: float(9000), shore: float(40),
        }));
      }
      return vec4(style.shade.haze(c.rgb, miles, vEye.div(miles)), 1);
    },
  }));
  g.boundingSphere = new Sphere(new Vector3(), Math.max(...billows.map(({ x, y, z, r, lift }) => Math.hypot(x, y, z) + r * (1.1 + Math.abs(lift) * 1.1))));
  const data = groundData(mesh);
  data.exaggerated = true;
  data.reseat = function* (ground) { return () => { data.rideFt = -ground.levelFt; }; };
  return mesh;
}

/** Billows in a ring, `r` miles out and `y` feet up, the largest about `size` miles in radius. Mostly the smaller
 *  ones hang lower and further out, so that the larger show behind them as crescents, like folds of one cloth. */
export function billowRing(count: number, r: number, y: number, size: number, seed: number, lift = 0): Billow[] {
  return Array.from({ length: count }, (_, i) => {
    const wild = noise(i * 7.3, seed), step = ((i * 2 + seed) % 5) / 4, a = ((i + 0.5 * (seed % 2) + 0.5 * (wild - 0.5)) / count) * 2 * Math.PI;
    const far = (r + size * (0.5 * (1 - step) + 0.2 * (wild - 0.5))) * FEET_PER_MILE;
    return { x: far * Math.cos(a), z: far * Math.sin(a), y, lift: lift - 0.5 + 0.6 * step + 0.3 * (wild - 0.5), r: size * (0.62 + 0.25 * step + 0.18 * wild) * FEET_PER_MILE };
  });
}

/** Puts an object on the raised ground at a point, `heightFt` above sea level. */
export function riding<T extends Object3D>(object: T, heightFt: (ground: Ground) => number): T {
  const data = groundData(object);
  data.reseat = function* (ground) { const ride = heightFt(ground) - ground.levelFt; return () => { data.rideFt = ride; }; };
  return object;
}

/** Where a style may let smoke rise from: found by its name, sized by its scale in feet. */
export function smokeVent(x: number, z: number, radiusFt: number, heightFt: (ground: Ground) => number): Object3D {
  const o = new Object3D();
  o.name = 'smoke-vent';
  o.position.set(x, 0, z);
  o.scale.setScalar(radiusFt);
  return riding(o, heightFt);
}

/** Average ground on a circle, for a mountain to rise from. */
export function footFt(ground: Ground, radiusFt: number): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += ground.at(radiusFt * Math.cos(i * Math.PI / 6), radiusFt * Math.sin(i * Math.PI / 6));
  return sum / 12;
}
