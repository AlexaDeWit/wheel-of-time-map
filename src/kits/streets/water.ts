// Where people without a tap get their water and wash their clothes: three ways to raise a bucket, and a washing place.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { slope } from '../yards/shapes';
import { form, small } from './stalls';

const TAU = Math.PI * 2;
/** Feet from the post of a sweep to its tip. */
export const SWEEP = 6.1;
const post = (m: Model, x: number, z: number, y0: number, y1: number, w = 0.45) => m.at(0.8).box(x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2, 'b');
/** A bucket with its foot at y, hanging by its bail from a rope that goes up to `top`. */
function bucket(m: Model, x: number, y: number, top: number, rich: boolean) {
  const n = rich ? 10 : 5;
  m.lathe([[0.42, y], [0.55, y + 1], [0.47, y + 1], [0.4, y + 0.55], [0, y + 0.55]], n, [1.05, 1.15, 0.6, 0.3], x).at(0.6).lathe([[0, y], [0.42, y]], n, undefined, x);
  if (rich) for (const s of [-1, 1]) m.at(0.5).beam([x + s * 0.5, y + 0.9, 0], [x, y + 1.7, 0], 0.07, 0.07, false);
  m.at(1.1).beam([x, y + (rich ? 1.65 : 0.6), 0], [x, top, 0], 0.11, 0.11, false);
}

