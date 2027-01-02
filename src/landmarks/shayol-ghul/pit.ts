// The cave under Shayol Ghul, built from hollow.ts: what one sees between the path and the lake. Its light is its own, so a style shades it by
// itself (Shade.pit). In feet from the cave's mouth, x to the east.
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, type Material } from 'three/webgpu';
import { attribute, cos, positionGeometry, sin, varying, vec3 } from 'three/tsl';
import type { PitFace, StylePack } from '../../contracts';
import { modelAt, sceneUniforms, sight, styledMaterial, toClip } from '../../core/shader';
import { cone, flat, groundData, noise, smooth, type Steps } from '../kit';
import { DEEP, edgeAt, floorOf, HALL, halfOf, LAKE_Y, LEDGE_Y, middle, radiusAt, SKY_Y, tallOf } from './hollow';
import { FACE } from './shape';

type V = [number, number, number];
/** Rows of points joined into cloth. Seen from the side where the rows run up and the columns to the right. */
export function netOf(rows: V[][], open?: (r: number, c: number) => boolean): BufferGeometry {
  const pos: number[] = [], w = rows[0].length;
  for (let r = 1; r < rows.length; r++) for (let c = 1; c < w; c++) {
    if (open?.(r - 1, c - 1)) continue;
    const a = rows[r - 1][c - 1], b = rows[r - 1][c], e = rows[r][c], f = rows[r][c - 1];
    pos.push(...a, ...b, ...e, ...a, ...e, ...f);
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
}
const wild = (i: number, k: number) => noise(i * 7.31 + 0.5, k * 3.17 + 0.5);
const BACK = 7, ARCH = 13;
/** One ring of the tunnel, as [n, y]: along the floor from south to north, then over the roof and back. */
function ringAt(d: number, rough = 1): [number, number][] {
  const m = middle(d), w = halfOf(d), h = tallOf(d), y = floorOf(d), out: [number, number][] = [];
  for (let i = 0; i < BACK; i++) { const u = 1 - (2 * i) / BACK; out.push([m + w * u, y + 1.1 * u ** 6]); } // worn into a shallow trough
  for (let i = 0; i <= ARCH; i++) {
    const a = (i / ARCH) * Math.PI, c = Math.cos(a), s = Math.sin(a), k = 1 + rough * 0.16 * (wild(d / 9, i) - 0.35);
    out.push([m - w * Math.sign(c) * Math.abs(c) ** 0.55 * (i && i < ARCH ? k : 1), y + (i && i < ARCH ? h * s ** 0.75 * k : 1.1)]);
  }
  return out;
}
/** What frames an opening: from its edge outward, standing proud, and then back into the rock. `at` puts a point [n, y] that is `out` feet before the wall. */
function collar(ring: [number, number][], wide: number, at: (n: number, y: number, out: number) => V): V[][] {
  const mid = ring.reduce((s, p) => s + p[0], 0) / ring.length, low = Math.min(...ring.map((p) => p[1])), top = Math.max(...ring.map((p) => p[1]));
  const step = (k: number, out: number, rough: number) => ring.map(([n, y], i) => {
    const x = n - mid, up = y - low - (top - low) * 0.42, l = Math.hypot(x, up), q = i === ring.length - 1 ? 0 : i, r = 1 + rough * (wild(q, k * 9) - 0.5);
    return at(mid + x + (x / l) * wide * k * r, y + (up / l) * wide * k * r * (up < 0 ? 0.3 : 1), out * r);
  });
  return [ring.map(([n, y]) => at(n, y, 0.4)), step(0.25, 2.6, 0.9), step(0.6, 2.1, 0.8), step(1, -5, 0.5)];
}
const turnOver = (rows: V[][]) => rows.map((r) => [...r].reverse());

/** The rock before the opening, which the daylight falls on, and the cone that a tooth is made of. */
export function mouthShape(shut: boolean): BufferGeometry[] {
  const ring = ringAt(0), on = (n: number, y: number, out: number): V => [out - Math.max(0, y) * FACE.lean, y, n], parts = [netOf(turnOver(collar(ring, 6.5, on)))];
  const many = shut ? 8 : 9;
  for (let i = 0; i < many; i++) { // teeth along the lip. Shut, each bites down between two that come up
    const u = (i + 0.5) / many * 2 - 1, n = u * 7, up = 12.5 * (1 - u * u) ** 0.4, long = shut ? up * (0.68 + 0.16 * wild(i, 3)) : 1.6 + 2.6 * wild(i, 3) * (1 - Math.abs(u) * 0.5);
    parts.push(cone(shut ? 0.98 : 0.5, long, 5).rotateX(Math.PI).translate((shut ? 0.9 : 0.4) - up * FACE.lean, up + 0.9, n));
    if (shut && i) parts.push(cone(1.02, 7.4 + 2.6 * wild(i, 5) - 2.5 * (i / many * 2 - 1) ** 2, 5).translate(-0.2, -0.5, n - 14 / many / 2));
  }
  if (shut) { // and the rock that has closed behind them
    const wall = ring.map(([n, y]): V => on(n, y, -1.6)), mid = on(0, 6, -1.2), pos = wall.flatMap((p, i) => [...mid, ...wall[(i + 1) % wall.length], ...p]);
    const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    parts.push(g);
  }
  return parts;
}

const teeth: BufferGeometry[] = [];
/** A tooth that hangs from the roof, or stands on the floor: a cone with a bend, in flat faces. */
function tooth(n: number): BufferGeometry {
  return (teeth[n] ??= (() => {
    const rows = Array.from({ length: 4 }, (_, r): V[] => Array.from({ length: 6 }, (_, c) => { const a = -((c % 5) / 5) * 2 * Math.PI, k = (1 - r / 3) ** 1.2 * (0.82 + 0.36 * wild(c % 5 + r * 5, n)); return [Math.cos(a) * k + 0.25 * (r / 3) ** 2 * (wild(n, 5) - 0.5), r / 3, Math.sin(a) * k]; }));
    return netOf(rows);
  })());
}
function* join(list: BufferGeometry[]): Steps<BufferGeometry> {
  const size = list.reduce((s, g) => s + g.attributes.position.count * 3, 0), pos = new Float32Array(size), nor = new Float32Array(size);
  let k = 0;
  for (const g of list) { pos.set(g.attributes.position.array, k); nor.set(g.attributes.normal.array, k); k += g.attributes.position.count * 3; if (k % 7 === 0) yield; }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('normal', new BufferAttribute(nor, 3));
  g.computeBoundingSphere();
  return g;
}

/** All of the rock inside: the tunnel with its teeth, the ledge and the hall's wall. */
export function* rockShape(rich: boolean, hall: boolean): Steps<BufferGeometry> {
  const list: BufferGeometry[] = [], step = rich ? 8 : 16, n = Math.round(DEEP / step);
  let rows: V[][] = [];
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * (DEEP + 3);
    rows.push(ringAt(d).map(([s, y]): V => [-d - Math.max(0, y - floorOf(d)) * FACE.lean * smooth(30, 0, d), y, s]));
    if (i % 24 === 23 || i === n) { list.push(netOf(rows)); rows = [rows[rows.length - 1]]; yield; }
  }
  for (let i = 0, d = 26; d < DEEP - 8; i++, d += (rich ? 2.1 : 5) + 3 * wild(i, 1)) { // teeth
    const u = wild(i, 2) * 2 - 1, w = halfOf(d), h = tallOf(d), m = middle(d), y = floorOf(d), roof = h * Math.max(0.1, 1 - (u * 0.9) ** 2) ** 0.375, most = Math.abs(u) < 0.62 ? Math.min(h * 0.28, roof - 8.4) : roof * 0.62, long = most * (0.45 + 0.55 * wild(i, 4));
    if (long < 0.5) continue;
    const r = 0.22 + 0.13 * long;
    list.push(tooth(i % 7).clone().applyMatrix4(new Matrix4().makeScale(r, long + 0.9, r)).rotateX(Math.PI).translate(-d, y + roof + 0.9, m + u * w * 0.9));
    if (Math.abs(u) > 0.86 && i % 3 === 0) list.push(tooth(i % 7).clone().applyMatrix4(new Matrix4().makeScale(0.5, 1.5 + 2 * wild(i, 6), 0.5)).translate(-d - 2, y + 0.7, m + Math.sign(u) * (w - 0.9)));
    if (i % 60 === 0) yield;
  }
  // The ledge: its top, and the broken edge down to the lake.
  const across = rich ? 64 : 28, chord = (k: number) => (2 * (k / across) - 1) * 196, lip = (k: number) => edgeAt(chord(k));
  const wallD = (s: number) => DEEP + HALL.radius - Math.sqrt(Math.max(0, (HALL.radius + 6) ** 2 - s * s));
  const top = [1, 0.66, 0.33, 0].map((t) => Array.from({ length: across + 1 }, (_, k): V => { const s = chord(k), a = wallD(s), b = lip(k); return [-(a + (Math.max(a, b) - a) * (1 - t)), LEDGE_Y + (t && t < 1 ? 0.35 * (wild(k, t * 9) - 0.5) : 0), s]; }));
  list.push(netOf(turnOver(top)));
  const face = [0, 0.15, 0.4, 0.7, 1].map((t, r) => Array.from({ length: across + 1 }, (_, k): V => [-(Math.max(wallD(chord(k)), lip(k)) - 7 * t + (t ? 5 * (wild(k, r + 20) - 0.5) : 0)), LEDGE_Y - (HALL.lake + 4) * t, chord(k)]));
  list.push(netOf(face.reverse()));
  for (let i = 0; i < 26; i++) { // stalagmites against the wall at the back of the ledge
    const s = (i % 2 ? 1 : -1) * (17 + 150 * wild(i, 11)), d = wallD(s) + 9 + 9 * wild(i, 12), h = 2 + 7 * wild(i, 13) ** 2;
    if (d < edgeAt(s) - 12) list.push(tooth(i % 7).clone().applyMatrix4(new Matrix4().makeScale(0.5 + h * 0.13, h, 0.5 + h * 0.13)).translate(-d, LEDGE_Y - 0.2, s));
  }
  yield;
  // The hall, in tiers that lean in, with the opening that the tunnel comes through.
  const round = rich ? 96 : 40, up = rich ? 44 : 18, high = hall ? SKY_Y + 6 : LEDGE_Y + 130;
  const levels = [LAKE_Y - 6, LAKE_Y + 20, LEDGE_Y - 1, LEDGE_Y + 24, ...Array.from({ length: up }, (_, i) => LEDGE_Y + 24 + (high - LEDGE_Y - 24) * ((i + 1) / up) ** 1.25)];
  const walls = levels.map((y, r) => Array.from({ length: round + 1 }, (_, c): V => {
    const a = ((c % round) / round + 0.5 / round) * 2 * Math.PI, k = radiusAt(y) + (r > 3 ? 14 * (noise((c % round) * 0.9, y / 34) - 0.35) + 5 * (r % 2) : 0);
    return [-(DEEP + HALL.radius) + k * Math.cos(a), y, k * Math.sin(a)];
  }));
  const gap = (r: number, c: number) => r === 2 && (c === round - 1); // straight east, where its angle passes 0
  list.push(netOf(walls, gap));
  list.push(netOf(collar(ringAt(DEEP), rich ? 9 : 16, (s, y, out) => [-DEEP - 1 - out, y, s])));
  yield;
  return yield* join(list);
}

