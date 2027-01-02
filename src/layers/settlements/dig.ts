// A great pit in the land, such as that round the giant of Tremonsien. The land is not drawn where it lies (PIT in core/ways.ts),
// and here are its sides, its floor and the way down. Each piece stands on the ground over it, lowered, so that the floor is as
// uneven as the land was and the sides end where the land begins. Pure, like plan.ts.
import { Biome, FEET_PER_MILE, type XY } from '../../contracts';
import { Use } from './basics';
import type { Mat } from './kits';
import type { Dig } from './lone-places';
import type { Builder } from './plan';

const CLAY: Mat = `road|${Biome.Hills}`, TAU = Math.PI * 2;
/** How far each step stands in from the one above, how high the kerb is, and the side of a piece of the floor. */
const STEP = 46, KERB = 2.5, PIECE = 120;
/** Layers in the clay. */
const TONES = [0.86, 0.66, 0.78, 0.6];

export function* digPit(b: Builder, { radius, deep, steps, ramp }: Dig): Generator<void, void> {
  b.pits.push({ a: [-1, 0], b: [1, 0], half: radius }); // a line of no length has no nearest point
  const one = deep / steps, n = Math.ceil((radius * TAU) / 110);
  for (let k = 0; k < steps; k++) {
    yield;
    // A wall, and the ledge at its foot.
    const r = radius - k * STEP, low = -one * (k + 1);
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU, c = Math.cos(a), s = Math.sin(a), wide = (TAU * (r + 6)) / n + 2;
      b.add('rampart', CLAY, Use.Mark, c * r, s * r, a + Math.PI / 2, wide, one + (k ? 0 : KERB), 12, low, TONES[k % 4] * b.between(0.94, 1.05));
      if (k < steps - 1) b.add('rampart', CLAY, Use.Mark, c * (r - STEP / 2), s * (r - STEP / 2), a + Math.PI / 2, wide, 3, STEP + 6, low - 3, 0.95 * b.between(0.96, 1.04));
    }
  }
  const inner = radius - (steps - 1) * STEP;
  for (let x = -Math.ceil(inner / PIECE) * PIECE; x <= inner; x += PIECE) {
    yield;
    for (let z = -Math.ceil(inner / PIECE) * PIECE; z <= inner; z += PIECE) if (Math.hypot(x, z) < inner + PIECE * 0.2) b.add('rampart', CLAY, Use.Mark, x, z, 0, PIECE + 2, 14, PIECE + 4, -deep - 14, b.between(0.9, 0.97));
  }
  if (ramp === undefined) return;
  // Packed earth, from the rim down towards the middle, in lengths of a few feet's drop each.
  const long = deep * 3.6, lengths = Math.ceil(deep / 4);
  for (let i = 0; i < lengths; i++) { const t = (i + 0.5) / lengths, r = radius - 4 - t * long; b.add('rampart', CLAY, Use.Mark, r * Math.cos(ramp), r * Math.sin(ramp), ramp, long / lengths + 1, deep * (1 - t) + 2, 90, -deep, 1.02); }
  b.ground.take(0, 0, radius * 2 + 60, radius * 2 + 60, 0);
}
/** Feet that are dug away at a point, for the camera. Near the sides it is less, so that the way out is no sudden step. */
export function dugAt({ radius, deep }: Pick<Dig, 'radius' | 'deep'>, from: XY, lap: number): (p: XY) => number {
  return ([x, y]) => {
    const dx = x - from[0], r = Math.hypot(dx - Math.round(dx / lap) * lap, y - from[1]) * FEET_PER_MILE;
    if (r >= radius) return 0;
    const t = Math.min(1, (radius - r) / Math.min(radius * 0.6, deep * 1.5));
    return deep * t * t * (3 - 2 * t);
  };
}
