// What stands in the yard behind a house. Every people keeps hens, hangs out washing and has to go somewhere, so these are
// for all of them. Who has which is in who.ts.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { form } from '../streets/stalls';
import { cloth, TAU } from '../travelers/shapes';

/** Boards side by side from a to b along x, each with its own top, both faces. */
function boards(m: Model, a: number, b: number, y0: number, y1: number, z: number, rich: boolean, { thick = 0.14, wide = 0.75, salt = 0, rough = 0.12 } = {}) {
  if (!rich) { m.at(0.94).box(a, y0, z - thick / 2, b, y1, z + thick / 2, 'b'); return; }
  const n = Math.max(1, Math.round((b - a) / wide)), one = (b - a) / n;
  for (let i = 0; i < n; i++) m.at(0.86 + 0.2 * chance(i, salt)).box(a + i * one + 0.02, y0, z - thick / 2, a + (i + 1) * one - 0.02, y1 - rough * chance(i, salt + 1), z + thick / 2, 'b');
}
/** The same along z, at one x. */
function side(m: Model, x: number, z0: number, z1: number, y0: number, top: (z: number) => number, rich: boolean, salt = 0) {
  const n = rich ? Math.max(1, Math.round((z1 - z0) / 0.75)) : 1, one = (z1 - z0) / n, t = 0.07;
  for (let i = 0; i < n; i++) {
    const a = z0 + i * one + (rich ? 0.02 : 0), b = z0 + (i + 1) * one - (rich ? 0.02 : 0), ya = top(a), yb = top(b);
    m.at(rich ? 0.84 + 0.2 * chance(i, salt) : 0.92).quad([x + t, y0, b], [x + t, y0, a], [x + t, ya, a], [x + t, yb, b]).quad([x - t, y0, a], [x - t, y0, b], [x - t, yb, b], [x - t, ya, a]);
    m.at(0.75).quad([x - t, y0, b], [x + t, y0, b], [x + t, yb, b], [x - t, yb, b]).quad([x + t, y0, a], [x - t, y0, a], [x - t, ya, a], [x + t, ya, a]).at(1.05).quad([x - t, yb, b], [x + t, yb, b], [x + t, ya, a], [x - t, ya, a]);
  }
}
/** A roof of boards that slopes one way, from high at z0 to low at z1, either way. */
function slope(m: Model, x0: number, x1: number, z0: number, y0: number, z1: number, y1: number, rich: boolean, salt = 0) {
  const n = rich ? Math.round((x1 - x0) / 0.85) : 1, one = (x1 - x0) / n, t = 0.16;
  for (let i = 0; i < n; i++) {
    const lo = x0 + i * one + (rich ? 0.02 : 0), hi = x0 + (i + 1) * one - (rich ? 0.02 : 0), [a, b] = z1 > z0 ? [lo, hi] : [hi, lo], d = rich ? 0.05 * (i % 2) : 0, k = rich ? 0.2 * Math.sign(z1 - z0) * chance(i, salt) : 0;
    const P = (x: number, z: number, y: number): V => [x, y + d, z];
    m.at(rich ? 0.92 + 0.2 * chance(i, salt + 1) : 1.02).quad(P(a, z1 + k, y1), P(b, z1 + k, y1), P(b, z0, y0), P(a, z0, y0)).at(0.6).quad(P(b, z1 + k, y1 - t), P(a, z1 + k, y1 - t), P(a, z0, y0 - t), P(b, z0, y0 - t));
    m.at(0.78).quad(P(a, z1 + k, y1 - t), P(b, z1 + k, y1 - t), P(b, z1 + k, y1), P(a, z1 + k, y1)).quad(P(b, z0, y0 - t), P(a, z0, y0 - t), P(a, z0, y0), P(b, z0, y0))
      .quad(P(b, z1 + k, y1 - t), P(b, z0, y0 - t), P(b, z0, y0), P(b, z1 + k, y1)).quad(P(a, z0, y0 - t), P(a, z1 + k, y1 - t), P(a, z1 + k, y1), P(a, z0, y0));
  }
}
const post = (m: Model, x: number, z: number, y0: number, y1: number, w = 0.3) => m.at(0.78).box(x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2, 'b');

