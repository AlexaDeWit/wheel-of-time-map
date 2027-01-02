// What an animal is made of: bones, a skin that follows them, and the ways it moves. Feet, the head towards +z, y up, its
// foot point at the origin. Plain numbers, with no three.js, so that a worker can use it and a shader can take the tables.
import { chance, type V } from '../model';

export type { V };
export interface Bone { name: string; /** -1 for the first. */ parent: number; /** Its joint, in the resting pose. */ at: V }
/** One ring of a skin: the bone it follows, where its middle is, its half width and half height, and its brightness. */
export type Row = readonly [bone: string, x: number, y: number, z: number, wide: number, high: number, tone?: number];
type Tone = number | ((p: V) => number);
interface Loft {
  /** Sides of the rich form, and of the plain one. 0 leaves it out of that. */
  sides?: number; few?: number; tone?: Tone;
  /** Above 0 the ring is wider below its middle, as a belly is. Below 0 wider above. */
  sag?: number;
  /** How uneven, as a share of its size: wool, or bristles. */
  rough?: number;
  /** How far the ends bulge, as a share of their size. */
  ends?: number;
  /** Squareness: 1 is round. */
  square?: number;
}
const TAU = Math.PI * 2;
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V): V => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Lays skin over bones. Every corner follows one bone, or two by halves where they meet. */
export class Flesh {
  readonly pos: number[] = []; readonly shade: number[] = [];
  /** For each corner: its two bones, and the share of the second. */
  readonly a: number[] = []; readonly b: number[] = []; readonly mix: number[] = [];
  constructor(readonly bones: readonly Bone[], readonly rich: boolean, /** Brightness by place on the body, on top of each part's own. */ private readonly coat: (p: V) => number = () => 1, /** In the plain form, feet by which a ring may be off before it is kept. */ private readonly slack = 0.06, /** Bones left out, and all that hangs from them. */ gone: readonly string[] = []) { bones.forEach((b, i) => { if (gone.includes(b.name) || this.nil.has(b.parent)) this.nil.add(i); }); }
  private readonly nil = new Set<number>();
  index(name: string): number { const i = this.bones.findIndex((b) => b.name === name); if (i < 0) throw new Error(`No bone ${name}`); return i; }

