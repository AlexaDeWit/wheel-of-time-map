// The city's greatest works: its square gates, the Topless Towers and the scaffolds round them.
// From the books: square spires with huge square-arched buttresses, ending in jagged tops, wrapped in lashed poles.
import type { Forms } from '../format';
import { chance, type Model, type V } from '../model';
import { courses, faces, light, slab, steps, type Face } from './parts';

const SPIRE = { w: 60, h: 110 };
/** A length of a great square spire: corner piers, two ribs on each face, and lights between them in square steps. */
const spire = (rich: boolean) => (m: Model) => {
  const { w, h } = SPIRE, r = w / 2;
  m.at(0.9).box(-r, -1, -r, r, h, r, 'b');
  for (const [at] of faces(w, w)) {
    if (rich) courses(m, w - 12, h - 8, 13, 4, 0.5, 0, at);
    for (const [a, b, o] of [[-r - 1.6, -r + 6, 1.6], [r - 6, r + 1.6, 1.6], [-9.5, -6, 1], [6, 9.5, 1]]) {
      if (!rich) { m.at(1); slab(m, at, a, -1, b, h - 6, 0, o, false); continue; }
      for (let k = 0; k < 6; k++) { m.at(0.97 + 0.07 * (k % 2)); slab(m, at, a, (k * (h - 6)) / 6 + 0.25, b, ((k + 1) * (h - 6)) / 6 - 0.25, 0, o, false); }
    }
    for (const x of [-16.5, 0, 16.5]) light(m, at, x, 30, x ? 5 : 6, 46, rich);
    if (rich) steps(m, at, r, h - 8, [[2, 1.8, 0.92], [2.6, 2.8, 1], [3.4, 4, 1.07]]);
  }
  if (!rich) m.at(1.03).box(-r - 3.6, h - 6, -r - 3.6, r + 3.6, h, r + 3.6);
};
/** The broken top: what burned, cracked and fell, and new courses laid into the gaps. */
const broken = (rich: boolean) => (m: Model) => {
  const r = 30, t = 5, n = rich ? 12 : 6, H = 34;
  faces(r * 2, r * 2).forEach(([at], f) => {
    const top = (i: number): number => { const k = (i * 12) / n; return k % 2 ? (top(i - 1) + top(i + 1)) / 2 + 6 * (chance(k, 66 + f) - 0.5) : k === 0 || k === 12 ? H * (0.35 + 0.55 * chance((f + (k === 12 ? [2, 3, 1, 0][f] : f)) % 7, 61)) : H * (0.18 + 0.8 * chance(k, 62 + f)); }, X = (i: number) => -r + (i * r * 2) / n;
    for (let i = 0; i < n; i++) {
      const a = X(i), b = X(i + 1), p = top(i), q = top(i + 1);
      m.at(0.86).quad(at(a, -1, 0), at(b, -1, 0), at(b, q, 0), at(a, p, 0)).at(0.55).quad(at(b, -1, -t), at(a, -1, -t), at(a, p, -t), at(b, q, -t)).at(0.7).quad(at(a, p, 0), at(b, q, 0), at(b, q, -t), at(a, p, -t));
      if (rich) for (let j = 0; j < 6; j++) { const y = j * 4.4, e = y + 4; if (e > Math.min(p, q)) break; m.at(0.84 + 0.2 * chance(i * 3 + j, f + 71)); slab(m, at, a + 0.2, y, b - 0.2, e, 0, 0.5); }
    }
  });
};
/** Poles lashed upright and across, with plank walks and ladders. */
const scaffold = (rich: boolean) => (m: Model) => {
  const W = 24, H = 26, D = 7, lay = (a: V, b: V, t: number) => m.beam(a, b, t, t, false);
  for (const x of [-9, -3, 3, 9]) for (const z of [0.6, D - 0.6]) { m.at(rich ? 0.9 + 0.25 * chance(x + 20, z) : 1); lay([x, 0, z], [x + (rich ? 0.5 * (chance(x, z) - 0.5) : 0), H, z], rich ? 0.5 : 0.7); }
  for (const y of [8, 17, 25.6]) {
    if (!rich) { m.at(1.05).box(-W / 2, y, 0.5, W / 2, y + 0.4, D - 0.4, 'lr'); continue; }
    for (const z of [0.6, D - 0.6]) { m.at(0.85); lay([-W / 2, y - 0.3, z], [W / 2, y - 0.3, z], 0.42); }
    m.at(0.95); lay([-W / 2, y + 3, D - 0.5], [W / 2, y + 3.2, D - 0.5], 0.3);
    for (let i = 0; i < 5; i++) m.at(1.05 + 0.25 * chance(i, y)).box(-W / 2, y, 0.9 + i * 1.08, W / 2, y + 0.16, 1.85 + i * 1.08, 'lr');
    for (const x of [-9, -3, 3, 9]) { m.at(0.8); lay([x, y - 0.3, 0], [x, y - 0.3, D], 0.36); for (const z of [0.6, D - 0.6]) m.at(0.5).box(x - 0.38, y - 0.75, z - 0.38, x + 0.38, y + 0.05, z + 0.38, 'tb'); }
  }
  if (!rich) return;
  m.at(0.9); lay([-9, 0, D - 0.3], [-3, 8, D - 0.3], 0.34); lay([9, 8.5, D - 0.3], [3, 17, D - 0.3], 0.34); lay([-9, 25, D - 0.3], [-3, 17, D - 0.3], 0.34);
  for (const [x, y] of [[0.6, 0], [-1.4, 8.3], [5.6, 17.2]]) { for (const s of [0, 1.5]) { m.at(1.1); lay([x + s, y, 2], [x + s, y + 8.8, 4.2], 0.2); } for (let k = 1; k < 8; k++) lay([x, y + k * 1.08, 2 + k * 0.27], [x + 1.5, y + k * 1.08, 2 + k * 0.27], 0.14); }
};