export const parts: Forms = {
  // ---------- Round the yard ----------
  /** A bay of board fence. */
  boards: form([10, 5.6, 0.7], (m, rich) => {
    boards(m, -5, 5, -1, 5.5, 0.1, rich, { salt: 3, wide: 0.8, rough: 0.25 });
    for (const y of [1, 4.2]) m.at(0.8).box(-5, y, -0.16, 5, y + 0.35, 0.03);
    for (const x of [-4.85]) post(m, x, -0.15, -1, 5.3, 0.34);
  }, { stretch: [2.1, 1.35, 1.35] }),
  /** A bay of wattle: split rods woven round stakes. */
  wattle: form([8, 4.6, 0.5], (m, rich) => {
    const n = rich ? 13 : 5;
    for (const x of rich ? [-3.9, -2, 0, 2] : [-3.9, 0]) m.at(0.72).beam([x, -1, 0], [x + 0.06, 4.6, 0], 0.24, 0.24);
    if (!rich) { m.at(0.92).box(-4, 0, -0.1, 4, 4.2, 0.1, 'b'); return; }
    m.at(0.6).box(-4, 0.05, -0.04, 4, 4.15, 0.04);
    for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const s = (i + j) % 2 ? 0.13 : -0.13, y = 0.18 + j * 0.325; m.at(0.86 + 0.28 * chance(i, j + 5)).beam([-4 + 2 * i, y, -s], [-2 + 2 * i, y + 0.05 * chance(j, i), s], 0.27, 0.13, false); }
  }, { stretch: [1.7, 1.35, 1.35] }),

  // ---------- Small houses ----------
  /** The privy: boards, a roof that slopes back, and a gap over the door. Its door looks along +z. */
  privy: form([4.6, 8, 5], (m, rich) => {
    const top = (z: number) => 6.75 + ((z + 2) / 4) * 0.75;
    boards(m, -1.9, 1.9, -0.6, 6.7, -1.95, rich, { salt: 11, rough: 0 });
    for (const x of [-1.9, 1.9]) side(m, x, -1.95, 1.95, -0.6, top, rich, 12);
    m.at(0.3).quad([-1.85, 0, 1.75], [1.85, 0, 1.75], [1.85, 7.3, 1.75], [-1.85, 7.3, 1.75]);
    for (const x of [-1.68, 1.68]) m.at(0.85).box(x - 0.25, -0.6, 1.8, x + 0.25, 7.35, 2.05, 'b');
    boards(m, -1.38, 1.38, 0.25, 6.2, 1.96, rich, { salt: 13, rough: 0, wide: 0.7 });
    if (rich) { for (const y of [1, 5.1]) m.at(0.72).box(-1.3, y, 2.03, 1.3, y + 0.4, 2.14); m.at(0.45).box(1, 3.1, 2.03, 1.15, 3.6, 2.25).at(0.2).plate([[0, 4], [0.32, 4.3], [0.2, 4.7], [-0.2, 4.7], [-0.32, 4.3]], 2.035, 2.045); }
    slope(m, -2.3, 2.3, 2.5, 7.75, -2.5, 6.8, rich, 14);
  }, { stretch: 1.25 }),
  /** Hens sleep in it: a box on legs, with a ramp and a little door. */
  henhouse: form([5.4, 5.6, 7], (m, rich) => {
    for (const x of [-2, 2]) for (const z of [-3, 0.4]) post(m, x, z, -0.6, 1.9);
    m.at(0.55).quad([-2.2, 1.7, -3.2], [2.2, 1.7, -3.2], [2.2, 1.7, 0.6], [-2.2, 1.7, 0.6]);
    boards(m, -2.2, 2.2, 1.7, 4.5, -3.2, rich, { salt: 21, rough: 0 }); boards(m, -2.2, 2.2, 1.7, 5.15, 0.6, rich, { salt: 22, rough: 0 });
    for (const x of [-2.2, 2.2]) side(m, x, -3.2, 0.6, 1.7, (z) => 4.5 + ((z + 3.2) / 3.8) * 0.65, rich, 23);
    m.at(0.22).box(-0.55, 1.85, 0.66, 0.55, 3.2, 0.7, 'k');
    m.at(0.95).beam([0, 1.75, 0.7], [0, 0, 3.4], 0.1, 0.95);
    if (rich) for (let i = 0; i < 6; i++) { const t = (i + 0.6) / 6.4; m.at(0.7).box(-0.45, 1.75 - 1.75 * t, 0.68 + 2.7 * t, 0.45, 1.9 - 1.75 * t, 0.8 + 2.7 * t); }
    slope(m, -2.6, 2.6, 1.1, 5.5, -3.5, 4.55, rich, 24);
  }, { stretch: 1.25 }),
  /** A pen for a pig or two: low boards, a trough, and a covered corner at the back. */
  sty: form([11, 4.8, 9], (m, rich) => {
    boards(m, -5.4, 5.4, -0.6, 4, -4.4, rich, { salt: 31 });
    for (const x of [-5.4, 5.4]) side(m, x, -4.4, 4.4, -0.6, (z) => (z < -0.2 ? 3.9 : 2.7), rich, 32);
    if (!rich) { m.at(0.92).box(-5.4, 0.3, 4.3, 5.4, 2.7, 4.5, 'b').at(0.3).box(-5.2, 0, -4.2, 5.2, 0.12, -0.3, 'b').at(0.8).box(-3.6, 0, 2.6, -0.6, 0.75, 3.7, 'b').box(-0.14, 0, -0.45, 0.14, 4.3, -0.15, 'b'); slope(m, -5.5, 5.5, 0.1, 4.75, -4.7, 4, false); return; }
    for (const [a, b] of [[-5.4, 1.6], [4.4, 5.4]]) for (const y of [0.35, 1.25, 2.15]) m.at(0.95).box(a, y, 4.3, b, y + 0.55, 4.45);
    for (const x of [-5.3, -1.9, 1.6, 4.4]) post(m, x, 4.4, -0.6, 3);
    m.at(0.85).box(1.7, 0.3, 4.5, 4.3, 2.6, 4.65); // the gate
    for (const x of [-5.2, 0, 5.2]) post(m, x, -0.3, -0.6, 4.3);
    m.at(0.3).box(-5.2, 0, -4.2, 5.2, 0.12, -0.3, 'b');
    slope(m, -5.5, 5.5, 0.1, 4.75, -4.7, 4, rich, 33);
    m.at(0.8).box(-3.6, 0, 2.6, -0.6, 0.75, 3.7, 'bt').at(0.4).quad([-3.4, 0.55, 3.55], [-0.8, 0.55, 3.55], [-0.8, 0.55, 2.75], [-3.4, 0.55, 2.75]);
  }, { stretch: 1.3 }),
  /** A round oven of clay on a stone bed, its mouth along +z. */
  oven: form([6, 5.6, 6.6], (m, rich) => {
    m.at(0.86).box(-2.9, -0.6, -3, 2.9, 2.2, 3.1, 'b'); if (rich) m.at(1.04).box(-3, 2.2, -3.1, 3, 2.45, 3.25, 'b');
    const s = rich ? 16 : 8, y = rich ? 2.45 : 2.2;
    m.lathe(rich ? [[2.55, y], [2.5, 3.3], [2.15, 4.25], [1.5, 4.95], [0.7, 5.3], [0, 5.38]] : [[2.5, y], [2.2, 4.1], [1.2, 5.1], [0, 5.38]], s, rich ? [0.98, 1, 1.03, 1.08, 1.1] : [0.98, 1.02, 1.1], 0, -0.4);
    m.at(0.95).box(-1.15, y, 1.4, 1.15, 4.35, 2.75, 'b').at(0.14).plate([[-0.7, y + 0.02], [0.7, y + 0.02], [0.7, 3.3], [0.35, 3.75], [-0.35, 3.75], [-0.7, 3.3]], 2.77, 2.79);
    if (rich) m.at(0.5).box(-0.32, 4.35, 1.9, 0.32, 5.5, 2.5, 'b'); else m.at(0.5).box(-0.3, 4.35, 1.9, 0.3, 5.5, 2.5, 'b');
  }, { stretch: 1.3 }),
  /** Two straw hives on a stool. */
  hives: form([5.6, 4.2, 2.6], (m, rich) => {
    if (rich) for (const x of [-2.2, 2.2]) for (const z of [-0.7, 0.7]) post(m, x, z, -0.3, 1.5, 0.24); else for (const x of [-2.2, 2.2]) m.at(0.72).box(x - 0.12, -0.3, -0.8, x + 0.12, 1.5, 0.8, 'tb');
    m.at(0.72).box(-2.7, 1.5, -1.1, 2.7, 1.7, 1.15);
    for (const x of [-1.35, 1.35]) {
      const rows = rich ? 9 : 2, r = (t: number) => 1.08 * Math.sqrt(Math.max(0, 1 - (t * 0.97) ** 2.6));
      for (let k = 0; k < rows; k++) { if (!rich) { m.lathe(k ? [[0.85, 3.1], [0, 3.85]] : [[1.08, 1.7], [0.85, 3.1]], 6, [1], x, 0); continue; } const a = k / rows, b = (k + 1) / rows, mid = (a + b) / 2, puff = rich ? 0.06 : 0; m.at(1).lathe([[r(a), 1.7 + a * 2.2], [r(mid) + puff, 1.7 + mid * 2.2], [k === rows - 1 ? 0 : r(b), 1.7 + b * 2.2]], rich ? 12 : 6, [0.9, 1.1], x, 0); }
      m.at(0.2).box(x - 0.22, 1.72, 1, x + 0.22, 2, 1.16, 'k');
    }
  }, { stretch: 1.25 }),

  // ---------- Washing ----------
  'line-posts': form([15, 6.8, 2.2], (m, rich) => {
    for (const x of [-7.2, 7.2]) { m.at(0.85).beam([x, -0.8, 0], [x, 6.8, 0], 0.3, 0.3); m.at(0.9).beam([x, 6.3, -1], [x, 6.3, 1], 0.22, 0.22); if (rich) m.at(0.75).beam([x, 5.3, 0], [x, 6.25, 0.75], 0.14, 0.14).beam([x, 5.3, 0], [x, 6.25, -0.75], 0.14, 0.14); }
    for (const z of [-0.85, 0.85]) for (let i = 0; i < (rich ? 6 : 2); i++) { const n = rich ? 6 : 2, y = (u: number) => 6.35 - 1.7 * (u - u * u) * 1.1, a = i / n, b = (i + 1) / n; m.at(1).beam([-7.2 + 14.4 * a, y(a), z], [-7.2 + 14.4 * b, y(b), z], 0.07, 0.07, false); }
  }, { stretch: 1.4 }),
  /** What hangs on it, in two dyes. */
  ...Object.fromEntries([0, 1].map((k) => [k ? 'wash-b' : 'wash', form([13.6, 5.2, 1.9], (m, rich) => {
    for (const [line, z] of [[0, -0.85], [1, 0.85]] as const) for (let i = 0; i < 5; i++) if ((i + line) % 2 === k && chance(i, 40 + line) > 0.12) {
      const w = 1.5 + 0.9 * chance(i, 41 + line), x = -6.3 + i * 2.6 + 0.3 * chance(i, 42), h = 2.1 + 1.7 * chance(i, 43 + line), top = (u: number) => 4.68 - 1.7 * ((v) => v - v * v)((x + u * w + 7.2) / 14.4) * 1.1 + 0.45;
      cloth(m, rich ? 6 : 1, rich ? 4 : 1, (u, v) => [x + u * w, top(u) - v * h, z + (rich ? 0.16 * v * Math.sin(u * 9 + i) : 0) + 0.12 * v], (u, v) => 1 + 0.06 * Math.sin(u * 9 + i) * v);
    }
  }, { stretch: 1.4, keep: 0.8 })])),

  // ---------- The garden ----------
  /** Kale and leeks in rows: they stand through the winter. */
  greens: form([10, 1.5, 4.6], (m, rich) => {
    for (let j = 0; j < 3; j++) for (let i = 0; i < (rich ? 8 : 4); i++) {
      const n = rich ? 8 : 4, x = -4.9 + (i + 0.5) * (9.8 / n), z = -1.6 + j * 1.6 + 0.15 * chance(i, j), r = (rich ? 0.52 : 0.85) * (0.8 + 0.4 * chance(i, j + 50));
      if (!rich) { m.at(0.95).lathe([[r, 0], [0, 1.1]], 4, undefined, x, z); continue; }
      const leeks = j === 1, leaves = leeks ? 5 : 7;
      for (let q = 0; q < leaves; q++) {
        const a = q * 2.4 + i, c = Math.cos(a), s = Math.sin(a), o = leeks ? r * 0.6 : r, h = (leeks ? 1.45 : 0.75) * (0.7 + 0.5 * chance(q, i + j)), w = leeks ? 0.09 : 0.26;
        m.lined((k) => k.at(0.85 + 0.3 * chance(q, i + 51)).tri([x + w * 0.4 * s, 0, z - w * 0.4 * c], [x + o * 0.75 * c - w * s, h, z + o * 0.75 * s + w * c], [x + o * 0.75 * c + w * s, h, z + o * 0.75 * s - w * c])
          .tri([x + o * 0.75 * c - w * s, h, z + o * 0.75 * s + w * c], [x + o * 1.15 * c, h * 0.8, z + o * 1.15 * s], [x + o * 0.75 * c + w * s, h, z + o * 0.75 * s - w * c]), 0.8);
      }
    }
  }, { stretch: 1.4 }),
  /** Poles for beans, leaned together over a ridge pole. */
  'bean-poles': form([10, 7.4, 3.4], (m, rich) => {
    const n = rich ? 8 : 5;
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -4.5 + (i * 9) / (n - 1) + 0.2 * chance(i, s + 60); m.at(0.9 + 0.2 * chance(i, s + 61)).beam([x, -0.4, 1.45 * s], [x + 0.1, 7 + 0.4 * chance(i, 62 + s), -0.25 * s], 0.13, 0.13, false); }
    m.at(1).beam([-4.9, 6.45, 0], [4.9, 6.5, 0], 0.14, 0.14);
  }, { stretch: 1.4 }),
  /** Straw, peelings and what the hens leave, waiting for the spring. */
  heap: form([7, 2.6, 5.4], (m, rich) => {
    const n = rich ? 14 : 7, rows = rich ? 5 : 2, p = (i: number, k: number): V => { const a = ((i % n) / n) * TAU, t = k / rows, r = (1 - t) ** 0.7 * (1 + (rich ? 0.12 * (chance(i % n, k + 70) - 0.5) : 0)); return [3.4 * r * Math.cos(a), k ? 2.5 * t ** 0.8 + (rich ? 0.2 * (chance(i % n, k + 71) - 0.5) : 0) * (k < rows ? 1 : 0) : -0.3, 2.6 * r * Math.sin(a)]; };
    for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { m.at(0.9 + 0.1 * k / rows + (rich ? 0.14 * (chance(i, k + 72) - 0.5) : 0)); if (k === rows - 1) m.tri(p(i + 1, k), p(i, k), [0, 2.5, 0]); else m.quad(p(i + 1, k), p(i, k), p(i, k + 1), p(i + 1, k + 1)); }
  }, { stretch: 1.4 }),

  // ---------- Work ----------
  /** A block to split wood on, with the axe in it and some of what was split. */
  chopping: form([5, 3.4, 4], (m, rich) => {
    m.lathe([[1, -0.3], [0.95, 1.7], [0, 1.72]], rich ? 11 : 6, [0.62, 1.2], -0.6, 0);
    m.at(0.95).beam([-0.5, 1.75, 0.1], [1.35, 3.3, 0.5], 0.14, 0.12).at(0.35).beam([-0.75, 1.6, 0.05], [-0.25, 2.2, 0.16], 0.55, 0.13);
    for (let i = 0; i < (rich ? 12 : 4); i++) { const a = i * 2.1, r = 1.3 + 0.9 * chance(i, 81), x = 0.6 + r * 0.9 * Math.cos(a), z = r * 0.75 * Math.sin(a), t = a + chance(i, 82) * 3, l = rich ? 0.65 : 0.8; m.at(0.85 + 0.35 * chance(i, 83)).beam([x - l * Math.cos(t), 0.17, z - l * Math.sin(t)], [x + l * Math.cos(t), 0.2 + 0.25 * chance(i, 84), z + l * Math.sin(t)], 0.3, 0.3); }
  }),
  /** A washtub on two blocks, with a bucket beside it. */
  tub: form([5.4, 2.8, 3.4], (m, rich) => {
    const s = rich ? 14 : 7;
    for (const x of [-1.7, 0.1]) m.at(0.6).box(x - 0.3, -0.2, -0.9, x + 0.3, 0.9, 0.9, 'b');
    m.lathe([[1.3, 0.9], [1.6, 2.6], [1.48, 2.6], [1.38, 2], [0, 2]], s, [0.95, 1.1, 0.6, 1.25], -0.8, 0); if (rich) for (const [y, r] of [[1.2, 1.38], [2.2, 1.55]]) m.lathe([[r, y], [r + 0.06, y], [r + 0.06, y + 0.14], [r, y + 0.14]], s, [0.45, 0.45, 0.45], -0.8, 0);
    m.lathe([[0.5, 0], [0.66, 1.25], [0.58, 1.25], [0.5, 0.3], [0, 0.3]], rich ? 10 : 5, [0.85, 1.05, 0.5, 0.35], 1.9, 0.7);
  }),
