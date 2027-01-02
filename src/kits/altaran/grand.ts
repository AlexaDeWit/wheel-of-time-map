// The palaces' own parts: domes like turnips and pears, spires with balconies, columned walks, the white stairs.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { arch, band, lace, thin, type P } from './curves';

const TAU = Math.PI * 2;
/** A turnip stood on its leaves: squat and broad over a narrow neck, then all at once a long thin root. */
const TURNIP: P[] = [[10.8, 0], [14.6, 1], [17.8, 3.4], [19.6, 7], [20, 10.6], [19.2, 14.4], [17, 17.8], [13.8, 20.6], [10.4, 23], [7.5, 25.2], [5.3, 27.4], [3.8, 29.8], [2.7, 32.6], [1.9, 35.8], [1.2, 39], [0.7, 42]];
/** A pear: heavy below, drawn in to a waist, with a round head of its own under the stalk. */
const PEAR: P[] = [[10.4, 0], [14.2, 1.2], [16.8, 3.8], [17.8, 7.4], [17.3, 11.2], [15.4, 15], [12.6, 18.6], [10, 22], [8.6, 25.2], [8.4, 28], [8.3, 31], [7.2, 34], [5, 36.8], [2.9, 39.6], [1.5, 44], [0.7, 50]];
const KNOB: P[] = [[0.7, 0], [1.3, 0.5], [1.3, 1.2], [0.5, 1.9], [0.35, 3.4], [0, 4.6]];
const topped = (line: readonly P[]): P[] => { const [, y] = line[line.length - 1]; return [...line, ...KNOB.slice(1).map(([r, h]): P => [r, y + h])]; };
const COARSE = [0, 2, 4, 6, 9, 12, 15], FINE = 36, FEW = 12;
/** Between two corners of a profile. */
const along = (line: readonly P[], t: number): P => { const i = Math.min(line.length - 2, Math.floor(t)), f = t - i, [a, b] = [line[i], line[i + 1]]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };

/** A dome and, apart, the coloured rings round it. Both give way to their plain forms at one distance, or a ring would sink into the dome: see `keep`. */
const KEEP = 1.3;
const dome = (line: readonly P[], w: number): Form => {
  const whole = topped(line), h = whole[whole.length - 1][1];
  return {
    size: [w, h, w], stretch: 2.6, keep: KEEP,
    fine: (m) => m.at(1).lathe(whole, FINE, whole.slice(1).map((_, k) => 0.97 + 0.05 * Math.sin(k * 1.9))),
    plain: (m) => m.at(1).lathe([...thin(line, COARSE), [0, h]], FEW),
  };
};
const rings = (line: readonly P[], w: number, where: readonly P[]): Form => {
  const h = topped(line).at(-1)![1], ring = (m: Model, a: number, b: number, sides: number, out: number) => {
    const n = sides === FEW ? 1 : 3, pts: P[] = [];
    for (let i = 0; i <= n; i++) { const [r, y] = along(line, a + ((b - a) * i) / n); pts.push([r + out, y]); }
    const [ra, ya] = along(line, a), [rb, yb] = along(line, b);
    return m.lathe([[ra - 0.3, ya], ...pts, [rb - 0.3, yb]], sides, [0.75, ...pts.slice(1).map((_, i) => 1 + 0.06 * (i % 2)), 1.05]);
  };
  return {
    size: [w, h, w], stretch: 2.6, keep: KEEP,
    fine: (m) => { for (const [a, b] of where) ring(m.at(1), a, b, FINE, 0.28); },
    plain: (m) => { for (const [a, b] of where) { const [r, y] = along(line, a), [s, z] = along(line, b); m.at(1).lathe([[r - 0.3, y], [(r + s) / 2 + 0.6, (y + z) / 2], [s - 0.3, z]], FEW); } },
  };
};
/** What is left of a dome that came down: part of its shell, standing in the heap. */
export const shard = (line: readonly P[], w: number): Form => {
  const shell = (m: Model, sides: number, from: number, to: number, step: number) => {
    const at = (k: number, i: number, r = 0): V => { const a = (i / sides) * TAU, [x, y] = line[k]; return [(x - r) * Math.cos(a), y, (x - r) * Math.sin(a)]; };
    for (let i = from; i < to; i++) { const high = Math.round((3 + 6 * Math.sin(((i - from + 0.5) / (to - from)) * Math.PI) + 2 * chance(Math.floor((i / sides) * 17), 3)) / step) * step; for (let k = 0; k < high; k += step) m.at(0.95).quad(at(k, i), at(k + step, i), at(k + step, i + 1), at(k, i + 1)).at(0.6).quad(at(k, i + 1, 1.2), at(k + step, i + 1, 1.2), at(k + step, i, 1.2), at(k, i, 1.2)); m.at(1.05).quad(at(high, i), at(high, i, 1.2), at(high, i + 1, 1.2), at(high, i + 1)); }
  };
  return { size: [w, 30, w], stretch: 3.4, fine: (m) => shell(m, 30, 2, 20, 1), plain: (m) => shell(m, 12, 1, 8, 3) };
};

