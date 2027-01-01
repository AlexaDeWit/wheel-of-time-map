// The world on a sphere. Everything else works in flat book miles, and this file puts the result on the globe at the
// very end: eyed() in shaders, bent() on the page. The map from flat to globe is a cubic B-spline over the
// directions in world/skeleton/globe.json, which tools/globe/layout.py makes. It has no seam, edge or kink.
//
// Frame: seen from the camera's own place on the sphere, x is the map's east there, y up and z the map's south, as in
// the flat scene. So near the camera the two agree, and the camera, its heading and its tilt mean the same in both.
import { DataTexture, FloatType, Matrix3, NearestFilter, RGBAFormat, Vector3 } from 'three/webgpu';
import { Fn, If, cameraPosition, clamp, float, floor, fract, int, ivec2, length, min, mix, mod, normalize, renderGroup, sin, smoothstep, textureLoad, uniform, varying, vec2, vec3 } from 'three/tsl';
import type { WorldMeta, XY } from '../contracts';
import type { F, V2, V3 } from './shader';

export type Dir = readonly [number, number, number];
const dot3 = (a: Dir, b: Dir) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Dir, b: Dir): Dir => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sum = (a: Dir, k: number, b: Dir, m = 1): Dir => [a[0] * k + b[0] * m, a[1] * k + b[1] * m, a[2] * k + b[2] * m];
const unit = (a: Dir): Dir => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const DEG = 180 / Math.PI;

/** The directions of a grid's nodes, north pole first, each row from the west edge. y is north. */
export interface GlobeTable { cols: number; rows: number; dirs: readonly number[] }
/** Where one stands: the direction from the middle of the globe, and the map's east and north there. */
export interface Footing { n: Dir; east: Dir; north: Dir }

/** A way over the sphere. `at` gives the place a share of the way along, looked for near `from`, and how much the map's north turns from there. */
export interface Arc { miles: number; at(along: number, from: XY): { p: XY; turn: number } }

/** How far the map's north turns from one place to another, in radians, if one takes it along the straight way there. */
function turned(f: Footing, g: Footing) {
  const k = cross3(f.n, g.n), c = Math.max(-0.999999, dot3(f.n, g.n)), north = sum(sum(f.north, c, cross3(k, f.north)), 1, k, dot3(k, f.north) / (1 + c));
  return Math.atan2(dot3(north, g.east), dot3(north, g.north));
}

/** A grid without any shaping: each place at its own latitude, and longitude in proportion to x. */
export function plainTable(cols = 64): GlobeTable {
  const rows = cols / 2 + 1, dirs: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const lat = Math.PI / 2 - (r / (rows - 1)) * Math.PI, lon = (c / cols) * 2 * Math.PI;
    dirs.push(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
  }
  return { cols, rows, dirs };
}

/** Miles from the camera to which the sea is a sheet of its own. Beyond, a sheet of that size can't follow the curve. */
export const DISC = 300;
const PAST = 2; // rows kept beyond each pole, where the grid runs on down the other side
const NEAR = 12, FAR = 30; // miles over which shaders go from the sums that keep an inch to those that keep a continent

export class Globe {
  /** Miles from the middle to sea level. */
  readonly radius: number;
  readonly uniforms;
  private readonly lap: number;
  private readonly step: number;
  private readonly pole: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly data: Float32Array;
  /** The camera's footing, its place on the map and its height. */
  private eye: Footing = { n: [0, 0, 1], east: [1, 0, 0], north: [0, 1, 0] };
  private eyeY = 0;

