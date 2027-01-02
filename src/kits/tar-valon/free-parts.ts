// Parts for the buildings where Ogier masons had a free hand: giant fish, horses in the surf, marble birds.
// Each shape is ours. The novels give only the idea of it. Fish swim towards +x; horses and birds face +z.
import type { Form, Forms } from '../format';
import { Model, type V } from '../model';
import { along, ball, skin } from './cat-parts';

const TAU = Math.PI * 2;
/** A round limb along a line in the plane of y and z, from rows of [y, z, half its width, half its thickness]. */
function limb(m: Model, x: number, line: readonly (readonly [number, number, number, number])[], sides: number, lean = 0) {
  const n = line.length - 1, tone = m.tone;
  skin(m, n, sides, (u, v) => {
    const i = Math.round(u * n), p = line[i], a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, s = Math.sin(v * TAU) * p[3];
    return [x + lean * u + Math.cos(v * TAU) * p[2], p[0] + ny * s, p[1] + nz * s];
  }, (i, j) => tone * (sides > 7 ? 1 + 0.05 * Math.sin(i * 2.1 + j * 0.8) : 1));
  m.at(tone);
}

// ---- the fish: 104 ft from nose to tail ----
const LONG = 86, NOSE = 52, TALL = [0.05, 12, 18.5, 22, 23, 21, 16, 10, 6.4, 0.4], WIDE = [0.05, 8, 11.5, 13.5, 13.6, 12.4, 9, 5.4, 2.6, 0.3], MID = [10, 9.6, 9, 8, 8, 9, 10.5, 12.5, 13.6, 14], E = 2 / 2.4;
const pow = (c: number) => Math.sign(c) * Math.abs(c) ** E, sway = (u: number) => 5 * Math.sin(u * 4.4 - 0.9) * (0.3 + 0.7 * u);
/** A point on the fish's skin: `u` from nose to tail, `a` round it from its left side over its back. */
const scale = (u: number, a: number, out = 0): V => [NOSE - LONG * u, Math.max(-0.5, along(MID, u) + (along(TALL, u) + out) * pow(Math.sin(a))), sway(u) + (along(WIDE, u) + out) * pow(Math.cos(a))];
/** Where its side is at a height, and which way that side looks. */
export function side(u: number, y: number, s: 1 | -1): { x: number; z: number; turn: number } {
  const at = (t: number) => { const k = Math.min(0.98, Math.abs(y - along(MID, t)) / along(TALL, t)); return sway(t) + s * along(WIDE, t) * (1 - k ** 2.4) ** (1 / 2.4); }, slope = (at(u + 0.01) - at(u - 0.01)) / (-LONG * 0.02);
  return { x: NOSE - LONG * u, z: at(u), turn: (s > 0 ? 0 : Math.PI) - Math.atan(slope) };
}
const scales = (i: number, j: number) => 0.95 + 0.11 * ((i + j) % 2) + 0.03 * Math.sin(i * 1.7);
const fish = (nu: number, nv: number, torn: (u: number) => number = () => 1) => (m: Model) => skin(m, nu, nv, (u, v) => { const p = scale(u, v * TAU); return [p[0], p[1] > 2 ? 2 + (p[1] - 2) * torn(u) : p[1], p[2]]; }, nu > 30 ? scales : () => 1);
/** Rays of a fin from a root to a rim, with skin between them. */
function fin(m: Model, root: (t: number) => V, rim: (t: number) => V, n: number, rich: boolean) {
  for (let i = 0; i < n; i++) { const a = root(i / n), b = root((i + 1) / n), c = rim((i + 1) / n), d = rim(i / n); m.at(rich ? 0.86 + 0.08 * (i % 2) : 0.9).quad(a, b, c, d).quad(c, b, a, d); }
  if (rich) for (let i = 0; i <= n; i++) m.at(1.06).beam(root(i / n), rim(i / n), 0.9, 0.9, true);
}
const fins = (rich: boolean) => (m: Model) => {
  const tz = sway(1);
  fin(m, (t) => [-31.5 + 2 * Math.abs(t - 0.5), 11 + 6 * t, sway(0.97)], (t) => [-51 + 11 * (1 - Math.abs(2 * t - 1) ** 1.4), 1 + 30 * t, tz + 3 * (t - 0.5)], rich ? 14 : 4, rich);
  fin(m, (t) => { const u = 0.24 + 0.44 * t, p = scale(u, Math.PI / 2, -0.8); return p; }, (t) => { const u = 0.3 + 0.46 * t, p = scale(u, Math.PI / 2); return [p[0], p[1] + 9.5 * Math.sin(Math.min(1, t * 1.15 + 0.16) * Math.PI) ** 0.6 + (rich ? 0.5 * Math.cos(t * 34) : 0), p[2] - 1]; }, rich ? 16 : 5, rich);
  for (const s of [1, -1] as const) fin(m, (t) => { const q = side(0.31 + 0.03 * t, 9 + 5 * t, s); return [q.x, 9 + 5 * t, q.z - s * 0.5]; }, (t) => { const q = side(0.42, 10, s); return [q.x - 6 + 4 * Math.sin(t * Math.PI), 7.5 + 11 * t, q.z + s * 3.6]; }, rich ? 7 : 2, rich);
};
/** Bands that lie round a fish, a little proud of its skin. */
const stripes = (n: number, sides: number) => (m: Model) => { for (let k = 0; k < n; k++) { const mid = 0.2 + (0.62 * k) / (n - 1), at = (u: number, v: number): V => scale(u, -0.35 + v * (Math.PI + 0.7), 0.34); for (let i = 0; i < sides; i++) { const a = i / sides, b = (i + 1) / sides, w = (v: number) => 0.019 * (0.45 + 0.8 * Math.sin(v * Math.PI)); m.at(1); const q = [at(mid - w(a), a), at(mid + w(a), a), at(mid + w(b), b), at(mid - w(b), b)] as const; m.quad(q[2], q[1], q[0], q[3]).quad(q[0], q[1], q[2], q[3]); } } };
/** Lips, the edge of the gills, and a ring round each eye. */
const face = (rich: boolean) => (m: Model) => {
  const n = rich ? 14 : 3, o = 14;
  for (const s of [1, -1] as const) {
    const g = (t: number): V => scale(0.235 + 0.05 * Math.sin(t * Math.PI), s > 0 ? -0.1 + t * 1.25 : Math.PI + 0.1 - t * 1.25, 0.3); for (let i = 0; i < n; i++) m.at(1).beam(g(i / n), g((i + 1) / n), 1, 1.3, false);
    const e = side(0.115, 17, s), q = (t: number, r: number): V => [e.x + r * Math.cos(t * TAU) * 0.94, 17 + r * Math.sin(t * TAU), e.z + s * 0.2 + r * 0.34 * Math.cos(t * TAU) * s * -1];
    if (rich) for (let i = 0; i < o; i++) m.at(1.05).beam(q(i / o, 2.6), q((i + 1) / o, 2.6), 1, 1, false); else m.at(1.05).beam(q(0.5, 2.4), q(0, 2.4), 4.4, 1);
  }
  const k = rich ? 8 : 2; for (const y of rich ? [8, 11] : [9.5]) for (let i = 0; i < k; i++) { const g = (t: number): V => { const w = 2 * t - 1; return [NOSE + 0.6 - 6.5 * w * w, y - 0.8 * w * w, sway(0.02) + w * 6.4]; }; m.at(0.95).beam(g(i / k), g((i + 1) / k), 1.4, 1.4, false); }
};
const eyes = (nu: number, nv: number) => (m: Model) => { for (const s of [1, -1] as const) { const e = side(0.115, 17, s); ball(m.at(1), [e.x, 17, e.z], [2.3, 2.3, 1.5], nu, nv); } };
const SWIM: Form['size'] = [104, 42, 34];

