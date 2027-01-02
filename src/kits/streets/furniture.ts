// What stands in streets and squares when nobody is about: lamps, water, seats, monuments, signs and posts.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { ball, cloth, limb, skin, TAU } from '../travelers/shapes';
import { form, small } from './stalls';

/** A ring of `n` flat sides with a moulding, its first side facing +z. */
const ngon = (m: Model, profile: readonly (readonly [number, number])[], n: number, tones?: readonly number[]) => {
  const p = (k: number, i: number): V => { const a = ((i - 0.5) / n) * TAU + Math.PI / 2; return [(profile[k][0] / Math.cos(Math.PI / n)) * Math.cos(a), profile[k][1], (profile[k][0] / Math.cos(Math.PI / n)) * Math.sin(a)]; };
  for (let k = 1; k < profile.length; k++) for (let i = 0; i < n; i++) m.at(tones?.[k - 1] ?? 1).quad(p(k - 1, i + 1), p(k - 1, i), p(k, i), p(k, i + 1));
};
/** A standing figure in a long robe: rings with folds, a head, and arms given as bent lines. */
const figure = (m: Model, rich: boolean, arms: readonly (readonly V[])[], waist = 1) => {
  const line: [number, number][] = !rich ? [[1.9, 0], [1.1 * waist, 7.2], [1.25, 9.5], [0.4, 10.8]] : [[1.9, 0], [1.7, 1.2], [1.45, 3.4], [1.25 * waist, 6], [0.95 * waist, 7.3], [1.2, 8.7], [1.25, 9.6], [0.55, 10.35], [0.38, 10.9]];
  skin(m, rich ? 20 : 5, line.length - 1, (u, v) => { const [r, y] = line[Math.round(v * (line.length - 1))], a = u * TAU, f = rich && y < 7 ? 1 + 0.11 * Math.sin(a * 7 + y * 0.3) * (1 - y / 8) : 1; return [r * f * Math.cos(a), y, r * f * 0.78 * Math.sin(a)]; }, (u, v) => 0.95 + (rich && v < 0.6 ? 0.13 * Math.sin(u * TAU * 7) : 0));
  if (rich) ball(m, [0, 11.7, 0.1], [0.62, 0.85, 0.7], 10, 8, 1.03); else m.lathe([[0.6, 11.1], [0, 12.6]], 5);
  if (rich) { ball(m, [0, 11.95, -0.25], [0.76, 0.8, 0.72], 10, 6, 0.84); m.at(0.95).beam([0, 11.65, 0.74], [0, 11.5, 0.88], 0.22, 0.16); }
  for (const a of arms) limb(m, a.map(([x, y, z], i) => [x, y, z, 0.44 - 0.08 * i, 0.44 - 0.08 * i] as const), rich ? 7 : 3, 1);
};

