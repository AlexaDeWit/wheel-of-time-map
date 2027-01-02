// Tar Valon's own parts. From the books: friezes of great grape leaves, statues in niches, cupolas on the roofs, worked
// cornices, bridges over the streets, and Ogier buildings like shells and waves. Masonry, brick, tile and slate are Andor's.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { PANTILE, SLATES, pitched } from '../roofs';
import { grand } from '../altaran/grand';
import { parts as andor } from '../andor/parts';
import { parts as tear } from '../tear/parts';
import { catParts } from './cat-parts';
import { freeParts } from './free-parts';
import { emblems } from './emblems';

type P = readonly [number, number];
const from = (kit: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((k) => [k, kit[k]]));
const ANDOR = ['tiles', 'tiles-end', 'slates', 'slates-end', 'tile-hip', 'slate-hip', 'thatch', 'thatch-end', 'brick', 'brick-high', 'ashlar', 'ashlar-high', 'quoins', 'band', 'cornice', 'window-tall', 'window', 'window-small',
  'door', 'barn-door', 'dormer', 'dormer-roof', 'balcony', 'shopfront', 'awning', 'hoist', 'coach-arch', 'coach-doors', 'chimney-stack', 'chimney-brick', 'haystack', 'boards', 'footing'] as const;
const greatSlates = pitched(SLATES, [10, 19, 56]), low = pitched(PANTILE, [8, 11, 36]), lowSlates = pitched(SLATES, [8, 11, 36]);

/** A vine leaf with five lobes, `r` to its tip, which points along `a`. `z` is how far its face stands out. */
function vineLeaf(m: Model, x: number, y: number, r: number, a: number, z: number, tone: number) {
  const R = [0.42, 0.72, 0.5, 0.95, 0.6, 1.08, 0.6, 0.95, 0.5, 0.72], p = R.map((k, i): P => { const t = a + Math.PI + (i / 10) * Math.PI * 2; return [x + k * r * Math.cos(t), y + k * r * Math.sin(t)]; });
  for (let i = 0; i < 10; i++) { // folded along its veins, so that it catches light
    const q = p[i], s = p[(i + 1) % 10], far = (i % 2 ? i : i + 1) % 10 === 5 ? 0.45 : 0.75;
    m.at(tone * (i % 2 ? 0.9 : 1.06)).tri([x, y, z], [q[0], q[1], z * (i % 2 ? far : 0.9)], [s[0], s[1], z * (i % 2 ? 0.9 : far)]).at(tone * 0.6).quad([q[0], q[1], 0], [s[0], s[1], 0], [s[0], s[1], z * (i % 2 ? 0.9 : far)], [q[0], q[1], z * (i % 2 ? far : 0.9)]);
  }
}
function bunch(m: Model, x: number, y: number, r: number) { for (const [k, n] of [[0, 3], [1, 2], [2, 1]]) for (let i = 0; i < n; i++) m.at(0.98 + 0.12 * chance(i, k)).stone(x + (i - (n - 1) / 2) * r * 1.5, y - k * r * 1.35, r, r, r * 1.3, 5); }
const flat = (m: Model, x0: number, y0: number, x1: number, y1: number, z: number) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** A scallop shell standing on y = `cy`: ribs that fan out from its foot. */
function scallop(m: Model, cy: number, r: number, z: number, n: number, back = 0) {
  const at = (i: number, q: number, d: number): V => { const a = (i / n) * Math.PI; return [q * Math.cos(a), cy + q * Math.sin(a), d]; };
  for (let i = 0; i < n; i++) {
    const R = r * (1 + 0.05 * (n > 6 ? 1 : 0)), mid = i + 0.5;
    m.at(1.08).tri(at(mid, r * 0.14, z * 0.8), at(i, r, z * 0.45), at(mid, R, z)).at(0.84).tri(at(mid, r * 0.14, z * 0.8), at(mid, R, z), at(i + 1, r, z * 0.45));
    m.at(0.7).quad(at(i, r, back), at(mid, R, back), at(mid, R, z), at(i, r, z * 0.45)).quad(at(mid, R, back), at(i + 1, r, back), at(i + 1, r, z * 0.45), at(mid, R, z));
  }
}
/** The same from behind, for one that stands free. */
const shellBack = (m: Model, r: number, n: number) => { const p = (i: number): V => [r * Math.cos((i / n) * Math.PI), r * Math.sin((i / n) * Math.PI), 0]; for (let i = 0; i < n; i++) m.at(0.85).tri([0, 0, 0], p(i + 1), p(i)); };
/** Moulded ribbon along a list of points, `w` wide on either side, for scrolls. */
function ribbon(m: Model, pts: readonly P[], w: (t: number) => number, z: number) {
  const n = pts.length - 1, side = (i: number, s: number): P => { const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (s * w(i / n)) / l; return [pts[i][0] - (b[1] - a[1]) * k, pts[i][1] + (b[0] - a[0]) * k]; };
  for (let i = 0; i < n; i++) { const a = side(i, -1), b = side(i + 1, -1), c = side(i + 1, 1), d = side(i, 1), V3 = (p: P, q: number): V => [p[0], p[1], q]; m.at(1).quad(V3(a, z), V3(b, z), V3(c, z), V3(d, z)).at(0.66).quad(V3(a, 0), V3(b, 0), V3(b, z), V3(a, z)).quad(V3(c, 0), V3(d, 0), V3(d, z), V3(c, z)); }
}
/** A sack of grain, lying along x. */
function sack(m: Model, x: number, y: number, z: number, turn: number, tone: number, n = 8) {
  const c = Math.cos(turn), s = Math.sin(turn), rings: [number, number][] = [[-1.55, 0.3], [-1.35, 0.72], [-0.6, 0.86], [0.5, 0.88], [1.25, 0.7], [1.45, 0.25], [1.75, 0.42]];
  const at = (k: number, i: number): V => { const [u, r] = rings[k], a = (i / n) * Math.PI * 2, v = r * Math.cos(a), h = r * 0.62 * Math.sin(a); return [x + u * c - v * s, y + 0.55 + h, z + u * s + v * c]; };
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) m.at(tone * (k === 6 ? 0.8 : 1 + 0.06 * Math.sin(i * 2 + k))).quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1));
  for (let i = 0; i < n; i++) m.at(tone * 0.9).tri(at(0, 0), at(0, i), at(0, i + 1)).tri(at(6, 0), at(6, n - i), at(6, n - i - 1));
}
const TAU = Math.PI * 2;