/** A flat disc, seen from above or from below. */
function disc(y: number, r: number, below = false): BufferGeometry {
  const n = 48, pos: number[] = [], x = -(DEEP + HALL.radius);
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, p = [x + r * Math.cos(a), y, r * Math.sin(a)], q = [x + r * Math.cos(b), y, r * Math.sin(b)]; pos.push(x, y, 0, ...(below ? p : q), ...(below ? q : p)); }
  return flat(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)));
}
/** Flames over the lake, as high as a man and higher. `aFlame`: where each stands, and a number of its own. */
function flames(count: number): BufferGeometry {
  const pos: number[] = [], own: number[] = [], sides = 5, rows = 4;
  for (let i = 0; i < count; i++) {
    const a = wild(i, 31) * 7 + i * 2.4, r = 235 * Math.sqrt(wild(i, 32)), x = -(DEEP + HALL.radius) + r * Math.cos(a), z = r * Math.sin(a), tall = 6 + 13 * wild(i, 33) ** 2, wide = 0.8 + tall * 0.085;
    if (-x < edgeAt(z) + 4) continue;
    const p = (k: number, c: number): V => { const v = k / rows, t = (c / sides) * 2 * Math.PI, w = wide * (1 - v) ** 0.8 * (1 + 0.6 * Math.sin(v * 3)); return [w * Math.cos(t), tall * v, w * Math.sin(t)]; };
    for (let k = 0; k < rows; k++) for (let c = 0; c < sides; c++) for (const q of [p(k, c), p(k + 1, c), p(k + 1, c + 1), p(k, c), p(k + 1, c + 1), p(k, c + 1)]) { pos.push(x + q[0], LAKE_Y - 0.5 + q[1], z + q[2]); own.push(x, z, q[1] / tall, wild(i, 34)); }
  }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)).setAttribute('aFlame', new BufferAttribute(new Float32Array(own), 4));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
