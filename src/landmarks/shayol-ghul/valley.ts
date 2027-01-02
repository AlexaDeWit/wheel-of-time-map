// What people and Shadowspawn have left in Thakan'dar, each at its date (src/story/changes.ts): the forge at the foot of the slope, the thorn
// walls in the pass, the camp under the mountain, its end, and the grass after it. In feet from the peak, x to the east, before each part's own `at`.
import { BufferAttribute, BufferGeometry, Group, Matrix4, type Mesh } from 'three/webgpu';
import { attribute, vec3 } from 'three/tsl';
import { Biome, FEET_PER_MILE as MILE, type Role, type StylePack } from '../../contracts';
import { inMesh, Instances } from '../../core/shader';
import { plaza } from '../../kits/aiel/plaza';
import type { Form } from '../../kits/format';
import { Model, type V } from '../../kits/model';
import { facing } from '../../kits/shapes';
import { tents } from '../../kits/travelers/tents';
import { stateOf } from '../../story/changes';
import { at, madeOf, noise, riding, type Part, type Steps } from '../kit';
import { boulder, passSheet, slopeSheet } from './ground';
import { bend, FOOT, FORGE, half } from './shape';

type Ground = { at(x: number, z: number): number };
type Put = Matrix4[];
const wild = (i: number, k: number) => noise(i * 7.31 + 0.5, k * 3.17 + 0.5), TAU = 2 * Math.PI;
/** Ground is drawn this much over its sheet. */
const OVER = 5;

/** Models of the kits' making, each many times over, with their shades and in one dye. */
class Things {
  private readonly all: { role: Role; model: Model; tint?: string; puts: Put }[] = [];
  constructor(private readonly from: readonly [number, number], readonly ground: Ground) {}
  /** Where something stands on the ground, `up` feet over it, turned by `turn`, and grown. */
  on(x: number, z: number, turn = 0, size = 1, up = 0, tall = size): Matrix4 { return at(x - this.from[0], this.ground.at(x, z) + OVER + up, z - this.from[1], turn, size, tall, size); }
  add(role: Role, model: Model | ((m: Model) => unknown), puts: Put, tint?: string): this {
    if (typeof model === 'function') { const m = new Model(); model(m); model = m; }
    if (puts.length && model.pos.length) this.all.push({ role, model, tint, puts });
    return this;
  }
  *build(style: StylePack): Steps<Group> {
    const out = new Group();
    for (const { role, model, tint, puts } of this.all) {
      const pos = new Float32Array(model.pos), g = new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('normal', new BufferAttribute(facing(pos), 3));
      const mesh: Mesh = madeOf(role, new Instances(g, style.material(role, { tint, place: (p) => ({ ...inMesh(p), tint: vec3(attribute<'float'>('aTone', 'float')) }) }), puts.length));
      mesh.geometry.setAttribute('aTone', new BufferAttribute(new Float32Array(model.shade), 1));
      for (const [i, m] of puts.entries()) { (mesh as Instances).setMatrixAt(i, m); if (i % 400 === 399) yield; }
      (mesh as Instances).show(puts.length);
      out.add((mesh as Instances).bound());
      yield;
    }
    return out;
  }
}
const modelOf = (make: (m: Model) => unknown) => { const m = new Model(); make(m); return m; };

