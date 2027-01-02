// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as andor } from '../../andor/parts';

const wheel = (sides: number): [number, number][] => Array.from({ length: sides }, (_, i) => [1.9 * Math.cos((i * 6.2832) / sides), 1.9 * Math.sin((i * 6.2832) / sides)]);
export const ownParts: Forms = {
  hoist: andor.hoist, shopfront: andor.shopfront, 'coach-arch': andor['coach-arch'], 'coach-doors': andor['coach-doors'],
  /** A stone on its edge that a mule walks round a basin, to crush olives. */
  'olive-mill': {
    size: [9, 6.4, 9], stretch: 1.3,
    fine: (m) => {
      m.at(0.95).lathe([[3.6, 0], [3.6, 1.7], [3.9, 1.8], [3.9, 2.2], [3.2, 2.2], [3, 1.6], [0, 1.6]], 16, [0.9, 1.05, 1, 1.1, 0.8, 0.85]);
      const ring = wheel(14);
      for (const [z, turn] of [[2.5, 1], [1.6, -1]] as const) for (let i = 1; i < 13; i++) { const a = ring[0], b = ring[i], c = ring[i + 1], v = (q: [number, number]): [number, number, number] => [q[0], q[1] + 3.5, z]; if (turn > 0) m.at(1.05).tri(v(a), v(b), v(c)); else m.at(0.9).tri(v(a), v(c), v(b)); }
      for (let i = 0; i < 14; i++) { const a = ring[i], b = ring[(i + 1) % 14]; m.at(0.85 + 0.15 * (i % 2)).quad([a[0], a[1] + 3.5, 1.6], [b[0], b[1] + 3.5, 1.6], [b[0], b[1] + 3.5, 2.5], [a[0], a[1] + 3.5, 2.5]); }
      m.at(0.6).beam([0, 1.6, 0], [0, 6.3, 0], 0.5).beam([0, 3.5, 0], [0, 3.5, 4.5], 0.4).beam([-4.4, 5.6, 0], [0, 5.6, 0], 0.3);
    },
    plain: (m) => { m.at(0.95).lathe([[3.8, 0], [3.8, 2.2], [0, 2]], 8).box(-1.5, 1.9, 1.6, 1.5, 5.2, 2.5); m.at(0.6).beam([0, 1.6, 0], [0, 6.3, 0], 0.5, 0.5, false).beam([0, 3.5, 2.4], [0, 3.5, 4.5], 0.4, 0.4, false).beam([-4.4, 5.6, 0], [0, 5.6, 0], 0.3, 0.3, false); },
  },
};
