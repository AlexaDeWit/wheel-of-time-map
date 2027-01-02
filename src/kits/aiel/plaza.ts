// What stands on the great plaza of Rhuidean and along its streets: things of the Power that nobody can name, and the
// fountains, which have statues of their own and run in time (TSR 24, 58; TFoH 2, 7).
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
const both = (draw: (m: Model, rich: boolean) => void) => ({ fine: (m: Model) => draw(m, true), plain: (m: Model) => draw(m, false) });
const thing = (size: Form['size'], draw: (m: Model, rich: boolean) => void, stretch: Form['stretch'] = 1.8): Form => ({ size, stretch, ...both(draw) });
/** A ring that stands on its edge, or hangs in the air. */
const hoop = (m: Model, y: number, r: number, thick: number, n: number, tilt = 0) => { for (let i = 0; i < n; i++) { const p = (k: number): V => { const a = (k / n) * TAU; return [r * Math.cos(a), y + r * Math.sin(a), tilt * r * Math.sin(a)]; }; m.at(0.94 + 0.12 * (i % 2)).beam(p(i), p(i + 1), thick, thick, false); } };
/** Water in the air, from one point to another in a bow: two ribbons across each other, seen from every side. */
const arc = (m: Model, a: V, b: V, rise: number, wide: number, n: number) => {
  const p = (k: number): V => { const t = k / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 4 * rise * t * (1 - t), a[2] + (b[2] - a[2]) * t]; };
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, s: V = [(-(b[2] - a[2]) / l), 0, (b[0] - a[0]) / l];
  for (let i = 0; i < n; i++) { const q = p(i), r = p(i + 1), w = (wide * (0.5 + (i / n) * 0.9)) / 2, v = (wide * (0.5 + ((i + 1) / n) * 0.9)) / 2; m.at(1 + 0.15 * (i % 2)).lined((o) => o.quad([q[0] - s[0] * w, q[1], q[2] - s[2] * w], [q[0] + s[0] * w, q[1], q[2] + s[2] * w], [r[0] + s[0] * v, r[1], r[2] + s[2] * v], [r[0] - s[0] * v, r[1], r[2] - s[2] * v]).quad([q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [r[0], r[1] + v, r[2]], [r[0], r[1] - v, r[2]]), 0.95); }
};
/** Someone in a long robe, `h` feet tall, at (x, z), and where the hands are. */
const figure = (m: Model, rich: boolean, x: number, z: number, h: number, hands: readonly V[]) => {
  const k = h / 11.6, n = rich ? 12 : 5;
  m.at(1).lathe((rich ? [[1.5, 0], [1.3, 1.2], [1.05, 3.6], [1.15, 5.4], [0.8, 6.9], [1, 8.3], [0.95, 9], [0.42, 9.6], [0.4, 10]] : [[1.5, 0], [0.95, 8.8], [0.5, 11.5]]).map(([r, y]) => [r * k, y * k] as const), n, rich ? [0.9, 0.98, 1.05, 1, 0.96, 1.04, 1.08, 0.9] : undefined, x, z);
  if (rich) m.at(1.06).lathe([[0, 9.8 * k], [0.62 * k, 10.5 * k], [0.5 * k, 11.3 * k], [0, 11.6 * k]], n, undefined, x, z);
  for (const [i, to] of hands.entries()) { const s = i % 2 ? 1 : -1, d = Math.atan2(to[2] - z, to[0] - x) + Math.PI / 2, from: V = [x + s * 0.85 * k * Math.cos(d), 8.8 * k, z + s * 0.85 * k * Math.sin(d)]; m.at(1.02).beam(from, to, 0.5 * k, 0.5 * k, false); }
};
/** One porpoise upon its tail, leaning outward: its nose is where the water leaves it. */
const nose = (k: number): V => { const a = (k / 3) * TAU; return [3.1 * Math.cos(a), 11.4, 3.1 * Math.sin(a)]; };
const porpoise = (m: Model, rich: boolean, k: number) => {
  const a = (k / 3) * TAU, n = rich ? 10 : 5, c = Math.cos(a), s = Math.sin(a), spine: readonly (readonly [out: number, y: number, r: number])[] = rich ? [[1.9, 0, 0.3], [1.2, 1.3, 0.55], [0.9, 3, 1], [1, 5, 1.45], [1.3, 7, 1.5], [1.9, 8.9, 1.2], [2.5, 10.2, 0.75], [3.1, 11.4, 0.3]] : [[1.9, 0, 0.4], [0.9, 3.4, 1.1], [1.4, 7, 1.5], [3.1, 11.4, 0.3]];
  const p = (j: number, i: number): V => { const [o, y, r] = spine[j], b = ((i % n) / n) * TAU, u = o + r * Math.cos(b); return [u * c - r * Math.sin(b) * s, y, u * s + r * Math.sin(b) * c]; };
  for (let j = 1; j < spine.length; j++) for (let i = 0; i < n; i++) m.at(0.92 + 0.14 * ((i + j) % 2)).quad(p(j - 1, i + 1), p(j - 1, i), p(j, i), p(j, i + 1));
  if (!rich) return;
  const q = (o: number, y: number, v: number): V => [o * c - v * s, y, o * s + v * c];
  m.at(1.05).lined((w) => w.tri(q(2.7, 5.6, 0), q(2.5, 7.4, 0), q(4, 5.6, 0)).tri(q(1.1, 6.6, 1.3), q(1.4, 7.9, 1.2), q(1.3, 5.6, 3)).tri(q(1.4, 7.9, -1.2), q(1.1, 6.6, -1.3), q(1.3, 5.6, -3)).tri(q(1.6, 0.4, 0), q(2.6, 0, 1.9), q(2.6, 0, -1.9)));
};
const HORN: V = [1.6, 15.2, 0];
const PAIR: readonly (readonly [number, number])[] = [[-2.2, 0], [2.2, 0]];

