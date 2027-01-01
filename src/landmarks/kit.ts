// Shared tools for the landmark models. Units are feet, y up, north is -z.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, Object3D, PlaneGeometry, Quaternion, Sphere, Vector2, Vector3, type ShaderMaterial,
} from 'three';
import { Biome, FEET_PER_MILE, type Landmark, type Role, type StylePack } from '../contracts';
import { styledMaterial } from '../core/shader';

/** What the landmarks layer understands beyond the shared contract. All of it is optional. */
export interface PlacedLandmark extends Landmark {
  /** `rich` is false on phones: keep the whole model within 30,000 triangles then. */
  build(level: 0 | 1 | 2, style: StylePack, rich?: boolean): Object3D;
  /** The model stands level, on the highest ground within this many feet of its centre. */
  levelOverFt?: number;
  /** span: moves to the nearest river, x running across it. face: turns so that -x looks at the river. */
  river?: 'span' | 'face';
  /** Feet of open water a `span` model clears. It grows as a whole over wider rivers. */
  spanFt?: number;
  /** The place is ground, not a building, so it keeps its true width from any height. */
  isGround?: boolean;
}

/** Ground round a landmark. x and z are feet from its centre, in the model's own axes. */
export interface Ground { at(x: number, z: number): number; levelFt: number }
type Reseat = (ground: Ground) => void;
/** Objects that follow the terrain. The layer calls these; `rideFt` is height over the model's base. */
export interface GroundData { reseat?: Reseat; rideFt?: number; exaggerated?: boolean }
export const groundData = (o: Object3D) => o.userData as GroundData;

// ---------- Numbers ----------
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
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
  private readonly parts = new Map<Role, { pos: number[]; nor: number[] }>();
  private readonly crowds: { role: Role; shape: BufferGeometry; list: Matrix4[] }[] = [];

  add(role: Role, shape: BufferGeometry, m = new Matrix4()): this {
    let part = this.parts.get(role);
    if (!part) this.parts.set(role, (part = { pos: [], nor: [] }));
    const g = (shape.index ? shape.toNonIndexed() : shape.clone()).applyMatrix4(m);
    for (const v of g.attributes.position.array) part.pos.push(v);
    for (const v of g.attributes.normal.array) part.nor.push(v);
    return this;
  }
  /** The same shape many times over. Styles may vary colour from one to the next. */
  crowd(role: Role, shape: BufferGeometry, list: Matrix4[]): this {
    if (list.length) this.crowds.push({ role, shape, list });
    return this;
  }
  build(style: StylePack): Group {
    const out = new Group();
    for (const [role, { pos, nor }] of this.parts) {
      const g = new BufferGeometry()
        .setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
        .setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
      out.add(new Mesh(g, style.material(role)));
    }
    for (const { role, shape, list } of this.crowds) {
      const g = shape.clone().deleteAttribute('uv'), mesh = new InstancedMesh(g, style.material(role, { instanced: true }), list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      out.add(mesh);
    }
    return out;
  }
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
  /** Feet from the centre. `ring` runs 0..rings, `turn` 0..1 starting north. */
  point(ring: number, turn: number): [x: number, z: number];
  /** Feet above sea level. */
  height(x: number, z: number, ground: Ground, ring: number): number;
  /** Lake draws as water. `slope` is rise over run. */
  cover(x: number, z: number, heightFt: number, slope: number, ring: number): Cover;
}
const isWater = (b: Biome) => b <= Biome.Lake;

