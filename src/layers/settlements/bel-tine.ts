// Emond's Field on the day before Bel Tine (The Eye of the World 1 to 4): the Spring Pole, rugs out in the yards, and the peddler's
// wagon before the inn. Nothing here touches the chances or the ground of the village, so its houses keep their places at every
// date. The fires are stacked in emonds-field.ts. Who stands about is in src/layers/townsfolk/gatherings.ts.
import { hash } from '../../core/noise';
import { stateOf } from '../../story/changes';
import { standing } from './dress';
import type { Builder, P2 } from './plan';

/** On the Green near the Winespring, and before the door of the inn. */
export const SPRING_POLE: P2 = [-690, 62], WAGON: P2 = [13, 92];

export function belTine(b: Builder): void {
  const { now } = b.set;
  for (const id of ['peddlers-wagon', 'peddlers-wagon-burnt']) if (stateOf(id, now) === 'as-drawn') b.build(standing(id, now), ...WAGON, Math.PI / 2 + 0.07);
  if (stateOf('bel-tine', now) !== 'as-drawn') return;
  b.build(standing('emonds-field-spring-pole', now), ...SPRING_POLE, 0);
  const line = standing('bel-tine-rugs', now);
  for (const h of b.homes) { // behind about every second house
    const lot = hash(Math.round(h.x), Math.round(h.z), 23), c = Math.cos(h.turn), s = Math.sin(h.turn), at = (back: number, u: number): P2 => [h.x + u * c + (h.d / 2 + back) * s, h.z + u * s - (h.d / 2 + back) * c], [x, z] = at(8 + 3 * lot, (lot - 0.25) * 12);
    if (lot > 0.5 || b.homes.some((o) => o !== h && Math.hypot(o.x - x, o.z - z) < 24)) continue;
    b.build(line, x, z, h.turn + 0.16 * (lot - 0.25));
  }
}
