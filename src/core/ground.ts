// What one stands on. Mostly that is the terrain, but some layers lay ground of their own over it, such as
// the island of Tar Valon. They report it here, so the camera stands on what is drawn.
import { floorFt } from './hollows';
import type { Terrain, XY } from '../contracts';

/** Feet above sea level of ground laid at a point, or null where there is none. A bridge is ground to who is over it and none to who is under it:
 *  then `eyeFt` says how high one is, and without it one comes from above. `spans()` settles that. */
export type Laid = (p: XY, eyeFt?: number) => number | null;
/** Feet of room that there must be under a deck for anyone to go below it, and how far over it an eye must be to stand on it. */
const ROOM = 9, OVER = 1.5;
/** A deck that one can also go under: null to an eye that is lower, if what lies below leaves it room. */
export const spans = (deckFt: number | null, belowFt: () => number, eyeFt = Infinity): number | null => (deckFt !== null && eyeFt < deckFt + OVER && deckFt - belowFt() > ROOM ? null : deckFt);
const laid = new Set<Laid>();

export function layGround(fn: Laid): () => void {
  laid.add(fn);
  return () => { laid.delete(fn); };
}

/** Feet dug away at a point, or 0. */
export type Dug = (p: XY) => number;
const dug = new Set<Dug>();
/** For a pit wide enough to fly down into. What lies in it is the business of whoever digs it: see PIT in ways.ts. */
export function digGround(fn: Dug): () => void {
  dug.add(fn);
  return () => { dug.delete(fn); };
}

/** The highest ground at a point, and never below the water. In a pit it is the bottom. `eyeFt`: for somebody at that height, who may be under a bridge. */
export function standingFt(terrain: Pick<Terrain, 'elevFt'>, p: XY, eyeFt?: number): number {
  let ft = floorFt(p, terrain.elevFt(p));
  for (const fn of laid) ft = Math.max(ft, fn(p, eyeFt) ?? ft);
  let down = 0;
  for (const fn of dug) down = Math.max(down, fn(p));
  return ft - down;
}
