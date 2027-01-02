// Sun, moons, flowers, swords and the rest of what the banners show, drawn for this map. Each in a square 10 by 10 unless it says so.
import { limb, moved, outline, ring, type P, type Q, type Shape } from './draw';

const LINE = 0.13, DARK = 0.3, TAU = Math.PI * 2;
const plain = (points: readonly Q[], tone = 1): Shape => ({ at: outline(points), tone, ink: LINE });
const rod = (spine: readonly (readonly [number, number, number])[], tone = 1): Shape => ({ at: limb(spine), tone, ink: LINE });
const fine = (spine: readonly (readonly [number, number, number])[], tone = 0.45): Shape => ({ at: limb(spine), tone, small: true });
const polar = (x: number, y: number, a: number, r: number): P => [x + r * Math.cos(a), y + r * Math.sin(a)];

/** A ray from a to b out from the middle: straight, or waving like a flame. */
const ray = (x: number, y: number, a: number, r0: number, r1: number, w: number, wavy: boolean): Shape => {
  const p = (r: number, s: number): Q => { const k = (r - r0) / (r1 - r0), [u, v] = polar(x, y, a, r), side = s * w * (1 - k) + (wavy ? 0.42 * Math.sin(k * 5.2) * w * 1.5 : 0); return [u - Math.sin(a) * side, v + Math.cos(a) * side]; };
  return { at: wavy ? outline([p(r0, -1), p(r0 + (r1 - r0) * 0.35, -1), p(r0 + (r1 - r0) * 0.7, -1), [...polar(x, y, a, r1), 1], p(r0 + (r1 - r0) * 0.7, 1), p(r0 + (r1 - r0) * 0.35, 1), p(r0, 1)]) : [p(r0, -1), polar(x, y, a, r1), p(r0, 1)].map(([u, v]): P => [u, v]), tone: wavy ? 0.9 : 1.08, ink: LINE };
};
/** Cairhien's sun, half risen: 20 wide and 10 high, its middle on the lower edge. */
export const RISING: readonly Shape[] = [
  ...Array.from({ length: 15 }, (_, i) => ray(10, 0, (i / 14) * Math.PI, 3.9, i % 2 ? 7.9 : 9.9, i % 2 ? 0.66 : 0.86, false)).map((f, i): Shape => ({ ...f, tone: i % 2 ? 0.95 : 1.08, at: f.at.map(([x, y]): P => [x, Math.max(0, y)]) })),
  { at: Array.from({ length: 17 }, (_, i) => polar(10, 0, (i / 16) * Math.PI, 4.1)), tone: 1.1, ink: LINE * 1.4 },
  { at: [...Array.from({ length: 13 }, (_, i) => polar(10, 0, (i / 12) * Math.PI, 3.3)), ...Array.from({ length: 13 }, (_, i) => polar(10, 0, Math.PI - (i / 12) * Math.PI, 3.05))], tone: 0.6, small: true },
];
/** The sun of the Children of the Light: whole, with rays that wave. */
export const SUNBURST: readonly Shape[] = [...Array.from({ length: 16 }, (_, i) => ray(5, 5, (i / 16) * TAU + 0.1, 2.0, i % 2 ? 4.1 : 5, i % 2 ? 0.34 : 0.46, i % 2 === 0)), { at: ring(5, 5, 2.25, 18), tone: 1.1, ink: LINE }];

/** A crescent moon, its horns up and to the right. */
const crescent = (): P[] => { // the part of a round that a smaller round beside it leaves, from point to point
  const R = 4.9, r = 3.95, d = 2.0, lean = 0.75, a = Math.acos((R * R + d * d - r * r) / (2 * R * d)), e = Math.PI - Math.acos((r * r + d * d - R * R) / (2 * r * d)), [x, y] = polar(5, 5, lean, d);
  return [...Array.from({ length: 21 }, (_, i) => polar(5, 5, lean + a + (i / 20) * (TAU - 2 * a), R)), ...Array.from({ length: 17 }, (_, i) => polar(x, y, lean + TAU - e - (i / 16) * (TAU - 2 * e), r)).slice(1, -1)];
};
export const MOON: readonly Shape[] = [{ at: crescent(), tone: 1, ink: LINE }];