// ---------- The forge ----------
const W = 128, D = 54, H = 27, WALL = 3.2;
/** Courses of rough stone between two corners, each a little in or out. Openings are left as [from, to, low, high]. */
function rough(m: Model, a: number, b: number, h: number, put: (s: number, y: number, out: number) => V, holes: readonly (readonly [number, number, number, number])[], seed: number) {
  const rows = Math.round(h / 2.7), high = h / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * high, y1 = y0 + high;
    let s = a;
    for (let i = 0; s < b - 0.1; i++) {
      const long = 3.2 + 4.2 * wild(i + r * 31, seed);
      let e = Math.min(b, s + long);
      const cut = holes.find(([p, q, lo, hi]) => y1 > lo + 0.3 && y0 < hi - 0.3 && e > p && s < q);
      if (cut && s >= cut[0] - 0.01) { s = cut[1]; continue; }
      if (cut) e = cut[0];
      const out = 0.55 * wild(i + r * 17, seed + 3), g = 0.09, c = (k: number, y: number, o: number) => put(k, y, o);
      m.at(0.72 + 0.34 * wild(i + r * 13, seed + 7));
      m.quad(c(s + g, y0 + g, out), c(e - g, y0 + g, out), c(e - g, y1 - g, out), c(s + g, y1 - g, out));
      m.at(0.42).quad(c(s, y0, -0.1), c(e, y0, -0.1), c(e, y1, -0.1), c(s, y1, -0.1));
      m.at(0.6).quad(c(s + g, y1 - g, out), c(e - g, y1 - g, out), c(e - g, y1 - g, -0.1), c(s + g, y1 - g, -0.1));
      s = e;
    }
  }
}
const WINDOWS = [-54, -42, -30, 30, 42, 54].map((s) => [s - 1.3, s + 1.3, 8.1, 13.5] as const), DOOR = [-7, 7, 0, 13.5] as const;
function forge(t: Things, style: StylePack, fallen: boolean) {
  const [x, z] = FORGE, here = (up = 0) => t.on(x, z, 0, 1, up), stone = new Model(), roof = new Model(), light = new Model(), wood = new Model(), iron = new Model();
  const sides: [number, number, (s: number, y: number, out: number) => V, readonly (readonly [number, number, number, number])[]][] = [
    [-W / 2, W / 2, (s, y, o) => [s, y, D / 2 + o], [DOOR, ...WINDOWS]], [-W / 2, W / 2, (s, y, o) => [-s, y, -D / 2 - o], [...WINDOWS, [-18, -15.4, 8.1, 13.5], [15.4, 18, 8.1, 13.5]]],
    [-D / 2, D / 2, (s, y, o) => [W / 2 + o, y, -s], [[-12, -9.4, 8.1, 13.5], [9.4, 12, 8.1, 13.5]]], [-D / 2, D / 2, (s, y, o) => [-W / 2 - o, y, s], [[-12, -9.4, 8.1, 13.5], [9.4, 12, 8.1, 13.5]]],
  ];
  stone.at(0.5).box(-W / 2, -9, -D / 2, W / 2, 0.1, D / 2);
  for (const [i, [a, b, put, holes]] of sides.entries()) {
    const high = fallen ? [7.6, 13.4, 16, 5.2][i] : H;
    rough(stone, a, b, high, put, holes.filter((h) => h[3] <= high), i * 50);
    if (fallen) continue;
    for (const [p, q, lo, hi] of holes) { // lintel, sill and a bar, and the fire behind
      const c = (s: number, y: number, o: number) => put(s, y, o);
      stone.at(0.95).quad(c(p - 0.9, hi, 0.9), c(q + 0.9, hi, 0.9), c(q + 0.9, hi + 1.3, 0.9), c(p - 0.9, hi + 1.3, 0.9)).at(0.6).quad(c(p - 0.9, hi, 0), c(q + 0.9, hi, 0), c(q + 0.9, hi, 0.9), c(p - 0.9, hi, 0.9));
      if (lo) stone.at(0.9).quad(c(p - 0.6, lo - 0.9, 0.8), c(q + 0.6, lo - 0.9, 0.8), c(q + 0.6, lo, 0.8), c(p - 0.6, lo, 0.8)).quad(c(p - 0.6, lo, 0.8), c(q + 0.6, lo, 0.8), c(q + 0.6, lo, 0), c(p - 0.6, lo, 0));
      light.at(lo ? 1 : 0.8).quad(c(p, lo, -1.6), c(q, lo, -1.6), c(q, hi, -1.6), c(p, hi, -1.6));
      if (lo) { const a = put((p + q) / 2, lo, -0.4), b = put((p + q) / 2, hi, -0.4); iron.at(0.35).beam(a, b, 0.28, 0.28, false); }
    }
  }
  // Solid within, so that no light falls through it.
  if (!fallen) for (const [a, b, put] of sides) stone.at(0.16).quad(put(a, 0, -WALL), put(b, 0, -WALL), put(b, H, -WALL), put(a, H, -WALL));
  const ridge = H + 13, over = 2.6, slab = (s: number, x0: number, x1: number, u0: number, u1: number, lift: number): V[] => { const p = (k: number, u: number): V => [k, ridge + (H - ridge) * u + lift - u * 0.3, s * (D / 2 + over) * u]; return s > 0 ? [p(x0, u1), p(x1, u1), p(x1, u0), p(x0, u0)] : [p(x1, u1), p(x0, u1), p(x0, u0), p(x1, u0)]; };
  if (!fallen) {
    const rows = 7, cols = 22;
    for (const s of [1, -1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { // stone slates, each row over the next
      const x0 = -W / 2 - 2 + ((W + 4) * (c + (r % 2 ? 0.5 : 0))) / cols, x1 = Math.min(W / 2 + 2, x0 + (W + 4) / cols - 0.16), lift = 0.5 * wild(c + r * 23, 61);
      const q = slab(s, x0, x1, r / rows, (r + 1.12) / rows, lift + (r % 2) * 0.05);
      roof.at(0.74 + 0.3 * wild(c + r * 29, 62)).quad(q[0], q[1], q[2], q[3]).at(0.45).quad([q[0][0], q[0][1] - 0.7, q[0][2]], [q[1][0], q[1][1] - 0.7, q[1][2]], q[1], q[0]);
    }
    roof.at(0.3); for (const s of [1, -1]) { const q = slab(s, -W / 2, W / 2, 0, 1, -0.5); roof.quad(q[0], q[1], q[2], q[3]).quad(q[3], q[2], q[1], q[0]); }
    for (const e of [1, -1]) { const g: V[] = [[e * W / 2, H, e * D / 2], [e * W / 2, H, -e * D / 2], [e * W / 2, ridge - 0.5, 0]]; stone.at(0.8).tri(g[0], g[1], g[2]).at(0.3).tri(g[2], g[1], g[0]); }
    roof.at(0.9).box(-W / 2 - 2, ridge - 0.3, -1.1, W / 2 + 2, ridge + 0.9, 1.1);
    for (const [cx, high, r] of [[-44, 64, 6], [2, 78, 7.5], [46, 60, 6]] as const) { // chimneys, broad at the foot
      stone.at(0.8).lathe([[r * 1.15, H], [r, H + 12], [r * 0.82, high - 4], [r * 0.98, high - 3.4], [r * 0.95, high]], 9, [0.82, 0.74, 0.9, 1], cx, -6);
      light.at(0.85).lathe([[r * 0.7, high - 0.4], [0, high - 0.3]], 9, undefined, cx, -6);
    }
  } else {
    for (let i = 0; i < 26; i++) { // the roof lies inside, in pieces
      const px = (wild(i, 71) - 0.5) * (W - 14), pz = (wild(i, 72) - 0.5) * (D - 8), a = wild(i, 73) * TAU, l = 6 + 9 * wild(i, 74), w = 4 + 5 * wild(i, 75), y = 1 + 5 * wild(i, 76), tip = 3 + 5 * wild(i, 77), c = Math.cos(a), s = Math.sin(a);
      const p = (u: number, v: number, up: number): V => [px + u * c - v * s, y + up, pz + u * s + v * c], top: V[] = [p(-l, w, 0), p(l, w, tip), p(l, -w, tip), p(-l, -w, 0)], low = top.map(([k, h, g]): V => [k, h - 0.9, g]);
      roof.at(0.7 + 0.3 * wild(i, 78)).quad(top[0], top[1], top[2], top[3]).at(0.35).quad(low[3], low[2], low[1], low[0]);
      for (let k = 0; k < 4; k++) roof.at(0.5).quad(low[k], low[(k + 1) % 4], top[(k + 1) % 4], top[k]);
    }
    stone.at(0.75).lathe([[8.6, 0], [7.5, 9], [7, 14 ]], 9, undefined, 2, -6).at(0.3).lathe([[7, 14], [0, 12.6]], 9, undefined, 2, -6);
  }
  // Racks of blades, and anvils, on the side of the door.
  for (let i = 0; i < 9; i++) {
    const rx = -58 + i * 9.4 + (i > 4 ? 34 : 0), rz = D / 2 + 15 + 5 * wild(i, 81), tip = fallen && wild(i, 82) > 0.4;
    if (rx > W / 2 + 4) continue;
    const y = (h: number) => (tip ? 0.7 + h * 0.08 : h), zz = (h: number, k: number) => rz + k + (tip ? h : 0);
    for (const e of [0, 7.2]) wood.at(0.85).beam([rx + e, 0, rz], [rx + e, y(6.2), zz(6.2, 0)], 0.5, 0.5);
    for (const h of [2.2, 5.6]) wood.at(1).beam([rx - 0.4, y(h), zz(h, 0.2)], [rx + 7.6, y(h), zz(h, 0.2)], 0.3, 0.4);
    for (let b = 0; b < 8; b++) { const k = rx + 0.6 + b * 0.86, h = 4.4 + 1.6 * wild(b, i); iron.at(0.5 + 0.5 * wild(b, i + 9)).quad([k - 0.16, y(0.5), zz(0.5, 0.62)], [k + 0.16, y(0.5), zz(0.5, 0.62)], [k + 0.05, y(h + 1.2), zz(h, 0.5)], [k - 0.05, y(h + 1.2), zz(h, 0.5)]).at(0.3).beam([k - 0.5, y(1.5), zz(1.5, 0.64)], [k + 0.5, y(1.5), zz(1.5, 0.64)], 0.16, 0.16); }
  }
  for (const [ax, az] of [[14, D / 2 + 12], [-15, D / 2 + 10]] as const) iron.at(0.4).box(ax - 1, 0, az - 0.8, ax + 1, 1.6, az + 0.8).at(0.55).box(ax - 2.1, 1.6, az - 0.9, ax + 2.1, 2.6, az + 0.9).at(0.5).tri([ax + 2.1, 2.6, az - 0.9], [ax + 2.1, 2.6, az + 0.9], [ax + 3.9, 2.5, az]).tri([ax + 2.1, 1.7, az + 0.9], [ax + 3.9, 2.5, az], [ax + 2.1, 2.6, az + 0.9]).tri([ax + 2.1, 1.7, az - 0.9], [ax + 2.1, 2.6, az - 0.9], [ax + 3.9, 2.5, az]);
  const gray = style.blight.stone;
  t.add('stone', stone, [here()], style.biomeColor[Biome.BlastedLands]).add('stone', roof, [here()], gray).add('glow', light, [here(0)]).add('wood', wood, [here()]).add('metal', iron, [here()], gray);
  if (fallen) t.add('stone', new Model().at(0.8).box(-0.5, -0.5, -0.5, 0.5, 0.5, 0.5), Array.from({ length: 130 }, (_, i) => { const a = wild(i, 91) * TAU, r = 0.8 + 0.6 * wild(i, 92), s = 1.4 + 3 * wild(i, 93); return t.on(x + Math.cos(a) * (W / 2) * r, z + Math.sin(a) * (D / 2) * r, a * 3, s, 0.2, s * 0.7); }), gray);
  // The pens where captives were kept. We show them empty, and after the attack broken open.
  const pen = modelOf((m) => {
    for (const [a, b] of [[[-13, -9], [13, -9]], [[13, -9], [13, 9]], [[13, 9], [-13, 9]], [[-13, 9], [-13, -9]]] as const) {
      const n = a[0] === b[0] ? 9 : 13;
      for (let i = 0; i < n; i++) { const u = i / n, px = a[0] + (b[0] - a[0]) * u, pz = a[1] + (b[1] - a[1]) * u; if (b[1] === 9 && a[1] === 9 && Math.abs(px) < 3) continue; m.at(0.7 + 0.3 * wild(i, a[0] + 20)).beam([px, -1, pz], [px + 0.3 * (wild(i, 3) - 0.5), 8.4 + wild(i, 5), pz], 0.55, 0.55, false); }
      for (const h of [1.6, 6.8]) if (!(a[1] === 9 && b[1] === 9)) m.at(0.9).beam([a[0], h, a[1]], [b[0], h, b[1]], 0.45, 0.45, false); else for (const e of [[13, 3], [-3, -13]]) m.at(0.9).beam([e[0], h, 9], [e[1], h, 9], 0.45, 0.45, false);
    }
  });
  const gate = modelOf((m) => { for (let i = 0; i < 5; i++) m.at(0.8).beam([-2.6 + i * 1.3, 0.3, 0], [-2.6 + i * 1.3, 8, 0], 0.4, 0.4, false); for (const h of [1.6, 6.8]) m.at(0.95).beam([-2.9, h, 0], [2.9, h, 0], 0.4, 0.4); });
  const spots = [[-150, 20], [-150, 60], [-112, 84], [110, 70], [146, 40], [150, -4]] as const;
  t.add('wood', pen, spots.map(([px, pz], i) => t.on(x + px, z + pz, 0.2 * i)), style.blight.vine);
  t.add('wood', gate, spots.map(([px, pz], i) => { const a = 0.2 * i, k = fallen ? 15 : 9; const m = t.on(x + px + Math.sin(a) * k, z + pz + Math.cos(a) * k, a + (fallen ? 0.7 : 0)); return fallen ? m.multiply(new Matrix4().makeRotationX(1.45)) : m; }), style.blight.vine);
}

// ---------- The war ----------
const bush = (n: number) => modelOf((m) => { // canes that arch over each other, with thorns
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + n, r = 2 + 2.6 * wild(i, n + 1), h = 4 + 4.6 * wild(i, n + 2), sx = (wild(i, n + 3) - 0.5) * 5, sz = (wild(i, n + 4) - 0.5) * 5;
    let p: V = [sx, -0.6, sz];
    for (let k = 1; k <= 3; k++) { const u = k / 3, q: V = [sx + Math.cos(a) * r * u * 1.5, h * Math.sin(u * 2.5), sz + Math.sin(a) * r * u * 1.5]; m.at(0.5 + 0.35 * u).beam(p, q, 0.42 * (1.2 - u * 0.7), 0.42 * (1.2 - u * 0.7), false); const t: V = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; m.at(1).tri(t, [t[0] + 0.35, t[1], t[2] + 0.1], [t[0] + 0.1, t[1] + 1.1, t[2] - 0.5]).tri([t[0] + 0.35, t[1], t[2] + 0.1], t, [t[0] + 0.1, t[1] + 1.1, t[2] - 0.5]); p = q; }
  }
});
/** Where the seven walls of thorn stood, in miles from the peak, the second one the thickest. */
const WALLS = [15.05, 14.72, 14.42, 14.14, 13.86, 13.58, 13.3], PASS_AT = [14.1 * MILE, bend(14.1) * MILE] as const, CAMP_AT = [4.9 * MILE, -0.22 * MILE] as const;
/** A heap of wood for a fire, or for the dead, and flames on it. */
const pile = (long: number, wide: number, high: number) => modelOf((m) => { for (let r = 0; r * 0.9 < high; r++) for (let i = 0; i < wide; i++) { const s = (i - (wide - 1) / 2) * 1.15, l = long / 2 * (0.86 + 0.2 * wild(i, r)); m.at(0.65 + 0.4 * wild(i + r * 9, 4)); if (r % 2) m.beam([s, r * 0.9 + 0.5, -l], [s, r * 0.9 + 0.5, l], 0.9, 0.95); else m.beam([-l, r * 0.9 + 0.5, s * long / wide / 1.15], [l, r * 0.9 + 0.5, s * long / wide / 1.15], 0.9, 0.95); } });
const blaze = (n: number, r: number, h: number) => modelOf((m) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU * 2.6, d = r * wild(i, 3), t = h * (0.45 + 0.55 * wild(i, 5)) * (1 - d / r * 0.5), w = 0.5 + t * 0.14, x = Math.cos(a) * d, z = Math.sin(a) * d; for (let k = 0; k < 4; k++) { const b = (k / 4) * TAU, c = ((k + 1) / 4) * TAU; m.at(0.85 + 0.25 * wild(i, 7)).tri([x + w * Math.cos(c), 0, z + w * Math.sin(c)], [x + w * Math.cos(b), 0, z + w * Math.sin(b)], [x + 0.3 * t * (wild(i, 8) - 0.5), t, z + 0.3 * t * (wild(i, 9) - 0.5)]); } } });

