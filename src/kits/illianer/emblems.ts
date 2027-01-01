// What Illian's signs and banners show. Each has its back at z = 0 and its foot at y = 0.
import type { Form, Forms } from '../format';
import type { Model } from '../model';

type P = [number, number];
const board = (fine: (m: Model, rich: boolean) => void): Form => ({ size: [2.6, 2.2, 0.16], stretch: 1.35, fine: (m) => fine(m, true), plain: (m) => fine(m, false) });
const oval = (x: number, y: number, a: number, b: number, n: number, turn = 0): P[] => Array.from({ length: n }, (_, i): P => { const t = (i / n) * Math.PI * 2, u = a * Math.cos(t), v = b * Math.sin(t); return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]; });

/** The banner hangs as altaran's `flag` does: this is where a point on its cloth lies. */
const cloth = (x: number, v: number, o: number): [number, number, number] => { const t = (x + 6.9) / 13.8; return [x, 15 + v * 7.4 - 1.5 * t * t, 0.38 * Math.sin(t * 9) * t + o]; };
const bees = (m: Model, rich: boolean) => {
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
    const x = -4.3 + i * 4.2, v = 0.2 + j * 0.3, put = (a: P, b: P, c: P) => { const k = (p: P) => cloth(x + p[0], v + p[1] / 7.4, s * 0.14); if (s > 0) m.tri(k(a), k(b), k(c)); else m.tri(k(b), k(a), k(c)); };
    const fan = (pts: P[]) => { for (let n = 1; n < pts.length - 1; n++) put(pts[0], pts[n], pts[n + 1]); };
    if (!rich) { m.at(1); fan([[-0.9, 0.1], [0, -0.9], [0.9, 0.1], [0, 0.8]]); continue; }
    m.at(0.95); fan(oval(0, -0.25, 0.34, 0.72, 9)); m.at(1.1); fan(oval(0, 0.62, 0.26, 0.26, 7));
    for (const w of [-1, 1]) { m.at(1.15); fan(oval(w * 0.72, 0.28, 0.62, 0.26, 8, w * 0.35)); m.at(1.05); fan(oval(w * 0.52, -0.16, 0.4, 0.18, 7, -w * 0.3)); }
  }
};

