// What stands in the rooms of the Royal Palace and nowhere else: see palace-rooms.ts.
import { bare } from '../furniture/fine-parts';
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2, one = (size: Form['size'], draw: (m: Model) => void, stretch: Form['stretch'] = 1.5): Form => ({ size, stretch, fine: draw, plain: draw });
/** Half of the great doors, 6.3 by 9.2: sunk panels in a frame, alike on both sides. */
const gilded = (m: Model) => {
  m.at(0.92).box(-3.15, 0, -0.14, 3.15, 9.2, 0.14);
  for (const s of [1, -1]) for (const [x0, x1] of [[-2.8, -0.2], [0.2, 2.8]]) for (const [y0, y1] of [[0.4, 2.8], [3.2, 5.8], [6.2, 8.8]]) {
    const z = s * 0.15, face = (t: number, a: number, b: number, c: number, d: number, at: number) => { const p: V[] = [[a, b, at], [c, b, at], [c, d, at], [a, d, at]]; if (s < 0) p.reverse(); m.at(t).quad(p[0], p[1], p[2], p[3]); };
    face(0.6, x0, y0, x1, y1, z); face(1.12, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, z + s * 0.03);
  }
};
/** The great doors as they look from outside, both leaves and the arch over them, in planes that lie one over the other. */
const flatDoors = (n: number) => (m: Model) => {
  const top = (x: number) => 8.05 + Math.sqrt(Math.max(0, 5.4 ** 2 - x * x)), flat = (t: number, x0: number, y0: number, x1: number, y1: number, z: number) => m.at(t).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
  for (let i = 0; i < n; i++) { const a = -5.4 + (i * 10.8) / n, b = a + 10.8 / n; m.at(0.92).quad([a, 0.08, 0.05], [b, 0.08, 0.05], [b, top(b), 0.05], [a, top(a), 0.05]); }
  flat(0.5, -5.3, 7.85, 5.3, 8.1, 0.07); flat(0.45, -0.05, 0.08, 0.05, 7.9, 0.07);
  for (const a of [-5.1, 0.2]) for (const [x0, x1] of [[a + 0.15, a + 2.35], [a + 2.6, a + 4.8]]) for (const [y0, y1] of [[0.4, 2.5], [2.85, 5], [5.35, 7.5]]) { flat(0.6, x0, y0, x1, y1, 0.07); flat(1.12, x0 + 0.22, y0 + 0.22, x1 - 0.22, y1 - 0.22, 0.085); }
};
/** One Dragon as a thick cord that tapers: through `line`, `r` at its thickest, with a mane of points. */
function dragon(m: Model, line: readonly V[], r: number, scales: boolean) {
  const n = line.length - 1, at = (i: number, a: number, k: number): V => { const p = line[Math.min(n, Math.max(0, i))], q = line[Math.min(n, i + 1)], o = line[Math.max(0, i - 1)], d: V = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...d) || 1, [dx, dy, dz] = [d[0] / l, d[1] / l, d[2] / l];
    const side: V = Math.abs(dy) > 0.9 ? [1, 0, 0] : [-dz / Math.hypot(dx, dz), 0, dx / Math.hypot(dx, dz)], up: V = [dy * side[2] - dz * side[1], dz * side[0] - dx * side[2], dx * side[1] - dy * side[0]], w = r * k * Math.min(1, 0.25 + 1.6 * (i / n)) * (i >= n - 1 ? 1.35 : 1);
    return [p[0] + w * (Math.cos(a) * side[0] + Math.sin(a) * up[0]), p[1] + w * (Math.cos(a) * side[1] + Math.sin(a) * up[1]), p[2] + w * (Math.cos(a) * side[2] + Math.sin(a) * up[2])]; };
  const S = 7; for (let i = 0; i < n; i++) for (let k = 0; k < S; k++) { const a = (k / S) * TAU, b = ((k + 1) / S) * TAU; if (scales && (i + k) % 3 === 0) continue; m.at(0.9 + 0.2 * ((i + k) % 2)).quad(at(i, a, 1), at(i, b, 1), at(i + 1, b, 1), at(i + 1, a, 1)); }
  m.at(1); for (let k = 0; k < S; k++) m.tri(line[n].map((v, j) => v + (line[n][j] - line[n - 1][j]) * 0.8) as unknown as V, at(n, ((k + 1) / S) * TAU, 1), at(n, (k / S) * TAU, 1));
}
/** Where the Dragons of Rand's throne climb: up both sides from the feet, over the arms, and round each other to the top of its back. */
const climb = (s: number): V[] => Array.from({ length: 40 }, (_, i): V => { const t = i / 39; if (t < 0.45) { const u = t / 0.45; return [s * (3.1 - 0.5 * u), 0.5 + 3.9 * u + 0.25 * Math.sin(u * 9), 2.6 - 4.2 * u + 0.5 * Math.sin(u * 12)]; } const u = (t - 0.45) / 0.55; return [s * (2.6 * Math.cos(u * 4.1) * (1 - 0.25 * u) + (u > 0.8 ? (u - 0.8) * 5 : 0)), 4.4 + 6.2 * u, -1.6 + 0.35 * s * Math.sin(u * 8)]; });
const coil = (s: number): V[] => Array.from({ length: 26 }, (_, i): V => { const t = i / 25; return [s * (3 * Math.cos(t * 2.6)), 0.35 + 1.1 * t, 2.9 - 1.2 * t + 0.4 * Math.sin(t * 7)]; });
const throne = (m: Model) => {
  m.at(0.95).box(-2.5, 0, -1.9, 2.5, 2.1, 2.2, 'b').at(1.05).box(-2.7, 2.1, -1.9, 2.7, 2.5, 2.4).at(0.9).box(-2.3, 2.5, -2, 2.3, 9, -1.5).at(1.05).box(-2.6, 9, -2.1, 2.6, 9.5, -1.4);
  for (const s of [-1, 1]) { m.at(1).box(s * 2.45 - 0.25, 2.5, -1.6, s * 2.45 + 0.25, 4.1, 2); dragon(m, climb(s), 0.6, false); }
};
const bird = (m: Model, x: number, y: number, s: number, t: number) => { const p = (a: number, b: number): [number, number] => [x + s * a, y + b], leaf = (q: [number, number][]) => m.at(t).plate(s < 0 ? [...q].reverse() : q, 0.5, 0.64); leaf([p(-0.7, 0.3), p(0, 0.1), p(0.55, 0.35), p(0.3, 0.62), p(-0.3, 0.6)]); leaf([p(0.35, 0.5), p(0.72, 0.62), p(0.98, 0.72), p(0.66, 0.86), p(0.4, 0.78)]); leaf([p(-1.5, 0.15), p(-0.6, 0.25), p(-0.55, 0.45), p(-1.4, 0.5)]); leaf([p(-0.35, 0.5), p(0.15, 0.55), p(-0.1, 1.05), p(-0.85, 1.25)]); };
export const palaceRoomParts: Forms = {
  'coach-doors-flat': { size: [10.8, 13.45, 0.2], stretch: 1.3, fine: flatDoors(12), plain: flatDoors(4) },
  ...bare({
    'gilded-door': one([6.3, 9.2, 0.4], gilded),
    /** The throne that Rand has made: a gilded seat with Dragons climbing it. Their red enamel and their eyes are parts of their own. */
    'dragon-throne': one([7, 11.6, 7], throne),
    'dragon-enamel': one([7, 11.6, 7], (m) => { for (const s of [-1, 1]) dragon(m, climb(s), 0.64, true); for (const s of [-1, 1]) dragon(m, coil(s), 0.55, false); m.at(0.9).box(-2.2, 2.5, -1.5, 2.2, 2.75, 2.2, 'b'); }),
    'dragon-eyes': one([7, 11.6, 7], (m) => { m.at(1); for (const s of [-1, 1]) { const e = climb(s)[39]; for (const u of [-1, 1]) m.box(e[0] + u * 0.3 - 0.11, e[1] + 0.35, e[2] + 0.25, e[0] + u * 0.3 + 0.11, e[1] + 0.57, e[2] + 0.6); } }),
    /** Eight feet of a wide cornice, with birds carved in it. */
    'bird-cornice': one([8, 1.7, 1], (m) => { m.at(1.08).box(-4, 1.4, 0, 4, 1.7, 1, 'k').at(0.8).box(-4, 0.1, 0, 4, 1.4, 0.5, 'kt').at(1.05).box(-4, 0, 0, 4, 0.16, 0.72, 'k'); for (let i = 0; i < 3; i++) bird(m, -2.6 + i * 2.65, 0.14, i % 2 ? -1 : 1, 1.12); }),
    /** A thick door with a small barred window near its top. */
    'cell-door': one([4, 7.2, 0.5], (m) => {
      for (const s of [-1, 1]) m.at(0.8).box(s * 1.8 - 0.25, 0, 0, s * 1.8 + 0.25, 7.2, 0.5, 'k'); m.at(0.8).box(-1.55, 6.8, 0, 1.55, 7.2, 0.5, 'k');
      m.at(0.4).quad([-1.6, 0, 0.28], [1.6, 0, 0.28], [1.6, 6.9, 0.28], [-1.6, 6.9, 0.28]); for (let i = 0; i < 4; i++) { const x = -1.55 + i * 0.775; m.at(0.9 + 0.14 * chance(i, 3)).quad([x + 0.02, 0, 0.3], [x + 0.755, 0, 0.3], [x + 0.755, 6.8, 0.3], [x + 0.02, 6.8, 0.3]); }
      m.at(0.06).quad([-0.6, 5, 0.32], [0.6, 5, 0.32], [0.6, 5.9, 0.32], [-0.6, 5.9, 0.32]); for (const x of [-0.36, 0, 0.36]) m.at(0.4).box(x - 0.05, 5, 0.33, x + 0.05, 5.9, 0.42, 'k');
      for (const y of [1, 4.3]) m.at(0.35).box(-1.5, y, 0.3, 1.4, y + 0.3, 0.38, 'k'); m.at(0.3).box(1, 3, 0.3, 1.4, 3.6, 0.48, 'k');
    }),
    /** A tub of copper, high at one end, with a rolled rim. */
    'slipper-bath': one([5.6, 2.9, 2.9], (m) => {
      const n = 22, ring = (k: number, y: number, rise: number) => (i: number): V => { const a = (i / n) * TAU; return [2.7 * k * Math.cos(a), y + rise * Math.max(0, -Math.cos(a)) ** 2, 1.38 * k * Math.sin(a)]; };
      const bands = [ring(0.62, 0, 0), ring(0.72, 0.15, 0), ring(0.9, 1, 0.2), ring(0.97, 1.9, 0.8), ring(1.03, 2, 0.85), ring(0.92, 1.9, 0.8), ring(0.86, 1, 0.2)];
      for (let b = 0; b + 1 < bands.length; b++) for (let i = 0; i < n; i++) m.at([0.7, 0.85, 0.95, 1.2, 1.1, 0.7][b]).quad(bands[b](i + 1), bands[b](i), bands[b + 1](i), bands[b + 1](i + 1));
      const w = bands[6]; m.at(0.9); for (let i = 0; i < n; i++) m.tri([0, 1, 0], w(i + 1), w(i));
    }),
  }),
};
