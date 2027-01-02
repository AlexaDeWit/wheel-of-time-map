// How a tree is cut from cloth. Every piece of it is a sheet laid over a smooth form. A sheet comes in three levels:
// 0 from afar, 1 in the middle distance and 2 under one's eyes. Each level cuts the triangles of the one before it
// finer, and every new corner knows where it lay on the coarser sheet (`from`). So a tree seen from a little nearer
// starts out as exactly the tree that was there, and its folds, boughs and leaves ease out of it: nothing switches.
// No three.js here, so that a worker or a test can use it.
export type V = [x: number, y: number, z: number];
export type Level = 0 | 1 | 2;
export const TAU = Math.PI * 2;

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const mid = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** An even number from 0 to 1 for a pair of whole numbers. */
export const chance = (i: number, j: number) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(j + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** A smooth form that cloth is laid over. u goes round it, 0 to 1, and v from its foot up. */
export interface Form {
  /** Where the cloth lies, in feet. Higher levels show finer folds. */
  at(u: number, v: number, level: Level): V;
  /** Which way is out, for the light. */
  out(u: number, v: number): V;
  /** Brightness of a triangle round here. */
  tone(u: number, v: number, level: Level): number;
}
interface Corner { /** Where all strips meet: any u will do. */ tip?: boolean; u: number; v: number; at: V; from: V; out: V }
interface Cut { a: Corner; b: Corner; c: Corner; tone: number; was: number; bark: boolean; /** One of its own, with an edge all round. */ leaf?: boolean; form: Form | null; /** Seen from above or outside, or from below. */ under: boolean }

/** A tree, or a part of one, cut for one level. */
export class Cloth {
  readonly cuts: Cut[] = [];
  constructor(readonly level: Level) {}
  /** Lays a sheet over a form in `sides` strips between the heights `rows`. One that is not there from afar has `born`, the
   *  level it first shows at, and `home`, the point it grows out of. `fine`: into how many each edge is cut at levels 1 and 2. */
  lay(form: Form, sides: number, rows: readonly number[], { bark = false, under = false, born = 0, home, fine = [2, 2] }: { bark?: boolean; under?: boolean; born?: Level; home?: V; fine?: readonly [number, number] } = {}) {
    if (this.level < born) return this;
    const corner = (i: number, k: number): Corner => { const u = i / sides, v = rows[k], at = form.at(u, v, born); return { u, v, at, from: home ?? at, out: form.out(u, v) }; };
    let cuts: Cut[] = [];
    const tri = (a: Corner, b: Corner, c: Corner) => {
      if (Math.hypot(...cross(add(b.at, a.at, -1), add(c.at, a.at, -1))) < 1e-7) return; // comes to a point there
      const tone = form.tone((a.u + b.u + c.u) / 3, (a.v + b.v + c.v) / 3, born);
      cuts.push({ a, b, c, tone, was: tone, bark, form, under });
    };
    for (let k = 1; k < rows.length; k++) for (let i = 0; i < sides; i++) {
      const a = corner(i, k - 1), b = corner(i + 1, k - 1), c = corner(i + 1, k), d = corner(i, k);
      const point = (p: Corner, q: Corner) => Math.hypot(...add(p.at, q.at, -1)) < 1e-7;
      if (point(c, d)) tri(a, b, { ...c, tip: true, u: (a.u + b.u) / 2 }); else if (point(a, b)) tri({ ...a, tip: true, u: (c.u + d.u) / 2 }, c, d); else if ((i + k) % 2) { tri(a, b, c); tri(a, c, d); } else { tri(a, b, d); tri(b, c, d); }
    }
    for (let l = born + 1; l <= this.level; l++) cuts = cuts.flatMap((t) => finer(t, l as Level, fine[l - 1]));
    for (const t of cuts) this.cuts.push(t);
    return this;
  }
  /** A triangle of its own, for a leaf, that grows out of one point. */
  leaf(a: V, b: V, c: V, out: V, tone: number, home: V) {
    const at = (p: V): Corner => ({ u: 0, v: 0, at: p, from: home, out });
    this.cuts.push({ a: at(a), b: at(b), c: at(c), tone, was: tone, bark: false, leaf: true, form: null, under: false });
    return this;
  }
  /** A triangle of its own that grows out of another one, `from`, and lasts at every level. Seen from both sides, unless it
   *  lies on the ground. `accent`: in the third colour of its kind. */
  sheet(to: readonly [V, V, V], from: readonly [V, V, V], out: V, tone: number, was: number, accent = false, flat = false) {
    const [a, b, c] = to.map((at, i): Corner => ({ u: 0, v: 0, at, from: from[i], out })), cut = { tone, was, bark: accent, form: null, under: false };
    this.cuts.push({ ...cut, a, b, c });
    if (!flat) this.cuts.push({ ...cut, a, b, c, under: true });
    return this;
  }
  /** As numbers for the graphics card: one unit wide and one tall. `dye` names its colours: see grow.ts. */
  pack([wide, tall]: readonly [number, number], dye: number): Packed {
    const n = this.cuts.length * 3, out: Packed = { at: new Float32Array(n * 3), out: new Float32Array(n * 3), tone: new Float32Array(n), from: new Float32Array(n * 4), dye: new Float32Array(n) };
    let i = 0;
    for (const { a, b, c, tone, was, bark, leaf, form, under } of this.cuts) {
      // Corners must run anticlockwise for who looks at it. On a form they run clockwise, as u goes round by way of x and z.
      const turn = form ? !under : dot(cross(add(b.at, a.at, -1), add(c.at, a.at, -1)), a.out) < 0 !== under;
      for (const p of turn ? [a, c, b] : [a, b, c]) {
        out.at.set([p.at[0] / wide, p.at[1] / tall, p.at[2] / wide], i * 3);
        out.out.set(p.out, i * 3);
        out.from.set([p.from[0] / wide, p.from[1] / tall, p.from[2] / wide, was], i * 4);
        out.tone[i] = tone;
        out.dye[i] = dye + (bark ? 1 : leaf ? LEAF : 0);
        i++;
      }
    }
    return out;
  }
}
/** What marks a leaf in Packed.dye. */
export const LEAF = 0.25;
export interface Packed { at: Float32Array; out: Float32Array; tone: Float32Array; from: Float32Array; dye: Float32Array }

/** Cuts a triangle into n by n, and drapes the new corners over the form as it is at this level. */
function finer(t: Cut, level: Level, n: number): Cut[] {
  const form = t.form!, rows: Corner[][] = [];
  for (let i = 0; i <= n; i++) rows.push(Array.from({ length: i + 1 }, (_, j) => {
    const wb = (i - j) / n, wc = j / n, wa = 1 - wb - wc, blend = (p: V, q: V, r: V): V => [0, 1, 2].map((k) => p[k] * wa + q[k] * wb + r[k] * wc) as V;
    const ua = t.a.tip ? 0 : wa, ub = t.b.tip ? 0 : wb, uc = t.c.tip ? 0 : wc, all = ua + ub + uc, tip = all < 1e-9; // or two strips would not meet at their edge
    const u = tip ? t.a.u : (t.a.u * ua + t.b.u * ub + t.c.u * uc) / all, v = t.a.v * wa + t.b.v * wb + t.c.v * wc;
    return { tip, u, v, at: form.at(u, v, level), from: blend(t.a.at, t.b.at, t.c.at), out: t.bark ? form.out(u, v) : blend(t.a.out, t.b.out, t.c.out) };
  }));
  const out: Cut[] = [], cut = (a: Corner, b: Corner, c: Corner) => out.push({ ...t, a, b, c, was: t.tone, tone: form.tone((a.u + b.u + c.u) / 3, (a.v + b.v + c.v) / 3, level) });
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { cut(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]); if (j < i) cut(rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]); }
  return out;
}
