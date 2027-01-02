// The birds on the banners, drawn for this map. As beasts.ts: each in a square 10 by 10, facing left, with every great feather apart from the next.
import { limb, outline, ring, type P, type Q, type Shape } from './draw';

const LINE = 0.13, DARK = 0.25;
const plain = (points: readonly Q[], tone = 1): Shape => ({ at: outline(points), tone, ink: LINE });
const long = (spine: readonly (readonly [number, number, number])[], tone = 1): Shape => ({ at: limb(spine), tone, ink: LINE });
/** A row of feathers that fan out from a to b, each with its tip at one of the points. */
const feathers = (a: P, b: P, tips: readonly P[], wide: number, tone: readonly [number, number] = [0.9, 1.08]): Shape[] => tips.map(([x, y], i): Shape => {
  const t = tips.length < 2 ? 0.5 : i / (tips.length - 1), r: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], m: P = [r[0] + (x - r[0]) * 0.72, r[1] + (y - r[1]) * 0.72];
  return long([[r[0], r[1], wide], [m[0], m[1], wide * 0.95], [x, y, 0.06]], tone[i % 2]);
});
const mirrored = (d: readonly Shape[], axis: number): Shape[] => d.map((f) => ({ ...f, at: f.at.map(([x, y]): P => [2 * axis - x, y]) }));
/** Lightning: a bolt from a to b with a jag in it. */
const bolt = ([ax, ay]: P, [bx, by]: P, w = 0.34): Shape => {
  const u = bx - ax, v = by - ay, l = Math.hypot(u, v), nx = -v / l, ny = u / l, p = (t: number, s: number): P => [ax + u * t + nx * s * w, ay + v * t + ny * s * w];
  return { at: [p(0, 0), p(0.38, 1.5), p(0.36, 0.45), p(0.72, 1.6), p(0.68, 0.5), p(1, 0), p(0.62, -0.95), p(0.66, 0.1), p(0.3, -0.95), p(0.33, 0)], tone: 1.18, ink: LINE };
};
const head = (x: number, y: number, tone = 1): Shape[] => [
  plain([[x + 1.0, y - 1.1], [x + 0.95, y + 0.2], [x + 0.3, y + 0.85], [x - 0.45, y + 0.6], [x - 1.0, y + 0.35], [x - 1.45, y - 0.35], [x - 1.3, y - 0.65, 1], [x - 0.95, y - 0.3], [x - 0.5, y - 0.3], [x - 0.35, y - 1.1]], tone),
  { at: ring(x - 0.25, y + 0.2, 0.17, 6), tone: DARK, small: true }, { at: limb([[x - 0.6, y + 0.5, 0.02], [x - 0.68, y, 0.13], [x - 0.5, y - 0.35, 0.02]]), tone: DARK, small: true },
];
/** The right wing of a bird seen from in front, raised: its feathers, then its arm over their roots. */
const wing = (tone = 1): Shape[] => [
  ...feathers([6.0, 5.2], [8.5, 7.7], [[6.6, 2.4], [7.6, 2.7], [8.6, 3.3], [9.4, 4.3], [9.9, 5.6], [10.1, 7.1], [9.9, 8.5], [9.3, 9.7]], 0.92, [0.84 * tone, tone]),
  ...feathers([5.9, 6.0], [8.2, 8.1], [[6.5, 4.3], [7.4, 4.6], [8.2, 5.5], [8.7, 6.6], [8.8, 7.8]], 0.85, [1.02 * tone, 0.88 * tone]),
  plain([[5.6, 7.0], [6.6, 7.5], [7.6, 8.9], [8.4, 9.5], [8.9, 9.0], [8.6, 7.9], [7.6, 6.9], [6.6, 5.9], [5.6, 5.4]], 1.05 * tone),
];
const tail: Shape[] = feathers([4.5, 3.4], [5.5, 3.4], [[3.3, 0.5], [4.15, 0.05], [5, -0.1], [5.85, 0.05], [6.7, 0.5]], 0.85);
const breast = (tone = 1): Shape[] => [
  plain([[5, 7.9], [6.1, 6.8], [6.2, 5.2], [5.6, 3.5], [5, 2.8], [4.4, 3.5], [3.8, 5.2], [3.9, 6.8]], tone),
  ...([[4.6, 6.3], [5.4, 6.3], [5, 5.6], [4.5, 4.9], [5.5, 4.9], [5, 4.2]] as const).map(([x, y]): Shape => ({ at: limb([[x - 0.32, y + 0.12, 0.03], [x, y - 0.16, 0.14], [x + 0.32, y + 0.12, 0.03]]), tone: 0.5, small: true })),
];
const talon = (s: number, y = 0): Shape[] => { const x = (v: number) => 5 + s * v; return [long([[x(0.6), 4.0, 1.1], [x(1.3), 3.1 + y / 2, 0.8], [x(1.7), 2.2 + y, 0.32]], 0.92), ...[-0.5, 0, 0.5].map((k) => long([[x(1.7), 2.3 + y, 0.24], [x(1.7 + k), 1.9 + y, 0.22], [x(1.7 + k * 1.5), 1.45 + y, 0.02]], 0.75))]; };

