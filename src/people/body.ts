// The body under the clothes: how wide it is at each height, and which bones carry each point of it.
import { add, sub, type V } from './rig';
import { B, bonesOf, measures, type Frame, type Measures } from './human';
import type { Hold, Shape, Weigh } from './shape';
import type { Paint } from './shape';

export interface Build {
  frame: Frame;
  /** A woman's shape, for frames that either may have. By the frame if not given. */
  woman?: boolean;
  /** 1 is lean. Up to about 1.3. */
  girth?: number;
  /** A belly, from 0 to 1. */
  belly?: number;
}
type Row = readonly [y: number, half: number, deep: number, z: number];
// Shares of the height, at the heights of a man's joints.
const MAN: Row[] = [[0.45, 0.072, 0.052, -0.006], [0.49, 0.083, 0.062, -0.008], [0.53, 0.087, 0.065, -0.007], [0.575, 0.082, 0.06, -0.002], [0.62, 0.077, 0.057, 0], [0.67, 0.083, 0.062, 0.001], [0.72, 0.092, 0.068, 0.002], [0.765, 0.097, 0.067, 0], [0.8, 0.088, 0.057, -0.005], [0.825, 0.062, 0.046, -0.007], [0.845, 0.036, 0.037, -0.004], [0.87, 0.033, 0.035, 0.002]];
const WOMAN: Row[] = [[0.45, 0.078, 0.056, -0.006], [0.49, 0.091, 0.068, -0.009], [0.53, 0.094, 0.07, -0.009], [0.575, 0.083, 0.06, -0.002], [0.62, 0.068, 0.051, 0.001], [0.67, 0.072, 0.058, 0.005], [0.72, 0.08, 0.07, 0.01], [0.765, 0.084, 0.062, 0.004], [0.8, 0.077, 0.051, -0.004], [0.825, 0.055, 0.041, -0.007], [0.845, 0.031, 0.032, -0.004], [0.87, 0.029, 0.031, 0.002]];
const CHILD: Row[] = MAN.map(([y, w, d, z]) => [y, y > 0.83 ? w * 1.02 : w * 0.95, d * 0.98, z]);
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (x: number, pts: readonly (readonly [number, number])[]) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + ((q - p) * (x - a)) / (b - a); } return pts[pts.length - 1][1]; };
/** Through points, without corners. */
function curve(x: number, pts: readonly Row[], k: 1 | 2 | 3): number {
  const n = pts.length;
  if (x <= pts[0][0]) return pts[0][k];
  if (x >= pts[n - 1][0]) return pts[n - 1][k];
  let i = 1;
  while (pts[i][0] < x) i++;
  const p = (j: number) => pts[Math.min(n - 1, Math.max(0, j))], slope = (j: number) => (p(j + 1)[k] - p(j - 1)[k]) / (p(j + 1)[0] - p(j - 1)[0]), [a, b] = [p(i - 1), p(i)], h = b[0] - a[0], t = (x - a[0]) / h;
  return a[k] * (2 * t ** 3 - 3 * t * t + 1) + slope(i - 1) * h * (t ** 3 - 2 * t * t + t) + b[k] * (3 * t * t - 2 * t ** 3) + slope(i) * h * (t ** 3 - t * t);
}
/** Half widths of the head, and how far it reaches forward and back, from the chin to the top. */
const HEAD = { half: [[0, 0.019], [0.06, 0.025], [0.15, 0.033], [0.28, 0.0385], [0.45, 0.0425], [0.6, 0.0445], [0.74, 0.043], [0.86, 0.035], [0.95, 0.021], [1, 0]], front: [[0, 0.036], [0.06, 0.0455], [0.15, 0.048], [0.28, 0.0495], [0.45, 0.0505], [0.6, 0.051], [0.74, 0.0475], [0.86, 0.036], [0.95, 0.02], [1, 0]], back: [[0, 0.01], [0.06, 0.018], [0.15, 0.029], [0.28, 0.043], [0.45, 0.055], [0.6, 0.06], [0.74, 0.056], [0.86, 0.043], [0.95, 0.025], [1, 0]] } as const;
const soft = (x: number, pts: readonly (readonly [number, number])[]) => curve(x, pts as unknown as Row[], 1);

