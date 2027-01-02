// Stone that looks grown and not cut, the door and windows in it, and a Waygate.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';

/** How far rock stands out where water has worn it: in layers that waver a little. `s` runs along, y up. */
export const water = (s: number, y: number) => 0.42 * Math.sin(y * 2.1 + 0.8 * Math.sin(s * 0.31)) + 0.3 * Math.sin(s * 0.47 + y * 0.35) + 0.18 * Math.sin(y * 5 + s * 0.2);

interface Ring { half: number; high: number; thick: number; z: number; back: number; arch?: boolean; /** Share of it that still stands, from either foot. */ upTo?: number }
/** A frame round an opening. An arch stands on the ground. Any other goes all the way round. */
export function ring({ half, high, thick, z, back, arch = false, upTo = 1 }: Ring): Form {
  const point = (t: number): [number, number, number, number] => { // on the opening's edge, and the way out from it
    if (!arch) { const a = t * 2 * Math.PI - Math.PI / 2, k = 0.82, c = Math.cos(a), s = Math.sin(a); return [half * Math.sign(c) * Math.abs(c) ** k, high / 2 + (high / 2) * Math.sign(s) * Math.abs(s) ** k, c, s]; }
    const leg = high - half * 0.9, whole = 2 * leg + Math.PI * half, d = t * whole;
    if (d < leg) return [half, d, 1, 0];
    if (d > whole - leg) return [-half, whole - d, -1, 0];
    const a = (d - leg) / half; return [half * Math.cos(a), leg + half * 0.9 * Math.sin(a), Math.cos(a), Math.sin(a)];
  };
  const make = (m: Model, n: number, rich: boolean) => {
    const cut: [number, number][] = rich ? [[0, -back], [0, z * 0.62], [0.16, z * 0.93], [0.4, z], [0.56, z * 0.78], [0.8, z * 0.86], [1, z * 0.4], [1.12, -back]] : [[0, -back], [0.12, z * 0.9], [0.8, z * 0.9], [1.12, -back]];
    const at = (i: number, j: number): V => {
      const t = i / n, [x, y, nx, ny] = point(t), [o, d] = cut[j], a = t * 40, lump = rich ? 1 + 0.2 * Math.sin(a * 0.62 + 1) + 0.13 * Math.sin(a * 1.7) : 1, foot = arch ? 1 + 0.5 * Math.max(0, 1 - y / (high * 0.3)) : 1 + 0.5 * Math.max(0, -ny);
      const w = o * thick * lump * foot;
      return [x + nx * w, Math.max(arch ? -0.6 : -thick * 1.6, y + ny * w - (arch && y < 0.1 ? 0.6 : 0)), d > 0 && rich ? d * (0.9 + 0.2 * Math.sin(a * 1.1 + j)) : d];
    };
    for (let i = 0; i < n; i++) if (upTo === 1 || Math.min(i + 1, n - i) / n <= upTo * (i < n / 2 ? 1 : 0.7)) for (let j = 1; j < cut.length; j++) m.at(rich ? [0.7, 1.02, 1.12, 0.92, 1.06, 0.98, 0.82][j - 1] * (0.96 + 0.08 * chance(i, j)) : [0.78, 1.06, 0.9][j - 1]).quad(at(i, j - 1), at(i, j), at(i + 1, j), at(i + 1, j - 1));
    for (let i = 0; i < n; i++) if (upTo === 1 || Math.min(i + 1, n - i) / n <= upTo * (i < n / 2 ? 1 : 0.7)) m.at(0.7).quad(at(i, cut.length - 1), at(i, 0), at(i + 1, 0), at(i + 1, cut.length - 1)); // its back, for a window in a drum
  };
  return { size: [2 * (half + thick), high + thick, z + back], stretch: 1.7, fine: (m) => make(m, 46, true), plain: (m) => make(m, upTo === 1 ? 13 : 12, false) };
}

