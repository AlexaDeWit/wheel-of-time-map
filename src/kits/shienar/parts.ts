// Shienar's own parts: what a fortress town needs at the edge of the Blight. What the Borderlands share is in ../borderland.
// From the books: a dry moat full of man-high spikes behind a low slanted wall, archers' balconies, the stooping Black
// Hawk on gold, and border towers with a walled ramp, kettles, a mirror and a fire cup (EotW 46, 48; TGH 2, 3).
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';

const TAU = Math.PI * 2;
/** Spikes, each a narrow pyramid, in uneven rows. */
const spikes = (m: Model, nx: number, nz: number, r: number) => {
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -25 + (i + 0.5 + 0.5 * (chance(i, j) - 0.5)) * (50 / nx), z = -25 + (j + 0.5 + 0.5 * (chance(j, i + 9) - 0.5)) * (50 / nz), h = 5.4 + 0.8 * chance(i + 3, j), a = chance(i, j + 5) * 2, lean = 0.5 * (chance(i, j + 6) - 0.5);
    const p = (k: number): V => [x + r * Math.cos(a + (k * TAU) / 3), 0, z + r * Math.sin(a + (k * TAU) / 3)], top: V = [x + lean, h, z + lean];
    for (let k = 0; k < 3; k++) m.at(1 + 0.25 * (k - 1)).tri(p(k + 1), p(k), top);
  }
};

const RAMP = { r0: 27, r1: 39, wall: 2, high: 50 };
/** A ramp that winds once round a tower, with a wall along its outer side: from the ground at +z to a landing at its top,
 *  just short of where it began. */
const ramp = (m: Model, rich: boolean) => {
  const n = rich ? 44 : 20, { r0, r1, wall, high } = RAMP, turn = 0.9, flat = 0.86, H = (t: number) => high * Math.min(1, t / flat);
  const at = (t: number, y: number, r: number): V => { const a = t * turn * TAU; return [r * Math.sin(a), y, r * Math.cos(a)]; };
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, ya = H(a), yb = H(b), p = 6.5, rin = r1 - wall;
    m.at(0.97).quad(at(a, -6, r1), at(b, -6, r1), at(b, yb + p, r1), at(a, ya + p, r1));
    m.at(1.08).quad(at(a, ya + p, r1), at(b, yb + p, r1), at(b, yb + p, rin), at(a, ya + p, rin));
    m.at(0.78).quad(at(b, yb, rin), at(a, ya, rin), at(a, ya + p, rin), at(b, yb + p, rin));
    m.at(0.9).quad(at(a, ya, rin), at(b, yb, rin), at(b, yb, r0), at(a, ya, r0));
    if (!rich) continue;
    for (let y = 0, j = 0; y + 2.4 < ya + p; y += 2.4, j++) if (chance(i, j + 12) < 0.34) {
      const o = r1 + 0.35, e = (b - a) * 0.03, t0 = a + e, t1 = b - e; // stones in its face
      m.at(0.98 + 0.09 * chance(j, i)).quad(at(t0, y + 0.1, o), at(t1, y + 0.1, o), at(t1, y + 2.3, o), at(t0, y + 2.3, o)).at(0.7).quad(at(t0, y + 0.1, r1), at(t1, y + 0.1, r1), at(t1, y + 0.1, o), at(t0, y + 0.1, o));
      m.at(0.85).quad(at(t1, y + 0.1, o), at(t1, y + 0.1, r1), at(t1, y + 2.3, r1), at(t1, y + 2.3, o)).at(1.05).quad(at(t0, y + 2.3, o), at(t1, y + 2.3, o), at(t1, y + 2.3, r1), at(t0, y + 2.3, r1));
    }
    if (i % 2 === 0) { const t = (a + b) / 2; m.at(0.18).quad(at(t - 0.0012, H(t) + 2.6, r1 + 0.06), at(t + 0.0012, H(t) + 2.6, r1 + 0.06), at(t + 0.0012, H(t) + 5.2, r1 + 0.06), at(t - 0.0012, H(t) + 5.2, r1 + 0.06)); }
  }
  m.at(0.9).quad(at(1, -6, r1), at(1, -6, r0 - 3), at(1, high, r0 - 3), at(1, high, r1)).quad(at(1, high, r1), at(1, high, r1 - wall), at(1, high + 6.5, r1 - wall), at(1, high + 6.5, r1));
  m.at(0.9).quad(at(0, -6, r1 - wall), at(0, -6, r1), at(0, 6.5, r1), at(0, 6.5, r1 - wall));
  // The landing ends in a wall too.
  for (const s of [1, -1]) { const t = s > 0 ? 1 : 0.992, q = [at(t, high, r1 - wall), at(t, high, r0 - 2), at(t, high + 6.5, r0 - 2), at(t, high + 6.5, r1 - wall)]; m.at(s > 0 ? 0.95 : 0.78); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[3], q[2], q[1], q[0]); }
  m.at(1.08).quad(at(1, high + 6.5, r0 - 2), at(0.992, high + 6.5, r0 - 2), at(0.992, high + 6.5, r1 - wall), at(1, high + 6.5, r1 - wall));
};

