// The things of the One Power that one could carry, or nearly. The great ones are in great-parts.ts.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { head } from '../old-stones/carved';
import { across, both, mix, round, skin, TAU } from './shape';
import { great, props } from './great-parts';

type P2 = readonly [number, number];
// ---------- Callandor ----------
/** Feet from the pommel to the guard, and on to the point. */
const HILT = 1.2, LONG = 4.3;
/** The sword with its pommel at y = 0 and its point up, and as much of the blade as `to` says. `turned` moves each point afterwards. */
function sword(m: Model, rich: boolean, to: number, turned: (p: V) => V) {
  const lay = (rings: V[][], tone?: (i: number, k: number) => number) => skin(m, rings.map((r) => r.map(turned)), { tone });
  const n = rich ? 18 : 5, blade: V[][] = [];
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * to, y = HILT + 0.02 + (LONG - HILT - 0.02) * t, tip = Math.min(1, (1 - t) / 0.16) ** 0.62, w = (0.088 - 0.018 * t) * tip + 0.0015, d = (0.03 - 0.01 * t) * Math.min(1, tip + 0.1), x = 0.2 * t * t; // a slight curve (WH 35)
    blade.push((rich ? [[1, 0], [0.55, 1], [0, 0.5], [-0.55, 1], [-1, 0], [-0.55, -1], [0, -0.5], [0.55, -1]] : [[1, 0], [0, 1], [-1, 0], [0, -1]]).map(([u, v]): V => [x + u * w, y, -v * d]));
  }
  lay(blade, rich ? (i, k) => 0.96 + 0.12 * ((i + k) % 3 === 0 ? 1 : 0) : () => 1);
  // The guard sweeps a little towards the blade, in facets.
  const g = rich ? 10 : 2; lay(Array.from({ length: g + 1 }, (_, k) => { const u = (k / g) * 2 - 1, s = 1 - 0.5 * Math.abs(u) ** 1.5; return across([u * 0.42, HILT - 0.02 + 0.07 * u * u, 0], [1, 0.14 * u, 0], round(rich ? 6 : 4, 0.05 * s, 0.045 * s), [0, 1, 0]); }), (i) => 0.9 + 0.1 * (i % 3));
  // The long hilt, cut like a twisted column so that it doesn't slip in the hand, and the pommel.
  const h = rich ? 14 : 1; lay(Array.from({ length: h + 1 }, (_, k) => { const t = k / h, r = 0.05 + 0.012 * Math.cos(t * TAU) - 0.006 * t, a = rich ? t * 2.6 : 0; return round(rich ? 6 : 4, r, r * 0.85, a).map(([x, z]): V => [x, 0.15 + (HILT - 0.2) * t, -z]); }), (i, k) => 0.92 + 0.08 * ((i + k) % 2));
  lay((rich ? [[0.012, 0], [0.06, 0.035], [0.082, 0.085], [0.06, 0.14], [0.035, 0.17]] : [[0.02, 0], [0.08, 0.08], [0.03, 0.17]]).map(([r, y]) => round(rich ? 8 : 4, r).map(([x, z]): V => [x, y, -z])), (i, k) => 0.94 + 0.1 * ((i + k) % 2));
}
const HALF = 0.5, FLOOR = HILT + 0.02 + (LONG - HILT - 0.02) * HALF;