const SH = 100;
/** A slender tower. It tapers, and ends in a long point. */
const SPIRE: P[] = [[6.6, 0], [6.3, 3], [5.7, 4], [5.2, 38], [5.9, 39.5], [5.9, 41], [4.9, 42], [4.5, 66], [5.2, 67.4], [5.2, 69], [4.6, 70.4], [5, 73], [4.7, 76], [3.4, 81], [1.9, 87], [0.9, 93], [0.45, 97], [0, SH]];
const spire = (m: Model, sides: number, line: readonly P[]) => m.at(1).lathe(line, sides, line.slice(1).map((_, k) => 0.98 + 0.04 * (k % 2)));

/** One bay of a columned walk: a column, half an arch each way, a floor and a pierced rail. It stands 8 ft out from its wall. */
const BAY = 12, WALK = 8;
const walk = (m: Model, rich: boolean) => {
  const spring = 8.6, rise = 3.9, H = 15, front = WALK, back = WALK - 1.6, n = rich ? 6 : 2, outline = arch(BAY - 1.6, spring, rise, n).slice(1, n + 2);
  m.at(1.02).box(-BAY / 2, 0, 0, BAY / 2, 0.8, WALK + 0.3, 'k');
  for (const s of [-1, 1]) {
    const pts = [[BAY / 2 - 0.0, 0] as P, ...outline].slice(1).map(([x, y]): P => [s * (BAY / 2 - x), y]); // from the column up to the middle of the next arch
    const P3 = (p: P, z: number): V => [p[0], p[1], z];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = s > 0 ? [pts[i - 1], pts[i]] : [pts[i], pts[i - 1]];
      m.at(0.98).quad(P3(a, front), P3(b, front), [b[0], H - 0.9, front], [a[0], H - 0.9, front]).at(0.72).quad(P3(a, back), P3(b, back), P3(b, front), P3(a, front));
      if (rich) m.at(0.66).quad(P3(b, back), P3(a, back), [a[0], H - 0.9, back], [b[0], H - 0.9, back]);
    }
    const [a, b] = s > 0 ? [0, pts[0][0]] : [pts[0][0], 0];
    m.at(0.98).quad([a, spring, front], [b, spring, front], [b, H - 0.9, front], [a, H - 0.9, front]);
  }
  m.at(0.5).quad([-BAY / 2, 0.8, 0.06], [BAY / 2, 0.8, 0.06], [BAY / 2, H - 0.9, 0.06], [-BAY / 2, H - 0.9, 0.06]); // the shade under it
  m.at(0.45).quad([-BAY / 2, H - 0.9, 0], [BAY / 2, H - 0.9, 0], [BAY / 2, H - 0.9, back], [-BAY / 2, H - 0.9, back]).at(1.04).box(-BAY / 2, H - 0.9, 0, BAY / 2, H, WALK + 0.5, 'lrk');
  const mid = WALK - 0.8;
  if (!rich) { m.at(1).box(-0.62, 0.8, mid - 0.62, 0.62, spring, mid + 0.62, 'tb').at(0.84).lined((o) => o.quad([-BAY / 2, 0.8, mid], [BAY / 2, 0.8, mid], [BAY / 2, 3.8, mid], [-BAY / 2, 3.8, mid])); return; }
  m.at(1).lathe([[0.95, 0.8], [0.95, 1.3], [0.7, 1.6], [0.62, 2], [0.56, 7.1], [0.62, 7.3], [0.6, 7.5], [1.05, 8.3], [1.12, 8.6]], 10, [1, 1.06, 0.9, 1, 1, 0.85, 0.95, 1.05], 0, mid);
  for (const [a, b] of [[-BAY / 2, -0.6], [0.6, BAY / 2]] as const) { lace(m.at(1), (u, v, o) => [u, v, mid + o], [a, b], [0.9, 3.5], 1.3); m.at(1.06).box(a, 3.5, mid - 0.2, b, 3.8, mid + 0.25, 'lr'); }
};

