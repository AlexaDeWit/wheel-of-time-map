// Where towns have ended up, for layers that must keep clear of them. A town can move off the water once
// the ground is known, so this changes while the map loads.
import type { XY } from '../../contracts';

export interface Footprint { pos: XY; /** Miles to the last house, and to the last field. */ houses: number; fields: number }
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