// ---- the surf, 150 ft long, breaking towards +z ----
const CUT: readonly (readonly [number, number])[] = [[-36, -0.5], [-32, 9], [-25, 20], [-15, 31], [-3, 38], [6, 41], [13, 40], [18, 36], [19, 31.5], [15, 34], [10, 33.5], [5.5, 29], [3, 20], [2, 10], [2.5, -0.5]];
export const CREST = 150;
const swell = (u: number) => Math.max(0.02, Math.sin(Math.min(1, Math.min(u, 1 - u) / 0.17) * (Math.PI / 2))) ** 0.75 * (0.93 + 0.07 * Math.sin(u * 15 + 1));
const surf = (nu: number, step: number) => (m: Model) => {
  const cut = CUT.filter((_, i) => i % step === 0 || i === CUT.length - 1), n = cut.length;
  skin(m, nu, n, (u, v) => { const [z, y] = cut[Math.round(v * n) % n], k = swell(u); return [(u - 0.5) * CREST, y < 0 ? y : y * k, z * (0.35 + 0.65 * k) + (y > 30 ? 1.6 * Math.sin(u * 40) : 0)]; }, (i, j) => (nu > 20 ? 0.93 + 0.1 * ((j + (i % 3 ? 0 : 1)) % 2) + 0.03 * Math.sin(i * 1.3) : 1));
};
const foam = (n: number, nu: number, nv: number) => (m: Model) => { for (let i = 0; i < n; i++) { const u = 0.07 + (0.86 * (i + 0.5)) / n, k = swell(u), r = (nu > 6 ? 2.5 : 2.8) + 0.8 * Math.sin(i * 2.3); ball(m.at(1 + 0.05 * Math.sin(i * 4.1)), [(u - 0.5) * CREST, 35.5 * k + 0.9 * Math.sin(i * 1.9), 18 * (0.35 + 0.65 * k)], [((0.74 + 0.08 * Math.sin(i * 3.1)) * CREST) / n, r, r * 1.2], nu, nv); } };

