// What stands by the canals and over them: quays, barges, bridges, and the shops that hang out over the water.
import type { Form, Forms } from '../format';
import { chance, type Model, type V } from '../model';
import type { P } from './curves';

/** Half a bridge's length, its rise, and how high its deck is at x: it climbs from the street and rounds off at the top. */
export const SPAN = 35, RISE = 7;
export const deck = (x: number): number => { const t = Math.min(1, Math.abs(x) / SPAN); return 0.15 + RISE * (1 - t * t * (3 - 2 * t)); };
/** The underside, over the water. */
const under = (x: number, half: number): number => -1 + (RISE - 0.4) * Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
const span = (m: Model, n: number, rich: boolean) => {
  const D = 15, half = 24, X = (i: number) => -SPAN + (2 * SPAN * i) / n;
  for (let i = 0; i < n; i++) {
    const a = X(i), b = X(i + 1), at = (x: number) => (Math.abs(x) >= half ? -1 : under(x, half));
    if (rich) for (let k = 0; k < 6; k++) { const z0 = -D + (k * 2 * D) / 6, z1 = z0 + (2 * D) / 6; m.at(0.94 + 0.1 * chance(i, k)).quad([a, deck(a), z1], [b, deck(b), z1], [b, deck(b), z0], [a, deck(a), z0]); }
    else m.at(0.98).quad([a, deck(a), D], [b, deck(b), D], [b, deck(b), -D], [a, deck(a), -D]);
    for (const s of [1, -1]) { const [l, r] = s > 0 ? [a, b] : [b, a]; m.at(0.94 + (rich ? 0.05 * (i % 2) : 0.02)).quad([l, at(l), s * D], [r, at(r), s * D], [r, deck(r), s * D], [l, deck(l), s * D]); if (rich && Math.abs(a + b) < 2 * half) { const o = s * (D + 0.25), c = (x: number) => Math.max(-1, Math.min(deck(x) - 0.3, at(x) + 1.5)); m.at(1.05).quad([l, at(l), o], [r, at(r), o], [r, c(r), o], [l, c(l), o]); } }
    m.at(0.5).quad([b, at(b), D], [a, at(a), D], [a, at(a), -D], [b, at(b), -D]);
  }
};
const rail = (m: Model, n: number, broken: boolean) => {
  const X = (i: number) => -SPAN + (2 * SPAN * i) / n;
  for (let i = 0; i < n; i++) {
    const gone = broken ? chance(i * 24 / n | 0, 77) : 1, h = broken ? (gone < 0.35 ? 0.3 : gone < 0.6 ? 1.6 : 3.2) : 3.2, a = X(i), b = X(i + 1);
    for (const [s, z] of [[1, 0.6], [-1, -0.6]]) { const [l, r] = s > 0 ? [a, b] : [b, a]; m.at(0.97 + 0.04 * (i % 2)).quad([l, deck(l) - 0.3, z], [r, deck(r) - 0.3, z], [r, deck(r) + h, z], [l, deck(l) + h, z]); }
    m.at(1.06).quad([a, deck(a) + h, 0.6], [b, deck(b) + h, 0.6], [b, deck(b) + h, -0.6], [a, deck(a) + h, -0.6]);
    if (broken || i === 0 || i === n - 1) m.at(0.85).quad([b, deck(b) - 0.3, 0.6], [b, deck(b) - 0.3, -0.6], [b, deck(b) + h, -0.6], [b, deck(b) + h, 0.6]).quad([a, deck(a) - 0.3, -0.6], [a, deck(a) - 0.3, 0.6], [a, deck(a) + h, 0.6], [a, deck(a) + h, -0.6]);
  }
};
const SIZE: Form['size'] = [2 * SPAN, 11, 31], SW = 9, SD = 8, SH = 9;