export const water: Forms = {
  /** The stone round a well, as high as a table, with the dark below. */
  'well-ring': form([6.4, 3, 6.4], (m, rich) => {
    const n = rich ? 16 : 8;
    m.lathe(rich ? [[3.2, -0.6], [3.2, 0.3], [2.85, 0.4], [2.75, 2.45], [3, 2.5], [3, 3], [2.05, 3], [2, 0.5], [0, 0.5]] : [[3.2, -0.6], [2.8, 0.4], [2.95, 3], [2.05, 3], [2, 0.5], [0, 0.5]], n, rich ? [0.85, 1, 0.94, 0.8, 1.08, 1.12, 0.32, 0.1] : [0.88, 0.96, 1.12, 0.32, 0.1]);
    if (rich) for (let k = 0; k < 3; k++) for (let i = 0; i < 11; i++) { // the joints of the stones
      const a = ((i + (k % 2) / 2) / 11) * TAU, r = 2.84 - 0.03 * k, y = 0.5 + k * 0.65;
      m.at(0.62).beam([r * Math.cos(a), y, r * Math.sin(a)], [r * Math.cos(a), y + 0.6, r * Math.sin(a)], 0.07, 0.07, false);
    }
  }, { stretch: 1.25 }),
  /** Posts on that stone with a roller between them, its crank, the rope and the bucket. Stands at 2.9. */
  'well-frame': form([6.6, 5, 1.4], (m, rich) => {
    for (const x of [-2.5, 2.5]) post(m, x, 0, 0, 4.9);
    const n = rich ? 8 : 4, r = 0.34, p = (x: number, i: number, k = r): V => { const a = (i / n) * TAU; return [x, 2.7 + k * Math.cos(a), k * Math.sin(a)]; };
    for (let i = 0; i < n; i++) { m.at(0.95).quad(p(-2.3, i), p(-2.3, i + 1), p(2.3, i + 1), p(2.3, i)); if (!rich) continue; m.at(0.7).tri([-2.3, 2.7, 0], p(-2.3, i + 1), p(-2.3, i)).tri([2.3, 2.7, 0], p(2.3, i), p(2.3, i + 1)).at(1.25).quad(p(-0.6, i, 0.44), p(-0.6, i + 1, 0.44), p(0.6, i + 1, 0.44), p(0.6, i, 0.44)); }
    m.at(0.6).beam([2.6, 2.7, 0], [3.1, 2.7, 0], 0.16, 0.16).beam([3.05, 2.7, 0], [3.05, 1.75, 0.35], 0.16, 0.16); if (rich) m.at(1).beam([3, 1.78, 0.34], [3.3, 1.78, 0.34], 0.2, 0.2);
    bucket(m, 0, 0.35, 2.5, rich);
  }, { stretch: 1.25 }),
  /** Two slopes of boards over it. Its eaves are at y = 0. */
  'well-roof': form([7.4, 2.5, 6.6], (m, rich) => {
    for (const s of [-1, 1]) slope(m, -3.7, 3.7, 0, 2.4, s * 3.25, 0.1, rich, 61);
    for (const x of [-2.85, 2.85]) m.at(0.8).tri([x, 0.1, -2.9], [x, 0.1, 2.9], [x, 2.2, 0]).tri([x, 0.1, 2.9], [x, 0.1, -2.9], [x, 2.2, 0]).beam([x, 0.15, -3], [x, 0.15, 3], 0.3, 0.3);
  }, { stretch: 1.3 }),
  /** A bow of iron over the ring, with a wheel for the rope. Stands at 2.9. */
  'well-bow': form([5.4, 5, 0.9], (m, rich) => {
    const n = rich ? 12 : 5, p = (i: number): V => { const a = Math.PI * (1 - i / n); return [2.5 * Math.cos(a), 1.6 + 2.9 * Math.sin(a), 0]; };
    for (const x of [-2.5, 2.5]) m.at(0.95).beam([x, 0, 0], [x, 1.65, 0], 0.2, 0.2, false);
    for (let i = 0; i < n; i++) m.at(1).beam(p(i), p(i + 1), 0.2, 0.2, false);
    m.at(0.8).beam([0, 4.5, 0], [0, 3.7, 0], 0.12, 0.12, false);
    const k = rich ? 12 : 6, q = (i: number, r: number, z: number): V => [r * Math.cos((i / k) * TAU), 3.45 + r * Math.sin((i / k) * TAU), z];
    for (let i = 0; i < k; i++) m.at(1.1).tri([0, 3.45, 0.12], q(i, 0.42, 0.12), q(i + 1, 0.42, 0.12)).tri([0, 3.45, -0.12], q(i + 1, 0.42, -0.12), q(i, 0.42, -0.12)).at(0.7).quad(q(i, 0.42, -0.12), q(i + 1, 0.42, -0.12), q(i + 1, 0.42, 0.12), q(i, 0.42, 0.12));
  }, { stretch: 1.25 }),
  'well-bucket': small([1.3, 3.3, 1.3], (m, rich) => bucket(m, 0, 0, 3.3, rich), { stretch: 1.3 }),
  /** A long pole in the fork of a post, weighted at its butt, so that a full bucket comes up by itself. The well is under its tip, at x = SWEEP. */
  'well-sweep': form([13.4, 13.5, 1.8], (m, rich) => {
    m.at(0.78).beam([0, -0.6, 0], [0, 7.7, 0], 0.6, 0.6); for (const s of [-1, 1]) m.at(0.85).beam([0, 7.3, 0], [0, 8.9, s * 0.62], 0.36, 0.36);
    const a: V = [-6.2, 4.2, 0], b: V = [SWEEP, 13.3, 0], mid: V = [0, 8.8, 0];
    m.at(0.98).beam(a, mid, 0.6, 0.55).at(1.05).beam(mid, b, 0.36, 0.34);
    m.at(0.55).box(-6.7, 3.5, -0.75, -5.1, 5, 0.75);
    if (rich) m.at(0.45).beam([0, 8.85, -0.75], [0, 8.85, 0.75], 0.18, 0.18);
    bucket(m, SWEEP, 3.4, 13.2, rich);
  }),

  // ---------- Washing ----------
  /** A long tank at the height of a knee, with broad stones that slope into it to rub clothes on, and a wall across it: suds on one side, clean water on the other. */
  'wash-tank': small([17, 2, 7], (m, rich) => {
    for (const s of [-1, 1]) {
      const z = (k: number): number => s * k, side = (x0: number, x1: number, tone: number) => { const P = (x: number, y: number, k: number): V => [x, y, z(k)], [l, r] = s > 0 ? [x0, x1] : [x1, x0]; m.at(tone).quad(P(l, -0.6, 3.5), P(r, -0.6, 3.5), P(r, 1.95, 3.3), P(l, 1.95, 3.3)).at(tone * 1.14).quad(P(l, 1.95, 3.3), P(r, 1.95, 3.3), P(r, 1.3, 2), P(l, 1.3, 2)).at(tone * 0.5).quad(P(l, 1.3, 2), P(r, 1.3, 2), P(r, 0.2, 2), P(l, 0.2, 2)); };
      const n = rich ? 6 : 1; for (let i = 0; i < n; i++) side(-8 + (16 * i) / n, -8 + (16 * (i + 1)) / n, rich ? 0.9 + 0.14 * chance(i, 62 + s) : 0.96);
      m.at(0.97).box(s > 0 ? 7.9 : -8.5, -0.6, -3.5, s > 0 ? 8.5 : -7.9, 2, 3.5, 'b');
    }
    m.at(0.4).quad([-8, 0.2, 2], [8, 0.2, 2], [8, 0.2, -2], [-8, 0.2, -2]).at(1.02).box(1.4, 0.2, -2.9, 2.2, 1.75, 2.9, 'bkf');
  }, { stretch: 1.25 }),
  /** Six posts and a low roof of boards over the tank, open all round. */
  'wash-roof': form([21, 11, 12], (m, rich) => {
    for (const x of [-9.4, 0, 9.4]) { for (const z of [-4.9, 4.9]) { m.at(0.8).box(x - 0.28, -0.6, z - 0.28, x + 0.28, 7.4, z + 0.28, 'bt'); if (rich && x) m.at(0.75).beam([x, 5.9, z], [x - Math.sign(x) * 1.5, 7.3, z], 0.3, 0.3); } if (!rich) continue; m.at(0.72).beam([x, 7.5, -5], [x, 7.5, 5], 0.45, 0.4).at(0.7).beam([x, 7.6, 0], [x, 10.4, 0], 0.35, 0.35); }
    for (const z of [-4.9, 4.9]) m.at(0.78).beam([-9.8, 7.5, z], [9.8, 7.5, z], 0.45, 0.4, rich);
    for (const s of [-1, 1]) slope(m, -10.4, 10.4, 0, 10.9, s * 5.9, 7.2, rich, 63);
  }, { stretch: 1.2 }),
  /** A long basket to carry it home in. */
  hamper: small([2.4, 1.3, 3.8], (m, rich) => { const n = rich ? 14 : 6, p = (i: number, k: number, y: number): V => { const a = (i / n) * TAU; return [1.2 * k * Math.cos(a), y, 1.9 * k * Math.sin(a)]; }; for (let i = 0; i < n; i++) { const t = rich && i % 2 ? 0.82 : 1; m.at(t).quad(p(i + 1, 0.8, 0), p(i, 0.8, 0), p(i, 1, 1.3), p(i + 1, 1, 1.3)).at(t * 0.6).quad(p(i + 1, 0.92, 1.3), p(i, 0.92, 1.3), p(i, 0.78, 0.5), p(i + 1, 0.78, 0.5)).at(1.15).quad(p(i + 1, 1, 1.3), p(i, 1, 1.3), p(i, 0.92, 1.3), p(i + 1, 0.92, 1.3)).at(0.5).tri([0, 0.5, 0], p(i + 1, 0.78, 0.5), p(i, 0.78, 0.5)); } }, { stretch: 1.25 }),
  /** What is being washed, hung over the slope of the stone with its end in the water. */
  rinsed: form([13, 1.9, 6.4], (m, rich) => {
    for (const [x, w, s] of [[-6.4, 1.5, 1], [-3.2, 2.1, 1], [3.6, 1.7, 1], [-5, 1.9, -1], [4.9, 2, -1]] as const) {
      const line: [number, number][] = [[3.42, 0.9], [3.36, 2.05], [2, 1.4], [1.9, 1]], n = rich ? 5 : 1;
      for (let i = 0; i < n; i++) for (let k = 1; k < line.length; k++) {
        const P = (u: number, [z, y]: [number, number], j: number): V => [x + (u / n - 0.5) * w, y + (rich ? 0.07 * (u % 2) + 0.1 * chance(u, j) - 0.05 : 0), s * z], q = [P(i, line[k - 1], k - 1), P(i + 1, line[k - 1], k - 1), P(i + 1, line[k], k), P(i, line[k], k)] as const;
        m.at(0.9 + 0.14 * chance(i + k, 64)); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]);
      }
    }
  }),
};
