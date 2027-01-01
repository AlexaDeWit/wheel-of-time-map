// What stands in the grounds of Domani houses: iron fences, clipped yews, firs and pines, and the gear of the docks.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

/** A clipped green ball, longer one way than the others. */
function blob(m: Model, [cx, cy, cz]: V, [rx, ry, rz]: V, rich: boolean, lean = 0, salt = 0) {
  const n = rich ? 12 : 6, k = rich ? 7 : 3, c = Math.cos(lean), s = Math.sin(lean);
  const p = (j: number, i: number): V => { const b = -Math.PI / 2 + (j / k) * Math.PI, a = ((i % n) / n) * 6.28319, u = rich ? 1 + 0.05 * (chance(i % n, j + salt) - 0.5) : 1, x = rx * u * Math.cos(b) * Math.cos(a), y = ry * u * Math.sin(b); return [cx + x * c - y * s, cy + x * s + y * c, cz + rz * u * Math.cos(b) * Math.sin(a)]; };
  for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const a = p(j, i), b = p(j, i + 1), d = p(j + 1, i), e = p(j + 1, i + 1); m.at(0.78 + (0.42 * (j + 0.5)) / k + (rich ? 0.14 * (chance(i, j + 7 + salt) - 0.5) : 0)); if (j < k - 1) m.tri(a, d, e); if (j) m.tri(a, e, b); }
}
type Ball = [V, V, number?];
/** An animal cut from a yew, on a clipped block. The lesser balls are left out of the plain form. */
const yew = (size: V, balls: Ball[], keep: number): Form => ({
  size, stretch: 1.4,
  fine: (m) => { m.at(0.82).box(-size[0] * 0.34, -0.5, -size[2] * 0.4, size[0] * 0.34, 1.8, size[2] * 0.4, 'bt').at(1.12).quad([-size[0] * 0.34, 1.8, size[2] * 0.4], [size[0] * 0.34, 1.8, size[2] * 0.4], [size[0] * 0.34, 1.8, -size[2] * 0.4], [-size[0] * 0.34, 1.8, -size[2] * 0.4]); balls.forEach(([c, r, lean], i) => blob(m, c, r, true, lean, i * 9)); },
  plain: (m) => { m.at(0.86).box(-size[0] * 0.34, -0.5, -size[2] * 0.4, size[0] * 0.34, 1.8, size[2] * 0.4, 'b'); balls.slice(0, keep).forEach(([c, r, lean]) => blob(m, c, r, false, lean)); },
});
/** Boughs in rings that hang a little, each over the one below. */
function fir(m: Model, rings: number, sides: number, rich: boolean) {
  for (let k = 0; k < rings; k++) {
    const y = 5 + (k * 33) / rings, r = 8 * (1 - k / rings) ** 0.85 + 0.6, top = y + (40 / rings) * 1.15, p = (i: number): V => { const a = ((i % sides) / sides) * 6.28319 + k * 0.5, q = r * (rich ? (i % 2 ? 0.7 : 1) * (0.9 + 0.2 * chance(i % sides, k)) : 0.88); return [q * Math.cos(a), y - (rich && !(i % 2) ? 1.1 : 0.2), q * Math.sin(a)]; };
    for (let i = 0; i < sides; i++) m.at((0.76 + (0.4 * k) / rings) * (rich ? 0.94 + 0.14 * chance(i, k + 50) : 1)).tri(p(i), [0, Math.min(44, top), 0], p(i + 1)).at(0.5).tri([0, y + 1, 0], p(i), p(i + 1));
  }
}
const spear = (m: Model, x: number, y0: number, y1: number, r: number) => m.at(0.9).beam([x, y0, 0], [x, y1, 0], r, r, false).at(1.15).lathe([[0, y1 - 0.05], [r * 1.5, y1 + 0.2], [0, y1 + 0.8]], 4, undefined, x, 0);