  tri(p: readonly [V, V, V], on: readonly [number, number, number][], tone: Tone = 1, dyed = true): this {
    if (this.nil.size && on.every(([a]) => this.nil.has(a))) return this;
    const mid: V = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3) as unknown as V, t = (typeof tone === 'number' ? tone : tone(mid)) * (dyed ? this.coat(mid) : 1);
    for (let i = 0; i < 3; i++) { this.pos.push(...p[i]); this.shade.push(t); this.a.push(on[i][0]); this.b.push(on[i][1]); this.mix.push(on[i][2]); }
    return this;
  }
  /** A flat piece seen from both sides, such as a feather or the skin of a wing: corners round a middle, each on a bone. */
  leaf(points: readonly (readonly [bone: string, x: number, y: number, z: number])[], tone: Tone = 1, dyed = true): this {
    const p = points.map(([, x, y, z]): V => [x, y, z]), on = points.map(([b]): [number, number, number] => [this.index(b), 0, 0]);
    for (let i = 1; i < p.length - 1; i++) this.tri([p[0], p[i], p[i + 1]], [on[0], on[i], on[i + 1]], tone, dyed).tri([p[0], p[i + 1], p[i]], [on[0], on[i + 1], on[i]], tone, dyed);
    return this;
  }
  /** A body, a neck or a leg: rings along a line. Both ends are closed. */
  loft(all: readonly Row[], { sides = 10, few = 4, tone = 1, sag = 0, rough = 0, ends = 0.25, square = 1 }: Loft = {}, dyed = true): this {
    const n = this.rich ? sides : few, rows = this.rich ? all : this.fewer(all);
    if (!n || (!this.rich && this.slight(all))) return this;
    const at = (i: number): V => [rows[i][1], rows[i][2], rows[i][3]], last = rows.length - 1, grow = this.rich ? 1 : 1 + 0.5 / n;
    let side: V = [1, 0, 0];
    const rings = rows.map((r, i) => {
      const d = unit(sub(at(Math.min(last, i + 1)), at(Math.max(0, i - 1))));
      if (i === 0 && Math.abs(d[0]) > 0.8) side = [0, 0, 1];
      side = unit(sub(side, d.map((v) => v * dot(side, d)) as unknown as V));
      const up = cross(d, side), s = side, c = at(i), me = this.index(r[0]), was = i ? this.index(rows[i - 1][0]) : me, on: [number, number, number] = [me, was, me === was ? 0 : 0.5];
      const p = Array.from({ length: n }, (_, j): V => {
        const a = ((j + (n === 4 ? 0.5 : 0)) / n) * TAU, co = Math.cos(a), si = Math.sin(a), k = (this.rich && rough ? 1 + rough * (chance(i * 31 + j, n) - 0.5) * 2 : 1) * grow;
        const e = square === 1 ? 1 : 1 / (Math.abs(co) ** (2 * square) + Math.abs(si) ** (2 * square)) ** (1 / (2 * square)), x = co * e * r[4] * k * (1 - sag * si), y = si * e * r[5] * k;
        return [c[0] + s[0] * x + up[0] * y, c[1] + s[1] * x + up[1] * y, c[2] + s[2] * x + up[2] * y];
      });
      return { p, on, d, c, t: r[6] ?? 1, big: Math.min(r[4], r[5]) };
    });
    const t = (k: number) => (q: V) => k * (typeof tone === 'number' ? tone : tone(q));
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < n; j++) {
      const q = rings[i - 1], r = rings[i], k = (j + 1) % n, shade = t((q.t + r.t) / 2);
      this.tri([q.p[j], q.p[k], r.p[k]], [q.on, q.on, r.on], shade, dyed).tri([q.p[j], r.p[k], r.p[j]], [q.on, r.on, r.on], shade, dyed);
    }
    for (const [r, way] of [[rings[0], -1], [rings[last], 1]] as const) {
      if (!this.rich) { for (let j = 1; j < n - 1; j++) this.tri(way > 0 ? [r.p[0], r.p[j], r.p[j + 1]] : [r.p[0], r.p[j + 1], r.p[j]], [r.on, r.on, r.on], t(r.t), dyed); continue; }
      const tip = r.c.map((v, k) => v + r.d[k] * way * r.big * ends) as unknown as V;
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; this.tri(way > 0 ? [r.p[j], r.p[k], tip] : [r.p[k], r.p[j], tip], [r.on, r.on, r.on], t(r.t), dyed); }
    }
    return this;
  }
  /** Too small to miss at this slack. */
  private slight(rows: readonly Row[]): boolean { const a = rows[0], b = rows[rows.length - 1]; return rows.every((r) => Math.max(r[4], r[5]) < this.slack * 0.7) && Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]) < this.slack * 3; }
  /** The rings that matter for the outline, above all those where a joint bends. */
  private fewer(rows: readonly Row[]): readonly Row[] {
    const keep = new Set([0, rows.length - 1]), bends = (i: number) => rows[i][0] !== rows[i - 1][0];
    const off = (i: number, a: number, b: number) => { const long = (k: number) => Math.hypot(rows[k][1] - rows[a][1], rows[k][2] - rows[a][2], rows[k][3] - rows[a][3]), u = long(i) / (long(i) + Math.hypot(rows[b][1] - rows[i][1], rows[b][2] - rows[i][2], rows[b][3] - rows[i][3]) || 1); return (bends(i) ? 1.6 : 1) * Math.max(...[1, 2, 3, 4, 5].map((k) => Math.abs((rows[i][k] as number) - (rows[a][k] as number) * (1 - u) - (rows[b][k] as number) * u))); };
    const cut = (a: number, b: number) => { let worst = this.slack, at = -1; for (let i = a + 1; i < b; i++) { const o = off(i, a, b); if (o > worst) { worst = o; at = i; } } if (at > 0) { keep.add(at); cut(a, at); cut(at, b); } };
    cut(0, rows.length - 1);
    return rows.filter((_, i) => keep.has(i));
  }
  /** The same on both sides of the body: `draw` gets the side and the letter that ends its bones' names. */
  both(draw: (s: 1 | -1, side: 'L' | 'R') => void): this { draw(1, 'L'); draw(-1, 'R'); return this; }
  /** A little round thing, such as an eye. Only in the rich form. */
  bead(bone: string, [x, y, z]: V, r: number, tone: number, sides = 6): this {
    if (!this.rich) return this;
    const k = Math.SQRT1_2 * r;
    return this.loft([[bone, x, y - k, z, k, k], [bone, x, y, z, r, r], [bone, x, y + k, z, k, k]], { sides, tone, ends: 0.42 }, false);
  }
  get triangles(): number { return this.pos.length / 9; }
}