/** A piece of land laid over the terrain and coloured by the style's own terrain and water. */
export function patch(style: StylePack, spec: PatchSpec): Mesh {
  const { rings, segments } = spec, row = segments + 1, n = (rings + 1) * row;
  const pos = new Float32Array(n * 3), grad = new Float32Array(n * 2), base = new Float32Array(n * 3), info = new Float32Array(n * 4);
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) for (let s = 0; s < row; s++) {
    const i = r * row + s, [x, z] = spec.point(r, s / segments);
    pos[i * 3] = x;
    pos[i * 3 + 2] = z;
    if (r < rings && s < segments) index.push(i, i + 1, i + row, i + 1, i + row + 1, i + row);
  }
  const g = new BufferGeometry().setIndex(index)
    .setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('aGrad', new BufferAttribute(grad, 2))
    .setAttribute('aBase', new BufferAttribute(base, 3)).setAttribute('aInfo', new BufferAttribute(info, 4));
  const mesh = new Mesh(g, landMaterial(style, spec)), colours = Object.values(style.biomeColor).map((c) => new Color(c)), c = new Color();
  groundData(mesh).exaggerated = true;
  groundData(mesh).reseat = (ground) => {
    for (let i = 0; i < n; i++) pos[i * 3 + 1] = spec.height(pos[i * 3], pos[i * 3 + 2], ground, Math.floor(i / row)) - ground.levelFt;
    g.computeVertexNormals();
    const nor = g.attributes.normal;
    for (let r = 0; r <= rings; r++) { // the first and last spoke are the same place
      const a = r * row, b = a + segments, x = nor.getX(a) + nor.getX(b), y = nor.getY(a) + nor.getY(b), z = nor.getZ(a) + nor.getZ(b);
      nor.setXYZ(a, x, y, z);
      nor.setXYZ(b, x, y, z);
    }
    for (let i = 0; i < n; i++) {
      const ny = Math.max(0.02, nor.getY(i)), gx = -nor.getX(i) / ny, gz = -nor.getZ(i) / ny, h = pos[i * 3 + 1] + ground.levelFt;
      const k = spec.cover(pos[i * 3], pos[i * 3 + 2], h, Math.hypot(gx, gz), Math.floor(i / row)), t = k.b === undefined ? 0 : k.mix ?? 0;
      grad.set([gx, gz], i * 2);
      const l = k.layer ?? 0, at = Math.floor(l), a = k.a ?? spec.layers![at], b = k.b ?? spec.layers?.[at + 1] ?? a;
      c.copy(colours[a]).lerp(colours[b], spec.layers ? l - at : t).toArray(base, i * 3);
      info.set([spec.layers ? l : t > 0.5 ? b : a, k.trees ?? 0, isWater(a) ? 1 : 0, h], i * 4);
    }
    for (const a of Object.values(g.attributes)) (a as BufferAttribute).needsUpdate = true;
    g.computeBoundingSphere();
  };
  return mesh;
}

const SURFACE = /* glsl */ `
  vec3 toEye = vScene - cameraPosition;
  Surface s;
  s.world = worldAt(vScene);
  s.trees = 0.0; s.guess = 0.0; s.shore = 40.0;
  s.viewMiles = length(toEye);`;