const arch = (half: number, high: number, n = 9): [number, number][] => [[-half, 0], [half, 0], ...Array.from({ length: n }, (_, i): [number, number] => { const a = (i / (n - 1)) * Math.PI; return [half * Math.cos(a), high - half * 0.9 + half * 0.9 * Math.sin(a)]; })];
/** A door sung out of one piece of wood: no boards and no nails, only its grain, and a vine that is part of it. */
const door = (half: number, high: number, two = false): Form => ({
  size: [half * 2, high, 0.7], stretch: 1.4,
  fine: (m) => {
    m.at(0.92).plate(arch(half, high, 15), 0, 0.3);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) { // grain that bends like a stream
      const x = (y: number) => s * half * (0.12 + 0.17 * k + 0.07 * Math.sin(y * 4.5 + k * 0.8)), a = 0.03 + (i / 9) * 0.8, b = a + 0.8 / 9;
      if (x(b) ** 2 > (half * 0.93) ** 2) continue;
      m.at(k % 2 ? 1.16 : 0.78).quad([x(a) - 0.07, a * high, 0.36], [x(a) + 0.07, a * high, 0.36], [x(b) + 0.07, b * high, 0.36], [x(b) - 0.07, b * high, 0.36]);
    }
    if (two) m.at(0.45).slab(-0.06, 0, 0.3, 0.06, high - 0.1, 0.42);
    const vine = (t: number): V => [half * (two ? 0.5 : 0) + half * 0.34 * Math.sin(t * 6), high * (0.1 + 0.74 * t), 0.5];
    for (const s of two ? [-1, 1] : [1]) for (let i = 0; i < 14; i++) {
      const a = vine(i / 14), b = vine((i + 1) / 14), f = (p: V): V => [p[0] * s, p[1], p[2]], e = i % 2 ? 1 : -1, r = half * (two ? 0.13 : 0.2), q = f([a[0] + e * r, a[1] + r * 0.7, 0.62]);
      m.at(1.22).beam(f(a), f(b), 0.16, 0.16, false);
      const l: V = [q[0] - r * 0.5, q[1] - r * 0.1, 0.4], u: V = [q[0] + r * 0.5, q[1] - r * 0.1, 0.4], tip: V = [q[0] + e * s * r * 0.3, q[1] + r, 0.4], root: V = [q[0] - e * s * r * 0.3, q[1] - r * 0.8, 0.4];
      m.at(1.3).tri(q, root, u).tri(q, tip, l).at(1.1).tri(q, u, tip).tri(q, l, root);
    }
    for (const x of two ? [-half * 0.14, half * 0.14] : [half * 0.7]) m.at(1.35).beam([x, high * 0.4, 0.66], [x, high * 0.52, 0.66], 0.2, 0.22);
  },
  plain: (m) => m.at(0.96).plate(arch(half, high, 7), 0, 0.35),
});