export const emblems: Forms = {
  /** A badger up on its hind legs, dancing. Its stripes are apart, in white. */
  'emblem-badger': board((m, rich) => {
    const n = rich ? 12 : 6;
    m.at(1).plate([[0.25, 0.42], [0.95, 0.42], [1.08, 0.85], [0.98, 1.3], [0.72, 1.55], [0.42, 1.42], [0.22, 0.95]], 0, 0.1);
    m.at(1.12).plate(oval(0.5, 1.68, 0.42, 0.23, n, -0.25), 0, 0.12);
    m.at(0.9).plate([[0.28, 0.05], [0.56, 0.05], [0.6, 0.5], [0.34, 0.5]], 0, 0.09).plate([[0.86, 0.22], [1.2, 0.1], [1.24, 0.24], [1, 0.58], [0.76, 0.5]], 0, 0.09); // one foot kicked up
    m.beam([0.35, 1.25, 0.1], [-0.08, 1.38, 0.1], 0.15, 0.08).beam([0.85, 1.35, 0.1], [1.2, 1.72, 0.1], 0.15, 0.08);
    if (rich) m.at(1.1).plate(oval(0.78, 1.88, 0.1, 0.1, 6), 0, 0.13).at(0.85).plate([[1.02, 0.62], [1.26, 0.55], [1.24, 0.75], [1.05, 0.82]], 0, 0.08);
  }),
  'emblem-stripes': board((m) => { m.at(1.05).plate([[0.1, 1.72], [0.5, 1.74], [0.9, 1.58], [0.9, 1.66], [0.52, 1.84], [0.12, 1.84]], 0.1, 0.16).plate([[0.14, 1.56], [0.45, 1.53], [0.76, 1.46], [0.44, 1.61]], 0.1, 0.16); for (const x of [0.5, 0.72]) m.plate([[x - 0.06, 0.55], [x + 0.05, 0.55], [x + 0.1, 1.3], [x - 0.02, 1.34]], 0.08, 0.13); }),
  /** The man who dances with it. */
  'emblem-dancer': board((m, rich) => {
    m.at(1).plate([[-1, 0.78], [-0.55, 0.72], [-0.48, 1.4], [-0.95, 1.45]], 0, 0.1).at(0.7).plate([[-0.95, 0.05], [-0.75, 0.05], [-0.58, 0.75], [-0.85, 0.78]], 0, 0.09).plate([[-0.32, 0.3], [-0.2, 0.42], [-0.55, 0.85], [-0.8, 0.76]], 0, 0.09);
    m.at(1.5).plate(oval(-0.72, 1.65, 0.19, 0.22, rich ? 9 : 6), 0, 0.1).at(0.6).plate([[-1, 1.8], [-0.42, 1.8], [-0.52, 2.02], [-0.9, 2.02]], 0, 0.12).at(0.95).beam([-0.52, 1.34, 0.1], [-0.1, 1.4, 0.1], 0.14, 0.08).beam([-0.95, 1.34, 0.1], [-1.12, 1.02, 0.1], 0.14, 0.08);
  }),
  'emblem-shovel': board((m) => m.at(1).beam([-1.14, 0.55, 0.14], [-1.1, 1.7, 0.14], 0.07, 0.07).plate([[-1.28, 1.62], [-0.92, 1.62], [-0.9, 2.02], [-1.1, 2.18], [-1.3, 2.02]], 0.06, 0.17)),
  /** A dolphin in the middle of its leap. */
  'emblem-dolphin': board((m, rich) => {
    const n = rich ? 14 : 6, at = (t: number): P => { const a = 2.75 - t * 2.35; return [-0.05 + 0.95 * Math.cos(a), 0.55 + 0.98 * Math.sin(a)]; }, w = (t: number) => 0.06 + 0.27 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)) ** 0.8;
    for (let i = 0; i < n; i++) { const p = (t: number, s: number): P => { const a = 2.75 - t * 2.35, [x, y] = at(t); return [x + s * w(t) * Math.cos(a), y + s * w(t) * Math.sin(a)]; }, t = i / n, u = (i + 1) / n; m.at(1).quad([...p(t, -1), 0.1], [...p(u, -1), 0.1], [...p(u, 0.1), 0.13], [...p(t, 0.1), 0.13]).at(0.82).quad([...p(t, 0.1), 0.13], [...p(u, 0.1), 0.13], [...p(u, 1), 0.1], [...p(t, 1), 0.1]); }
    m.at(0.95).plate([[0.76, 0.82], [0.98, 0.52], [1.12, 0.5], [1.08, 0.9]], 0, 0.1).plate([[-0.95, 0.92], [-1.25, 0.72], [-1.12, 0.62], [-0.9, 0.74], [-0.72, 0.5], [-0.7, 0.68]], 0, 0.1).plate([[-0.3, 1.72], [0.12, 1.74], [-0.3, 2.14]], 0, 0.1).plate([[0.22, 1.1], [0.42, 1.18], [0.12, 0.72]], 0, 0.1);
  }),
  'emblem-waves': board((m, rich) => { const n = rich ? 15 : 6, y = (x: number) => 0.28 + 0.1 * Math.sin(x * 6); for (let i = 0; i < n; i++) { const a = -1.25 + (2.5 * i) / n, b = a + 2.5 / n; m.at(1).quad([a, 0, 0.06], [b, 0, 0.06], [b, y(b), 0.08], [a, y(a), 0.08]); } }),
  /** Nine golden bees, for the green field of Illian. They go on altaran's flag. */
  'flag-bees': { size: [14, 24, 0.8], stretch: 1.6, fine: (m) => bees(m, true), plain: (m) => bees(m, false) },
};