export class Body {
  readonly m: Measures; readonly T: number; readonly woman: boolean; readonly child: boolean;
  private readonly rows: Row[]; private readonly rest: V[];
  constructor(readonly build: Build) {
    this.m = measures[build.frame]; this.T = this.m.tall; this.child = build.frame === 'child';
    this.woman = build.woman ?? build.frame === 'woman';
    this.rows = this.child ? CHILD : this.woman ? WOMAN : MAN;
    this.rest = bonesOf(build.frame).map((b) => b.at);
  }
  /** A height in feet that stands to this body as `y` stands to a man's, where 1 is the top of the head. */
  y(y: number): number { const { m } = this, a = measures.man; return this.T * line(y, [[0, 0], [a.ankle, m.ankle], [a.knee, m.knee], [a.hip, m.hip], [a.waist, m.waist], [a.chest, m.chest], [a.shoulder, m.shoulder], [a.neck, m.neck], [a.chin, m.chin], [1, 1], [2, 2]]); }
  /** The trunk at such a height, at an angle from the front, `off` feet out from the skin. */
  trunk(y: number, angle: number, off = 0): V {
    const { girth = 1, belly = 0 } = this.build, fat = y > 0.83 ? 1 + (girth - 1) * 0.5 : girth, b = belly * 0.045 * Math.exp(-(((y - 0.6) / 0.07) ** 2)), s = Math.sin(angle), c = Math.cos(angle);
    const w = (curve(y, this.rows, 1) * fat + b * 0.6) * this.T + off, d = (curve(y, this.rows, 2) * fat + b * 0.5) * this.T + off, z = (curve(y, this.rows, 3) + b * 0.6) * this.T;
    // A little square, as a chest is.
    const k = (Math.abs(s) ** 2.5 + Math.abs(c) ** 2.5) ** (-1 / 2.5);
    return [s * k * w, this.y(y), c * k * d + z];
  }
  /** How wide and deep the trunk is at a height, in feet. */
  round(y: number): { w: number; d: number; z: number } { const r = this.trunk(y, Math.PI / 2), f = this.trunk(y, 0), b = this.trunk(y, Math.PI); return { w: r[0], d: (f[2] - b[2]) / 2, z: (f[2] + b[2]) / 2 }; }
  joint(b: number): V { return this.rest[b]; }
  /** A point of the head: an angle from the front and a height from the chin, 0 to 1. */
  head(v: number, angle: number, off = 0): V {
    const k = (this.T * (1 - this.m.chin)) / 0.132, s = Math.sin(angle), c = Math.cos(angle), w = soft(v, HEAD.half) * (this.child ? 1.04 : 1), f = soft(v, c >= 0 ? HEAD.front : HEAD.back);
    let z = c * f, x = s * w;
    const a = Math.abs(((angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI), bump = (at: number, wide: number, up: number, high: number) => Math.exp(-(((a - at) / wide) ** 2) - ((v - up) / high) ** 2);
    if (c > 0) z += 0.016 * (v > 0.33 ? Math.exp(-(((v - 0.345) / 0.15) ** 2)) : Math.exp(-(((v - 0.345) / 0.035) ** 2))) * Math.exp(-((a / 0.17) ** 2)) * (this.child ? 0.6 : 1) + 0.0035 * bump(0, 0.3, 0.22, 0.05) + 0.004 * bump(0, 0.28, 0.06, 0.06) + 0.003 * bump(0.35, 0.3, 0.62, 0.05) - 0.006 * bump(0.4, 0.15, 0.52, 0.06);
    const n = Math.hypot(x, z) || 1;
    x += (x / n) * (off / k); z += (z / n) * (off / k);
    return [x * k, this.T * (this.m.chin + (1 - this.m.chin) * v) + (v > 0.9 ? off * smooth(0.9, 1, v) : 0), z * k + 0.006 * this.T];
  }

  // ---------- Which bones carry what ----------
  trunkHold: Weigh = ([, y]) => {
    const { m, T } = this, a = smooth(m.waist - 0.03, m.waist + 0.035, y / T), b = smooth(m.chest - 0.04, m.chest + 0.04, y / T), c = smooth(m.neck - 0.012, m.neck + 0.022, y / T), d = smooth(m.chin - 0.02, m.chin + 0.01, y / T);
    return [[B.hips, 1 - a], [B.waist, a * (1 - b)], [B.chest, b * (1 - c)], [B.neck, c * (1 - d)], [B.head, d]];
  };
  headHold: Weigh = () => [[B.head, 1]];
  only = (b: number): Weigh => () => [[b, 1]];
  /** A coat's tail, a skirt or a robe, and what is above it. */
  skirtHold: Weigh = (p) => {
    const { m, T } = this, y = p[1] / T, over = smooth(m.hip - 0.05, m.hip + 0.03, y);
    if (over >= 1) return this.trunkHold(p);
    const f = (1 + p[2] / (Math.hypot(p[0], p[2]) || 1)) / 2, front = f * f * (3 - 2 * f), low = 1 - smooth(m.knee - 0.05, m.knee + 0.06, y), rest = 1 - over;
    return [[B.hips, over], [B.front, rest * front * (1 - low)], [B.back, rest * (1 - front) * (1 - low)], [B.frontLow, rest * front * low], [B.backLow, rest * (1 - front) * low]] as Hold;
  };
  capeHold: Weigh = (p) => {
    const { m, T } = this, y = p[1] / T, on = smooth(m.shoulder - 0.1, m.shoulder - 0.01, y), low = 1 - smooth(m.knee, m.knee + 0.2, y);
    if (p[1] > this.y(0.84)) return this.trunkHold(p);
    return [[B.chest, on], [B.cape, (1 - on) * (1 - low)], [B.capeLow, (1 - on) * low]];
  };
  limbHold = (bones: readonly [number, number, number], above: number): Weigh => (p) => {
    const [a, b, c] = bones.map((k) => this.rest[k]), T = this.T, at = (q: V) => Math.hypot(...sub(p, q)) * (p[1] > q[1] ? 1 : -1);
    const top = smooth(-0.03 * T, 0.03 * T, p[1] - a[1]) * 0.75, mid = smooth(-0.022 * T, 0.022 * T, at(b)), end = smooth(-0.008 * T, 0.012 * T, at(c));
    return [[above, mid * top], [bones[0], mid * (1 - top)], [bones[1], (1 - mid) * end], [bones[2], (1 - mid) * (1 - end)]];
  };
  arm(k: 1 | -1) { const b = k > 0 ? ([B.armL, B.foreL, B.handL] as const) : ([B.armR, B.foreR, B.handR] as const), [s, e, w] = b.map((i) => this.rest[i]); return { s, e, w, hold: this.limbHold(b, B.chest), hand: b[2] }; }
  leg(k: 1 | -1) { const b = k > 0 ? ([B.thighL, B.shinL, B.footL] as const) : ([B.thighR, B.shinR, B.footR] as const), [h, n, a] = b.map((i) => this.rest[i]); return { h, n, a, hold: this.limbHold(b, B.hips), foot: b[2] }; }
  /** Half the thickness of a bare arm at a share of its length, from the shoulder to the wrist, in feet. */
  armAt(s: number): number { const g = 1 + ((this.build.girth ?? 1) - 1) * 0.6, k = this.woman ? 0.86 : this.child ? 0.86 : 1; return this.T * g * k * line(s, [[0, 0.033], [0.15, 0.032], [0.35, 0.029], [0.54, 0.0235], [0.64, 0.0245], [0.85, 0.0185], [1, 0.0155]]); }
  /** The same for a leg, from the hip to the ankle. */
  legAt(s: number): number { const g = 1 + ((this.build.girth ?? 1) - 1) * 0.8, k = this.woman ? 1.02 : this.child ? 0.88 : 1; return this.T * g * k * line(s, [[0, 0.052], [0.2, 0.047], [0.48, 0.033], [0.54, 0.031], [0.68, 0.034], [0.82, 0.027], [1, 0.0205]]); }
  /** Along an arm, which bends a little at the elbow even as modelled. */
  armPath(k: 1 | -1, from: number, to: number, n: number): V[] { const { s, e, w } = this.arm(k), cut = this.m.arm / (this.m.arm + this.m.fore); return steps(from, to, n).map((t) => (t < cut ? add(s, sub(e, s), t / cut) : add(e, sub(w, e), (t - cut) / (1 - cut)))); }
  legPath(k: 1 | -1, from: number, to: number, n: number): V[] { const { h, a } = this.leg(k); return steps(from, to, n).map((t) => add(h, sub(a, h), t)); }
}
export const steps = (a: number, b: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / (n || 1));
export type { Shape, Paint };