  constructor(private readonly meta: Pick<WorldMeta, 'xMin' | 'xMax' | 'equatorY'>, { cols, rows, dirs }: GlobeTable) {
    this.lap = meta.xMax - meta.xMin;
    this.radius = this.lap / 2 / Math.PI;
    this.step = this.lap / cols;
    this.pole = meta.equatorY + this.lap / 4;
    this.cols = cols;
    this.rows = rows;
    this.data = new Float32Array(cols * (rows + 2 * PAST) * 4);
    for (let r = -PAST; r < rows + PAST; r++) for (let c = 0; c < cols; c++) {
      const over = r < 0 || r >= rows, row = r < 0 ? -r : over ? 2 * (rows - 1) - r : r, from = (row * cols + ((c + (over ? cols / 2 : 0)) % cols)) * 3;
      this.data.set([dirs[from], dirs[from + 1], dirs[from + 2], 0], ((r + PAST) * cols + c) * 4);
    }
    const table = new DataTexture(this.data, cols, rows + 2 * PAST, RGBAFormat, FloatType);
    table.minFilter = table.magFilter = NearestFilter;
    table.needsUpdate = true;
    const v3 = () => uniform(new Vector3()).setGroup(renderGroup);
    this.uniforms = {
      table,
      /** The camera's place on the map, and its height above the sea in miles. */
      uAt: uniform(new Vector3()).setGroup(renderGroup),
      /** First and second changes of place a mile east and south of the camera. */
      uX: v3(), uZ: v3(), uXX: v3(), uXZ: v3(), uZZ: v3(),
      uUp: v3(), uAxes: uniform(new Matrix3()).setGroup(renderGroup),
      /** How far the horizon lies below level, in radians. */
      uDip: uniform(0).setGroup(renderGroup),
      /** How far the map's north has turned under the camera since the start, in radians. */
      uTurned: uniform(0).setGroup(renderGroup),
    };
  }

  /** The camera in the scene, and the scene's own middle on the map. */
  readonly scene = { x: 0, y: 0, z: 0, east: 0, north: 0 };
  /** Called by the app once the camera stands still for this frame, before any layer. */
  settle([east, north]: XY, { x, y, z }: { x: number; y: number; z: number }) {
    Object.assign(this.scene, { x, y, z, east, north });
    this.look([east + x, north - z], y);
  }

  // ---------- On the page ----------
  /** From the map to a direction. */
  at(x: number, y: number): Dir {
    const u = (x - this.meta.xMin) / this.step, v = Math.min(this.rows, Math.max(-1, (this.pole - y) / this.step)), i = Math.floor(u), j = Math.min(this.rows - 1, Math.floor(v));
    const U = weights(u - i), V = weights(v - j), { data, cols } = this;
    let a = 0, b = 0, c = 0;
    for (let r = 0; r < 4; r++) {
      const row = (j - 1 + r + PAST) * cols;
      for (let k = 0; k < 4; k++) {
        const o = (row + ((((i - 1 + k) % cols) + cols) % cols)) * 4, w = U[k] * V[r];
        a += data[o] * w; b += data[o + 1] * w; c += data[o + 2] * w;
      }
    }
    return unit([a, b, c]);
  }

  /** The map's east and north there, as near as a right angle allows where the map is squeezed. */
  footing(p: XY): Footing {
    const d = 0.5, n = this.at(p[0], p[1]), side = (a: Dir, b: Dir): Dir => { const s = sum(a, 1, b, -1); return sum(s, 1, n, -dot3(s, n)); };
    const ex = side(this.at(p[0] + d, p[1]), this.at(p[0] - d, p[1])), ny = side(this.at(p[0], p[1] + d), this.at(p[0], p[1] - d));
    const t = unit(Math.hypot(...ny) > 1e-9 ? ny : Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), s = cross3(t, n); // t is roughly north and s roughly east
    const turn = Math.atan2(dot3(ex, t) - dot3(ny, s), dot3(ex, s) + dot3(ny, t)), c = Math.cos(turn), k = Math.sin(turn);
    return { n, east: sum(s, c, t, k), north: sum(t, c, s, -k) };
  }

