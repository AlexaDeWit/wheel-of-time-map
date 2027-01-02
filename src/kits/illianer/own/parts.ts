// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';

export const ownParts: Forms = {
  /** Long baskets of willow for eels, hung in a row on a rail to dry. */
  'eel-traps': {
    size: [11, 7.4, 2], stretch: [1.4, 1.25, 1.3],
    fine: (m) => {
      for (const x of [-5.2, 5.2]) m.at(0.6).beam([x, 0, -0.8], [x, 7.2, 0], 0.35).beam([x, 0, 0.9], [x, 6.9, 0], 0.3);
      m.at(0.65).beam([-5.5, 6.9, 0], [5.5, 6.9, 0], 0.3);
      for (let i = 0; i < 5; i++) { const x = -4 + i * 2; m.at(0.9 + 0.1 * (i % 3)).lathe([[0.25, 1.9 + (i % 2) * 0.4], [0.5, 2.5], [0.75, 4.2], [0.6, 5.6], [0.85, 6.5], [0.5, 6.6]], 8, [0.9, 1.1, 0.9, 1.15, 0.95, 0.5], x, 0.1); }
    },
    plain: (m) => { for (const x of [-5.2, 5.2]) m.at(0.6).beam([x, 0, 0], [x, 7, 0], 0.4, 0.4, false); m.at(0.65).beam([-5.5, 6.9, 0], [5.5, 6.9, 0], 0.3, 0.3, false); for (let i = 0; i < 5; i++) m.at(0.98).lathe([[0.25, 2], [0.72, 4.2], [0.72, 6.6]], 4, [1, 1, 1], -4 + i * 2, 0.1); },
  },
  /** Cut reeds, tied in sheaves and leaned together to dry. */
  'reed-sheaves': {
    size: [9, 9.5, 5], stretch: 1.4,
    fine: (m) => { for (let i = 0; i < 5; i++) { const x = -3.4 + i * 1.7, lean = (i - 2) * -0.35; m.at(0.92 + 0.08 * (i % 3)); for (const z of [-1.5, 1.5]) for (let k = 0; k < 3; k++) m.beam([x + (k - 1) * 0.5, 0, z + (k - 1) * 0.35], [x + lean + (k - 1) * 0.35, 8.6 + 0.4 * ((i + k) % 3), z * 0.12], 0.75); m.at(0.7).box(x + lean * 0.6 - 0.8, 5.4, -0.95, x + lean * 0.6 + 0.8, 5.8, 0.95); } },
    plain: (m) => { for (let i = 0; i < 5; i++) { const x = -3.4 + i * 1.7, lean = (i - 2) * -0.35; m.at(0.97); for (const z of [-1.5, 1.5]) m.beam([x, 0, z], [x + lean, 9, z * 0.12], 1.5, 1.2, false); } },
  },
};
