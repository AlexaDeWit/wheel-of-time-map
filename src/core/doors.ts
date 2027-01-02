// What visitors can go into: every building with rooms, and every cave. Names on the map, the cards and the search all read this
// one list, so nobody has to add a new building to it. The towns' worker makes it from the kits (`waysIn()` in kits/rooms-drawn.ts)
// for the story's date, and landmarks add their caves. No three.js.
import type { XY } from '../contracts';
import { houses, type House } from './rooms';

/** A door that one comes to on the ground. `at` is the middle of its sill, in feet in the building's own frame, and `turn` the way out. */
export interface Front { at: readonly [x: number, y: number, z: number]; turn: number; h: number }
export interface WayIn {
  /** The building's id in its kit, or the cave's. */
  id: string; name: string;
  /** The place on the map that it belongs to. */
  place: string;
  /** Names of the rooms that one can be taken to, in the order of the recipe. */
  rooms: readonly string[];
  /** The first is the main one. Empty for a cave. */
  fronts: readonly Front[];
  /** Where a cave begins: on the map, and in feet above the sea. A gate that opens by itself has `opens`: the way out of it, as in
   *  core/rooms.ts, and the id of what it opens on. Then the button goes right in. */
  mouth?: { pos: XY; elevFt(): number; opens?: { turn: number; house: string } };
}

let built: readonly WayIn[] = [];
const caves = new Set<WayIn>(), ears = new Set<() => void>();
const changed = () => { for (const cb of ears) cb(); };
/** All buildings that have rooms to walk into at the date that the map shows. */
export function setWaysIn(list: readonly WayIn[]) { built = list; changed(); }
export function addCave(c: WayIn): () => void { caves.add(c); changed(); return () => { caves.delete(c); changed(); }; }
export function onDoors(cb: () => void): () => void { ears.add(cb); return () => { ears.delete(cb); }; }
export const waysIn = (): readonly WayIn[] => [...built, ...caves];

/** Is a building with rooms on the map already, and where? Of several alike, the one nearest to a point. */
export function houseOf(id: string, near: XY, far: (a: XY, b: XY) => number): House | null {
  let best: House | null = null, least = Infinity;
  for (const h of houses) if (h.id === id) { const d = far(near, h.pos); if (d < least) { least = d; best = h; } }
  return best;
}

interface Spot { id: string; pos: XY }
/** The ways in that the card of a place lists: its own, and those of places within its walls, as the White Tower is within Tar Valon.
 *  `reach` is how far a town goes, in miles, and 0 for anything else. */
export function waysInAt(place: Spot, places: readonly Spot[], reach: number, far: (a: XY, b: XY) => number): WayIn[] {
  return waysIn().filter((w) => {
    if (w.place === place.id || [...houses].some((h) => h.id === w.id && h.place === place.id)) return true;
    const own = reach > 0 && places.find((p) => p.id === w.place);
    return own && far(own.pos, place.pos) < reach;
  });
}
