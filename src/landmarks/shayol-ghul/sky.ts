// What hangs over Shayol Ghul and climbs up to it: the smoke of the forge, steam from the gashes, the clouds that hide the peak, and
// what becomes of them on the last day. From the books: smoke that climbs as straight as a cord and doesn't thin out (AMoL 20), steam from
// gashes all over the slope and the valley (LoC prologue, AMoL 20), white clouds and black turning round each other over the peak (AMoL 40, 45), and a beam
// of light out of the top of the mountain, which melts its tip and burns the clouds away (AMoL 48). Ours: how high, how wide, and where.
import { BufferAttribute, BufferGeometry, Group, Mesh, type Material } from 'three/webgpu';
import { attribute, cameraPosition, cos, modelWorldMatrix, sin, smoothstep, vec3 } from 'three/tsl';
import { Biome, FEET_PER_MILE as MILE, type Role, type StylePack } from '../../contracts';
import { columnOf, modelAt, sceneUniforms } from '../../core/shader';
import { stateOf } from '../../story/changes';
import { bank, billowRing, groundData, madeOf, noise, riding, smooth, type Billow, type Part, type Steps } from '../kit';
import { FOOT, risesFt, SUMMIT_FT } from './shape';

const wild = (i: number, k: number) => noise(i * 7.31 + 0.5, k * 3.17 + 0.5);
/** A column from `y0` to `y1` feet over the land around, `wide` at a share of its height. */
export interface Column { x: number; z: number; y0: number; y1: number; wide(v: number): number; rows: number; sides: number; /** Feet that its top has drifted off. */ off?: readonly [number, number] }
/** Columns that climb without end: their swells and their threads travel up them. `speed` in feet a second. */
export function columns(style: StylePack, role: Role, tint: string, list: readonly Column[], speed: number, swell = 0.16): Mesh {
  const pos: number[] = [], nor: number[] = [], mid: number[] = [], index: number[] = [];
  for (const [n, { x: fromX, z: fromZ, y0, y1, wide, rows, sides, off = [0, 0] }] of list.entries()) {
    const first = pos.length / 3;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= sides; c++) { const v = (r / rows) ** 1.2, a = (c / sides) * 2 * Math.PI, w = Math.max(0.05, wide(v)), x = fromX + off[0] * v * v, z = fromZ + off[1] * v * v; pos.push(x + w * Math.cos(a), y0 + (y1 - y0) * v, z + w * Math.sin(a)); nor.push(Math.cos(a), 0.1, Math.sin(a)); mid.push(x, z, w, wild(n, 77) * 40); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < sides; c++) { const i = first + r * (sides + 1) + c; index.push(i, i + sides + 1, i + 1, i + 1, i + sides + 1, i + sides + 2); }
  }
  const g = new BufferGeometry().setIndex(index).setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)).setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)).setAttribute('aMid', new BufferAttribute(new Float32Array(mid), 4));
  g.computeBoundingSphere();
  const material: Material = style.material(role, { tint, place: (p) => {
    const at = attribute<'vec4'>('aMid', 'vec4'), climbed = p.y.sub(sceneUniforms.uTime.mul(speed)), w = at.z, k = climbed.div(w.mul(2.2).add(20)).add(at.w);
    const grown = sin(k).mul(0.6).add(sin(k.mul(0.47).add(1.3)).mul(0.8)).mul(swell).add(1), lean = smoothstep(0, 400, w.mul(4)).mul(w).mul(0.2);
    const to = vec3(at.x.add(p.x.sub(at.x).mul(grown)).add(sin(k.mul(0.31)).mul(lean)), p.y, at.y.add(p.z.sub(at.y).mul(grown)).add(cos(k.mul(0.37)).mul(lean)));
    return { fromEye: modelAt(to).sub(cameraPosition), axes: [columnOf(modelWorldMatrix, 0), columnOf(modelWorldMatrix, 1), columnOf(modelWorldMatrix, 2)], seed: k.mul(0), local: vec3(p.x, climbed, p.z) };
  } });
  const mesh = new Mesh(g, material);
  groundData(mesh).own = groundData(mesh).soft = true;
  return mesh;
}
const onFoot = <T extends Mesh>(o: T) => riding(o, () => FOOT);