function* inPass(level: number, style: StylePack, rich: boolean, is: string): Steps<Group> {
  const out = new Group();
  if (level || is === 'as-drawn') return out;
  const t = new Things(PASS_AT, yield* passSheet(rich)), held = is === 'held', over = !held && is !== 'pressed', bushes: Put[] = [[], [], []], logs: Put = [], rocks: Put = [], banks: Put = [], fires: Put = [];
  for (const [i, x] of WALLS.entries()) {
    const wide = half(x) * MILE * 1.16, deep = i === 1 ? 30 : 20, tall = i === 1 ? 1.35 : 1, step = rich ? 5.6 : 10.5;
    for (let n = -wide; n <= wide; n += step) for (let e = -deep / 2; e <= deep / 2; e += step) {
      const k = bushes[0].length * 3 + bushes[1].length + i * 97, broken = !held && Math.abs(n - 16 * Math.sin(i * 2)) < 26 + 12 * wild(k, 2); // trampled down where they came through
      if (broken && wild(k, 3) < 0.8) continue;
      const s = (0.85 + 0.4 * wild(k, 4)) * (broken ? 0.7 : 1), px = x * MILE + e + 3 * wild(k, 5);
      bushes[k % 3].push(t.on(px, bend(px / MILE) * MILE + n + 3 * (wild(k, 6) - 0.5), k * 1.7, s, broken ? -1 : 0, s * tall * (broken ? 0.3 : 1)));
    }
    for (let k = 0; k < 7; k++) { const px = x * MILE - 46 - 9 * wild(k, i), pz = bend(px / MILE) * MILE + (wild(k, i + 5) - 0.5) * 2 * (wide - 24); logs.push(t.on(px + (held ? 0 : 60 * wild(k, i + 8)), pz, (held ? 0 : 3 * wild(k, i + 9)) + 0.1 * k, 1, 0.2)); }
  }
  for (let i = 0; i < (rich ? 260 : 90); i++) { const px = (12.95 + 2.4 * wild(i, 21)) * MILE, s = i % 2 ? 1 : -1; rocks.push(t.on(px, bend(px / MILE) * MILE + s * half(px / MILE) * MILE * (held ? 0.72 + 0.4 * wild(i, 22) : 1.1 * wild(i, 22)), i * 1.3, 1 + 4.5 * wild(i, 23) ** 3)); }
  if (!held) for (let i = 0; i < 15; i++) { // earth thrown up breast high across the mouth, and fires along it
    const px = 13.02 * MILE, span = half(13.02) * MILE * 0.96, n = -span + (2 * span * (i + 0.5)) / 15;
    if (i === 7 || (over && i > 3 && i < 10 && i % 3)) continue;
    banks.push(t.on(px + 9 * Math.sin(i * 1.3), bend(px / MILE) * MILE + n, 0.12 * Math.sin(i * 2.1), 1, over ? -1.6 : 0));
    if (i % 3 === 1) fires.push(t.on(px + 34, bend(px / MILE) * MILE + n, i));
  }
  const thorn = style.blight.black;
  for (let k = 0; k < 3; k++) t.add('wood', bush(k * 11), bushes[k], k === 1 ? style.blight.vine : thorn);
  t.add('wood', (m) => m.at(0.75).lathe([[0, -9], [0.95, -9], [0.8, 9], [0, 9]], 7), logs.map((m) => m.clone().multiply(new Matrix4().makeRotationX(Math.PI / 2)).multiply(at(0, 0, -1))), thorn);
  t.add('stone', fromShape(boulder()), rocks, style.blight.stone);
  const span = (half(13.02) * MILE * 2) / 15;
  t.add('stone', (m) => { const p = (u: number, v: number): V => [[-7, -3.2, -1.4, 1.2, 5][v], [-1, 2.4, 4.3, 4.1, -1][v] + 0.5 * wild(u, v), (u / 5 - 0.5) * span * 1.08]; for (let u = 0; u < 5; u++) for (let v = 0; v < 4; v++) m.at(0.7 + 0.3 * wild(u * 4 + v, 6)).quad(p(u, v), p(u + 1, v), p(u + 1, v + 1), p(u, v + 1)); }, banks, style.blight.vine);
  t.add('wood', pile(9, 5, 3), fires, thorn);
  if (!over) t.add('glow', blaze(rich ? 22 : 10, 4, 12), fires.map((m) => m.clone().multiply(at(0, 2, 0))));
  return out.add(riding(yield* t.build(style), () => FOOT));
}
function fromShape(g: BufferGeometry): Model { const m = new Model(); m.pos.push(...g.attributes.position.array); for (let i = 0; i < m.pos.length / 3; i++) m.shade.push(0.8 + 0.25 * wild(Math.floor(i / 6), 3)); return m; }

