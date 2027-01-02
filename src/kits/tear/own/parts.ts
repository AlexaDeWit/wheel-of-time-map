// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as andor } from '../../andor/parts';
import { gear as ships } from '../../ships/parts';

export const ownParts: Forms = {
  hoist: andor.hoist, 'rope-coil': ships['rope-coil'],
  /** Rough stones, three rows of them, for a wall to stand on above the mud. */
  'rubble-foot': {
    size: [12, 3.6, 0.6], stretch: [1.5, 1.3, 1.5],
    fine: (m) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const u = (((i + 1) * 7 + j * 5) % 9) / 9 - 0.5, x = -6 + i * 2 + (j % 2 ? 0.35 : 0) * (i ? 1 : 0), end = i === 5 ? 6 : -6 + (i + 1) * 2 + (j % 2 ? 0.35 : 0); m.at(0.94 + 0.18 * u).slab(x + 0.05, j * 1.2 + 0.04, 0, end - 0.05, j * 1.2 + 1.16, 0.45 + 0.14 * u); } m.at(0.6).quad([-6, 0, 0.3], [6, 0, 0.3], [6, 3.6, 0.3], [-6, 3.6, 0.3]); m.at(0.9).quad([-6, 3.6, 0.42], [6, 3.6, 0.42], [6, 3.6, 0], [-6, 3.6, 0]); },
    plain: (m) => m.at(0.94).slab(-6, 0, 0, 6, 3.6, 0.45),
  },
  /** Steps of stone with no rail, up to a door that stands high above the mud. Their top is level with y = the height. */
  'high-steps': {
    size: [6.6, 4, 6], stretch: [1.4, 1.5, 1.4],
    fine: (m) => { for (let k = 0; k < 6; k++) m.at(0.92 + 0.06 * (k % 2)).box(-3.1, -1.5, 0, 3.1, (k + 1) * (4 / 6), 6 - k, 'kb'); },
    plain: (m) => { for (let k = 0; k < 2; k++) m.at(0.95).box(-3.1, -1.5, 0, 3.1, (k + 1) * 2, 6 - k * 3, 'kb'); },
  },
  /** Nets hung over a rail between two brackets, under an upper door. */
  'net-rail': {
    size: [12, 9, 2.6], stretch: [1.5, 1.4, 1.4],
    fine: (m) => {
      for (const x of [-5.6, 5.6]) m.at(0.6).beam([x, 8.2, -0.5], [x, 8.2, 2.5], 0.35).beam([x, 6, -0.5], [x, 8, 2.2], 0.28);
      m.at(0.65).beam([-6, 8.5, 2.2], [6, 8.5, 2.2], 0.35);
      for (let i = 0; i < 20; i++) { const x = -5.4 + i * 0.57, low = 1 + 2.6 * Math.abs(Math.sin(i * 0.9)); m.at(0.95 - 0.12 * (i % 3)).beam([x, 8.6, 2.45], [x + 0.25, low, 2.3], 0.1, 0.1, false); }
      for (let j = 0; j < 7; j++) m.at(0.85).beam([-5.4, 8 - j * 0.75, 2.42], [5.5, 7.8 - j * 0.75, 2.42], 0.08, 0.08, false);
    },
    plain: (m) => { m.at(0.65).beam([-6, 8.5, 2.2], [6, 8.5, 2.2], 0.35, 0.35, false); for (const x of [-5.6, 5.6]) m.beam([x, 8.2, -0.5], [x, 8.2, 2.5], 0.35, 0.35, false); for (let i = 0; i < 7; i++) m.at(0.8).beam([-5.2 + i * 1.7, 8.6, 2.4], [-5 + i * 1.7, 1.6 + (i % 3) * 1.1, 2.3], 0.3, 0.12, false); },
  },
};
