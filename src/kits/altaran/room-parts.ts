// What stands in the rooms of Ebou Dar, beside the furniture that all peoples share. From the books: shutters pierced all over with
// winding patterns, stoves of white tile, bins of slats in the cellar, flutes and a drum held between the knees, evergreen over the
// windows for Swovan Night. How each is made is ours.
import { bare, post, two } from '../furniture/fine-parts';
import type { Forms } from '../format';
import { chance, type V } from '../model';
import { arch, lace } from './curves';

const WALL = (u: number, v: number, o: number): V => [u, v, o];
/** Half the width, at each height, of a hole with a round head: see `Hole.arch` in ../rooms.ts. */
const round = (w: number, spring: number, rise: number) => (y: number) => (y <= spring ? w / 2 : y >= spring + rise ? 0 : (w / 2) * Math.sqrt(1 - ((y - spring) / rise) ** 2));

const forms: Forms = {
  /** Shutters of pierced wood for a wide window, seen from within. */
  'pierced-shutters': two([7.6, 9.4, 0.3], (m, rich) => {
    const half = round(7.6, 5.5, 3.9); lace(m.at(0.95), WALL, [-3.8, 3.8], [0, 9.3], rich ? 1.02 : 1.9, half, 0.22);
    for (const x of [-3.72, -1.27, 1.27, 3.72]) { const top = Math.abs(x) > 3 ? 5.6 : 9; m.at(1.05).slab(x - 0.1, 0, 0, x + 0.1, top, 0.2); }
    for (const y of [0, 3.1]) m.at(1.05).slab(-3.8, y, 0, 3.8, y + 0.2, 0.2);
  }),
  /** The door of a house that one can walk into, painted flat: its planks under a pointed arch, in a moulded frame. */
  'door-to-rooms': two([5.2, 9, 0.3], (m, rich) => {
    const n = rich ? 7 : 2, z = (pts: ReturnType<typeof arch>, at: number, tone: number) => m.at(tone).plate(pts, at, at);
    z(arch(5.1, 5.6, 3.28, n), 0.02, 1.02); z(arch(3.9, 5.6, 2.5, n), 0.05, 0.92);
    if (rich) { for (let i = 1; i < 6; i++) m.at(0.55).quad([-1.95 + i * 0.65 - 0.025, 0.1, 0.07], [-1.95 + i * 0.65 + 0.025, 0.1, 0.07], [-1.95 + i * 0.65 + 0.025, 5.6, 0.07], [-1.95 + i * 0.65 - 0.025, 5.6, 0.07]); for (const y of [1.2, 3.3, 5.4]) m.at(0.72).quad([-1.95, y, 0.09], [1.95, y, 0.09], [1.95, y + 0.3, 0.09], [-1.95, y + 0.3, 0.09]); }
  }, 1.4),
  /** That door's leaf, which swings. Its back is at z = 0. */
  'door-pointed': two([3.9, 8.1, 0.3], (m) => { const o = arch(3.9, 5.6, 2.5, 7); m.at(0.92).plate(o, 0, 0.16, true); for (const y of [1.2, 3.3, 5.4]) for (const [a, b] of [[0.16, 0.26], [-0.1, 0]] as const) m.at(0.7).slab(-1.9, y, a, 1.9, y + 0.3, b); m.at(0.4).box(-1.6, 3.9, 0.16, -1.35, 4.3, 0.36, ''); }, 1.5),
  /** A stove walled with white tiles. Its plate and its door are of iron: `stove-iron`. */
  'tile-stove': two([4, 3, 3], (m) => {
    m.at(0.62).box(-1.9, 0, -1.4, 1.9, 0.35, 1.4, 'b').at(0.72).box(-1.98, 0.35, -1.48, 1.98, 2.8, 1.48, 'b');
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const x = -1.95 + i * 0.65, y = 0.38 + j * 0.6; if (j < 3 && j && (i === 2 || i === 3)) continue; m.at(0.98 + 0.08 * chance(i, j)).slab(x + 0.03, y, 1.48, x + 0.62, y + 0.56, 1.5); }
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const z = -1.44 + i * 0.72, y = 0.38 + j * 0.6; m.at(0.96 + 0.08 * chance(i, j + 9)).box(s * 1.99 - 0.02, y, z + 0.03, s * 1.99 + 0.02, y + 0.56, z + 0.69, ''); }
  }),
  'stove-iron': two([4, 3.1, 3.1], (m, rich) => { m.at(1).box(-2.05, 2.8, -1.5, 2.05, 2.96, 1.52); for (const x of [-1, 1]) m.at(0.6).lathe([[0.62, 2.97], [0.5, 2.98], [0, 2.98]], rich ? 16 : 7, undefined, x, 0); m.at(0.85).slab(-0.62, 0.95, 1.5, 0.62, 2.1, 1.56).at(1.3).slab(0.3, 1.5, 1.56, 0.5, 1.6, 1.66); }),
  /** A bin of slats on feet, for roots. What lies in it is `roots-heap`. */
  'slat-bin': two([5, 5, 3.4], (m) => { for (const x of [-2.4, 2.4]) for (const z of [-1.6, 1.6]) m.at(0.85).box(x - 0.12, 0, z - 0.12, x + 0.12, 5, z + 0.12); for (let i = 0; i < 6; i++) { const y = 0.7 + i * 0.72; for (const z of [-1.55, 1.55]) m.at(0.95 + 0.1 * chance(i, 2)).box(-2.4, y, z - 0.05, 2.4, y + 0.46, z + 0.05); for (const x of [-2.35, 2.35]) m.at(0.9 + 0.1 * chance(i, 5)).box(x - 0.05, y, -1.6, x + 0.05, y + 0.46, 1.6); } m.at(0.7).box(-2.4, 0.62, -1.6, 2.4, 0.72, 1.6); }),
  'roots-heap': two([4.5, 4.4, 3], (m, rich) => { for (let i = 0, n = rich ? 38 : 14; i < n; i++) { const x = 4.1 * (chance(i, 1) - 0.5), z = 2.6 * (chance(i, 2) - 0.5), r = 0.24 + 0.1 * chance(i, 3); m.at(0.85 + 0.3 * chance(i, 4)).stone(x, 3.6 + 0.6 * (1 - Math.abs(x) / 2.2) * (1 - Math.abs(z) / 1.6) * 1.1, z, r, r * 0.8, 6); } m.at(0.6).box(-2.2, 0.75, -1.45, 2.2, 3.7, 1.45, 'b'); }),
  /** A full sack, tied at its neck. */
  sack: two([1.6, 2, 1.3], (m, rich) => m.at(1).lathe([[0.5, 0], [0.72, 0.2], [0.76, 0.7], [0.6, 1.3], [0.2, 1.62], [0.16, 1.7], [0.32, 1.98], [0, 1.9]], rich ? 8 : 5, [0.8, 0.95, 1.05, 1, 0.75, 0.7, 1.1, 0.9])),
  crate: two([2.6, 2.1, 2.2], (m) => { m.at(0.82).box(-1.22, 0.05, -1.02, 1.22, 2.02, 1.02, 'b'); for (let i = 0; i < 4; i++) { const y = 0.02 + i * 0.52; for (const z of [1.02, -1.1]) m.at(0.95 + 0.12 * chance(i, 7)).slab(-1.3, y, z, 1.3, y + 0.46, z + 0.08); for (const x of [-1.26, 1.26]) m.at(0.92 + 0.1 * chance(i, 8)).box(x - 0.04, y, -1.02, x + 0.04, y + 0.46, 1.02, ''); } for (const x of [-1.1, 1.1]) for (const z of [1.1, -1.14]) m.at(0.8).slab(x - 0.14, 0, z, x + 0.14, 2.08, z + 0.04); m.at(1.02).box(-1.3, 2, -1.1, 1.3, 2.1, 1.1); }),
  /** A small drum with a waist, to be held between the knees, and its skins. */
  'knee-drum': two([1.1, 1.5, 1.1], (m, rich) => m.at(1).lathe([[0.42, 0], [0.5, 0.1], [0.28, 0.72], [0.52, 1.36], [0.5, 1.48], [0, 1.48]], rich ? 14 : 7, [0.7, 1, 0.85, 1, 1.35, 1.35])),
  flute: two([2, 0.16, 0.16], (m) => { m.at(1).beam([-1, 0.08, 0], [1, 0.08, 0], 0.1); for (let i = 0; i < 6; i++) m.at(0.3).box(-0.1 + i * 0.15, 0.13, -0.02, -0.06 + i * 0.15, 0.145, 0.02); }),
  /** Dice, a leather cup and some coin. */
  dice: two([1.3, 0.45, 1], (m, rich) => { m.at(0.75).lathe([[0.2, 0], [0.24, 0.42], [0.18, 0.42], [0.16, 0.1]], rich ? 10 : 5, undefined, -0.42, 0.1); for (let i = 0; i < 5; i++) { const x = 0.05 + 0.5 * chance(i, 1), z = -0.35 + 0.7 * chance(i, 2); m.at(1.5).box(x - 0.045, 0, z - 0.045, x + 0.045, 0.09, z + 0.045); } }),
  /** A hand of cards, and the rest face down. */
  cards: two([1.6, 0.1, 1.2], (m) => { m.at(0.75).box(-0.18, 0, -0.5, 0.14, 0.08, -0.05, 'b'); for (let i = 0; i < 9; i++) { const x = -0.7 + 1.4 * chance(i, 1), z = -0.1 + 0.6 * chance(i, 2), a = chance(i, 3) * 3, c = 0.13 * Math.cos(a), d = 0.13 * Math.sin(a), y = 0.01 + i * 0.004; m.at(0.9 + 0.25 * chance(i, 4)).quad([x - c - d * 1.4, y, z - d + c * 1.4], [x + c - d * 1.4, y, z + d + c * 1.4], [x + c + d * 1.4, y, z + d - c * 1.4], [x - c + d * 1.4, y, z - d - c * 1.4]); } }),
  coins: two([0.8, 0.2, 0.6], (m, rich) => { for (let i = 0; i < 9; i++) { const x = -0.32 + 0.64 * chance(i, 3), z = -0.22 + 0.44 * chance(i, 6), h = 0.03 * (1 + Math.floor(4 * chance(i, 9))); m.at(0.95 + 0.3 * chance(i, 5)).lathe([[0.075, 0], [0.075, h], [0, h]], rich ? 8 : 4, undefined, x, z); } }),
  /** A branch of pine to tie over a window, a little bedraggled. */
  'pine-branch': two([8, 1.9, 0.8], (m, rich) => { m.at(0.5).beam([-3.9, 0.9, 0.2], [3.9, 1.2, 0.2], 0.1); for (let i = 0, n = rich ? 90 : 30; i < n; i++) { const x = -3.9 + (7.8 * i) / n, s = i % 2 ? 1 : -1, l = 0.5 + 0.5 * chance(i, 1), y = 0.9 + 0.3 * ((x + 3.9) / 7.8), e: V = [x + 0.35 * (0.4 + chance(i, 3)), y + s * l - 0.15, 0.15 + 0.6 * chance(i, 2)]; m.at(0.75 + 0.5 * chance(i, 4)).tri([x - 0.12, y, 0.2], [x + 0.12, y, 0.24], e).tri([x + 0.12, y, 0.24], [x - 0.12, y, 0.2], e); } }),
  /** A fish baked in a golden crust, on its platter. */
  'gilded-fish': two([1.6, 0.3, 0.9], (m, rich) => m.at(1).lathe([[0.3, 0.05], [0.34, 0.14], [0.2, 0.24], [0, 0.26]], rich ? 12 : 6, undefined, -0.1, 0).at(0.9).tri([0.18, 0.12, 0], [0.62, 0.12, 0.26], [0.62, 0.12, -0.26]).tri([0.18, 0.13, 0], [0.62, 0.13, -0.26], [0.62, 0.13, 0.26]).at(0.25).box(-0.34, 0.2, 0.06, -0.29, 0.23, 0.11)),
  /** A narrow bed with its clothes on. */
  'narrow-bed': two([3.4, 3.2, 6.8], (m, rich) => { for (const x of [-1.55, 1.55]) for (const [z, h] of [[-3.3, 3.2], [3.3, 2]] as const) if (rich) post(m, x, z, 0.13, h, 8); else m.at(0.9).box(x - 0.1, 0, z - 0.1, x + 0.1, h, z + 0.1); m.at(0.85).box(-1.6, 0.9, -3.3, 1.6, 1.25, 3.3).at(0.95).box(-1.5, 1.3, -3.36, 1.5, 2.9, -3.24).box(-1.5, 1.2, 3.24, 1.5, 1.8, 3.36); }),
  'narrow-bedding': two([3, 1, 6.4], (m) => m.at(1).box(-1.45, 0, -3.1, 1.45, 0.55, 3.1).at(1.1).box(-1.2, 0.55, -3, 1.2, 0.95, -1.7)),
  'iron-chest': two([4.4, 2.5, 2.4], (m) => { m.at(0.9).box(-2.1, 0, -1.1, 2.1, 1.7, 1.1, 'b').at(1).box(-2.15, 1.7, -1.15, 2.15, 2.4, 1.15); }),
  /** The bands and the lock of `iron-chest`. */
  'iron-straps': two([4.4, 2.5, 2.4], (m) => { for (const x of [-1.5, 0, 1.5]) m.at(0.9).slab(x - 0.16, 0, 1.1, x + 0.16, 2.44, 1.2).box(x - 0.16, 2.38, -1.17, x + 0.16, 2.46, 1.2); m.at(1.3).slab(-0.32, 1.2, 1.2, 0.32, 1.9, 1.28); for (const x of [-2.18, 2.1]) m.at(0.9).box(x, 0, -1.16, x + 0.08, 2.44, 1.18); }),
};
export const roomParts: Forms = bare(forms);