/** The stone in the middle of an arch, which holds up all the others. */
export const KEYSTONE: readonly Shape[] = [{ at: [[2.9, 0.3], [7.1, 0.3], [9.3, 9.7], [0.7, 9.7]], tone: 0.72, ink: LINE }, { at: [[3.5, 1], [6.5, 1], [8.3, 9], [1.7, 9]], tone: 1.05 }];
/** A key that stands on its bit, its ring up. */
export const KEY: readonly Shape[] = [
  { at: outline([[5, 10, 1], [6.5, 9.4], [7.1, 8], [6.5, 6.6], [5.45, 6.05, 1], [4.55, 6.05, 1], [3.5, 6.6], [2.9, 8], [3.5, 9.4]]), tone: 1, ink: LINE }, { at: outline([[5, 9, 1], [5.8, 8.6], [6.05, 8], [5.8, 7.4], [5, 7, 1], [4.2, 7.4], [3.95, 8], [4.2, 8.6]]), tone: DARK },
  { at: [[4.55, 0], [5.45, 0], [5.45, 6.2], [4.55, 6.2]], tone: 1, ink: LINE }, { at: [[5.45, 0.3], [7.6, 0.3], [7.6, 1.3], [5.45, 1.3]], tone: 1, ink: LINE }, { at: [[5.45, 2], [7, 2], [7, 2.9], [5.45, 2.9]], tone: 1, ink: LINE },
];

