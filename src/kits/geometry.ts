// Turns the parts of the kits into shapes for the graphics card, and measures how far a rich form is from its plain one.
import { BufferAttribute, BufferGeometry } from 'three/webgpu';
import { bring, type Brought } from '../layers/settlements/shapes';
import { common } from './common';
import type { Form, Forms } from './format';
import { Model } from './model';

export const modelled = (make: (m: Model) => unknown): Model => { const m = new Model(); make(m); return m; };

/** One unit across, as the towns want their shapes. */
function geometry({ pos, shade }: Model, [w, h, d]: Form['size']): BufferGeometry {
  const at = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) { at[i] = pos[i] / w; at[i + 1] = pos[i + 1] / h; at[i + 2] = pos[i + 2] / d; }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(at, 3)).setAttribute('aBand', new BufferAttribute(new Float32Array(shade), 1));
  g.computeVertexNormals();
  return g;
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
  const fine = modelled(form.fine).pos, { size, plain, keep = 0 } = form;
  let d: [number, number, number];
  if (plain === 'bare') d = [0, 0, Math.max(...fine.filter((_, i) => i % 3 === 2))];
  else { const p = modelled(plain).pos, a = furthest(fine, p), b = furthest(p, fine); d = Math.hypot(...a) > Math.hypot(...b) ? a : b; }
  if (Math.hypot(...d) < keep) d = [keep, 0, 0];
  return [d[0] / size[0], d[1] / size[1], d[2] / size[2]];
}

const made = new Map<Form, Brought>();
function make(form: Form): Brought {
  let g = made.get(form);
  if (!g) made.set(form, (g = { fine: geometry(modelled(form.fine), form.size), plain: form.plain === 'bare' ? null : geometry(modelled(form.plain), form.size), apart: apart(form) }));
  return g;
}
/** Makes a kit's parts known to the towns' pool. Each shape is made when it is first used. */
export function bringKit(id: string, forms: Forms) {
  bring(id, (name) => { const form = forms[name]; if (!form) throw new Error(`No part "${name}" in ${id}`); return make(form); });
}
bringKit('common', common);
