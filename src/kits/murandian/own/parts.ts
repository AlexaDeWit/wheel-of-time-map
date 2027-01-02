// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as rivers } from '../../two-rivers/parts';

export const ownParts: Forms = {
  boards: rivers.boards,
  /** Three wheels leaning on a wall, one of them without its rim. */
  wheels: {
    size: [11, 4.8, 2], stretch: 1.3,
    fine: (m) => [-3.4, 0.4, 3.8].forEach((x, k) => {
      const at = (r: number, a: number, z: number): [number, number, number] => [x + r * Math.cos(a), 2.3 + r * Math.sin(a), z + 1.5 - (0.3 * (2.3 + r * Math.sin(a)))];
      if (k !== 1) for (let i = 0; i < 12; i++) { const a = (i * 6.2832) / 12, c = ((i + 1) * 6.2832) / 12; m.at(0.95).quad(at(1.9, a, 0.2), at(2.3, a, 0.2), at(2.3, c, 0.2), at(1.9, c, 0.2)); m.at(0.75).quad(at(2.3, a, -0.1), at(2.3, c, -0.1), at(2.3, c, 0.2), at(2.3, a, 0.2)); }
      for (let i = 0; i < 8; i++) { const a = (i * 6.2832) / 8; m.at(0.85).beam(at(0.3, a, 0.1), at(k === 1 ? 1.8 : 2, a, 0.1), 0.22, 0.22, false); }
      m.at(1).beam(at(0, 0, -0.1), at(0, 0, 0.5), 0.8);
    }),
    plain: (m) => [-3.4, 0.4, 3.8].forEach((x, k) => { m.at(0.8).beam([x - 2, 2.3, 0.9], [x + 2, 2.3, 0.9], 0.35, 0.35, false).beam([x, 0.2, 1.5], [x, 4.4, 0.3], 0.35, 0.35, false); if (k !== 1) m.at(0.9).beam([x - 1.6, 0.7, 1.4], [x + 1.6, 3.9, 0.5], 0.3, 0.3, false).beam([x + 1.6, 0.7, 1.4], [x - 1.6, 3.9, 0.5], 0.3, 0.3, false); }),
  },
};
