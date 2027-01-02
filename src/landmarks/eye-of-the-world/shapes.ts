// What one sees under the Green Man's hill, built from hollow.ts. In feet, x east of the arch, y up from the clearing and z south of
// the corridor's beginning. No daylight comes down here. The light is that of the walls and the crystals, so it is worked out once
// and kept in the corners: `aOwn` holds how bright each is, a number of its own, and which kind of crystal it belongs to.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { noise, type Steps } from '../kit';
import { bowl, DEEP, FLOOR, floorOf, HIGH, MID, middle, OPEN, PANEL, POOL, shore, SPRING, STAIR, stair, TALL, UPRIGHT, wallAt } from './hollow';

type V = [number, number, number];
const chance = (i: number, k = 0) => { const v = Math.sin(i * 91.7 + k * 47.3) * 15731.7; return v - Math.floor(v); };
const TAU = 2 * Math.PI;

/** Triangles with flat faces, each turned to where it is seen from. */
class Cloth {
  readonly pos: number[] = []; readonly nor: number[] = []; readonly own: number[] = [];
  /** `light` is asked at every corner, and given the way the face looks. */
  constructor(private readonly light: (p: V, n: V) => [much: number, seed: number, kind: number]) {}
  tri(a: V, b: V, c: V, eye: V, away = false): this {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-6) return this;
    const to = n[0] * (eye[0] - a[0]) + n[1] * (eye[1] - a[1]) + n[2] * (eye[2] - a[2]), turn = to < 0 !== away;
    n = n.map((q) => (turn ? -q : q) / l) as V;
    for (const p of turn ? [a, c, b] : [a, b, c]) { this.pos.push(...p); this.nor.push(...n); this.own.push(...this.light(p, n)); }
    return this;
  }
  quad(a: V, b: V, c: V, d: V, eye: V, away = false): this { return this.tri(a, b, c, eye, away).tri(a, c, d, eye, away); }
  done(): BufferGeometry {
    const g = new BufferGeometry();
    for (const [name, list] of [['position', this.pos], ['normal', this.nor], ['aOwn', this.own]] as const) g.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
    g.computeBoundingSphere();
    return g;
  }
}

/** One ring of the corridor as [across, up], from its left foot over the top. Two corners look at the corners of the panel that it ends in. */
function arch(rich: boolean): [number, number][] {
  const n = rich ? 12 : 6, corner = Math.atan2(UPRIGHT - SPRING, PANEL), turns = [...Array.from({ length: n + 1 }, (_, i) => (i / n) * Math.PI), corner, Math.PI - corner].sort((a, b) => b - a);
  return [[-OPEN, 0], ...turns.map((a): [number, number] => [OPEN * Math.cos(a), SPRING + OPEN * Math.sin(a)]), [OPEN, 0]];
}
/** The corridor. Its walls are seamless and shine softly, less where day still falls in. */
export function* corridor(rich: boolean): Steps<BufferGeometry> {
  const line = arch(rich), n = rich ? 76 : 32, cloth = new Cloth(([, y, z]) => [0.5 + 0.38 * Math.min(1, -z / 70), (y - floorOf(-z)) / TALL, 0]);
  const ring = (d: number): V[] => line.map(([a, y]) => [middle(d) + a, floorOf(d) + y, -d]);
  const sill = (x: number, d: number): V => [x, floorOf(d), -d];
  cloth.quad(sill(-OPEN, -9), sill(OPEN, -9), sill(OPEN, 0), sill(-OPEN, 0), [0, 8, 0]); // between the feet of the arch
  const behind = (j: number, d: number): V => [line[j][0] * 1.012, line[j][1] * 1.003, -d];
  for (let j = 1; j < line.length; j++) cloth.quad(behind(j - 1, -4.4), behind(j, -4.4), behind(j, 0.2), behind(j - 1, 0.2), [0, 8, -2]); // and behind the joints of its stones
  for (let i = 0; i < n; i++) {
    const d0 = (i / n) * DEEP, d1 = ((i + 1) / n) * DEEP, a = ring(d0), b = ring(d1), m = (d0 + d1) / 2, eye: V = [middle(m), floorOf(m) + 8, -m];
    for (let j = 0; j < line.length; j++) { const k = (j + 1) % line.length; cloth.quad(a[j], a[k], b[k], b[j], eye); }
    if (i % 8 === 7) yield;
  }
  return cloth.done();
}