/** Borrowed forms that have to reach further here: windows are squat between the carved bands, and barns are of every size. */
const wider = (kit: Forms, stretch: number, names: readonly string[]): Forms => Object.fromEntries(names.map((k) => [k, { ...kit[k], stretch }]));
/** One face of a dry-stone wall: flat stones in courses that waver. */
function courses(m: Model, s: number) {
  for (let j = 0; j < 4; j++) for (let i = 0, x = -8; i < 7 + (j % 2); i++) {
    const n = 7 + (j % 2), w = 16 / n, y = j * 0.98, z = 0.98 - y * 0.07, l = x + 0.05, r = x + w - 0.05, d = 0.1 * chance(i, j + 70), q: V[] = [[l, y + 0.04, z], [r, y + 0.04 + d, z], [r - 0.1, y + 0.92, z - 0.06], [l + 0.08, y + 0.9 - d, z - 0.06]].map(([a, b, c]): V => [a * s, b, c * s]);
    const o: V[] = q.map(([a, b, c]): V => [a * 1.0, b, c - 0.16 * s]); x += w;
    m.at(0.86 + 0.26 * chance(i, j + (s > 0 ? 80 : 90))).quad(q[0], q[1], q[2], q[3]).at(0.55).quad(o[0], o[1], q[1], q[0]).at(1.05).quad(q[3], q[2], o[2], o[3]);
  }
}