/** The Flame of Tar Valon: a teardrop with its point up. */
export const FLAME: readonly Shape[] = [{ at: outline([[5, 10, 1], [6.4, 7.2], [7.9, 4.6], [7.9, 2.0], [6.5, 0.4], [5, 0], [3.5, 0.4], [2.1, 2.0], [2.1, 4.6], [3.6, 7.2]]), tone: 1.05, ink: LINE }];
/** A star with so many points, the first one up. */
export const star = (n: number, deep: number): readonly Shape[] => [
  { at: Array.from({ length: n * 2 }, (_, i) => polar(5, 5, Math.PI / 2 + (i / n) * Math.PI, i % 2 ? 5 * deep : 5)), tone: 1.05, ink: LINE * 1.6 },
  ...Array.from({ length: n }, (_, i): Shape => { const a = Math.PI / 2 + (i / n) * TAU; return { at: [[5, 5], polar(5, 5, a, 4.9), polar(5, 5, a + Math.PI / n, 4.9 * deep)], tone: 0.72, small: true }; }),
];
/** A rose as heralds draw it: five petals, five leaves that show between them, and a heart. */
export const ROSE: readonly Shape[] = [
  ...[0, 1, 2, 3, 4].map((i): Shape => { const a = Math.PI / 2 + Math.PI / 5 + (i / 5) * TAU; return { at: [polar(5, 5, a - 0.3, 2.5), polar(5, 5, a, 5), polar(5, 5, a + 0.3, 2.5)], tone: 0.5 }; }),
  ...[0, 1, 2, 3, 4].map((i): Shape => { const a = Math.PI / 2 + (i / 5) * TAU, q = (da: number, r: number): Q => polar(5, 5, a + da, r); return { at: outline([[5, 5], q(-0.62, 3.3), q(-0.42, 4.6), q(-0.1, 4.85), q(0, 4.5), q(0.1, 4.85), q(0.42, 4.6), q(0.62, 3.3)]), tone: 1, ink: LINE * 1.5 }; }),
  ...[0, 1, 2, 3, 4].map((i): Shape => { const a = Math.PI / 2 + Math.PI / 5 + (i / 5) * TAU, [x, y] = polar(5, 5, a, 1.5); return { at: ring(x, y, 1.0, 8), tone: 0.84, ink: LINE }; }),
  { at: ring(5, 5, 1.0, 9), tone: 0.5, ink: LINE },
];
/** Tarabon's tree: a thick bole, branches, and roots that spread as wide below. */
export const TREE: readonly Shape[] = [
  ...[1, -1].flatMap((s): Shape[] => { const x = (v: number) => 5 + s * v; return [
    rod([[x(0.2), 3.2, 1.3], [x(1.4), 2.2, 0.7], [x(3.0), 1.9, 0.42], [x(4.7), 1.1, 0.06]], 0.9), rod([[x(0.1), 3.0, 1.2], [x(0.8), 1.5, 0.6], [x(1.9), 0.9, 0.36], [x(2.9), 0.0, 0.05]], 0.9), fine([[x(1.4), 2.2, 0.3], [x(2.6), 1.3, 0.24], [x(3.7), 0.7, 0.03]], 0.9),
    rod([[x(0.1), 5.2, 1.0], [x(1.5), 6.4, 0.6], [x(3.7), 6.9, 0.3]], 0.9), rod([[x(0), 5.6, 1.0], [x(0.9), 7.3, 0.6], [x(2.4), 8.7, 0.3]], 0.9)]; }),
  rod([[5, 2.6, 1.9], [5, 4.2, 1.35], [5, 5.6, 1.5], [5, 8.6, 0.5]]),
  ...([[1.2, 6.5, 1.1], [8.8, 6.5, 1.1], [2.0, 7.9, 1.15], [8.0, 7.9, 1.15], [3.5, 9.0, 1.05], [6.5, 9.0, 1.05], [5, 9.3, 1.1], [3.3, 7.1, 0.85], [6.7, 7.1, 0.85], [5, 7.6, 0.9]] as const).map(([x, y, r], i): Shape => ({ at: outline(Array.from({ length: 10 }, (_, k): Q => polar(x, y, (k / 10) * TAU + i, r * (k % 2 ? 0.84 : 1.05)))), tone: [1.1, 0.95, 1.02][i % 3], ink: LINE })),
  fine([[4.75, 3.0, 0.05], [4.8, 4.4, 0.14], [4.7, 5.6, 0.04]]), fine([[5.3, 2.9, 0.05], [5.25, 4.0, 0.14], [5.35, 5.2, 0.04]]),
];
/** A sword upright, point up, 10 high. `from` is where the blade leaves the guard. */
export const SWORD: readonly Shape[] = [
  { at: [[4.55, 2.5], [5.45, 2.5], [5.35, 8.9], [5, 10], [4.65, 8.9]], tone: 1.05, ink: LINE }, fine([[5, 2.6, 0.16], [5, 8.4, 0.08]], 0.55),
  { at: [[4.72, 0.8], [5.28, 0.8], [5.28, 2.2], [4.72, 2.2]], tone: 0.6, ink: LINE }, { at: [[3.1, 2.1], [6.9, 2.1], [6.9, 2.7], [3.1, 2.7]], tone: 0.95, ink: LINE }, { at: ring(5, 0.45, 0.5, 9), tone: 1, ink: LINE },
];
/** An open hand, fingers up: Far Madding's. */
export const HAND: readonly Shape[] = [
  rod([[6.9, 3.5, 1.5], [8.3, 4.9, 1.15], [8.9, 6.2, 0.95]]), ...([[3.1, 7.9, 2.6], [4.4, 9.1, 3.9], [5.75, 9.4, 5.2], [7.0, 8.7, 6.4]] as const).map(([x, y, foot]) => rod([[foot, 4.2, 1.2], [(x + foot) / 2, (y + 4.2) / 2, 1.18], [x, y, 1.0]])).reverse(),
  plain([[2.4, 4.6], [4.5, 5.2], [6.9, 4.9], [7.4, 3.0], [6.4, 1.2], [6.2, 0.1, 1], [3.2, 0.1, 1], [3.0, 1.4], [2.2, 3.0]], 1), fine([[3.0, 3.9, 0.05], [4.6, 3.3, 0.16], [6.6, 3.8, 0.05]]), fine([[3.3, 2.6, 0.05], [4.7, 2.5, 0.16], [5.8, 3.0, 0.05]]), fine([[3.1, 0.9, 0.16], [6.3, 0.9, 0.16]]),
];
/** Arad Doman's: a hand that grips a sword by its blade, the point down. */
export const SWORD_AND_HAND: readonly Shape[] = [
  ...moved(SWORD, 1, 10, 10, Math.PI),
  // the fist comes in from the right, its back to us
  rod([[10, 3.7, 2.2], [8.2, 4.2, 1.9], [6.6, 4.6, 2.1]], 0.92), plain([[7.4, 6.1], [6.2, 6.5], [4.9, 6.3], [4.2, 5.4], [4.2, 4.0], [5.0, 3.2], [6.4, 3.0], [7.5, 3.5]], 1.02),
  ...[6.05, 5.25, 4.45, 3.65].map((y, i) => rod([[6.3, y, 0.8], [4.9, y + 0.1, 0.84], [3.75 + 0.1 * Math.abs(i - 1), y, 0.72]], 1.1)), rod([[7.0, 6.1, 0.95], [5.8, 6.95, 0.85], [4.5, 7.05, 0.72]], 1),
  { at: [[9.0, 2.5], [9.8, 2.3], [10.2, 5.0], [9.5, 5.3]], tone: 0.62, ink: LINE },
];
/** A bolt of lightning through (x, 0): a band of one width that turns sharp corners, with a point at each end. One off the middle leans outward, and ends in the hand: with three points below as well as above, the whole thing looked like an insect. */
const thunder = (x: number, k: number): Shape => {
  const line: readonly P[] = [[0.55, 5.2], [-0.4, 3.2], [0.5, 2.9], [-0.1, 1.2], ...(x ? [[0, -0.9]] as const : [[0.1, -1.2], [-0.5, -2.5], [0.45, -2.8], [-0.45, -4.9]] as const)], n = line.length;
  const edge = (side: number) => line.map((b, i): P => {
    if (i === 0 || i === n - 1) return b;
    const way = ([p, q]: P, [u, v]: P): P => { const l = Math.hypot(u - p, v - q); return [(q - v) / l, (u - p) / l]; }, [a0, a1] = way(line[i - 1], b), [b0, b1] = way(b, line[i + 1]), m = (side * 0.28) / (1 + a0 * b0 + a1 * b1);
    return [b[0] + (a0 + b0) * m, b[1] + (a1 + b1) * m];
  });
  return { at: [...edge(1), ...edge(-1).reverse().slice(1, -1)].map(([u, v]): P => [x * (1 + 0.4 * Math.max(0, v)) + u * k, v * k]), tone: 1.3, ink: 0.08 };
};
/** The mailed fist on the doors of Taim's palace, with three bolts of lightning in its grip. In feet, 4.7 wide and 9.4 high, its middle at x = 0 and its arm coming in from the right. */
export const FIST_AND_LIGHTNING: readonly Shape[] = moved([
  plain([[1.3, 0.9], [0.5, 1.35], [-0.8, 1.35], [-1.0, 0], [-0.8, -1.35], [0.5, -1.35], [1.3, -0.9]], 0.55),
  thunder(-0.58, 0.92), thunder(0.58, 0.92), thunder(0, 1),
  // the arm: the plates of the wrist, and a cuff that flares
  { at: [[1.1, -0.8], [2.35, -1.2], [2.35, 1.2], [1.1, 0.8]], tone: 0.75, ink: 0.09 }, { at: [[1.55, -1.0], [1.8, -1.08], [1.8, 1.08], [1.55, 1.0]], tone: 1, ink: 0.06 }, { at: [[2.2, -1.35], [2.65, -1.45], [2.65, 1.45], [2.2, 1.35]], tone: 1.1, ink: 0.09 },
  // four fingers over the bolts, each of three plates
  ...[1.02, 0.34, -0.34, -1.0].flatMap((y, i): Shape[] => { const x = -1.2 + 0.08 * Math.abs(i - 1); return [rod([[0.95, y, 0.56], [-0.1, y + 0.03, 0.6], [x, y, 0.52]], 0.95), ...[-0.55, 0.25].map((u): Shape => ({ at: [[u - 0.05, y - 0.27], [u + 0.05, y - 0.27], [u + 0.05, y + 0.29], [u - 0.05, y + 0.29]], tone: 0.4, small: true }))]; }),
], 0.97, -0.86, 4.54, -0.22);
/** A fist shaken in the air, its fingers towards us and its thumb across them. The sleeve is another dye. */
export const RAISED_FIST: readonly Shape[] = [
  plain([[3.2, 0], [6.8, 0], [7.0, 2.2], [8.6, 4.0], [8.8, 7.0], [7.6, 8.4], [2.4, 8.4], [1.2, 7.0], [1.3, 4.0], [2.9, 2.2]], 0.85),
  ...[2.3, 4.1, 5.9, 7.7].map((x, i) => rod([[x, 4.6, 1.5], [x, 6.6, 1.7], [x, 8.6 - 0.25 * Math.abs(i - 1.4), 1.5]], 1.05)),
  rod([[8.9, 4.6, 1.5], [7.4, 3.7, 1.7], [4.6, 4.1, 1.5]], 1.15),
];
/** House Mitsobar's: a sword across an anchor. */
export const ANCHOR_AND_SWORD: readonly Shape[] = [
  ...[0, Math.PI].map((a): Shape => ({ at: [...Array.from({ length: 8 }, (_, i) => polar(5, 9.1, a + (i / 7) * Math.PI, 1)), ...Array.from({ length: 8 }, (_, i) => polar(5, 9.1, a + Math.PI - (i / 7) * Math.PI, 0.5))], tone: 1 })),
  { at: [...Array.from({ length: 11 }, (_, i) => polar(5, 4.6, Math.PI + 0.25 + (i / 10) * (Math.PI - 0.5), 4.6)), ...Array.from({ length: 11 }, (_, i) => polar(5, 5.3, TAU - 0.35 - (i / 10) * (Math.PI - 0.7), 3.9))], tone: 1, ink: LINE },
  ...[1, -1].map((s): Shape => ({ at: [[5 + s * 5.0, 5.3], [5 + s * 5.0, 3.0], [5 + s * 3.1, 4.1]], tone: 1, ink: LINE })), { at: [[4.5, 0.6], [5.5, 0.6], [5.4, 8.4], [4.6, 8.4]], tone: 1, ink: LINE }, { at: [[2.7, 6.9], [7.3, 6.9], [7.3, 7.7], [2.7, 7.7]], tone: 1, ink: LINE },
  ...moved(SWORD, 1.05, 5, 5, 0.85).map((f) => ({ ...f, at: f.at.map(([x, y]): P => [x - 1.05 * 5 * (Math.cos(0.85) - Math.sin(0.85)), y - 1.05 * 5 * (Math.sin(0.85) + Math.cos(0.85))]), tone: f.tone * 1.5 })),
];
/** Amadicia's: the jagged leaf of a thistle. */
export const THISTLE: readonly Shape[] = [
  { at: [[4.75, -0.3], [5.25, -0.3], [5.5, 1.1], [8.3, 0.7], [7.0, 2.3], [9.8, 3.1], [7.4, 4.2], [9.7, 5.8], [7.1, 6.0], [8.2, 8.0], [6.2, 7.5], [5, 10.2], [3.8, 7.5], [1.8, 8.0], [2.9, 6.0], [0.3, 5.8], [2.6, 4.2], [0.2, 3.1], [3.0, 2.3], [1.7, 0.7], [4.5, 1.1]], tone: 1, ink: LINE * 1.3 },
  fine([[5, 0, 0.3], [5, 9, 0.08]], 0.5), ...[1, -1].flatMap((s) => ([[1.6, 7.3, 1.5], [3.1, 8.9, 3.3], [4.7, 8.8, 5.7], [6.3, 7.6, 7.5]] as const).map(([y, x, v]) => fine([[5, y, 0.18], [5 + s * (x - 5), v, 0.05]], 0.5))),
];
/** Perrin's: the head of a wolf, snarling. */
export const WOLF: readonly Shape[] = [
  plain([[3.9, 9.0], [5.0, 9.6], [6.2, 9.9, 1], [6.5, 8.6], [8.0, 8.3, 1], [7.9, 6.9], [9.3, 6.0, 1], [8.7, 4.7], [9.9, 3.3, 1], [8.7, 2.6], [9.0, 0.9, 1], [7.4, 1.5], [6.4, 0.1, 1], [5.6, 1.7], [4.2, 0.9, 1], [4.3, 2.7], [4.3, 4.0], [3.4, 6.0]], 0.82),
  { at: [[5.0, 8.3], [5.5, 10.2], [6.5, 7.9]], tone: 1, ink: LINE }, { at: [[3.9, 8.3], [3.9, 10.0], [5.1, 8.5]], tone: 1, ink: LINE },
  plain([[6.4, 8.0], [5.0, 8.7], [3.7, 8.2], [2.7, 7.0], [0.9, 6.5], [0.3, 6.1], [0.5, 5.5], [1.5, 5.3], [3.1, 5.2, 1], [1.7, 4.5], [1.0, 4.3, 1], [1.5, 3.8], [3.0, 3.6], [4.6, 3.8], [5.9, 4.9], [6.7, 6.5]], 1.08),
  { at: outline([[1.2, 5.3], [3.6, 5.3, 1], [2.6, 4.7], [1.4, 4.5]]), tone: DARK }, { at: [[1.1, 5.4], [1.6, 5.35], [1.4, 4.7]], tone: 5 }, { at: [[2.1, 5.3], [2.5, 5.3], [2.35, 4.85]], tone: 5 },
  { at: outline([[3.1, 7.2, 1], [3.7, 7.35], [4.1, 7.0, 1], [3.6, 6.9]]), tone: 5 }, { at: ring(0.55, 6.1, 0.35, 7), tone: DARK }, fine([[4.9, 4.2, 0.05], [5.6, 5.4, 0.2], [5.3, 6.6, 0.05]], 0.5),
];
/** Half of the ancient sign of the Aes Sedai: the black half, with its point to the left and its bulge below. 10 across. */
export const FANG: readonly Shape[] = [{ at: [...Array.from({ length: 21 }, (_, i) => polar(5, 5, Math.PI / 2 + (i / 20) * Math.PI, 5)), ...Array.from({ length: 11 }, (_, i) => polar(5, 2.5, -Math.PI / 2 + (i / 10) * Math.PI, 2.5)).slice(1), ...Array.from({ length: 11 }, (_, i) => polar(5, 7.5, -Math.PI / 2 - (i / 10) * Math.PI, 2.5)).slice(1, -1)], tone: 1 }];

