// Shared tools for the landmark models. Units are feet, y up, north is -z.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  Object3D, Quaternion, Vector2, Vector3, type ShaderMaterial,
} from 'three';
import { Biome, type Landmark, type Role, type StylePack } from '../contracts';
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
export interface Cover { a: Biome; b?: Biome; mix?: number; trees?: number }
export interface PatchSpec {
  rings: number; segments: number;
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
  const mesh = new Mesh(g, landMaterial(style)), colours = Object.values(style.biomeColor).map((c) => new Color(c)), c = new Color();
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
      c.copy(colours[k.a]).lerp(colours[k.b ?? k.a], t).toArray(base, i * 3);
      info.set([t > 0.5 ? k.b! : k.a, k.trees ?? 0, isWater(k.a) ? 1 : 0, h], i * 4);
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

const landMaterial = (style: StylePack): ShaderMaterial => styledMaterial({
  style, chunks: ['terrain', 'water'],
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
      if (wet) s.shore = -3.0;
      vec4 c = wet ? styleWater(s, 40.0, 0.5) : styleTerrain(s);
      gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), 1.0);`,
  },
});

export interface SheetSpec {
  radiusFt: number;
  /** Feet above sea level, given the ground. */
  height(ground: Ground): number;
  a: Biome; b: Biome;
  /** Share of the sheet that is there, 0..1. */
  cover: number;
  /** Stretches the pattern into bands round the centre. */
  bands: boolean;
  /** Radians a second round the centre. */
  speed: number;
}

/** A drifting lid of fog or cloud with torn edges, drawn as the style's own cloth or paint. */
export function sheet(style: StylePack, o: SheetSpec): Mesh {
  const g = new CircleGeometry(o.radiusFt, 48).rotateX(-Math.PI / 2).deleteAttribute('uv');
  const mesh = new Mesh(g, styledMaterial({
    style, chunks: ['terrain'], doubleSided: true,
    uniforms: {
      uA: { value: new Color(style.biomeColor[o.a]) }, uB: { value: new Color(style.biomeColor[o.b]) },
      uSheet: { value: [o.radiusFt, o.cover, o.bands ? 1 : 0, o.speed] },
    },
    vertex: /* glsl */ `
      varying vec3 vScene; varying vec2 vAt;
      void main() { vec4 p = modelMatrix * vec4(position, 1.0); vScene = p.xyz; vAt = position.xz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragment: {
      head: /* glsl */ `
        varying vec3 vScene; varying vec2 vAt; uniform vec3 uA, uB; uniform float uSheet[4];
        float lmHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 37.0); }
        float lmNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(lmHash(i), lmHash(i + vec2(1, 0)), f.x), mix(lmHash(i + vec2(0, 1)), lmHash(i + 1.0), f.x), f.y); }
        float lmFbm(vec2 p) { return 0.55 * lmNoise(p) + 0.3 * lmNoise(p * 2.1 + 5.0) + 0.15 * lmNoise(p * 4.3 + 9.0); }`,
      main: /* glsl */ `
        float r = length(vAt) / uSheet[0];
        // Inner rings turn faster, wound back every so often so that they never smear out.
        float turn = uTime * uSheet[3], n = 0.0;
        for (int k = 0; k < 2; k++) {
          float phase = fract(uTime / 40.0 + 0.5 * float(k)), a = turn + (phase - 0.5) * 40.0 * uSheet[3] * (1.0 - r);
          vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * vAt / uSheet[0];
          float pattern = uSheet[2] > 0.5
            ? lmFbm(vec2(length(q + 0.06 * vec2(lmNoise(q * 4.0), lmNoise(q * 4.0 + 7.0))) * 16.0 + float(k) * 31.0, 3.0 * lmNoise(q * 1.7 + 3.0)))
            : lmFbm(q * 9.0 + float(k) * 31.0);
          n += pattern * (1.0 - abs(2.0 * phase - 1.0));
        }
        float edge = 1.0 - smoothstep(0.7, 1.0, r);
        if (n < mix(1.0, 0.72 - 0.45 * uSheet[1], edge)) discard;
        ${SURFACE}
        s.normal = vec3(0.0, 1.0, 0.0); s.slope = 0.0; s.elevFt = 9000.0;
        float pale = smoothstep(0.42, 0.68, n);
        s.biomeA = pale > 0.5 ? ${o.b} : ${o.a}; s.biomeB = s.biomeA; s.biomeMix = 0.0;
        s.baseColor = mix(uA, uB, pale);
        vec4 c = styleTerrain(s);
        gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), 1.0);`,
    },
  }));
  const data = groundData(mesh);
  data.exaggerated = true;
  data.reseat = (ground) => { data.rideFt = o.height(ground) - ground.levelFt; };
  return mesh;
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
