// Where towns have ended up, for layers that must keep clear of them. A town can move off the water once
// the ground is known, so this changes while the map loads.
import type { XY } from '../../contracts';

export interface Footprint { pos: XY; /** Miles to the last house, and to the last field. */ houses: number; fields: number; /** Miles to the last thing of any kind, by direction. */ toward: number[] }
export const SECTORS = 24;
/** Which of them an angle falls in: 0 east, a quarter turn north. */
export const sector = (a: number) => ((Math.floor((a / (2 * Math.PI)) * SECTORS) % SECTORS) + SECTORS) % SECTORS;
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