/** The hawk of the Seanchan: from in front, its wings up, three bolts of lightning in its claws. */
export const HAWK_LIGHTNING: readonly Shape[] = [...tail, ...wing(), ...mirrored(wing(), 5), ...breast(), bolt([0.4, 2.2], [4.9, 1.15]), bolt([9.6, 2.2], [5.1, 1.15]), bolt([2.2, 0.1], [7.8, 2.5]), ...talon(-1), ...talon(1), ...head(5.1, 8.9)];

/** Manetheren's eagle in flight: from in front, its wings spread wide, its claws empty. */
export const EAGLE: readonly Shape[] = [...tail, ...wing(), ...mirrored(wing(), 5), ...breast(), ...talon(-1, 0.2), ...talon(1, 0.2), ...head(5.1, 8.9)];

/** Mayene's hawk on the wing, from the side: both wings up, its body level. 10 wide and 8.4 high. */
export const HAWK: readonly Shape[] = [
  ...feathers([7.2, 3.4], [7.3, 2.8], [[10.1, 3.4], [10.2, 2.5], [9.9, 1.6]], 0.7),
  ...feathers([3.9, 4.0], [3.4, 6.6], [[5.2, 6.4], [4.6, 7.2], [3.9, 8.1], [3.0, 8.9], [2.0, 9.4], [1.0, 9.3]], 0.75, [0.62, 0.74]), long([[4.1, 3.7, 1.1], [3.3, 5.3, 0.95], [2.4, 7.0, 0.6]], 0.7),
  plain([[2.1, 4.2], [3.4, 4.5], [5.2, 4.2], [7.0, 3.7], [7.9, 3.1], [6.8, 2.4], [5.0, 2.0], [3.3, 2.1], [2.0, 2.9]]),
  long([[5.6, 2.5, 0.9], [6.2, 1.5, 0.5], [6.9, 1.2, 0.26]], 0.9), ...[0.5, 0, -0.5].map((k) => long([[6.9, 1.2, 0.2], [7.3, 1.1 + k * 0.5, 0.2], [7.7, 0.7 + k * 0.9, 0.02]], 0.75)),
  ...feathers([5.2, 3.4], [6.3, 6.4], [[8.6, 3.9], [9.3, 4.8], [9.8, 5.9], [9.9, 7.1], [9.7, 8.3], [9.1, 9.3], [8.2, 9.9]], 0.95, [0.86, 1]),
  ...feathers([4.9, 3.8], [6.2, 6.5], [[7.1, 4.3], [7.9, 5.3], [8.3, 6.5], [8.1, 7.8]], 0.85, [1.02, 0.9]),
  plain([[3.9, 3.9], [5.0, 5.7], [6.3, 7.6], [7.4, 8.9], [7.7, 8.1], [7.2, 6.5], [6.3, 4.7], [5.3, 3.1], [4.3, 3.0]], 1.06),
  ...head(1.6, 3.7).map((f) => ({ ...f, at: f.at.map(([x, y]): P => { const c = Math.cos(0.9), s = Math.sin(0.9), u = x - 1.8, v = y - 3.6; return [1.8 + u * c - v * s, 3.6 + u * s * 0.55 + v * c * 1.1]; }) })),
];

