// Where towns have ended up, for layers that must keep clear of them. A town can move off the water once
// the ground is known, so this changes while the map loads.
import type { Place, XY } from '../../contracts';
import type { Walkable } from './spot';

export interface Footprint { pos: XY; /** Miles to the last house, and to the last field. */ houses: number; fields: number; /** Miles to the last thing of any kind, by direction. */ toward: number[];
  /** For open country instead: circles round its villages and farms, in miles east and north of `pos`. */ spots?: { x: number; y: number; r: number; /** Trees keep off it, but not grass and flowers. */ grassy?: boolean }[] }
export const SECTORS = 24;
/** Which of them an angle falls in: 0 east, a quarter turn north. */
export const sector = (a: number) => ((Math.floor((a / (2 * Math.PI)) * SECTORS) % SECTORS) + SECTORS) % SECTORS;
/** Where to stand in a town, and which way to look: 0 north, a quarter turn east. */
export interface Spot { pos: XY; headingDeg: number }
interface Ways { spot(p: XY): (Spot & { miles: number }) | null; blocked(p: XY): boolean; streets?: Streets; /** Do its houses stand yet? A plan is there before them. */ built?(): boolean }
/** Where people can walk in a town or a stretch of country, in feet from `pos`. Each laying out makes a new one. */
export interface Streets { place: Place; pos: XY; /** Feet to the last house. */ reach: number; walkable: Walkable }
const ways = new Map<string, Ways>();
export function setWays(id: string, w: Ways | null) { if (w) { ways.set(id, w); plans.times++; } else ways.delete(id); }
/** Goes up with each plan of a town that comes in. */
export const plans = { times: 0 };
/** The towns that get built at all, once that is known. */
export const planned: { ids: Set<string> | null } = { ids: null };
/** Can one stand in the streets of this town now, with its houses round one? */
export const isBuilt = (id: string): boolean => { const w = ways.get(id); return !!w && (w.built?.() ?? true); };
/** Those of all towns that are laid out. */
export function* allStreets(): Generator<Streets> { for (const { streets } of ways.values()) if (streets) yield streets; }
/** The open point nearest to `p` on a street or square of the town there, at least 15 ft from any wall, looking
 *  along the street towards the middle. Null where no town is laid out.
 *  Ask when someone lands, not every frame: the first call in a town takes a while. */
export function standingSpot(p: XY): Spot | null {
  let best: (Spot & { miles: number }) | null = null;
  for (const w of ways.values()) { const s = w.spot(p); if (s && (!best || s.miles < best.miles)) best = s; }
  return best && { pos: best.pos, headingDeg: best.headingDeg };
}

/** Is this inside a house, a wall or a tower? Cheap enough for a few calls a frame. */
export function isBlocked(p: XY): boolean {
  for (const w of ways.values()) if (w.blocked(p)) return true;
  return false;
}

type Spots = NonNullable<Footprint['spots']>;
const grids = new WeakMap<Spots, Map<string, Spots>>(), CELL = 0.05;
/** Is this, in miles from the middle of its town, in one of the circles? A stedding has thousands, so they are kept by where they are. `low`: for what may grow on the grassy ones. */
export function inSpots(spots: Spots, x: number, y: number, low = false): boolean {
  let g = grids.get(spots);
  if (!g) {
    grids.set(spots, (g = new Map()));
    const at = (v: number) => Math.floor(v / CELL);
    for (const s of spots) for (let i = at(s.x - s.r); i <= at(s.x + s.r); i++) for (let j = at(s.y - s.r); j <= at(s.y + s.r); j++) { const k = `${i}/${j}`, c = g.get(k); if (c) c.push(s); else g.set(k, [s]); }
  }
  return !!g.get(`${Math.floor(x / CELL)}/${Math.floor(y / CELL)}`)?.some((s) => !(low && s.grassy) && Math.hypot(x - s.x, y - s.y) < s.r);
}

/** The circles that only one of the two has. A wide stretch of farms has thousands, and the page waits for this. */
export function changedSpots(now: Spots, old: Spots): Spots {
  if (!old.length) return now;
  const only = (a: Spots, b: Spots) => {
    const byX = new Map<number, Spots>();
    for (const s of b) { const c = byX.get(s.x); if (c) c.push(s); else byX.set(s.x, [s]); }
    return a.filter((s) => !byX.get(s.x)?.some((o) => o.y === s.y && o.r === s.r));
  };
  return [...only(now, old), ...only(old, now)];
}

export const footprints = new Map<string, Footprint>();
const watchers = new Set<(id: string, was: Footprint | undefined, now: Footprint) => void>();
export function setFootprint(id: string, now: Footprint) {
  const was = footprints.get(id);
  footprints.set(id, now);
  for (const cb of watchers) cb(id, was, now);
}
/** Forgets one that was let go of. */
export const dropFootprint = (id: string) => { footprints.delete(id); };
export function onFootprint(cb: (id: string, was: Footprint | undefined, now: Footprint) => void) {
  watchers.add(cb);
  return () => { watchers.delete(cb); };
}