/** A wagon driven by steam, as the Illuminators and Mat's smiths built them, lying where it broke. Only that such a wagon lay here is the book's. */
const steamwagon = { iron: modelOf((m) => {
  m.at(0.6).box(-4.2, 3.2, -9, 4.2, 4, 8).at(0.75);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU, p = (q: number, z: number, r = 2.7): V => [r * Math.cos(q), 7.2 + r * Math.sin(q), z]; m.at(i % 4 === 0 ? 0.95 : 0.7).quad(p(b, 7), p(a, 7), p(a, -5), p(b, -5)).at(0.55).tri([0, 7.2, 7], p(a, 7), p(b, 7)).tri([0, 7.2, -5], p(b, -5), p(a, -5)); for (const z of [-4, 1, 6]) m.at(1).quad(p(b, z + 0.5, 2.85), p(a, z + 0.5, 2.85), p(a, z, 2.85), p(b, z, 2.85)); }
  m.at(0.5).beam([0, 9.4, 5], [1.6, 15.2, 6.4], 1.5, 1.5).at(0.45).box(-3.4, 4, -8.6, 3.4, 8.4, -5.2);
}), wheels: modelOf((m) => {
  const wheel = (x: number, y: number, z: number, r: number, flatOn: boolean) => { const p = (a: number, q: number, o: number): V => (flatOn ? [x + q * Math.cos(a), y + o, z + q * Math.sin(a)] : [x + o, y + q * Math.sin(a), z + q * Math.cos(a)]); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, b = ((i + 1) / 14) * TAU; for (const [o, k] of [[0.35, 1], [-0.35, -1]] as const) { const q = [p(a, r - 0.6, o), p(b, r - 0.6, o), p(b, r, o), p(a, r, o)]; m.at(0.85); if (k > 0 !== flatOn) m.quad(q[3], q[2], q[1], q[0]); else m.quad(q[0], q[1], q[2], q[3]); } const q = [p(a, r, -0.35), p(b, r, -0.35), p(b, r, 0.35), p(a, r, 0.35)]; m.at(0.7).quad(q[0], q[1], q[2], q[3]).quad(q[3], q[2], q[1], q[0]); if (i % 2) m.at(0.9).beam(p(a, 0.3, 0), p(a, r - 0.5, 0), 0.34, 0.34, false); } };
  wheel(-4.9, 2.6, -6, 2.6, false); wheel(-4.9, 3.4, 4.6, 3.4, false); wheel(4.9, 2.6, -6, 2.6, false); wheel(11, 0.5, 7.5, 3.4, true);
}) };