/** The stooping Black Hawk, head down and wings swept back. Drawn for this map. */
const hawk = (m: Model, rich: boolean) => {
  m.at(1).plate([[0, 0.9], [0.5, 1.9], [0.42, 3.6], [0, 4.4], [-0.42, 3.6], [-0.5, 1.9]], 0, 0.12);
  for (const s of [1, -1]) {
    const w = ([[0.3, 1.9], [1.3, 2.3], [2.1, 3.5], [2.3, 5.4], [1.5, 4.5], [0.38, 3.4]] as [number, number][]).map(([x, y]): [number, number] => [s * x, y]);
    m.at(1.15).plate(s > 0 ? w : w.reverse(), 0, 0.1);
  }
  m.at(1).plate([[0, 4.2], [0.6, 5.9], [0, 5.5], [-0.6, 5.9]], 0, 0.1).plate([[-0.34, 0.95], [-0.12, 0.42], [0.18, 0.05], [0.16, 0.5], [0.34, 0.95], [0, 1.3]], 0, 0.14);
  if (!rich) return;
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const x = s * (0.8 + i * 0.42), y = 3.1 + i * 0.5; m.at(1.5).beam([x, y - 0.5, 0.12], [x + s * 0.16, y + 0.7, 0.12], 0.07, 0.07, false); }
  for (const s of [1, -1]) m.at(1.5).beam([s * 0.12, 4.5, 0.12], [s * 0.34, 5.6, 0.12], 0.06, 0.06, false);
  m.at(2.2).slab(-0.17, 0.72, 0.14, -0.07, 0.82, 0.18);
};