// ---- a horse coming out of it ----
const TRUNK = [[7, -9, 5, 6], [9, -3, 6.2, 7.2], [12.5, 4, 6, 7], [17, 8.5, 4.9, 6], [22.5, 11, 3.5, 5], [28, 12.6, 2.6, 4], [32.5, 14.4, 2, 2.9], [34.4, 15.8, 0.3, 0.3]] as const;
const HEAD = [[34.6, 13.8, 0.4, 0.4], [33.4, 15.6, 2.2, 2.6], [31.2, 18.4, 2.3, 2.8], [28.2, 21.2, 1.7, 1.9], [25.8, 23.4, 1.6, 1.7], [24.6, 24.5, 0.4, 0.5]] as const;
type Row = readonly [number, number, number, number];
const LEGS: readonly (readonly Row[])[] = [[[13, 5, 2.4, 3.2], [13.6, 11, 1.9, 2.4], [14, 17, 1.4, 1.5], [10.5, 18.2, 0.95, 1.05], [7, 17.6, 0.95, 1.05], [5, 17.4, 1.4, 1.5], [3.9, 17.6, 1.5, 1.6]], [[11, 5, 2.4, 3.2], [9, 10.6, 1.9, 2.4], [7.4, 15.4, 1.4, 1.5], [4, 15, 0.95, 1.05], [1.8, 13, 0.95, 1.05], [0.6, 12, 1.4, 1.5], [-0.3, 11.6, 1.5, 1.6]]];
const some = <T,>(list: readonly T[], keep: readonly number[]) => keep.map((i) => list[i]);
const horse = (rich: boolean) => (m: Model) => {
  m.at(1); limb(m, 0, rich ? TRUNK : some(TRUNK, [0, 2, 4, 7]), rich ? 14 : 5); limb(m, 0, rich ? HEAD : some(HEAD, [0, 2, 5]), rich ? 12 : 4);
  LEGS.forEach((l, i) => limb(m.at(0.97), i ? 3.4 : -3.4, rich ? l : some(l, [0, 2, 6]), rich ? 9 : 4));
  if (!rich) return;
  for (const s of [-1, 1]) { m.at(1.02).tri([s * 0.7, 34, 15.4], [s * 2, 33.6, 14.6], [s * 1.7, 37, 14.4]).tri([s * 2, 33.6, 14.6], [s * 0.7, 34, 15.4], [s * 1.7, 37, 14.4]); ball(m.at(0.45), [s * 2.15, 31.9, 18.1], [0.3, 0.55, 0.6], 8, 5); ball(m.at(0.5), [s * 0.95, 25.9, 24.3], [0.35, 0.45, 0.4], 6, 4); m.at(0.66).beam([s * 1.4, 25.6, 22.6], [s * 1.9, 27.4, 20.8], 0.16, 0.16); }
};
/** Its mane, blown back, which ends as spray. */
const mane = (rich: boolean) => (m: Model) => {
  const n = rich ? 15 : 4; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 34.5 - 18 * t, z = 13.6 - 8.5 * t, s = rich ? Math.sin(i * 2.4) : i % 2 ? 0.8 : -0.8, a: V = [s * 0.9, y, z], b: V = [s * 2.2, y + 1 - 1.6 * t, z - 5], c: V = [s * 3.4, y - 1.6, z - 8.6 - 2 * Math.abs(s)]; m.at(0.96 + 0.1 * (i % 2)); if (rich) { m.beam(a, b, 2.1, 1.5).beam(b, c, 1.5, 1); ball(m.at(1.08), c, [1.3, 1, 1.5], 7, 4); } else m.beam(a, c, 2.8, 2, true); }
};

