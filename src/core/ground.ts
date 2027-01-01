// What one stands on. Mostly that is the terrain, but some layers lay ground of their own over it, such as
// the island of Tar Valon. They report it here, so the camera stands on what is drawn.
import type { Terrain, XY } from '../contracts';

/** Feet above sea level of ground laid at a point, or null where there is none. Heights are drawn twice as tall
 *  near the ground (see scale.ts), so something t feet thick that is not exaggerated adds t / 2. */
export type Laid = (p: XY) => number | null;
const laid = new Set<Laid>();

export function layGround(fn: Laid): () => void {
  laid.add(fn);
  return () => { laid.delete(fn); };
}

/** The highest ground at a point, and never below the sea. */
export function standingFt(terrain: Pick<Terrain, 'elevFt'>, p: XY): number {
  let ft = Math.max(0, terrain.elevFt(p));
  for (const fn of laid) ft = Math.max(ft, fn(p) ?? 0);
  return ft;
}