const TWIG = [[-0.1, 0, 0.05, 0.5, 0.2], [0.05, 0.5, -0.1, 1, 0.17], [0.02, 0.4, 0.62, 0.95, 0.13], [-0.02, 0.5, -0.66, 0.86, 0.13], [0.3, 0.64, 0.98, 0.55, 0.1], [-0.3, 0.66, -1, 0.44, 0.1], [-0.05, 0.25, -0.72, 0.1, 0.1], [0, 0.2, 0.74, 0.14, 0.1]] as const;
/** Leaves of four kinds and one of Avendesora, over stems that wind up a slab. */
export const GATE = { w: 11, h: 12, d: 2.2 };
/** What Moiraine burned out of one with the Power (EotW 45): room for a rider, if an Ogier lies flat on his horse. */
const CUT = { half: 3.7, high: 9.4 };
const cutAt = (x: number, y: number, room = 0) => { const leg = CUT.high - CUT.half; return y < leg ? Math.abs(x) < CUT.half + room : Math.hypot(x, y - leg) < CUT.half + room; };
const cutEdge = (n: number): [number, number][] => [[CUT.half, -1], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const a = (i / n) * Math.PI; return [CUT.half * Math.cos(a), CUT.high - CUT.half + CUT.half * Math.sin(a)]; }), [-CUT.half, -1]];
/** Where its leaves of Avendesora are. With none it can't be opened any more. */
export const KEY: readonly [number, number] = [1.5, 5.4], SECOND: readonly [number, number] = [-1.9, 5.1];
/** `there` leaves out some of it, and `as` lays it somewhere else, as on a piece that has fallen. */
export function greenery(given: Model, keys: readonly (readonly [number, number])[] = [KEY], there: (x: number, y: number) => boolean = () => true, as: (p: V) => V = (p) => p) {
  const m = { at(t: number) { given.at(t); return m; }, tri(a: V, b: V, c: V) { given.tri(as(a), as(b), as(c)); return m; }, quad(a: V, b: V, c: V, e: V) { given.quad(as(a), as(b), as(c), as(e)); return m; } };
  const { w, h, d } = GATE, f = d / 2, stem = (k: number, t: number): [number, number] => [(-0.5 + (k + 0.5) / 9) * w * 0.94 + 0.72 * Math.sin(t * 9 + k * 2.2), 0.2 + t * (h - 0.5)];
  for (let k = 0; k < 9; k++) for (let i = 0; i < 16; i++) {
    const [ax, ay] = stem(k, i / 16), [bx, by] = stem(k, (i + 1) / 16), o = 0.11, z = f + 0.2 + 0.1 * Math.sin(i * 1.3 + k);
    if (!there(ax, ay) || !there(bx, by)) continue;
    m.at(0.78).quad([ax - o, ay, f], [ax, ay, z], [bx, by, z], [bx - o, by, f]).at(1).quad([ax, ay, z], [ax + o, ay, f], [bx + o, by, f], [bx, by, z]);
  }
  const leaf = (x: number, y: number, a: number, l: number, e: number, z: number) => { const q = (u: number, v: number, o: number): V => [x + l * u * Math.cos(a) - e * v * Math.sin(a), y + l * u * Math.sin(a) + e * v * Math.cos(a), f + o]; m.at(1.14).tri(q(0, 0, z * 0.6), q(0.45, -1, 0.12), q(0.5, 0, z)).tri(q(0.45, -1, 0.12), q(1, 0, z * 0.4), q(0.5, 0, z)).at(0.84).tri(q(1, 0, z * 0.4), q(0.45, 1, 0.12), q(0.5, 0, z)).tri(q(0.45, 1, 0.12), q(0, 0, z * 0.6), q(0.5, 0, z)); };
  for (let k = 0; k < 9; k++) for (let i = 0; i < 22; i++) {
    const [x, y] = stem(k, (i + 0.5) / 22), s = i % 2 ? 1 : -1, kind = Math.floor(chance(k * 31 + i, 5) * 4), a = (s > 0 ? 0.5 : 2.64) + 0.9 * (chance(i, k) - 0.5), l = [1.3, 0.95, 1.5, 1][kind], e = [0.42, 0.5, 0.27, 0.36][kind], z = 0.26 + 0.2 * chance(k, i + 3);
    if (Math.abs(x + l * Math.cos(a)) > w / 2 - 0.15 || y + 1 > h || (Math.abs(x - 1.5) < 0.9 && Math.abs(y - 5.4) < 0.9) || keys.some(([u, v]) => Math.abs(x - u) < 0.9 && Math.abs(y - v) < 0.9) || !there(x, y) || !there(x + l * Math.cos(a), y + l * Math.sin(a))) continue;
    leaf(x, y, a, l, e, z); if (kind === 3 && i % 2) { leaf(x, y, a + 0.75, l * 0.75, e, z); } // in pairs
  }
  for (const [x, y] of keys) for (const a of [Math.PI / 2, Math.PI / 2 + 2.1, Math.PI / 2 - 2.1]) if (there(x, y)) leaf(x, y, a, 0.75, 0.36, 0.52);
}
const slab = (keys?: readonly (readonly [number, number])[]): Form => ({ size: [GATE.w, GATE.h, GATE.d], stretch: 1.4, fine: (m) => { const { w, h, d } = GATE; m.at(0.66).box(-w / 2, -1, -d / 2, w / 2, h, d / 2, 'b'); greenery(m, keys); }, plain: (m) => m.at(0.76).box(-GATE.w / 2, -1, -GATE.d / 2, GATE.w / 2, GATE.h, GATE.d / 2 + 0.15, 'b') });
/** What is left round the hole: an arch of carved stone, with edges that the fire left smooth. */
function cutSlab(m: Model, rich: boolean) {
  const { w, h, d } = GATE, f = d / 2 + (rich ? 0 : 0.15), b = -d / 2, edge = cutEdge(rich ? 16 : 6);
  /** From a point on the edge straight out to the slab's own. */
  const out = ([x, y]: readonly [number, number]): [number, number] => { const v = y - (CUT.high - CUT.half); if (v <= 0) return [(Math.sign(x) * w) / 2, y]; const k = Math.min(w / 2 / (Math.abs(x) || 1e-6), (h - y + v) / v); return [x * k, CUT.high - CUT.half + v * k]; };
  const corner = (a: readonly [number, number], c: readonly [number, number]): [number, number] | null => (Math.abs(Math.abs(a[0]) - w / 2) < 1e-6 !== Math.abs(Math.abs(c[0]) - w / 2) < 1e-6 ? [(Math.sign(a[0] + c[0]) * w) / 2, h] : null);
  for (let i = 1; i < edge.length; i++) {
    const p = edge[i - 1], q = edge[i], P = out(p), Q = out(q), k = corner(P, Q);
    m.at(rich ? 0.66 : 0.76).quad([p[0], p[1], f], [P[0], P[1], f], [Q[0], Q[1], f], [q[0], q[1], f]).at(0.7).quad([q[0], q[1], b], [Q[0], Q[1], b], [P[0], P[1], b], [p[0], p[1], b]);
    if (k) m.at(rich ? 0.66 : 0.76).tri([P[0], P[1], f], [k[0], k[1], f], [Q[0], Q[1], f]).at(0.7).tri([Q[0], Q[1], b], [k[0], k[1], b], [P[0], P[1], b]);
    m.at(0.42).quad([p[0], p[1], b], [p[0], p[1], f], [q[0], q[1], f], [q[0], q[1], b]);
  }
  m.at(0.66).box(-w / 2, -1, b, w / 2, h, f, 'bfk');
  if (rich) greenery(m, [KEY], (x, y) => !cutAt(x, y, 0.25));
}
/** Half of what was cut out, on its back among the brush, with its leaves to the sky. Its foot is at +z. */
function fallenHalf(m: Model, rich: boolean) {
  const { d } = GATE, mid = CUT.high / 2, edge = cutEdge(rich ? 16 : 6).filter(([x]) => x >= -1e-6), pts: [number, number][] = [[0, -0.4], ...edge.map(([x, y]): [number, number] => [x, Math.max(y, -0.4)])];
  const lay = ([x, y, z]: V): V => [x - CUT.half / 2, z + d / 2 - 0.35, mid - y];
  const flat = (x: number, y: number, z: number) => lay([x, y, z]), c: readonly [number, number] = [CUT.half * 0.45, mid];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    m.at(0.7).tri(flat(c[0], c[1], d / 2), flat(p[0], p[1], d / 2), flat(q[0], q[1], d / 2)).at(0.46).quad(flat(p[0], p[1], -d / 2), flat(q[0], q[1], -d / 2), flat(q[0], q[1], d / 2), flat(p[0], p[1], d / 2));
  }
  if (rich) greenery(m, [], (x, y) => x > 0.15 && cutAt(x, y, -0.25), lay);
}
/** One bay of the low coping round a Waygate: stone that twists like the roots of briar and bramble. */
function briar(m: Model, rich: boolean) {
  const n = rich ? 12 : 3, L = 8, sides = rich ? 5 : 3, strands = rich ? 6 : 2;
  for (let k = 0; k < strands; k++) {
    const at = (t: number): V => { const a = t * 2 * Math.PI, end = Math.sin(t * Math.PI), o = (k / strands) * 6.283; return [-L / 2 + t * L, (rich ? 0.75 : 0.7) + (rich ? 0.52 : 0.28) * Math.sin(a + o), (rich ? 0.5 : 0.24) * Math.cos(a + o) + (rich ? 0.1 * end * Math.sin(t * 17 + k) : 0)]; };
    tube(m, Array.from({ length: n + 1 }, (_, i) => at(i / n)), () => (rich ? 0.34 : 0.72), sides, rich ? 0.86 + 0.07 * k : 1);
    if (rich) for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n), s = (i + k) % 2 ? 1 : -1, u = chance(i, k); m.at(1.2).tri([x - 0.14, y, z + s * 0.28], [x + 0.14, y, z + s * 0.28], [x + 0.2, y + 0.35 * u, z + s * 0.72]).tri([x + 0.14, y, z + s * 0.28], [x - 0.14, y, z + s * 0.28], [x + 0.2, y + 0.35 * u, z + s * 0.72]); } // thorns
  }
}
/** A round branch through points, `r` thick at each. */
export function tube(m: Model, pts: readonly V[], r: (t: number, a: number) => number, sides: number, tone = 1, ends = false) {
  const n = pts.length - 1, rings = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], d = [0, 1, 2].map((k) => b[k] - a[k]), l = Math.hypot(d[0], d[1], d[2]) || 1, flat = Math.hypot(d[0], d[2]);
    const s = flat < 1e-3 ? [1, 0, 0] : [-d[2] / flat, 0, d[0] / flat], u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((v) => v / l);
    return Array.from({ length: sides }, (_, j): V => { const t = (j / sides) * 2 * Math.PI, c = Math.cos(t) * r(i / n, t), e = Math.sin(t) * r(i / n, t); return [p[0] + s[0] * c + u[0] * e, p[1] + s[1] * c + u[1] * e, p[2] + s[2] * c + u[2] * e]; });
  });
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; m.at(tone * (sides > 4 ? 0.94 + 0.12 * ((j + i) % 2) : 1)).quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]); }
  if (ends) for (let j = 0; j < sides; j++) { const k = (j + 1) % sides; m.at(tone).tri(pts[0], rings[0][j], rings[0][k]).tri(pts[n], rings[n][k], rings[n][j]); }
}