export const mine: Forms = {
  'spike-field': { size: [50, 6.2, 50], stretch: 1.5, fine: (m) => spikes(m, 9, 10, 0.48), plain: (m) => spikes(m, 5, 6, 0.62) },
  /** The lip of the moat: low, and slanted so that nobody can hide behind it. +z faces away from the moat. */
  'moat-wall': {
    size: [60, 3.4, 5], stretch: [1.5, 1.3, 1.3],
    fine: (m) => { lip(m); for (let i = 1; i < 12; i++) m.at(0.72).quad([-30.06 + i * 5, -0.4, 2.44], [-29.94 + i * 5, -0.4, 2.44], [-29.94 + i * 5, 3.4, -1.46], [-30.06 + i * 5, 3.4, -1.46]); },
    plain: (m) => lip(m),
  },
  /** One side of the paved ground round the moat, falling away from it on every side. Its inner edge is at the back. Modelled at
   *  a tenth: at full size it is 1,040 long outside, 560 inside, 240 deep and 30 high. */
  'terrace-slope': { size: [104, 3, 24], stretch: 12, fine: (m) => slab(m, true), plain: (m) => slab(m, false) },
  /** A bridge of heavy timbers, lowered. It lies along z. */
  drawbridge: {
    size: [14, 2.2, 36], stretch: [3.6, 1.4, 1.9],
    fine: (m) => { for (let i = 0; i < 24; i++) { const z = -18 + i * 1.5; m.at(0.92 + 0.18 * chance(i, 3)).box(-7, 1.4, z + 0.04, 7, 2.1 + 0.1 * chance(i, 4), z + 1.46); } for (const x of [-5.5, 0, 5.5]) m.at(0.7).box(x - 0.6, 0, -18, x + 0.6, 1.4, 18, 't'); for (const s of [-1, 1]) m.at(0.5).box(s * 6.8 - 0.25, 2.1, -18, s * 6.8 + 0.25, 2.5, 18, 'b'); },
    plain: (m) => { m.at(0.97).box(-7, 1.4, -18, 7, 2.15, 18); for (const x of [-5.5, 0, 5.5]) m.at(0.7).box(x - 0.6, 0, -18, x + 0.6, 1.4, 18, 't'); },
  },
  /** An archers' balcony on an inner wall: a stone box on brackets, with slits. y = 0 is the foot of its brackets. */
  'archers-balcony': {
    size: [14, 10.8, 5.6], stretch: 1.4, // its simple form leaves out the brackets' steps
    fine: (m) => {
      for (const x of [-5.5, 0, 5.5]) m.at(0.85).box(x - 0.8, 0, 0, x + 0.8, 1.6, 1.8, 'k').at(0.92).box(x - 0.8, 1.6, 0, x + 0.8, 3.2, 3.8, 'k');
      m.at(1).box(-7, 3.2, 0, 7, 7.2, 5.2, 'kt').at(1.06).box(-7.3, 3.2, 0, 7.3, 3.8, 5.5, 'k').at(0.55).quad([-6, 7, 4.2], [6, 7, 4.2], [6, 7, 0], [-6, 7, 0]);
      for (let i = 0; i < 4; i++) { const x = -5.25 + i * 3.5; m.at(1.02).box(x - 1.1, 7.2, 4, x + 1.1, 10.4, 5.2, 'b').at(1.1).box(x - 1.25, 10.3, 3.9, x + 1.25, 10.8, 5.35); }
      for (let i = 0; i < 3; i++) m.at(0.98).box(-2.85 + i * 3.5 - 0.66, 7, 4, -2.85 + i * 3.5 + 0.66, 7.25, 5.2, 'b');
      for (const s of [-1, 1]) m.at(0.97).box(s * 6.4 - 0.6, 7.2, 0, s * 6.4 + 0.6, 10.4, 4, 'b').at(0.16).quad([s * 3.5 - 0.15, 4.4, 5.25], [s * 3.5 + 0.15, 4.4, 5.25], [s * 3.5 + 0.15, 6.6, 5.25], [s * 3.5 - 0.15, 6.6, 5.25]);
    },
    plain: (m) => { for (const x of [-5.5, 0, 5.5]) m.at(0.88).box(x - 0.8, 0, 0, x + 0.8, 1.6, 1.8, 'ktb').box(x - 0.8, 1.6, 0, x + 0.8, 3.2, 3.8, 'kt'); m.at(1).box(-7.1, 3.2, 0, 7.1, 7.2, 5.3, 'k').quad([-6.4, 7.2, 0.1], [-6.4, 7.2, 4], [-6.4, 10.4, 4], [-6.4, 10.4, 0.1]).quad([6.4, 7.2, 4], [6.4, 7.2, 0.1], [6.4, 10.4, 0.1], [6.4, 10.4, 4]); for (let i = 0; i < 4; i++) { const x = -5.25 + i * 3.5; m.at(1.02).box(x - 1.15, 7.2, 4, x + 1.15, 10.7, 5.2, 'bk'); } },
  },
  /** A long flag at a masthead. Pole and cloth are parts of their own. */
  pole: { size: [0.7, 22, 0.7], stretch: 1.6, fine: (m) => m.at(0.9).lathe([[0.3, -1], [0.17, 21], [0.34, 21.4], [0, 22]], 6), plain: (m) => m.at(0.9).lathe([[0.3, -1], [0.17, 21.5], [0, 22]], 4) },
  pennant: {
    size: [14, 4.4, 2.2], stretch: 1.6,
    fine: (m) => { const n = 12, p = (i: number, s: number): V => { const t = i / n; return [14 * t, 2.2 + s * 2 * (1 - 0.72 * t) + 0.25 * Math.sin(t * 7), 0.95 * Math.sin(t * 9) * t]; }; for (let i = 0; i < n; i++) { m.at(0.96 + 0.16 * Math.sin(i * 1.6)).quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1)).quad(p(i + 1, -1), p(i, -1), p(i, 1), p(i + 1, 1)); } },
    plain: (m) => { const p = (i: number, s: number): V => { const t = i / 5; return [14 * t, 2.2 + s * 2 * (1 - 0.72 * t) + 0.25 * Math.sin(t * 7), 0.95 * Math.sin(t * 9) * t]; }; for (let i = 0; i < 5; i++) m.at(0.96).quad(p(i, -1), p(i + 1, -1), p(i + 1, 1), p(i, 1)).quad(p(i + 1, -1), p(i, -1), p(i, 1), p(i + 1, 1)); },
  },
  /** Cloth that hangs down a wall from a rod. The hawk goes in its middle, 4 up. */
  banner: {
    size: [8, 16, 0.8], stretch: 1.5,
    fine: (m) => { const n = 8; for (let i = 0; i < n; i++) { const a = -4 + i, z = (u: number) => 0.34 + 0.14 * Math.sin(u * 1.9); for (let k = 0; k < 4; k++) m.at(0.97 + 0.07 * Math.sin(a * 1.9 + 1)).quad([a, 1.2 + k * 3.55, z(a)], [a + 1, 1.2 + k * 3.55, z(a + 1)], [a + 1, 4.75 + k * 3.55, z(a + 1)], [a, 4.75 + k * 3.55, z(a)]); if (i % 2 === 0) m.at(0.9).tri([a, 1.2, z(a)], [a + 1, 0, z(a + 1)], [a + 2, 1.2, z(a + 2)]); } m.at(0.5).beam([-4.4, 15.5, 0.4], [4.4, 15.5, 0.4], 0.4); },
    plain: (m) => m.at(0.96).quad([-4, 0.6, 0.36], [4, 0.6, 0.36], [4, 15.6, 0.36], [-4, 15.6, 0.36]),
  },
  hawk: { size: [4.6, 6, 0.2], stretch: 2, fine: (m) => hawk(m, true), plain: (m) => hawk(m, false) },
  /** A lean-to forge: hearth, hood, anvil. The wall it leans on is behind it, and its shingles and fire are parts of their own. */
  forge: {
    size: [16, 16, 11], stretch: 1.3,
    fine: (m) => {
      m.at(0.95).box(-3.4, 0, 0, 3.4, 2.8, 4.6, 'kb').at(0.35).quad([-2.6, 2.84, 4], [2.6, 2.84, 4], [2.6, 2.84, 0.5], [-2.6, 2.84, 0.5]).at(0.9);
      const hood = (y0: number, x0: number, z0: number, y1: number, x1: number, z1: number) => m.quad([-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1]).quad([x0, y0, z0], [x0, y0, 0], [x1, y1, 0], [x1, y1, z1]).quad([-x0, y0, 0], [-x0, y0, z0], [-x1, y1, z1], [-x1, y1, 0]);
      hood(6.4, 3.4, 4.6, 10, 1.5, 2.2); hood(10, 1.5, 2.2, 16, 1.3, 2);
      m.at(0.3).quad([3.3, 6.42, 0], [3.3, 6.42, 4.5], [-3.3, 6.42, 4.5], [-3.3, 6.42, 0]);
      for (const x of [-3, 3]) m.at(0.92).box(x - 0.4, 2.8, 0, x + 0.4, 6.4, 1, 'ktb');
      m.at(0.7).lathe([[0.9, 0], [0.8, 1.7], [0, 1.7]], 8, undefined, 0.5, 8).at(0.5).box(-0.7, 1.7, 7.6, 1.5, 2.3, 8.4, 'b').box(-1.1, 2.3, 7.45, 1.7, 2.9, 8.55);
      for (let i = 0; i < 5; i++) m.at(0.9 + 0.2 * chance(i, 6)).box(-7.6 + i * 0.7, 0, 0.3, -7 + i * 0.7, 2 + 1.6 * chance(i, 2), 1.6, 'b');
      m.at(0.75).lathe([[1.1, 0], [1.25, 2.1], [1, 2.1], [1, 1.7], [0, 1.7]], 10, [0.8, 1, 0.5, 0.35], 5.4, 6.5);
    },
    plain: (m) => m.at(0.95).box(-3.4, 0, 0, 3.4, 2.8, 4.6, 'kb').at(0.9).quad([-3.4, 6.4, 4.6], [3.4, 6.4, 4.6], [1.4, 10.5, 2], [-1.4, 10.5, 2]).box(-3.3, 2.8, 0, 3.3, 6.4, 0.9, 'kb').box(-1.4, 10, 0, 1.4, 16, 2, 'kb').quad([3.4, 6.4, 4.6], [3.4, 6.4, 0], [1.4, 10.5, 0], [1.4, 10.5, 2]).quad([-3.4, 6.4, 0], [-3.4, 6.4, 4.6], [-1.4, 10.5, 2], [-1.4, 10.5, 0]).at(0.9).box(-7.6, 0, 0.3, -4.2, 2.8, 1.6, 'kb').at(0.55).box(-0.9, 0, 7.5, 1.6, 2.9, 8.5, 'b').box(4.3, 0, 5.4, 6.5, 2, 7.6, 'b'),
  },
  fountain: {
    size: [16, 8, 16], stretch: 1.4,
    fine: (m) => m.at(1).lathe([[7.6, -1], [7.6, 1.6], [8, 1.7], [8, 2.3], [6.9, 2.3], [6.9, 0.6], [0, 0.6]], 16, [0.95, 1, 1.05, 1.1, 0.7, 0.5]).lathe([[1.3, 0.5], [0.8, 1.4], [0.7, 4.6], [2.6, 5.3], [2.8, 5.8], [2.3, 5.8], [0.6, 5.5], [0.5, 7.2], [0, 7.6]], 12, [0.95, 1, 0.8, 1.08, 1.1, 0.7, 1, 1.1]),
    plain: (m) => m.lathe([[7.8, -1], [7.9, 2.3], [6.9, 2.3], [6.9, 0.6], [0, 0.6]], 8, [0.98, 1.1, 0.7, 0.5]).at(1).lathe([[1, 0.5], [0.8, 4.6], [2.8, 5.8], [0, 7.6]], 6, [1, 0.85, 1.05]),
  },

  // ---------- The towers along the Blight ----------
  /** Once round a shaft 54 wide, up to 50. It starts at +z and climbs towards +x; the landing is a little short of where it began. */
  'tower-ramp': { size: [78.7, 56.5, 78.7], stretch: 1.3, fine: (m) => ramp(m, true), plain: (m) => ramp(m, false) },
  'mirror-frame': {
    size: [13, 20, 5], stretch: 1.3,
    fine: (m) => { for (const s of [-1, 1]) { m.at(0.9).beam([s * 6.1, 0, 0], [s * 6.1, 11, 0], 0.5, 0.6).beam([s * 6.1, 0.3, 2.3], [s * 6.1, 7.5, 0], 0.35).beam([s * 6.1, 0.3, -2.3], [s * 6.1, 7.5, 0], 0.35).beam([s * 6.1, 11, 0], [s * 1.5, 16, 0], 0.4); } m.beam([-6.1, 0.3, 0], [6.1, 0.3, 0], 0.5).at(1.1).lathe([[0, 15.6], [1.2, 16], [2.2, 17.6], [2.5, 19.6], [2.25, 19.6], [1.5, 17.8], [0, 17.2]], 10, [0.8, 0.95, 1.1, 1.2, 0.5, 0.4]); },
    plain: (m) => { for (const s of [-1, 1]) m.at(0.95).quad([s * 6.1 - 0.3, 0, 0.1], [s * 6.1 + 0.3, 0, 0.1], [s * 6.1 + 0.3, 11, 0.1], [s * 6.1 - 0.3, 11, 0.1]).quad([s * 6.1 + 0.3, 0, -0.1], [s * 6.1 - 0.3, 0, -0.1], [s * 6.1 - 0.3, 11, -0.1], [s * 6.1 + 0.3, 11, -0.1]).beam([s * 6.1, 11, 0], [s * 1.5, 16, 0], 0.4, 0.4, false); m.at(1).lathe([[0, 15.6], [2.4, 18], [2.4, 19.6], [0, 17.2]], 6, [0.9, 1.1, 0.45]); },
  },
  /** The mirror, tipped down and away from the sun, as it hangs when nothing is being said. */
  mirror: {
    size: [11, 11, 4.4], stretch: 1.3,
    fine: (m) => disc(m, 24, true), plain: (m) => disc(m, 12, false),
  },
  /** A kettle of oil on the edge of a parapet, with its fire under it. */
  kettle: {
    size: [5, 5.4, 5], stretch: 1.4,
    fine: (m) => { m.at(1).lathe([[0, 1.6], [1.3, 1.8], [2.1, 2.9], [2.2, 4.2], [1.8, 4.9], [2.1, 5.2], [1.8, 5.2], [1.6, 4.6], [0, 4.6]], 12, [0.7, 0.8, 0.95, 1.05, 1.1, 1.2, 0.5, 0.3]); for (let i = 0; i < 3; i++) { const a = i * 2.0944; m.at(0.9).beam([2.3 * Math.cos(a), 0, 2.3 * Math.sin(a)], [1.6 * Math.cos(a), 2.6, 1.6 * Math.sin(a)], 0.3); } },
    plain: (m) => { for (let i = 0; i < 3; i++) { const a = i * 2.0944; m.at(0.9).beam([2.3 * Math.cos(a), 0, 2.3 * Math.sin(a)], [1.6 * Math.cos(a), 2.6, 1.6 * Math.sin(a)], 0.3, 0.3, false); } m.at(0.95).lathe([[0, 1.6], [2.15, 3.2], [2, 5.2], [0, 4.7]], 7, [0.8, 1.05, 0.4]); },
  },
  bell: {
    size: [8, 9, 8], stretch: 1.5,
    fine: (m) => m.at(0.4).lathe([[0, 0.02], [3.9, 0.02]], 18).at(1).lathe([[3.9, 0], [3.6, 0.9], [2.7, 2.6], [2.3, 5.2], [1.8, 6.6], [0.5, 7.2], [0.5, 9], [0, 9]], 18, [1.15, 1, 0.95, 1, 1.1, 0.7, 0.7]).at(0.5).lathe([[0, 0.05], [0.6, 0.4], [0, 1.2]], 8),
    plain: (m) => m.at(1).lathe([[0, 0], [3.9, 0], [2.5, 3], [1.8, 6.6], [0.5, 7.2], [0.5, 9], [0, 9]], 8),
  },
  borderpost: {
    size: [2.6, 11, 2.2], stretch: 1.3,
    fine: (m) => { for (let k = 0; k < 5; k++) { const a = k * 2.1, w = 1.05 - k * 0.05; m.at(0.94 + 0.1 * chance(k, 2)).box(-w, k ? a : -2, -w * 0.8, w, a + 2.03, w * 0.8, 'b').at(0.7).box(-w + 0.06, a + 2.03, -w * 0.8 + 0.06, w - 0.06, a + 2.1, w * 0.8 - 0.06, 'tb'); } m.at(1.05).box(-1, 10.5, -0.85, 1, 10.7, 0.85).tri([-0.95, 10.7, 0.8], [0.95, 10.7, 0.8], [0, 11, 0]).tri([0.95, 10.7, 0.8], [0.95, 10.7, -0.8], [0, 11, 0]).tri([0.95, 10.7, -0.8], [-0.95, 10.7, -0.8], [0, 11, 0]).tri([-0.95, 10.7, -0.8], [-0.95, 10.7, 0.8], [0, 11, 0]); m.at(0.8).box(-1.3, -2, -1.1, 1.3, 0.5, 1.1, 'b'); },
    plain: (m) => m.at(0.95).box(-0.95, -2, -0.78, 0.95, 10.9, 0.78, 'b').at(0.82).box(-1.3, -2, -1.1, 1.3, 0.5, 1.1, 'b'),
  },
  /** A bay of upright stakes, sharpened. */
  stakes: {
    size: [10, 9, 0.9], stretch: [1.4, 1.3, 1.3],
    fine: (m) => { for (let i = 0; i < 12; i++) { const x = -5 + (i + 0.5) * 0.833, r = 0.4, h = 7.6 + 0.7 * chance(i, 3); m.at(0.9 + 0.2 * chance(i, 5)).lathe([[r, -2], [r, h], [0, h + 1.1]], 6, undefined, x, 0); } for (const y of [2, 5.6]) m.at(0.75).box(-5, y, -0.62, 5, y + 0.45, -0.3); },
    plain: (m) => { m.at(0.92).box(-5, -2, -0.38, 5, 7.6, 0.38, 'btlr'); for (let i = 0; i < 12; i++) { const x = -5 + (i + 0.5) * 0.833; m.at(1.02).tri([x - 0.41, 7.6, 0.38], [x + 0.41, 7.6, 0.38], [x, 9, 0]).tri([x + 0.41, 7.6, -0.38], [x - 0.41, 7.6, -0.38], [x, 9, 0]); } },
  },
};