// ---------- The Dragon: 26 long and 10 high ----------
const spine = [[24.9, 7.9, 0.1], [23.4, 6.4, 0.55], [21.3, 4.3, 0.95], [18.6, 4.6, 1.45], [16.0, 6.6, 1.75], [13.2, 6.7, 1.85], [10.6, 4.5, 1.85], [8.0, 4.4, 1.7], [5.9, 6.3, 1.45], [4.4, 7.2, 1.2]] as const;
const toes = (x: number, y: number): Shape[] => [-0.9, -0.45, 0, 0.45, 0.9].map((k) => rod([[x, y, 0.34], [x - 0.75 * Math.cos(k), y - 0.55 + 0.75 * Math.sin(k), 0.28], [x - 1.45 * Math.cos(k) + 0.1, y - 0.85 + 1.35 * Math.sin(k), 0.02]], 1.1));
const FEET = [[7.6, 1.5], [10.9, 1.3], [16.4, 1.6], [20.0, 1.3]] as const;
/** Its gold: mane, belly, claws and eyes, under and over the red. */
export const DRAGON_GOLD_UNDER: readonly Shape[] = [
  ...FEET.flatMap(([x, y]) => toes(x, y)),
  plain([[4.0, 9.0], [5.2, 9.9, 1], [5.5, 8.9], [7.0, 9.3, 1], [6.7, 8.1], [8.3, 7.7, 1], [7.2, 7.0], [8.3, 5.9, 1], [6.9, 6.0], [6.8, 4.7, 1], [5.6, 5.6], [4.6, 4.5, 1], [4.4, 5.7], [3.6, 6.8]], 1),
];
export const DRAGON_RED: readonly Shape[] = [
  ...([[9.0, 4.0, 8.6, 2.5], [11.9, 4.9, 12.0, 2.4], [17.6, 5.0, 17.5, 2.9], [20.6, 4.0, 21.2, 2.4]] as const).map(([x, y, u, v], i) => rod([[x, y, 1.1], [u, v, 0.7], [FEET[i][0], FEET[i][1], 0.5]], 0.82)),
  rod(spine), plain([[4.9, 7.9], [3.9, 8.7], [2.9, 8.3], [1.7, 8.2], [0.6, 7.9], [0.4, 7.2], [1.5, 6.9], [2.8, 6.9, 1], [1.5, 6.3], [1.4, 5.8], [2.6, 5.7], [4.0, 6.1], [5.0, 7.0]], 1.1),
];
export const DRAGON_GOLD_OVER: readonly Shape[] = [
  ...Array.from({ length: 19 }, (_, i): Shape => { // rows of scales along its back
    const t = 0.9 + (i / 18) * 7.6, k = Math.floor(t), f = t - k, a = spine[k], b = spine[Math.min(k + 1, 9)], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, w = a[2] + (b[2] - a[2]) * f, u = b[0] - a[0], v = b[1] - a[1], l = Math.hypot(u, v), n = (s: number, d: number): P => [x + (u / l) * d - (v / l) * s * w * 0.3, y + (v / l) * d + (u / l) * s * w * 0.3];
    return { at: [n(1, 0.1), n(0, 0.42), n(-1, 0.1), n(0, -0.16)], tone: 0.95 }; }),
  { at: ring(3.2, 7.75, 0.34, 8), tone: 1.3, ink: 0.1 }, rod([[1.2, 8.1, 0.2], [0.3, 9.0, 0.14], [0.9, 9.8, 0.02]]), rod([[3.9, 8.5, 0.4], [4.6, 9.4, 0.26], [5.7, 10, 0.02]], 1.1),
];
/** A spread wing that grows to the left from (0, 0), five long feathers, about 4.5 wide. */
const wing = (x: number, y: number, s: 1 | -1): Shape[] => [0, 1, 2, 3, 4].map((i): Shape => plain([[x, y + 0.5 - i * 0.28, 1], [x - s * (1.7 - i * 0.12), y + 2.0 - i * 0.62], [x - s * (4.5 - i * 0.62), y + 2.9 - i * 1.0, 1], [x - s * (2.5 - i * 0.3), y + 0.7 - i * 0.66]], 0.8 + i * 0.06));
/** A war hammer that flies: a wing on each side of its head. */
export const WINGED_HAMMER: readonly Shape[] = [...wing(4.3, 6.2, 1), ...wing(5.7, 6.2, -1), { at: [[4.6, 0], [5.4, 0], [5.4, 6], [4.6, 6]], tone: 0.72, ink: LINE }, { at: [[3.2, 5.7], [6.8, 5.7], [7.1, 6.1], [7.1, 7.9], [6.8, 8.3], [3.2, 8.3], [2.9, 7.9], [2.9, 6.1]], tone: 1.08, ink: LINE }, fine([[3.6, 6, 0.1], [3.6, 8, 0.1]]), fine([[6.4, 6, 0.1], [6.4, 8, 0.1]])];
/** An open hand with a wing on each side. */
export const WINGED_HAND: readonly Shape[] = [...wing(4, 3.4, 1), ...wing(6, 3.4, -1), ...moved(HAND, 0.62, 1.9, 1.6)];
