// Murandy's own parts. From the books: rough gray stone, tile in four colours, one large chimney to a mountain house,
// windows without glass, and merchants' wagons with their canvas strapped down. How they are put together is ours.
// Doors, shop fronts, tile and the like are Andor's, which lies next door.
import type { Form, Forms } from '../format';
import { parts as andor } from '../andor/parts';
import { chance, type Model, type V } from '../model';
import { PANTILE, pitched, pitchedSize } from '../roofs';
import { parts as rivers } from '../two-rivers/parts';
import { emblems } from './emblems';

const FROM_ANDOR = ['footing', 'door', 'barn-door', 'window', 'window-small', 'window-tall', 'quoins', 'band', 'cornice', 'dormer', 'dormer-roof', 'shopfront', 'awning', 'hoist', 'haystack', 'letters'] as const;
const low = pitched(PANTILE, pitchedSize(8, 32, 18)), high = pitched(PANTILE, pitchedSize(8, 25, 21));

/** A face of rough stones of many sizes: tall ones beside pairs of flat ones. x runs from 0 to w. What leaves on one side
 *  comes in on the other, so that bays of it can stand side by side. */
function stones(m: Model, on: (x: number, y: number, out: number) => V, w: number, h: number, salt = 0, size = 2.5) {
  const quad = (a: V, b: V, c: V, d: V) => m.quad(a, b, c, d), bands = Math.max(1, Math.round(h / size)), one = h / bands;
  m.at(0.66); quad(on(0, 0, 0.04), on(w, 0, 0.04), on(w, h, 0.04), on(0, h, 0.04));
  for (let j = 0; j < bands; j++) {
    const n = Math.max(1, Math.round(w / (size * 1.05))), shift = (chance(j, salt + 1) * w) / n, edge = (i: number) => (i * w) / n + shift + (0.34 * (chance(((i % n) + n) % n, j * 7 + salt) - 0.5) * w) / n;
    for (let i = -1; i < n; i++) {
      const k = (i + n) % n, kind = chance(k, j * 5 + salt + 2), cuts = kind < 0.2 ? [0, 1] : kind < 0.62 ? [0, 0.42 + 0.2 * chance(k, j + 3), 1] : [0, 0.3, 0.66, 1];
      for (let c = 1; c < cuts.length; c++) {
        // A flat layer is often two stones, side by side.
        const halves = cuts.length > 2 && chance(k * 3 + c, j + salt + 4) < 0.45 ? [0, 0.35 + 0.3 * chance(k, j + c), 1] : [0, 1];
        for (let q = 1; q < halves.length; q++) {
          const a = edge(i), b = edge(i + 1), x0 = Math.max(0, a + (b - a) * halves[q - 1]), x1 = Math.min(w, a + (b - a) * halves[q]), y0 = (j + cuts[c - 1]) * one, y1 = (j + cuts[c]) * one;
          if (x1 - x0 < 0.15) continue;
          const t = (z: number) => chance(k * 11 + c * 5 + q, j * 3 + salt + z), out = 0.16 + 0.16 * t(20), g = 0.05, r = 0.13;
          const C = [[x0 + g, y0 + g + 0.08 * t(21)], [x1 - g, y0 + g + 0.08 * t(22)], [x1 - g, y1 - g - 0.08 * t(23)], [x0 + g, y1 - g - 0.08 * t(24)]], mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          const I = C.map(([x, y]) => on(x - Math.sign(x - mx) * Math.min(r, (x1 - x0) / 3), y - Math.sign(y - my) * r, out)), O = C.map(([x, y]) => on(x, y, 0.05)), tone = 0.94 + 0.17 * t(25);
          m.at(tone); quad(I[0], I[1], I[2], I[3]);
          m.at(tone * 0.72); quad(O[0], O[1], I[1], I[0]); m.at(tone * 1.05); quad(I[3], I[2], O[2], O[3]); m.at(tone * 0.86); quad(O[1], O[2], I[2], I[1]); quad(O[3], O[0], I[0], I[3]);
        }
      }
    }
  }
}
/** Rough stones on all four sides of a box that stands over x = z = 0. */
function pile(m: Model, w: number, d: number, y: number, h: number, size: number) {
  const X = w / 2, Z = d / 2;
  stones(m, (x, v, o) => [x - X, y + v, Z + o - 0.2], w, h, 3, size); stones(m, (x, v, o) => [X - x, y + v, -Z - o + 0.2], w, h, 5, size);
  stones(m, (x, v, o) => [X + o - 0.2, y + v, Z - x], d, h, 7, size); stones(m, (x, v, o) => [-X - o + 0.2, y + v, x - Z], d, h, 9, size);
}
const pots = (m: Model, y: number, sides: number) => { for (const x of [-1.35, 0, 1.35]) m.lathe([[0.55, y], [0.46, y + 1.1], [0.58, y + 1.2], [0.58, y + 1.45], [0.4, y + 1.45], [0, y + 1]].slice(0, sides > 6 ? 6 : 4).concat(sides > 6 ? [] : [[0, y + 1.45]]) as [number, number][], sides, sides > 6 ? [0.8, 0.85, 0.9, 0.6, 0.3] : [0.8, 0.85, 0.9, 0.4], x); };
/** A broad square stack of rough stone, `h` high with its cap and its three pots. */
const stack = (h: number, size: number): Form => ({
  size: [6.4, h, 4.6], stretch: [1.35, 1.9, 1.35],
  fine: (m) => { pile(m, 5.9, 4.1, 0, h - 2.8, size); m.at(1.02).box(-3.2, h - 2.8, -2.3, 3.2, h - 2.2, 2.3).at(0.94).box(-2.9, h - 2.2, -2, 2.9, h - 1.5, 2, 'b'); pots(m, h - 1.5, 8); },
  plain: (m) => { m.at(0.93).box(-2.95, 0, -2.05, 2.95, h - 2.8, 2.05, 'tb').at(1).box(-3.15, h - 2.8, -2.25, 3.15, h - 1.6, 2.25); pots(m, h - 1.5, 4); },
});
const STEPS = [13.6, 16.2, 18, 15, 11.4, 12.6] as const, SOUND = 10.5;
function feud(m: Model, rich: boolean) {
  const n = STEPS.length, one = 10 / n;
  if (rich) for (const s of [1, -1]) stones(m, (x, y, o) => [s * (x - 5), y - 1, s * (2.8 + o)], 10, SOUND + 1, s + 12, 2.9);
  else m.at(0.94).box(-5, -1, -2.95, 5, SOUND, 2.95, 'tb');
  m.at(0.8).quad([5, -1, 3], [5, -1, -3], [5, SOUND, -3], [5, SOUND, 3]).quad([-5, -1, -3], [-5, -1, 3], [-5, SOUND, 3], [-5, SOUND, -3]);
  STEPS.forEach((top, i) => {
    const a = -5 + i * one, rows = rich ? Math.max(1, Math.round((top - SOUND) / 1.3)) : 1, tall = (top - SOUND) / rows;
    for (let k = 0; k < rows; k++) { // whole courses, each stone a little out of line with the next
      const y = SOUND + k * tall, last = k === rows - 1, in0 = rich ? 0.3 * chance(i, k + 60) : 0.1, in1 = rich ? 0.3 * chance(i, k + 70) : 0.1, back = last && rich ? 1.5 * chance(i, 80) : 0, g = rich ? 0.05 : 0;
      m.at(rich ? 0.9 + 0.2 * chance(i, k + 50) : 0.95).box(a + g, y, -2.95 + in0 + back, a + one - g, y + tall - (last ? 0 : g), 2.95 - in1);
    }
  });
}
const WHEELS = [[-5.1, 2.5], [5, 2.1]] as const;
const wheel = (m: Model, x: number, r: number, z: number, n: number) => {
  const s = Math.sign(z), p = (i: number, q: number, o: number): V => { const a = (i / n) * 6.28319; return [x + q * Math.cos(a), r + q * Math.sin(a), z + s * o]; };
  for (let i = 0; i < n; i++) for (const t of [1, -1]) { const q = [p(i, r * 0.84, t * 0.14), p(i, r, t * 0.14), p(i + 1, r, t * 0.14), p(i + 1, r * 0.84, t * 0.14)]; m.at(0.8); if (t * s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
  for (let i = 0; i < n; i++) { const q = [p(i, r, -0.14), p(i, r, 0.14), p(i + 1, r, 0.14), p(i + 1, r, -0.14)], u = [p(i, r * 0.84, 0.14), p(i, r * 0.84, -0.14), p(i + 1, r * 0.84, -0.14), p(i + 1, r * 0.84, 0.14)]; m.at(0.5); for (const f of [q, u]) if (s > 0) m.quad(f[3], f[2], f[1], f[0]); else m.quad(f[0], f[1], f[2], f[3]); }
  for (let i = 0; i < 10; i++) m.at(0.9).beam([x, r, z], p((i * n) / 10, r * 0.86, 0), 0.16, 0.14, false);
  m.at(0.7).beam([x, r, z - 0.35], [x, r, z + 0.35], 0.6);
};
/** The canvas over a load: its line across the wagon, and how high it stands along it. */
const swell = (t: number) => 0.84 + 0.1 * Math.sin(t * 9 + 1) + 0.07 * Math.sin(t * 17);
function canvas(m: Model, n: number, k: number) {
  const L = 15, prof = Array.from({ length: k + 1 }, (_, i) => { const a = (i / k) * Math.PI, c = Math.cos(a), s = Math.sin(a); return [3.6 * Math.sign(c) * Math.abs(c) ** 0.55, 4.6 * s ** 0.6] as const; });
  const at = (i: number, j: number): V => { const t = i / n, end = Math.min(1, 0.62 + 4 * Math.min(t, 1 - t)); return [(t - 0.5) * L, prof[j][1] * swell(t) * end, -prof[j][0]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.at(0.94 + 0.1 * Math.sin((j / k) * Math.PI) - (n > 8 && i % 3 === 0 ? 0.1 : 0)).quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j));
  for (const i of [0, n]) for (let j = 0; j < k; j++) { m.at(0.8); const c: V = [at(i, 0)[0], 0, 0]; if (i) m.tri(c, at(i, j), at(i, j + 1)); else m.tri(c, at(i, j + 1), at(i, j)); }
  return at;
}

export const parts: Forms = {
  ...Object.fromEntries(FROM_ANDOR.map((k) => [k, andor[k]])), chimney: rivers.chimney, ...emblems,
  tiles: low.bay, 'tiles-end': low.end, 'tiles-steep': high.bay, 'tiles-steep-end': high.end,

  /** Rough stone, as it came from the hill, fitted into a wall. */
  rough: { size: [10, 10, 0.4], stretch: 1.55, plain: 'bare', fine: (m) => stones(m, (x, y, o) => [x - 5, y, o], 10, 10, 0, 3) },
  /** The one great chimney of a mountain house, wide enough for the hearths of both floors. Its foot goes down inside the roof. */
  'chimney-great': stack(15, 2.3),
  /** The same where it stands free of the roof, from the eaves of a gable end to over the ridge. */
  'chimney-tall': stack(28, 3),
  /** That chimney where it stands outside a gable, from the ground to the eaves: a broad foot, and shoulders to draw it in. */
  breast: {
    size: [9, 20, 3.4], stretch: [1.35, 1.9, 1.35],
    fine: (m) => {
      for (const [w, d, y, h, size] of [[9, 3.2, -1, 12, 2.5], [6.6, 2.9, 12.6, 7.4, 2.4]] as const) {
        const X = w / 2;
        stones(m, (x, v, o) => [x - X, y + v, d + o - 0.2], w, h, 3, size); stones(m, (x, v, o) => [X + o - 0.2, y + v, d - x], d, h, 7, size); stones(m, (x, v, o) => [-X - o + 0.2, y + v, x], d, h, 9, size);
      }
      for (const s of [-1, 1]) { const q: V[] = [[s * 4.6, 11, 3.3], [s * 4.6, 11, 0], [s * 3.2, 13.2, 0], [s * 3.2, 13.2, 3]]; m.at(1.02); if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); }
      m.at(0.95).quad([-4.6, 11, 3.3], [4.6, 11, 3.3], [3.2, 13.2, 3], [-3.2, 13.2, 3]);
    },
    plain: (m) => { m.at(0.93).slab(-4.5, -1, 0, 4.5, 11, 3.2).slab(-3.3, 11, 0, 3.3, 20, 2.95); for (const s of [-1, 1]) { const q: V[] = [[s * 4.5, 11, 3.2], [s * 4.5, 11, 0], [s * 3.3, 13, 0], [s * 3.3, 13, 2.95]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[2], q[1], q[0], q[3]); } },
  },
  /** A bay of one of the walls that feuding lords left across Lugard: thick, and gone from the top down in steps, as
   *  coursed stone does. The same wall from both sides. Its middle is at z = 0. */
  'feud-wall': { size: [10, 18, 6], stretch: [1.35, 2, 1.3], fine: (m) => feud(m, true), plain: (m) => feud(m, false) },
  /** An opening without glass, its shutters folded back: a stone lintel, a broad sill to lean on, and the dark of the room. */
  'window-open': {
    size: [8.4, 4.8, 0.9], stretch: 1.3,
    fine: (m) => {
      m.at(0.17).quad([-2.5, 0.4, 0.06], [2.5, 0.4, 0.06], [2.5, 4, 0.06], [-2.5, 4, 0.06]).at(0.72).slab(-2.75, 0.35, 0, -2.5, 4.1, 0.34).slab(2.5, 0.35, 0, 2.75, 4.1, 0.34).slab(-0.14, 0.4, 0, 0.14, 4, 0.28);
      m.at(1.02).slab(-3.1, 4, 0, 3.1, 4.8, 0.5).at(1).slab(-3, 0, 0, 3, 0.4, 0.9);
      for (const s of [-1, 1]) { const a = s < 0 ? -4.15 : 2.85; for (let i = 0; i < 3; i++) m.at(0.94 + 0.14 * chance(i, 41 + s)).slab(a + i * 0.43 + 0.015, 0.45, 0, a + (i + 1) * 0.43 - 0.015, 3.95, 0.2); for (const y of [0.9, 3.1]) m.at(0.8).slab(a + 0.04, y, 0.2, a + 1.25, y + 0.3, 0.3); }
    },
    plain: (m) => m.at(0.95).slab(-4.15, 0.45, 0, -2.85, 3.95, 0.2).slab(2.85, 0.45, 0, 4.15, 3.95, 0.2).at(0.97).slab(-3.1, 4, 0, 3.1, 4.8, 0.45).slab(-3, 0, 0, 3, 0.4, 0.8).at(0.3).quad([-2.7, 0.4, 0.12], [2.7, 0.4, 0.12], [2.7, 4, 0.12], [-2.7, 4, 0.12]),
  },
  /** A ladder up to the eaves, its foot out in the yard. */
  ladder: {
    size: [1.8, 13, 4.2], stretch: [1.2, 1.75, 1.35], keep: 0.3,
    fine: (m) => { for (const s of [-0.8, 0.8]) m.at(0.95).beam([s, 0, 4], [s, 13, 0.2], 0.22, 0.16); for (let i = 1; i < 12; i++) { const t = i / 12; m.at(1.05).beam([-0.8, 13 * t, 4 - 3.8 * t], [0.8, 13 * t, 4 - 3.8 * t], 0.13, 0.13, false); } },
    plain: (m) => { for (const s of [-0.8, 0.8]) m.at(0.95).beam([s, 0, 4], [s, 13, 0.2], 0.22, 0.16, false); for (let i = 1; i < 12; i += 2) { const t = i / 12; m.at(1.05).beam([-0.8, 13 * t, 4 - 3.8 * t], [0.8, 13 * t, 4 - 3.8 * t], 0.13, 0.13, false); } },
  },

  /** A merchant's wagon, its pole on the ground. It points to +x. */
  wagon: {
    size: [26, 7.4, 8], stretch: 1.15,
    fine: (m) => {
      for (const s of [-1, 1]) { for (let j = 0; j < 4; j++) m.at(0.92 + 0.14 * chance(j, s + 50)).box(-7.5, 3.9 + j * 0.85, s * 3 - 0.1, 7.5, 4.7 + j * 0.85, s * 3 + 0.1); for (let i = 0; i < 6; i++) m.at(0.75).box(-7.1 + i * 2.84, 3.5, s * 3.15 - 0.12, -6.75 + i * 2.84, 7.4, s * 3.15 + 0.12); for (const [x, r] of WHEELS) wheel(m, x, r, s * 3.75, 20); }
      for (const x of [-7.5, 7.3]) m.at(0.9).box(x, 3.9, -3, x + 0.2, 7.2, 3);
      m.at(0.75).box(-7.6, 3.6, -3.1, 7.6, 3.9, 3.1).quad([-7.3, 5, 2.9], [7.3, 5, 2.9], [7.3, 5, -2.9], [-7.3, 5, -2.9]);
      for (const [x, r] of WHEELS) m.at(0.6).beam([x, r, -3.9], [x, r, 3.9], 0.4).box(x - 0.5, r, -2, x + 0.5, 3.6, 2, 'tb');
      m.at(0.85).beam([5, 2.1, 0], [13, 0.5, 0], 0.4).beam([11.2, 1, -2.2], [11.2, 1, 2.2], 0.26).at(0.95).box(7.5, 6.2, -2.6, 9, 6.45, 2.6).at(0.7).box(7.5, 5.2, -2.4, 7.9, 6.2, 2.4, 'l');
    },
    plain: (m) => { m.at(0.92).box(-7.5, 3.7, -3.15, 7.5, 7.3, 3.15, 't').at(0.72).quad([-7.5, 7, 3.15], [7.5, 7, 3.15], [7.5, 7, -3.15], [-7.5, 7, -3.15]).at(0.85).beam([5, 2.1, 0], [13, 0.5, 0], 0.4, 0.4, false).beam([5, 1.9, -3.7], [5, 1.9, 3.7], 0.4, 0.4, false).box(7.5, 6.2, -2.6, 9, 6.45, 2.6, 'l'); for (const s of [-1, 1]) for (const [x, r] of WHEELS) m.at(0.66).plate(Array.from({ length: 8 }, (_, i): [number, number] => [x + r * Math.cos((i / 8) * 6.283), r + r * Math.sin((i / 8) * 6.283)]), s * 3.7, s * 3.7 + 0.01).plate(Array.from({ length: 8 }, (_, i): [number, number] => [x + r * Math.cos((-i / 8) * 6.283), r + r * Math.sin((-i / 8) * 6.283)]), s * 3.7, s * 3.7 - 0.01); },
  },
  /** Canvas strapped down over a wagon's load. Its foot is the top of the wagon's sides, 7 up. */
  'wagon-canvas': {
    size: [15, 5, 7.4], stretch: 1.25,
    fine: (m) => { const at = canvas(m, 18, 12); for (const i of [3, 7, 11, 15]) for (let j = 0; j < 12; j++) { const a = at(i, j), b = at(i, j + 1); m.at(0.45).beam([a[0], a[1] + 0.06, a[2] * 1.02], [b[0], b[1] + 0.06, b[2] * 1.02], 0.14, 0.14, false); } },
    plain: (m) => { canvas(m, 5, 6); },
  },
};
