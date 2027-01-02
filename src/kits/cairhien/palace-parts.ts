// What the great houses and public works of Cairhien need beside the parts of an ordinary house.
// From the books: dark squared stone, tall narrow windows high above the ground, a ramp up to bronze gates.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { TRIM, bare, courses, light, slab, type Face } from './parts';

const flat: Face = (x, y, z) => [x, y, z];
const BAY = { w: 72, h: 60 };
/** A length of palace wall with its plinth, piers, three windows out of reach, cornice and rail. It stands on a `block` that
 *  ends 57 up, and its rail shows both its faces. */
const palace = (rich: boolean) => (m: Model) => {
  const r = BAY.w / 2;
  if (rich) courses(m, BAY.w, 52, 8, 4, 0.35); else m.at(0.93).quad([-r, 0, 0.3], [r, 0, 0.3], [r, 52, 0.3], [-r, 52, 0.3]);
  m.at(0.95).box(-r, -1, 0, r, 3, 2, 'kb').at(1.3).box(-r, 3, 0, r, 4.6, 1.3, 'kb');
  for (const [a, b] of [[-r, -r + 3], [-14, -10], [10, 14], [r - 3, r]]) {
    if (!rich) { m.at(1.14).quad([a, 4.6, 0.9], [b, 4.6, 0.9], [b, 51, 0.9], [a, 51, 0.9]); continue; }
    for (let k = 0; k < 4; k++) { m.at(1.1 + 0.08 * (k % 2)); slab(m, flat, a, 4.6 + k * 11.6, b, 4.6 + (k + 1) * 11.6 - 0.2, 0, 1, false); }
  }
  for (const x of [-23.5, 0, 23.5]) { light(m, flat, x, 25, 4.6, 18, rich, 5, TRIM); if (rich) { m.at(1.2); slab(m, flat, x - 3.4, 12, x + 3.4, 19, 0, 0.8); } }
  m.at(0.9).box(-r, 51, 0, r, 52.2, 1.2, 'k').at(1.3).box(-r, 53.6, 0, r, 54.8, 2, 'k').at(TRIM).box(-r, 54.8, 0, r, 56.2, 2.6, 'k').at(1).box(-r, 56.2, -1.6, r, 59.2, 0.6, 'b').at(TRIM).box(-r, 59.2, -1.9, r, 60, 0.9);
  if (rich) for (let i = 0; i < 12; i++) { const x = -r + (i + 0.5) * (BAY.w / 12); m.at(1.25); slab(m, flat, x - 1.1, 52.2, x + 1.1, 53.6, 0, 1.7, false); }
};

/** A street's stair up one step of the terraces, towards -z, in a cut between two walls that are as high as the ground above. */
const STAIR = { w: 46.875, h: 20, half: 15, treads: 28 };
const stair = (rich: boolean) => (m: Model) => {
  const { w, h, half, treads } = STAIR, r = w / 2;
  for (const s of [-1, 1]) {
    const a = s < 0 ? -r : half, b = s < 0 ? -half : r;
    m.at(0.97).box(a, -3, -r, b, h - 0.9, r, s < 0 ? 'bkr' : 'bkl').at(1.1).box(a - 0.01, h - 0.9, -r, b + 0.01, h + 0.6, r + 0.5, 'kblr');
  }
  if (!rich) { m.at(1).quad([-half, 0.5, r], [half, 0.5, r], [half, h + 0.2, -r], [-half, h + 0.2, -r]); return; }
  for (let k = 0; k < treads; k++) { const y = ((k + 1) * h) / treads, z = r - (k * w) / treads, back = z - w / treads - 0.3; m.at(0.82 + 0.05 * chance(k, 1)).quad([-half, y - h / treads - 0.1, z], [half, y - h / treads - 0.1, z], [half, y, z], [-half, y, z]).at(1.05 + 0.06 * chance(k, 2)).quad([-half, y, z], [half, y, z], [half, y, back], [-half, y, back]); }
};