// ---- a bird taking wing ----
const BIRD = [[3.5, -9, 0.5, 0.3], [6, -4.5, 2, 1.6], [9.5, -0.5, 3.4, 3.2], [14, 2.6, 3.2, 3.2], [17.6, 4.4, 1.7, 1.9], [20.4, 5.4, 1.5, 1.6], [22.4, 6.8, 1.35, 1.4], [23, 8.2, 0.3, 0.3]] as const;
const bird = (rich: boolean) => (m: Model) => {
  limb(m.at(1), 0, rich ? BIRD : some(BIRD, [0, 3, 7]), rich ? 14 : 4);
  const n = rich ? 11 : 3;
  for (const s of [-1, 1]) {
    // the leading edge goes up and out, and the feathers hang from it in two rows
    const edge = (t: number): V => [s * (2.2 + 12 * t ** 0.9), 13.5 + 16.5 * t ** 1.15, 1.2 - 2.4 * Math.sin(t * Math.PI) - 3 * t], tip = (t: number, k: number): V => { const e = edge(t); return [e[0] + s * (1.2 + 3.4 * t) * k, e[1] - (12 - 8.5 * t) * k, e[2] - (5.5 - 2 * t) * k]; };
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; m.at(0.9 + 0.1 * (i % 2)).beam(edge(t), tip(t, 1), 0.5, rich ? 2.3 : 6.5, true); if (rich) { const e = edge(t), f = tip(t, 0.52); m.at(1.02 + 0.07 * (i % 2)).beam([e[0], e[1], e[2] + 0.5], [f[0], f[1], f[2] + 0.6], 0.5, 1.9, true); } }
    if (!rich) m.at(1.06).beam(edge(0), edge(0.9), 1.4, 1.4, false); else for (let i = 0; i < 8; i++) m.at(1.06).beam(edge(i / 8), edge((i + 1) / 8), 1.3, 1.3, true);
  }
  for (let i = 0; i < (rich ? 7 : 1); i++) { const a = rich ? (i - 3) * 0.16 : 0; m.at(0.92 + 0.08 * (i % 2)).beam([a * 2, 6.5, -4], [14 * Math.sin(a), 1.2, -12 * Math.cos(a) - 1], 0.5, rich ? 2 : 6, true); }
  if (rich) { m.at(0.8).beam([0, 22.3, 7.7], [0, 21.6, 10], 0.7, 0.7); for (const s of [-1, 1]) ball(m.at(0.45), [s * 1.25, 22.6, 7.2], [0.25, 0.35, 0.35], 6, 4); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const a = (i + (r % 2) / 2 - 2.7) * 0.42, y = 8.5 + r * 2.3; ball(m.at(0.9 + 0.05 * (i % 3)), [Math.sin(a) * (3.1 - r * 0.15), y, 1.1 + r * 1.3 - 2.6 + Math.cos(a) * 3.2], [0.85, 1.1, 0.5], 6, 4); } }
};

export const freeParts: Forms = {
  'fish-body': { size: SWIM, stretch: 1.4, fine: fish(56, 20), plain: fish(14, 8) }, 'fish-body-broken': { size: SWIM, stretch: 1.4, fine: fish(56, 20, rags), plain: fish(14, 8, rags) },
  'fish-fins': { size: SWIM, stretch: 1.4, fine: fins(true), plain: fins(false) }, 'fish-stripes': { size: SWIM, stretch: 1.4, fine: stripes(6, 20), plain: stripes(6, 3) },
  'fish-face': { size: SWIM, stretch: 1.4, fine: face(true), plain: face(false) }, 'fish-eyes': { size: SWIM, stretch: 1.4, fine: eyes(14, 8), plain: eyes(6, 3) },
  /** Its name keeps it whole in a ruin, like rock: see docs/KITS.md. The horses lose only their manes. */
  'terrace-wave': { size: [CREST, 42, 56], stretch: 1.2, fine: surf(50, 1), plain: surf(11, 2) },
  'surf-foam': { size: [CREST, 42, 56], stretch: 1.2, fine: foam(32, 8, 5), plain: foam(10, 4, 3) },
  'surf-horse': { size: [13, 37, 36], stretch: 1.4, fine: horse(true), plain: horse(false) }, 'surf-horse-broken': { size: [13, 37, 36], stretch: 1.4, fine: horse(true), plain: horse(false) },
  'surf-mane': { size: [10, 36, 30], stretch: 1.4, fine: mane(true), plain: mane(false) },
  /** Water thrown up round the hooves. It stands on the ground. */
  'terrace-spray': { size: [22, 7, 20], stretch: 1.4, fine: spray(14, 9, 5), plain: spray(5, 4, 2) },
  'marble-bird': { size: [34, 31, 24], stretch: 1.6, fine: bird(true), plain: bird(false) },
};
function spray(n: number, nu: number, nv: number) { return (m: Model) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 0.72 + 0.28 * Math.sin(i * 2.7), w = n > 8 ? 2.6 : 4; ball(m.at(0.97 + 0.06 * (i % 2)), [7.6 * Math.cos(a), 1.4 * k, 6.8 * Math.sin(a)], [w, 4.2 * k, w], nu, nv); } }; }
function rags(u: number) { return 0.34 + 0.5 * Math.abs(Math.sin(u * 8.5 + 0.5)) ** 0.8 + 0.07 * Math.sin(u * 50); }
