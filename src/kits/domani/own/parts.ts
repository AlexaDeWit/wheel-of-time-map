// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as andor } from '../../andor/parts';
import { walls } from '../../walls';
import { ownParts as ebou } from '../../altaran/own/parts';

export const ownParts: Forms = {
  // For the one old fort.
  'ashlar-vast': walls['ashlar-vast'], 'ashlar-great': walls['ashlar-great'], batter: walls.batter, battlement: walls.battlement, corbels: walls.corbels, arrowslit: walls.arrowslit, archway: walls.archway, 'gate-leaf': walls['gate-leaf'],
  hoist: andor.hoist, 'cloth-lines': ebou['cloth-lines'],
  /** A basket with something ground heaped up in it. */
  heap: {
    size: [2.6, 3.4, 2.6], stretch: 1.4,
    fine: (m) => m.at(0.55).lathe([[0.9, 0], [1.3, 1.9], [1.25, 2.1]], 12).at(1.05).lathe([[1.25, 2], [0.55, 3], [0, 3.4]], 12, [1, 1.1, 1.15]),
    plain: (m) => m.at(0.6).lathe([[0.95, 0], [1.3, 2]], 5).at(1.05).lathe([[1.3, 2], [0, 3.4]], 5),
  },
  /** A stair against a wall, with a roof of its own over it: up to a door one floor higher. It climbs towards +x. */
  'roofed-stair': {
    size: [20, 19, 5], stretch: [1.35, 1.3, 1.3],
    fine: (m) => {
      for (let i = 0; i < 14; i++) m.at(0.9 + 0.08 * (i % 2)).box(-9.6 + i * 1.05, i * 0.72 + 0.35, 0.1, -8.5 + i * 1.05, i * 0.72 + 0.72, 4.4);
      m.at(0.95).box(5, 9.6, 0.1, 9.8, 10.1, 4.4);
      m.at(0.8).beam([-9.6, 0, 4.4], [5.2, 9.9, 4.4], 0.5);
      for (const [x, y] of [[-9.6, 0], [-4.7, 0], [0.2, 0], [5.1, 0], [9.6, 0]] as const) m.at(0.75).beam([x, y, 4.5], [x, Math.min(17.2, 9.2 + Math.max(0, x + 9.6) * 0.62), 4.5], 0.4);
      for (const h of [2.9]) m.at(0.85).beam([-9.6, h, 4.5], [5.1, 9.9 + h, 4.5], 0.3).beam([5.1, 9.9 + h, 4.5], [9.7, 9.9 + h, 4.5], 0.3);
      for (const [a, b] of [[[-10, 8.9], [3.9, 17.6]], [[3.9, 17.6], [10, 17.6]]] as const) m.at(1).quad([a[0], a[1], 5], [b[0], b[1], 5], [b[0], b[1] + 1.3, 0], [a[0], a[1] + 1.3, 0]).at(0.6).quad([b[0], b[1] - 0.3, 5], [a[0], a[1] - 0.3, 5], [a[0], a[1] + 1, 0], [b[0], b[1] + 1, 0]).at(0.85).quad([a[0], a[1] - 0.3, 5], [b[0], b[1] - 0.3, 5], [b[0], b[1], 5], [a[0], a[1], 5]);
    },
    plain: (m) => {
      m.at(0.94).quad([-9.6, 0.6, 4.4], [5.2, 10.1, 4.4], [5.2, 10.1, 0.1], [-9.6, 0.6, 0.1]).at(0.8).quad([-9.6, 0, 4.4], [5.2, 9.5, 4.4], [5.2, 10.1, 4.4], [-9.6, 0.6, 4.4]).at(0.95).box(5, 9.6, 0.1, 9.8, 10.1, 4.4);
      for (const x of [-9.6, -4.7, 0.2, 5.1, 9.6]) m.at(0.75).beam([x, 0, 4.5], [x, Math.min(17.2, 9.2 + (x + 9.6) * 0.62), 4.5], 0.4, 0.4, false);
      m.at(0.85).beam([-9.6, 2.9, 4.5], [5.1, 12.8, 4.5], 0.3, 0.3, false).beam([5.1, 12.8, 4.5], [9.7, 12.8, 4.5], 0.3, 0.3, false);
      for (const [a, b] of [[[-10, 8.9], [3.9, 17.6]], [[3.9, 17.6], [10, 17.6]]] as const) m.at(1).quad([a[0], a[1], 5], [b[0], b[1], 5], [b[0], b[1] + 1.3, 0], [a[0], a[1] + 1.3, 0]).at(0.6).quad([b[0], b[1] - 0.3, 5], [a[0], a[1] - 0.3, 5], [a[0], a[1] + 1, 0], [b[0], b[1] + 1, 0]);
    },
  },
};