export const grand: Forms = {
  dome: dome(TURNIP, 40), 'dome-rings': rings(TURNIP, 40, [[2.1, 2.9], [4.2, 5], [6.3, 7.2]]), 'dome-broken': shard(TURNIP, 40),
  'dome-pear': dome(PEAR, 35.6), 'dome-pear-rings': rings(PEAR, 35.6, [[2.5, 3.4], [5.2, 6.2], [9, 9.9]]), 'dome-pear-broken': shard(PEAR, 35.6),
  /** The round wall under a dome, with a light between each pair of ribs. */
  'cupola-drum': {
    size: [36, 12, 36], stretch: 2.6,
    fine: (m) => {
      m.at(0.98).lathe([[17.4, 0], [17.4, 1], [16.6, 1.4], [16.6, 10.4], [17.6, 11], [18, 11.4], [18, 12], [0, 12]], 32, [1, 1.05, 1, 0.9, 0.95, 1.06, 0.9]);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, o: number): V => [(16.6 + o) * c + u * s, y, (16.6 + o) * s - u * c], p = arch(2.6, 4.2, 2, 3); for (let i = 1; i < p.length - 1; i++) m.at(0.24).tri(at(p[0][0], p[0][1] + 2.4, 0.16), at(p[i][0], p[i][1] + 2.4, 0.16), at(p[i + 1][0], p[i + 1][1] + 2.4, 0.16)); }
    },
    plain: (m) => m.at(0.95).lathe([[17.2, 0], [16.9, 11], [18, 11.4], [18, 12], [0, 12]], 12, [0.88, 0.95, 1, 0.92]),
  },
  spire: { size: [13.2, SH, 13.2], stretch: [1.6, 2, 1.6], keep: 0.9, fine: (m) => { spire(m, 16, SPIRE); for (const y of [12, 24, 50, 60]) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + Math.PI / 16 + (y % 24 ? Math.PI / 8 : 0), c = Math.cos(a), s = Math.sin(a), r = (y < 40 ? 5.72 - (y / 38) * 0.5 : 4.95 - ((y - 42) / 24) * 0.4) + 0.05, at = (u: number, v: number): V => [r * c + u * s, v, r * s - u * c]; m.at(0.25).quad(at(-0.55, y), at(0.55, y), at(0.55, y + 3.6), at(-0.55, y + 3.6)).tri(at(-0.55, y + 3.6), at(0.55, y + 3.6), at(0, y + 4.8)); } }, plain: (m) => spire(m, 8, thin(SPIRE, [0, 3, 5, 7, 11, 17])) },
  /** Tiled rings round a spire, two below its walks and one on its head. */
  'spire-rings': {
    size: [13.2, SH, 13.2], stretch: [1.6, 2, 1.6], keep: 0.9,
    fine: (m) => { for (const [a, b, r, s] of RINGS) m.at(1).lathe([[r - 0.3, a], [r, a], [(r + s) / 2, (a + b) / 2], [s, b], [s - 0.3, b]], 16, [0.7, 1, 1.07, 1.05]); },
    plain: (m) => { for (const [a, b, r, s] of RINGS) m.at(1).lathe([[r + 0.3, a], [s + 0.3, b]], 8); },
  },
  'spire-broken': { size: [13.2, 46, 13.2], stretch: [1.6, 2, 1.6], fine: (m) => stump(m, 16, 6), plain: (m) => stump(m, 8, 1) },
  /** A balcony that goes all the way round a spire. y = 0 is the foot of its corbels. */
  ring: {
    size: [17, 7.5, 17], stretch: [1.5, 1.4, 1.5], keep: 0.8,
    fine: (m) => { m.at(1).lathe([[4.8, 0], [6, 1.4], [8.2, 3], [8.5, 3], [8.5, 3.6], [4.6, 3.6]], 16, [0.82, 0.88, 0.8, 1.05, 1]); lace(m.at(1), (u, v, o) => { const a = -u / 8.2; return [(8.2 + o) * Math.cos(a), v, (8.2 + o) * Math.sin(a)]; }, [0, TAU * 8.2], [3.7, 7.1], 1.47); m.at(1.06).lathe([[8.1, 7.1], [8.5, 7.1], [8.5, 7.5], [8.1, 7.5]], 16); },
    plain: (m) => m.at(1).lathe([[4.8, 0], [8.4, 3], [8.4, 3.6], [8.3, 7.5], [7.9, 7.5], [7.9, 3.6], [4.6, 3.6]], 8, [0.84, 1.05, 0.9, 1.05, 0.7, 0.9]),
  },
  arcade: { size: [BAY, 15, WALK + 0.5], stretch: [1.3, 1.3, 1.2], keep: 0.5, fine: (m) => walk(m, true), plain: (m) => walk(m, false) },
  'arcade-broken': {
    size: [BAY, 15, WALK + 0.5], stretch: [1.3, 1.3, 1.2],
    fine: (m) => { m.at(1).box(-BAY / 2, 0, 0, BAY / 2, 0.8, WALK + 0.3, 'lrk').lathe([[0.95, 0.8], [0.95, 1.3], [0.7, 1.6], [0.6, 2], [0.56, 6.2], [0.2, 7.4], [0, 7.2]], 10, [1, 1.06, 0.9, 1, 0.9, 1.05], 0, WALK - 0.8).beam([-4.8, 1.3, 5.2], [-1.6, 1.6, 2.6], 1.1).beam([2, 1.2, 3], [5, 1.3, 4.6], 1).at(1.05).beam([2.4, 1.1, 6.6], [3.6, 1.2, 7], 1.2, 1.4); },
    plain: (m) => m.at(1).box(-BAY / 2, 0, 0, BAY / 2, 0.8, WALK + 0.3, 'lrk').box(-0.6, 0.8, WALK - 1.4, 0.6, 7, WALK - 0.2, 'b').beam([-4.8, 1.3, 5.2], [-1.6, 1.6, 2.6], 1.1).beam([2, 1.2, 3], [5, 1.3, 4.6], 1),
  },
  /** A tall column, fluted from its foot to its cap. */
  column: {
    size: [4, 24, 4], stretch: [1.6, 1.6, 1.6],
    fine: (m) => {
      const n = 24, r = (i: number, k: number) => (i % 2 ? 0.91 : 1) * k, at = (i: number, k: number, y: number): V => { const a = ((i % n) / n) * TAU; return [r(i, k) * Math.cos(a), y, r(i, k) * Math.sin(a)]; };
      m.at(1).box(-2, -1, -2, 2, 0.9, 2, 'b').lathe([[1.9, 0.9], [1.95, 1.3], [1.6, 1.8], [1.45, 2]], 16, [1, 1.06, 0.85]);
      for (let i = 0; i < n; i++) for (const [y, z, k, l] of [[2, 9, 1.46, 1.42], [9, 21, 1.42, 1.24]]) m.at(i % 2 ? 1.02 : 0.9).quad(at(i + 1, k, y), at(i, k, y), at(i, l, z), at(i + 1, l, z));
      m.lathe([[1.28, 21], [1.4, 21.2], [1.3, 21.5], [1.9, 23]], 16, [1.05, 0.9, 0.98]).at(1.04).box(-2, 23, -2, 2, 24, 2);
    },
    plain: (m) => m.at(0.97).lathe([[1.5, 0.9], [1.26, 21.4], [1.9, 23]], 9).at(1).box(-2, -1, -2, 2, 0.9, 2, 'b').box(-2, 23, -2, 2, 24, 2),
  },
  'column-broken': {
    size: [4, 12, 4], stretch: [1.6, 3.2, 1.6],
    fine: (m) => m.at(1).box(-2, -1, -2, 2, 0.9, 2, 'b').lathe([[1.9, 0.9], [1.95, 1.3], [1.45, 2], [1.42, 9.6], [0.7, 12], [0, 11.2]], 16, [1, 1, 0.97, 0.9, 1.06]),
    plain: (m) => m.at(0.97).box(-2, -1, -2, 2, 0.9, 2, 'b').lathe([[1.5, 0.9], [1.42, 9.6], [0, 11.8]], 8),
  },
  /** A wide flight of steps down to the street, between two low blocks. Its top meets the wall at z = 0. */
  flight: {
    size: [30, 10, 20], stretch: [2.2, 1.5, 1.5],
    fine: (m) => { const n = 16; for (let i = 0; i < n; i++) { const y = ((i + 1) * 10) / n, z = 20 - (i * 17) / n, back = i === n - 1 ? 0 : z - 17 / n; m.at(0.86).quad([-14, y - 10 / n - (i ? 0 : 1), z], [14, y - 10 / n - (i ? 0 : 1), z], [14, y, z], [-14, y, z]).at(1.06).quad([-14, y, z + 0.06], [14, y, z + 0.06], [14, y, back], [-14, y, back]).at(0.92).quad([14, -1, z], [14, -1, back], [14, y, back], [14, y, z]).quad([-14, -1, back], [-14, -1, z], [-14, y, z], [-14, y, back]); } for (const s of [-1, 1]) m.at(0.98).box(s > 0 ? 14 : -15, -1, 0, s > 0 ? 15 : -14, 10, 4, 'bk').box(s > 0 ? 14 : -15, -1, 4, s > 0 ? 15 : -14, 5.4, 12, 'bk').box(s > 0 ? 14 : -15, -1, 12, s > 0 ? 15 : -14, 1.6, 20, 'bk'); },
    plain: (m) => { m.at(0.97).quad([-14, 0, 20], [14, 0, 20], [14, 10, 3], [-14, 10, 3]).quad([-14, 10, 3], [14, 10, 3], [14, 10, 0], [-14, 10, 0]).quad([14, 0, 20], [14, 0, 3], [14, 10, 3], [14, 0, 20]).quad([-14, 0, 3], [-14, 0, 20], [-14, 10, 3], [-14, 0, 3]); for (const s of [-1, 1]) m.at(0.98).box(s > 0 ? 14 : -15, -1, 0, s > 0 ? 15 : -14, 10, 4, 'bk').box(s > 0 ? 14 : -15, -1, 4, s > 0 ? 15 : -14, 5.4, 12, 'bk').box(s > 0 ? 14 : -15, -1, 12, s > 0 ? 15 : -14, 1.6, 20, 'bk'); },
  },
  /** Great double doors covered with beaten gold and worked all over in coils. */
  'gold-door': {
    size: [14, 22, 0.8], stretch: 1.35, keep: 0.4,
    fine: (m) => { const w = 14, s = 13, r = 9; m.at(0.86).plate(arch(w, s, r, 8), 0, 0.3); const half = (y: number) => Math.max(0, (y < s ? 6.6 : 6.6 * Math.sqrt(Math.max(0, 1 - ((y - s) / (r + 0.4)) ** 2)) * 0.97)), flat = (u: number, v: number, o: number): V => [u, v, 0.42 + o]; lace(m.at(1.14), flat, [-6.6, 6.6], [7.6, 21], 1.66, half, 0.3); lace(m, flat, [-6.6, 0.9], [0.5, 7.5], 1.66, half, 0.3); for (const u of [0.96, 5.14]) m.slab(u - 0.1, 0, 0.3, u + 0.1, 7.5, 0.46); m.slab(0.86, 7.3, 0.3, 5.24, 7.5, 0.46); /* the little door that is used every day */ m.at(0.45).box(-0.1, 0, 0.3, 0.1, 21, 0.36, 'kb').at(1.2); for (const x of [-1, 1]) m.lathe([[0, 9.6], [0.35, 10], [0, 10.4]], 6, undefined, x, 0.75); },
    plain: (m) => m.at(1).plate(arch(14, 13, 9, 4), 0, 0.5).at(0.5).quad([-0.1, 0, 0.55], [0.1, 0, 0.55], [0.1, 21, 0.55], [-0.1, 21, 0.55]),
  },
  /** The deep moulded frame of a great door or a gate, open in the middle. */
  portal: {
    size: [20, 26, 2.4], stretch: 1.5,
    fine: (m) => { const steps = [[14, 9, 0.9], [15.6, 10, 1.5], [17.4, 11, 2], [20, 13, 2.4]]; for (let i = 0; i < 3; i++) { const [a, b] = [steps[i], steps[i + 1]]; band(m.at(0.94 + 0.05 * i), arch(a[0], 13, a[1], 8), arch(b[0], 13, b[1], 8), 0, steps[i + 1][2]); } },
    plain: (m) => band(m.at(0.96), arch(14, 13, 9, 3), arch(20, 13, 13, 3), 0, 2.2),
  },
  /** Three pointed windows side by side, the middle one tallest. */
  triple: {
    size: [13, 12.6, 0.8], stretch: 1.4,
    fine: (m) => { for (const [x, h] of [[-4, 7], [4, 7], [0, 8.6]]) { const p = (w: number, r: number, n = 5) => arch(w, h, r, n).map(([a, b]): P => [a + x, b + 0.5]); m.at(0.2).plate(p(2.9, 2.5), 0.05, 0.05); band(m.at(1.03), p(2.9, 2.5), p(3.9, 3.2), 0, 0.55); for (const y of [2.6, 5]) m.at(0.5).slab(x - 1.45, y, 0.05, x + 1.45, y + 0.12, 0.16); m.slab(x - 0.06, 0.5, 0.05, x + 0.06, h + 1, 0.16); } m.at(1.06).slab(-6.5, 0, 0, 6.5, 0.5, 0.8); },
    plain: (m) => { for (const [x, h] of [[-4, 7], [4, 7], [0, 8.6]]) { const p = (w: number, r: number) => arch(w, h, r, 1).map(([a, b]): P => [a + x, b + 0.5]); m.at(1).plate(p(3.9, 3.2), 0.3, 0.3).at(0.26).plate(p(2.9, 2.5), 0.4, 0.4); } m.at(1).slab(-6.5, 0, 0, 6.5, 0.5, 0.7); },
  },
  'triple-broken': { size: [13, 12.6, 0.8], stretch: 1.5, fine: (m) => three(m, 5), plain: (m) => three(m, 1) },
  /** A bay of a high garden wall, stepped along its top. It stands by itself. */
  'garden-wall': {
    size: [10, 14, 2], stretch: [1.4, 1.4, 1.3],
    fine: (m) => { m.at(0.97).box(-5, -1, -0.8, 5, 12, 0.8, 'b').at(1.05).box(-5, 12, -1, 5, 12.5, 1); for (let i = 0; i < 4; i++) { const x = -3.75 + i * 2.5; m.at(1).box(x - 0.85, 12.5, -0.6, x + 0.85, 13.3, 0.6, 'b').box(x - 0.45, 13.3, -0.6, x + 0.45, 14, 0.6, 'b'); } for (const s of [-1, 1]) m.at(0.92).box(-5, -1, s > 0 ? 0.8 : -1, 5, 1.4, s > 0 ? 1 : -0.8, s > 0 ? 'kb' : 'fb'); },
    plain: (m) => { m.at(0.97).box(-5, -1, -0.85, 5, 12.5, 0.85, 'b'); for (let i = 0; i < 4; i++) { const x = -3.75 + i * 2.5; m.at(1).box(x - 0.75, 12.5, -0.6, x + 0.75, 13.8, 0.6, 'b'); } },
  },
  /** A robed woman with one arm raised to point far off, a little over twice a grown man's height. */
  statue: {
    size: [6, 13, 6], stretch: 2.2,
    fine: (m) => {
      const n = 14, folds = (y: number, r: number, i: number) => r * (1 + (y < 7 ? 0.09 * Math.sin(i * 2.7) * (1 - y / 8) : 0)), line: P[] = [[2, 0], [1.75, 1], [1.5, 3], [1.35, 5], [1.25, 6.6], [0.95, 7.4], [1.2, 8.6], [1.3, 9.5], [0.9, 10.2], [0.4, 10.5], [0.4, 10.9]];
      const at = (k: number, i: number): V => { const a = ((i % n) / n) * TAU, [r, y] = line[k]; return [folds(y, r, i % n) * Math.cos(a) * 1.08, y, folds(y, r, i % n) * Math.sin(a) * 0.85]; };
      for (let k = 1; k < line.length; k++) for (let i = 0; i < n; i++) m.at(0.94 + 0.1 * ((i * 5) % 3) / 2).quad(at(k - 1, i + 1), at(k - 1, i), at(k, i), at(k, i + 1));
      m.at(1.02).lathe([[0, 10.6], [0.45, 10.9], [0.68, 11.6], [0.6, 12.4], [0.3, 12.9], [0, 13]], 10).at(0.85).lathe([[0.3, 10.3], [0.75, 11], [0.78, 12], [0.4, 12.95]], 8, undefined, 0, -0.18);
      m.at(1).beam([1, 9.6, 0], [1.5, 10.6, 1.4], 0.62, 0.62).beam([1.5, 10.6, 1.4], [1.7, 11.8, 2.9], 0.45, 0.45).beam([-1.1, 9.6, 0], [-1.5, 7.6, 0.4], 0.6, 0.6).beam([-1.5, 7.6, 0.4], [-0.5, 6.9, 1.1], 0.45, 0.45);
      for (let i = 0; i < 4; i++) m.at(0.9 + 0.05 * i).beam([-0.9 + i * 0.35, 9.4, 0.95], [0.9 - i * 0.2, 5.6 - i * 0.4, 1.15], 0.14, 0.22); // the fall of her robe
    },
    plain: (m) => m.at(0.98).lathe([[1.95, 0], [1.4, 4], [1, 7.4], [1.2, 9.3], [0.4, 10.5], [0.68, 11.6], [0, 13]], 7).beam([1, 9.6, 0], [1.7, 11.8, 2.9], 0.5),
  },
  /** A square pedestal, moulded at its foot and head. */
  pedestal: {
    size: [8, 14, 8], stretch: [2, 3.5, 2],
    fine: (m) => { for (const [y, z, r, t] of [[-1, 1, 4, 1], [1, 1.8, 3.6, 1.05], [1.8, 12, 3, 0.96], [12, 12.6, 3.3, 1.05], [12.6, 13.3, 3.6, 1], [13.3, 14, 3.2, 1.06]]) m.at(t).box(-r, y, -r, r, z, r, 'b'); for (let q = 0; q < 4; q++) { const c = Math.round(Math.cos((q * TAU) / 4)), s = Math.round(Math.sin((q * TAU) / 4)), at = (u: number, y: number): V => [3.03 * c + u * s, y, 3.03 * s - u * c]; m.at(0.86).quad(at(-2.1, 3.4), at(2.1, 3.4), at(2.1, 10.6), at(-2.1, 10.6)).at(0.98).quad(at(-1.8, 3.8), at(1.8, 3.8), at(1.8, 10.2), at(-1.8, 10.2)); } },
    plain: (m) => { for (const [y, z, r] of [[-1, 1.6, 3.9], [1.6, 12.2, 3], [12.2, 14, 3.5]]) m.at(0.98).box(-r, y, -r, r, z, r, 'b'); },
  },
  /** An eight-sided basin with a broad rim. Its water is apart. */
  basin: {
    size: [30, 3, 30], stretch: 1.8,
    fine: (m) => m.at(1).lathe([[14.4, -1], [14.4, 0.5], [13.8, 0.8], [13.8, 2.1], [15, 2.5], [15, 3], [12.9, 3], [12.9, 0.6], [0, 0.6]], 8, [1, 1.05, 0.95, 0.85, 1.05, 1.08, 0.6, 0.6]),
    plain: (m) => m.at(1).lathe([[14.2, -1], [14.6, 3], [12.9, 3], [12.9, 0.6], [0, 0.6]], 8, [0.96, 1.08, 0.6, 0.6]),
  },
  water: { size: [25.8, 0.2, 25.8], stretch: [3, 2, 3], fine: (m) => pool(m, 3), plain: (m) => pool(m, 1) },
  /** A long flag on a pole at its left. It hangs in the plane of x. */
  flag: {
    size: [14, 24, 0.8], stretch: 1.6,
    fine: (m) => { const n = 12, at = (i: number, v: number): V => { const t = i / n; return [-6.9 + 13.8 * t, 15 + v * 7.4 - 1.5 * t * t, 0.38 * Math.sin(t * 9) * t]; }; for (let i = 0; i < n; i++) { const a = at(i, 0), b = at(i + 1, 0), c = at(i + 1, 1), d = at(i, 1); m.at(0.97 + 0.07 * Math.cos(i * 0.75 * 1.6)).quad(a, b, c, d).quad(b, a, d, c); } },
    plain: (m) => { const q: V[] = [[-6.9, 15, 0], [6.9, 13.5, 0], [6.9, 20.9, 0], [-6.9, 22.4, 0]]; m.at(0.97).quad(q[0], q[1], q[2], q[3]).quad(q[2], q[1], q[0], q[3]); },
  },
  pole: { size: [0.6, 24, 0.6], stretch: [1.6, 1.6, 1.6], fine: (m) => m.at(0.95).lathe([[0.22, -1], [0.14, 23], [0.3, 23.2], [0.3, 23.6], [0, 24]], 6), plain: (m) => m.at(0.95).lathe([[0.22, -1], [0.14, 23.4], [0, 24]], 4) },
};
const RINGS = [[28, 31, 5.5, 5.45], [56, 59, 4.85, 4.8], [77.6, 80.4, 4.5, 3.8]] as const;
function pool(m: Model, n: number) { const at = (r: number, i: number): V => { const a = (i / 8) * TAU; return [r * Math.cos(a), 0.2, r * Math.sin(a)]; }; for (let k = 0; k < n; k++) for (let i = 0; i < 8; i++) { const a = (12.9 * k) / n, b = (12.9 * (k + 1)) / n; m.at(1 + 0.09 * (k % 2)).quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)); } }
function stump(m: Model, sides: number, rows: number) {
  const r = (y: number) => 5.9 - y * 0.016, top = (i: number) => 38 + 6 * Math.sin((i / sides) * TAU + 1) + (sides > 8 ? 2.4 * (chance(i % sides, 5) - 0.5) : 0), at = (i: number, y: number, o = 0): V => { const a = ((i % sides) / sides) * TAU; return [(r(y) - o) * Math.cos(a), y, (r(y) - o) * Math.sin(a)]; };
  m.at(1).lathe([[6.6, -1], [6.3, 3], [5.9, 4]], sides);
  for (let i = 0; i < sides; i++) for (let k = 0; k < rows; k++) { const y = (j: number, c: number) => 4 + ((top(c) - 4) * j) / rows; m.at(0.94 + 0.06 * (k % 2)).quad(at(i + 1, y(k, i + 1)), at(i, y(k, i)), at(i, y(k + 1, i)), at(i + 1, y(k + 1, i + 1))); if (k === rows - 1) m.at(1.05).quad(at(i + 1, top(i + 1)), at(i, top(i)), at(i, top(i), 1.3), at(i + 1, top(i + 1), 1.3)).at(0.55).quad(at(i, 4, 1.3), at(i + 1, 4, 1.3), at(i + 1, top(i + 1), 1.3), at(i, top(i), 1.3)); }
}
function three(m: Model, n: number) { for (const [x, h] of [[-4, 7], [4, 7], [0, 8.6]]) { const p = (w: number, r: number): P[] => arch(w, h, r, n).map(([a, b]) => [a + x, b + 0.5]); band(m.at(0.22).plate(p(2.9, 2.5), 0.05, 0.05).at(1), p(2.9, 2.5), p(3.9, 3.2), 0, 0.45); } }