/** The clouds round the mountain. They hide its top until the last day. */
export function lid(style: StylePack, sky: string): Mesh | null {
  if (sky !== 'as-drawn') return null; // by then other clouds have come: see `arm`
  const low = [...billowRing(16, 1.5, 22_500, 0.8, 2, 0.4), ...billowRing(26, 2.8, 22_500, 0.95, 3), ...billowRing(38, 4.4, 22_500, 1.05, 4, -0.2)];
  return bank(style, [...billowRing(5, 0.1, 26_500, 0.8, 7, 0.1), ...billowRing(10, 0.75, 24_300, 0.85, 5, 0.35), ...low], 0.012, true);
}
/** One of two arms of cloud that turn round each other, like the halves of the ancient sign. */
const arm = (from: number): Billow[] => Array.from({ length: 26 }, (_, i) => {
  const t = i / 25, a = from + t * Math.PI * 1.25, fat = Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) ** 0.7, r = (0.5 + 2.9 * t) * MILE;
  return { x: r * Math.cos(a), z: r * Math.sin(a), y: 28_400 + 1_700 * wild(i, from), lift: 0.3 * (wild(i, 5) - 0.5), r: (0.35 + 0.75 * fat * (0.75 + 0.5 * wild(i, 6))) * MILE };
});

const GASHES = Array.from({ length: 46 }, (_, i) => { // on the slope that looks down the valley, and on its floor
  const a = (wild(i, 1) - 0.5) * 2.3, r = i % 3 ? 2.2 + 2.9 * wild(i, 2) : 5 + 3 * wild(i, 2);
  return [r * Math.cos(a), r * Math.sin(a) * (i % 3 ? 1 : 0.16), 1 + 10 * wild(i, 3) ** 2] as const;
});
const STEAM_AT = [3.6 * MILE, 0] as const;
export const skies: readonly Part[] = [
  { id: 'shayol-steam', at: STEAM_AT, sizeFt: 8 * MILE, dated: ['thakandar-war'], *build(level, style, _rich, now): Steps<Group> {
    const out = new Group();
    if (level || stateOf('thakandar-war', now) === 'bloom') return out;
    const list = GASHES.flatMap(([x, z, r], i) => [0, 1, 2].map((k): Column => { // three tongues from each, that lean apart
      const y0 = risesFt(x, z) - 12, tall = (120 + 34 * r) * [1, 0.7, 0.5][k], a = i * 2.4 + k * 2.1;
      return { x: x * MILE - STEAM_AT[0] + r * 0.6 * Math.cos(a), z: z * MILE + r * 0.6 * Math.sin(a), y0, y1: y0 + tall, rows: 9, sides: 6, off: [-tall * 0.16 + r * 3 * Math.cos(a), tall * 0.1 + r * 3 * Math.sin(a)], wide: (v) => r * (0.45 + 3.1 * v ** 0.8) * (1 - smooth(0.42, 1, v)) };
    }));
    yield;
    return out.add(onFoot(columns(style, 'sail', style.biomeColor[Biome.Ice], list, 16, 0.3)));
  } },
  { id: 'shayol-contest', at: [0, 0], sizeFt: 40 * MILE, dated: ['shayol-sky'], *build(level, style, _rich, now): Steps<Group> {
    const out = new Group(), is = stateOf('shayol-sky', now);
    if (is === 'contested') out.add(bank(style, arm(0), -0.02, true), bank(style, arm(Math.PI), -0.02));
    yield;
    if (is !== 'beam' || level === 2) return out;
    // The light goes on beyond the sky. Round its foot the rock runs down in streams.
    const top = Math.min(SUMMIT_FT, TIP) - 500, light = columns(style, 'glow', style.dyes.white, [{ x: 0, z: 0, y0: top, y1: 110 * MILE, rows: 30, sides: 12, wide: (v) => 560 + 700 * v * (1 - smooth(0.7, 1, v)) - 560 * smooth(0.7, 1, v) }], 2_400, 0.05);
    const pos: number[] = [];
    for (let i = 0; i < 17; i++) for (let k = 0, n = 9, a = (i / 17) * 2 * Math.PI, long = 0.25 + 0.75 * wild(i, 9); k < n; k++) {
      const p = (j: number, s: number) => { const r = 0.02 + long * (j / n), b = a + 0.3 * Math.sin(j * 0.7 + i), w = (70 + 60 * wild(i, 8)) * (1 - j / n) / MILE, x = r * Math.cos(b) - s * w * Math.sin(b), z = r * Math.sin(b) + s * w * Math.cos(b); return [x * MILE, Math.min(risesFt(x, z), TIP) + 70, z * MILE]; };
      const [q, e, f, g] = [p(k, -1), p(k, 1), p(k + 1, 1), p(k + 1, -1)];
      pos.push(...q, ...e, ...f, ...q, ...f, ...g, ...f, ...e, ...q, ...g, ...f, ...q);
    }
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    return out.add(onFoot(light), onFoot(madeOf('glow', new Mesh(g, style.material('glow')))));
  } },
];
/** Where the mountain ends once its tip has melted away. */
export const TIP = 24_700;