// ---------- The access keys ----------
/** A robed figure ten feet tall, one arm raised. Scaled down it is a foot. */
function sage(m: Model, rich: boolean, man: boolean) {
  const n = rich ? 40 : 7, folds = man ? 9 : 11, rows: P2[] = rich ? [[0, 1.75], [0.25, 1.62], [1.4, 1.38], [2.8, 1.2], [4.1, 1.1], [4.9, man ? 1.16 : 0.92], [5.7, man ? 1.3 : 1.08], [6.3, man ? 1.28 : 1.08], [6.7, 0.86], [6.95, 0.42], [7.3, 0.36]] : [[0, 1.7], [2.8, 1.2], [4.9, man ? 1.14 : 0.94], [6.3, man ? 1.24 : 1.06], [6.95, 0.42], [7.3, 0.36]];
  const ring = ([y, r]: P2): V[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, deep = rich ? 0.15 * Math.max(0, 1 - y / 7) + (y < 6.2 ? 0.02 : 0) : 0, f = 1 + deep * Math.sin(a * folds + 0.5 * Math.sin(y * 0.9 + a)); return [r * f * Math.cos(a), y, -r * f * 0.74 * Math.sin(a)]; });
  skin(m, rows.map(ring), { tone: (i) => (rich ? 0.94 + 0.12 * Math.sin(((i + 0.5) / n) * TAU * folds) : 0.95) });
  const limb = (path: V[], r: number[], sides: number) => skin(m, path.map((p, k) => across(p, k ? [p[0] - path[k - 1][0], p[1] - path[k - 1][1], p[2] - path[k - 1][2]] : [path[1][0] - p[0], path[1][1] - p[1], path[1][2] - p[2]], round(sides, r[k]), [0, 0, 1])), { tone: (i) => 0.93 + 0.1 * (i % 2) });
  const s = rich ? 9 : 3;
  // One hand up, with the sleeve fallen back from the arm. The other gathers the robe.
  limb([[0.95, 6.35, 0], [1.5, 7.1, 0.12], [1.52, 7.7, 0.2]], [0.44, 0.5, 0.62], s); limb([[1.5, 7.2, 0.14], [1.38, 8.05, 0.28], [1.24, 8.7, 0.34]], [0.24, 0.2, 0.2], s);
  if (rich) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.4, c: V = [1.22, 8.62, 0.34]; m.at(1).beam([c[0] + 0.14 * Math.cos(a), c[1], c[2] + 0.14 * Math.sin(a)], [c[0] + 0.42 * Math.cos(a), c[1] + 0.34, c[2] + 0.42 * Math.sin(a)], 0.11, 0.11); }
  limb([[-0.95, 6.35, 0], [-1.42, 5.35, 0.18], [-0.75, 4.75, 0.95], [-0.15, 4.85, 1.12]], [0.42, 0.44, 0.52, 0.34], s);
  if (rich) for (let i = 0; i < 20; i++) { const q = (k: number): V => { const a = (k / 20) * TAU, r = man ? 1.2 : 0.98; return [r * Math.cos(a), 4.62, -r * 0.78 * Math.sin(a)]; }; m.at(1.06).beam(q(i), q(i + 1), 0.16, 0.1, false); }
}
/** Where the ball is, in the same feet, and how big. */
const BALL: V = [1.22, 9.36, 0.34], BIG = 0.62;
const tenth = (draw: (m: Model) => void) => (m: Model) => { const from = m.pos.length; draw(m); for (let i = from; i < m.pos.length; i++) m.pos[i] *= 0.1; };
const small = (size: V, draw: (m: Model, rich: boolean) => void) => ({ size, stretch: 2, fine: tenth((m) => draw(m, true)), plain: tenth((m) => draw(m, false)) });

