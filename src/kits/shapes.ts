// The parts of the kits as plain numbers, one unit across as the towns want their shapes, with how far a rich form is from
// its plain one. That last takes long, so a worker does it. No three.js here.
import { common } from './common';
import { alike, setApart } from './flicker';
import { kitOf } from './found';
import type { Form } from './format';
import { Model } from './model';

export const modelled = (make: (m: Model) => unknown): Model => { const m = new Model(); make(m); return m; };
/** Corners in threes, a triangle each: where they are, which way they face and how bright they are. */
export interface Corners { at: Float32Array<ArrayBuffer>; out: Float32Array<ArrayBuffer>; shade: Float32Array<ArrayBuffer> }
/** A part ready to be drawn. `plain` stands in for `fine` once the two differ by less than a pixel, or null if nothing need
 *  stand there then. `apart` is how far they differ along each side, as a share of its size. */
export interface Shaped { fine: Corners; plain: Corners | null; apart: [number, number, number] }

function corners({ pos, shade, curves }: Model, [w, h, d]: Form['size']): Corners {
  setApart(pos, alike(shade));
  const at = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { at[i] = pos[i] / w; at[i + 1] = pos[i + 1] / h; at[i + 2] = pos[i + 2] / d; }
  const out = facing(at);
  for (const c of curves) for (let i = c.from; i < c.to; i += 3) {
    const n = c.out([pos[i], pos[i + 1], pos[i + 2]]), long = Math.hypot(n[0] * w, n[1] * h, n[2] * d) || 1;
    out[i] = (n[0] * w) / long; out[i + 1] = (n[1] * h) / long; out[i + 2] = (n[2] * d) / long;
  }
  return { at, out, shade: new Float32Array(shade) };
}
/** Which way each triangle faces, for all of its corners. Worked out here because it held up the page when shapes arrived. */
export function facing(at: Float32Array): Float32Array<ArrayBuffer> {
  const out = new Float32Array(at.length);
  for (let t = 0; t < at.length; t += 9) {
    const ax = at[t + 6] - at[t + 3], ay = at[t + 7] - at[t + 4], az = at[t + 8] - at[t + 5], bx = at[t] - at[t + 3], by = at[t + 1] - at[t + 4], bz = at[t + 2] - at[t + 5];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, long = Math.hypot(x, y, z) || 1;
    for (let c = t; c < t + 9; c += 3) { out[c] = x / long; out[c + 1] = y / long; out[c + 2] = z / long; }
  }
  return out;
}
export function shaped(form: Form): Shaped {
  const fine = corners(modelled(form.fine), form.size), plain = form.plain === 'bare' ? null : corners(modelled(form.plain), form.size);
  // A small part whose plain form would hardly save anything is drawn as it is from any way off. So it takes one draw call, not two.
  const size = fine.at.length / 9;
  if (plain && (size <= SMALL && plain.at.length / 9 >= size * 0.4 || same(plain.at, fine.at))) return { fine, plain: null, apart: [ALWAYS, 0, 0] };
  return { fine, plain, apart: apart(form) };
}
const ALWAYS = 1e9, SMALL = 120, same = (a: Float32Array, b: Float32Array) => a.length === b.length && a.every((v, i) => v === b[i]);
/** The part that a shape named "kit:part" stands for. */
export function formOf(name: string): Form {
  const at = name.indexOf(':'), kit = name.slice(0, at), part = name.slice(at + 1), form = kit === 'common' ? common[part] : kitOf(kit)?.parts[part];
  if (!form) throw new Error(`No kit brings ${name}`);
  return form;
}

/** The furthest that any corner of `from` lies from the surface `to`, as [x, y, z] in feet. */
function furthest(from: readonly number[], to: readonly number[]): [number, number, number] {
  let worst = 0, out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < from.length; i += 3) {
    let least = Infinity, best: [number, number, number] = [0, 0, 0];
    const p = [from[i], from[i + 1], from[i + 2]];
    for (let t = 0; t < to.length; t += 9) {
      const q = nearest(p, to, t), d: [number, number, number] = [Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])], far = Math.hypot(...d);
      if (far < least) { least = far; best = d; }
    }
    if (least > worst) { worst = least; out = best; }
  }
  return out;
}
/** The point of a triangle nearest to p (Ericson, Real-Time Collision Detection, 5.1.5). */
function nearest(p: number[], v: readonly number[], t: number): number[] {
  const a = [v[t], v[t + 1], v[t + 2]], b = [v[t + 3], v[t + 4], v[t + 5]], c = [v[t + 6], v[t + 7], v[t + 8]];
  const sub = (m: number[], n: number[]) => [m[0] - n[0], m[1] - n[1], m[2] - n[2]], dot = (m: number[], n: number[]) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2];
  const on = (o: number[], d: number[], s: number) => [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return on(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return on(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return on(b, sub(c, b), (d4 - d3) / (d4 - d3 + (d5 - d6)));
  const n = 1 / (va + vb + vc);
  return on(on(a, ab, vb * n), ac, vc * n);
}
/** How far apart the two forms are, each way, as a share of the part's size. */
export function apart(form: Form): [number, number, number] {
  if (form.differs) return [form.differs / form.size[0], 0, 0];
  const fine = modelled(form.fine).pos, { size, plain, keep = 0 } = form;
  let d: [number, number, number];
  if (plain === 'bare') d = [0, 0, Math.max(...fine.filter((_, i) => i % 3 === 2))];
  else { const p = modelled(plain).pos, a = furthest(fine, p), b = furthest(p, fine); d = Math.hypot(...a) > Math.hypot(...b) ? a : b; }
  if (Math.hypot(...d) < keep) d = [keep, 0, 0];
  return [d[0] / size[0], d[1] / size[1], d[2] / size[2]];
}