const landMaterial = (style: StylePack, { layers, doubleSided }: PatchSpec): ShaderMaterial => styledMaterial({
  style, doubleSided, chunks: ['terrain', 'water'],
  vertex: /* glsl */ `
    attribute vec2 aGrad; attribute vec3 aBase; attribute vec4 aInfo;
    varying vec3 vScene, vBase; varying vec2 vGrad; varying vec4 vInfo; flat varying int vBiome;
    void main() {
      vec4 p = modelMatrix * vec4(position, 1.0);
      vScene = p.xyz; vBase = aBase; vInfo = aInfo; vBiome = int(aInfo.x + 0.5);
      vGrad = mat2(modelMatrix[0].xz, modelMatrix[2].xz) * aGrad / length(modelMatrix[0].xyz);
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragment: {
    head: 'varying vec3 vScene, vBase; varying vec2 vGrad; varying vec4 vInfo; flat varying int vBiome;',
    main: /* glsl */ `${SURFACE}
      bool wet = vInfo.z > 0.5;
      vec2 g = wet ? vec2(0.0) : vGrad;
      s.normal = normalize(vec3(-g.x * uExaggeration, 1.0, -g.y * uExaggeration));
      s.slope = 1.0 - 1.0 / sqrt(1.0 + dot(g, g));
      s.elevFt = vInfo.w; s.trees = vInfo.y;
      s.biomeA = vBiome; s.biomeB = vBiome; s.biomeMix = 0.0; s.baseColor = vBase;
      ${layers ? /* glsl */ `
        const int L[${layers.length}] = int[](${layers.join(', ')});
        // Every second pair runs backwards, so that the mix has no jump for the style's derivatives to trip on.
        int k = clamp(int(vInfo.x), 0, ${layers.length - 2}), odd = k & 1;
        float up = vInfo.x - float(k);
        s.biomeA = L[k + odd]; s.biomeB = L[k + 1 - odd]; s.biomeMix = odd == 1 ? 1.0 - up : up;` : ''}
      if (wet) s.shore = -3.0;
      vec4 c = wet ? styleWater(s, 40.0, 0.5) : styleTerrain(s);
      gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), 1.0);`,
  },
});

// ---------- Clouds ----------
/** One billow of a bank: where its middle hangs, in feet (y above sea level), and its radius. `lift` raises it by a
 *  share of its radius, which stays the same however much the ground is stretched, so that neighbours never part. */
export interface Billow { x: number; y: number; z: number; r: number; lift: number }

/** A bank of cloud: round billows that face the eye and overlap into one shape. `speed` is radians a second round
 *  the centre. Billows are round on screen however much the ground is stretched. */
export function bank(style: StylePack, billows: Billow[], speed: number): Mesh {
  const quad = new PlaneGeometry(2, 2), g = new InstancedBufferGeometry().setIndex(quad.index).setAttribute('position', quad.attributes.position);
  g.setAttribute('aBillow', new InstancedBufferAttribute(Float32Array.from(billows.flatMap(({ x, y, z, r }) => [x, y, z, r])), 4));
  g.setAttribute('aMore', new InstancedBufferAttribute(Float32Array.from(billows.flatMap(({ lift }, i) => [i, lift])), 2));
  g.instanceCount = billows.length;
  const { cloud } = style.glsl as StylePack['glsl'] & { cloud?: string }; // optional, like smoke
  const mesh = new Mesh(g, styledMaterial({
    style, chunks: cloud ? [] : ['terrain'],
    uniforms: { uIce: { value: new Color(style.biomeColor[Biome.Ice]) } },
    vertex: /* glsl */ `
      attribute vec4 aBillow; attribute vec2 aMore; // number, lift
      varying vec2 vAt; varying vec3 vEye; flat varying vec3 vLobe; flat varying float vSeed, vMiles;
      void main() {
        float a = uTime * ${speed.toFixed(5)}, size = length(modelMatrix[0].xyz);
        float r = aBillow.w * size * (1.0 + 0.05 * sin(uTime * 0.13 + aMore.x * 2.4));
        vec3 p = vec3(mat2(cos(a), sin(a), -sin(a), cos(a)) * aBillow.xz, aBillow.y).xzy;
        vec4 m = viewMatrix * (modelMatrix * vec4(p, 1.0) + vec4(0.0, aMore.y * r, 0.0, 0.0)), middle = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
        vLobe = vec3(m.xy - middle.xy, r); vSeed = aMore.x; vMiles = length(middle.xyz);
        m.xy += position.xy * r;
        vAt = m.xy - middle.xy;
        vEye = transpose(mat3(viewMatrix)) * m.xyz;
        gl_Position = projectionMatrix * m;
      }`,
    fragment: {
      head: `varying vec2 vAt; varying vec3 vEye; flat varying vec3 vLobe; flat varying float vSeed, vMiles; uniform vec3 uIce;\n${cloud ?? ''}`,
      main: /* glsl */ `
        float miles = length(vEye);
        ${cloud ? 'vec4 c = styleCloud(vAt, vLobe.xy, vLobe.z, vSeed, vMiles); if (c.a < 0.5) discard;' : /* glsl */ `
        vec2 q = (vAt - vLobe.xy) / vLobe.z;
        if (dot(q, q) > 1.0) discard;
        Surface s;
        s.world = vAt; s.normal = normalize(vec3(q.x, 1.0 + q.y, 0.3)); s.slope = 0.0; s.elevFt = 9000.0; s.trees = 0.0; s.guess = 0.0; s.shore = 40.0;
        s.viewMiles = miles; s.biomeA = ${Biome.Ice}; s.biomeB = ${Biome.Ice}; s.biomeMix = 0.0; s.baseColor = uIce;
        vec4 c = styleTerrain(s);`}
        gl_FragColor = vec4(styleHaze(c.rgb, miles, vEye / miles), 1.0);`,
    },
  }));
  g.boundingSphere = new Sphere(new Vector3(), Math.max(...billows.map(({ x, y, z, r, lift }) => Math.hypot(x, y, z) + r * (1.1 + Math.abs(lift) * 1.1))));
  const data = groundData(mesh);
  data.exaggerated = true;
  data.reseat = (ground) => { data.rideFt = -ground.levelFt; };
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
  data.reseat = (ground) => { data.rideFt = heightFt(ground) - ground.levelFt; };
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