export const great: Forms = {
  /** A square arch through a wall 24 ft thick. Nothing fills it. */
  'square-arch': {
    size: [30, 32, 26], stretch: 1.5,
    fine: (m) => {
      for (const s of [-1, 1]) { const a = s < 0 ? -15 : 8; m.at(0.94).box(a, -1, -12, a + 7, 24, 12, 'tb'); }
      m.at(0.94).box(-15, 24, -12, 15, 28, 12).at(0.92).box(-15, 28, -12, 15, 31, 12, 'tb').at(1.08).box(-15, 31, -12.6, 15, 32, 12.6, 'lr');
      for (const s of [1, -1]) {
        const at = (x: number, y: number, z: number): V => [s * x, y, s * (12 + z)], p = (x: number): ((a: number, y: number, z: number) => V) => (a, y, z) => at(a + x, y, z);
        for (const x of [-12.5, 12.5]) courses(m, 5, 24, 10, 2, 0.3, 0, p(x)); courses(m, 30, 6, 3, 8, 0.3, 0, (x, y, z) => at(x, y + 25, z));
        for (const k of [0, 1, 2]) { const e = k * 1.1, z = 0.5 + k * 0.45; m.at(1 + 0.04 * k); slab(m, at, -9 - e, 0, -7.9 - e, 24 + e, 0, z); slab(m, at, 7.9 + e, 0, 9 + e, 24 + e, 0, z); slab(m, at, -9 - e, 24 + e, 9 + e, 25.1 + e, 0, z + 0.1); }
      }
    },
    plain: (m) => { for (const s of [-1, 1]) { const a = s < 0 ? -15 : 8; m.at(0.96).box(a, -1, -12.3, a + 7, 24, 12.3, 'tb'); } m.at(0.97).box(-15, 24, -12.3, 15, 31, 12.3, 't').at(1.06).box(-15, 31, -12.6, 15, 32, 12.6, 'lr'); for (const s of [-1, 1]) m.at(1.05).box(-11.2, 24, s > 0 ? 12.3 : -13.4, 11.2, 27.3, s > 0 ? 13.4 : -12.3, s > 0 ? 'k' : 'f'); },
  },
  'spire-tier': { size: [SPIRE.w, SPIRE.h, SPIRE.w], stretch: [1.7, 1.5, 1.7], fine: spire(true), plain: spire(false) },
  'broken-crown': { size: [60, 34, 60], stretch: [2, 2, 2], fine: broken(true), plain: broken(false) },
  /** A buttress for such a spire, with square arches through it. z = 0 is the spire's wall. */
  buttress: {
    size: [12, 110, 34], stretch: [1.6, 2.2, 1.8],
    fine: (m) => {
      const pier = (z0: number, z1: number, y0: number, y1: number) => { const n = Math.max(1, Math.round((y1 - y0) / 9)); for (let k = 0; k < n; k++) { const a = y0 + ((y1 - y0) * k) / n, b = y0 + ((y1 - y0) * (k + 1)) / n, o = 0.3 * (k % 2); m.at(0.95 + 0.07 * (k % 2)).box(-5 + o, a + 0.12, z0, 5 - o, b - 0.12, z1 - o, k ? 'kb' : 'b'); } m.at(0.6).box(-4.6, y0, z0, 4.6, y1, z1 - 0.5, 'tb'); };
      pier(0, 5, -1, 104); pier(22, 34, -1, 44); pier(16, 26, 44, 78);
      const over = (y: number, z: number, high: number) => { m.at(0.95).box(-5, y, 4, 5, y + high, z, 'k').at(1.06).box(-5.8, y + high, 0, 5.8, y + high + 1.6, z + 1.2, 'k').at(1).box(-5.4, y - 1.2, 4, 5.4, y, 7.2, 'k').box(-5.4, y - 1.2, z - 14.2, 5.4, y, z - 11, 'k'); };
      over(36, 34, 8); over(70, 26, 8); over(97, 14, 7);
      m.at(1.08).box(-5.8, 44, 21, 5.8, 46, 35).box(-5.8, 78, 15, 5.8, 80, 27).box(-3.4, 46, 27, 3.4, 52, 34).box(-3.4, 80, 19, 3.4, 86, 26);
    },
    plain: (m) => m.at(0.98).box(-5, -1, 0, 5, 104, 5, 'kb').box(-5, -1, 22, 5, 46, 34, 'b').box(-5, 46, 16, 5, 80, 26, 'b').box(-5, 36, 5, 5, 46, 22, 'klr').quad([-5, 36, 5], [-5, 36, 22], [-5, 46, 22], [-5, 46, 5]).quad([5, 36, 22], [5, 36, 5], [5, 46, 5], [5, 46, 22]).box(-5, 70, 5, 5, 80, 16, 'k').box(-5, 97, 0, 5, 105, 14, 'k'),
  },
  scaffold: { size: [24, 26, 7], stretch: [1.75, 1.8, 1.8], fine: scaffold(true), plain: scaffold(false) },
  /** One leaf of a great door of bronze, cut into squares with a boss in each, on both its faces. */
  'bronze-gate': {
    size: [8, 22, 1.6], stretch: [1.8, 1.6, 1.6],
    fine: (m) => { m.at(0.5).box(-4, 0, -0.2, 4, 22, 0.2); for (const s of [1, -1]) { const at: Face = (x, y, z) => [s * x, y, s * z]; for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) { const x = -3.6 + i * 3.75, y = 0.4 + j * 3.6; m.at(0.92); slab(m, at, x, y, x + 3.45, y + 3.35, 0.2, 0.45); m.at(1.1); slab(m, at, x + 0.6, y + 0.6, x + 2.85, y + 2.75, 0.45, 0.62); m.at(0.85); slab(m, at, x + 1.3, y + 1.25, x + 2.15, y + 2.1, 0.62, 0.8); } } },
    plain: (m) => m.at(0.93).box(-4, 0, -0.45, 4, 22, 0.45),
  },
  /** The Rising Sun of Cairhien, cut out of sheet gold. */
  'rising-sun': {
    size: [20, 11, 0.6], stretch: 2,
    fine: (m) => { const p = (a: number, r: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)]; const half: [number, number][] = Array.from({ length: 13 }, (_, i) => p((i * Math.PI) / 12, 4.6)); m.at(1.1); for (let i = 0; i < 12; i++) m.tri([0, 0, 0.6], [...half[i], 0.5], [...half[i + 1], 0.5]); for (let i = 0; i < 11; i++) { const a = ((i + 0.5) * Math.PI) / 11, long = i % 2 ? 9 : 10.4; m.at(0.95 + 0.1 * (i % 2)).plate([p(a - 0.1, 5), p(a - 0.1, 7), p(a, long), p(a + 0.1, 7), p(a + 0.1, 5)], 0, 0.4); } },
    plain: (m) => { const p = (a: number, r: number): V => [r * Math.cos(a), r * Math.sin(a), 0.45]; m.at(1.02); for (let i = 0; i < 11; i++) { const a = (i * Math.PI) / 11, b = ((i + 1) * Math.PI) / 11; m.tri([0, 0, 0.45], p(a, 5), p(b, 5)).tri(p(a, 5), p((a + b) / 2, i % 2 ? 9 : 10.4), p(b, 5)); } },
  },
};