  /** The place on the map of a direction, looked for near `from`. */
  find(n: Dir, from: XY): XY {
    const { radius: R, lap } = this, lat = Math.asin(Math.min(1, Math.max(-1, n[1])));
    // By longitude and latitude. Near the poles the grid is a plain one, but it may be turned, so turn the guess to match.
    const plain = (): XY => {
      let x = from[0];
      const y = this.meta.equatorY + lat * R;
      for (let i = 0; i < 4; i++) {
        const h = this.at(x, y);
        x += Math.atan2(n[0] * h[2] - n[2] * h[0], n[2] * h[2] + n[0] * h[0]) * R;
      }
      return [x + Math.round((from[0] - x) / lap) * lap, y];
    };
    if (Math.abs(lat) > 1.565) { // within 20 miles of a pole the grid is a plain one, which the spline draws in a hair
      const q = plain(), pole = lat > 0 ? this.pole : this.pole - lap / 2, h = this.at(q[0], q[1]), drawn = Math.hypot(h[0], h[2]);
      return drawn > 1e-12 ? [q[0], pole + (q[1] - pole) * (Math.hypot(n[0], n[2]) / drawn)] : q;
    }
    let p: XY = Math.abs(lat) > 1.45 ? plain() : from, best = p, off = Infinity;
    for (let i = 0; i < 24; i++) {
      const h = this.at(p[0], p[1]), miss = sum(n, 1, h, -1), far = Math.hypot(...miss);
      if (far < off) { off = far; best = p; }
      if (far < 1e-14) break;
      const d = 0.5, ex = sum(this.at(p[0] + d, p[1]), 1, this.at(p[0] - d, p[1]), -1), ny = sum(this.at(p[0], p[1] + d), 1, this.at(p[0], p[1] - d), -1);
      const a = dot3(ex, ex), b = dot3(ex, ny), c = dot3(ny, ny), e = dot3(ex, miss), f = dot3(ny, miss), det = a * c - b * b;
      if (!(det > 1e-30)) break;
      let dx = (c * e - b * f) / det, dy = (a * f - b * e) / det;
      const most = 900, long = Math.hypot(dx, dy);
      if (long > most) { dx *= most / long; dy *= most / long; }
      p = [p[0] + dx, Math.min(this.pole - 1e-6, Math.max(this.pole - this.lap / 2 + 1e-6, p[1] + dy))];
    }
    return best;
  }

  /** Where one comes to by going this far over the sphere, and by how many degrees that turns the map's north. */
  move(p: XY, east: number, north: number): { p: XY; turn: number } {
    const far = Math.hypot(east, north);
    if (!far) return { p, turn: 0 };
    const f = this.footing(p), to = sum(f.east, east / far, f.north, north / far), a = far / this.radius;
    return this.arrive(p, f, sum(f.n, Math.cos(a), to, Math.sin(a)));
  }
  /** Turns the globe so that what was at `held` comes to `under`, for a camera over p. */
  carry(p: XY, under: Dir, held: Dir): { p: XY; turn: number } {
    const f = this.footing(p), k = cross3(under, held), c = dot3(under, held);
    if (c < -0.9) return { p, turn: 0 };
    return this.arrive(p, f, unit(sum(sum(f.n, c, cross3(k, f.n)), 1, k, dot3(k, f.n) / (1 + c))));
  }
  private arrive(p: XY, f: Footing, n: Dir): { p: XY; turn: number } {
    const q = this.find(n, p);
    return { p: q, turn: turned(f, this.footing(q)) * DEG };
  }
  /** The shortest way over the sphere. None for places so near that the map's straight line is as good. */
  arc(a: XY, b: XY): Arc | null {
    const f = this.footing(a), n = this.at(b[0], b[1]), angle = 2 * Math.asin(Math.min(1, Math.hypot(...sum(n, 1, f.n, -1)) / 2));
    if (angle * this.radius < 2) return null;
    const off = sum(n, 1, f.n, -dot3(n, f.n)), to = Math.hypot(...off) > 1e-6 ? unit(off) : f.north; // from one end of the world to the other, any way will do
    return { miles: angle * this.radius, at: (along, from) => this.arrive(from, this.footing(from), sum(f.n, Math.cos(angle * along), to, Math.sin(angle * along))) };
  }
  /** Miles east and north over the ground from a to b, which are near each other. */
  between(a: XY, b: XY): XY {
    const f = this.footing(a), d = sum(this.at(b[0], b[1]), this.radius, f.n, -this.radius);
    return [dot3(d, f.east), dot3(d, f.north)];
  }
  /** Where a ray from a camera over p, y miles up, meets the ground at this height. Past the edge of the globe it
   *  gives the edge. `most` is how far to look. */
  hit(p: XY, y: number, ray: { east: number; north: number; up: number }, elev: number, most = Infinity): { n: Dir; miles: number } {
    const f = this.footing(p), c = this.radius + y, r = this.radius + elev, b = -c * ray.up, inside = b * b - (c * c - r * r);
    const far = Math.min(most, inside > 0 && b > 0 ? b - Math.sqrt(inside) : Math.sqrt(Math.max(0, c * c - r * r)));
    return { n: unit(sum(sum(f.n, c + ray.up * far, f.east, ray.east * far), 1, f.north, ray.north * far)), miles: far };
  }

