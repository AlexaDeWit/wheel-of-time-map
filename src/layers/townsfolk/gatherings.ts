// People whom a scene in the books brings together: who, where, and in which chapters. Feet from the middle of the place, x east and
// z south. How many there are is ours, unless the book counts them.
import { at, type When } from '../../story/when';
import { SPRING_POLE, WAGON } from '../settlements/bel-tine';
import { seeded } from '../settlements/random';
import { blackTower } from './black-tower';
import { spot, type Does, type Walker } from './rounds';

export type Solid = (x: number, z: number, room: number) => boolean;
export interface Gathering {
  x: number; z: number; from: When; until: When;
  /** Feet above the ground. */ up?: number;
  make(solid: Solid, seed: number): Walker[];
}
/** People round a middle, and all look at it. `as` gives each a look by turns, or nobody says and the town decides. */
function round(x: number, z: number, many: number, [near, far]: readonly [number, number], { as, wide = 1, arc = [0, 2 * Math.PI], does = ['stand'] }: { as?: readonly string[]; /** How much longer the ring is from north to south. */ wide?: number; arc?: readonly [number, number]; does?: readonly Does[] } = {}) {
  return (solid: Solid, seed: number): Walker[] => {
    const rng = seeded(seed), out: Walker[] = [];
    for (let i = 0, tries = 0; i < many && tries < many * 12; tries++) {
      const a = arc[0] + (arc[1] - arc[0]) * rng(), r = near + (far - near) * Math.sqrt(rng()), px = x + r * Math.cos(a), pz = z + r * wide * Math.sin(a);
      if (solid(px, pz, 1) || out.some(({ loop }) => Math.hypot(loop.at[0] - px, loop.at[1] - pz) < 2.3)) continue;
      out.push({ loop: spot(px, pz), from: 0, go: 0, yaw: Math.atan2(x - px, z - pz) + (rng() - 0.5) * 0.4, does: does[i % does.length], order: 0.05 + 0.1 * rng(), seed: Math.floor(rng() * 1e6), ...(as && { as: ['two-rivers', as[i % as.length]] as const }) });
      i++;
    }
    return out;
  };
}
const [px, pz] = SPRING_POLE, [wx, wz] = WAGON;
const GATHERINGS: Record<string, readonly Gathering[]> = {
  'black-tower': blackTower,
  'emonds-field': [
    // A score of older women set up the Spring Pole, and a knot of girls looks on (EotW 1). It is alone by EotW 2.
    { x: px, z: pz, from: at('EotW', 0), until: at('EotW', 2), make: round(px, pz, 20, [5, 11], { as: ['goodmother', 'goodmother', 'goodwife'] }) },
    { x: px, z: pz, from: at('EotW', 0), until: at('EotW', 2), make: round(px, pz, 7, [17, 21], { as: ['girl'], arc: [0.2, 1.1] }) },
    // Everybody crowds round the peddler (EotW 3), and is gone again when the gleeman comes out (EotW 4).
    { x: wx, z: wz, from: at('EotW', 3), until: at('EotW', 4), make: round(wx, wz, 64, [9, 24], { wide: 1.25, does: ['stand', 'listen', 'stand'] }) },
    { x: wx - 16, z: wz + 26, from: at('EotW', 4), until: at('EotW', 5), make: (solid, seed) => [...round(wx - 16, wz + 26, 1, [0, 0.4], { as: ['gleeman'], does: ['talk'] })(solid, seed), ...round(wx - 16, wz + 26, 5, [6, 8], { arc: [2.2, 4.4], does: ['listen'] })(solid, seed + 1)] },
  ],
};
export const gatheringsAt = (place: string, now: When): Gathering[] => (GATHERINGS[place] ?? []).filter((g) => now >= g.from && now < g.until);