/** It leans: its foot towards +z and its top against a wall behind it. */
  ladder: form([1.9, 12, 3.4], (m, rich) => { const z = (y: number) => 1.6 - (y / 12) * 3.2; for (const x of [-0.8, 0.8]) m.at(0.9).beam([x, 0, z(0)], [x * 0.85, 12, z(12)], 0.16, 0.2); for (let i = 0; i < (rich ? 10 : 6); i++) { const y = 0.9 + i * (rich ? 1.12 : 2); m.at(1.05).beam([-0.78, y, z(y)], [0.78, y, z(y)], 0.15, 0.12, false); } }, { stretch: 1.4 }),
  /** Big clay jars against a wall, for oil, grain or rain. */
  jars: form([7, 3.4, 2.6], (m, rich) => { for (let i = 0; i < 3; i++) { const k = 0.78 + 0.3 * chance(i, 91), x = -2.3 + i * 2.25; m.lathe((rich ? [[0.5, -0.1], [1, 1], [1.08, 1.7], [0.8, 2.5], [0.48, 2.8], [0.62, 3.05], [0.5, 3.05], [0.38, 2.8], [0, 2.6]] : [[0.5, -0.1], [1.05, 1.5], [0.5, 2.9], [0, 2.9]]).map(([r, y]) => [r * k, y * k] as const), rich ? 13 : 6, rich ? [0.9, 1, 1.05, 1.02, 0.95, 1.1, 0.5, 0.3] : [0.95, 1.02, 0.5], x, 0.25 * (i % 2)); } }),
};
