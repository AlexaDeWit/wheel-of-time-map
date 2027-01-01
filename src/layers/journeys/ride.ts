// Flying along a road: where the camera is at each moment. It knows nothing of the page, so it can be tested alone.
import type { XY } from '../../contracts';
import type { Pose } from '../../flight/rig';
import { clamp, ease, RAD, smooth } from '../../flight/view';

/** A way over the ground, such as a `Course`. */
export interface Way { readonly length: number; place(s: number): { x: number; y: number } }
export interface Land {
  /** Height of the ground in miles, as drawn. */
  ground(p: XY): number;
  /** Where one comes to by going this far over the globe. */
  move(p: XY, east: number, north: number): XY;
  /** Shortest way round the world from one x to another. */
  delta(a: number, b: number): number;
}

export const TILT = -33;      // degrees: the road ahead and the country round it
const SWING = 0.9, FASTEST = 38; // seconds to follow a bend, and degrees a second at most
const JOIN = 1.6;             // seconds to come over from wherever the camera was

/** Seconds for a stretch: long ones go faster, but never so fast that the land blurs. */
export const secondsFor = (miles: number) => clamp(4.2 * miles ** 0.33, 4, 28);
/** Miles above the ground halfway along: as high as the speed needs, so that the land goes by at the same pace. */
export const heightFor = (miles: number, low: number) => clamp((1.5 * miles) / secondsFor(miles) / 0.8, low, 160);

const turnTo = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180;
/** The camera that has `p` in the middle of its picture from `up` miles above the ground there. */
export function behind(land: Land, p: XY, ground: number, up: number, heading: number): Pose {
  const back = up / Math.tan(-TILT * RAD), h = heading * RAD;
  return { p: land.move(p, -Math.sin(h) * back, -Math.cos(h) * back), y: ground + up, heading, pitch: TILT };
}
export const headingAt = (way: Way, s: number, ahead: number, land: Land): number => {
  const a = way.place(Math.max(0, Math.min(s, way.length - ahead))), b = way.place(Math.min(way.length, Math.max(s, 0) + ahead));
  return Math.atan2(land.delta(a.x, b.x), b.y - a.y) / RAD;
};

/** Carries the camera's own swing and height over from one stretch to the next. */
export class Ride {
  private heading: number;
  private ground: number | null = null;
  private from: Pose;
  private since = 0;
  constructor(private readonly land: Land, start: Pose) { this.from = start; this.heading = start.heading; }

  /** Comes over smoothly from a new place, after a hand or a long flight has moved the camera. */
  join(from: Pose) { this.from = from; this.heading = from.heading; this.since = 0; this.ground = null; }

  private look(dt: number, p: XY, up: number, heading: number): Pose {
    const { land } = this;
    this.heading += clamp(turnTo(this.heading, heading) * ease(dt, SWING), -FASTEST * dt, FASTEST * dt);
    const cam = behind(land, p, 0, up, this.heading), want = Math.max(land.ground(p), land.ground(cam.p) - up * 0.4);
    this.ground = this.ground === null ? want : this.ground + (want - this.ground) * ease(dt, 0.7);
    const to = { ...cam, y: this.ground + up }, { from } = this;
    this.since += dt;
    const k = smooth(this.since / JOIN);
    if (k >= 1) return to;
    return {
      p: [from.p[0] + land.delta(from.p[0], to.p[0]) * k, from.p[1] + (to.p[1] - from.p[1]) * k],
      y: from.y + (to.y - from.y) * k, heading: from.heading + turnTo(from.heading, to.heading) * k, pitch: from.pitch + (to.pitch - from.pitch) * k,
    };
  }

  /** From one stop to the next. Calls `told` with the share of the way done, and starts at the share `done`. */
  along(way: Way, low: [number, number], done = 0, told: (share: number) => void = () => {}) {
    const seconds = secondsFor(way.length), high = heightFor(way.length, Math.max(...low));
    // smooth() backwards, to go on from where one left off.
    let t = 0.5 - Math.sin(Math.asin(1 - 2 * clamp(done, 0, 1)) / 3);
    return (dt: number): Pose | null => {
      if (t >= 1) return null;
      t = Math.min(1, t + dt / seconds);
      const share = smooth(t), s = share * way.length, rise = smooth(Math.min(t, 1 - t) / 0.4), end = low[0] + (low[1] - low[0]) * smooth(t);
      const up = Math.exp(Math.log(end) + (Math.log(high) - Math.log(end)) * rise), at = way.place(s);
      told(share);
      return this.look(dt, [at.x, at.y], up, headingAt(way, s, clamp(up * 1.5, way.length * 0.02, way.length), this.land));
    };
  }
  /** Stays at a stop for a while, and turns to face the way on. */
  rest(p: XY, up: number, seconds: number, towards: number | null) {
    let left = seconds;
    return (dt: number): Pose | null => ((left -= dt) <= 0 ? null : this.look(dt * 0.45, p, up, towards ?? this.heading));
  }
}