export const grounds: Forms = {
  /** A bay of iron fence on a low kerb. */
  'iron-fence': {
    size: [10, 7.6, 0.5], stretch: [1.5, 1.3, 1.4],
    fine: (m) => { for (const y of [0.9, 5.6]) m.at(1).box(-5, y, -0.1, 5, y + 0.18, 0.1, 'lr'); for (let i = 0; i < 16; i++) spear(m, -4.69 + i * 0.625, 0, i % 4 === 2 ? 6.8 : 6.2, 0.12); for (let i = 0; i < 15; i++) { const x = -4.375 + i * 0.625; m.at(0.95).beam([x - 0.2, 5, 0], [x, 5.5, 0], 0.07, 0.07, false).beam([x, 5.5, 0], [x + 0.2, 5, 0], 0.07, 0.07, false); } },
    plain: (m) => { for (const y of [0.9, 5.6]) m.at(1).box(-5, y, -0.1, 5, y + 0.2, 0.1, 'lrbt'); for (let i = 0; i < 5; i++) { const x = -4 + i * 2; m.at(0.95).quad([x - 0.19, 0, 0], [x + 0.19, 0, 0], [x + 0.19, 6.9, 0], [x - 0.19, 6.9, 0]).quad([x + 0.19, 0, 0], [x - 0.19, 0, 0], [x - 0.19, 6.9, 0], [x + 0.19, 6.9, 0]); } },
  },
  /** One leaf of a great iron gate, hung at its left. */
  'iron-gate': {
    size: [9, 13, 0.6], stretch: 1.3,
    fine: (m) => { const top = (x: number) => 9.2 + 2.6 * ((x + 4.5) / 9) ** 2; for (let i = 0; i < 13; i++) { const x = -4.35 + i * 0.725; spear(m, x, 0.3, top(x), i % 12 ? 0.13 : 0.3); } for (const y of [0.5, 3.6, 7.6]) m.at(1).box(-4.5, y, -0.14, 4.5, y + 0.25, 0.14); for (let i = 0; i < 8; i++) m.beam([-4.4 + i * 1.1, top(-4.4 + i * 1.1), 0], [-3.3 + i * 1.1, top(-3.3 + i * 1.1), 0], 0.22, 0.24, false); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28319, b = ((i + 1) / 12) * 6.28319, q = (t: number, r: number): V => [r * Math.cos(t), 5.75 + r * Math.sin(t), 0]; m.at(1.1).beam(q(a, 1.6), q(b, 1.6), 0.16, 0.26, false).beam(q(a, 0.8), q(b, 0.8), 0.12, 0.2, false); if (i % 2) m.beam(q(a, 0.8), q(a, 1.6), 0.1, 0.16, false); } },
    plain: (m) => { for (const y of [0.5, 3.6, 7.6]) m.at(1).box(-4.5, y, -0.14, 4.5, y + 0.28, 0.14, 'lrbt'); for (let i = 0; i < 7; i++) { const x = -4.35 + i * 1.45, t = 9.7 + 2.6 * ((x + 4.5) / 9) ** 2, w = i % 6 ? 0.14 : 0.2; m.at(0.97).quad([x - w, 0.3, 0], [x + w, 0.3, 0], [x + w, t, 0], [x - w, t, 0]).quad([x + w, 0.3, 0], [x - w, 0.3, 0], [x - w, t, 0], [x + w, t, 0]); } },
  },
  /** A white post for a gate or fence, with a ball on it. */
  gatepost: { size: [3.4, 14, 3.4], stretch: 1.6, fine: (m) => { m.at(0.94).box(-1.7, -1, -1.7, 1.7, 1.4, 1.7, 'b').at(1).box(-1.35, 1.4, -1.35, 1.35, 10.4, 1.35, 'bt'); for (const s of [1, -1]) { m.at(1.1).box(-0.95, 2.1, s > 0 ? 1.35 : -1.45, 0.95, 9.7, s > 0 ? 1.45 : -1.35, s > 0 ? 'k' : 'f').box(s > 0 ? 1.35 : -1.45, 2.1, -0.95, s > 0 ? 1.45 : -1.35, 9.7, 0.95, s > 0 ? 'l' : 'r'); } m.at(0.9).box(-1.55, 10.4, -1.55, 1.55, 10.8, 1.55).at(1.08).box(-1.7, 10.8, -1.7, 1.7, 11.3, 1.7).lathe([[0.6, 11.3], [0.45, 11.7], [1, 12.2], [1.2, 12.9], [0.9, 13.6], [0, 14]], 12, [0.9, 0.8, 0.95, 1.05, 1.15]); }, plain: (m) => m.at(0.96).box(-1.65, -1, -1.65, 1.65, 1.4, 1.65, 'b').at(1).box(-1.35, 1.4, -1.35, 1.35, 10.5, 1.35, 'bt').at(1.04).box(-1.7, 10.5, -1.7, 1.7, 11.3, 1.7).lathe([[0.6, 11.3], [1.15, 12.6], [0, 14]], 6) },

  /** Aryth yews, cut to fanciful beasts: a horse with wings, a swan, and a hare that sits up. */
  'yew-horse': yew([12, 13, 7], [[[-0.3, 6, 0], [3.3, 1.7, 1.5]], [[3, 8.3, 0], [2.3, 1.05, 0.95], 1.05], [[4.4, 10.4, 0], [1.6, 0.75, 0.7], -0.4], [[-2.3, 3.4, 0], [0.75, 2.3, 1.3]], [[1.9, 3.4, 0], [0.75, 2.3, 1.3]], [[-0.9, 8.7, 1.9], [2.7, 0.9, 0.55], 2.2], [[-0.9, 8.7, -1.9], [2.7, 0.9, 0.55], 2.2], [[-4, 5.2, 0], [0.7, 1.9, 0.6], -0.5], [[3.7, 11.4, 0.4], [0.3, 0.7, 0.25]], [[3.7, 11.4, -0.4], [0.3, 0.7, 0.25]]], 7),
  'yew-swan': yew([12, 12, 6], [[[-0.5, 4.2, 0], [3.9, 2.2, 2]], [[2.9, 7.2, 0], [2.6, 0.75, 0.75], 1.75], [[3.4, 9.7, 0], [1.3, 0.8, 0.75], 0.3], [[4.8, 9.6, 0], [0.9, 0.35, 0.4], -0.3], [[-3.9, 5.6, 0], [1.9, 0.9, 1.4], 2.4], [[-0.9, 5.6, 1.4], [2.7, 1.5, 0.6], -0.25], [[-0.9, 5.6, -1.4], [2.7, 1.5, 0.6], -0.25]], 4),
  'yew-hare': yew([8, 14, 7], [[[0, 4.3, 0], [2.2, 3.1, 2]], [[0.5, 8.2, 0], [1.6, 1.5, 1.35]], [[-0.2, 11.3, 0.7], [0.5, 2.3, 0.4], 0.15], [[-0.2, 11.3, -0.7], [0.5, 2.3, 0.4], 0.15], [[1.8, 5.4, 0.8], [1.3, 0.45, 0.45], -0.4], [[1.8, 5.4, -0.8], [1.3, 0.45, 0.45], -0.4], [[1.3, 2.4, 1.3], [1.8, 0.8, 0.7]], [[1.3, 2.4, -1.3], [1.8, 0.8, 0.7]], [[-2.1, 2.9, 0], [0.9, 0.9, 0.9]]], 6),
  /** The kerb of a flower bed, and the bare soil in it. */
  bed: { size: [20, 1.25, 6], stretch: [1.8, 1.4, 1.5], fine: (m) => { for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) m.at(i % 2 ? 1.1 : 1).box(-10 + i * 2.5, -0.5, s * 2.8 - 0.2, -7.55 + i * 2.5, 0.75, s * 2.8 + 0.2, 'b'); m.at(1.05).box(s * 9.8 - 0.2, -0.5, -2.6, s * 9.8 + 0.2, 0.75, 2.6, 'b'); } }, plain: (m) => { for (const s of [-1, 1]) m.at(1.05).box(-10, -0.5, s * 2.8 - 0.2, 10, 0.75, s * 2.8 + 0.2, 'b').box(s * 9.8 - 0.2, -0.5, -2.6, s * 9.8 + 0.2, 0.75, 2.6, 'b'); } },
  soil: { size: [19.2, 0.6, 5.2], stretch: [1.8, 1.4, 1.5], fine: (m) => { for (let i = 0; i < 6; i++) { const z = 2.6 - i * 0.867, n = 5; for (let k = 0; k < n; k++) { const x = -9.6 + k * 3.84; m.at(0.98 + 0.07 * chance(i, k)).quad([x, 0.5, z], [x + 3.84, 0.5, z], [x + 3.84, 0.6, z - 0.43], [x, 0.6, z - 0.43]).quad([x, 0.6, z - 0.43], [x + 3.84, 0.6, z - 0.43], [x + 3.84, 0.5, z - 0.867], [x, 0.5, z - 0.867]); } } }, plain: (m) => m.at(1.02).quad([-9.6, 0.6, 2.6], [9.6, 0.6, 2.6], [9.6, 0.6, -2.6], [-9.6, 0.6, -2.6]) },

  /** A fir, without its trunk. */
  fir: { size: [17, 44, 17], stretch: 1.7, fine: (m) => fir(m, 9, 18, true), plain: (m) => fir(m, 5, 7, false) },
  /** The crown of an old pine, in flat clumps on one side and the other. */
  pine: { size: [22, 48, 22], stretch: 1.7, fine: (m) => { ([[0, 44, 0, 4.5, 3.4], [3.5, 38, 1, 5.5, 2.6], [-4, 35, -2, 5.6, 2.5], [1, 31, 5, 5.2, 2.2], [-2, 28, 4.5, 5, 2], [5.5, 27, -3, 5.2, 2], [-5, 23, -4, 5.4, 2]] as const).forEach(([x, y, z, r, h], i) => blob(m, [x, y, z], [r, h, r * 0.9], true, 0.1 * Math.sin(i), i * 5)); }, plain: (m) => { for (const [x, y, z, r, h] of [[0, 43.5, 0, 4.6, 3.6], [3.5, 37.5, 1, 5.7, 3], [-4, 34, -2, 6, 3], [3.5, 28, 0, 6.5, 3], [-5, 24, -2, 5.6, 2.4]] as const) blob(m, [x, y, z], [r, h, r * 0.9], false); } },

  /** Fish split and hung on poles to dry. */
  'fish-rack': { size: [12, 7, 4.5], stretch: 1.4, fine: (m) => { for (const x of [-5.5, 5.5]) m.at(0.7).beam([x, 0, -2], [x, 6.9, 0.3], 0.25).beam([x, 0, 2], [x, 6.9, -0.3], 0.25); for (const [y, z] of [[6.5, 0], [4.6, 0.95], [4.6, -0.95]]) { m.at(0.75).beam([-6, y, z], [6, y, z], 0.18); for (let i = 0; i < 14; i++) { const x = -5.3 + i * 0.8 + 0.2 * chance(i, y), h = 1.5 + 0.4 * chance(i, z + 3), t = 1.35 + 0.3 * chance(i, 9), q: V[] = [[x, y - h, z], [x + 0.28, y - h * 0.5, z + 0.05], [x, y, z], [x - 0.28, y - h * 0.5, z + 0.05]]; m.at(t).quad(q[0], q[1], q[2], q[3]).quad(q[3], q[2], q[1], q[0]); } } }, plain: (m) => { for (const x of [-5.5, 5.5]) m.at(0.7).beam([x, 0, -2], [x, 6.9, 0.3], 0.25, 0.25, false).beam([x, 0, 2], [x, 6.9, -0.3], 0.25, 0.25, false); for (const [y, z] of [[6.5, 0], [4.6, 0.95], [4.6, -0.95]]) m.at(0.75).beam([-6, y, z], [6, y, z], 0.18, 0.18, false).at(1.15).quad([-5.4, y - 1.4, z], [5.4, y - 1.4, z], [5.4, y - 0.2, z], [-5.4, y - 0.2, z]).quad([5.4, y - 1.4, z], [-5.4, y - 1.4, z], [-5.4, y - 0.2, z], [5.4, y - 0.2, z]); } },
  /** Candles hung by their wicks from rods, a dozen to a rod. */
  candles: { size: [9, 2.6, 0.8], stretch: 1.4, plain: 'bare', fine: (m) => { for (const [x0, y, r] of [[-4.3, 2.3, 0.13], [0.3, 2.3, 0.2]]) { m.at(0.45).beam([x0 - 0.1, y, 0.4], [x0 + 4.1, y, 0.4], 0.09); for (let i = 0; i < (r < 0.15 ? 10 : 7); i++) { const x = x0 + 0.25 + i * (r < 0.15 ? 0.39 : 0.57), h = 1.7 - 0.25 * chance(i, 3); m.at(1.08).lathe([[0, y - 0.3 - h], [r, y - 0.25 - h], [r * 0.8, y - 0.35], [0, y - 0.3]], 6, [0.8, 1.05, 1.1], x, 0.4).at(0.5).beam([x, y - 0.3, 0.4], [x, y, 0.4], 0.04, 0.04, false); } } } },
  /** Iron kettles and a dipping tub, where tallow is made into candles. */
  tub: { size: [5, 3.4, 5], stretch: 1.4, fine: (m) => { m.lathe([[2, 0], [2.3, 2.9], [2.1, 2.9], [2, 2.3], [0, 2.3]], 14, [0.95, 1.1, 0.5, 1.5]); for (const y of [0.5, 2.2]) m.at(0.45).lathe([[2.05 + y * 0.1, y], [2.13 + y * 0.1, y], [2.15 + y * 0.1, y + 0.2], [2.07 + y * 0.1, y + 0.2]], 14); m.at(0.7).beam([-2.4, 3.1, 0], [2.4, 3.1, 0], 0.2); }, plain: (m) => m.lathe([[2, 0], [2.35, 2.95], [0, 2.6]], 7, [0.9, 1.2]) },
};
