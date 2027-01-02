// What looks solid is solid. Everything that stands on the map reports the very triangles that it is drawn with, and the camera slides
// along them: over a roof, under an arch, round a pillar, at every height and whatever layer drew it. docs/ENGINE.md, "Solid things".
// A surface only stops what comes at it from the side it shows. So nobody is ever shut in: from inside a closed house one goes straight out.
// Pure sums, no three.js. Feet: x east, y up, z south.
import { FEET_PER_MILE, type XY } from '../contracts';

/** The one switch. Off, the camera flies through everything but the ground, as scripts that measure a fixed route need it to. */
export const solidity = { on: true };

/** Round where somebody asks: a point, its feet above the sea, and how many feet about it matter each way. */
export interface Around { p: XY; ft: number; reach: number }
/** Puts triangles in. Nine numbers each, and then where their frame's axes point and where its middle is, in feet from the point of `Around`. */
export type Put = (tris: ArrayLike<number>, x: V, y: V, z: V, at: V, from?: number, to?: number) => void;
export type V = readonly [number, number, number];
/** Somebody who has solid things: puts in those that reach into the box round `a`. Called a few times a second near the ground. */
export type Source = (a: Around, put: Put) => void;
const sources = new Set<Source>();
/** Reports solid things. Gives back what takes them away. */
export function laySolids(source: Source): () => void { sources.add(source); return () => { sources.delete(source); }; }

/** Feet of the camera's body: what it keeps from a wall at the least, and what it drifts out to as it goes along one.
 *  It is as high as an eye's brow and reaches down to the knees, so that one steps over a kerb and not through a table. Its legs are as long as
 *  somebody's who stands: they step up on a quay or a stair, and rest on a roof. */
const BODY = 1.5, EASY = 3, TALL = 1.3, KNEES = 2.6, LEGS = 5.5;
/** Heights count so many times in the sums, which makes the body a ball. */
const UP = BODY / TALL;
/** Seconds in which one comes to rest before a wall, drifts out from it, and steps up. */
const SOFT = 0.07, DRIFT = 0.3, RISE = 0.12;
/** Feet: a higher step is none. So near the ground one walks, or with so little between one's feet and a floor, and is stopped by the edge of
 *  a table where one in flight would be borne over it. */
const STAIR = 1.6, AFOOT = 9, TOES = 0.3;
/** How far up something must face to stand on. */
const FOOTING = 0.55;
/** And how far up or down something may face that is still a wall. */
const STEEP = 0.4;
/** Feet of a step at the most, and steps in a frame. */
const STEP = 1.2, STEPS = 48;
/** Seconds that what is round the camera holds good. Meanwhile houses come in and the ground sharpens. */
const FRESH = 0.35;
/** Nothing stands higher over the land, in feet. */
export const HIGHEST = 2_400;