function* camp(level: number, style: StylePack, rich: boolean, is: string, now: Parameters<typeof stateOf>[1]): Steps<Group> {
  const out = new Group();
  if (level) return out;
  const t = new Things(CAMP_AT, yield* slopeSheet(rich)), spot = (x: number, z: number, turn = 0, size = 1, up = 0) => t.on(x * MILE, z * MILE, turn, size, up);
  forge(t, style, stateOf('thakandar-forge', now) === 'fallen');
  yield;
  const thorn = style.blight.black, shape = ({ fine, plain }: Form) => modelOf(rich || plain === 'bare' ? fine : plain), form = (name: 'tent-walled' | 'tent-store' | 'tent-command') => shape(tents[name]), low = shape(plaza['tent-low']);
  if (is === 'held' || is === 'pressed') { // under the cave: Aiel, Tairens, the Windfinders in their ring, and those who lead
    const aiel: Put = [], tear: Put = [], stores: Put = [], chief: Put = [spot(4.79, -0.43, 1.3)];
    for (let i = 0; i < (rich ? 170 : 70); i++) { const a = i * 2.399, r = 0.011 * Math.sqrt(i + 2); aiel.push(spot(5.03 + r * 1.5 * Math.cos(a), -0.43 + r * Math.sin(a), a, 0.9 + 0.2 * wild(i, 1))); }
    for (let i = 0; i < (rich ? 84 : 36); i++) tear.push(spot(4.74 + 0.0125 * Math.floor(i / 7) + 0.002 * wild(i, 2), -0.27 + 0.0095 * (i % 7), Math.PI / 2));
    for (let i = 0; i < 9; i++) stores.push(spot(4.8 + 0.022 * (i % 5), -0.31 - 0.02 * Math.floor(i / 5), 0.06 * i));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; tear.push(spot(4.69 + 0.011 * Math.cos(a), -0.48 + 0.011 * Math.sin(a), Math.PI / 2 - a + Math.PI)); }
    t.add('sail', low, aiel, style.biomeColor[Biome.Desert]).add('sail', form('tent-walled'), tear).add('sail', form('tent-store'), stores).add('sail', form('tent-command'), chief, style.dyes.white);
    if (is === 'pressed') { const heaps = Array.from({ length: 16 }, (_, i) => spot(5.3 + 0.05 * wild(i, 5), -0.5 + 0.028 * i, i)); t.add('wood', pile(9, 5, 3), heaps, thorn).add('glow', blaze(rich ? 22 : 10, 4, 12), heaps.map((m) => m.clone().multiply(at(0, 2, 0)))); }
  }
  if (is === 'overrun' || is === 'sprouting' || is === 'bloom') { // cloth on the ground, and the wagons that came to the end of their road
    const rags: Put = [], sticks: Put = [];
    for (let i = 0; i < (rich ? 130 : 50); i++) { const near = i % 3, x = [4.74, 4.97, 4.8][near] + [0.14, 0.14, 0.1][near] * wild(i, 1), z = [-0.29, -0.52, -0.35][near] + [0.1, 0.18, 0.06][near] * wild(i, 2); rags.push(spot(x, z, i * 2.4, 0.7 + 0.7 * wild(i, 3))); if (i % 2) sticks.push(spot(x + 0.001, z, i * 1.1)); }
    t.add('sail', (m) => { const p = (i: number, j: number): V => [(i / 4 - 0.5) * 15 + Math.sin(j * 2), Math.max(0.15, 1.5 * wild(i, j + 40) * (i % 4 && j % 3 ? 1 : 0.2)), (j / 3 - 0.5) * 11 + Math.sin(i * 1.7)]; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.at(0.55 + 0.35 * wild(i * 3 + j, 9)).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); }, rags, style.biomeColor[Biome.Desert]);
    t.add('wood', (m) => m.at(0.7).beam([-1, 0, 0], [5, 3.4, 1], 0.4).beam([0, 0.2, 3], [7, 0.4, 0.5], 0.4).beam([3, 0, -3], [2, 5.2, -1.6], 0.35), sticks, thorn);
    const wrecks = [spot(4.668, -0.318, 0.8), spot(4.93, -0.3, 2.9), spot(5.16, -0.16, 4.4), spot(5.34, -0.37, 1.9)].map((m, i) => m.multiply(new Matrix4().makeRotationZ([0.24, -0.12, 0.3, 0.16][i])));
    t.add('metal', steamwagon.iron, wrecks, style.blight.stone).add('wood', steamwagon.wheels, wrecks, style.blight.vine);
  }
  if (is === 'bloom') { // after the battle: the healers' great tent, others round it, and a pyre
    t.add('sail', form('tent-command'), [spot(4.78, -0.25, 0.4, 1.5), ...Array.from({ length: 5 }, (_, i) => spot(4.84 + 0.03 * i, -0.2 + 0.012 * (i % 2), 0.4))], style.dyes.white);
    t.add('sail', form('tent-walled'), Array.from({ length: 26 }, (_, i) => spot(4.72 + 0.03 * (i % 9) + 0.008 * wild(i, 7), -0.15 + 0.022 * Math.floor(i / 9), 0.5 * wild(i, 8))));
    t.add('wood', pile(13, 9, 6), [spot(4.72, -0.31, 0.3)]);
  }
  if (is === 'sprouting' || is === 'bloom') { // the first green, and then grass over everything, and flowers in it
    const grass: Put = [], blooms: Put[] = [[], [], []], n = (is === 'bloom' ? 7_000 : 1_100) * (rich ? 1 : 0.3);
    for (let i = 0; i < n; i++) {
      const r = (is === 'bloom' ? 0.22 : 0.16) * Math.sqrt(i / n), a = i * 2.399, x = 4.84 + r * Math.cos(a) + 0.006 * wild(i, 1), z = -0.27 + r * 0.8 * Math.sin(a) + 0.006 * wild(i, 2);
      if (Math.abs(z * MILE - FORGE[1]) < 40 && Math.abs(x * MILE - FORGE[0]) < 76) continue;
      const m = spot(x, z, i, (is === 'bloom' ? 1.35 : 0.6) * (0.7 + 0.8 * wild(i, 3)));
      grass.push(m); if (is === 'bloom' && wild(i, 4) > 0.55) blooms[i % 3].push(m);
      if (i % 300 === 299) yield;
    }
    t.add('leaf', (m) => { for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.5 + 1.5 * wild(k, 2), x = r * Math.cos(a * 2.4), z = r * Math.sin(a * 2.4), h = 0.9 + 1.1 * wild(k, 3), c = 0.1 * Math.cos(a), s = 0.1 * Math.sin(a), tip: V = [x + 0.5 * Math.cos(a * 3), h, z + 0.5 * Math.sin(a * 3)]; m.at(0.8 + 0.3 * wild(k, 4)).tri([x - c, -0.2, z - s], [x + c, -0.2, z + s], tip).tri([x + c, -0.2, z + s], [x - c, -0.2, z - s], tip); } }, grass);
    const flower = modelOf((m) => { for (let k = 0; k < 3; k++) { const x = 1.3 * Math.cos(k * 2.1 + 1), z = 1.3 * Math.sin(k * 2.1 + 1), y = 1.5 + 0.5 * k; for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU, b = a + 0.95; m.at(0.9 + 0.2 * (p % 2)).tri([x, y - 0.06, z], [x + 0.46 * Math.cos(b), y + 0.1, z + 0.46 * Math.sin(b)], [x + 0.46 * Math.cos(a), y + 0.1, z + 0.46 * Math.sin(a)]); } } });
    for (const [k, dye] of [style.dyes.gold, style.dyes.white, style.dyes.sky].entries()) t.add('sail', flower, blooms[k], dye);
  }
  return out.add(riding(yield* t.build(style), () => FOOT));
}
export const living: readonly Part[] = [
  { id: 'thakandar-camp', at: CAMP_AT, sizeFt: 2.2 * MILE, dated: ['thakandar-war', 'thakandar-forge'], build: (level, style, rich = false, now) => camp(level, style, rich, stateOf('thakandar-war', now), now) },
  { id: 'thakandar-thorns', at: PASS_AT, sizeFt: 3 * MILE, dated: ['thakandar-war'], build: (level, style, rich = false, now) => inPass(level, style, rich, stateOf('thakandar-war', now)) },
];