export const furniture: Forms = {
  // ---------- Light ----------
  /** A tall pole with a lantern that a lamplighter reaches by ladder. The light in it is `flame`, at 13.3. */
  'lamp-pole': form([2, 16, 2], (m, rich) => {
    if (rich) m.lathe([[0.75, -0.6], [0.75, 0.7], [0.42, 1.2], [0.28, 2], [0.2, 12.6], [0.5, 13], [0.62, 13.15], [0, 13.15]], 10, [0.9, 1.1, 0.95, 1, 1.1, 1, 0.6]); else m.lathe([[0.75, -0.6], [0.7, 0.9], [0.28, 2], [0.2, 12.6], [0.62, 13.15], [0, 13.15]], 5, [0.9, 1, 1, 1.05, 0.6]);
    if (rich) { m.at(0.95).beam([-0.9, 11.4, 0], [0.9, 11.4, 0], 0.13, 0.13); for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) m.at(0.8).beam([x, 13.1, z], [x * 1.2, 15, z * 1.2], 0.1, 0.1, false); }
    m.lathe([[0.6, 15], [0.95, 15], [0.4, 15.7], [0.1, 15.85], [0, 16]], 4, [0.5, 1, 1.05, 1]);
  }),
  flame: small([0.8, 1.5, 0.8], (m, rich) => m.lathe([[0.3, 0], [0.38, 0.6], [0.2, 1.1], [0, 1.5]], rich ? 8 : 4), { stretch: 1.5 }),

  // ---------- Water ----------
  /** A wide basin with eight sides, as high as a seat. The water in it is `basin-water`. */
  basin: form([18, 2.6, 18], (m, rich) => ngon(m, rich ? [[9, -0.8], [9, 0.45], [8.5, 0.6], [8.35, 1.9], [8.8, 2.15], [8.8, 2.5], [8.7, 2.6], [7.6, 2.6], [7.5, 2.45], [7.5, 0.6]] : [[9, -0.8], [8.5, 0.6], [8.8, 2.6], [7.5, 2.6], [7.5, 0.6]], 8, rich ? [0.9, 1.08, 0.95, 0.85, 1.05, 1.1, 1.12, 0.9, 0.62] : [0.92, 0.95, 1.12, 0.62]), { stretch: 1.6 }),
  'basin-water': form([15.8, 0.3, 15.8], (m) => { const n = 8, p = (i: number): V => { const a = ((i - 0.5) / n) * TAU + Math.PI / 2; return [8.2 * Math.cos(a), 0.15, 8.2 * Math.sin(a)]; }; for (let i = 0; i < n; i++) m.at(1).tri([0, 0.15, 0], p(i + 1), p(i)); }, { stretch: 1.6 }),
  /** A stem with a bowl on it, for the middle of a basin. */
  'bowl-stem': form([7, 7, 7], (m, rich) => m.lathe(!rich ? [[1.6, 0], [0.7, 1.5], [0.75, 4], [3.4, 5.3], [0.6, 4.9], [0, 7]] : [[1.6, 0], [1.5, 0.9], [0.8, 1.4], [0.6, 2.8], [0.95, 3.5], [0.7, 4], [3.3, 5.1], [3.45, 5.4], [3.1, 5.4], [0.6, 4.8], [0.45, 6.3], [0.7, 6.7], [0, 7]], rich ? 16 : 8, !rich ? [0.95, 0.95, 0.72, 0.9, 1.05] : [0.9, 1.05, 0.95, 0.9, 1.05, 0.72, 1.1, 1.15, 0.8, 1, 1.05, 1.1]), { stretch: 1.5 }),
  /** Water that falls from its rim. */
  'bowl-water': form([8, 5.6, 8], (m, rich) => { const n = rich ? 20 : 8; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, w = (rich ? 0.3 : 0.5) * (TAU / n), p = (t: number, r: number, y: number): V => [r * Math.cos(t), y, r * Math.sin(t)]; const pts: [number, number][] = rich ? [[3.3, 5.45], [3.65, 5.2], [3.85, 3.4], [3.98, 0]] : [[3.3, 5.45], [3.98, 0]]; for (let k = 1; k < pts.length; k++) { const q = [p(a + w, ...pts[k]), p(a - w, ...pts[k]), p(a - w, ...pts[k - 1]), p(a + w, ...pts[k - 1])] as const; m.at(1.05 + 0.15 * (i % 2)).quad(q[0], q[1], q[2], q[3]).quad(q[2], q[1], q[0], q[3]); } } m.at(1).lathe([[3.1, 5.15], [0, 5.2]], rich ? 16 : 7); }, { stretch: 1.5, keep: 0.5 }),
  /** A small fountain on the wall of a house: a stone back, a trough, and a coping to stand a pot on. Its back is at z = 0. */
  'wall-fountain': form([7, 7.5, 3.8], (m, rich) => {
    m.at(0.97).plate([[-2.6, -0.5], [2.6, -0.5], [2.6, 5.4], [1.7, 6.8], [0, 7.5], [-1.7, 6.8], [-2.6, 5.4]], 0, 0.5, true);
    if (rich) { m.at(1.1).plate([[-1.7, 2.6], [1.7, 2.6], [1.7, 5], [1.1, 6], [0, 6.5], [-1.1, 6], [-1.7, 5]], 0.5, 0.64).at(0.84).plate([[-1.35, 2.9], [1.35, 2.9], [1.35, 4.9], [0.85, 5.7], [0, 6.1], [-0.85, 5.7], [-1.35, 4.9]], 0.64, 0.66); }
    for (const [x0, z0, x1, z1] of [[-3.3, 3, 3.3, 3.5], [-3.3, 0, -2.8, 3], [2.8, 0, 3.3, 3]]) m.at(0.95).box(x0, -0.6, z0, x1, 2.2, z1, 'b').at(1.1).box(x0 - 0.15, 2.2, z0 === 0 ? 0 : z0 - 0.1, x1 + 0.15, 2.5, z1 + 0.15);
  }),
  /** A fish with its mouth open. Its tail is in the wall at z = 0. */
  'bronze-fish': form([1.3, 1.7, 2], (m, rich) => { limb(m, [[0, 0.3, 0, 0.12, 0.3], [0, 0.5, 0.35, 0.4, 0.5], [0, 0.85, 0.95, 0.5, 0.6], [0, 0.95, 1.5, 0.36, 0.45], [0, 0.9, 1.85, 0.27, 0.34], [0, 0.88, 1.6, 0.16, 0.2]], rich ? 11 : 5, (u, v) => 0.92 + (rich ? 0.16 * Math.sin(u * 40) * Math.sin(v * 37) : 0)); if (rich) m.at(1).tri([0, 1.3, 0.5], [0.05, 1.7, 0.7], [0, 1.4, 1.3]).tri([0, 1.4, 1.3], [-0.05, 1.7, 0.7], [0, 1.3, 0.5]); }),
  /** Water from a spout: falls 2.6 ft, out from z = 0. */
  spout: small([0.5, 2.7, 1.1], (m, rich) => { const n = rich ? 6 : 2; for (let i = 0; i < n; i++) { const p = (t: number): V => [0, 2.7 - 2.7 * t * t, 1 * t]; m.at(1.1).beam(p(i / n), p((i + 1) / n), 0.22, 0.24, false); } }, { keep: 0.3 }),
  /** A hand pump: a post with a spout, a long handle, and a stone to stand a bucket on. */
  pump: form([3.4, 7.2, 4.4], (m, rich) => {
    m.at(0.95).lathe([[0.55, -0.5], [0.55, 5.6], [0.72, 5.75], [0.72, 6], [0, 6.5]], rich ? 8 : 4, [0.95, 1.1, 1.05, 1.1]);
    m.at(0.8).beam([0, 3.9, 0.4], [0, 3.6, 1.7], 0.4, 0.4).beam([0, 5, -0.4], [0, 5.3, -1], 0.24, 0.24).beam([0, 5.9, -0.5], [0, 2.6, -1.9], 0.2, 0.2); if (rich) for (const y of [1, 4.8]) m.at(0.5).lathe([[0.6, y], [0.62, y + 0.05], [0.62, y + 0.25], [0.6, y + 0.3]], 8);
    m.at(1.05).box(-1.2, -0.6, 0.9, 1.2, 0.7, 2.5, 'b');
  }),

  // ---------- For trade ----------
  /** The town's own scales: a beam on a post, with a pan at either end big enough for a sack. */
  balance: form([8.4, 8.2, 2.8], (m, rich) => {
    m.at(0.9).box(-0.9, -0.3, -0.9, 0.9, 0.4, 0.9, 'b').box(-0.22, 0.4, -0.22, 0.22, 7.9, 0.22, 'b'); if (rich) for (const s of [-1, 1]) m.at(0.8).beam([s * 0.8, 0.4, 0], [0, 2.2, 0], 0.22, 0.22);
    const y = (x: number) => 7.2 - x * 0.07;
    m.at(1.1).beam([-3.1, y(-3.1), 0.3], [3.1, y(3.1), 0.3], 0.34, 0.18);
    for (const s of [-1, 1]) { const x = s * 3, floor = y(x) - 5, n = rich ? 12 : 5; for (const [u, v] of rich ? [[-0.95, 0], [0.95, 0], [0, 0.95], [0, -0.95]] : [[-0.95, 0], [0.95, 0]]) m.at(0.6).beam([x, y(x), 0.3], [x + u, floor + 0.1, 0.3 + v], 0.07, 0.07, false); m.lathe(rich ? [[0, floor], [0.9, floor], [1.05, floor + 0.15], [0.95, floor + 0.15], [0, floor + 0.08]] : [[0, floor], [1.05, floor + 0.12], [0, floor + 0.1]], n, rich ? [0.7, 0.9, 1.2, 1] : [0.75, 1], x, 0.3); }
  }, { stretch: 1.2 }),
  /** A lead weight with its ring. */
  weights: small([2.6, 1.1, 0.9], (m, rich) => { for (const [x, k] of [[-0.9, 1], [0, 0.75], [0.75, 0.55]] as const) { m.lathe([[0.42 * k, 0], [0.36 * k, 0.75 * k], [0, 0.78 * k]], rich ? 8 : 4, [1, 1.15], x); if (rich) m.at(0.8).beam([x - 0.12 * k, 0.78 * k, 0], [x + 0.12 * k, k, 0], 0.07, 0.07); } }),

  // ---------- Seats, steps and posts ----------
  'stone-bench': small([7, 1.6, 2], (m, rich) => { m.at(1.05).box(-3.5, 1.2, -1, 3.5, 1.6, 1); if (rich) m.at(0.9).box(-3.35, 1.05, -0.88, 3.35, 1.2, 0.88, 't'); for (const x of [-2.4, 2.4]) { m.at(0.92).box(x - 0.5, -0.4, -0.75, x + 0.5, 1.05, 0.75, 'bt'); if (rich) m.at(1).box(x - 0.62, -0.4, -0.85, x + 0.62, 0.22, 0.85, 'b'); } }),
  /** Two steps of stone to get up on a horse from. */
  'mounting-block': small([2.6, 2.2, 3.6], (m, rich) => { m.at(0.96).box(-1.3, -0.5, -1.8, 1.3, 2.1, 0.1, 'bt').at(0.98).box(-1.2, -0.5, 0.1, 1.2, 1, 1.8, 'btk'); m.at(1.1).box(-1.35, 2.1, -1.85, 1.35, rich ? 2.2 : 2.18, 0.16).box(-1.25, 1, 0.16, 1.25, 1.1, 1.86); }),
  /** A stone post. Its iron ring is `ring`. */
  'hitching-stone': small([1.3, 4.3, 1.3], (m, rich) => m.lathe([[0.72, -0.8], [0.68, 0.6], [0.55, 0.8], [0.5, 3.6], [0.66, 3.75], [0.62, 4.1], [0, 4.3]], rich ? 8 : 4, [0.9, 1.08, 0.97, 1.05, 1, 1.1])),
  /** It hangs on a wall or a post at z = 0. */
  ring: small([0.9, 1.1, 0.4], (m, rich) => { const n = rich ? 12 : 6, p = (i: number): V => { const a = (i / n) * TAU; return [0.36 * Math.sin(a), 0.42 - 0.36 * Math.cos(a), 0.2]; }; for (let i = 0; i < n; i++) m.at(1).beam(p(i), p(i + 1), 0.11, 0.11, false); m.at(0.85).slab(-0.14, 0.7, 0, 0.14, 1.05, 0.26); }),
  /** A bay of walk made of planks, on sleepers, above the mud. People walk along x. */
  boardwalk: form([10, 1.05, 7], (m, rich) => {
    const n = rich ? 15 : 1;
    for (let i = 0; i < n; i++) { const a = -5 + (i * 10) / n, sag = rich ? 0.05 * chance(i, 81) : 0; m.at(0.9 + 0.22 * chance(i, 82)).box(a + (rich ? 0.03 : 0), 0.83, -3.5 + 0.12 * chance(i, 83) * +rich, a + 10 / n - (rich ? 0.03 : 0), 1.05 - sag, 3.5 - 0.12 * chance(i, 84) * +rich); }
    for (const z of [-2.7, 0, 2.7]) m.at(0.62).box(-5, 0.4, z - 0.2, 5, 0.83, z + 0.2, 'tb'); for (const x of [-4.2, 0, 4.2]) for (const z of [-2.7, 2.7]) m.at(0.55).box(x - 0.25, -1, z - 0.25, x + 0.25, 0.42, z + 0.25, 'tb');
  }, { stretch: [1.35, 1.4, 1.35] }),
  /** Planks laid over the mud where people cross. */
  planks: small([3.4, 0.35, 12], (m, rich) => { const n = rich ? 4 : 2; for (let i = 0; i < n; i++) { const w = 3.2 / n, x = -1.6 + i * w; m.at(0.9 + 0.2 * chance(i, 91)).box(x + 0.04, 0.02, -5.9 + 0.5 * chance(i, 92), x + w - 0.04, 0.24 + 0.06 * chance(i, 93), 5.9 - 0.5 * chance(i, 94), 'b'); } }),
  /** Split logs stacked crosswise to a wall, with a stake at each end. It can stand free. */
  woodpile: form([7, 3.9, 2.4], (m, rich) => {
    for (const x of [-3.35, 3.35]) for (const z of rich ? [-0.7, 0.7] : [0]) m.at(0.75).beam([x, -0.5, z], [x * 1.02, 3.9, z], 0.2, 0.2);
    if (!rich) { m.at(0.97).box(-3.2, 0, -1.12, 3.2, 3.2, 1.12, 'b'); return; }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 11 - (j % 2); i++) {
      const x = -2.92 + (i + (j % 2) / 2) * 0.585, y = 0.3 + j * 0.53, r = 0.29 + 0.03 * chance(i, j + 120), lean = chance(i, j + 130) * 6, out = 1.05 + 0.15 * chance(i, j + 140), n = 3 + (chance(i, j + 150) < 0.6 ? 2 : 0), t = 0.75 + 0.2 * chance(i, j + 160);
      const p = (k: number, z: number): V => { const a = lean + (k / n) * TAU; return [x + r * Math.cos(a), y + r * Math.sin(a), z]; };
      for (let k = 0; k < n; k++) { m.at(t * 0.85).quad(p(k, out), p(k, -out), p(k + 1, -out), p(k + 1, out)); if (k > 0 && k < n - 1) m.at(t * 1.45).tri(p(0, out), p(k, out), p(k + 1, out)).tri(p(0, -out), p(k + 1, -out), p(k, -out)); }
    }
  }),
  /** A tub of earth; what grows in it is `bush`. */
  tub: form([3.2, 2.2, 3.2], (m, rich) => { m.lathe([[1.2, 0], [1.55, 2.2], [1.4, 2.2], [1.35, 1.9], [0, 1.95]], rich ? 14 : 6, [0.95, 1.1, 0.6, 0.45]); if (rich) for (const y of [0.45, 1.6]) { const r = 1.2 + (0.35 * y) / 2.2; m.at(0.55).lathe([[r, y], [r + 0.07, y], [r + 0.11, y + 0.2], [r, y + 0.2]], 14); } }),
  bush: form([3.4, 3.2, 3.4], (m, rich) => { const n = rich ? 11 : 3; for (let i = 0; i < n; i++) { const a = i * 2.4, r = rich ? 0.95 * Math.sqrt((i + 0.5) / n) : 0.5; ball(m, [r * Math.cos(a), 1.5 + 0.9 * (1 - r) + 0.2 * chance(i, 95), r * Math.sin(a)], rich ? [0.62, 0.66, 0.62] : [1.05, 1.1, 1.05], rich ? 7 : 5, rich ? 5 : 3, (_, v) => 0.75 + 0.45 * v); } }),

  // ---------- Monuments ----------
  /** Steps and a die, for a figure. It is 6.5 high. */
  plinth: form([9, 6.5, 9], (m, rich) => { const b = (r: number, y0: number, y1: number, t: number) => m.at(t).box(-r, y0, -r, r, y1, r, 'b'); b(4.5, -0.8, 0.7, 0.95); b(3.8, 0.7, 1.4, 1); if (rich) { b(3.1, 1.4, 1.9, 1.06); b(2.9, 1.9, 2.15, 0.9); } b(2.65, rich ? 2 : 1.4, 5.6, 0.97); if (rich) { for (const t of [0, 1, 2, 3]) { const c = Math.cos(t * Math.PI / 2), s = Math.sin(t * Math.PI / 2), p = (x: number, y: number, z: number): V => [x * c - z * s, y, x * s + z * c]; m.at(1.08).quad(p(-1.9, 2.8, 2.72), p(1.9, 2.8, 2.72), p(1.9, 5, 2.72), p(-1.9, 5, 2.72)); } b(2.85, 5.55, 5.8, 0.92); } b(3.1, 5.8, 6.3, 1.05); b(2.5, 6.3, 6.5, 1.08); }, { stretch: 1.6 }),
  /** A queen with one arm held out to show the sea, or to bless. */
  'figure-hand': form([6, 13, 6], (m, rich) => figure(m, rich, [[[1, 9.5, 0], [1.9, 9, 1], [2.3, 9.9, 2.6]], [[-1, 9.5, 0], [-1.7, 7.7, 0.3], [-0.6, 6.9, 1.2]]], 0.85), { stretch: 2 }),
  /** A ruler with her right hand on the hilt of a sword and the other held out to point. The blade is `figure-sword`. */
  'figure-point': form([6, 13, 6], (m, rich) => figure(m, rich, [[[1.1, 9.5, 0], [2.1, 9.7, 1], [2.5, 10.3, 2.7]], [[-1.1, 9.5, 0], [-1.9, 7.9, 0.7], [-0.15, 7.3, 1.9]]], 0.95), { stretch: 2 }),
  /** Somebody with a great sword point down before them. Its blade is `figure-sword`. */
  'figure-guard': form([6, 13, 6], (m, rich) => figure(m, rich, [[[1.1, 9.5, 0], [1.9, 7.9, 0.7], [0.2, 7.2, 1.9]], [[-1.1, 9.5, 0], [-1.9, 7.9, 0.7], [-0.2, 7.4, 1.9]]], 1.1), { stretch: 2 }),
  'figure-sword': form([2, 8.4, 0.5], (m, rich) => { m.at(1.05).beam([0, 0, 0], [0, 6.4, 0], 0.16, 0.42).at(0.95).beam([-0.9, 6.5, 0], [0.9, 6.5, 0], 0.26, 0.24).at(0.8).beam([0, 6.6, 0], [0, 8, 0], 0.22, 0.22); ball(m, [0, 8.15, 0], [0.25, 0.25, 0.25], rich ? 8 : 4, rich ? 6 : 3, 1.1); }, { stretch: 2 }),
  /** A round foot for a figure, 5.4 high. */
  'pedestal-round': form([9, 5.4, 9], (m, rich) => m.lathe(rich ? [[4.5, -0.8], [4.5, 0.6], [3.9, 0.75], [3.9, 1.2], [3.3, 1.5], [3.1, 2], [3.1, 4.4], [3.3, 4.6], [3.6, 5], [3.6, 5.4], [0, 5.4]] : [[4.5, -0.8], [4.2, 1.1], [3.1, 1.8], [3.1, 4.5], [3.6, 5.4], [0, 5.4]], rich ? 28 : 9, rich ? [0.95, 1.1, 0.96, 1.08, 1, 0.97, 0.9, 1, 1.05, 1.08] : [0.97, 1.05, 0.97, 0.98, 1.08])),
  /** The spire of a monument: four sides that draw in to a point, with bands cut round it. */
  spire: form([6, 40, 6], (m, rich) => { const r = (y: number) => 3 - (2.1 * y) / 37, b = (y0: number, y1: number, k: number, t: number) => { const p = (y: number, i: number): V => { const q = r(y) * k, [x, z] = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i % 4]; return [x * q, y, z * q]; }; for (let i = 0; i < 4; i++) m.at(t).quad(p(y0, i), p(y0, i + 1), p(y1, i + 1), p(y1, i)); }; if (rich) for (let i = 0; i < 9; i++) { b(i * 4.1, i * 4.1 + 3.8, 1, 0.97 + 0.05 * (i % 2)); b(i * 4.1 + 3.8, i * 4.1 + 4.1, 0.94, 0.72); } else b(0, 37, 1, 0.97); for (let i = 0; i < 4; i++) { const [x, z] = [[-1, 1], [1, 1], [1, -1], [-1, -1]][i], [u, v] = [[1, 1], [1, -1], [-1, -1], [-1, 1]][i], q = r(36.9); m.at(1.1).tri([x * q, 36.9, z * q], [u * q, 36.9, v * q], [0, 40, 0]); } }, { stretch: 1.7 }),
  /** A tall round column for a figure to stand on. */
  pillar: form([8, 46, 8], (m, rich) => { m.at(0.96).box(-3.6, -0.8, -3.6, 3.6, 2, 3.6, 'b'); if (rich) m.lathe([[3.4, 2], [3.5, 2.7], [2.7, 3.4], [2.5, 4]], 20, [1.08, 1.05, 0.95]); else m.lathe([[3.45, 2], [2.5, 4]], 8); skin(m, rich ? 40 : 8, 1, (u, v) => { const a = u * TAU, r = (2.5 - 0.35 * v) * (rich && Math.round(u * 40) % 2 ? 0.93 : 1); return [r * Math.cos(a), 4 + 37 * v, r * Math.sin(a)]; }, (u) => (rich && Math.floor(u * 40) % 2 ? 0.86 : 1.02)); if (rich) m.lathe([[2.15, 41], [2.5, 41.5], [2.3, 42], [3.3, 43.6], [3.3, 44]], 20, [1.05, 0.85, 1.05, 1.1]); else m.lathe([[2.15, 41], [3.3, 44]], 8); m.at(1.05).box(-3.7, 44, -3.7, 3.7, 46, 3.7); }, { stretch: 1.6 }),

  // ---------- Signs and lines ----------
  /** A post with three arms, for where roads part. */
  signpost: form([7, 10, 7], (m, rich) => { m.at(0.85).beam([0, -0.8, 0], [0, 10, 0], 0.42, 0.42); for (const [i, a] of [0.3, 2.3, 4.4].entries()) { const y = 8.9 - i * 0.95, c = Math.cos(a), s = Math.sin(a), e: V = [3.1 * c, y, 3.1 * s]; m.at(1.02).beam([0.15 * c, y, 0.15 * s], e, 0.66, 0.14).at(0.95).beam(e, [3.5 * c, y, 3.5 * s], 0.34, 0.13); if (rich) for (let k = 0; k < 5; k++) m.at(0.45).beam([(0.8 + k * 0.42) * c, y - 0.03, (0.8 + k * 0.42) * s], [(1 + k * 0.42) * c, y + 0.03, (1 + k * 0.42) * s], 0.26, 0.17); } }),
  /** Two posts, boards and a small roof, where notices are nailed up. The papers are `notices`. */
  'notice-board': form([7.6, 8.4, 2], (m, rich) => { for (const x of [-3.3, 3.3]) m.at(0.8).box(x - 0.2, -0.8, -0.2, x + 0.2, 7.7, 0.2, 'b'); const n = rich ? 6 : 1; for (let i = 0; i < n; i++) m.at(0.92 + 0.14 * chance(i, 96)).box(-3.1, 2.8 + (i * 4) / n + 0.02, -0.1, 3.1, 2.8 + ((i + 1) * 4) / n - 0.02, 0.1); for (const s of [-1, 1]) m.at(0.74).beam([-3.8, 7.75, s * 0.48], [3.8, 7.75, s * 0.48], 0.16, 1.1); m.at(0.85).beam([-3.8, 8.2, 0], [3.8, 8.2, 0], 0.3, 0.3); }),
  notices: form([6, 4, 0.3], (m) => { for (let i = 0; i < 9; i++) { const x = -2.4 + (i % 5) * 1.2, y = i < 5 ? 2.1 : 0.4, w = 0.38 + 0.16 * chance(i, 97), h = 0.5 + 0.3 * chance(i, 98), t = 0.12 * (chance(i, 99) - 0.5); m.at(0.95 + 0.12 * chance(i, 100)).quad([x - w, y - t, 0.13], [x + w, y + t, 0.13], [x + w - t, y + h * 2 + t, 0.15], [x - w - t, y + h * 2 - t, 0.15]); } }, {}),
  /** Washing on a rope from one side of a narrow street to the other, in two parts for two dyes. The rope's ends are at y = 4. */
  'street-line': form([22, 4, 0.5], (m) => { const n = 8, y = (k: number) => 4 - 1.1 * (1 - ((2 * k) / n - 1) ** 2); for (let i = 0; i < n; i++) m.at(1).beam([-11 + (22 * i) / n, y(i), 0], [-11 + (22 * (i + 1)) / n, y(i + 1), 0], 0.08, 0.08, false); }, { stretch: [1.5, 1.2, 1.2] }),
  ...Object.fromEntries([0, 1].map((k) => [k ? 'street-wash-b' : 'street-wash', form([22, 7, 0.9], (m, rich) => {
    for (let i = k; i < 8; i += 2) { const x = -8.9 + i * 2.5, w = 0.8 + 0.4 * chance(i, 111), h = 2 + 2.1 * chance(i, 112), top = 6.95 - 1.1 * (1 - (x / 11) ** 2); cloth(m, rich ? 5 : 1, rich ? 3 : 1, (u, v) => [x + (u - 0.5) * 2 * w * (1 + 0.08 * v), top - h * v, rich ? (0.1 + 0.2 * v) * Math.sin(u * 8 + i) : 0], (u, v) => 0.97 + 0.1 * Math.sin(u * 8 + i + 1.3) - 0.05 * v); }
  }, { stretch: [1.5, 1.2, 1.3], keep: 0.6 })])),

  // ---------- Guards and travellers ----------
  /** A shelter for one guard, open in front, with a peaked roof. */
  'sentry-box': form([5, 11, 4.6], (m, rich) => {
    m.at(0.95).box(-2, -0.4, -1.9, -1.8, 8, 1.9, 'b').box(1.8, -0.4, -1.9, 2, 8, 1.9, 'b').at(0.6).box(-1.8, -0.4, -1.9, 1.8, 8, -1.7, 'bk').at(0.9).quad([2, -0.4, -1.9], [-2, -0.4, -1.9], [-2, 8, -1.9], [2, 8, -1.9]);
    m.at(0.97).plate([[-1.8, 7], [1.8, 7], [1.8, 8], [-1.8, 8]], 1.6, 1.9); if (rich) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.at(0.75).box(s * 2.02 - 0.03, 0, -1.6 + i * 1, s * 2.02 + 0.03, 7.9, -1.5 + i * 1);
    const t: V = [0, 11, 0], p = [[-2.5, 7.9, 2.3], [2.5, 7.9, 2.3], [2.5, 7.9, -2.3], [-2.5, 7.9, -2.3]] as V[]; for (let i = 0; i < 4; i++) m.at(i % 2 ? 0.8 : 0.92).tri(p[i], p[(i + 1) % 4], t); m.at(0.5).quad(p[2], p[1], p[0], p[3]);
  }),
  /** Halberds in a stand. */
  'pole-rack': form([6, 9.4, 1.8], (m, rich) => { for (const x of [-2.7, 2.7]) m.at(0.8).box(x - 0.16, -0.3, -0.5, x + 0.16, 4.4, 0.5, 'b'); for (const y of [0.9, 4]) m.at(0.85).beam([-2.9, y, 0], [2.9, y, 0], 0.28, 0.24); const n = rich ? 6 : 4; for (let i = 0; i < n; i++) { const x = -2.2 + (i * 4.4) / (n - 1); m.at(1).beam([x, 0, 0.5], [x, rich ? 8 : 9.4, rich ? -0.1 : -0.2], 0.14, 0.14, false); if (rich) m.at(1.7).beam([x, 7.9, -0.1], [x, 9.4, -0.2], 0.1, 0.2); if (rich) m.plate([[x + 0.05, 7.3], [x + 0.8, 7.1], [x + 0.9, 8.1], [x + 0.05, 7.9]], -0.16, -0.06); } }),
  /** A chair to be carried in, closed, with doors and a curtained window. Its poles lie beside it in their loops. People carry it along z. */
  'sedan-chair': small([3.4, 6.4, 3.8], (m, rich) => {
    m.at(0.98).box(-1.45, 0.5, -1.6, 1.45, 5.2, 1.6, 't'); for (const x of [-1.25, 1.25]) for (const z of [-1.4, 1.4]) m.at(0.7).box(x - 0.15, 0, z - 0.15, x + 0.15, 0.5, z + 0.15, 'tb');
    const p = [[-1.65, 5.15, 1.8], [1.65, 5.15, 1.8], [1.65, 5.15, -1.8], [-1.65, 5.15, -1.8]] as V[], q = [[-0.9, 6.1, 1], [0.9, 6.1, 1], [0.9, 6.1, -1], [-0.9, 6.1, -1]] as V[]; for (let i = 0; i < 4; i++) m.at(0.86).quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]); m.at(1.1).quad(q[0], q[1], q[2], q[3]).at(0.5).quad(p[2], p[1], p[0], p[3]);
    if (rich) for (const s of [-1, 1]) for (const [z0, z1, y0, y1, t] of [[-1.35, 1.35, 0.7, 2.9, 0.84], [-1.35, 1.35, 3.1, 4.95, 1.14]]) { const x = s * 1.5; m.at(t).box(Math.min(x, x - s * 0.06), y0, z0, Math.max(x, x - s * 0.06), y1, z1); }
  }),
  /** The dark of its windows, its gilt, and its poles, each with its own material. */
  'chair-curtains': form([3.2, 1.7, 2.3], (m, rich) => { for (const s of [-1, 1]) { const n = rich ? 7 : 1; for (let i = 0; i < n; i++) m.at(i % 2 ? 0.8 : 1.05).box(s * 1.56 - 0.03, 0, -1.1 + (i * 2.2) / n, s * 1.56 + 0.03, 1.6, -1.1 + ((i + 1) * 2.2) / n); } }, { keep: 0.5 }),
  /** The small stiff flag of a House, for a corner of a chair. */
  'house-pennant': form([1.6, 3.6, 0.2], (m) => { m.at(0.6).beam([0, -1, 0], [0, 2.6, 0], 0.07, 0.07).at(1.1).plate([[0.03, 1.3], [1.5, 1.6], [1, 1.95], [1.5, 2.3], [0.03, 2.5]], -0.02, 0.02, true); }),
  'chair-poles': form([4.2, 0.4, 13], (m) => { for (const s of [-1, 1]) m.at(0.95).beam([s * 1.85, 0.2, -6.5], [s * 1.85, 0.2, 6.5], 0.24, 0.24); }),
};
