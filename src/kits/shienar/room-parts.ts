// What stands in the rooms of a Shienaran keep and nowhere else. Tables, chairs, beds and lamps are the furniture that all
// peoples share: src/kits/furniture. From the books: painted screens of hunts and battles, a tapestry as wide as a wall with a
// fight in a mountain pass, weapons and armour on racks, beds on tiled stoves, and rush torches far below (EotW 46; TGH 2, 3).
import type { Form, Forms } from '../format';
import { chance, type Model } from '../model';

type P = readonly [number, number];
const TAU = Math.PI * 2;
const two = (size: Form['size'], make: (m: Model, rich: boolean) => unknown, stretch: Form['stretch'] = 1.5): Form => ({ size, stretch, fine: (m) => { make(m, true); }, plain: 'bare' });
/** The same part when it also stands on the outside of a house, with a few planes for afar. */
const outdoors = (form: Form, plain: (m: Model) => unknown): Form => ({ ...form, plain: (m) => { plain(m); } });
const sheet = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** A flat shape without a hollow corner, seen from +z. */
const flat = (m: Model, z: number, points: readonly P[]) => {
  const turn = points.reduce((s, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return s + x * v - u * y; }, 0), q = turn < 0 ? [...points].reverse() : points;
  for (let i = 1; i < q.length - 1; i++) m.tri([...q[0], z], [...q[i], z], [...q[i + 1], z]);
  return m;
};
const oval = (x: number, y: number, rx: number, ry: number, n = 8, lean = 0): P[] => Array.from({ length: n }, (_, i): P => { const a = (i / n) * TAU, u = rx * Math.cos(a), v = ry * Math.sin(a); return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)]; });
/** A line with a width. */
const stroke = (m: Model, z: number, [x0, y0]: P, [x1, y1]: P, w: number) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, u = (-(y1 - y0) / d) * w * 0.5, v = ((x1 - x0) / d) * w * 0.5; return flat(m, z, [[x0 + u, y0 + v], [x0 - u, y0 - v], [x1 - u, y1 - v], [x1 + u, y1 + v]]); };

// ---------- The battle in the pass: 24 by 13, layer over layer as it is woven ----------
const BW = 24, BH = 13;
/** A rider with a lance, in full career towards +x. */
const rider = (m: Model, x: number, y: number, k: number, lance: number) => {
  const at = (u: number, v: number): P => [x + u * k, y + v * k], z = 0.16;
  m.at(0.72); flat(m, z, oval(x, y + 1.15 * k, 0.95 * k, 0.42 * k)); flat(m, z, [at(0.55, 1.25), at(0.95, 1.05), at(1.5, 1.95), at(1.2, 2.1)]); flat(m, z, [at(1.15, 2.15), at(1.35, 1.85), at(1.95, 1.65), at(1.85, 1.9)]);
  for (const [u, du, v] of [[-0.75, -0.55, 0.15], [-0.5, -0.1, 0], [0.55, 0.55, 0.2], [0.75, 0.75, 0.55]] as const) stroke(m, z, at(u, 1), at(u + du, v), 0.2 * k);
  stroke(m, z, at(-0.9, 1.35), at(-1.5, 0.8), 0.16 * k);
  m.at(1.12); flat(m, z + 0.03, [at(-0.25, 1.4), at(0.3, 1.4), at(0.5, 2.3), at(-0.15, 2.35)]); flat(m, z + 0.03, oval(x + 0.25 * k, y + 2.62 * k, 0.21 * k, 0.26 * k, 7)); stroke(m, z + 0.03, at(0.12, 2.86), at(-0.1, 3.16), 0.1 * k); stroke(m, z + 0.03, at(0, 1.5), at(0.35, 0.75), 0.24 * k);
  m.at(1.3); stroke(m, z + 0.06, at(-0.9, 1.9 - lance), at(2.9, 2.1 + lance), 0.08 * k);
};
/** A Trolloc: taller than a man on foot, horned or snouted, with a hooked sword. It faces -x. */
const trolloc = (m: Model, x: number, y: number, k: number, kind: number) => {
  const at = (u: number, v: number): P => [x + u * k, y + v * k], z = 0.16;
  m.at(0.9); stroke(m, z, at(-0.3, 1.2), at(-0.5, 0), 0.32 * k); stroke(m, z, at(0.25, 1.2), at(0.45, 0), 0.32 * k); flat(m, z, [at(-0.45, 1), at(0.45, 1), at(0.7, 2.1), at(0.2, 2.45), at(-0.6, 2.1)]);
  flat(m, z, oval(x - 0.25 * k, y + 2.55 * k, 0.34 * k, 0.32 * k, 7)); flat(m, z, [at(-0.5, 2.7), at(-0.5, 2.35), at(-0.95, kind % 2 ? 2.15 : 2.4), at(-0.9, 2.5)]);
  if (kind % 3) for (const s of [-1, 1]) flat(m, z, [at(-0.25 + s * 0.2, 2.75), at(-0.25 + s * 0.05, 2.85), at(-0.25 + s * 0.6, 3.3)]);
  m.at(1.2); stroke(m, z + 0.03, at(-0.5, 2), at(-1.1, 1.75 + 0.3 * (kind % 2)), 0.22 * k); stroke(m, z + 0.03, at(-1.1, 1.6), at(-1.35, 3), 0.1 * k); stroke(m, z + 0.03, at(-1.35, 3), at(-1.75, 3.1), 0.12 * k);
};
/** Waves of cloth: its hem isn't straight, and folds run down it. */
const cloth = (m: Model, w: number, h: number, n: number, z = 0.02) => { for (let i = 0; i < n; i++) { const x0 = -w / 2 + (w * i) / n, x1 = x0 + w / n; m.at(i % 2 ? 0.96 : 1.02).quad([x0, 0, z], [x1, 0, z], [x1, h, z], [x0, h, z]); } };

