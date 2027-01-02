// Animals at rest: they stand, lie or crouch, as nothing here moves. All face +x. Their names begin with `beast-`, so a ruin
// has none. Their shapes are in ../beasts.
import { still } from '../beasts/still';
import type { Form, Forms } from '../format';
import type { Model, V } from '../model';
import { limb } from './shapes';

type Line = [number, number, number, number, number][];
const form = (size: Form['size'], draw: (m: Model, rich: boolean) => void, stretch: Form['stretch'] = 1.3): Form => ({ size, stretch, fine: (m) => draw(m, true), plain: (m) => draw(m, false) });
/** A long thin piece in few triangles. */
const rod = (m: Model, a: V, b: V, high: number, wide = high) => m.beam(a, b, high, wide, false);

const horse = (grazing: boolean) => (m: Model, rich: boolean) => {
  const neck: Line = grazing ? [[1.7, 5, 0, 0.42, 0.8], [2.7, 4.4, 0, 0.34, 0.6], [3.5, 3, 0, 0.27, 0.45]] : [[1.7, 5.1, 0, 0.42, 0.85], [2.6, 6.1, 0, 0.33, 0.62], [3.15, 6.95, 0, 0.27, 0.46]];
  const head: Line = grazing ? [[3.4, 3, 0, 0.27, 0.42], [3.8, 2, 0, 0.29, 0.42], [4.1, 0.9, 0, 0.2, 0.28]] : [[3, 7.05, 0, 0.27, 0.42], [3.75, 6.75, 0, 0.29, 0.44], [4.65, 6, 0, 0.2, 0.27]];
  if (!rich) {
    m.at(1).beam([-2.5, 4.7, 0], [2.2, 4.75, 0], 2, 1.6); rod(m, [1.9, 5, 0], [neck[2][0], neck[2][1], 0], 1.1, 0.6); m.beam([head[0][0], head[0][1], 0], [head[2][0], head[2][1], 0], 0.72, 0.5);
    m.at(0.85); for (const x of [-1.95, 1.65]) for (const z of [-0.5, 0.5]) rod(m, [x, 4, z], [x, 0, z], 0.4);
    rod(m.at(0.5), [-2.6, 5.1, 0], [-3.1, 2.4, 0], 0.4); return;
  }
  limb(m, [[-2.7, 4.8, 0, 0.45, 0.6], [-2.1, 4.85, 0, 0.84, 1], [-0.9, 4.7, 0, 0.9, 1.05], [0.5, 4.6, 0, 0.95, 1.1], [1.6, 4.8, 0, 0.8, 1.1], [2.25, 4.9, 0, 0.45, 0.7]], 9, (_, v) => 1 + 0.07 * Math.sin(v * 6.28));
  limb(m, neck, 7, 1); limb(m, head, 7, (u) => (u > 0.75 ? 0.75 : 1.02));
  const [hx, hy] = head[0]; for (const s of [-1, 1]) m.at(0.9).beam([hx, hy + 0.3, s * 0.17], [hx - (grazing ? -0.3 : 0.05), hy + 0.85, s * 0.2], 0.2, 0.12);
  for (const s of [-1, 1]) {
    limb(m, [[1.65, 4.3, s * 0.5, 0.34, 0.42], [1.7, 2.3, s * 0.5, 0.2, 0.22], [1.65, 0.5, s * 0.5, 0.15, 0.15], [1.72, 0, s * 0.5, 0.24, 0.24]], 5, (u) => 1 - 0.3 * u);
    limb(m, [[-1.9, 4.4, s * 0.5, 0.38, 0.62], [-2.25, 2.3, s * 0.5, 0.21, 0.26], [-2, 0.5, s * 0.5, 0.15, 0.15], [-1.92, 0, s * 0.5, 0.24, 0.24]], 5, (u) => 1 - 0.3 * u);
  }
  limb(m, [[-2.65, 5.2, 0, 0.14, 0.14], [-3.1, 4.3, 0, 0.24, 0.24], [-3.15, 2.4, 0, 0.16, 0.16]], 5, 0.5);
  const [a, b] = [neck[0], neck[2]]; m.at(0.48).beam([a[0], a[1] + 0.75, 0], [(a[0] + b[0]) / 2 - 0.12, (a[1] + b[1]) / 2 + 0.62, 0.1], 0.5, 0.14).beam([(a[0] + b[0]) / 2 - 0.12, (a[1] + b[1]) / 2 + 0.62, 0.1], [b[0] - 0.1, b[1] + 0.45, 0], 0.5, 0.14);
};

export const beasts: Forms = {
  'beast-horse': still('bela', [8, 8, 2]), 'beast-horse-grazing': still('bela', [8, 8, 2], { pose: 'graze' }),
  'beast-dog': still('mastiff', [5, 1.9, 2.1], { pose: 'lie' }),
};
/** In a fifth of the triangles, for a lot with dozens of horses. */
export const manyHorses: Forms = { 'beast-horse': form([8, 8, 2], horse(false), 1.25), 'beast-horse-grazing': form([8, 8, 2], horse(true), 1.25) };
export const showBeasts: Forms = {
  'beast-boar-horse': still('sredit', [20, 11, 5.4]), 'beast-boar-horse-cow': still('sredit-cow', [17, 9.2, 4.5]), 'beast-boar-horse-calf': still('sredit-calf', [7.4, 5, 2.6]),
  'beast-lion': still('lion', [9, 3, 3.6], { pose: 'lie' }), 'beast-lioness': still('lioness', [9, 3, 3.6], { pose: 'lie' }), 'beast-leopard': still('mountain-cat', [7, 2, 2], { pose: 'lie' }),
  'beast-bear': still('bear', [6.5, 3.7, 2.2]),
};
export const flyers: Forms = {
  /** Crouched, with its wings shut against its sides. */
  'beast-raken': still('raken', [40, 15, 9]),
  /** With its wings held high, as it stands after a landing: over ninety feet from tip to tip when they are spread. */
  'beast-raken-open': still('raken', [44, 36, 75], { pose: 'run' }),
};