/** Shienar's hawk, stooping: head down and to the left, wings half shut behind it, claws out. */
export const STOOP: readonly Shape[] = [
  ...feathers([6.3, 6.3], [6.9, 5.7], [[8.6, 9.7], [9.4, 9.2], [9.9, 8.4]], 0.8, [0.8, 1]),
  ...feathers([4.0, 5.3], [3.1, 4.5], [[6.1, 9.7], [5.1, 9.9], [4.0, 9.7], [2.9, 9.2], [1.9, 8.3]], 0.95, [0.66, 0.85]), plain([[4.9, 5.2], [3.9, 6.7], [2.6, 7.6], [1.6, 7.7], [1.5, 6.6], [2.3, 5.2], [3.3, 4.0]], 0.8),
  plain([[2.4, 3.7], [3.6, 5.1], [5.2, 6.2], [6.9, 6.7], [7.3, 6.0], [6.4, 4.5], [5.0, 3.2], [3.5, 2.4]]),
  long([[5.1, 4.4, 1.2], [4.9, 2.9, 0.75], [4.0, 2.0, 0.34]], 0.9), ...[-0.5, 0, 0.5].map((k) => long([[4.1, 2.05, 0.26], [3.7 + k * 0.5, 1.5 - k * 0.1, 0.24], [3.2 + k * 1.1, 0.9 - k * 0.1, 0.02]], 0.8)),
  ...feathers([5.0, 4.5], [4.2, 3.2], [[10.1, 6.9], [10.1, 5.7], [9.9, 4.5], [9.3, 3.3], [8.3, 2.3]], 0.95, [0.84, 1]), plain([[4.6, 4.8], [6.0, 4.9], [7.3, 4.3], [7.6, 3.4], [6.9, 2.7], [5.4, 2.6], [3.9, 3.0]], 1.1),
  plain([[3.9, 3.9], [2.9, 4.1], [2.0, 3.6], [1.3, 2.8], [0.75, 2.0], [0.85, 1.1], [1.2, 0.95, 1], [1.45, 1.55], [2.1, 1.8], [3.0, 2.3], [3.9, 2.9]], 1.1),
  { at: ring(1.95, 2.85, 0.19, 6), tone: 3, small: true }, { at: limb([[1.15, 2.45, 0.03], [1.55, 2.1, 0.14], [1.95, 1.8, 0.03]]), tone: 3, small: true },
];

/** Malkier's crane on the wing: its neck stretched out before it, its legs behind. 10 wide and 9 high. */
export const CRANE: readonly Shape[] = [
  long([[6.6, 4.4, 0.5], [8.4, 3.9, 0.24], [10, 3.5, 0.2]], 0.7), long([[6.6, 4.2, 0.5], [8.2, 3.5, 0.24], [9.7, 2.9, 0.2]], 0.8),
  ...feathers([4.4, 4.5], [4.0, 6.9], [[6.2, 6.6], [5.9, 7.7], [5.3, 8.7], [4.4, 9.4], [3.3, 9.7]], 0.7, [0.6, 0.72]), long([[4.6, 4.3, 1.0], [4.1, 5.9, 0.85], [3.6, 7.6, 0.6]], 0.68),
  ...feathers([6.3, 4.6], [6.5, 4.2], [[8.0, 5.0], [8.1, 4.4]], 0.6),
  plain([[2.7, 5.2], [3.8, 5.2], [5.2, 5.1], [6.6, 4.7], [6.9, 4.3], [5.8, 3.8], [4.4, 3.7], [3.3, 4.2]]),
  long([[3.6, 4.7, 0.95], [2.5, 5.0, 0.48], [1.5, 5.9, 0.34], [0.9, 5.9, 0.36]]), { at: [[1.0, 6.05], [-0.2, 5.55], [0.95, 5.62]], tone: 0.7, ink: LINE }, plain([[1.5, 6.25], [0.9, 6.3], [0.6, 5.95], [0.8, 5.6], [1.4, 5.7]]), { at: ring(0.95, 6.0, 0.1, 5), tone: DARK, small: true },
  ...feathers([5.2, 4.7], [6.3, 1.7], [[7.9, 2.9], [8.1, 1.9], [7.9, 0.9], [7.3, 0.1], [6.4, -0.2]], 0.75, [0.84, 1]), plain([[4.0, 4.7], [5.3, 4.9], [6.3, 3.7], [6.9, 1.9], [6.5, 0.9], [5.7, 1.5], [4.9, 2.9], [3.9, 3.9]], 1.06),
];
