// Where towns have ended up, for layers that must keep clear of them. A town can move off the water once
// the ground is known, so this changes while the map loads.
import type { XY } from '../../contracts';

export interface Footprint { pos: XY; /** Miles to the last house, and to the last field. */ houses: number; fields: number; /** Miles to the last thing of any kind, by direction. */ toward: number[] }
export const SECTORS = 24;
/** Which of them an angle falls in: 0 east, a quarter turn north. */
export const sector = (a: number) => ((Math.floor((a / (2 * Math.PI)) * SECTORS) % SECTORS) + SECTORS) % SECTORS;
/** Where to stand in a town, and which way to look: 0 north, a quarter turn east. */
export interface Spot { pos: XY; headingDeg: number }
const spots = new Map<string, (p: XY) => (Spot & { miles: number }) | null>();
export function setSpots(id: string, find: (p: XY) => (Spot & { miles: number }) | null) { spots.set(id, find); }
/** The open point nearest to `p` on a street or square of the town there, at least 15 ft from any wall, looking
 *  along the street towards the middle. Null where no town is laid out. */
export function standingSpot(p: XY): Spot | null {
  let best: (Spot & { miles: number }) | null = null;
  for (const find of spots.values()) { const s = find(p); if (s && (!best || s.miles < best.miles)) best = s; }
  return best && { pos: best.pos, headingDeg: best.headingDeg };
}

export const footprints = new Map<string, Footprint>();
const watchers = new Set<(id: string, was: Footprint | undefined, now: Footprint) => void>();
export function setFootprint(id: string, now: Footprint) {
  const was = footprints.get(id);
  footprints.set(id, now);
  for (const cb of watchers) cb(id, was, now);
}
export function onFootprint(cb: (id: string, was: Footprint | undefined, now: Footprint) => void) {
  watchers.add(cb);
  return () => { watchers.delete(cb); };
}
