// What stands about: sedan chairs, rugs, the walled tables of a wineshop, a laundry kettle, lilies, and a few signs.
import type { Form, Forms } from '../format';
import { lace } from '../altaran/curves';
import { chance, type Model, type V } from '../model';
import { strip } from './curves';

const both = (size: Form['size'], stretch: Form['stretch'], f: (m: Model, rich: boolean) => void, keep?: number): Form => ({ size, stretch, keep, fine: (m) => f(m, true), plain: (m) => f(m, false) });
/** A figure drawn on a rug, each rectangle a hollow one unless it is small. */
const RUG = { w: 5, h: 8 };
const disc = (m: Model, x: number, y: number, r: number, z: number, n: number) => { for (let i = 0; i < n; i++) { const p = (k: number, q: number, d: number): V => { const a = (k / n) * Math.PI * 2; return [x + q * r * Math.cos(a), y + q * r * Math.sin(a), d]; }; m.tri([x, y, z], p(i, 1, z - 0.06), p(i + 1, 1, z - 0.06)); } };
const plums: [number, number][] = [[-0.72, 0.62], [0.05, 0.42], [0.78, 0.72]];

export const things: Forms = {
  /** A chair in a box, carried by two people between poles. */
  sedan: both([3.4, 6.8, 13], 1.2, (m, rich) => {
    m.at(0.85).box(-1.5, 0.7, -2, 1.5, 6, 2).at(1.05).box(-1.7, 6, -2.2, 1.7, 6.3, 2.2).quad([-1.7, 6.3, 2.2], [1.7, 6.3, 2.2], [0.5, 6.8, 0.6], [-0.5, 6.8, 0.6]).quad([1.7, 6.3, -2.2], [-1.7, 6.3, -2.2], [-0.5, 6.8, -0.6], [0.5, 6.8, -0.6]).quad([1.7, 6.3, 2.2], [1.7, 6.3, -2.2], [0.5, 6.8, -0.6], [0.5, 6.8, 0.6]).quad([-1.7, 6.3, -2.2], [-1.7, 6.3, 2.2], [-0.5, 6.8, 0.6], [-0.5, 6.8, -0.6]).quad([-0.5, 6.8, 0.6], [0.5, 6.8, 0.6], [0.5, 6.8, -0.6], [-0.5, 6.8, -0.6]);
    for (const s of [-1, 1]) { m.at(0.95).box(s * 1.72 - 0.13, 2.5, -6.5, s * 1.72 + 0.13, 2.76, 6.5); m.at(0.35).box(s > 0 ? 1.5 : -1.53, 2.9, -1.4, s > 0 ? 1.53 : -1.5, 5.4, 1.4, 'tbkf'); if (rich) for (const z of [-1.8, 1.8]) m.at(0.8).box(s * 1.3 - 0.15, 0, z - 0.15, s * 1.3 + 0.15, 0.7, z + 0.15, 't').at(1.1).box(s * 1.5 - 0.08, 0.7, z - 0.1, s * 1.5 + 0.08, 6, z + 0.1, 'tb'); }
  }),
  'sedan-curtain': both([3.3, 2.6, 3], 1.3, (m, rich) => { const n = rich ? 7 : 2; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = -1.4 + (2.8 * i) / n, b = a + 2.8 / n, x = s * 1.58; m.at(rich && i % 2 ? 0.84 : 1.04); if (s > 0) m.quad([x, 0, b], [x, 0, a], [x, 2.5, a], [x, 2.5, b]); else m.quad([x, 0, a], [x, 0, b], [x, 2.5, b], [x, 2.5, a]); } }),

  /** A rug hung over a wall or a rail to air. Its foot is at y = 0, and its back at z = 0. Its figure is apart. */
  rug: both([RUG.w, RUG.h, 0.5], 1.5, (m, rich) => { const n = rich ? 5 : 1; for (let i = 0; i < n; i++) { const a = -2.5 + (5 * i) / n, b = a + 5 / n, z = (x: number) => 0.3 + (rich ? 0.06 * Math.sin(x * 2) : 0); m.at(rich ? 0.96 + 0.06 * (i % 2) : 0.99).quad([a, 0, z(a)], [b, 0, z(b)], [b, RUG.h, z(b)], [a, RUG.h, z(a)]).at(0.7).quad([a, RUG.h, z(a)], [b, RUG.h, z(b)], [b, RUG.h, 0], [a, RUG.h, 0]); } if (rich) for (let i = 0; i < 12; i++) m.at(1.15).slab(-2.4 + i * 0.42, -0.35, 0.28, -2.25 + i * 0.42, 0, 0.32); }),
  'rug-figure': {
    size: [RUG.w, RUG.h, 0.6], stretch: 1.5, keep: 1.5,
    fine: (m) => {
      const z = 0.46, frame = (x: number, y: number, t: number) => { for (const s of [-1, 1]) { m.quad([s * x - t / 2, 4 - y, z], [s * x + t / 2, 4 - y, z], [s * x + t / 2, 4 + y, z], [s * x - t / 2, 4 + y, z]).quad([-x, 4 + s * y - t / 2, z], [x, 4 + s * y - t / 2, z], [x, 4 + s * y + t / 2, z], [-x, 4 + s * y + t / 2, z]); } };
      m.at(1); frame(2.15, 3.65, 0.2); frame(1.65, 3.15, 0.1);
      for (const y of [1.9, 4, 6.1]) { for (const [r, t] of [[1.15, 1], [0.7, 0.72], [0.34, 1.1]]) { m.at(t); m.quad([0, y - r, z + (1.2 - r) * 0.04], [r, y, z + (1.2 - r) * 0.04], [0, y + r, z + (1.2 - r) * 0.04], [-r, y, z + (1.2 - r) * 0.04]); } for (const s of [-1, 1]) m.at(1).quad([s * 1.3, y + 0.8, z], [s * 1.3 + 0.22, y + 1.03, z], [s * 1.3, y + 1.26, z], [s * 1.3 - 0.22, y + 1.03, z]); }
    },
    plain: (m) => { for (const y of [1.9, 4, 6.1]) m.at(0.95).quad([0, y - 1.15, 0.46], [1.15, y, 0.46], [0, y + 1.15, 0.46], [-1.15, y, 0.46]); for (const y of [0.3, 7.5]) m.at(1).quad([-2.1, y, 0.46], [2.1, y, 0.46], [2.1, y + 0.2, 0.46], [-2.1, y + 0.2, 0.46]); for (const s of [-1, 1]) m.at(1).quad([s * 2.15 - 0.12, 0.3, 0.46], [s * 2.15 + 0.12, 0.3, 0.46], [s * 2.15 + 0.12, 7.7, 0.46], [s * 2.15 - 0.12, 7.7, 0.46]); },
  },
  /** A table shut in by a low wall of pierced stone, so that nobody sees who meets whom. */
  booth: both([10, 4.8, 9], [1.3, 1.15, 1.3], (m, rich) => {
    const side = (ax: number, az: number, bx: number, bz: number) => { // seen from outside, a on the left
      const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, p = (u: number, y: number, o: number): V => [ax + ux * u - uz * o, y, az + uz * u + ux * o];
      for (const [y, z, o, t] of [[0, 1, 0.25, 0.97], [4.3, 4.8, 0.3, 1.05]]) m.at(t).quad(p(0, y, o), p(l, y, o), p(l, z, o), p(0, z, o)).quad(p(l, y, -o), p(0, y, -o), p(0, z, -o), p(l, z, -o)).quad(p(0, z, o), p(l, z, o), p(l, z, -o), p(0, z, -o));
      if (rich) { lace(m.at(1), (u, v, o) => p(u, v, 0.1 + o), [0, l], [1, 4.3], 1.65, undefined, 0.34); lace(m.at(0.8), (u, v, o) => p(l - u, v, -0.1 - o), [0, l], [1, 4.3], 1.65, undefined, 0.34); } else m.at(0.78).quad(p(0, 1, 0), p(l, 1, 0), p(l, 4.3, 0), p(0, 4.3, 0)).quad(p(l, 1, 0), p(0, 1, 0), p(0, 4.3, 0), p(l, 4.3, 0));
    };
    side(-4.8, 4.3, -1.8, 4.3); side(1.8, 4.3, 4.8, 4.3); side(4.8, 4.3, 4.8, -4.3); side(4.8, -4.3, -4.8, -4.3); side(-4.8, -4.3, -4.8, 4.3);
  }, 0.5),
  'round-table': both([4, 2.5, 4], 1.4, (m, rich) => m.at(1).lathe([[1.2, 0], [0.9, 0.3], [0.3, 0.6], [0.3, 2], [1.9, 2.25], [2, 2.5], [0, 2.5]], rich ? 16 : 7, [0.9, 1, 0.85, 0.7, 1, 1.05])),
  /** Every other tile of a floor, a little over the floor itself. */
  checks: {
    size: [12, 0.34, 12], stretch: [3.5, 1.5, 3.5], keep: 1.6,
    fine: (m) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) { const x = -6 + i * 1.5, z = -6 + j * 1.5; m.at(0.94 + 0.12 * chance(i, j)).quad([x, 0.32, z + 1.5], [x + 1.5, 0.32, z + 1.5], [x + 1.5, 0.32, z], [x, 0.32, z]); } },
    plain: (m) => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) if ((i + j) % 2) { const x = -6 + i * 2, z = -6 + j * 2; m.at(1).quad([x, 0.32, z + 2], [x + 2, 0.32, z + 2], [x + 2, 0.32, z], [x, 0.32, z]); } },
  },
  /** An iron kettle over a fire, for washing. */
  kettle: both([4, 4.6, 4], 1.3, (m, rich) => { if (!rich) { m.at(1).lathe([[0, 1.2], [1.65, 2.4], [1.7, 3.7], [0, 3.3]], 7, [1, 1, 1.5]).beam([0.5, 3, 0.2], [1, 4.6, 0.6], 0.14); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; m.beam([1.5 * Math.cos(a), 0, 1.5 * Math.sin(a)], [1.2 * Math.cos(a), 1.9, 1.2 * Math.sin(a)], 0.2, 0.2, false); } m.at(0.6).beam([-1.2, 0.3, -0.6], [1.2, 0.4, 0.6], 0.5, 0.5, false); return; } m.at(1.1).lathe([[0, 1.2], [1, 1.4], [1.6, 2.2], [1.7, 3], [1.5, 3.5], [1.75, 3.7], [1.55, 3.7], [1.4, 3.2], [0, 3.2]], 14, [0.9, 1, 1, 1, 1.2, 1.2, 0.5, 1.8]); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; m.at(1).beam([1.5 * Math.cos(a), 0, 1.5 * Math.sin(a)], [1.2 * Math.cos(a), 1.9, 1.2 * Math.sin(a)], 0.2); } for (let i = 0; i < 5; i++) m.at(0.6).beam([0.8 * Math.cos(i * 1.3), 0.15, 0.8 * Math.sin(i * 1.3)], [-0.6 * Math.cos(i * 1.3), 0.6, -0.6 * Math.sin(i * 1.3)], 0.28); m.at(1.9).beam([0.5, 3, 0.2], [1, 4.6, 0.6], 0.14); }),
  /** Lily leaves on the water of a basin, and their white flowers. */
  lilies: both([14, 0.3, 14], 1.8, (m, rich) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 2 + 4 * chance(i, 2), x = r * Math.cos(a), z = r * Math.sin(a), q = 0.7 + 0.5 * chance(i, 3), n = rich ? 9 : 4; for (let k = 0; k < (rich ? n - 1 : n); k++) { const p = (j: number): V => [x + q * Math.cos((j / n) * 6.283 + a), 0.2, z + q * Math.sin((j / n) * 6.283 + a)]; m.at(0.95 + 0.15 * (k % 2)).tri([x, 0.16, z], p(k + 1), p(k)); } } }),
  'lily-flowers': both([14, 1, 14], 1.8, (m, rich) => { for (let i = 0; i < 5; i++) { const a = i * 2.4 + 0.5, r = 2.4 + 3.4 * chance(i, 2); m.at(1).lathe(rich ? [[0.15, 0.2], [0.55, 0.55], [0.7, 0.9], [0.3, 0.6], [0, 0.7]] : [[0.3, 0.2], [0.68, 0.9], [0, 0.7]], rich ? 8 : 4, rich ? [0.9, 1, 0.85, 1.05] : undefined, r * Math.cos(a), r * Math.sin(a)); } }),
  /** Weathered boards laid over each other along a wall: a skin for it. */
  boards: {
    size: [9, 9, 0.35], stretch: [1.5, 1.6, 1.4], plain: 'bare',
    fine: (m) => { const n = 9; for (let j = 0; j < n; j++) { const cut = -4.5 + 9 * (0.2 + 0.6 * chance(j, 2)); for (const [a, b] of [[-4.5, cut], [cut, 4.5]]) { const t = 0.94 + 0.13 * chance(j, a > -4 ? 4 : 5); m.at(t).quad([a, j, 0.3], [b, j, 0.3], [b, j + 1, 0.1], [a, j + 1, 0.1]).at(0.5).quad([a, j, 0], [b, j, 0], [b, j, 0.3], [a, j, 0.3]); } m.at(0.55).quad([cut - 0.04, j, 0.31], [cut + 0.04, j, 0.31], [cut + 0.04, j + 1, 0.12], [cut - 0.04, j + 1, 0.12]); } },
  },
  /** A plain shuttered window in a board wall. */
  shutters: both([6.4, 5, 0.6], 1.45, (m, rich) => { m.at(0.25).slab(-1.5, 0.4, 0, 1.5, 4.6, 0.36).at(1.1).slab(-1.8, 0, 0, 1.8, 0.4, 0.6).slab(-1.8, 4.6, 0, 1.8, 5, 0.5); for (const s of [-1, 1]) { m.at(1.05).slab(s > 0 ? 1.5 : -1.8, 0.4, 0, s > 0 ? 1.8 : -1.5, 4.6, 0.5).at(0.9).slab(s > 0 ? 1.85 : -3.2, 0.4, 0, s > 0 ? 3.2 : -1.85, 4.6, 0.48); if (rich) for (const y of [1, 3.6]) m.at(1.2).slab(s > 0 ? 1.9 : -3.15, y, 0.48, s > 0 ? 3.15 : -1.9, y + 0.3, 0.58); } if (rich) m.at(0.9).slab(-0.08, 0.4, 0.36, 0.08, 4.6, 0.46).slab(-1.5, 2.4, 0.36, 1.5, 2.55, 0.46); }),
  'plain-door': both([4.6, 7.8, 0.7], 1.35, (m, rich) => { m.at(1.1).slab(-2.3, 0, 0, -1.8, 7.8, 0.6).slab(1.8, 0, 0, 2.3, 7.8, 0.6).slab(-1.8, 7.2, 0, 1.8, 7.8, 0.6); if (!rich) { m.at(0.8).slab(-1.8, 0, 0, 1.8, 7.2, 0.38); return; } for (let i = 0; i < 5; i++) m.at(0.72 + 0.14 * chance(i, 6)).slab(-1.77 + i * 0.72, 0, 0, -1.11 + i * 0.72, 7.2, 0.4); for (const y of [1.1, 5.6]) m.at(0.92).slab(-1.75, y, 0.4, 1.75, y + 0.45, 0.52); }),

  /** A board over a gate, flat on it. */
  'gate-board': both([8, 3.4, 0.5], 1.5, (m, rich) => { m.at(1).slab(-3.8, 0.2, 0, 3.8, 3.2, 0.25); if (rich) m.at(0.6).slab(-4, 0, 0, 4, 0.25, 0.5).slab(-4, 3.15, 0, 4, 3.4, 0.5).slab(-4, 0.25, 0, -3.75, 3.15, 0.5).slab(3.75, 0.25, 0, 4, 3.15, 0.5); else m.at(0.75).slab(-4, 3.1, 0, 4, 3.4, 0.45).slab(-4, 0, 0, 4, 0.3, 0.45); }),
  /** Three plums hanging from a branch with its leaves. Its parts go on a sign, each in its own colour. */
  'emblem-plums': both([2.6, 2.2, 0.2], 2.2, (m, rich) => { for (const [x, y] of plums) disc(m.at(1), x, y, 0.36, 0.16, rich ? 14 : 6); if (rich) for (const [x, y] of plums) disc(m.at(1.6), x - 0.12, y + 0.13, 0.09, 0.2, 6); }, 0.3),
  'emblem-branch': both([2.6, 2.2, 0.2], 2.2, (m, rich) => { strip(m.at(1), [[-1.3, 1.5, 0.08], [-0.5, 1.72, 0.08], [0.4, 1.6, 0.08], [1.3, 1.95, 0.08]], 0.16); for (const [x, y] of plums) strip(m, [[x, y + 0.3, 0.08], [x + 0.06, 1.68, 0.08]].map((p) => p as [number, number, number]), 0.07); if (rich) for (const [x, y, s] of [[-0.95, 1.75, 1], [-0.1, 1.8, -1], [0.85, 1.9, 1], [0.4, 1.45, -1]]) m.at(1.15).tri([x - 0.3 * s, y, 0.1], [x, y - 0.1 * s, 0.1], [x + 0.28 * s, y + 0.24 * s, 0.1]).tri([x - 0.3 * s, y, 0.1], [x + 0.28 * s, y + 0.24 * s, 0.1], [x - 0.05 * s, y + 0.2 * s, 0.1]); }, 0.2),
  /** A tree leaning in the wind, its leaves streaming. */
  'emblem-breeze': both([2.6, 2.2, 0.2], 2.2, (m, rich) => { const z = 0.1; strip(m.at(0.9), [[-0.7, 0.05, z], [-0.55, 0.6, z], [-0.2, 1.05, z], [0.3, 1.35, z]], 0.16); for (let i = 0; i < (rich ? 9 : 4); i++) { const y = 0.95 + 0.13 * (i % (rich ? 9 : 4)) * (rich ? 1 : 2.2), x = -0.55 + 0.25 * Math.sin(i * 1.9); strip(m.at(1 + 0.1 * (i % 2)), [[x, y, z], [x + 0.55, y + 0.1, z], [x + 1.1, y - 0.02, z], [x + 1.6, y + 0.1, z]], rich ? 0.09 : 0.2); } }, 0.2),
  /** A loom with a half-made rug on it, for a rug seller. */
  'emblem-loom': both([2.6, 2.2, 0.2], 1.5, (m, rich) => { for (const x of [-0.95, 0.75]) m.at(1).slab(x, 0.05, 0, x + 0.2, 2.15, 0.16); for (const y of [0.15, 1.85]) m.slab(-1, y, 0, 1, y + 0.18, 0.18); m.at(0.85).slab(-0.7, 0.33, 0, 0.7, 1.1, 0.1); if (rich) for (let i = 0; i < 7; i++) m.at(0.9).slab(-0.66 + i * 0.21, 1.1, 0, -0.61 + i * 0.21, 1.85, 0.08); }, 0.2),
  /** A cup for a wineshop. */
  'emblem-cup': both([2.6, 2.2, 0.2], 1.5, (m, rich) => m.at(1).plate([[0.7, 0.1], [0.7, 0.25], [0.12, 0.4], [0.12, 0.9], [0.62, 1.2], [0.75, 2], [-0.75, 2], [-0.62, 1.2], [-0.12, 0.9], [-0.12, 0.4], [-0.7, 0.25], [-0.7, 0.1]], 0, rich ? 0.16 : 0.1), 0.2),
};