// ---------- The twisted doorway ----------
/** Four straight pieces, each given a quarter turn on its way, that can't agree which of them is in front at a corner. */
function doorway(m: Model, rich: boolean) {
  const W = 2.55, H = 9.2, o = 0.76, at: V[] = [[-W, 0.45, o], [-W, H, -o], [W, H, o], [W, 0.45, -o]], n = rich ? 18 : 3, c = 0.3;
  const cut: P2[] = rich ? [[0.45, -c], [0.45, c], [c, 0.45], [-c, 0.45], [-0.45, c], [-0.45, -c], [-c, -0.45], [c, -0.45]] : [[0.45, -0.45], [0.45, 0.45], [-0.45, 0.45], [-0.45, -0.45]];
  for (let j = 0; j < 4; j++) {
    const a = at[j], b = at[(j + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d: V = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], p = mix(a, b, -0.42 / l), q = mix(a, b, 1 + 0.42 / l);
    skin(m, Array.from({ length: n + 1 }, (_, k) => across(mix(p, q, k / n), d, cut, [0, 0, 1], (k / n) * (Math.PI / 2))), { tone: (i, k) => (rich ? (i % 2 ? 1.3 : 0.86 + 0.18 * Math.sin((k / n) * Math.PI + i)) : 0.98) });
  }
}
// ---------- The Bowl of the Winds ----------
/** A shallow heavy disc with a sky or a sea carved in it. */
function bowl(m: Model, rich: boolean, waves: boolean) {
  const R = 1.12, n = rich ? 44 : 12, rows = rich ? 11 : 2;
  const inner = (i: number, k: number): V => {
    const a = (i / n) * TAU, t = k / rows, r = t * (R - 0.07), dish = 0.13 + 0.17 * t * t;
    const s = waves ? Math.max(0, Math.sin(r * 9 + a * 3 + 1.2 * Math.sin(a * 2))) ** 2 * 0.17 : 0.06 * (Math.sin(a * 3 - r * 7.5) + 0.7 * Math.sin(a * 5 + r * 11 + 2 * Math.sin(a)));
    return [r * Math.cos(a), dish + (rich ? s * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.5 : 0), -r * Math.sin(a)];
  };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = inner(i, k), b = inner(i + 1, k), c = inner(i + 1, k + 1), d = inner(i, k + 1), high = (c[1] + d[1]) / 2 - (0.13 + 0.17 * ((k + 1) / rows) ** 2); m.at(rich ? Math.max(0.72, Math.min(1.18, 0.9 + high * 3.4)) : 0.92); if (k) m.tri(a, d, c).tri(a, c, b); else m.tri(a, d, c); }
  const out: P2[] = [[0.6, 0], [0.82, 0.03], [1.04, 0.15], [R, 0.29], [R - 0.02, 0.34], [R - 0.07, 0.3]];
  m.at(0.95).lathe([[0, 0], ...(rich ? out : [out[0], out[3], out[5]])], n);
}
/** The white cloth it was wrapped in, spread out under it. */
const wrapping = (m: Model, rich: boolean) => { const n = rich ? 12 : 4, p = (i: number, j: number): V => { const x = (i / n) * 2 - 1, z = (j / n) * 2 - 1, e = Math.max(Math.abs(x), Math.abs(z)); return [x * 2.1 * (1 - 0.08 * Math.sin(z * 5)), 0.03 + 0.05 * e * (1 + Math.sin(x * 8 + z * 5) * Math.sin(z * 7 - x * 3)) * (rich ? 1 : 0.6), z * 2.1 * (1 - 0.08 * Math.sin(x * 4 + 1))]; }; m.lined((q) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) q.at(0.95 + 0.07 * (rich ? chance(i, j) : 0.5)).quad(p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j)); }, 0.7); };