const own: Forms = {
  'slates-great': greatSlates.bay, 'slates-great-end': greatSlates.end,
  /** A bay of field wall, the same from both sides, with a row of stones on edge along its top. */
  'field-wall': {
    size: [16, 4.6, 2.2], stretch: [1.4, 1.3, 1.3],
    fine: (m) => { m.at(0.5).box(-8, -0.5, -0.78, 8, 3.9, 0.78, 'b'); courses(m, 1); courses(m, -1); for (let i = 0; i < 16; i++) { const x = -8 + i, h = 0.5 + 0.22 * chance(i, 99); m.at(0.92 + 0.2 * chance(i, 98)).box(x + 0.06, 3.85, -0.72, x + 0.92, 3.9 + h, 0.72, 'b'); } },
    plain: (m) => m.at(0.92).box(-8, -0.5, -0.95, 8, 4, 0.95, 'bt').at(1).box(-8, 4, -0.72, 8, 4.5, 0.72, 'b'),
  },
  'tiles-low': low.bay, 'tiles-low-end': low.end, 'slates-low': lowSlates.bay, 'slates-low-end': lowSlates.end,

  /** A frieze of great grape leaves on a running stem. */
  frieze: {
    size: [10, 2.6, 0.6], stretch: [1.5, 1.4, 1.4], keep: 0.5,
    fine: (m) => {
      m.at(0.66); flat(m, -5, 0.25, 5, 2.35, 0.1); m.at(0.98).slab(-5, 0, 0, 5, 0.25, 0.4).slab(-5, 2.35, 0, 5, 2.6, 0.5);
      for (let i = 0; i < 20; i++) { const y = (x: number) => 1.3 + 0.42 * Math.sin((x / 5) * TAU), x = -5 + i * 0.5; m.at(0.85).quad([x, y(x) - 0.08, 0.2], [x + 0.5, y(x + 0.5) - 0.08, 0.2], [x + 0.5, y(x + 0.5) + 0.08, 0.2], [x, y(x) + 0.08, 0.2]); }
      for (let i = 0; i < 4; i++) { const x = -3.75 + i * 2.5, up = i % 2 ? 1 : -1; vineLeaf(m, x, 1.3 + up * 0.12, 1, up * 1.35, 0.44, 1.06); bunch(m, x + 1.25, 1.75, 0.24); }
    },
    plain: (m) => { m.at(0.7); flat(m, -5, 0.25, 5, 2.35, 0.1); m.at(0.98).slab(-5, 0, 0, 5, 0.25, 0.4).slab(-5, 2.35, 0, 5, 2.6, 0.5); for (let i = 0; i < 4; i++) { const x = -3.75 + i * 2.5; m.at(1).plate([[x - 0.9, 1.3], [x, 0.45], [x + 0.9, 1.3], [x, 2.2]], 0.3, 0.3).plate([[x + 0.95, 1.9], [x + 1.25, 0.9], [x + 1.55, 1.9]], 0.2, 0.2); } },
  },
  /** The same vine climbing where two houses meet: the toeholds that Mat went up by. */
  'frieze-climbing': {
    size: [2.8, 10, 0.6], stretch: [1.3, 1.5, 1.4], keep: 0.5,
    fine: (m) => {
      m.at(0.66); flat(m, -1.15, 0, 1.15, 10, 0.1); for (const x of [-1.4, 1.15]) m.at(0.98).slab(x, 0, 0, x + 0.25, 10, 0.4);
      for (let i = 0; i < 20; i++) { const x = (y: number) => 0.45 * Math.sin((y / 5) * TAU), y = i * 0.5; m.at(0.85).quad([x(y) - 0.08, y, 0.2], [x(y) + 0.08, y, 0.2], [x(y + 0.5) + 0.08, y + 0.5, 0.2], [x(y + 0.5) - 0.08, y + 0.5, 0.2]); }
      for (let i = 0; i < 4; i++) { const y = 1.25 + i * 2.5, s = i % 2 ? 1 : -1; vineLeaf(m, s * 0.1, y, 1.06, s > 0 ? 0.5 : 2.64, 0.5, 1.06); bunch(m, -s * 0.5, y + 1.6, 0.22); }
    },
    plain: (m) => { m.at(0.7); flat(m, -1.15, 0, 1.15, 10, 0.1); for (const x of [-1.4, 1.15]) m.at(0.98).slab(x, 0, 0, x + 0.25, 10, 0.4); for (let i = 0; i < 4; i++) { const y = 1.25 + i * 2.5; m.at(1).plate([[-0.95, y], [0, y - 0.9], [0.95, y], [0, y + 0.9]], 0.3, 0.3); } },
  },
  /** A running wave, each crest curling over. */
  waves: {
    size: [10, 2.2, 0.6], stretch: [1.5, 1.4, 1.4], keep: 0.5,
    fine: (m) => {
      m.at(0.66); flat(m, -5, 0.25, 5, 2, 0.1); m.at(0.98).slab(-5, 0, 0, 5, 0.25, 0.4).slab(-5, 2, 0, 5, 2.2, 0.5);
      for (let k = 0; k < 4; k++) { const x = -5 + k * 2.5, curl: P[] = [[0.02, 0.33], [0.55, 0.36], [1, 0.55], [1.3, 0.95], [1.62, 1.45], [1.95, 1.68], [2.22, 1.5], [2.28, 1.16], [2.06, 0.94], [1.84, 1.06], [1.86, 1.24]]; ribbon(m, curl.map(([a, b]): P => [x + a, b]), (t) => 0.1 + 0.09 * Math.sin(t * Math.PI), 0.42); ribbon(m, ([[1.5, 0.4], [1.9, 0.52], [2.48, 0.36]] as P[]).map(([a, b]): P => [x + a, b]), () => 0.07, 0.3); }
    },
    plain: (m) => { m.at(0.72); flat(m, -5, 0.25, 5, 2, 0.1); m.at(0.98).slab(-5, 0, 0, 5, 0.25, 0.4).slab(-5, 2, 0, 5, 2.2, 0.5); for (let k = 0; k < 4; k++) { const x = -5 + k * 2.5; m.at(1).tri([x + 0.3, 0.4, 0.3], [x + 1.5, 0.75, 0.3], [x + 1.8, 1.7, 0.3]).tri([x + 1.5, 0.75, 0.3], [x + 2.25, 1.2, 0.3], [x + 1.8, 1.7, 0.3]); } },
  },
  /** A thick rope in stone, for a house that sailors love. */
  cable: {
    size: [10, 1.1, 0.8], stretch: [1.5, 1.4, 1.4],
    fine: (m) => {
      const n = 16, r = 0.5, K = 5;
      for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { const p = (u: number, v: number, o: number): V => { const a = -1.45 + 2.9 * v; return [Math.max(-5, Math.min(5, -5 + (10 * (i + u)) / n + (v - 0.5) * 0.7)), 0.55 + (r + o) * Math.sin(a), 0.1 + (r + o) * Math.cos(a)]; }, a = k / K, b = (k + 1) / K; m.at(1.06).quad(p(0.5, a, 0.06), p(1, a, -0.05), p(1, b, -0.05), p(0.5, b, 0.06)).at(0.84).quad(p(0, a, -0.05), p(0.5, a, 0.06), p(0.5, b, 0.06), p(0, b, -0.05)); }
    },
    plain: (m) => m.at(0.8).quad([-5, 0.05, 0.1], [5, 0.05, 0.1], [5, 0.55, 0.62], [-5, 0.55, 0.62]).at(1.04).quad([-5, 0.55, 0.62], [5, 0.55, 0.62], [5, 1.05, 0.1], [-5, 1.05, 0.1]),
  },
  /** Dressed stone round a tall window, under a scallop shell. The same opening as `surround`, so `casement` fits. */
  'surround-shell': {
    size: [5.2, 9.2, 0.8], stretch: 1.4,
    fine: (m) => {
      m.at(1.04).slab(-2.5, 0, 0, 2.5, 0.5, 0.75).at(0.8).slab(-2.1, 0.5, 0, 2.1, 0.72, 0.5);
      for (const s of [-1, 1]) { const a = s < 0 ? -2.3 : 1.65; m.at(0.99).slab(a, 0.72, 0, a + 0.65, 6, 0.36).at(1.06).slab(a - 0.12, 6, 0, a + 0.77, 6.72, 0.55).at(0.86).slab(a + 0.2, 1, 0.36, a + 0.45, 5.7, 0.44); }
      m.at(1.02).slab(-2.5, 6.72, 0, 2.5, 7.02, 0.62); scallop(m, 7.02, 2.1, 0.66, 9);
    },
    plain: (m) => { m.at(1.02).slab(-2.5, 0, 0, 2.5, 0.6, 0.65).at(0.97).slab(-2.35, 0.6, 0, -1.65, 6.72, 0.36).slab(1.65, 0.6, 0, 2.35, 6.72, 0.36).at(1.02).slab(-2.5, 6.72, 0, 2.5, 7.02, 0.6); scallop(m, 7.02, 2.1, 0.6, 3); },
  },
  /** A niche with a shell for its roof, on a carved bracket. What stands in it is apart: `statue`, its foot at y = 1.9. */
  niche: {
    size: [5.4, 11.2, 1.9], stretch: 1.3,
    fine: (m) => {
      const n = 10, r = 1.75, cy = 7.4, p = (i: number, q: number, z: number): V => [q * Math.cos((i / n) * Math.PI), cy + q * Math.sin((i / n) * Math.PI), z];
      m.at(0.4); flat(m, -r, 1.9, r, cy, 0.06); for (let i = 0; i < n; i++) m.at(i % 2 ? 0.62 : 0.46).tri([0, cy, 0.06], p(i, r, 0.06), p(i + 1, r, 0.06));
      for (const s of [-1, 1]) { const a = s < 0 ? -2.45 : 1.75; m.at(1).slab(a, 1.9, 0, a + 0.7, cy - 0.5, 0.5).at(1.07).slab(a - 0.15, cy - 0.5, 0, a + 0.85, cy, 0.75).slab(a - 0.1, 1.9, 0, a + 0.8, 2.4, 0.65); }
      for (let i = 0; i < n; i++) m.at(i % 2 ? 1.06 : 0.95).quad(p(i, r, 0.55), p(i, r + 0.75, 0.55), p(i + 1, r + 0.75, 0.55), p(i + 1, r, 0.55)).at(0.7).quad(p(i + 1, r, 0.06), p(i, r, 0.06), p(i, r, 0.55), p(i + 1, r, 0.55)).at(0.9).quad(p(i, r + 0.75, 0), p(i + 1, r + 0.75, 0), p(i + 1, r + 0.75, 0.55), p(i, r + 0.75, 0.55));
      m.at(1.08).stone(0, cy + r + 0.8, 0.5, 0.6, 0.9, 7);
      m.at(1.05).slab(-2.3, 1.5, 0, 2.3, 1.9, 1.9); for (let k = 0; k < 4; k++) { const a = k / 4, b = (k + 1) / 4, w = (t: number) => 0.3 + 1.8 * Math.sin(t * 1.57), z = (t: number) => 0.1 + 1.6 * t * t; m.at(0.8 + 0.06 * k).quad([-w(a), a * 1.5, z(a)], [w(a), a * 1.5, z(a)], [w(b), b * 1.5, z(b)], [-w(b), b * 1.5, z(b)]).at(0.75).tri([w(a), a * 1.5, 0], [w(b), b * 1.5, 0], [w(b), b * 1.5, z(b)]).tri([-w(b), b * 1.5, 0], [-w(a), a * 1.5, 0], [-w(b), b * 1.5, z(b)]); }
    },
    plain: (m) => { const r = 1.75, cy = 7.4, p = (i: number, q: number, z: number): V => [q * Math.cos((i / 4) * Math.PI), cy + q * Math.sin((i / 4) * Math.PI), z]; m.at(0.42); flat(m, -r, 1.9, r, cy, 0.1); for (let i = 0; i < 4; i++) m.at(0.52).tri([0, cy, 0.1], p(i, r, 0.1), p(i + 1, r, 0.1)).at(1).quad(p(i, r, 0.5), p(i, r + 0.75, 0.5), p(i + 1, r + 0.75, 0.5), p(i + 1, r, 0.5)); for (const s of [-1, 1]) m.at(1).slab(s < 0 ? -2.5 : 1.75, 1.9, 0, s < 0 ? -1.75 : 2.5, cy, 0.55); m.at(1.04).slab(-2.3, 1.5, 0, 2.3, 1.9, 1.9).at(0.84).quad([-0.4, 0, 0.1], [0.4, 0, 0.1], [2, 1.5, 1.6], [-2, 1.5, 1.6]); },
  },
  /** A little open turret for a ridge: eight columns under a ring. `cupola-dome` closes it. Its foot goes down inside the roof. */
  cupola: {
    size: [9, 13, 9], stretch: [1.6, 1.5, 1.6],
    fine: (m) => {
      m.at(0.96).box(-3.6, 0, -3.6, 3.6, 4, 3.6, 'bt').at(1.05).box(-4.1, 4, -4.1, 4.1, 4.6, 4.1);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 8; m.at(1).lathe([[0.52, 4.6], [0.52, 5], [0.34, 5.2], [0.3, 9.6], [0.5, 10], [0.5, 10.3]], 7, [1.05, 0.85, 1, 0.9, 1.06], 3.2 * Math.cos(a), 3.2 * Math.sin(a)); }
      m.at(0.5).lathe([[1.4, 4.6], [1.4, 10.3]], 8).at(1).lathe([[2.5, 10.3], [3.85, 10.3], [3.85, 11.2], [4.3, 11.5], [4.45, 12.3], [4.2, 12.6], [0, 13]], 24, [0.6, 0.98, 0.8, 1.06, 1.08, 1]);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; m.at(0.92).box(3.9 * Math.cos(a) - 0.2, 11.2, 3.9 * Math.sin(a) - 0.2, 3.9 * Math.cos(a) + 0.2, 11.6, 3.9 * Math.sin(a) + 0.2, 'tb'); }
    },
    plain: (m) => { m.at(0.97).box(-3.7, 0, -3.7, 3.7, 4.5, 3.7, 'b'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 8, x = 3.2 * Math.cos(a), z = 3.2 * Math.sin(a); m.at(0.98).lathe([[0.4, 4.5], [0.4, 10.3]], 3, undefined, x, z); } m.at(0.5).lathe([[1.4, 4.5], [1.4, 10.3]], 3).at(0.98).lathe([[3.8, 10.3], [4.4, 12.2], [0, 13]], 7, [0.95, 1.04]); },
  },
  'cupola-dome': {
    size: [9, 8.5, 9], stretch: [1.6, 1.6, 1.6],
    fine: (m) => {
      const n = 24, prof: P[] = [[4, 0], [4.15, 1], [3.9, 2.3], [3.25, 3.6], [2.3, 4.7], [1.2, 5.5], [0.5, 5.9]];
      for (let k = 1; k < prof.length; k++) for (let i = 0; i < n; i++) { const p = (j: number, c: number): V => { const a = ((c % n) / n) * TAU, r = prof[j][0] * (c % 3 ? 1 : 1.05); return [r * Math.cos(a), prof[j][1], r * Math.sin(a)]; }; m.at(i % 3 === 1 ? 1.03 : 0.94).quad(p(k - 1, i + 1), p(k - 1, i), p(k, i), p(k, i + 1)); }
      m.at(1).lathe([[0.5, 5.8], [0.75, 6.2], [0.4, 6.6], [0.3, 7], [0.55, 7.4], [0.4, 7.9], [0, 8.5]], 9);
    },
    plain: (m) => m.at(0.97).lathe([[4.1, 0], [4, 2.1], [2.3, 4.7], [0.5, 6], [0.5, 7.6], [0, 8.5]], 9),
  },
  /** A great scallop that stands up before the roof, over the middle of a front. */
  'shell-crest': {
    size: [14, 8, 1.4], stretch: [1.4, 1.3, 1.4],
    fine: (m) => { scallop(m, 1, 6.4, 1.3, 15); shellBack(m, 6.4, 15); m.at(1.04).box(-7, 0, 0, 7, 1, 1.4); for (const s of [-1, 1]) m.at(1.06).lathe([[0, 0.9], [0.55, 1.2], [0.6, 1.8], [0, 2.3]], 8, undefined, s * 6.5, 0.7); m.at(1.06).stone(0, 1.5, 1.1, 0.8, 1.6, 8); },
    plain: (m) => { scallop(m, 1, 6.4, 1.3, 6); shellBack(m, 6.4, 6); m.at(1.04).box(-7, 0, 0, 7, 1, 1.4, 'b'); },
  },
  /** A bridge over a street, in stone: an arch along x, with a pierced rail on both sides. y = 0 is where it springs. */
  'street-bridge': {
    size: [24, 9, 8], stretch: [1.5, 1.4, 1.4],
    fine: (m) => {
      const n = 14, under = (x: number) => 3.6 * Math.sqrt(Math.max(0, 1 - (x / 12.4) ** 2)), top = (x: number) => 4.9 + 0.5 * (1 - (x / 12) ** 2);
      for (let i = 0; i < n; i++) { const a = -12 + (24 * i) / n, b = a + 24 / n; for (const s of [1, -1]) { const q: V[] = [[a, under(a), 3.5 * s], [b, under(b), 3.5 * s], [b, top(b), 3.5 * s], [a, top(a), 3.5 * s]], e: V[] = [[a, top(a) - 0.5, 3.9 * s], [b, top(b) - 0.5, 3.9 * s], [b, top(b), 3.9 * s], [a, top(a), 3.9 * s]]; m.at(0.96 + 0.07 * (i % 2)); if (s > 0) { m.quad(q[0], q[1], q[2], q[3]).at(1.05).quad(e[0], e[1], e[2], e[3]); } else { m.quad(q[2], q[1], q[0], q[3]).at(1.05).quad(e[2], e[1], e[0], e[3]); } } m.at(0.62).quad([a, under(a), -3.5], [b, under(b), -3.5], [b, under(b), 3.5], [a, under(a), 3.5]).at(1).quad([a, top(a), 3.9], [b, top(b), 3.9], [b, top(b), -3.9], [a, top(a), -3.9]); }
      for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const a = -12 + i * 3, b = a + 3, y = (x: number) => top(x), c = a + 1.5; m.at(1.04).beam([a, y(a) + 3.3, 3.55 * s], [b, y(b) + 3.3, 3.55 * s], 0.35, 0.6, false).at(0.98).box(a + 0.01, y(a) - 0.1, 3.55 * s - 0.25, a + 0.5, y(a) + 3.3, 3.55 * s + 0.25, 'tb'); for (const [dx, dy] of [[-0.95, 1.6], [0, 2.55], [0.95, 1.6], [0, 0.7]]) { const g = (x: number, k: number) => [c + 0.25 + x, y(c) + k, 3.55 * s] as V; m.at(1).beam(g(0, 1.6), g(dx, dy), 0.28, 0.24, false); } const ring: V[] = Array.from({ length: 9 }, (_, k) => [c + 0.25 + 1.1 * Math.cos((k / 8) * TAU), y(c) + 1.65 + 1.2 * Math.sin((k / 8) * TAU), 3.55 * s]); for (let k = 0; k < 8; k++) m.at(1.02).beam(ring[k], ring[k + 1], 0.26, 0.24, false); }
    },
    plain: (m) => { const n = 4, under = (x: number) => 3.6 * Math.sqrt(Math.max(0, 1 - (x / 12.4) ** 2)); for (let i = 0; i < n; i++) { const a = -12 + i * 6, b = a + 6; for (const s of [1, -1]) { const q: V[] = [[a, under(a), 3.6 * s], [b, under(b), 3.6 * s], [b, 5.3, 3.6 * s], [a, 5.3, 3.6 * s]]; m.at(0.98); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } m.at(0.62).quad([a, under(a), -3.5], [b, under(b), -3.5], [b, under(b), 3.5], [a, under(a), 3.5]).at(1).quad([a, 5.3, 3.8], [b, 5.3, 3.8], [b, 5.3, -3.8], [a, 5.3, -3.8]); } for (const s of [1, -1]) { m.at(1.02).beam([-12, 8.5, 3.55 * s], [12, 8.5, 3.55 * s], 0.4, 0.5, false); for (let i = 0; i < 5; i++) m.beam([-11.7 + i * 5.85, 5.2, 3.55 * s], [-11.7 + i * 5.85, 8.4, 3.55 * s], 0.5, 0.5, false); } },
  },
  /** The same in wood, on slanting struts. */
  'street-bridge-wood': {
    size: [20, 9, 7], stretch: [1.5, 1.4, 1.4],
    fine: (m) => {
      for (let i = 0; i < 16; i++) m.at(0.94 + 0.14 * chance(i, 9)).box(-10 + i * 1.25 + 0.02, 4.9, -3.2, -8.77 + i * 1.25, 5.15, 3.2); for (const z of [-2.8, 2.8]) { m.at(0.8).box(-10, 4.1, z - 0.3, 10, 4.9, z + 0.3, 't'); for (const s of [-1, 1]) m.beam([s * 10, 0, z], [s * 4, 4.2, z], 0.6, 0.5); m.beam([-4.2, 3.8, z], [4.2, 3.8, z], 0.5, 0.5); }
      for (const z of [-3, 3]) { m.at(1).beam([-10, 8.6, z], [10, 8.6, z], 0.3, 0.45); for (let i = 0; i < 6; i++) { const x = -9.8 + i * 3.92; m.at(0.9).box(x - 0.16, 5.1, z - 0.16, x + 0.16, 8.5, z + 0.16, 'tb'); if (i < 5) m.beam([x, 5.4, z], [x + 3.92, 8.3, z], 0.2, 0.16, false).beam([x, 8.3, z], [x + 3.92, 5.4, z], 0.2, 0.14, false); } }
    },
    plain: (m) => { m.at(0.95).box(-10, 4.2, -3.1, 10, 5.15, 3.1, 'lr'); for (const z of [-3, 3]) { m.at(0.95).beam([-10, 8.6, z], [10, 8.6, z], 0.3, 0.45, false); for (const x of [-9.8, 9.8]) m.beam([x, 5.1, z], [x, 8.5, z], 0.3, 0.3, false); } for (const s of [-1, 1]) m.at(0.72).quad([s * 10, 0, 2.8 * s], [s * 4, 4.2, 2.8 * s], [s * 4, 4.2, -2.8 * s], [s * 10, 0, -2.8 * s]).quad([s * 4, 4.2, -2.8 * s], [s * 4, 4.2, 2.8 * s], [s * 10, 0, 2.8 * s], [s * 10, 0, -2.8 * s]); },
  },
  /** A round loft for pigeons, with ledges and rows of holes. `loft-roof` goes on it. */
  loft: {
    size: [11, 11, 11], stretch: [1.4, 1.3, 1.4],
    fine: (m) => {
      const n = 16; m.at(0.97).lathe([[4.6, 0], [4.6, 10.4], [5.2, 11]], n, [0.97, 0.85]); for (const y of [2.6, 5.6, 8.6]) m.at(1.05).lathe([[4.6, y - 0.35], [5.4, y - 0.1], [5.4, y + 0.1], [4.6, y + 0.1]], n, [0.7, 1.05, 1.1]);
      for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): V => [4.56 * c + u * s, 2.75 + k * 3 + v, 4.56 * s - u * c]; m.at(0.2).quad(at(-0.4, 0), at(0.4, 0), at(0.4, 0.9), at(-0.4, 0.9)).tri(at(-0.4, 0.9), at(0.4, 0.9), at(0, 1.35)); }
      for (const [a, y] of [[0.3, 5.7], [1.5, 8.7], [1.72, 8.7], [3.9, 5.7], [5.1, 8.7]]) m.at(1.3).lathe([[0, 0], [0.24, 0.2], [0.2, 0.5], [0.1, 0.62], [0.11, 0.8], [0, 0.86]].map(([r, h]): P => [r, h + y]), 6, undefined, 5 * Math.cos(a), 5 * Math.sin(a));
    },
    plain: (m) => { m.at(0.9).lathe([[4.6, 0], [4.6, 10.4], [5.2, 11]], 5, [0.95, 0.85]); for (const y of [2.6, 5.6, 8.6]) m.at(1.05).lathe([[4.6, y - 0.3], [5.4, y], [4.6, y + 0.1]], 5, [0.75, 1.08]); },
  },
  'loft-roof': {
    size: [13, 9, 13], stretch: [1.4, 1.4, 1.4],
    fine: (m) => { const rows = 9, n = 24, r = (t: number) => 6.3 * (1 - t) ** 1.12 + 0.25 * (1 - t) * 0; for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n, b = a + 1 / n, p = (u: number, q: number, y: number): V => [q * Math.cos(u * TAU), y, q * Math.sin(u * TAU)], t0 = k / rows, t1 = (k + 1) / rows, y0 = 8 * t0, y1 = 8 * t1; m.at(0.94 + 0.16 * chance(i, k)).quad(p(b, r(t0) + 0.15, y0), p(a, r(t0) + 0.15, y0), p(a, r(t1), y1), p(b, r(t1), y1)).at(0.5).quad(p(a, r(t0) + 0.15, y0), p(b, r(t0) + 0.15, y0), p(b, r(t0) - 0.1, y0), p(a, r(t0) - 0.1, y0)); } m.at(0.5).lathe([[0, 0.02], [6.2, 0]], n).at(1).lathe([[0.3, 7.8], [0.45, 8.1], [0.2, 8.5], [0, 9]], 7); },
    plain: (m) => m.at(0.5).lathe([[0, 0.02], [6.3, 0]], 9).at(1).lathe([[6.45, 0], [2.9, 4], [0.3, 7.9], [0, 9]], 9),
  },

  /** A hatch with slats that lets air in to the grain. */
  hatch: {
    size: [4, 3.6, 0.5], stretch: 1.35,
    fine: (m) => { m.at(1).slab(-2, 0, 0, 2, 0.4, 0.5).slab(-2, 3.2, 0, 2, 3.6, 0.42).slab(-1.9, 0.4, 0, -1.5, 3.2, 0.34).slab(1.5, 0.4, 0, 1.9, 3.2, 0.34).at(0.25); flat(m, -1.5, 0.4, 1.5, 3.2, 0.04); for (let j = 0; j < 6; j++) { const y = 0.45 + j * 0.46; m.at(0.85).quad([-1.5, y, 0.28], [1.5, y, 0.28], [1.5, y + 0.36, 0.08], [-1.5, y + 0.36, 0.08]); } },
    plain: (m) => { m.at(0.97).slab(-2, 0, 0, 2, 0.4, 0.45).slab(-2, 3.2, 0, 2, 3.6, 0.4).slab(-1.9, 0.4, 0, -1.5, 3.2, 0.3).slab(1.5, 0.4, 0, 1.9, 3.2, 0.3).at(0.58); flat(m, -1.5, 0.4, 1.5, 3.2, 0.1); },
  },
  /** Sacks of grain in a heap. */
  sacks: {
    size: [9, 3.6, 5], stretch: 1.3,
    fine: (m) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - Math.floor(j / 2); i++) for (let k = 0; k < 3 - j; k++) sack(m, -2.9 + i * 2.95 + j * 0.5, j * 1.05, -1.5 + k * 1.6 + j * 0.8, 0.14 * (chance(i, j * 3 + k) - 0.5), 0.92 + 0.16 * chance(k, i + j * 5)); },
    plain: (m) => m.at(0.95).box(-4.4, 0, -2.2, 4.5, 1.1, 2.4, 'b').box(-3.9, 1.1, -1.5, 4.6, 2.15, 1.7, 'b').box(-3.2, 2.15, -0.7, 2.4, 3.2, 0.9, 'b'),
  },
  /** A two-wheeled cart, its shafts down in front (+z), with sacks on it. */
  'grain-cart': {
    size: [8, 5.4, 15], stretch: 1.25,
    fine: (m) => {
      for (let i = 0; i < 5; i++) m.at(0.9 + 0.12 * chance(i, 3)).box(-2.5 + i, 2.5, -6, -1.52 + i, 2.75, 2.6); for (const s of [-1, 1]) { m.at(0.82).beam([s * 2.3, 2.4, -5], [s * 2, 0.5, 7.4], 0.35, 0.3); for (const y of [3.3, 4.1]) m.at(0.95).box(s * 2.6 - 0.08, y, -6, s * 2.6 + 0.08, y + 0.5, 2.6); for (const z of [-5.8, -1.7, 2.4]) m.at(0.8).box(s * 2.6 - 0.13, 2.5, z - 0.13, s * 2.6 + 0.13, 4.8, z + 0.13); }
      for (const s of [-1, 1]) { const x = s * 3.2, N = 16, at = (i: number, r: number, o: number): V => [x + o, 2.3 + r * Math.sin((i / N) * TAU), -1.7 + r * Math.cos((i / N) * TAU)]; for (let i = 0; i < N; i++) for (const o of [0.16, -0.16]) { const q = [at(i, 1.9, o), at(i + 1, 1.9, o), at(i + 1, 2.3, o), at(i, 2.3, o)] as const; m.at(0.85); if (o < 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); if (o > 0) m.at(0.6).quad(at(i, 2.3, 0.16), at(i, 2.3, -0.16), at(i + 1, 2.3, -0.16), at(i + 1, 2.3, 0.16)).quad(at(i + 1, 1.9, 0.16), at(i + 1, 1.9, -0.16), at(i, 1.9, -0.16), at(i, 1.9, 0.16)); } for (let i = 0; i < 8; i++) m.at(0.95).beam(at(i * 2, 0.3, 0), at(i * 2, 1.95, 0), 0.2, 0.16, false); m.at(0.7).beam([x - 0.35, 2.3, -1.7], [x + 0.35, 2.3, -1.7], 0.75); }
      m.at(0.6).beam([-3, 2.3, -1.7], [3, 2.3, -1.7], 0.3);
    },
    plain: (m) => { m.at(0.9).box(-2.6, 2.4, -6, 2.6, 2.8, 2.6).box(-2.7, 3.2, -6, -2.5, 4.6, 2.6, 'b').box(2.5, 3.2, -6, 2.7, 4.6, 2.6, 'b'); for (const s of [-1, 1]) { m.at(0.82).beam([s * 2.2, 2.4, 2], [s * 2, 0.5, 7.4], 0.35, 0.3, false); const p = (i: number): V => [s * 3.3, 2.3 + 2.3 * Math.sin((i / 8) * TAU), -1.7 + 2.3 * Math.cos((i / 8) * TAU)]; for (let i = 0; i < 8; i++) { m.at(0.7).tri([s * 3.3, 2.3, -1.7], p(i), p(i + 1)).tri([s * 3.3, 2.3, -1.7], p(i + 1), p(i)); } } },
  },
  /** One bay of the roofed wharf: a post with braces that carry a beam, the same from both sides. */
  'wharf-post': {
    size: [14, 13, 1.2], stretch: [1.35, 1.3, 1.4],
    fine: (m) => { m.at(0.9).box(-0.5, 0, -0.5, 0.5, 12, 0.5, 'tb').at(1).box(-0.8, 0, -0.6, 0.8, 1, 0.6, 'b').at(0.95).box(-7, 12, -0.5, 7, 13, 0.5, 'lr'); for (const s of [-1, 1]) m.at(0.85).beam([0, 8.6, 0], [s * 3.8, 12.1, 0], 0.55, 0.5, false); for (const s of [-1, 1]) m.at(1.05).box(-0.75, 11.2, s * 0.5 - 0.1, 0.75, 12, s * 0.5 + 0.1); },
    plain: (m) => { m.at(0.9).box(-0.5, 0, -0.5, 0.5, 12, 0.5, 'tb').at(0.95).box(-7, 12, -0.5, 7, 13, 0.5, 'lr'); for (const s of [-1, 1]) m.at(0.85).beam([0, 8.6, 0], [s * 3.8, 12.1, 0], 0.55, 0.5, false); },
  },
  /** Round cheeses on two shelves against a wall. */
  cheeses: {
    size: [8, 5.4, 1.9], stretch: 1.3,
    fine: (m) => { for (const y of [0.9, 3.2]) for (let i = 0; i < 4; i++) { const r = 0.72 + 0.14 * chance(i, y * 7); m.at(0.95 + 0.2 * chance(i, y * 3)).lathe([[0, y], [r - 0.08, y], [r, y + 0.15], [r, y + 0.7], [r - 0.1, y + 0.85], [0, y + 0.88]], 12, [0.7, 0.85, 1, 1.06, 1.1], -2.85 + i * 1.9, 0.95); if ((i + Math.round(y)) % 3) m.lathe([[r - 0.1, y + 0.88], [r - 0.06, y + 1.55], [0, y + 1.6]], 12, [1.05, 1.15], -2.8 + i * 1.9, 0.92); } },
    plain: (m) => { for (const y of [0.9, 3.2]) for (let i = 0; i < 4; i++) m.at(1.02).lathe([[0.78, y], [0.74, y + 1.2], [0, y + 1.25]], 4, [0.98, 1.08], -2.85 + i * 1.9, 0.95); },
  },
  'cheese-shelf': {
    size: [8.6, 5.6, 2], stretch: 1.3,
    fine: (m) => { for (const y of [0.65, 2.95]) m.at(1).box(-4.2, y, 0, 4.2, y + 0.24, 1.95); for (const x of [-4.1, 0, 4.1]) { m.at(0.8).box(x - 0.14, 0, 1.6, x + 0.14, 5.3, 1.9).box(x - 0.14, 0, 0.05, x + 0.14, 5.3, 0.3); } m.at(0.9).quad([-4.3, 5.25, 2], [4.3, 5.25, 2], [4.3, 5.6, 0], [-4.3, 5.6, 0]); },
    plain: (m) => { for (const y of [0.65, 2.95]) m.at(0.98).box(-4.2, y, 0, 4.2, y + 0.24, 1.95); for (const x of [-4.1, 4.1]) m.at(0.8).box(x - 0.14, 0, 1.6, x + 0.14, 5.3, 1.9, 'tb'); m.at(0.9).quad([-4.3, 5.25, 2], [4.3, 5.25, 2], [4.3, 5.6, 0], [-4.3, 5.6, 0]); },
  },
  /** A fish of stone that stands on its tail and spouts. */
  'stone-fish': {
    size: [5, 9, 5], stretch: 1.5,
    fine: (m) => {
      const N = 12, spine: [number, number, number][] = [[0.3, 0.6, 0.5], [0.1, 1.6, 0.8], [-0.5, 2.9, 1.2], [-0.7, 4.3, 1.45], [-0.3, 5.7, 1.4], [0.4, 6.9, 1.1], [1, 7.7, 0.7], [1.3, 8.1, 0.42]];
      for (let k = 1; k < spine.length; k++) for (let i = 0; i < N; i++) { const p = (j: number, c: number): V => { const [x, y, r] = spine[j], a = (c / N) * TAU; return [x + r * 1.1 * Math.cos(a), y + (j > 4 ? -0.4 * Math.cos(a) * r : 0), r * 0.72 * Math.sin(a)]; }; m.at(0.92 + 0.14 * ((i + k) % 2)).quad(p(k - 1, i + 1), p(k - 1, i), p(k, i), p(k, i + 1)); }
      for (const s of [-1, 1]) { m.at(0.95).beam([0.2, 0.9, 0], [s * 1.9, 0.15, 0.2], 0.3, 1).beam([0.9, 7, s * 0.55], [0.95, 7.1, s * 0.85], 0.35); m.at(1.02).beam([-0.3, 4.6, s * 0.9], [0.4, 3.4, s * 1.8], 0.2, 0.9); }
      m.at(1).beam([-1.9, 3.2, 0], [-2.2, 5.9, 0], 1, 0.2);
    },
    plain: (m) => { m.at(1).lathe([[0.5, 0.5], [1.4, 3.2], [1.3, 6], [0.4, 8.1], [0, 8.1]], 6).at(0.95).beam([-1.9, 0.2, 0], [1.9, 0.2, 0], 0.4, 0.9); },
  },
};
export const parts: Forms = { ...from(andor, ANDOR), ...wider(andor, 1.62, ['surround', 'casement', 'portal', 'door-arched']), pier: { ...andor.pier, stretch: [1.5, 2, 1.5] }, slates: { ...andor.slates, stretch: [1.45, 1.6, 1.75] }, 'slates-end': { ...andor['slates-end'], stretch: [1.45, 1.6, 1.75] }, ...wider(grand, 2.8, ['statue']), ...from(tear, ['fieldstone']), ...from(grand, ['pedestal', 'basin', 'water']), ...own, ...catParts, ...freeParts, ...emblems } satisfies Record<string, Form>;