export const plaza: Forms = {
  // ---------- Things of the Power without a name
  'thing-spire': thing([2.6, 6, 2.6], (m, rich) => { const n = rich ? 7 : 4, rows = rich ? [[1.1, 0], [1.3, 1.4], [0.9, 3.4], [0.4, 5], [0, 6]] : [[1.1, 0], [0.9, 3.4], [0, 6]]; for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) { const p = (k: number, r: number): V => { const a = ((k + (r % 2) / 2) / n) * TAU; return [rows[r][0] * Math.cos(a), rows[r][1], rows[r][0] * Math.sin(a)]; }; m.at(0.7 + 0.6 * chance(i, j + 450)).tri(p(i, j - 1), p(i, j), p(i + 1, j - 1)).at(0.7 + 0.6 * chance(i, j + 460)).tri(p(i + 1, j - 1), p(i, j), p(i + 1, j)); } }),
  'thing-frame': thing([4.4, 3.2, 1.2], (m, rich) => { for (const s of [-1, 1]) m.at(1).box(s * 2 - 0.2, 0, -0.2, s * 2 + 0.2, 3, 0.2, 'b').at(0.9).box(s * 2 - 0.25, 0, -0.6, s * 2 + 0.25, 0.25, 0.6, 'b'); m.at(1.1).box(-2.2, 2.9, -0.2, 2.2, 3.2, 0.2).at(0.95).box(-1.8, 0.5, -0.12, 1.8, 0.75, 0.12); if (rich) for (const x of [-0.9, 0, 0.9]) m.at(1.05).box(x - 0.06, 0.75, -0.06, x + 0.06, 2.9, 0.06, 'tb'); }),
  'thing-glass': thing([3.6, 2.2, 0.2], (m, rich) => { const n = rich ? 4 : 1; for (let i = 0; i < n; i++) { const a = -1.8 + (i * 3.6) / n, b = a + 3.6 / n; m.at(0.85 + 0.35 * chance(i, 451)).box(a, 0, -0.05, b, 2.15, 0.05, 'lrtb'); } }),
  'thing-hoop': thing([6.4, 6.6, 0.6], (m, rich) => hoop(m, 3.2, 3, 0.4, rich ? 26 : 10)),
  'thing-rods': thing([2, 7, 2], (m) => { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.25 + 0.1 * i; m.at(0.9 + 0.05 * (i % 4)).beam([r * Math.cos(a), 0, r * Math.sin(a)], [1.7 * r * Math.cos(a + 0.6), 3.4 + 0.5 * i, 1.7 * r * Math.sin(a + 0.6)], 0.16, 0.16); } }),
  'thing-ball': thing([3, 4.4, 3], (m, rich) => m.at(0.9).lathe([[0.9, 0], [0.45, 0.5], [0.4, 1.5]], rich ? 10 : 5).at(1.05).lathe(rich ? [[0.4, 1.5], [1.1, 1.9], [1.5, 2.9], [1.1, 3.95], [0, 4.4]] : [[0.4, 1.5], [1.5, 2.9], [0, 4.4]], rich ? 14 : 6)),
  'thing-coil': thing([3, 5, 3], (m, rich) => { const n = rich ? 30 : 12, p = (i: number): V => { const a = (i / n) * TAU * 2.5, r = 1.3 - (0.9 * i) / n; return [r * Math.cos(a), 0.2 + (4.6 * i) / n, r * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(0.92 + 0.14 * (i % 2)).beam(p(i), p(i + 1), 0.3, 0.3, i === n - 1); }),
  'thing-slab': thing([3.4, 4.6, 1.2], (m, rich) => { m.at(1).box(-1.6, 0, -0.5, 1.6, 4.5, 0.5, 'b'); if (rich) for (let i = 0; i < 9; i++) m.at(0.72).quad([-1.2 + (i % 3) * 0.9, 0.9 + Math.floor(i / 3) * 1.1, 0.53], [-0.7 + (i % 3) * 0.9, 0.9 + Math.floor(i / 3) * 1.1, 0.53], [-0.7 + (i % 3) * 0.9, 1.6 + Math.floor(i / 3) * 1.1, 0.53], [-1.2 + (i % 3) * 0.9, 1.6 + Math.floor(i / 3) * 1.1, 0.53]); }),
  /** A crystal woman with a child in her arms, who came through the fight without a crack, lying on her side. */
  'thing-mother': thing([7, 2.6, 2.6], (m, rich) => { const n = rich ? 12 : 5, line: readonly (readonly [number, number])[] = rich ? [[-3.3, 1.1], [-2, 1], [-0.4, 0.78], [0.8, 0.6], [1.7, 0.8], [2.2, 0.72], [2.5, 0.3], [2.75, 0.5], [3.1, 0.45], [3.4, 0]] : [[-3.3, 1.1], [0.8, 0.65], [2.2, 0.7], [3.4, 0]], p = (j: number, i: number): V => { const a = ((i % n) / n) * TAU; return [line[j][0], 1.1 + line[j][1] * Math.cos(a), line[j][1] * Math.sin(a)]; }; for (let j = 1; j < line.length; j++) for (let i = 0; i < n; i++) m.at(0.85 + 0.3 * chance(i, j + 452)).quad(p(j - 1, i + 1), p(j - 1, i), p(j, i), p(j, i + 1)); for (let i = 0; i < n; i++) m.at(0.8).tri([-3.3, 1.1, 0], p(0, i), p(0, i + 1)); m.at(1.12).lathe([[0, 1], [0.45, 1.2], [0.5, 1.8], [0, 2.3]], rich ? 9 : 4, undefined, 1.3, 0.75).beam([0.9, 1.3, 0.5], [2, 1.3, 1.1], 0.35, 0.3); }),

  // ---------- The fountains
  'basin-water': thing([30, 0.2, 30], (m, rich) => m.at(1).lathe([[15, 0], [15, 0.15], [0, 0.2]], rich ? 24 : 8), 1.6),
  porpoises: { size: [10, 11.8, 10], stretch: 1.5, ...both((m, rich) => { for (let k = 0; k < 3; k++) porpoise(m, rich, k); }) },
  'porpoise-jets': { size: [24, 14, 24], stretch: 1.5, ...both((m, rich) => { for (let k = 0; k < 3; k++) { const q = nose(k), a = (k / 3) * TAU; arc(m, q, [11 * Math.cos(a), 2, 11 * Math.sin(a)], 3.4, 0.8, rich ? 9 : 4); } }) },
  /** A young man who lifts a horn over his head. */
  'youth-horn': { size: [5, 16.2, 4], stretch: 1.5, ...both((m, rich) => { figure(m, rich, 0, 0, 12, [[0.9, 12.6, 0.5], [0.3, 12.2, -0.5]]); m.at(1.06); const n = rich ? 9 : 5, line: readonly (readonly [number, number, number])[] = [[-0.9, 11.9, 0.16], [0.1, 12.5, 0.24], [0.9, 13.6, 0.42], [HORN[0], HORN[1], 0.85]], p = (j: number, i: number): V => { const a = ((i % n) / n) * TAU, [x, y, r] = line[j]; return [x + r * Math.cos(a) * 0.75, y - r * Math.cos(a) * 0.66, r * Math.sin(a)]; }; m.lined((w) => { for (let j = 1; j < line.length; j++) for (let i = 0; i < n; i++) w.quad(p(j - 1, i + 1), p(j - 1, i), p(j, i), p(j, i + 1)); }, 0.6); }) },
  /** The fan of water that his horn throws. */
  'horn-fan': { size: [22, 22, 22], stretch: 1.5, ...both((m, rich) => { const n = rich ? 11 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; arc(m, HORN, [HORN[0] + 8.6 * Math.cos(a), 2, 8.6 * Math.sin(a)], 9, 0.5, rich ? 8 : 2); } }) },
  /** Two women of stone who smile and hold out their hands, and water falls from between their fingers. */
  'women-two': { size: [9, 11.6, 6], stretch: 1.5, ...both((m, rich) => { for (const [x, z] of PAIR) figure(m, rich, x, z, 11.4, [[x + Math.sign(x) * 1.7, 8.2, 1.9], [x - Math.sign(x) * 0.9, 8.5, 2.2]]); }) },
  'hands-spray': { size: [20, 10, 20], stretch: 1.5, ...both((m, rich) => { for (const [x] of PAIR) for (const [hx, hy, hz] of [[x + Math.sign(x) * 1.8, 8.3, 2.1], [x - Math.sign(x) * 0.8, 8.6, 2.4]] as const) for (let i = rich || hx > x ? 0 : 3; i < 4; i += rich ? 1 : 4) arc(m, [hx, hy, hz], [hx + (i - 1.5) * 2.2 + Math.sign(x), 2, hz + 5 + chance(i, 453) * 2], 0.9, 0.34, rich ? 6 : 3); }) },
  /** What the wide-mouthed fish of the three women pours out. */
  'fish-jet': { size: [26, 20, 9], stretch: 1.5, ...both((m, rich) => { arc(m, [4, 14, 0], [12.5, 2, 0], 2.4, 1.7, rich ? 10 : 4); for (const s of [-1, 1]) arc(m, [3.9, 14, s * 0.7], [10.6, 2, s * 3.4], 1.8, 0.7, rich ? 8 : 3); }) },

  // ---------- Those who come afterwards
  /** An Aiel tent: a low broad spread of cloth, and a dark way in at the front. */
  'tent-low': thing([17, 4.6, 15], (m, rich) => {
    const nx = rich ? 8 : 4, nz = rich ? 6 : 3, p = (i: number, j: number): V => { const u = (i / nx) * 2 - 1, v = (j / nz) * 2 - 1; return [u * 8.5, Math.max(0, 4.5 * (1 - Math.abs(u) ** 1.7) * (1 - 0.62 * Math.abs(v) ** 2.2) + (rich ? 0.25 * Math.sin(i * 2.1 + j) * (1 - Math.abs(u)) : 0)), v * 7.5]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) m.at(rich ? 0.92 + 0.12 * chance(i, j + 454) : 0.97).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j));
    for (const j of [0, nz]) for (let i = 0; i < nx; i++) { const a = p(i, j), b = p(i + 1, j), q: V[] = [[a[0], 0, a[2]], [b[0], 0, b[2]], b, a]; m.at(j && Math.abs(i + 0.5 - nx / 2) < nx / 5 ? 0.2 : 0.85); if (j) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
  }, 1.5),
  /** The same cloth raised on poles and open all round, for somebody to trade under. */
  'tent-trader': thing([44, 11, 28], (m, rich) => {
    const nx = rich ? 12 : 3, nz = rich ? 6 : 2, p = (i: number, j: number): V => { const u = (i / nx) * 2 - 1, v = (j / nz) * 2 - 1, sag = 0.7 * Math.abs(Math.sin((i / nx) * 3 * Math.PI)); return [u * 22, 7 + 4 * (1 - Math.abs(v)) - sag - 0.5 * u * u, v * 14]; };
    m.lined((o) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) o.at(rich ? 0.94 + 0.1 * (i % 2) : 0.98).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); }, 0.6);
    for (const x of [-21, -7, 7, 21]) for (const z of [-13.6, 0, 13.6]) m.at(0.6).beam([x, 0, z], [x, z ? 6.6 : 10.4, z], 0.3, 0.3, false);
  }, 1.4),
};