const HELD = 12;
/** The triangles round a point: three corners and the way they face, heights times UP. */
export class Soup {
  n = 0;
  data = new Float32Array(HELD * 1024);
  clear() { this.n = 0; }
  /** Those that come within `reach` of the middle. */
  put(reach: number): Put {
    const c = new Float64Array(9);
    return (tris, x, y, z, at, from = 0, to = tris.length) => {
      for (let t = from; t < to; t += 9) {
        for (let k = 0; k < 9; k += 3) {
          const u = tris[t + k], v = tris[t + k + 1], w = tris[t + k + 2];
          c[k] = u * x[0] + v * y[0] + w * z[0] + at[0]; c[k + 1] = (u * x[1] + v * y[1] + w * z[1] + at[1]) * UP; c[k + 2] = u * x[2] + v * y[2] + w * z[2] + at[2];
        }
        const out = (k: number, r: number) => (c[k] > r && c[k + 3] > r && c[k + 6] > r) || (c[k] < -r && c[k + 3] < -r && c[k + 6] < -r);
        if (out(0, reach) || out(1, reach * UP) || out(2, reach)) continue;
        const ax = c[3] - c[0], ay = c[4] - c[1], az = c[5] - c[2], bx = c[6] - c[0], by = c[7] - c[1], bz = c[8] - c[2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, long = Math.hypot(nx, ny, nz);
        if (long < 1e-7) continue;
        if ((this.n + 1) * HELD > this.data.length) { const more = new Float32Array(this.data.length * 2); more.set(this.data); this.data = more; }
        const o = this.n++ * HELD;
        this.data.set(c, o);
        this.data[o + 9] = nx / long; this.data[o + 10] = ny / long; this.data[o + 11] = nz / long;
      }
    };
  }
}

const q = new Float64Array(3);
/** The point of a triangle nearest to p, into `q` (Ericson, Real-Time Collision Detection, 5.1.5). */
function nearest(d: Float32Array, o: number, x: number, y: number, z: number) {
  const ax = d[o], ay = d[o + 1], az = d[o + 2], ux = d[o + 3] - ax, uy = d[o + 4] - ay, uz = d[o + 5] - az, vx = d[o + 6] - ax, vy = d[o + 7] - ay, vz = d[o + 8] - az;
  const px = x - ax, py = y - ay, pz = z - az, d1 = ux * px + uy * py + uz * pz, d2 = vx * px + vy * py + vz * pz;
  let s = 0, t = 0;
  if (d1 > 0 || d2 > 0) {
    const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz;
    const d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
    if (d3 >= 0 && d4 <= d3) s = 1;
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) s = d1 / (d1 - d3);
    else if (d6 >= 0 && d5 <= d6) t = 1;
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) t = d2 / (d2 - d6);
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { t = (d4 - d3) / (d4 - d3 + d5 - d6); s = 1 - t; }
    else { const one = 1 / (va + vb + vc); s = vb * one; t = vc * one; }
  }
  q[0] = ax + ux * s + vx * t; q[1] = ay + uy * s + vy * t; q[2] = az + uz * s + vz * t;
}

/** How high the plane of a triangle is at a point. */
const heightOf = (d: Float32Array, o: number, x: number, z: number) => d[o + 1] - ((x - d[o]) * d[o + 9] + (z - d[o + 2]) * d[o + 11]) / d[o + 10];
/** Is a point over or under this triangle? */
function over(d: Float32Array, o: number, x: number, z: number): boolean {
  const side = (a: number, b: number) => (d[o + b] - d[o + a]) * (z - d[o + a + 2]) - (d[o + b + 2] - d[o + a + 2]) * (x - d[o + a]), u = side(0, 3), v = side(3, 6), w = side(6, 0);
  return (u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0);
}

/** Feet from the camera to the nearest thing, for the near side of the picture: src/core/app.ts. */
export const closest = { ft: Infinity };

/** Is this one of the openings that somebody else looks after, such as a door with rooms behind it? In feet from the middle of the soup. */
export type Gap = (x: number, y: number, z: number) => boolean;

/** Does somebody stand or walk on a thing, such as a stair high over the land? Kept from one move to the next. */
export interface Feet { down: boolean }

