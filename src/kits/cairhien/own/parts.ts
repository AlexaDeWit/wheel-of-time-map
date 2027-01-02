// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as andor } from '../../andor/parts';

export const ownParts: Forms = {
  hoist: andor.hoist, 'barn-door': andor['barn-door'],
  /** A gateway wide enough for a cart: square piers and a lintel in three steps, with two studded leaves shut in it. */
  'court-gate': {
    size: [15, 14, 1.6], stretch: [1.3, 1.3, 1.5],
    fine: (m) => {
      for (const s of [-1, 1]) { const a = s < 0 ? -7.2 : 5, b = a + 2.2; for (let k = 0; k < 5; k++) m.at(0.96 + 0.05 * (k % 2)).slab(a, k * 2.1 + 0.05, 0, b, (k + 1) * 2.1 - 0.05, 1.1); m.at(1.06).slab(a - 0.2, 0, 0, b + 0.2, 1, 1.4); }
      m.at(1).slab(-7.2, 10.5, 0, 7.2, 11.8, 1.1).at(1.07).slab(-7.5, 11.8, 0, 7.5, 12.5, 1.6).at(1).slab(-4.6, 12.5, 0, 4.6, 13.3, 1.1).at(1.07).slab(-2.4, 13.3, 0, 2.4, 14, 0.9);
      for (const s of [-1, 1]) { const a = s < 0 ? -5 : 0.06, b = a + 4.94; m.at(0.34).quad([a, 0, 0.12], [b, 0, 0.12], [b, 10.5, 0.12], [a, 10.5, 0.12]); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) m.at(0.4 + 0.05 * ((i + j) % 2)).slab(a + 0.25 + i * 2.35, 0.3 + j * 2.55, 0.12, a + 2.35 + i * 2.35, 2.55 + j * 2.55, 0.36); }
    },
    plain: (m) => { for (const s of [-1, 1]) m.at(1).slab(s < 0 ? -7.2 : 5, 0, 0, s < 0 ? -5 : 7.2, 10.5, 1.1); m.at(1.03).slab(-7.4, 10.5, 0, 7.4, 12.5, 1.4).slab(-3.6, 12.5, 0, 3.6, 13.8, 1).at(0.37).quad([-5, 0, 0.25], [5, 0, 0.25], [5, 10.5, 0.25], [-5, 10.5, 0.25]); },
  },
  /** Three narrow slits under one lintel, to let air in and keep birds and hands out. */
  slits: {
    size: [7, 4.6, 0.6], stretch: [1.5, 1.5, 1.4],
    fine: (m) => { m.at(1.05).slab(-3.5, 3.9, 0, 3.5, 4.6, 0.6).slab(-3.5, 0, 0, 3.5, 0.5, 0.5); for (const x of [-3.5, -1.55, 0.95, 2.9]) m.at(0.98).slab(x, 0.5, 0, x + 0.6, 3.9, 0.4); for (const x of [-2.2, 0, 2.2]) m.at(0.2).quad([x - 0.95, 0.5, 0.06], [x + 0.95, 0.5, 0.06], [x + 0.95, 3.9, 0.06], [x - 0.95, 3.9, 0.06]); },
    plain: (m) => m.at(0.95).slab(-3.5, 0, 0, 3.5, 4.6, 0.3).at(0.25).quad([-2.9, 0.5, 0.34], [2.9, 0.5, 0.34], [2.9, 3.9, 0.34], [-2.9, 3.9, 0.34]),
  },
  /** A lord's colours, as slashes across a long dark cloth on a rod. The cloth is a tenth as bright as the slashes. */
  slashes: {
    size: [2.4, 10, 0.5], stretch: [1.5, 1.5, 1.5],
    fine: (m) => { m.at(0.7).beam([-1.2, 9.85, 0.25], [1.2, 9.85, 0.25], 0.18, 0.18).at(0.1).slab(-0.95, 0.3, 0.14, 0.95, 9.8, 0.24); for (let i = 0; i < 6; i++) m.at(1 - 0.04 * (i % 2)).slab(-0.95, 1.1 + i * 1.45, 0.2, 0.95, 1.65 + i * 1.45, 0.3); m.at(0.3).slab(-0.95, 0, 0.12, 0.95, 0.3, 0.3); },
    plain: (m) => { m.at(0.1).slab(-0.95, 0, 0.1, 0.95, 9.9, 0.24); for (let i = 0; i < 6; i++) m.at(1).slab(-0.95, 1.1 + i * 1.45, 0.2, 0.95, 1.65 + i * 1.45, 0.3); },
  },
};