export const roomParts: Forms = {
  /** The door of a hall that one can walk into: all its faces look out. Two stout leaves, strapped with iron, in a frame of stone. */
  'hall-door': outdoors(two([5.6, 8.6, 0.5], (m) => {
    m.at(1.15).quad([-2.8, 0, 0.02], [-2.5, 0, 0.02], [-2.5, 8.6, 0.02], [-2.8, 8.6, 0.02]).quad([2.5, 0, 0.02], [2.8, 0, 0.02], [2.8, 8.6, 0.02], [2.5, 8.6, 0.02]).quad([-2.5, 8.3, 0.02], [2.5, 8.3, 0.02], [2.5, 8.6, 0.02], [-2.5, 8.6, 0.02]);
    for (let i = 0; i < 8; i++) m.at(0.84 + 0.16 * chance(i, 2)).quad([-2.5 + i * 0.625, 0, 0.04], [-1.91 + i * 0.625, 0, 0.04], [-1.91 + i * 0.625, 8.3, 0.04], [-2.5 + i * 0.625, 8.3, 0.04]);
    for (const y of [1, 3.9, 6.8]) { m.at(0.34).quad([-2.5, y, 0.08], [2.5, y, 0.08], [2.5, y + 0.5, 0.08], [-2.5, y + 0.5, 0.08]); for (let i = 0; i < 8; i++) { const x = -2.19 + i * 0.625; m.at(0.6).quad([x - 0.09, y + 0.16, 0.12], [x + 0.09, y + 0.16, 0.12], [x + 0.09, y + 0.34, 0.12], [x - 0.09, y + 0.34, 0.12]); } }
    m.at(0.3).quad([0.1, 4.6, 0.12], [0.4, 4.6, 0.12], [0.4, 5.3, 0.12], [0.1, 5.3, 0.12]);
  }, 1.3), (m) => { sheet(m.at(0.9), -2.8, 0, 2.8, 8.6, 0.04); for (const y of [1, 3.9, 6.8]) sheet(m.at(0.34), -2.5, y, 2.5, y + 0.5, 0.1); }),
  /** A bare wall with no back, for an arch that has been walled up round a smaller door. */
  'flat-wall': outdoors(two([11, 17, 0.1], (m) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const s = j % 2 ? 1.1 : 0, x0 = Math.max(-5.5, -5.5 + i * 2.75 - s), x1 = Math.min(5.5, -5.5 + (i + 1) * 2.75 - s); if (x1 - x0 < 0.2) continue; m.at(0.9 + 0.14 * chance(i, j)).quad([x0 + 0.05, j * 2.125 + 0.05, 0.05], [x1 - 0.05, j * 2.125 + 0.05, 0.05], [x1 - 0.05, j * 2.125 + 2.07, 0.05], [x0 + 0.05, j * 2.125 + 2.07, 0.05]); } m.at(0.62).quad([-5.5, 0, 0], [5.5, 0, 0], [5.5, 17, 0], [-5.5, 17, 0]); }), (m) => sheet(m.at(0.97), -5.5, 0, 5.5, 17, 0.05)),
  'battle-cloth': two([BW, BH, 0.1], (m) => cloth(m, BW, BH, 24), [2, 1.4, 2]),
  'battle-peaks': two([BW, BH, 0.1], (m) => {
    for (const s of [-1, 1]) for (const [x, w, h, t] of [[11.4, 3.4, 11.6, 0.8], [9.2, 3.2, 9.6, 1], [6.6, 2.8, 7.4, 0.86], [4.4, 2.2, 5.6, 1.06]] as const) { const z = 0.05 + (12 - h) * 0.006, c = s * x; m.at(t); flat(m, z, [[Math.max(-11.6, c - w), 2.4], [Math.min(11.6, c + w), 2.4], [Math.min(11.6, Math.max(-11.6, c + s * 0.3)), h]]); m.at(1.5); const tip = Math.min(11.6, Math.max(-11.6, c + s * 0.3)); flat(m, z + 0.004, [[tip - (s > 0 || x < 11 ? 0.55 : 0), h - 1.9], [tip + (s < 0 || x < 11 ? 0.55 : 0), h - 1.9], [tip, h]]); }
    m.at(0.7); flat(m, 0.1, [[-11.6, 0.6], [11.6, 0.6], [11.6, 2.5], [0, 3.1], [-11.6, 2.5]]);
  }, [2, 1.4, 2]),
  'battle-riders': two([BW, BH, 0.3], (m) => { for (const [x, y, k, l] of [[-9.3, 1.1, 1.15, 0.2], [-5.9, 0.9, 1.3, -0.1], [-2.2, 1, 1.25, 0.1], [-7.8, 4.2, 0.85, 0.15], [-4.6, 4.3, 0.85, 0], [-1.7, 4.2, 0.8, 0.2]] as const) rider(m, x, y, k, l); m.at(1.1); stroke(m, 0.2, [-9.9, 4.2], [-9.9, 9.6], 0.14); flat(m, 0.2, [[-9.8, 9.5], [-9.8, 7.5], [-6.9, 7.9], [-6.6, 8.9]]); }, [2, 1.4, 2]),
  'battle-trollocs': two([BW, BH, 0.3], (m) => { for (const [i, [x, y, k]] of ([[3.4, 1, 1.25], [5.7, 0.9, 1.35], [8.2, 1.1, 1.2], [10.3, 1, 1.15], [4.6, 4.3, 0.85], [6.7, 4.2, 0.9], [8.9, 4.3, 0.8]] as const).entries()) trolloc(m, x, y, k, i); /* and a Myrddraal, whose cloak hangs straight */ m.at(0.5); flat(m, 0.26, [[1.1, 1], [2.3, 1], [1.95, 4.2], [1.45, 4.2]]); flat(m, 0.26, oval(1.65, 4.5, 0.3, 0.4, 7)); m.at(1.5); stroke(m, 0.28, [1.2, 3], [0, 4.6], 0.1); }, [2, 1.4, 2]),
  'battle-border': two([BW, BH, 0.2], (m) => { m.at(1); for (const [x0, y0, x1, y1] of [[-12, 0, 12, 0.5], [-12, 12.5, 12, 13], [-12, 0.5, -11.6, 12.5], [11.6, 0.5, 12, 12.5]] as const) m.quad([x0, y0, 0.18], [x1, y0, 0.18], [x1, y1, 0.18], [x0, y1, 0.18]); m.at(0.7).box(-12.3, 13 - 0.05, 0, 12.3, 13.15 - 0.15, 0.2, 'k'); }, [2, 1.4, 2]),

  /** A folding screen of silk, in three leaves. */
  'screen-frame': two([7.2, 6.4, 1.3], (m) => { for (let i = 0; i < 3; i++) { const [a, b] = [-3.5 + i * 2.35, -1.15 + i * 2.35], [za, zb] = i % 2 ? [0.55, -0.55] : [-0.55, 0.55]; for (const y of [0.35, 1.5, 6.1]) m.at(0.95).beam([a, y, za], [b, y, zb], 0.16, 0.12); for (const [x, z] of [[a, za], [b, zb]]) m.at(0.85).box(x - 0.08, 0, z - 0.08, x + 0.08, 6.3, z + 0.08, 'b'); } }, 1.3),
  'screen-cloth': two([7.2, 6.4, 1.3], (m) => m.lined((o) => { for (let i = 0; i < 3; i++) { const [a, b] = [-3.5 + i * 2.35, -1.15 + i * 2.35], [za, zb] = i % 2 ? [0.55, -0.55] : [-0.55, 0.55]; o.at(0.9 + 0.08 * (i % 2)).quad([a, 1.5, za], [b, 1.5, zb], [b, 6.1, zb], [a, 6.1, za]).at(0.78).quad([a, 0.35, za], [b, 0.35, zb], [b, 1.5, zb], [a, 1.5, za]); } }, 0.95), 1.3),
  /** What is painted on it: reeds, hills, and a stag that runs from two hounds. */
  'screen-cloth-hunt': two([7.2, 6.4, 1.3], (m) => {
    // Its points go on the leaf they fall on.
    const on = (pts: readonly P[]) => { const i = Math.min(2, Math.max(0, Math.floor((pts.reduce((s, p) => s + p[0], 0) / pts.length + 3.5) / 2.35))), a = -3.5 + i * 2.35, q: P[] = pts.map(([x, y]) => [Math.min(a + 2.2, Math.max(a + 0.15, x)), y]), turn = q.reduce((s, [x, y], j) => { const [u, v] = q[(j + 1) % q.length]; return s + x * v - u * y; }, 0), o = turn < 0 ? [...q].reverse() : q, z = (x: number) => { const t = (x - a) / 2.35; return (i % 2 ? 0.55 - 1.1 * t : -0.55 + 1.1 * t) + 0.03; }; for (let j = 1; j < o.length - 1; j++) m.tri([o[0][0], o[0][1], z(o[0][0])], [o[j][0], o[j][1], z(o[j][0])], [o[j + 1][0], o[j + 1][1], z(o[j + 1][0])]); };
    const line = ([x0, y0]: P, [x1, y1]: P, w: number) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, u = (-(y1 - y0) / d) * w * 0.5, v = ((x1 - x0) / d) * w * 0.5; on([[x0 + u, y0 + v], [x0 - u, y0 - v], [x1 - u, y1 - v], [x1 + u, y1 + v]]); };
    m.at(1); for (const [x, y, k] of [[2.3, 3, 0.9], [-0.1, 2.5, 0.55], [-2.2, 2.3, 0.55]] as const) { on(oval(x, y, 0.85 * k, 0.34 * k)); line([x + 0.6 * k, y + 0.1 * k], [x + 1 * k, y + 0.75 * k], 0.24 * k); on(oval(x + 1.08 * k, y + 0.85 * k, 0.26 * k, 0.14 * k, 6)); for (const [u, du] of [[-0.6, -0.5], [-0.4, -0.15], [0.45, 0.35], [0.6, 0.6]]) line([x + u * k, y - 0.1 * k], [x + (u + du) * k, y - 0.95 * k], 0.11 * k); if (k > 0.8) for (const s of [0, 1]) { line([x + 0.95 * k, y + 0.95 * k], [x + (0.7 - s * 0.35) * k, y + 1.6 * k], 0.07); line([x + (0.8 - s * 0.15) * k, y + 1.3 * k], [x + (1 - s * 0.2) * k, y + 1.7 * k], 0.06); } }
    for (let i = 0; i < 16; i++) { const x = -3.3 + i * 0.44, h = 0.5 + 0.9 * chance(i, 4); line([x, 1.55], [x + 0.25 * (chance(i, 6) - 0.5), 1.55 + h], 0.05); }
  }, 1.3),

  /** Two swords, a mace and a kite-shaped shield on a rack on the wall. */
  'arms-rack': two([5.4, 8.4, 0.9], (m) => {
    for (const y of [5.4, 6.8]) { m.at(0.8).slab(-2.6, y, 0, 2.6, y + 0.35, 0.16); for (const x of [-2, 2]) m.at(0.9).box(x - 0.08, y + 0.05, 0.16, x + 0.08, y + 0.2, 0.55, 'k'); }
    for (const s of [-1, 1]) m.at(0.85).slab(s * 2.4 - 0.15, 0.2, 0, s * 2.4 + 0.15, 7.6, 0.12);
  }),
  'arms-steel': two([7.4, 8.4, 0.9], (m) => {
    for (const [y, x0, x1, grip] of [[7.15, -2, 3.6, 1.5], [5.75, -1.6, 2.1, 0.75]] as const) { m.at(1.25).plate([[x0, y - 0.11], [x1 - 0.4, y - 0.09], [x1, y], [x1 - 0.4, y + 0.09], [x0, y + 0.11]], 0.3, 0.38, true).at(0.95).box(x0 - 0.14, y - 0.5, 0.24, x0, y + 0.5, 0.44).at(0.6).box(x0 - grip, y - 0.07, 0.27, x0 - 0.14, y + 0.07, 0.41).at(1).box(x0 - grip - 0.18, y - 0.12, 0.24, x0 - grip, y + 0.12, 0.44); }
    m.at(0.8).beam([1.5, 4.9, 0.3], [1.9, 2.5, 0.3], 0.13, 0.13); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; m.at(1.1).beam([1.45, 5.05, 0.34], [1.45 + 0.36 * Math.cos(a), 5.05 + 0.36 * Math.sin(a), 0.34], 0.1, 0.1); } m.at(1.05).stone(1.45, 5.05, 0.27, 0.27, 0.6, 8);
  }),
  'kite-shield': two([2.6, 4.2, 0.5], (m) => { const edge: P[] = [[0, 0], [0.75, 1.3], [1.2, 2.6], [1.05, 3.6], [0.55, 4.1], [0, 4.2], [-0.55, 4.1], [-1.05, 3.6], [-1.2, 2.6], [-0.75, 1.3]]; m.at(1).plate(edge, 0, 0.24, true); m.at(1.15); for (let i = 0; i < edge.length; i++) { const [a, b] = [edge[i], edge[(i + 1) % edge.length]], k = 0.88, c = (p: P): P => [p[0] * k, 2.2 + (p[1] - 2.2) * k]; m.quad([...a, 0.27], [...b, 0.27], [...c(b), 0.27], [...c(a), 0.27]); } }),
  'three-foxes': two([2.6, 4.2, 0.5], (m) => { for (const [x, y] of [[-0.48, 2.75], [0.48, 2.75], [0, 1.55]]) { m.at(1); flat(m, 0.3, oval(x, y, 0.36, 0.13, 7)); flat(m, 0.3, [[x + 0.24, y], [x + 0.36, y + 0.06], [x + 0.58, y + 0.2], [x + 0.36, y + 0.36]]); flat(m, 0.3, [[x - 0.3, y + 0.06], [x - 0.52, y + 0.42], [x - 0.7, y + 0.34], [x - 0.5, y - 0.02]]); for (const u of [-0.24, -0.12, 0.16, 0.26]) stroke(m, 0.3, [x + u, y], [x + u * 1.4, y - 0.32], 0.07); } }),
  /** A suit of plate and mail on a stand, as one would wear it, with a crest like a crescent moon on the helmet. */
  'armor-suit': two([2.9, 6.9, 1.7], (m) => {
    m.at(0.55).box(-0.1, 0, -0.1, 0.1, 5, 0.1, 'bt').box(-0.8, 0, -0.5, 0.8, 0.14, 0.5, 'b');
    m.at(0.95).lathe([[0.78, 2.7], [0.6, 3.3], [0.72, 3.9], [0.82, 4.5], [0.6, 4.95], [0.26, 5.1]], 12, [0.75, 1, 1.1, 1.15, 1]); m.at(0.7).lathe([[0.95, 1.9], [0.8, 2.8]], 12, [0.72, 0.85]);
    for (const s of [-1, 1]) { m.at(1.12).lathe([[0.16, 4.2], [0.46, 4.35], [0.44, 4.75], [0.1, 5]], 8, [0.8, 1.1, 1.15], s * 0.98, 0); for (const [y0, y1, r] of [[3.1, 4.2, 0.24], [2.35, 3.05, 0.22]]) m.lathe([[r * 0.8, y0], [r, (y0 + y1) / 2], [r * 0.85, y1]], 7, [0.85, 1.05], s * 1.06, 0.04); for (const [y0, y1, r] of [[1.15, 2.1, 0.3], [0.2, 1.05, 0.25]]) m.lathe([[r * 0.85, y0], [r, (y0 + y1) / 2], [r * 0.8, y1]], 8, [0.85, 1.05], s * 0.42, 0.06); m.at(0.9).box(s * 0.42 - 0.18, 0.14, -0.15, s * 0.42 + 0.18, 0.34, 0.66); }
    m.at(1.1).lathe([[0.36, 5.12], [0.43, 5.5], [0.4, 5.9], [0.22, 6.2], [0, 6.28]], 12, [0.85, 1, 1.1, 1.15]); m.at(0.2).box(-0.28, 5.55, 0.3, 0.28, 5.64, 0.45); for (let i = 0; i < 8; i++) { const p = (t: number, r: number): P => [r * Math.sin(t), 6.5 - r * Math.cos(t)], a = -1.25 + (i / 8) * 2.5, b = a + 2.5 / 8, w = (t: number) => 0.5 - 0.17 * Math.cos(t * 1.25); const q = [p(a, 0.5), p(b, 0.5), p(b, w(b)), p(a, w(a))] as const; m.at(1.35).lined((o) => o.quad([...q[0], 0.42], [...q[1], 0.42], [...q[2], 0.42], [...q[3], 0.42]), 1); }
  }, 1.2),

  /** A bed's platform: a low stove with tiles round it and a small fire door at its foot. Bedding goes on it, 1.6 up. */
  'stove-bed': two([4.6, 1.6, 7.2], (m) => {
    m.at(0.6).box(-2.2, 0, -3.5, 2.2, 1.45, 3.5, 'b').at(1).box(-2.3, 1.45, -3.6, 2.3, 1.6, 3.6);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) { const z = -3.45 + i * 0.99, y = 0.08 + j * 0.68, x = s * 2.22, q = [[x, y, z], [x, y, z + 0.93], [x, y + 0.62, z + 0.93], [x, y + 0.62, z]] as [number, number, number][]; m.at(0.94 + 0.18 * chance(i, j + 5 * s)); if (s < 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { if ((i === 1 || i === 2) && !j) continue; const x = -2.15 + i * 1.085, y = 0.08 + j * 0.68; m.at(0.94 + 0.18 * chance(i, j + 31)).quad([x, y, 3.52], [x + 1.02, y, 3.52], [x + 1.02, y + 0.62, 3.52], [x, y + 0.62, 3.52]); }
    m.at(0.3).slab(-0.6, 0.1, 3.5, 0.6, 0.7, 3.6).at(0.75).slab(-0.08, 0.36, 3.6, 0.08, 0.44, 3.68);
  }, 1.3),
  wardrobe: two([4.4, 7.2, 2], (m) => { m.at(0.92).box(-2.1, 0.3, 0, 2.1, 6.9, 1.8, 'k').at(1.05).box(-2.2, 6.9, 0, 2.2, 7.2, 1.95, 'k').box(-2.2, 0, 0, 2.2, 0.3, 1.9, 'kb'); for (const s of [-1, 1]) { m.at(1.04).slab(s > 0 ? 0.03 : -2, 0.5, 1.8, s > 0 ? 2 : -0.03, 6.7, 1.88); m.at(0.86).slab(s > 0 ? 0.35 : -1.68, 0.9, 1.88, s > 0 ? 1.68 : -0.35, 6.3, 1.92).at(0.4).slab(s * 0.18 - 0.05, 3.4, 1.88, s * 0.18 + 0.05, 3.8, 2); } }, 1.2),
  /** A bundle of rushes, burning in an iron ring on the wall. The flame is another part. */
  'rush-torch': two([0.6, 2.6, 1], (m) => { m.at(0.6).slab(-0.12, 0.5, 0, 0.12, 1.3, 0.06).beam([0, 0.9, 0.05], [0, 1, 0.5], 0.1, 0.1).at(1).beam([0, 0, 0.4], [0, 2.3, 0.75], 0.2, 0.2).at(0.35).beam([0, 2.15, 0.73], [0, 2.5, 0.78], 0.26, 0.26); }),
  sacks: two([6, 2.9, 3], (m) => { for (const [i, [x, y, z]] of ([[-2, 0, -0.5], [0, 0, -0.6], [2, 0, -0.5], [-1.1, 0, 0.9], [1, 0, 1], [-1, 1.15, -0.5], [1, 1.15, -0.4], [0, 2, -0.3]] as const).entries()) { const t = 0.94 + 0.16 * chance(i, 7), h = i === 7 ? 0.85 : 1.15; m.lathe([[0.66, 0], [0.95, h * 0.3], [0.9, h * 0.7], [0.4, h], [0, h]].map(([r, v]): [number, number] => [r, y + v]), 8, [0.72 * t, 0.98 * t, 1.08 * t, 1.05 * t], x, z); } }, 1.5),
  /** Turnips and beets heaped on slats, in three tiers. */
  'root-rack': two([6, 5.2, 2.2], (m) => { for (const x of [-2.9, 2.9]) for (const z of [0.12, 2.05]) m.at(0.85).box(x - 0.1, 0, z - 0.1, x + 0.1, 5.2, z + 0.1, 'b'); for (const y of [0.5, 2.1, 3.7]) { for (let i = 0; i < 4; i++) m.at(0.95 + 0.1 * chance(i, 2)).box(-2.95, y, 0.1 + i * 0.52, 2.95, y + 0.1, 0.1 + i * 0.52 + 0.36); for (const z of [0.05, 2.1]) m.at(0.9).box(-2.9, y + 0.1, z - 0.04, 2.9, y + 0.42, z + 0.04); } }),
  'heaped-roots': two([5.6, 4.6, 2], (m) => { for (const y of [0.6, 2.2, 3.8]) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const k = i * 3 + j + y * 7, r = 0.26 + 0.08 * chance(k, 3); m.lathe([[0, 0], [r, r * 0.9], [r * 0.5, r * 1.7], [0, r * 1.8]].map(([a, b]): [number, number] => [a, y + b + 0.16 * chance(k, 5)]), 5, [0.7, 1, 1.15 - 0.3 * chance(k, 9)], -2.5 + i * 0.62 + 0.1 * chance(k, 1), 0.45 + j * 0.58); } }),
  /** The rim of a pool, tiled, 1.4 high. Water goes in it. */
  'pool-rim': two([26, 1.4, 18], (m) => {
    const [X, Z, t] = [13, 9, 1.3]; m.at(1.05);
    for (const [x0, z0, x1, z1] of [[-X, -Z, X, -Z + t], [-X, Z - t, X, Z], [-X, -Z + t, -X + t, Z - t], [X - t, -Z + t, X, Z - t]] as const) m.at(0.8).box(x0, 0, z0, x1, 1.28, z1, 'bt').at(1.08).box(x0, 1.28, z0, x1, 1.4, z1, 'b');
    for (const s of [-1, 1]) { for (let i = 0; i < 20; i++) m.at(0.92 + 0.26 * chance(i, s + 4) * (i % 2)).quad(...(([a, b, z]) => (s > 0 ? [[a, 0.1, z], [b, 0.1, z], [b, 1.2, z], [a, 1.2, z]] : [[b, 0.1, z], [a, 0.1, z], [a, 1.2, z], [b, 1.2, z]]) as [V3, V3, V3, V3])([-X + 0.05 + i * 1.298, -X + 0.05 + i * 1.298 + 1.22, s * (Z + 0.03)])); for (let i = 0; i < 14; i++) m.at(0.92 + 0.26 * chance(i, s + 9) * (i % 2)).quad(...(([a, b, x]) => (s < 0 ? [[x, 0.1, a], [x, 0.1, b], [x, 1.2, b], [x, 1.2, a]] : [[x, 0.1, b], [x, 0.1, a], [x, 1.2, a], [x, 1.2, b]]) as [V3, V3, V3, V3])([-Z + 0.05 + i * 1.28, -Z + 0.05 + i * 1.28 + 1.2, s * (X + 0.03)])); }
  }, 1.2),
  /** Straw on a floor of stone. */
  'straw-rug': two([9, 0.12, 7], (m) => { for (let i = 0; i < 150; i++) { const x = -4.2 + 8.4 * chance(i, 1), z = -3.2 + 6.4 * chance(i, 2), a = chance(i, 3) * TAU, l = 0.35 + 0.4 * chance(i, 4), c = Math.cos(a), s = Math.sin(a), y = 0.02 + 0.08 * chance(i, 5), w = 0.05; m.at(0.85 + 0.4 * chance(i, 6)).quad([x - c * l + s * w, y, z - s * l - c * w], [x - c * l - s * w, y, z - s * l + c * w], [x + c * l - s * w, y + 0.01, z + s * l + c * w], [x + c * l + s * w, y + 0.01, z + s * l - c * w]); } }, 2),
  /** Lines daubed on a wall by hand. Nobody can read them from here, which is as well. */
  'daubed-cloth': two([11, 5.4, 0.1], (m) => { for (let r = 0; r < 4; r++) { let x = -5.3; for (let i = 0; x < 4.9 - r * 0.4; i++) { const k = r * 40 + i, w = 0.2 + 0.24 * chance(k, 1), y = 4.6 - r * 1.25 + 0.12 * (chance(k, 2) - 0.5); m.at(0.8 + 0.4 * chance(k, 8)); if (chance(k, 3) < 0.84) { stroke(m, 0.05, [x, y], [x + 0.1 * (chance(k, 4) - 0.5), y + 0.72], 0.1); stroke(m, 0.05, [x, y + 0.72 * chance(k, 5)], [x + w, y + 0.72 * chance(k, 6)], 0.09); if (chance(k, 7) < 0.25) stroke(m, 0.05, [x + 0.05, y - 0.55 * chance(k, 9)], [x + 0.05, y + 0.1], 0.045); } x += w + 0.1; } } }, 1.6),
  /** White morningstars, cut and set in a flat vase. */
  morningstars: two([1.1, 0.8, 1.1], (m) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.1 + 0.4 * Math.sqrt(chance(i, 2)), x = r * Math.cos(a), z = r * Math.sin(a), y = 0.3 + 0.35 * chance(i, 5); m.at(0.45).beam([x * 0.4, 0, z * 0.4], [x, y, z], 0.03, 0.03, false).at(0.95 + 0.25 * chance(i, 6)).lathe([[0, y - 0.03], [0.11, y + 0.06], [0, y + 0.03]], 5, [0.8, 1.15], x, z); } }),
  /** Strings of beads in a doorway. */
  'bead-curtain': two([4.2, 7.6, 0.14], (m) => { m.at(0.8).box(-2.1, 7.45, -0.07, 2.1, 7.6, 0.07); for (let i = 0; i < 17; i++) { const x = -2 + i * 0.25; for (let j = 0; j < 9; j++) m.at(0.7 + 0.5 * ((i + j) % 2)).lathe([[0, 0.7 + j * 0.75], [0.05, 1.05 + j * 0.75], [0, 1.4 + j * 0.75]], 4, [0.9, 1.1], x, 0); } }, 1.4),
};
type V3 = [number, number, number];