const RAMP = { w: 90, h: 22, d: 180 };
/** A street that climbs to a gate between low walls: paved, up towards -z. */
const ramp = (rich: boolean) => (m: Model) => {
  const { w, h, d } = RAMP, r = w / 2, y = (z: number) => h * (0.5 - z / d), n = rich ? 15 : 1;
  for (const s of [-1, 1]) for (let k = 0; k < (rich ? 6 : 2); k++) { // the walls go up by level steps
    const c = rich ? 6 : 2, z1 = d / 2 - (k * d) / c, z0 = z1 - d / c, a = s < 0 ? -r : r - 5, top = y(z0) + 3.4;
    m.at(0.97).box(a, -1, z0, a + 5, top, z1, 'bk').at(1.08).box(a - 0.5, top, z0 - 0.5, a + 5.5, top + 1, z1 + 0.5, 'b');
    if (rich) m.at(1).box(a + 0.3, top + 1, z1 - 4.6, a + 4.7, top + 3.4, z1 - 0.2, 'b');
  }
  for (let j = 0; j < n; j++) {
    const z1 = d / 2 - (j * d) / n, z0 = z1 - d / n, many = rich ? 7 : 1, wide = (w - 10) / many;
    if (rich) m.at(0.62).quad([-r + 5, y(z1) - 0.02, z1], [r - 5, y(z1) - 0.02, z1], [r - 5, y(z0) - 0.02, z0], [-r + 5, y(z0) - 0.02, z0]);
    for (let i = 0; i < many; i++) { const a = -r + 5 + i * wide, g = rich ? 0.14 : 0; m.at(rich ? 0.94 + 0.12 * chance(i, j) : 0.98).quad([a + g, y(z1 - g) + 0.06, z1 - g], [a + wide - g, y(z1 - g) + 0.06, z1 - g], [a + wide - g, y(z0 + g) + 0.06, z0 + g], [a + g, y(z0 + g) + 0.06, z0 + g]); }
  }
};
const disc = (m: Model, x: number, y: number, r: number, t: number, n: number, z0: number, z1: number) => { for (let i = 0; i < n; i++) { const p = (k: number, q: number, z: number): V => { const a = (k / n) * Math.PI * 2; return [x + q * Math.cos(a), y + q * Math.sin(a), z]; }; m.quad(p(i, r - t, z1), p(i, r, z1), p(i + 1, r, z1), p(i + 1, r - t, z1)).quad(p(i, r, z0), p(i + 1, r, z0), p(i + 1, r, z1), p(i, r, z1)); } };