// ---------- Rhuidean's litter ----------
/** Three rings on edge, met at one point like the leaves of clover. */
const ring = (m: Model, rich: boolean) => { const n = rich ? 48 : 12, R = 3.5, r = 0.2, s = rich ? 8 : 4; const rings = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU; return round(s, r, r * 1.25, 0.39).map(([u, v]): V => [(R + u) * Math.cos(a), R + r + (R + u) * Math.sin(a), v]); }); skin(m, [...rings, rings[0]].reverse(), { ends: 'none', tone: (i) => 0.9 + 0.1 * (i % 3) }); };
/** Plain blocks of crystal, cut to sit in. */
const chair = (m: Model, rich: boolean) => {
  const slab = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, lean = 0) => { if (!rich) { const b = (y: number, z: number, x: number): V => [x, y, z - lean * (y - y0)], q = (Y0: number, Z0: number, Y1: number, Z1: number) => m.quad(b(Y0, Z0, x0), b(Y0, Z0, x1), b(Y1, Z1, x1), b(Y1, Z1, x0)); m.at(1); q(y0, z1, y1, z1); q(y1, z1, y1, z0); q(y1, z0, y0, z0); q(y0, z0, y0, z1); m.quad(b(y0, z1, x1), b(y0, z0, x1), b(y1, z0, x1), b(y1, z1, x1)).quad(b(y0, z0, x0), b(y0, z1, x0), b(y1, z1, x0), b(y1, z0, x0)); return; }
    const c = 0.07, f = (y: number, k: number): V[] => [[x1 - k, z0], [x1, z0 + k], [x1, z1 - k], [x1 - k, z1], [x0 + k, z1], [x0, z1 - k], [x0, z0 + k], [x0 + k, z0]].map(([x, z]): V => [x, y, z - lean * (y - y0)]).reverse() as V[]; skin(m, [f(y0, c), f(y1 - c, c), f(y1, c * 2.4)], { tone: (i) => 0.9 + 0.1 * (i % 3) }); };
  slab(-0.95, 0, -0.85, -0.7, 2.15, 0.85); slab(0.7, 0, -0.85, 0.95, 2.15, 0.85); slab(-0.7, 0.55, -0.8, 0.7, 1.45, 0.8); slab(-0.95, 1.2, -0.85, 0.95, 4, -0.58, 0.14);
};

/** A stand for a sword, made by people with more gold than sense. */
function stand(m: Model, rich: boolean) {
  const post = (s: number) => { if (!rich) { m.at(1).lathe([[0.45, 0.9], [0.32, 2.2], [0.36, 4.35], [0, 5.6]], 5, undefined, s * 2.3, -0.3); return; } m.at(1).lathe([[0.52, 0.9], [0.5, 1.05], [0.3, 1.25], [0.24, 2.2], [0.34, 3.1], [0.5, 3.3], [0.28, 3.5], [0.3, 4.2], [0.44, 4.35], [0.2, 4.7], [0.34, 5], [0.2, 5.35], [0, 5.6]], 12, [0.8, 1.05, 0.95, 1.1, 0.85, 1.1, 0.9, 1.05, 0.9, 1.1, 1, 1.1], s * 2.3, -0.3); };
  m.at(0.9).box(-3, 0, -1.3, 3, 0.45, 1.3, 'b').at(1).box(-2.8, 0.45, -1.1, 2.8, 0.9, 1.1, 'b').at(0.82).box(-2.3, 0.9, -0.62, 2.3, 3.6, -0.36, 'b'); post(-1); post(1);
  // The back climbs in scrolls to a rising sun, as a throne's might.
  const crest: P2[] = Array.from({ length: rich ? 17 : 7 }, (_, i, l = rich ? 16 : 6) => { const u = (i / l) * 2 - 1; return [u * 2.3, 3.6 + 2.2 * Math.cos(u * 1.45) + (rich ? 0.13 * Math.abs(Math.sin(u * 14)) : 0.06)]; });
  m.at(1.02).plate([[2.3, 3.5], ...crest.reverse(), [-2.3, 3.5]], -0.6, -0.36, true);
  for (const s of [-1, 1]) m.at(1.1).beam([s * 1.1, 3.3, -0.4], [s * 1.1, 3.05, 0.5], 0.3, 0.26).beam([s * 1.1, 3.05, 0.5], [s * 1.1, 3.5, 0.72], 0.26, 0.24);
  if (!rich) return;
  for (let i = 0; i < 15; i++) { const a = (i / 14) * Math.PI; m.at(1.15).beam([0.5 * Math.cos(a), 4.1 + 0.5 * Math.sin(a), -0.3], [(1.9 - 0.5 * (i % 2)) * Math.cos(a) * 1.05, 4.1 + (1.45 - 0.35 * (i % 2)) * Math.sin(a), -0.3], 0.12, 0.1); }
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 15; i++) { const p = (k: number): V => { const t = k / 15, r = 0.62 * (1 - 0.8 * t), a = t * 9 + (j ? Math.PI : 0); return [s * (1.15 + r * Math.cos(a)), 1.65 + j * 1.05 + r * 0.7 * Math.sin(a), -0.3]; }; m.at(1.1).beam(p(i), p(i + 1), 0.11, 0.1, false); }
  for (let i = 0; i < 19; i++) m.at(i % 2 ? 1.12 : 0.9).box(-2.72 + i * 0.3, 0.52, 1.1, -2.56 + i * 0.3, 0.82, 1.18, 'k');
}
/** The stones set in it, for one colour: 0 or 1. */
const gems = (m: Model, rich: boolean, of: number) => { const put = (x: number, y: number, z: number, r: number) => { m.at(1).plate(round(rich ? 8 : 4, r, r, 0.2).map(([u, v]): P2 => [x + u, y + v]), z, z + r * 0.35); }; for (let i = 0; i < 10; i++) if (i % 2 === of) put(-2.47 + i * 0.55, 0.23, 1.3, 0.1); put(of ? 0 : -1.5, of ? 4.3 : 4.35, -0.24, of ? 0.3 : 0.14); if (!of) put(1.5, 4.35, -0.24, 0.14); for (const s of [-1, 1]) put(s * 1.15, of ? 1.65 : 2.7, -0.24, 0.13); };

