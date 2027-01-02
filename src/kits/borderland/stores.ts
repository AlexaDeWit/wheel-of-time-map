// What the stores and smithies of all four Borderlands share.
import type { Forms } from '../format';
import { parts as andor } from '../andor/parts';

export const stores: Forms = {
  hoist: andor.hoist, 'barn-door': andor['barn-door'],
  /** Skins stretched on a rail to dry: some small, one the size of a bear. */
  pelts: {
    size: [13, 7.6, 1.6], stretch: 1.45,
    fine: (m) => {
      for (const x of [-6.2, 6.2]) m.at(0.55).beam([x, 0, -0.5], [x, 7.5, 0], 0.35).beam([x, 0, 0.7], [x, 6.8, 0], 0.3);
      m.at(0.6).beam([-6.5, 7.2, 0], [6.5, 7.2, 0], 0.35);
      ([[-4.6, 1.2, 3], [-1.1, 1.9, 5.8], [2.7, 1.3, 3.6], [5.1, 0.9, 2.4]] as const).forEach(([x, w, h], k) => {
        const ring: [number, number][] = [[x - w * 0.5, 7.1], [x + w * 0.5, 7.1], [x + w * 0.62, 7.1 - h * 0.2], [x + w, 7.1 - h * 0.28], [x + w * 0.72, 7.1 - h * 0.45], [x + w * 0.8, 7.1 - h * 0.78], [x + w * 1.02, 7.1 - h], [x + w * 0.4, 7.1 - h * 0.92], [x, 7.1 - h * 1.02], [x - w * 0.4, 7.1 - h * 0.92], [x - w * 1.02, 7.1 - h], [x - w * 0.8, 7.1 - h * 0.78], [x - w * 0.72, 7.1 - h * 0.45], [x - w, 7.1 - h * 0.28], [x - w * 0.62, 7.1 - h * 0.2]];
        m.at(0.75 + 0.12 * (k % 3)).plate([...ring].reverse().map(([u, v]) => [u, v] as [number, number]), 0.28, 0.12);
      });
    },
    plain: (m) => { for (const x of [-6.2, 6.2]) m.at(0.55).beam([x, 0, 0], [x, 7.5, 0], 0.4, 0.4, false); m.at(0.6).beam([-6.5, 7.2, 0], [6.5, 7.2, 0], 0.35, 0.35, false); for (const [x, w, h] of [[-4.6, 1, 3], [-1.1, 1.6, 5.8], [2.7, 1.1, 3.6], [5.1, 0.8, 2.4]] as const) m.at(0.85).box(x - w, 7.1 - h, 0.1, x + w, 7.1, 0.3); },
  },
  /** An anvil on its block, and the tongs beside it. */
  anvil: {
    size: [3.4, 3.4, 2.2], stretch: 1.3,
    fine: (m) => m.at(1).lathe([[1, 0], [0.95, 1.9], [0, 1.9]], 9).at(0.5).box(-0.5, 1.9, -0.35, 0.5, 2.5, 0.35).box(-1, 2.5, -0.45, 1, 3.3, 0.45).beam([1, 2.95, 0], [1.7, 3.05, 0], 0.4).box(-0.45, 1.9, 0.7, -0.25, 3.2, 0.9),
    plain: (m) => m.at(1).lathe([[1, 0], [0.95, 1.9], [0, 1.9]], 6).at(0.5).box(-0.5, 1.9, -0.35, 0.5, 2.5, 0.35).box(-1, 2.5, -0.45, 1.7, 3.3, 0.45),
  },
};