function lip(m: Model) {
  m.at(0.98).quad([-30, -0.5, 2.5], [30, -0.5, 2.5], [30, 3.4, -1.5], [-30, 3.4, -1.5]).at(0.85).quad([30, -0.5, -2.5], [-30, -0.5, -2.5], [-30, 3.4, -2.5], [30, 3.4, -2.5]).at(1.1).quad([-30, 3.4, -1.5], [30, 3.4, -1.5], [30, 3.4, -2.5], [-30, 3.4, -2.5]);
  m.at(0.9).quad([30, -0.5, 2.5], [30, -0.5, -2.5], [30, 3.4, -2.5], [30, 3.4, -1.5]).quad([-30, 3.4, -1.5], [-30, 3.4, -2.5], [-30, -0.5, -2.5], [-30, -0.5, 2.5]);
}
function slab(m: Model, rich: boolean) {
  const a = 28, b = 52, d = 24, n = rich ? 12 : 1, X = (t: number) => a + (b - a) * t;
  for (let i = 0; i < n; i++) {
    const s = i / n, t = (i + 1) / n, y = (u: number) => 3 * (1 - u);
    if (!rich) { m.at(0.98).quad([-b, 0, d], [b, 0, d], [a, 3, 0], [-a, 3, 0]); continue; }
    const k = 10; // broad bands of paving, every other a shade darker
    for (let j = 0; j < k; j++) { const x = (u: number, v: number) => X(v) * ((2 * u) / k - 1); m.at(0.98 + 0.05 * Math.sin(i * 1.9 + j * 2.3)).quad([x(j, t), y(t), d * t], [x(j + 1, t), y(t), d * t], [x(j + 1, s), y(s), d * s], [x(j, s), y(s), d * s]); }
  }
  m.at(0.8).quad([a, -0.1, 0], [-a, -0.1, 0], [-a, 3, 0], [a, 3, 0]); // polished facing, down into the moat
}
function disc(m: Model, n: number, rich: boolean) {
  const tip = 0.38, c = Math.cos(tip), s = Math.sin(tip), at = (r: number, a: number, z: number): V => { const y = r * Math.sin(a), q = y * c - z * s; return [r * Math.cos(a), 5.5 + q, 2.2 + y * s + z * c]; };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 1) / n) * TAU;
    m.at(1.25).quad(at(4.9, a, 0.1), at(4.9, b, 0.1), at(2.5, b, -0.05), at(2.5, a, -0.05)).tri(at(2.5, a, -0.05), at(2.5, b, -0.05), at(0, 0, -0.1)).at(0.6).tri(at(5.4, b, -0.2), at(5.4, a, -0.2), at(0, 0, -0.35));
    m.at(0.8).quad(at(5.4, a, 0.2), at(5.4, b, 0.2), at(4.9, b, 0.2), at(4.9, a, 0.2));
    if (rich) m.at(0.7).quad(at(5.4, a, -0.2), at(5.4, b, -0.2), at(5.4, b, 0.2), at(5.4, a, 0.2));
  }
}
