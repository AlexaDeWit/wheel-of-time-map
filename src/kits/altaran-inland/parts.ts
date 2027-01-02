// The parts of inland Altara. Plain country things are the Two Rivers' own, and arches and ironwork are Ebou Dar's.
import type { Form, Forms } from '../format';
import { chance, type Model } from '../model';
import { lace, type P } from '../altaran/curves';
import { parts as coast } from '../altaran/parts';
import { PANTILE, SLATES, pitched, pitchedSize } from '../roofs';
import { parts as murandy } from '../murandian/parts';
import { salidarParts } from './salidar-parts';
import { parts as country } from '../two-rivers/parts';

const from = (kit: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => [n, kit[n]]));
const roof = (name: string, { bay, end }: { bay: Form; end: Form }): Forms => ({ [name]: bay, [`${name}-end`]: end });
const hull = (s: number): P[] => [[-1.1 * s, 0.75], [-0.8 * s, 0.3], [0.8 * s, 0.3], [1.15 * s, 0.85]];
/** A ring as wide as from r to R. */
const hoop = (m: Model, r: number, R: number, n: number, z: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, p = (t: number, q: number): [number, number, number] => [q * Math.cos(t), 1.1 + q * Math.sin(t), z]; m.quad(p(a, r), p(a, R), p(b, R), p(b, r)); } };