export const board = (fine: (m: Model) => void, plain: (m: Model) => void): Form => ({ size: [2.6, 2.2, 0.16], stretch: 2.6, fine, plain });
const round = (x: number, y: number, r: number, n: number): P[] => Array.from({ length: n }, (_, i): P => { const a = (i / n) * Math.PI * 2; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
const fish = (m: Model, x: number, y: number, k: number) => m.plate([[x + 0.55 * k, y], [x + 0.25 * k, y + 0.2 * k], [x - 0.25 * k, y + 0.16 * k], [x - 0.5 * k, y], [x - 0.25 * k, y - 0.16 * k], [x + 0.25 * k, y - 0.2 * k]], 0, 0.1).plate([[x - 0.45 * k, y], [x - 0.8 * k, y + 0.26 * k], [x - 0.68 * k, y], [x - 0.8 * k, y - 0.26 * k]], 0, 0.1);

export const canal: Forms = {
  /** A humped bridge along x over 48 ft of water, 30 ft wide. Each end rests in the street. Its rails are apart. */
  span: { size: SIZE, stretch: [1.2, 1.2, 2.6], fine: (m) => span(m, 28, true), plain: (m) => span(m, 8, false) },
  rail: { size: [2 * SPAN, 11, 1.2], stretch: [1.2, 1.2, 1.4], fine: (m) => rail(m, 28, false), plain: (m) => rail(m, 8, false) },
  'rail-broken': { size: [2 * SPAN, 11, 1.2], stretch: [1.2, 1.2, 1.4], fine: (m) => rail(m, 24, true), plain: (m) => rail(m, 8, true) },

  /** A shop as an open wooden nook: counter, shelves, and its heavy shutter propped up to shade it and show its sign. */
  stall: {
    size: [SW, SH + 1, SD + 3.2], stretch: [1.35, 1.2, 1.25],
    fine: (m) => {
      const w = SW / 2, z0 = -SD / 2 - 1.6, z1 = SD / 2 - 1.6;
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = z0 + (i * SD) / 6, b = a + SD / 6 - 0.05; m.at(0.9 + 0.14 * chance(i, s + 4)).box(s > 0 ? w - 0.2 : -w, 0, a, s > 0 ? w : -w + 0.2, SH, b, 'tb'); }
      for (let i = 0; i < 7; i++) { const a = -w + (i * SW) / 7; m.at(0.86 + 0.14 * chance(i, 9)).box(a + 0.02, 0, z0, a + SW / 7 - 0.02, SH, z0 + 0.2, 'tb').at(0.95 + 0.12 * chance(i, 12)).box(a + 0.02, SH, z0 - 0.3, a + SW / 7 - 0.02, SH + 0.25, z1 + 0.3); }
      m.at(0.28).quad([-w + 0.2, 0.1, z0 + 0.22], [w - 0.2, 0.1, z0 + 0.22], [w - 0.2, SH, z0 + 0.22], [-w + 0.2, SH, z0 + 0.22]).at(0.5).quad([-w, 0.1, z1], [w, 0.1, z1], [w, 0.1, z0], [-w, 0.1, z0]);
      m.at(0.9).box(-w + 0.2, 0, z1 - 1.5, w - 0.2, 3, z1 - 0.1, 'b').at(1.08).box(-w, 3, z1 - 1.9, w, 3.2, z1 + 0.2);
      for (const y of [4.2, 5.8]) { m.at(0.8).box(-w + 0.3, y, z0 + 0.2, w - 0.3, y + 0.14, z0 + 1.4); for (let i = 0; i < 7; i++) { const x = -3.4 + i * 1.1, h = 0.5 + 0.7 * chance(i, y); m.at(0.7 + 0.5 * chance(i, y + 3)).box(x, y + 0.14, z0 + 0.5, x + 0.7, y + 0.14 + h, z0 + 1.1, 'kb'); } }
      const tip = z1 + 4.5, lip = SH + 0.1; // the shutter, up
      for (let i = 0; i < 8; i++) { const a = -w + (i * SW) / 8 + 0.02, b = a + SW / 8 - 0.04; m.at(0.92 + 0.14 * chance(i, 30)).quad([a, lip - 0.7, tip], [b, lip - 0.7, tip], [b, lip, z1], [a, lip, z1]).at(0.6).quad([a, lip - 0.2, z1], [b, lip - 0.2, z1], [b, lip - 0.9, tip], [a, lip - 0.9, tip]).at(0.9).quad([a, lip - 0.9, tip], [b, lip - 0.9, tip], [b, lip - 0.7, tip], [a, lip - 0.7, tip]); }
      m.at(1.3).box(-2.3, 6.5, tip - 0.1, 2.3, 8.45, tip + 0.05).at(0.6).box(-2.45, 8.4, tip - 0.14, 2.45, 8.6, tip + 0.1).box(-2.45, 6.35, tip - 0.14, 2.45, 6.52, tip + 0.1); // the board for its sign
      for (const s of [-1, 1]) m.at(0.6).beam([s * (w - 0.3), 3.2, z1], [s * (w - 0.3), lip - 0.6, tip - 0.6], 0.22);
      for (const s of [-1, 1]) m.at(0.7).box(s * (w - 0.35) - 0.2, 0, z1 - 0.3, s * (w - 0.35) + 0.2, SH, z1 + 0.1, 'tb');
    },
    plain: (m) => { const w = SW / 2, z0 = -SD / 2 - 1.6, z1 = SD / 2 - 1.6; m.at(0.94).box(-w, 0, z0, w, SH + 0.25, z1, 'bf').at(0.28).quad([-w, 3.1, z1 - 1], [w, 3.1, z1 - 1], [w, SH, z1 - 1], [-w, SH, z1 - 1]).at(0.95).box(-w, 0, z1 - 1, w, 3.2, z1, 'kb').at(0.98).quad([-w, SH - 0.6, z1 + 4.5], [w, SH - 0.6, z1 + 4.5], [w, SH + 0.1, z1], [-w, SH + 0.1, z1]).at(0.6).quad([-w, SH, z1], [w, SH, z1], [w, SH - 0.8, z1 + 4.5], [-w, SH - 0.8, z1 + 4.5]).at(1.3).box(-2.3, 6.4, z1 + 4.4, 2.3, 8.5, z1 + 4.55); },
  },
  /** The timbers that carry a shop out over the water. Its top is at y = 5. */
  strut: {
    size: [9, 5, 6], stretch: 1.4,
    fine: (m) => { for (const x of [-3.6, 0, 3.6]) m.at(0.85).beam([x, 0.2, -2.9], [x, 4.5, 2.6], 0.5).at(0.95).box(x - 0.3, 4.4, -3, x + 0.3, 5, 3); m.at(0.9).box(-4.5, 4.5, 2.5, 4.5, 5, 3); },
    plain: (m) => { for (const x of [-3.6, 0, 3.6]) m.at(0.85).beam([x, 0.2, -2.9], [x, 4.5, 2.6], 0.5, 0.5, false); m.at(0.92).box(-4.5, 4.4, -3, 4.5, 5, 3); },
  },
  /** A bay of the gray stone edge of a canal. The water is towards +z. */
  quay: {
    size: [10, 1.6, 3], stretch: [1.4, 1.4, 1.3],
    fine: (m) => { for (let i = 0; i < 3; i++) { const a = -5 + (i * 10) / 3, b = a + 10 / 3; m.at(0.95 + 0.12 * chance(i, 50)).box(a + 0.03, 1, -1.5, b - 0.03, 1.6, 1.5, 'b').at(0.85 + 0.1 * chance(i, 51)).box(a, -1, -1.3, b, 1, 1.25, 'bt'); } },
    plain: (m) => m.at(0.95).box(-5, -1, -1.4, 5, 1.6, 1.4, 'b'),
  },
  /** Worn steps from a quay down to the boats. */
  landing: {
    size: [9, 2.4, 9], stretch: [1.6, 1.3, 1.3],
    fine: (m) => { for (let i = 0; i < 6; i++) { const y = 2.4 - i * 0.4, z = -4.5 + i * 1.5; m.at(0.98 - 0.05 * i).box(-4.5, -1, z, 4.5, y, z + 1.5, 'bk').at(0.7).quad([-4.5 + 4 * chance(i, 52), y + 0.01, z + 1.5], [-3.8 + 4 * chance(i, 52), y + 0.01, z + 1.5], [-3 + 4 * chance(i, 52), y + 0.01, z], [-3.3 + 4 * chance(i, 52), y + 0.01, z]); } },
    plain: (m) => m.at(0.94).quad([-4.5, 0.2, 4.5], [4.5, 0.2, 4.5], [4.5, 2.4, -3.5], [-4.5, 2.4, -3.5]).quad([-4.5, 2.4, -3.5], [4.5, 2.4, -3.5], [4.5, 2.4, -4.5], [-4.5, 2.4, -4.5]).at(0.9).quad([4.5, -1, 4.5], [4.5, -1, -4.5], [4.5, 2.4, -4.5], [4.5, 0.2, 4.5]).quad([-4.5, -1, -4.5], [-4.5, -1, 4.5], [-4.5, 0.2, 4.5], [-4.5, 2.4, -4.5]),
  },
  /** A long flat barge with its load under cloth, poled along the canals. */
  barge: {
    size: [42, 5, 9], stretch: 1.4,
    fine: (m) => { hull(m, 14); for (let i = 0; i < 9; i++) m.at(0.85).box(-15 + i * 3.6, 0.9, -3.4, -14.6 + i * 3.6, 1.15, 3.4, 'b'); for (let i = 0; i < 12; i++) { const x = -10 + (i % 6) * 3.4, z = i < 6 ? -1.6 : 1.5, h = 1.6 + 1.6 * chance(i, 61); m.at(0.72 + 0.4 * chance(i, 62)).box(x, 0.9, z - 1.3, x + 2.9, 0.9 + h, z + 1.3, 'b'); } m.at(0.55).beam([-19, 2.3, 3], [6, 3.1, 3.8], 0.16); },
    plain: (m) => { hull(m, 4); m.at(0.92).box(-10, 0.9, -2.9, 10.4, 3.3, 2.8, 'b'); },
  },

  // ---------- What signs show. Each has its back at z = 0 and its foot at y = 0 ----------
  /** A balance over a hammer, for a goldsmith. */
  'emblem-scales': board((m) => { m.at(1).plate([[-0.07, 0.15], [0.07, 0.15], [0.07, 1.9], [-0.07, 1.9]], 0, 0.1).plate([[-1.1, 1.62], [1.1, 1.62], [1.1, 1.78], [-1.1, 1.78]], 0, 0.12); for (const x of [-1, 1]) m.plate([[x - 0.42, 0.7], [x - 0.25, 0.48], [x + 0.25, 0.48], [x + 0.42, 0.7]], 0, 0.12).at(0.8).beam([x, 1.66, 0.06], [x - 0.36, 0.7, 0.06], 0.05).beam([x, 1.66, 0.06], [x + 0.36, 0.7, 0.06], 0.05).at(1); m.plate([[-0.9, 0.12], [0.7, 0.12], [0.7, 0.26], [-0.9, 0.26]], 0, 0.14).plate([[0.62, -0.06], [0.95, -0.06], [1.05, 0.44], [0.62, 0.44]], 0, 0.16); },
    (m) => { m.at(1).quad([-0.08, 0, 0.1], [0.08, 0, 0.1], [0.08, 1.9, 0.1], [-0.08, 1.9, 0.1]).quad([-1.1, 1.6, 0.12], [1.1, 1.6, 0.12], [1.1, 1.8, 0.12], [-1.1, 1.8, 0.12]); for (const x of [-1, 1]) m.quad([x - 0.3, 0.48, 0.12], [x + 0.3, 0.48, 0.12], [x + 0.42, 0.72, 0.12], [x - 0.42, 0.72, 0.12]); }),
  /** A cutler's knife and scissors. */
  'emblem-knife': board((m) => { m.at(1).plate([[-1.2, 1.65], [0.4, 1.5], [0.4, 1.85], [-0.8, 1.88]], 0, 0.1).at(0.55).plate([[0.45, 1.48], [1.2, 1.5], [1.2, 1.84], [0.45, 1.86]], 0, 0.13).at(0.95); for (const s of [-1, 1]) m.beam([-1.1, 0.65 + s * 0.3, 0.06], [0.5, 0.65 - s * 0.3, 0.06 + s * 0.02], 0.13).lathe([[0, 0], [0, 0]], 3).plate(round(0.85, 0.65 - s * 0.36, 0.3, 9), 0, 0.1).at(0.4).plate(round(0.85, 0.65 - s * 0.36, 0.17, 7), 0.1, 0.12).at(0.95); },
    (m) => { m.at(0.95).quad([-1.2, 1.55, 0.1], [1.2, 1.5, 0.1], [1.2, 1.86, 0.1], [-0.8, 1.88, 0.1]).quad([-1.1, 0.35, 0.1], [1.1, 0.35, 0.1], [1.1, 0.95, 0.1], [-1.1, 0.95, 0.1]); }),
  /** As many kinds of fish as the board has room for. */
  'emblem-fish': board((m) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) fish(m.at(0.75 + 0.5 * chance(i, j + 70)), -0.92 + i * 0.63 + (j % 2) * 0.1, 0.3 + j * 0.52, 0.34 + 0.16 * chance(j, i + 71)); },
    (m) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = -0.92 + i * 0.63 + (j % 2) * 0.1, y = 0.3 + j * 0.52; m.at(0.98).quad([x - 0.26, y - 0.06, 0.09], [x + 0.2, y - 0.06, 0.09], [x + 0.2, y + 0.06, 0.09], [x - 0.26, y + 0.06, 0.09]); } }),
  /** A woman with a walking staff who looks hopefully into the distance, by a painter of no great skill. */
  'emblem-wanderer': board((m) => { m.at(1).plate([[-0.55, 0.05], [0.5, 0.05], [0.2, 1.1], [0.16, 1.5], [-0.24, 1.5], [-0.26, 1.1]], 0, 0.1).at(0.55).plate(round(0.0, 1.78, 0.26, 9), 0, 0.09).at(1.25).plate(round(0.06, 1.76, 0.19, 8), 0.09, 0.13).at(0.9).beam([0.15, 1.35, 0.1], [0.62, 1.2, 0.1], 0.13).at(0.45).beam([0.66, 0.02, 0.08], [0.72, 2.1, 0.08], 0.08).at(0.8).beam([-0.2, 1.4, 0.1], [0.24, 2, 0.12], 0.1); },
    (m) => m.at(0.95).plate([[-0.55, 0.05], [0.5, 0.05], [0.25, 1.5], [0.2, 2], [-0.2, 2], [-0.24, 1.5]], 0, 0.1).at(0.45).quad([0.62, 0.02, 0.1], [0.7, 0.02, 0.1], [0.76, 2.1, 0.1], [0.68, 2.1, 0.1])),
  /** The road she walks, running away over low hills. */
  'emblem-road': board((m) => m.at(1).plate([[-1.25, 0], [1.25, 0], [1.25, 0.5], [0.8, 0.75], [0.3, 0.55], [-0.4, 0.8], [-1.25, 0.5]], 0, 0.05).at(1.35).plate([[0.2, 0], [0.75, 0], [1.02, 0.34], [0.95, 0.6], [0.88, 0.6], [0.8, 0.34]], 0.05, 0.07), (m) => m.at(1.05).plate([[-1.25, 0], [1.25, 0], [1.25, 0.55], [-0.4, 0.75], [-1.25, 0.5]], 0, 0.05)),
  /** An open rose. */
  'emblem-rose': board((m) => { for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; m.at(0.85 + 0.08 * (k % 3)).plate(round(0.42 * Math.cos(a), 1.2 + 0.42 * Math.sin(a), 0.4, 8), 0, 0.08 + 0.015 * k); } m.at(1.15).plate(round(0, 1.2, 0.42, 9), 0.15, 0.2).at(0.75).plate(round(0.05, 1.22, 0.2, 7), 0.2, 0.23); }, (m) => m.at(0.95).plate(round(0, 1.2, 0.8, 8), 0, 0.14)),
  /** The anchor and sword of House Mitsobar. */
  'emblem-anchor': board((m) => { m.at(1).plate([[-0.08, 0.3], [0.08, 0.3], [0.08, 1.75], [-0.08, 1.75]], 0, 0.1).plate([[-0.5, 1.45], [0.5, 1.45], [0.5, 1.58], [-0.5, 1.58]], 0, 0.1); const p = (t: number, r: number): P => [r * Math.sin(t), 0.95 - r * Math.cos(t)]; for (let i = -4; i < 4; i++) { const a = i * 0.3, b = a + 0.3; m.quad([...p(a, 0.9), 0.1], [...p(b, 0.9), 0.1], [...p(b, 0.72), 0.1], [...p(a, 0.72), 0.1]); } for (const s of [-1, 1]) m.plate([[s * 0.83, 0.55], [s * 1.0 + 0.1, 0.62], [s * 0.84, 0.95], [s * 1.0 - 0.1 - s * 0.3, 0.62]], 0, 0.1); m.plate(round(0, 1.92, 0.16, 8), 0, 0.1).at(0.75).beam([-1.1, 0.25, 0.14], [0.95, 1.75, 0.14], 0.1).beam([0.45, 1.68, 0.14], [0.78, 1.25, 0.14], 0.09); },
    (m) => m.at(0.95).quad([-0.1, 0.1, 0.1], [0.1, 0.1, 0.1], [0.1, 2, 0.1], [-0.1, 2, 0.1]).quad([-0.5, 1.42, 0.1], [0.5, 1.42, 0.1], [0.5, 1.6, 0.1], [-0.5, 1.6, 0.1]).quad([-0.85, 0.12, 0.1], [0.85, 0.12, 0.1], [0.85, 0.35, 0.1], [-0.85, 0.35, 0.1])),
};
function hull(m: Model, n: number) {
  const half = (x: number) => 4.5 * Math.min(1, (1 - Math.abs(x / 21) ** 5)) + 0.0, top = (x: number) => 1.8 + 1.4 * Math.abs(x / 21) ** 4, X = (i: number) => -21 + (42 * i) / n;
  for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1); for (const s of [1, -1]) { const [l, r] = s > 0 ? [a, b] : [b, a], q = (x: number, y: number, k = 1): V => [x, y, s * half(x) * k]; m.at(0.95).quad(q(l, -0.5, 0.85), q(r, -0.5, 0.85), q(r, top(r)), q(l, top(l))).at(1.1).quad(q(l, top(l)), q(r, top(r)), q(r, top(r), 0.9), q(l, top(l), 0.9)).at(0.55).quad(q(r, 0.9, 0.9), q(l, 0.9, 0.9), q(l, top(l), 0.9), q(r, top(r), 0.9)); } m.at(0.7).quad([a, 0.9, 0.9 * half(a)], [b, 0.9, 0.9 * half(b)], [b, 0.9, -0.9 * half(b)], [a, 0.9, -0.9 * half(a)]); }
}