/** Moves a body by up to `move`, as far as the soup lets it and along what stops it. `from` and `move` are in feet from the middle. */
export function slide({ data, n }: Pick<Soup, 'data' | 'n'>, from: V, move: V, dt: number, gap?: Gap, clear = Infinity, feet: Feet = { down: false }): [number, number, number] {
  let x = from[0], y = from[1] * UP, z = from[2];
  const mx = move[0], my = move[1] * UP, mz = move[2], far = Math.hypot(mx, my, mz);
  if (!n || far < 1e-6) return [from[0] + move[0], from[1] + move[1], from[2] + move[2]];
  // Only what the whole way comes near.
  const near: number[] = [], treads: number[] = [], room = LEGS * UP + far * 2 + 2;
  for (let i = 0, o = 0; i < n; i++, o += HELD) {
    const off = (k: number, v: number) => Math.min(data[o + k], data[o + k + 3], data[o + k + 6]) > v + room || Math.max(data[o + k], data[o + k + 3], data[o + k + 6]) < v - room;
    if (!off(0, x) && !off(1, y) && !off(2, z)) { near.push(o); if (data[o + 10] >= FOOTING) treads.push(o); }
  }
  if (!near.length) return [from[0] + move[0], from[1] + move[1], from[2] + move[2]];
  const steps = Math.min(STEPS, Math.ceil(far / STEP)), h = dt / steps, stop = 1 - Math.exp(-h / SOFT), drift = 1 - Math.exp(-h / DRIFT), rise = 1 - Math.exp(-h / RISE), one = far / steps, along = Math.hypot(mx, mz) / steps;
  /** Is there a stair's rise or less from the floor here up to that edge? */
  const isStep = (px: number, edge: number, pz: number) => treads.some((o) => { const up = edge - heightOf(data, o, px, pz); return up > -0.1 && up < STAIR * UP && over(data, o, px, pz); });
  /** For each thing that is near enough to matter in this step: the way out from it, and how far one may go towards it. */
  const wall: number[] = [], floor: number[] = [];
  for (let s = 0; s < steps; s++) {
    let dx = mx / steps, dy = my / steps, dz = mz / steps, ox = 0, oz = 0, weight = 0;
    wall.length = 0;
    const range = Math.max(EASY, BODY + one / stop + 0.1);
    floor.length = 0;
    for (const o of treads) { const down = y - heightOf(data, o, x, z); if (down > KNEES * UP && down < LEGS * UP + one / stop && over(data, o, x, z) && !gap?.(x, (y - down) / UP, z)) floor.push(down); }
    feet.down = floor.some((down) => down < (LEGS + TOES) * UP && (feet.down || down > (LEGS - TOES) * UP));
    const afoot = clear < AFOOT || feet.down;
    for (const o of near) for (let low = 0; low < 2; low++) {
      const cy = y - low * KNEES * UP, front = (x - data[o]) * data[o + 9] + (cy - data[o + 1]) * data[o + 10] + (z - data[o + 2]) * data[o + 11];
      if (front <= 0 || front > range) continue; // from behind, everything lets one out
      nearest(data, o, x, cy, z);
      let vx = x - q[0], vy = cy - q[1], vz = z - q[2], d = Math.hypot(vx, vy, vz);
      if (d > range || d < 1e-6 || gap?.(q[0], q[1] / UP, q[2])) continue;
      const flat = Math.hypot(vx, vz);
const edge = afoot && vy > 0 && flat > 0.35 * d && front < 0.95 * d && y - q[1] < (LEGS - STAIR) * UP && !isStep(q[0] + (vx / flat) * 0.25, q[1], q[2] + (vz / flat) * 0.25);
      let slack = d > BODY ? (d - BODY) * stop : 0;
      if (edge) { vx *= d / flat; vy = 0; vz *= d / flat; }
      else if (Math.abs(vy) < STEEP * d) { slack = (slack + (vy / d) * (my / steps)) * (d / flat); vx *= d / flat; vy = 0; vz *= d / flat; } // a wall that leans moves one aside as one goes up or down, and bears nobody along who pushes at it
      wall.push(vx / d, vy / d, vz / d, slack);
      if (d < EASY) { const w = EASY - d; ox += (vx / d) * w * w; oz += (vz / d) * w * w; weight += w; }
    }
    for (const down of floor) wall.push(0, 1, 0, down > LEGS * UP ? (down - LEGS * UP) * stop : afoot && down > (LEGS - STAIR) * UP ? (down - LEGS * UP) * rise : 0);
    if (weight) { // out towards an arm's length, or to the middle between two walls, as one goes along
      const k = Math.min(drift, (along * 0.5) / (Math.hypot(ox, oz) / weight || 1)) / weight;
      dx += ox * k; dz += oz * k;
    }
    let held = true;
    for (let pass = 0; pass < 8 && held; pass++) {
      held = false;
      for (let i = 0; i < wall.length; i += 4) {
        const by = -(dx * wall[i] + dy * wall[i + 1] + dz * wall[i + 2]) - wall[i + 3];
        if (by > 1e-5) { dx += wall[i] * by; dy += wall[i + 1] * by; dz += wall[i + 2] * by; if (by > one * 0.02) held = true; }
      }
    }
    if (held) for (let i = 0; i < wall.length; i += 4) if (-(dx * wall[i] + dy * wall[i + 1] + dz * wall[i + 2]) - wall[i + 3] > one * 0.1) { dx = dy = dz = 0; break; } // a corner that leads nowhere
    x += dx; y += dy; z += dz;
  }
  return [x, y / UP, z];
}

