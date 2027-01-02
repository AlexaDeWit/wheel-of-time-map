// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as andor } from '../../andor/parts';

export const ownParts: Forms = {
  hoist: andor.hoist, 'barn-door': andor['barn-door'],
  /** A cloth on four posts, to sit under on a roof. It sags a little between them. */
  shade: {
    size: [13, 8.4, 10], stretch: [1.5, 1.25, 1.4],
    fine: (m) => {
      for (const x of [-6, 6]) for (const z of [-4.6, 4.6]) m.at(0.5).beam([x, 0, z], [x, z < 0 ? 8.2 : 7.3, z], 0.35);
      const at = (i: number, j: number): [number, number, number] => [-6.4 + i * 3.2, 8.3 - j * 0.3 - 0.75 * Math.sin((Math.PI * i) / 4) * Math.sin((Math.PI * j) / 3), -4.9 + j * 3.27];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { m.at(i % 2 ? 0.92 : 1.05).quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)).quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
      for (let i = 0; i < 4; i++) { const a = at(i, 3), b = at(i + 1, 3); m.at(i % 2 ? 0.85 : 0.98).quad([a[0], a[1] - 1, a[2]], [b[0], b[1] - 1, b[2]], b, a).quad(a, b, [b[0], b[1] - 1, b[2]], [a[0], a[1] - 1, a[2]]); }
    },
    plain: (m) => { for (const x of [-6, 6]) for (const z of [-4.6, 4.6]) m.at(0.5).beam([x, 0, z], [x, 7.4, z], 0.4, 0.4, false); m.at(0.98).quad([-6.4, 8, -4.9], [-6.4, 7.1, 4.9], [6.4, 7.1, 4.9], [6.4, 8, -4.9]).quad([6.4, 8, -4.9], [6.4, 7.1, 4.9], [-6.4, 7.1, 4.9], [-6.4, 8, -4.9]); },
  },
  /** Lengths of wet cloth over poles, high enough to walk under. */
  'cloth-lines': {
    size: [16, 8.6, 9], stretch: [1.4, 1.3, 1.4],
    fine: (m) => {
      for (const x of [-7.6, 7.6]) { for (const z of [-4, 4]) m.at(0.5).beam([x, -0.6, z], [x, 8.4, z], 0.35); m.beam([x, 8.3, -4.4], [x, 8.3, 4.4], 0.35); } for (let k = 0; k < 4; k++) m.at(0.5).beam([-7.6, 8.32, -3.6 + k * 2.4], [7.6, 8.32, -3.6 + k * 2.4], 0.1, 0.1, false);
      for (let k = 0; k < 4; k++) { const z = -3.6 + k * 2.4, low = 1.6 + (k % 3) * 1.1; for (let i = 0; i < 5; i++) { const x = -7 + i * 2.8, s = i % 2 ? 0.18 : -0.18; m.at(0.9 + 0.08 * (i % 3)).quad([x, low, z + s], [x + 2.8, low, z - s], [x + 2.8, 8.3, z], [x, 8.3, z]).quad([x, low, z + s], [x, 8.3, z], [x + 2.8, 8.3, z], [x + 2.8, low, z - s]); } }
    },
    plain: (m) => { for (const x of [-7.6, 7.6]) m.at(0.5).beam([x, -0.6, 4], [x, 8.4, 4], 0.4, 0.4, false).beam([x, -0.6, -4], [x, 8.4, -4], 0.4, 0.4, false).beam([x, 8.3, -4.4], [x, 8.3, 4.4], 0.35, 0.35, false); for (let k = 0; k < 4; k++) { const z = -3.6 + k * 2.4, y = 1.6 + (k % 3) * 1.1; m.at(0.95).quad([-7, y, z], [7, y, z], [7, 8.3, z], [-7, 8.3, z]).quad([7, y, z], [-7, y, z], [-7, 8.3, z], [7, 8.3, z]); } },
  },
};