/** Where the hall was: one dark that begins at the ledge, and closes over it. */
function nothing(): BufferGeometry {
  const n = 40, rows = Array.from({ length: 18 }, (_, r) => Array.from({ length: n + 1 }, (_, c): V => {
    const s = (2 * (c / n) - 1) * 215, t = r / 17, a = Math.max(0, t - 0.45) / 0.55 * Math.PI / 2, y = LEDGE_Y - 50 + Math.min(t, 0.45) / 0.45 * 88 + 62 * Math.sin(a);
    return [-(edgeAt(s) - 2 + (r < 8 ? 3 : 0) - 96 * (1 - Math.cos(a))), y, s];
  }));
  return netOf(turnOver(rows));
}

function pitMaterial(style: StylePack, face: PitFace['face'], cold = false): Material {
  const shade = style.shade.pit;
  if (!shade) return face === 'rock' ? style.material('stone', { tint: style.blight.stone }) : face === 'nothing' ? style.material('stone', { tint: style.blight.black }) : style.material('glow', { tint: style.blight.red });
  let p = positionGeometry;
  const flame = face === 'flame' ? attribute<'vec4'>('aFlame', 'vec4') : null, { uTime } = sceneUniforms;
  if (flame) { // it licks up and sinks again, and its tip sways
    const t = uTime.mul(flame.w.mul(0.9).add(1.1)).add(flame.w.mul(40)), up = flame.z.mul(flame.z), rise = sin(t).mul(0.22).add(sin(t.mul(0.43)).mul(0.25)).add(0.78);
    p = vec3(p.x.add(sin(t.mul(0.8)).mul(up).mul(1.6)), p.y.sub(LAKE_Y).mul(rise).add(LAKE_Y), p.z.add(cos(t.mul(0.67)).mul(up).mul(1.6))) as unknown as typeof p;
  }
  const at = modelAt(p), local = varying(positionGeometry), normal = varying(attribute<'vec3'>('normal', 'vec3')), up = flame ? varying(flame.z) : null;
  return styledMaterial({ clip: toClip(at), color: () => { const { miles, dir } = sight(at); return shade({ face, at: local, normal, miles, dir, up: up ?? miles.mul(0), cold }); } });
}

function faced(g: BufferGeometry, style: StylePack, face: PitFace['face'], cold?: boolean): Mesh {
  const mesh = new Mesh(g, pitMaterial(style, face, cold));
  groundData(mesh).own = !!style.shade.pit;
  return mesh;
}

/** Everything inside the mountain, in up to four draws. */
export function* insides(style: StylePack, rich: boolean, hall: boolean): Steps<Group> {
  const out = new Group().add(faced(yield* rockShape(rich, hall), style, 'rock', !hall));
  yield;
  if (!hall) return out.add(faced(nothing(), style, 'nothing'));
  out.add(faced(disc(LAKE_Y, HALL.radius + 6), style, 'lake'), faced(disc(SKY_Y, radiusAt(SKY_Y) + 20, true), style, 'sky'));
  yield;
  return out.add(faced(flames(rich ? 320 : 110), style, 'flame'));
}