/** Turns of the bones, in radians: [nod, turn, tilt]. A nod above 0 takes the nose down, and a leg back. `lift` moves the whole
 *  animal. A bone in `gone` shrinks to nothing, as an open wing does while the folded one shows. */
export interface Pose { turns: Record<string, V>; lift?: V; gone?: readonly string[] }
export interface Gait {
  id: string;
  /** How long one round takes, and how far it goes in it, in feet. */
  seconds: number; stride: number;
  /** t runs from 0 to 1. */
  at(t: number): Pose;
}
/** Twelve numbers for each bone, three rows of four, that take a point from the resting pose to this one. */
export function bend(bones: readonly Bone[], { turns, lift = [0, 0, 0], gone = [] }: Pose): number[][] {
  const world: number[][] = [], nil = new Set(gone);
  return bones.map(({ name, parent, at }, i) => {
    const [n, t, r] = turns[name] ?? [0, 0, 0], cn = Math.cos(n), sn = Math.sin(n), ct = Math.cos(t), st = Math.sin(t), cr = Math.cos(r), sr = Math.sin(r);
    const m = [ct * cr + st * sn * sr, -ct * sr + st * sn * cr, st * cn, cn * sr, cn * cr, -sn, -st * cr + ct * sn * sr, st * sr + ct * sn * cr, ct * cn];
    const up = parent < 0 ? [1, 0, 0, lift[0], 0, 1, 0, lift[1], 0, 0, 1, lift[2]] : world[parent], from = parent < 0 ? [0, 0, 0] : bones[parent].at, d = at.map((v, k) => v - from[k]), w: number[] = [];
    for (let j = 0; j < 3; j++) { const u = up.slice(j * 4, j * 4 + 4); for (let k = 0; k < 3; k++) w.push(u[0] * m[k] + u[1] * m[3 + k] + u[2] * m[6 + k]); w.push(u[0] * d[0] + u[1] * d[1] + u[2] * d[2] + u[3]); }
    world[i] = w;
    const k = nil.has(name) || (parent >= 0 && nil.has(bones[parent].name)) ? 0 : 1; if (!k) nil.add(name);
    return [0, 1, 2].flatMap((j) => { const [a, b, c, e] = w.slice(j * 4, j * 4 + 4); return [a * k, b * k, c * k, e - (a * at[0] + b * at[1] + c * at[2]) * k]; });
  });
}
/** Where a point that rests at `p` on a bone is, in this pose. */
export const carried = (m: readonly number[], p: V): V => [0, 4, 8].map((o) => m[o] * p[0] + m[o + 1] * p[1] + m[o + 2] * p[2] + m[o + 3]) as unknown as V;
/** The skin in a pose. */
export function posed(f: Flesh, m: readonly (readonly number[])[]): number[] {
  const out = new Array<number>(f.pos.length);
  for (let i = 0, c = 0; i < f.pos.length; i += 3, c++) {
    const p: V = [f.pos[i], f.pos[i + 1], f.pos[i + 2]], u = carried(m[f.a[c]], p), k = f.mix[c], v = k ? carried(m[f.b[c]], p) : u;
    for (let j = 0; j < 3; j++) out[i + j] = u[j] + (v[j] - u[j]) * k;
  }
  return out;
}
