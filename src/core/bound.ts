// Where the camera is going. Whoever sets out for a place will need its ground, its houses and its great buildings on
// arrival, and a city takes seconds to build, so the layers begin with them as soon as the trip does.
import type { XY } from '../contracts';

/** The end of the trip that the camera is on, `up` miles above the sea, or null if it isn't on one. The flight sets it every frame. */
export const bound: { to: { readonly pos: XY; readonly up: number } | null } = { to: null };

/** Miles in a straight line from there to a point `elevMiles` above the sea. Infinity without a trip. `lap` is the way round the world. */
export function fromThere([x, y]: XY, elevMiles: number, lap: number): number {
  const { to } = bound;
  if (!to) return Infinity;
  const dx = x - to.pos[0];
  return Math.hypot(dx - Math.round(dx / lap) * lap, y - to.pos[1], to.up - elevMiles);
}