  /** Once a frame, for the camera's place and its height above the sea. */
  look(p: XY, y: number) {
    const { uniforms: u, radius: R } = this, was = this.eye, f = (this.eye = this.footing(p)), d = 1;
    u.uTurned.value = (u.uTurned.value + turned(was, f)) % (2 * Math.PI);
    this.eyeY = y;
    const q = (dx: number, dz: number): Dir => { const s = sum(this.at(p[0] + dx, p[1] - dz), R, f.n, -R); return [dot3(s, f.east), dot3(s, f.n), -dot3(s, f.north)]; };
    const e = q(d, 0), w = q(-d, 0), s = q(0, d), n = q(0, -d), es = q(d, d), wn = q(-d, -d), en = q(d, -d), ws = q(-d, d);
    u.uX.value.set(...sum(e, 0.5, w, -0.5)); u.uZ.value.set(...sum(s, 0.5, n, -0.5));
    u.uXX.value.set(...sum(e, 1, w)); u.uZZ.value.set(...sum(s, 1, n));
    u.uXZ.value.set(...sum(sum(es, 0.25, wn, 0.25), 1, sum(en, 0.25, ws, 0.25), -1));
    u.uAt.value.set(p[0], p[1], y);
    u.uUp.value.set(...f.n);
    u.uAxes.value.set(...f.east, ...f.n, -f.north[0], -f.north[1], -f.north[2]);
    u.uDip.value = Math.acos(R / (R + Math.max(0, y)));
  }
  /** A direction from the middle of the globe, along the scene's axes. */
  toScene(d: Dir, out: { x: number; y: number; z: number }) { const { east, n, north } = this.eye; out.x = dot3(d, east); out.y = dot3(d, n); out.z = -dot3(d, north); }
  /** From the camera to a place, this many miles above the sea. */
  seen(x: number, y: number, up: number, out: { x: number; y: number; z: number }) { return this.place(this.at(x, y), up, out); }
  private place(n: Dir, up: number, out: { x: number; y: number; z: number }) {
    const { eye, radius: R, eyeY } = this, k = R + up, c = R + eyeY;
    out.x = dot3(n, eye.east) * k;
    out.y = dot3(n, eye.n) * k - c;
    out.z = -dot3(n, eye.north) * k;
    return out;
  }
  /** Is a ball out of sight behind the globe? `v` is its middle from the camera. */
  behind(v: { x: number; y: number; z: number }, size = 0) {
    const R = this.radius, c = R + this.eyeY, tall = Math.hypot(v.x, v.y + c, v.z) + size;
    return Math.hypot(v.x, v.y, v.z) - size > Math.sqrt(Math.max(0, c * c - R * R)) + Math.sqrt(Math.max(0, tall * tall - R * R)) + 2;
  }

  private readonly balls = new Map<number, Map<number, { n: Dir; r: number }>>();
  /** A ball from the camera round a piece of ground between two heights in miles. The pieces are a fixed set, so
   *  each is measured once. */
  ball(x0: number, y0: number, wide: number, high: number, low: number, top: number, out: { x: number; y: number; z: number }): number {
    const size = high * 1e6 + wide, key = Math.round((y0 + 32768) * 8) * 524288 + Math.round((x0 + 32768) * 8);
    let of = this.balls.get(size);
    if (!of) this.balls.set(size, (of = new Map()));
    let b = of.get(key);
    if (!b) {
      const n = this.at(x0 + wide / 2, y0 + high / 2);
      let r = 0;
      for (const a of [0, 0.5, 1]) for (const c of [0, 0.5, 1]) r = Math.max(r, Math.hypot(...sum(this.at(x0 + wide * a, y0 + high * c), 1, n, -1)));
      of.set(key, (b = { n, r: r * this.radius * 1.08 }));
      if (of.size > 20_000) of.clear();
    }
    this.place(b.n, (low + top) / 2, out);
    return b.r + (top - low) / 2;
  }