export const parts: Forms = {
  ...from(country, 'thatch thatch-end bare-roof bare-roof-end cobble cobble-door footing door door-to-rooms barn-door window window-small chimney scaffold reed-stack house-frame'),
  ...from(murandy, 'ladder'), ...salidarParts,
  ...from(coast, 'laundry jar'),
  // Ebou Dar's arched openings, under names of their own beside the square ones of the country.
  'arch-window': coast.window, 'arch-window-broken': coast['window-broken'], 'arch-door': coast.door, 
  'chimney-brick': { ...country['chimney-brick'], stretch: [1.4, 2, 1.4] },
  ...roof('tiles', pitched(PANTILE, pitchedSize(9, 27, 10.5))),
  ...roof('slates', pitched(SLATES, pitchedSize(9, 32, 17))),

  /** Squared stone in courses, each with its own face. */
  ashlar: {
    size: [8, 9, 0.3], stretch: [1.5, 1.4, 1.5], plain: 'bare',
    fine: (m) => { m.at(0.78).quad([-4, 0, 0.04], [4, 0, 0.04], [4, 9, 0.04], [-4, 9, 0.04]); for (let j = 0; j < 8; j++) { const n = 4 + (j % 2), h = 9 / 8, w = 8 / n; for (let i = 0; i < n; i++) { const x = -4 + i * w, o = 0.12 + 0.12 * chance(i, j + 60); m.at(0.94 + 0.13 * chance(i, j + 50)).slab(x + 0.05, j * h + 0.05, 0.04, x + w - 0.05, (j + 1) * h - 0.05, o); } } },
  },
  /** Upright bars with a band of rings, over a window on the ground floor. */
  grille: {
    size: [4.4, 6, 0.8], stretch: 1.5, plain: 'bare', keep: 0.5,
    fine: (m) => {
      for (let i = 0; i < 7; i++) { const x = -1.9 + (i * 3.8) / 6; m.at(1).box(x - 0.05, 0.1, 0.6, x + 0.05, 5.9, 0.7, 'tb'); }
      for (const y of [0.1, 2.9, 5.8]) m.box(-2.1, y, 0.55, 2.1, y + 0.1, 0.75).beam([-2, y + 0.05, 0], [-2, y + 0.05, 0.6], 0.1).beam([2, y + 0.05, 0], [2, y + 0.05, 0.6], 0.1);
      lace(m, (u, v, o) => [u, v, 0.72 + o], [-1.9, 1.9], [3, 5.8], 1.27);
    },
  },
  /** A bay of a columned walk behind iron, as on the salt merchants' houses. The dark behind it is the walk. */
  walk: {
    size: [9, 11.5, 2.4], stretch: [1.4, 1.3, 1.3], keep: 0.6,
    fine: (m) => {
      m.at(0.24).quad([-4.5, 0.5, 0.06], [4.5, 0.5, 0.06], [4.5, 10.6, 0.06], [-4.5, 10.6, 0.06]).at(1.04).box(-4.5, 0, 0, 4.5, 0.6, 2.3).box(-4.5, 10.6, 0, 4.5, 11.5, 2.3).at(0.9).box(-4.5, 10.2, 0, 4.5, 10.6, 2);
      for (const s of [-1, 1]) m.at(1).box(s * 4.5 - (s > 0 ? 0.42 : 0), 0.6, 1, s * 4.5 + (s > 0 ? 0 : 0.42), 10.2, 1.9, 'tb').at(1.08).box(s * 4.5 - (s > 0 ? 0.7 : 0), 9.4, 0.8, s * 4.5 + (s > 0 ? 0 : 0.7), 10.2, 2.1, 't').box(s * 4.5 - (s > 0 ? 0.65 : 0), 0.6, 0.85, s * 4.5 + (s > 0 ? 0 : 0.65), 1.3, 2.1, 'b');
      m.at(1.12);
      for (const y of [0.7, 5.3, 9.9]) m.box(-4.1, y, 1.35, 4.1, y + 0.16, 1.55);
      for (const x of [-4.05, -2.03, 0, 2.03, 4.05]) m.box(x - 0.07, 0.8, 1.37, x + 0.07, 9.9, 1.53, 'tb');
      lace(m, (u, v, o) => [u, v, 1.5 + o], [-4, 4], [0.9, 9.9], 2);
    },
    plain: (m) => m.at(0.62).quad([-4.5, 0.5, 1.3], [4.5, 0.5, 1.3], [4.5, 10.3, 1.3], [-4.5, 10.3, 1.3]).at(1.04).box(-4.5, 0, 0, 4.5, 0.6, 2.3).box(-4.5, 10.3, 0, 4.5, 11.5, 2.3).at(1).box(-4.5, 0.6, 1, -4.05, 10.3, 1.9, 'tb').box(4.05, 0.6, 1, 4.5, 10.3, 1.9, 'tb'),
  },
  /** A stone post with an iron ring to tie a horse to. */
  'hitch-post': {
    size: [1, 3.8, 1], stretch: 1.3,
    fine: (m) => { m.at(0.96).box(-0.4, -1, -0.4, 0.4, 3.4, 0.4, 'bt').at(1.06).box(-0.5, 3.35, -0.5, 0.5, 3.6, 0.5).at(0.95).box(-0.3, 3.6, -0.3, 0.3, 3.8, 0.3, 'b').at(0.35); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, b = a + 0.785, p = (t: number): [number, number, number] => [0.24 * Math.sin(t), 2.55 + 0.24 * Math.cos(t), 0.47]; m.beam(p(a), p(b), 0.07); } },
    plain: (m) => m.at(0.95).box(-0.42, -1, -0.42, 0.42, 3.7, 0.42, 'b'),
  },
  /** What is left of a great tree in the yard. */
  stump: {
    size: [7, 2.2, 7], stretch: 2,
    fine: (m) => { m.lathe([[3.3, -0.5], [2.7, 0.4], [2.35, 1.4], [2.4, 2], [0, 2.05]], 13, [0.8, 0.9, 1, 1.5]); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.5 * chance(i, 3), r = 3 + 0.4 * chance(i, 4); m.at(0.82 + 0.1 * (i % 2)).beam([2 * Math.cos(a), 0.9, 2 * Math.sin(a)], [r * Math.cos(a), -0.2, r * Math.sin(a)], 0.8, 0.6); } for (const r of [0.8, 1.5]) m.at(1.15).lathe([[r + 0.06, 2.06], [r, 2.09], [0, 2.09]], 13, [1.15, 1.35]); },
    plain: (m) => m.lathe([[3.3, -0.5], [2.4, 1], [2.4, 2], [0, 2.05]], 8, [0.85, 1, 1.4]),
  },

  /** A frilled ring of lace, for the White Ring. */
  'emblem-garter': {
    size: [2.6, 2.2, 0.16], stretch: 2,
    fine: (m) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832; m.at(0.94 + 0.1 * (i % 2)).plate(Array.from({ length: 7 }, (_, k): P => { const t = (k / 7) * 6.2832; return [0.84 * Math.cos(a) + 0.2 * Math.cos(t), 1.1 + 0.84 * Math.sin(a) + 0.2 * Math.sin(t)]; }), 0, 0.07 + 0.01 * (i % 2)); } hoop(m.at(1.08), 0.58, 0.82, 24, 0.13); hoop(m.at(0.72), 0.67, 0.72, 24, 0.15); },
    plain: (m) => hoop(m.at(0.98), 0.56, 1.02, 12, 0.13),
  },
  /** A barge, and the grain heaped in it. */
  'emblem-barge': { size: [2.6, 2.2, 0.16], stretch: 2, fine: (m) => { m.at(0.95).plate(hull(1), 0, 0.1).at(1.2).slab(-1.05, 0.68, 0, 1.08, 0.78, 0.14).at(0.7).slab(-0.9, 0.5, 0, 0.95, 0.55, 0.12); }, plain: (m) => m.at(0.95).plate(hull(1), 0, 0.1) },
  'emblem-grain': { size: [2.6, 2.2, 0.16], stretch: 2, fine: (m) => { m.at(0.95).plate([[-0.85, 0.76], [0.9, 0.76], [0.5, 1.35], [0.05, 1.62], [-0.45, 1.32]], 0, 0.09); for (let i = 0; i < 12; i++) { const x = -0.55 + 0.1 * i, y = 0.85 + 0.4 * chance(i, 5); m.at(1 + 0.3 * chance(i, 6)).plate([[x, y], [x + 0.1, y + 0.07], [x, y + 0.2], [x - 0.1, y + 0.07]], 0.09, 0.12); } }, plain: (m) => m.at(1).plate([[-0.85, 0.76], [0.9, 0.76], [0.05, 1.62]], 0, 0.1) },
};