export const palaces: Forms = {
  'palace-bay': { size: [BAY.w, BAY.h, 2.7], stretch: [1.6, 1.65, 1.6], fine: palace(true), plain: palace(false) },
  'terrace-ramp': { size: [RAMP.w, RAMP.h, RAMP.d], stretch: [2.2, 2.5, 2.6], fine: ramp(true), plain: ramp(false) },
  'street-stair': { size: [STAIR.w, STAIR.h, STAIR.w], stretch: 1.2, fine: stair(true), plain: stair(false) },
  /** A short slope up to a low terrace, for horses and carts. */
  'terrace-slope': { size: [20, 4, 26], stretch: 1.6, fine: (m) => { const n = 9; for (let j = 0; j < n; j++) { const z1 = 13 - (j * 26) / n, z0 = z1 - 26 / n, y = (z: number) => 4 * (0.5 - z / 26); for (let i = 0; i < 5; i++) m.at(0.94 + 0.12 * chance(i, j)).quad([-10 + i * 4, y(z1), z1], [-6 + i * 4, y(z1), z1], [-6 + i * 4, y(z0), z0], [-10 + i * 4, y(z0), z0]); } for (const s of [-1, 1]) m.at(0.96).box(s * 10 - 0.8, -1, -13, s * 10 + 0.8, 4.4, 0, 'bk').box(s * 10 - 0.8, -1, 0, s * 10 + 0.8, 2.4, 13, 'bk'); }, plain: (m) => { m.at(1).quad([-10, 0, 13], [10, 0, 13], [10, 4, -13], [-10, 4, -13]); for (const s of [-1, 1]) m.at(0.96).box(s * 10 - 0.8, -1, -13, s * 10 + 0.8, 4.4, 0, 'bk').box(s * 10 - 0.8, -1, 0, s * 10 + 0.8, 2.4, 13, 'bk'); } },
  /** The face of a terrace: great stones, leaning in by steps, under a flat coping. */
  'terrace-face': {
    size: [60, 20, 3], stretch: [2.8, 2.7, 1.4],
    fine: (m) => { m.at(0.94).box(-30, -1, 0, 30, 3.2, 3, 'kblr').at(1.05).box(-30, 3.2, 0, 30, 4.4, 2.2, 'kb'); courses(m, 60, 13, 4, 7, 0.9, 0, (x, y, z) => [x, y + 4.4, z]); m.at(1).box(-30, 17.4, 0, 30, 18.6, 1.6, 'klr').at(1.08).box(-30, 18.6, -1.5, 30, 20, 2.4, 'lr'); },
    plain: (m) => m.at(0.96).box(-30, -1, 0, 30, 4.4, 2.6, 'kblr').at(0.93).quad([-30, 4.4, 0.9], [30, 4.4, 0.9], [30, 17.4, 0.9], [-30, 17.4, 0.9]).at(1.05).box(-30, 17.4, -1.5, 30, 20, 2.2, 'lr'),
  },
  /** A mast with an arm, a rope and a wheel to walk in. */
  crane: {
    size: [9, 34, 28], stretch: 1.5,
    fine: (m) => { const lay = (a: V, b: V, t: number) => m.beam(a, b, t); m.at(0.9).box(-4, 0, -7, 4, 1, 7); m.at(1); lay([0, 1, 0], [0, 27, 0], 1.3); lay([0, 21, -7], [0, 33.4, 19], 1); lay([0, 9, 0], [0, 27, 8.6], 0.7); for (const s of [-1, 1]) { lay([s * 3.4, 1, 0], [0, 11, 0], 0.6); lay([0, 1, s * 6], [0, 11, 0], 0.6); } m.at(0.5); lay([0, 33, 18.6], [0, 9, 18.6], 0.16); lay([0, 24, -6], [0, 8, -5.4], 0.16); m.at(0.95); for (const x of [-2.2, 1.6]) for (let i = 0; i < 12; i++) { const p = (k: number): V => [x, 5.6 + 4.6 * Math.sin((k / 12) * Math.PI * 2), -5.4 + 4.6 * Math.cos((k / 12) * Math.PI * 2)]; lay(p(i), p(i + 1), 0.45); if (x < 0) { const [, y, z] = p(i); lay([-2.2, y, z], [1.6, y, z], 0.35); } if (i < 6) lay(p(i), p(i + 6), 0.28); } m.at(1.15).box(-1.6, 6.8, 17.2, 1.6, 9, 20); },
    plain: (m) => { m.at(0.95).box(-4, 0, -7, 4, 1, 7, 'b').box(-2.3, 1, -9.6, 1.9, 10.2, -1, 'b'); m.at(0.95).beam([0, 1, 0], [0, 27, 0], 1.3, 1.3, false).beam([0, 21, -7], [0, 33.4, 19], 1).beam([0, 9, 0], [0, 27, 8.6], 0.7, 0.7, false).box(-1.6, 6.8, 17.2, 1.6, 9, 20).at(0.5).beam([0, 33, 18.6], [0, 9, 18.6], 0.2, 0.2, false); },
  },
  /** A round pillar to tie ships to. */
  bollard: { size: [3, 4, 3], stretch: 1.4, fine: (m) => m.lathe([[1.1, 0], [0.9, 2.6], [1.4, 3], [1.4, 3.6], [0, 4]], 10, [1, 0.8, 1.05, 1.1]), plain: (m) => m.lathe([[1.1, 0], [1.1, 3.2], [0, 4]], 6) },
  /** The round basin of a fountain, dry. */
  basin: { size: [24, 3, 24], stretch: 1.6, fine: (m) => m.lathe([[12, -1], [12, 0.6], [11.3, 0.6], [11.3, 2.2], [12, 2.2], [12, 3], [10, 3], [10, 0.5], [0, 0.5]], 32, [0.95, 1.05, 0.97, 0.7, 1.05, 1.1, 0.75, 0.85]), plain: (m) => m.lathe([[12, -1], [11.7, 3], [10, 3], [10, 0.5], [0, 0.5]], 11, [0.95, 1.1, 0.75, 0.85]) },
  /** A tube as tall as a man on a wooden base, for the largest fireworks. */
  'fire-tube': { size: [4, 6.6, 4], stretch: 1.3, fine: (m) => { m.at(0.85).box(-2, 0, -2, 2, 0.5, 2, 'b').box(-1.3, 0.5, -1.3, 1.3, 1.1, 1.3, 'b').at(1).lathe([[0.72, 1.1], [0.66, 6.6], [0.5, 6.6], [0.5, 5.6], [0, 5.6]], 10, [1, 1.15, 0.4, 0.3]); for (const y of [1.6, 3.6, 5.8]) m.at(0.6).lathe([[0.7, y], [0.8, y], [0.8, y + 0.25], [0.7, y + 0.25]], 10); }, plain: (m) => m.at(0.88).box(-2, 0, -2, 2, 0.8, 2, 'b').at(1).lathe([[0.72, 0.8], [0.66, 6.6], [0, 6.6]], 6, [1, 0.5]) },
  /** A rack of wooden troughs and forked sticks. */
  'fire-rack': { size: [9, 6.4, 3], stretch: 1.3, fine: (m) => { for (const x of [-4, 0, 4]) for (const s of [-1, 1]) m.at(0.85).beam([x, 0, s * 1.4], [x, 6.3, -s * 0.5], 0.28); for (const [y, z] of [[1.6, 0.9], [3.4, 0.45], [5.2, 0.15]]) { m.at(1).box(-4.5, y, z - 0.35, 4.5, y + 0.14, z + 0.35).at(0.9).box(-4.5, y, z + 0.35, 4.5, y + 0.5, z + 0.45); for (let i = 0; i < 9; i++) m.at(1.1 + 0.2 * chance(i, y)).beam([-4 + i, y + 0.3, z], [-4 + i + 0.2, y + 1.5, z + 0.3], 0.22, 0.22); } }, plain: (m) => { for (const x of [-4, 0, 4]) m.at(0.88).beam([x, 0, 1.4], [x, 6.3, -0.5], 0.3, 0.3, false).beam([x, 0, -1.4], [x, 6.3, 0.5], 0.3, 0.3, false); for (const [y, z] of [[1.6, 0.9], [3.4, 0.45], [5.2, 0.15]]) m.at(1).box(-4.5, y, z - 0.35, 4.5, y + 0.9, z + 0.4); } },
  /** A Waygate: one tall slab, all over leaves and vines in front and smooth behind. */
  waygate: {
    size: [13, 21, 3], stretch: 2.2,
    fine: (m) => { m.at(0.94).box(-6.5, -1, -1.1, 6.5, 20.4, 1.1, 'b').at(1.05).box(-6.5, 20.4, -0.8, 6.5, 21, 0.8, 'b'); for (let j = 0; j < 15; j++) for (let i = 0; i < 9; i++) { const x = -5.7 + (i + (j % 2) * 0.5) * 1.34 + 0.4 * (chance(i, j) - 0.5), y = 0.9 + j * 1.3, a = chance(j, i + 5) * 6.28, l = 0.8, e = 0.36, q = (u: number, v: number, z: number): V => [x + l * u * Math.cos(a) - e * v * Math.sin(a), y + l * u * Math.sin(a) + e * v * Math.cos(a), z]; if (Math.abs(x) > 5.6) continue; m.at(1.08 + 0.1 * chance(i, j + 3)).tri(q(-1, 0, 1.1), q(0, -1, 1.15), q(0, 0, 1.5)).tri(q(0, -1, 1.15), q(1, 0, 1.1), q(0, 0, 1.5)).at(0.8).tri(q(1, 0, 1.1), q(0, 1, 1.15), q(0, 0, 1.5)).tri(q(0, 1, 1.15), q(-1, 0, 1.1), q(0, 0, 1.5)); } },
    plain: (m) => m.at(0.97).box(-6.5, -1, -1.2, 6.5, 20.7, 1.2, 'b'),
  },
  /** A broad board, flat on the wall over a door. */
  'name-board': { size: [12, 5, 0.5], stretch: 1.5, fine: (m) => { m.at(1).slab(-5.8, 0.2, 0, 5.8, 4.8, 0.25).at(0.55); for (const [a, y, b, t] of [[-6, 0, 6, 0.35], [-6, 4.65, 6, 5], [-6, 0.35, -5.65, 4.65], [5.65, 0.35, 6, 4.65]]) m.slab(a, y, 0, b, t, 0.5); }, plain: (m) => m.at(0.92).slab(-6, 0, 0, 6, 5, 0.35) },

  // ---------- What signs show, in the manner of a cut and painted board ----------
  /** A king in a long coat, one foot up, his sword pointing down to the left. */
  'emblem-king': { size: [1.5, 2, 0.2], stretch: 1.4, fine: (m) => m.at(1).plate([[-0.1, 0], [0.55, 0], [0.5, 1.2], [0.28, 1.5], [-0.12, 1.5], [-0.25, 1.1]], 0, 0.14).plate([[-0.62, 0.5], [-0.3, 0.42], [0.1, 0.72], [0.1, 1], [-0.3, 0.72]], 0, 0.2).plate([[-0.55, 1.05], [-0.15, 1.2], [-0.1, 1.42], [-0.62, 1.2]], 0, 0.2).at(1.25).plate([[-0.06, 1.5], [0.22, 1.5], [0.24, 1.84], [-0.08, 1.84]], 0, 0.14), plain: (m) => m.at(1.02).plate([[-0.1, 0], [0.55, 0], [0.5, 1.2], [0.24, 1.84], [-0.08, 1.84], [-0.3, 1]], 0, 0.14) },
  'emblem-crown': { size: [1, 2.1, 0.24], stretch: 1.4, fine: (m) => m.at(1.1).plate([[-0.14, 1.78], [0.3, 1.78], [0.36, 2.1], [0.2, 1.95], [0.08, 2.12], [-0.04, 1.95], [-0.2, 2.1]], 0, 0.2).plate([[-0.78, 0.3], [-0.52, 1.1], [-0.6, 1.13]], 0.1, 0.24).plate([[-0.76, 1], [-0.44, 1.08], [-0.46, 1.15], [-0.78, 1.07]], 0.1, 0.24), plain: 'bare' },
  'emblem-fallen': { size: [2.1, 0.6, 0.2], stretch: 1.4, fine: (m) => m.at(1).plate([[-0.95, 0], [1.1, 0], [1.1, 0.16], [0.1, 0.42], [-0.65, 0.44], [-0.95, 0.3]], 0, 0.18), plain: 'bare' },
  'emblem-hair': { size: [0.5, 0.6, 0.24], stretch: 1.4, fine: (m) => m.at(1.1).plate([[-1.3, 0.02], [-0.92, 0.05], [-0.88, 0.4], [-1.08, 0.5], [-1.3, 0.36]], 0, 0.22), plain: 'bare' },
  'emblem-tree': { size: [2.4, 2.1, 0.2], stretch: 1.4, fine: (m) => { for (const [x, y, r] of [[0, 1.45, 0.62], [-0.65, 1.2, 0.5], [0.65, 1.2, 0.5], [-0.32, 1.72, 0.4], [0.34, 1.7, 0.4]]) m.at(0.95 + 0.2 * chance(x * 10, r)).plate(Array.from({ length: 8 }, (_, i): [number, number] => [x + r * Math.cos((i * Math.PI) / 4), y + r * 0.85 * Math.sin((i * Math.PI) / 4)]), 0, 0.14 + 0.05 * r); }, plain: (m) => m.at(1.02).plate([[-1, 0.8], [1, 0.8], [1.1, 1.3], [0.5, 2], [-0.5, 2], [-1.1, 1.3]], 0, 0.15) },
  /** Its stem, and two people no higher than its roots. */
  'emblem-stem': { size: [2, 1, 0.16], stretch: 1.4, fine: (m) => m.at(0.95).plate([[-0.45, 0], [0.45, 0], [0.16, 0.4], [0.16, 1], [-0.16, 1], [-0.16, 0.4]], 0, 0.14).at(0.7).plate([[-0.95, 0], [-0.8, 0], [-0.82, 0.3], [-0.93, 0.3]], 0, 0.1).plate([[0.72, 0], [0.87, 0], [0.85, 0.26], [0.74, 0.26]], 0, 0.1), plain: 'bare' },
  /** A man drawn out to twice his height. */
  'emblem-long-man': { size: [1, 2.2, 0.2], stretch: 1.4, fine: (m) => m.at(1).plate([[-0.24, 0], [-0.06, 0], [0, 0.95], [0.06, 0], [0.24, 0], [0.22, 1.5], [0.3, 1.66], [-0.3, 1.66], [-0.22, 1.5]], 0, 0.16).plate([[-0.3, 1.66], [-0.44, 0.9], [-0.34, 0.88], [-0.18, 1.5]], 0, 0.12).plate([[0.3, 1.66], [0.18, 1.5], [0.34, 0.88], [0.44, 0.9]], 0, 0.12).at(1.3).plate([[-0.13, 1.7], [0.13, 1.7], [0.15, 2], [-0.15, 2]], 0, 0.16).at(0.8).plate([[-0.3, 1.98], [0.3, 1.98], [0.12, 2.2], [-0.12, 2.2]], 0, 0.18), plain: 'bare' },
  /** Nine rings, three by three. */
  'emblem-rings': bare({ size: [4, 4, 0.25], stretch: 1.5, keep: 4, fine: (m) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { m.at(1 + 0.15 * ((i + j) % 2)); disc(m, (i - 1) * 1.22, 2 + (j - 1) * 1.22, 0.68, 0.17, 12, 0, 0.14 + 0.1 * ((i + j) % 2)); } } }),
};
