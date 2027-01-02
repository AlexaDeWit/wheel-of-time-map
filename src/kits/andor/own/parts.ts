// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as west } from '../../two-rivers/parts';

export const ownParts: Forms = {
  jetty: west.jetty, sacks: west.sacks,
  /** Slats on a roof's ridge that let out steam or damp, under a small roof of their own. The ridge runs along x. */
  vent: {
    size: [9, 6.4, 5], stretch: [1.4, 1.2, 1.3],
    fine: (m) => {
      m.at(0.55).box(-4, 0, -1.9, 4, 4, 1.9, 'bt');
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) m.at(1 - 0.03 * (i % 2)).beam([-4, 0.6 + i * 0.6, s * 2.05], [4, 0.6 + i * 0.6, s * 2.05], 0.12, 0.5, false);
        for (const x of [-4, 0, 4]) m.at(0.92).box(x - 0.22, 0, s > 0 ? 1.8 : -2.3, x + 0.22, 4.1, s > 0 ? 2.3 : -1.8, 'bt');
      }
      roof(m);
    },
    plain: (m) => { m.at(0.72).box(-4, 0, -2.1, 4, 4, 2.1, 'bt'); roof(m); },
  },
  /** Iron rails before a house, with a gap where its step is. */
  rails: {
    size: [8, 3.6, 0.5], stretch: [1.4, 1.2, 1.3],
    fine: (m) => { for (let i = 0; i <= 12; i++) { const x = -3.9 + i * 0.65; m.at(0.9).beam([x, 0, 0], [x, 3.3, 0], 0.11, 0.11, false).lathe([[0.1, 3.25], [0.13, 3.4], [0, 3.6]], 4, undefined, x, 0); } for (const y of [0.5, 3]) m.at(1).beam([-4, y, 0], [4, y, 0], 0.16, 0.2); },
    plain: (m) => { for (let i = 0; i <= 4; i++) { const x = -3.9 + i * 1.95; m.at(0.9).beam([x, 0, 0], [x, 3.5, 0], 0.16, 0.16, false); } for (const y of [0.5, 3]) m.at(1).beam([-4, y, 0], [4, y, 0], 0.16, 0.2, false); },
  },
  /** A half-round window with bars like a fan, over a door. */
  fanlight: {
    size: [4.8, 2.5, 0.5], stretch: 1.3,
    fine: (m) => {
      const at = (i: number, r: number, z: number): [number, number, number] => [r * Math.cos((i / 10) * Math.PI), r * Math.sin((i / 10) * Math.PI), z];
      for (let i = 0; i < 10; i++) { m.at(0.25).tri([0, 0, 0.1], at(i, 2, 0.1), at(i + 1, 2, 0.1)); m.at(1).quad(at(i, 2, 0.45), at(i, 2.4, 0.45), at(i + 1, 2.4, 0.45), at(i + 1, 2, 0.45)).at(0.85).quad(at(i, 2.4, 0), at(i + 1, 2.4, 0), at(i + 1, 2.4, 0.45), at(i, 2.4, 0.45)).at(0.7).quad(at(i, 2, 0.1), at(i, 2, 0.45), at(i + 1, 2, 0.45), at(i + 1, 2, 0.1)); }
      for (let i = 2; i < 9; i += 2) m.at(0.95).beam([0, 0, 0.18], at(i, 2, 0.18), 0.1, 0.1, false);
      m.at(1).slab(-2.4, -0.1, 0, 2.4, 0.12, 0.5);
    },
    plain: (m) => { const at = (i: number, r: number, z: number): [number, number, number] => [r * Math.cos((i / 6) * Math.PI), r * Math.sin((i / 6) * Math.PI), z]; for (let i = 0; i < 6; i++) m.at(0.3).tri([0, 0, 0.1], at(i, 2, 0.1), at(i + 1, 2, 0.1)).at(1).quad(at(i, 2, 0.4), at(i, 2.4, 0.4), at(i + 1, 2.4, 0.4), at(i + 1, 2, 0.4)); m.at(1).slab(-2.4, -0.1, 0, 2.4, 0.12, 0.5); },
  },
};
function roof(m: { at(t: number): typeof m; quad(...p: [number, number, number][]): typeof m; tri(...p: [number, number, number][]): typeof m }) {
  m.at(1.05).quad([-4.5, 3.9, 2.5], [4.5, 3.9, 2.5], [4.5, 6.4, 0], [-4.5, 6.4, 0]).at(0.95).quad([4.5, 3.9, -2.5], [-4.5, 3.9, -2.5], [-4.5, 6.4, 0], [4.5, 6.4, 0]).at(0.8).tri([4.5, 3.9, 2.5], [4.5, 3.9, -2.5], [4.5, 6.4, 0]).tri([-4.5, 3.9, -2.5], [-4.5, 3.9, 2.5], [-4.5, 6.4, 0]).at(0.5).quad([-4.5, 3.9, -2.5], [4.5, 3.9, -2.5], [4.5, 3.9, 2.5], [-4.5, 3.9, 2.5]);
}
