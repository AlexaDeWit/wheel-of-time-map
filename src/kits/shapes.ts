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

/** The furthest that any corner of `from` lies from the surface `to`, as [x, y, z] in feet. A palace has tens of thousands of
 *  corners and as many triangles, and a city waits for this, so most pairs of them are never looked at: a triangle whose box is
 *  further off than another triangle can't be the nearest, and a corner nearer than the worst one so far can't be the worst. */
export function furthest(from: readonly number[], to: readonly number[]): [number, number, number] {
  const n = Math.floor(to.length / 9), v = Float64Array.from(to), box = new Float64Array(n * 6), out: [number, number, number] = [0, 0, 0], seen = new Set<string>();
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
    const a = v[t * 9 + k], b = v[t * 9 + k + 3], c = v[t * 9 + k + 6];
    box[t * 6 + k] = Math.min(a, b, c); box[t * 6 + k + 3] = Math.max(a, b, c);
  }
  /** Square of the distance from a point to the box of a triangle: never more than to the triangle itself. */
  const boxed = (x: number, y: number, z: number, o: number) => {
    const dx = Math.max(box[o] - x, 0, x - box[o + 3]), dy = Math.max(box[o + 1] - y, 0, y - box[o + 4]), dz = Math.max(box[o + 2] - z, 0, z - box[o + 5]);
    return dx * dx + dy * dy + dz * dz;
  };
  let worst = 0, last = 0;
  for (let i = 0; i < from.length; i += 3) {
    const x = from[i], y = from[i + 1], z = from[i + 2], key = `${x} ${y} ${z}`;
    if (seen.has(key)) continue; // triangles share their corners
    seen.add(key);
    if (!n) return [0, 0, 0];
    nearest(x, y, z, v, last * 9);
    const near = Math.hypot(x - q[0], y - q[1], z - q[2]); // the last one's nearest is often this one's too
    if (near <= worst) continue;
    const most = near >= 0 ? near * near * (1 + 1e-9) : Infinity; // a triangle without a surface has no answer
    let least = Infinity, dx = 0, dy = 0, dz = 0, far2 = most;
    for (let t = 0; t < n; t++) {
      if (boxed(x, y, z, t * 6) > far2) continue;
      nearest(x, y, z, v, t * 9);
      const ex = Math.abs(x - q[0]), ey = Math.abs(y - q[1]), ez = Math.abs(z - q[2]), far = Math.hypot(ex, ey, ez);
      if (!(far < least)) continue;
      least = far; dx = ex; dy = ey; dz = ez; last = t;
      if (least <= worst) break;
      far2 = Math.min(most, far * far * (1 + 1e-9));
    }
    if (least > worst) { worst = least; out[0] = dx; out[1] = dy; out[2] = dz; }
  }
  return out;
}
/** The point that nearest() found. */
const q = new Float64Array(3);
/** Finds the point of a triangle nearest to p (Ericson, Real-Time Collision Detection, 5.1.5). */
function nearest(px: number, py: number, pz: number, v: Float64Array, t: number): void {
  const ax = v[t], ay = v[t + 1], az = v[t + 2], bx = v[t + 3], by = v[t + 4], bz = v[t + 5], cx = v[t + 6], cy = v[t + 7], cz = v[t + 8];
  const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
  const at = (x: number, y: number, z: number, dx: number, dy: number, dz: number, s: number) => { q[0] = x + dx * s; q[1] = y + dy * s; q[2] = z + dz * s; };
  const d1 = ux * (px - ax) + uy * (py - ay) + uz * (pz - az), d2 = wx * (px - ax) + wy * (py - ay) + wz * (pz - az);
  if (d1 <= 0 && d2 <= 0) { at(ax, ay, az, 0, 0, 0, 0); return; }
  const d3 = ux * (px - bx) + uy * (py - by) + uz * (pz - bz), d4 = wx * (px - bx) + wy * (py - by) + wz * (pz - bz);
  if (d3 >= 0 && d4 <= d3) { at(bx, by, bz, 0, 0, 0, 0); return; }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { at(ax, ay, az, ux, uy, uz, d1 / (d1 - d3)); return; }
  const d5 = ux * (px - cx) + uy * (py - cy) + uz * (pz - cz), d6 = wx * (px - cx) + wy * (py - cy) + wz * (pz - cz);
  if (d6 >= 0 && d5 <= d6) { at(cx, cy, cz, 0, 0, 0, 0); return; }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { at(ax, ay, az, wx, wy, wz, d2 / (d2 - d6)); return; }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { at(bx, by, bz, cx - bx, cy - by, cz - bz, (d4 - d3) / (d4 - d3 + (d5 - d6))); return; }
  const k = 1 / (va + vb + vc), s = vb * k, r = vc * k;
  q[0] = ax + ux * s + wx * r; q[1] = ay + uy * s + wy * r; q[2] = az + uz * s + wz * r;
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