export const stone: Forms = {
  'frame-door': ring({ half: 3.3, high: 10.8, thick: 1.7, z: 1.3, back: 3, arch: true }),
  'frame-door-broken': ring({ half: 3.3, high: 10.8, thick: 1.7, z: 1.3, back: 3, arch: true, upTo: 0.36 }),
  'frame-window': ring({ half: 3.1, high: 5.4, thick: 1.35, z: 1, back: 1.4 }),
  'frame-window-broken': ring({ half: 3.1, high: 5.4, thick: 1.35, z: 1, back: 1.4, upTo: 0.4 }),
  door: door(3.3, 10.8), 'door-hall': door(7.6, 17, true),
  pane: { size: [6.2, 5.4, 0.1], stretch: 1.7, fine: (m) => m.plate(Array.from({ length: 16 }, (_, i): [number, number] => { const a = (i / 16) * 6.2832; return [3.2 * Math.cos(a), 2.7 + 2.8 * Math.sin(a)]; }), 0, 0, true), plain: (m) => m.plate(Array.from({ length: 8 }, (_, i): [number, number] => { const a = (i / 8) * 6.2832; return [3.2 * Math.cos(a), 2.7 + 2.8 * Math.sin(a)]; }), 0, 0, true) },
  /** What holds the glass: one twig, sung to branch over the whole window. */
  twig: { size: [6.2, 5.4, 0.35], stretch: 1.7, plain: 'bare', fine: (m) => { for (const [a, b, c, d, r] of TWIG) m.at(1.1).beam([a * 2.9, b * 5.1 + 0.1, 0.18], [c * 2.9, d * 5.1 + 0.1, 0.18], r * 1.5, 0.3, false); } },
  'chimney-grown': {
    size: [6, 10, 6], stretch: 2,
    fine: (m) => { const n = 18, rows = 15, p = (i: number, j: number): V => { const a = ((i % n) / n) * 6.2832, y = -3 + (13 * Math.min(j, rows)) / rows, r = j > rows ? 1 : 1.75 + 1.2 * Math.max(0, 1 - (y + 3) / 7) ** 1.5 + 0.26 * water(i * 0.7 + (i % n === 0 ? 0 : 0), y * 1.1) * (i % n ? 1 : 1) + (j === rows ? 0.25 : 0); return [r * Math.cos(a), y + (j === rows ? 0.3 * Math.sin(a * 2) : 0) - (j > rows ? 1.4 : 0), r * Math.sin(a)]; }; for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) m.at(j === rows ? 0.4 : [0.86, 1.05, 1.1, 0.95][j % 4]).quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1)); for (let i = 0; i < n; i++) m.at(0.3).tri([0, 8.3, 0], p(i + 1, rows + 1), p(i, rows + 1)); }, // soot down the flue, or one looks through it from above
    plain: (m) => m.lathe([[2.9, -3], [1.9, 2.5], [1.8, 10], [1, 10], [0, 8.6]], 8, [0.96, 1, 0.9, 0.4]),
  },
  /** One slab, all over leaves and vines in front and smooth behind. */
  waygate: slab(), 'waygate-locked': slab([KEY, SECOND]), 'waygate-dead': slab([]),
  'waygate-cut': { size: [GATE.w, GATE.h, GATE.d], stretch: 1.4, fine: (m) => cutSlab(m, true), plain: (m) => cutSlab(m, false) },
  /** What shows in the hole: a dull shimmer that faintly gives back whatever stands before it. */
  'waygate-shimmer': { size: [CUT.half * 2, CUT.high, 0.2], stretch: 1.4, fine: (m) => m.lined((l) => l.plate(cutEdge(16), 0, 0), 1), plain: (m) => m.lined((l) => l.plate(cutEdge(6), 0, 0), 1) },
  'waygate-half': { size: [CUT.half, GATE.d, CUT.high + 0.4], stretch: 1.4, fine: (m) => fallenHalf(m, true), plain: (m) => fallenHalf(m, false) },
  'briar-wall': { size: [8, 1.7, 1.8], stretch: 1.35, fine: (m) => briar(m, true), plain: (m) => briar(m, false) },
  /** A Portal Stone: a weathered column covered with small cut signs. */
  'wild-portal-stone': {
    size: [3, 18, 3], stretch: 1.3,
    fine: (m) => {
      const r = (y: number) => 1.5 - 0.015 * y;
      m.at(0.98).lathe([[0, -1], [1.5, -1], [1.44, 4], [1.38, 9], [1.3, 14], [1.22, 17.4], [0.95, 18], [0, 18.1]], 20, [0.9, 0.94, 1, 1.03, 0.98, 1.05, 1.1]);
      for (let j = 0; j < 17; j++) for (let i = 0; i < 9; i++) { // cut signs: strokes, hooks and rings, each its own
        const a = ((i + (j % 2) / 2) / 9) * 6.2832, y = 0.7 + j, on = (u: number, v: number): V => { const t = a + u / 1.4, k = r(y + v) + 0.05; return [k * Math.cos(t), y + v, k * Math.sin(t)]; };
        const pts = Array.from({ length: 5 }, (_, k): [number, number] => [0.3 * (chance(i * 7 + k, j) - 0.5) * 2, 0.33 * (chance(j * 5 + k, i + 9) - 0.5) * 2]);
        for (let k = 1; k < 5; k++) { const [u, v] = pts[k - 1], [p, q] = pts[k], l = Math.hypot(p - u, q - v) || 1, ox = (-(q - v) / l) * 0.06, oy = ((p - u) / l) * 0.06; m.at(0.45).quad(on(u + ox, v + oy), on(p + ox, q + oy), on(p - ox, q - oy), on(u - ox, v - oy)); }
      }
    },
    plain: (m) => m.at(0.94).lathe([[1.5, -1], [1.3, 14], [1.1, 18], [0, 18.1]], 9, [0.92, 0.94, 1.05]),
  },
};
