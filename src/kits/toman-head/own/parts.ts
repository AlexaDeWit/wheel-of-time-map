// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { parts as domani } from '../../domani/parts';
import { vessels } from '../../ships/vessels';
import { ownParts as tear } from '../../tear/own/parts';

export const ownParts: Forms = {
  'net-rail': tear['net-rail'], 'fish-rack': domani['fish-rack'], 'fisher-hull': vessels['fisher-hull'],
  /** A louvred ridge that lets smoke out and keeps rain from coming in. */
  louvre: {
    size: [12, 4.4, 5], stretch: [1.5, 1.3, 1.3],
    fine: (m) => {
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) m.at(0.55 + 0.08 * j).box(-5.8, 0.2 + j * 0.62, s > 0 ? 1.5 : -1.9 , 5.8, 0.55 + j * 0.62, s > 0 ? 1.9 : -1.5);
      m.at(0.2).box(-5.7, 0, -1.4, 5.7, 2.7, 1.4);
      for (const s of [-1, 1]) m.at(1).quad(...((s > 0 ? [[-6, 2.5, 2.5], [6, 2.5, 2.5], [6, 4.4, 0], [-6, 4.4, 0]] : [[6, 2.5, -2.5], [-6, 2.5, -2.5], [-6, 4.4, 0], [6, 4.4, 0]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]));
      for (const x of [-6, 6]) { const a: [number, number, number] = [x, 2.5, -2.5], b: [number, number, number] = [x, 2.5, 2.5], c: [number, number, number] = [x, 4.4, 0]; if (x > 0) m.at(0.8).tri(b, a, c); else m.at(0.8).tri(a, b, c); m.at(0.5); }
      m.at(0.5).box(-6, 2.3, -2.5, 6, 2.5, 2.5);
    },
    plain: (m) => {
      m.at(0.5).box(-5.8, 0, -1.9, 5.8, 2.6, 1.9).at(0.5).box(-6, 2.3, -2.5, 6, 2.5, 2.5);
      m.at(1).quad([-6, 2.5, 2.5], [6, 2.5, 2.5], [6, 4.4, 0], [-6, 4.4, 0]).quad([6, 2.5, -2.5], [-6, 2.5, -2.5], [-6, 4.4, 0], [6, 4.4, 0]).at(0.8).tri([6, 2.5, 2.5], [6, 2.5, -2.5], [6, 4.4, 0]).tri([-6, 2.5, -2.5], [-6, 2.5, 2.5], [-6, 4.4, 0]);
    },
  },
};
