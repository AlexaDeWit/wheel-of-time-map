// A mesh as something solid: the triangles that it is drawn with, in lumps of a few dozen with a ball round each, so that those near a point
// are found at once in a model of half a million. docs/ENGINE.md, "Solid things".
import { Matrix4, type BufferGeometry, type Mesh, type Object3D } from 'three/webgpu';
import { FEET_PER_MILE, type XY } from '../contracts';
import { Instances } from './shader';
import type { Around, Put, V } from './solids';

/** Triangles in a lump. */
const LUMP = 48;
/** Middle and radius of each lump, and of all. */
interface Hull { version: number; balls: Float32Array; all: Float32Array }
const hulls = new WeakMap<BufferGeometry, Hull>();
const ballOf = (out: Float32Array, o: number, at: ArrayLike<number>, corner: (i: number) => number, from: number, to: number) => {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = from; i < to; i++) { const c = corner(i) * 3; x0 = Math.min(x0, at[c]); x1 = Math.max(x1, at[c]); y0 = Math.min(y0, at[c + 1]); y1 = Math.max(y1, at[c + 1]); z0 = Math.min(z0, at[c + 2]); z1 = Math.max(z1, at[c + 2]); }
  out[o] = (x0 + x1) / 2; out[o + 1] = (y0 + y1) / 2; out[o + 2] = (z0 + z1) / 2; out[o + 3] = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
};
/** Makes the lumps of a shape, in steps. They are made at once when somebody needs them sooner. */
export function* lumped(g: BufferGeometry): Generator<void, Hull> {
  const { position } = g.attributes, old = hulls.get(g), version = (position as { version?: number }).version ?? 0;
  if (old?.version === version) return old;
  const at = position.array, index = g.index?.array, n = index ? index.length : position.count, corner = index ? (i: number) => index[i] : (i: number) => i;
  const balls = new Float32Array(Math.ceil(n / 3 / LUMP) * 4), all = new Float32Array(4);
  for (let k = 0; k * LUMP * 3 < n; k++) { ballOf(balls, k * 4, at, corner, k * LUMP * 3, Math.min(n, (k + 1) * LUMP * 3)); if (k % 400 === 399) yield; }
  if (n) ballOf(all, 0, at, corner, 0, n);
  const hull = { version, balls, all };
  hulls.set(g, hull);
  return hull;
}
const now = (g: BufferGeometry): Hull => { const made = lumped(g); for (;;) { const { done, value } = made.next(); if (done) return value; } };

const scratch = new Float32Array(LUMP * 9), whole = new Matrix4();
/** Puts in what of a mesh is near. `frame` leads from its own corners to feet east, up and south of the point asked about. */
export function putMesh(mesh: Mesh, frame: Matrix4, { reach }: Pick<Around, 'reach'>, put: Put) {
  const { geometry: g } = mesh, { balls, all } = now(g), at = g.attributes.position.array, index = g.index?.array, n = index ? index.length : g.attributes.position.count;
  const one = (m: readonly number[]) => {
    const size = Math.sqrt(Math.max(m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2));
    const near = (b: Float32Array, o: number) => { const r = b[o + 3] * size + reach; for (let k = 0; k < 3; k++) if (Math.abs(b[o] * m[k] + b[o + 1] * m[4 + k] + b[o + 2] * m[8 + k] + m[12 + k]) > r) return false; return true; };
    if (!n || !near(all, 0)) return;
    const x: V = [m[0], m[1], m[2]], y: V = [m[4], m[5], m[6]], z: V = [m[8], m[9], m[10]], mid: V = [m[12], m[13], m[14]];
    for (let k = 0; k * 4 < balls.length; k++) {
      if (!near(balls, k * 4)) continue;
      const from = k * LUMP * 3, to = Math.min(n, from + LUMP * 3);
      if (!index) { put(at, x, y, z, mid, from * 3, to * 3); continue; }
      for (let i = from, o = 0; i < to; i++) { const c = index[i] * 3; scratch[o++] = at[c]; scratch[o++] = at[c + 1]; scratch[o++] = at[c + 2]; }
      put(scratch, x, y, z, mid, 0, (to - from) * 3);
    }
  };
  if (!(mesh instanceof Instances)) { one(frame.elements); return; }
  for (let i = 0; i < mesh.geometry.instanceCount; i++) one(whole.fromArray(mesh.matrices, i * 16).premultiply(frame).elements);
}

/** The frame of a model that stands at a place on the map, `ft` above the sea, turned about the vertical as its `rotation.y`. `scale` makes feet of its numbers. */
export function frameAt(a: Around, pos: XY, ft: number, lap: number, scale = 1, turn = 0, out = new Matrix4()): Matrix4 {
  const far = pos[0] - a.p[0], c = Math.cos(turn) * scale, s = Math.sin(turn) * scale;
  return out.set(c, 0, s, (far - Math.round(far / lap) * lap) * FEET_PER_MILE, 0, scale, 0, ft - a.ft, -s, 0, c, (a.p[1] - pos[1]) * FEET_PER_MILE, 0, 0, 0, 1);
}
/** Puts in all the meshes of a model that `solid` lets by. */
export function putModel(top: Object3D, frame: Matrix4, a: Around, put: Put, solid: (o: Object3D) => boolean) {
  const visit = (o: Object3D, m: Matrix4) => {
    if (!solid(o)) return;
    if ((o as Mesh).isMesh) putMesh(o as Mesh, m, a, put);
    for (const child of o.children) { child.updateMatrix(); visit(child, new Matrix4().multiplyMatrices(m, child.matrix)); }
  };
  visit(top, frame);
}