export const parts: Forms = {
  callandor: both([0.86, LONG, 0.13], (m, rich) => sword(m, rich, 1, (p) => p), { stretch: 1.2 }),
  /** Driven halfway into stone, hilt up. */
  'callandor-sunk': both([0.86, FLOOR, 0.13], (m, rich) => sword(m, rich, HALF, ([x, y, z]) => [-x, FLOOR - y, z]), { stretch: 1.2 }),
  /** Lying on its stand, flat to whoever looks at it. */
  'callandor-laid': both([LONG, 0.86, 0.13], (m, rich) => sword(m, rich, 1, ([x, y, z]) => [y - LONG / 2, 0.43 - x, z]), { stretch: 1.2 }),
  'sword-stand': both([6, 6, 2.6], stand), 'stand-gems': both([6, 6, 2.6], (m, r) => gems(m, r, 0)), 'stand-gems-b': both([6, 6, 2.6], (m, r) => gems(m, r, 1)),
  'sage-man': small([0.35, 1, 0.28], (m, r) => sage(m, r, true)), 'sage-woman': small([0.35, 1, 0.28], (m, r) => sage(m, r, false)),
  'sage-head-man': small([0.35, 1, 0.28], (m, r) => head({ hair: true, beard: true, seed: 2 })(m, r, [0, 7, 0.05], 0.15)), 'sage-head-woman': small([0.35, 1, 0.28], (m, r) => head({ hair: true, seed: 1 })(m, r, [0, 7.05, 0.05], 0.14)),
  'sage-ball': { size: [0.35, 1, 0.28], stretch: 2, fine: (m) => m.ball(BALL[0] * 0.1, BALL[1] * 0.1, BALL[2] * 0.1, BIG * 0.1, 28, 14), plain: (m) => m.ball(BALL[0] * 0.1, BALL[1] * 0.1, BALL[2] * 0.1, BIG * 0.1, 8, 5) },
  'redstone-doorway': both([6.1, 9.7, 2.5], doorway), 'joined-ring': both([7.4, 7.4, 0.5], ring), 'crystal-chair': both([1.9, 4, 1.7], chair, { stretch: 1.3 }),
  'bowl-clouds': both([2.24, 0.42, 2.24], (m, r) => bowl(m, r, false)), 'bowl-waves': both([2.24, 0.42, 2.24], (m, r) => bowl(m, r, true)), wrapping: both([4.2, 0.13, 4.2], wrapping),
  ...great, ...props,
};