/** What is solid round the camera, asked anew as it moves. */
export class Surroundings {
  readonly soup = new Soup();
  private at: Around | null = null;
  private age = 0;
  constructor(private readonly between: (a: XY, b: XY) => XY) {}
  /** Forgets what was near, as after a jump. */
  forget() { this.at = null; closest.ft = Infinity; }
  /** Has the soup hold what is within `reach` of a point, and gives how far that point is from its middle. */
  private readonly feet: Feet = { down: false };
  private gather(p: XY, ft: number, reach: number): V {
    if (this.at) {
      const [e, n] = this.between(this.at.p, p), off: V = [e * FEET_PER_MILE, ft - this.at.ft, -n * FEET_PER_MILE];
      if (this.age < FRESH && Math.max(...off.map(Math.abs)) + reach < this.at.reach) return off;
    }
    this.at = { p: [p[0], p[1]], ft, reach: reach * 1.25 + 15 };
    this.age = 0;
    this.soup.clear();
    const put = this.soup.put(this.at.reach);
    for (const s of sources) s(this.at, put);
    return [0, 0, 0];
  }
  /** Where a move of so many feet ends, as feet from where it began. `clear` is how high it is over the ground. */
  move(p: XY, ft: number, by: V, dt: number, clear: number, gap?: Gap): V {
    this.age += dt;
    const far = Math.hypot(...by);
    if (!solidity.on || clear > HIGHEST) { this.forget(); return by; }
    const off = this.gather(p, ft, 10 + far * (1 + SOFT / Math.max(dt, 1 / 240))), to = far > 1e-5 ? slide(this.soup, off, by, dt, gap && ((x, y, z) => gap(x - off[0], y - off[1], z - off[2])), clear, this.feet) : ([off[0] + by[0], off[1] + by[1], off[2] + by[2]] as const);
    this.measure(to);
    return [to[0] - off[0], to[1] - off[1], to[2] - off[2]];
  }
  /** Finds out how near the nearest thing is, for whoever has not moved. */
  look(p: XY, ft: number, clear: number) {
    if (!solidity.on || clear > HIGHEST) { this.forget(); return; }
    this.measure(this.gather(p, ft, 10));
  }
  /** Is a body at this point in something, or has it less than `room` feet round it? */
  tight(p: XY, ft: number, room: number): boolean {
    if (!solidity.on) return false;
    const [x, y, z] = this.gather(p, ft, room + 2), { data, n } = this.soup;
    for (let i = 0, o = 0; i < n; i++, o += HELD) for (let low = 0; low < 2; low++) {
      const cy = (y - low * KNEES) * UP;
      nearest(data, o, x, cy, z);
      if (Math.hypot(x - q[0], cy - q[1], z - q[2]) < room) return true;
    }
    return false;
  }
  private measure([x, y, z]: V) {
    const { data, n } = this.soup;
    let least = 60;
    for (let i = 0, o = 0; i < n; i++, o += HELD) { if (Math.abs((x - data[o]) * data[o + 9] + (y * UP - data[o + 1]) * data[o + 10] + (z - data[o + 2]) * data[o + 11]) > least) continue; nearest(data, o, x, y * UP, z); least = Math.min(least, Math.hypot(x - q[0], y - q[1] / UP, z - q[2])); }
    closest.ft = n ? least : Infinity;
  }
}