  // ---------- On the graphics card ----------
  /** From the eye in the flat scene to from the eye on the globe, in miles along the scene's axes. */
  readonly eyed = Fn(([v]: [V3]) => {
    const { uAt, uX, uZ, uXX, uXZ, uZZ } = this.uniforms, d = v.xz.toVar() as unknown as V2;
    const q = (uX.mul(d.x) as V3).add(uZ.mul(d.y)).add((uXX.mul(d.x.mul(d.x)) as V3).add(uZZ.mul(d.y.mul(d.y))).mul(0.5)).add(uXZ.mul(d.x.mul(d.y))).toVar();
    const far = length(d).toVar();
    If(far.greaterThan(NEAR), () => { q.assign(mix(q, this.across(d), smoothstep(NEAR, FAR, far))); });
    return q.mul(v.y.add(uAt.z).div(this.radius).add(1)).add(vec3(0, v.y, 0));
  }) as unknown as (v: V3) => V3;
  /** The same for things close by: no further than a few miles. */
  closeBy(v: V3): V3 {
    const { uX, uZ, uXX, uXZ, uZZ } = this.uniforms;
    return (uX.mul(v.x) as V3).add(uZ.mul(v.z)).add((uXX.mul(v.x.mul(v.x)) as V3).add(uZZ.mul(v.z.mul(v.z))).mul(0.5)).add(uXZ.mul(v.x.mul(v.z))).add(vec3(0, v.y, 0));
  }
  private across(d: V2): V3 {
    const { uAt, uUp, uAxes, table } = this.uniforms, { cols, rows, step } = this;
    const u = vec2(uAt.x.add(d.x).sub(this.meta.xMin), float(this.pole).sub(uAt.y).add(d.y)).div(step).toVar(), v = vec2(u.x, clamp(u.y, -1, rows)).toVar();
    const i = vec2(floor(v.x), floor(v.y).min(rows - 1)).toVar(), U = spline(v.x.sub(i.x)), V = spline(v.y.sub(i.y)), n = vec3(0).toVar();
    for (let r = 0; r < 4; r++) {
      const row = vec3(0).toVar(), at = int(i.y.add(r - 1 + PAST + 0.5));
      for (let k = 0; k < 4; k++) row.addAssign((textureLoad(table, ivec2(int(mod(i.x.add(k - 1), cols).add(0.5)), at)) as any).xyz.mul(U[k]));
      n.addAssign(row.mul(V[r]));
    }
    return (uAxes as any).mul(normalize(n).sub(uUp)).mul(this.radius) as V3;
  }
  /** For Surface.bare, from a scene position. Inside the ice, whose edges the books do give, the map runs out. */
  bare(at: V3) {
    const { uAt } = this.uniforms, x = at.x.sub(cameraPosition.x).add(uAt.x), pole = this.pole, colat = (y: F) => min(float(pole).sub(y), y.sub(pole - this.lap / 2));
    const left = varying(colat(uAt.y.sub(at.z.sub(cameraPosition.z)))) as F;
    return { much: float(1).sub(smoothstep(320, 800, left)), round: fract(varying(x).sub(this.meta.xMin).div(this.lap)), lap: sin(left.div(this.radius)).mul(this.lap) };
  }
  dispose() { this.uniforms.table.dispose(); }
}

const weights = (f: number) => { const g = 1 - f; return [(g * g * g) / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6, (f * f * f) / 6]; };
function spline(f0: F): F[] {
  const f = f0.toVar(), g = float(1).sub(f).toVar(), f2 = f.mul(f).toVar(), f3 = f2.mul(f).toVar();
  return [g.mul(g).mul(g).div(6).toVar(), f3.mul(3).sub(f2.mul(6)).add(4).div(6).toVar(), f3.mul(-3).add(f2.mul(3)).add(f.mul(3)).add(1).div(6).toVar(), f3.div(6).toVar()];
}

/** Moves a scene position to where it is drawn, for anything that measures against the camera: its distance, its place
 *  on screen, whether it is in view. Without a globe it stays put. */
export function bent<P extends { x: number; y: number; z: number }>(at: P): P {
  if (!globe) return at;
  const { scene: { x, y, z, east, north } } = globe;
  globe.seen(east + at.x, north - at.z, at.y, at);
  at.x += x; at.y += y; at.z += z;
  return at;
}

/** The globe the map is drawn on, or null in the gallery and some tests, whose ground is flat. Set once, before any layer starts. */
export let globe: Globe | null = null;
export function useGlobe(g: Globe | null) { globe = g; }