/** A clump of crystal: where it grows, which way, how large it is and how brightly it shines. */
export interface Clump { at: V; out: V; size: number; glow: number; kind: number; seed: number }
const inPlace = (u: number, y: number, v: number): V => [MID.x + u, FLOOR + y, -(MID.d + v)];
/** A point of the dome, by the way one looks and how far up it is, 0 at the wall's top and 1 in the middle. */
const dome = (a: number, e: number, out = 1): [number, number, number] => { const k = Math.cos((e * Math.PI) / 2), r = wallAt(a) * k * out; return [r * Math.cos(a), UPRIGHT + (HIGH - UPRIGHT) * Math.sin((e * Math.PI) / 2) * out, r * Math.sin(a)]; };
/** They dot the ceiling. Some are strong, some weak, some flicker, and others are only cut lumps (EotW 50). */
export function clumps(rich: boolean): Clump[] {
  const out: Clump[] = [], n = rich ? 130 : 62;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + 0.3 * chance(i, 1), e = 1 - Math.sqrt(1 - (i + 0.5) / n) * 1.02, low = Math.max(-0.1, e), p = dome(a, Math.max(0, low)), y = low < 0 ? UPRIGHT - 7 * chance(i, 2) : p[1], lot = chance(i, 4);
    const way = Math.hypot(p[0], (p[1] - 8) * 1.3, p[2]);
    out.push({ at: inPlace(p[0], y, p[2]), out: [-p[0] / way, -((p[1] - 8) * 1.3) / way, p[2] / way], size: 1.5 + 3.4 * chance(i, 3) ** 2, glow: lot < 0.2 ? 0 : lot < 0.5 ? 0.4 : 0.8 + 0.3 * chance(i, 6), kind: [0, 0, 1, 0, 2][i % 5], seed: lot > 0.5 && lot < 0.62 ? 1 + chance(i, 5) : chance(i, 5) });
  }
  return out;
}
/** How much light the crystals throw on a point of the rock. */
function lit(list: readonly Clump[]) {
  const lamps = list.filter((c) => c.glow > 0).map((c) => ({ x: c.at[0] + c.out[0] * 5, y: c.at[1] + c.out[1] * 5, z: c.at[2] + c.out[2] * 5, much: c.glow * c.size * c.size }));
  const k = (55 / lamps.reduce((s, l) => s + l.much, 0)) * 9;
  return (p: V, n: V): number => { let s = 0; for (const l of lamps) { const x = l.x - p[0], y = l.y - p[1], z = l.z - p[2], far = x * x + y * y + z * z + 14; s += (l.much * Math.max(0.12, (x * n[0] + y * n[1] + z * n[2]) / Math.sqrt(far))) / far; } s = 0.24 + 0.1 * Math.max(0, n[1]) + k * s * 1.5; return s < 0.6 ? s : 1 - 0.16 / (s - 0.2); };
}
/** The living rock of the cavern: the walk, the wall with the corridor's end in it, and the dome. Empty, the pool has a bed, and steps. */
export function* rock(rich: boolean, empty: boolean, list: readonly Clump[]): Steps<BufferGeometry> {
  let worn = 0; // the steps are paler where feet go
  const shines = lit(list), cloth = new Cloth((p, n) => [shines(p, n) + worn * (n[1] > 0.5 ? 1 : -0.5), 0, 0]), eye = inPlace(0, 9, 0), south = -Math.PI / 2, side = Math.acos(Math.min(1, PANEL / Math.hypot(PANEL, MID.d - DEEP)));
  // Round the wall from one edge of the flat piece to the other.
  const n = rich ? 84 : 34, half = Math.PI / 2 - side, turns = Array.from({ length: n + 1 }, (_, i) => south + half + (i / n) * (TAU - 2 * half));
  const ups = rich ? [0, 5, 10, 15.5, UPRIGHT] : [0, 11, UPRIGHT], rough = (i: number, y: number) => (i === 0 || i === n ? 0 : 1) * (rich ? 1.9 : 1.4) * (noise(i * 0.83, y * 0.21) - 0.3);
  const wall = (i: number, y: number): V => { const r = wallAt(turns[i]) + (y > 0 ? rough(i, y) : 0); return inPlace(r * Math.cos(turns[i]), y, r * Math.sin(turns[i])); };
  for (let i = 0; i < n; i++) { for (let k = 1; k < ups.length; k++) cloth.quad(wall(i, ups[k - 1]), wall(i + 1, ups[k - 1]), wall(i + 1, ups[k]), wall(i, ups[k]), eye); if (i % 12 === 11) yield; }
  // The flat piece, with the corridor's end left open in it.
  const plate = (x: number, y: number): V => inPlace(x, y, DEEP - MID.d), ring = arch(rich), rim = ring.map(([a, y]): [number, number] => { if (y <= SPRING) return [Math.sign(a) * PANEL, y]; const t = Math.min(PANEL / Math.max(1e-6, Math.abs(a)), (UPRIGHT - SPRING) / (y - SPRING)); return [a * t, SPRING + (y - SPRING) * t]; });
  for (let j = 1; j < ring.length; j++) cloth.quad(plate(...ring[j - 1]), plate(...ring[j]), plate(...rim[j]), plate(...rim[j - 1]), eye);
  // The dome, rough, and closed over the flat piece too.
  const all = [...turns, south + TAU], rows = rich ? 15 : 6, top = (i: number, k: number): V => {
    const e = k / rows, j = i % all.length; if (k === 0) return j < turns.length ? wall(j, UPRIGHT) : inPlace(0, UPRIGHT, DEEP - MID.d);
    const p = dome(all[j], e, 1 + (k === rows ? 0 : (rich ? 0.12 : 0.08) * (1 - k / rows) * (noise(j * 0.77 + 3, k * 0.9) - 0.35))); return inPlace(...p);
  };
  for (let k = 0; k < rows; k++) { for (let i = 0; i < all.length; i++) cloth.quad(top(i, k), top(i + 1, k), top(i + 1, k + 1), top(i, k + 1), eye); yield; }
  // The walk, from the edging to the wall. Dust and bits of stone lie on it.
  const many = rich ? 120 : 48, over: V = [MID.x, FLOOR + 40, -MID.d], water = shore(many, POOL.edge), ways = water.map(([x, z]) => Math.atan2(z, x));
  const foot = (i: number, t: number): V => { const [x, z] = water[i % many], a = ways[i % many], r = wallAt(a) + 0.6, c = Math.cos(a), s = Math.sin(a), flat = Math.abs(r * c) < PANEL + 1 && s < 0 ? Math.min(r, (MID.d - DEEP + 0.05) / -s) : r; return inPlace(x + (flat * c - x) * t, 0, z + (flat * s - z) * t); };
  const bands = rich ? 4 : 2, brink = shore(many, -0.05), lip = (i: number): V => inPlace(brink[i % many][0], -0.02, brink[i % many][1]);
  for (let i = 0; i < many; i++) cloth.quad(lip(i), lip(i + 1), foot(i + 1, 0), foot(i, 0), over);
  for (let i = 0; i < many; i++) for (let k = 0; k < bands; k++) cloth.quad(foot(i, k / bands), foot(i + 1, k / bands), foot(i + 1, (k + 1) / bands), foot(i, (k + 1) / bands), over);
  // Between the flat piece and the round of the walk the floor runs on to the corridor.
  cloth.quad(plate(-PANEL - 1, -0.03), plate(PANEL + 1, -0.03), inPlace(PANEL + 1, -0.03, DEEP - MID.d + 6), inPlace(-PANEL - 1, -0.03, DEEP - MID.d + 6), over);
  yield;
  for (let i = 0; i < (rich ? 90 : 20); i++) {
    const a = i * 2.39996, t = 0.15 + 0.8 * chance(i, 21), j = Math.floor((((a / TAU) % 1) * many)), [x, , z] = foot(j, t), s = 0.12 + 0.35 * chance(i, 22) ** 3, y = FLOOR;
    const c = Array.from({ length: 4 }, (_, k): V => [x + s * Math.cos(k * 1.57 + i), y, z + s * Math.sin(k * 1.57 + i)]), tip: V = [x + s * 0.3, y + s * (0.8 + chance(i, 23)), z];
    for (let k = 0; k < 4; k++) cloth.tri(c[k], c[(k + 1) % 4], tip, [x, y, z], true);
  }
  if (!empty) return cloth.done();
  const deeps = rich ? [1, 0.95, 0.88, 0.78, 0.62, 0.4, 0] : [1, 0.88, 0.65, 0], edge = shore(many), bed = (i: number, k: number): V => { const [x, z] = edge[i % many], q = deeps[k]; return inPlace(x * q, bowl(x * q, z * q), z * q); };
  for (let k = 1; k < deeps.length; k++) { for (let i = 0; i < many; i++) cloth.quad(bed(i, k - 1), bed(i + 1, k - 1), bed(i + 1, k), bed(i, k), over); yield; }
  const { half: w, from, to, n: steps } = STAIR, run = (from - to) / steps;
  worn = 0.2;
  for (let i = 0; i < steps; i++) {
    const z0 = -from + i * run, z1 = z0 + run, y = stair(z0 + run / 2), up = i ? stair(z0 - run / 2) : 0, low = -POOL.deep - 0.2, c: V = inPlace(0, y - 3, (z0 + z1) / 2);
    cloth.quad(inPlace(-w, y, z0), inPlace(w, y, z0), inPlace(w, y, z1), inPlace(-w, y, z1), over).quad(inPlace(-w, up, z0), inPlace(w, up, z0), inPlace(w, y, z0), inPlace(-w, y, z0), inPlace(0, up, 20));
    for (const s of [-w, w]) cloth.quad(inPlace(s, y, z0), inPlace(s, y, z1), inPlace(s, low, z1), inPlace(s, low, z0), c, true);
  }
  return cloth.done();
}

/** A six-sided crystal from its root to its point. */
function shard(cloth: Cloth, from: V, to: V, r: number, sides: number, turn: number) {
  const way: V = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], l = Math.hypot(...way), w = way.map((q) => q / l) as V, side: V = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], u0 = cross(w, side), m = Math.hypot(...u0), u = u0.map((q) => q / m) as V, v = cross(w, u);
  const ring = (t: number, q: number) => Array.from({ length: sides }, (_, i): V => { const a = (i / sides) * TAU + turn, c = Math.cos(a) * q, s = Math.sin(a) * q; return [0, 1, 2].map((k) => from[k] + way[k] * t + u[k] * c + v[k] * s) as V; });
  const a = ring(0, r * 0.8), b = ring(0.76, r), eye = from.map((q, k) => q + way[k] * 0.5) as V;
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; cloth.quad(a[i], a[j], b[j], b[i], eye, true).tri(b[i], b[j], to, eye, true); }
}
/** All that is of crystal: the clumps in the rock, the edging of the pool, and the column that stands in it once it is empty. */
export function* crystals(rich: boolean, empty: boolean, list: readonly Clump[]): Steps<BufferGeometry> {
  let now: [number, number, number] = [0, 0, 0];
  const cloth = new Cloth(() => now), sides = rich ? 6 : 4, per = rich ? 11 : 5;
  for (const [i, { at, out, size, glow, kind, seed }] of list.entries()) {
    for (let k = 0; k < per; k++) {
      const far = size * (k ? 0.5 + 0.9 * chance(i * 9 + k, 11) : 1.7) + 0.9, side = [0, 1, 2].map((a) => (k ? chance(i * 9 + k, 12 + a) - 0.5 : 0) * size) as V;
      // Side by side, each from a root of its own, and spreading only a little.
      const from = at.map((q, a) => q - out[a] * 0.9 + side[a] * 0.9) as V, to = from.map((q, a) => q + out[a] * far + side[a] * 0.75) as V;
      now = [glow * (0.85 + 0.3 * chance(k, i)), seed, kind];
      shard(cloth, from, to, size * (0.1 + 0.09 * chance(i + k, 15)), sides, k);
    }
    if (i % 16 === 15) yield;
  }
  // The edging, low and flat. Its light is duller than that overhead, and fiercer.
  const n = rich ? 132 : 44, a = shore(n, -0.05), b = shore(n, POOL.edge + 0.1), up = (i: number) => 0.36 + 0.24 * chance(i % n, 31);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, h = up(i), eye = inPlace((a[i][0] + b[j][0]) / 2, -1, (a[i][1] + b[j][1]) / 2), p = (e: [number, number][], k: number, y: number) => inPlace(e[k][0], y, e[k][1]);
    now = [(empty ? 0.34 : 0.62) * (0.8 + 0.4 * chance(i, 32)), chance(i, 33), 3];
    if (empty && Math.abs(a[i][0]) < STAIR.half + 2.5 && a[i][1] < 0) continue; // the steps begin there
    cloth.quad(p(a, i, 0.16), p(a, j, 0.16), p(b, j, 0.16), p(b, i, 0.16), eye, true).quad(p(a, i, -0.6), p(a, j, -0.6), p(a, j, 0.16), p(a, i, 0.16), eye, true).quad(p(b, i, 0), p(b, j, 0), p(b, j, 0.16), p(b, i, 0.16), eye, true);
    // Crystals lie along it, each with its end over the next one's.
    const at = (e: number, k: number) => { const t = 0.3 + 0.4 * chance(i * 3 + k, 34), q = i + e, f = Math.floor(q), c = (f + n) % n, d = (c + 1) % n, u = q - f, mix2 = (w: number) => (a[c][w] * (1 - u) + a[d][w] * u) * (1 - t) + (b[c][w] * (1 - u) + b[d][w] * u) * t; return inPlace(mix2(0), h * (0.5 + 0.3 * k), mix2(1)); };
    shard(cloth, at(-0.35, i % 2), at(1.3, (i + 1) % 2), 0.34 + 0.22 * chance(i, 35), sides, i);
  }
  yield;
  if (empty) { now = [0.9, 0.3, 0]; shard(cloth, inPlace(0, -POOL.deep - 0.4, 0), inPlace(0, -POOL.deep + 17, 0), 1.9, rich ? 8 : 6, 0.2); for (let i = 0; i < 7; i++) { const t = i * 0.9 + 0.3 * chance(i, 41); now = [0.6, chance(i, 42), 0]; shard(cloth, inPlace(1.5 * Math.cos(t), -POOL.deep - 0.4, 1.5 * Math.sin(t)), inPlace(2.7 * Math.cos(t), -POOL.deep + 1.5 + 2.5 * chance(i, 43), 2.7 * Math.sin(t)), 0.45, sides, i); } }
  return cloth.done();
}
/** What fills the pool: as smooth as glass. */
export function surface(rich: boolean): BufferGeometry {
  const n = rich ? 132 : 44, edge = shore(n), cloth = new Cloth(() => [0, 0, 0]), over = inPlace(0, 40, 0);
  for (let i = 0; i < n; i++) cloth.tri(inPlace(0, -0.02, 0), inPlace(edge[i][0], -0.02, edge[i][1]), inPlace(edge[(i + 1) % n][0], -0.02, edge[(i + 1) % n][1]), over);
  return cloth.done();
}

