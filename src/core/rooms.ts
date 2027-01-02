// Where buildings stand that one can walk into, and the one whose rooms are open now. Towns and landmarks report theirs here,
// layers/rooms draws them, and src/flight walks about in them. docs/ROOMS.md explains it all. No three.js.
import { FEET_PER_MILE, type XY } from '../contracts';
import { footing, holds, inBox, roomAt, type Box, type Plan } from '../kits/rooms';
import type { RoomsDrawn } from '../kits/rooms-drawn';
import type { When } from '../story/when';

/** A building on the map whose recipe has an `inside`. */
export interface House {
  /** The building's id in its kit. */
  id: string;
  /** Where x = 0, z = 0 of its recipe is, and how far it is turned, as in Builder.build. */
  pos: XY; turn: number;
  /** The place on the map whose landmark it belongs to. A town's buildings leave it to their recipe. */
  place?: string;
  /** Feet across it and from front to back, if it is large: its walls are then nearer than its middle. */
  ground?: readonly [w: number, d: number];
  /** Feet above the sea where its recipe has y = 0. Asked often, as the ground sharpens. */
  elevFt(): number;
}
export const houses = new Set<House>();
/** Reports a building. Gives back how to take it away. */
export function layRooms(h: House): () => void {
  houses.add(h);
  return () => { houses.delete(h); };
}

/** Somebody draws up the rooms of a building, away from the page. */
export interface Drawing { /** Ask each frame: null until they are there. */ done(): RoomsDrawn | null; cancel(): void }
/** Who that is: the towns' desk, once it is there. */
export const drawer: { of: ((id: string, now: When) => Drawing) | null } = { of: null };

/** A doorway to the open air. `at` is the middle of its sill where the outside ends, in the building's frame. */
export interface Entrance { at: readonly [x: number, y: number, z: number]; turn: number; w: number; h: number; /** How far its door stands open, 0 to 1. Above 0 one sees in. */ open: number; /** Feet from which one sees in, if it always stands open. */ stands?: number; /** What of the building lies behind it. */ part: string }
/** Somebody in there, as they stand now: their middle on the floor, in the building's frame. */
export interface Body { x: number; y: number; z: number }
/** Feet from their middle that others keep away from. */
export const GIRTH = 0.9;
/** A building whose rooms are there to walk into. */
export interface Open {
  /** What visitors call it. */
  name: string;
  house: House; plan: Plan; gates: Entrance[]; people: Body[]; /** False until they have come in, if there is anybody. */ peopled?: boolean;
  /** The width of the world, as the map's east end is its west end. */
  lap: number;
  /** What its button and its list say, if they don't go inside and list rooms. */
  words?: { in: string; out: string; list: string };
}
/** The building that is open now, if any, and whether the camera is in it, which src/flight says. `close` goes up to 1 as one comes to a door: then
 *  walls are an arm's length away, and have to be drawn from there. */
export const open: { now: Open | null; indoors: boolean; close: number; /** The same place hung on another gate. Whoever is in there goes with it, and sees no change. */ next: Open | null; /** Is somebody on a trip by themselves, as after a double tap? It ends where it was going, so nothing is hung anew meanwhile. */ busy: boolean; /** Something in there turns them out. */ thrown: boolean } = { now: null, indoors: false, close: 0, next: null, busy: false, thrown: false };

/** A place on the map in a building's own frame, in feet. */
export function into({ house: { pos, turn }, lap }: Open, p: XY): [x: number, z: number] {
  const far = p[0] - pos[0], east = (far - Math.round(far / lap) * lap) * FEET_PER_MILE, south = (pos[1] - p[1]) * FEET_PER_MILE, c = Math.cos(turn), s = Math.sin(turn);
  return [east * c + south * s, south * c - east * s];
}
/** And back. */
export function outOf({ house: { pos, turn } }: Pick<Open, 'house'>, x: number, z: number): XY {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [pos[0] + (x * c - z * s) / FEET_PER_MILE, pos[1] - (x * s + z * c) / FEET_PER_MILE];
}
/** The heading of a direction in a building, given as for Raise.from: 0 is its front. */
export const headingOf = ({ house }: Pick<Open, 'house'>, turn: number): number => ((180 + ((house.turn + turn) * 180) / Math.PI) % 360 + 360) % 360;

/** Is a door so high up, as on a balcony, that one comes to it from the air? */
export const HIGH_SILL = 24, isHigh = (g: Entrance) => g.at[1] > HIGH_SILL;
/** How far a point is out through a doorway, past the plane where the outside ends. Less than nothing is inside. `off` is how far
 *  it is to the side of the doorway's edge, 0 within it. */
export function past(g: Entrance, x: number, z: number): { out: number; off: number } {
  const [u, v] = inBox({ x: g.at[0], z: g.at[2], turn: g.turn }, x, z);
  return { out: v, off: Math.max(0, Math.abs(u) - g.w / 2) };
}
/** Is a point within the building: in a room, or in a doorway on this side of where the outside ends? `y` is the eye's height. */
export function isInside({ plan, gates }: Open, x: number, z: number, y: number): boolean {
  if (roomAt(plan, x, z, y)) return true;
  const f = footing(plan, x, z, y);
  if (!f || y > f.top + 1 || roofless(plan, x, z, y)) return false; // over the roof
  return !f.out || gates.some((g) => { const { out, off } = past(g, x, z); return off === 0 && out < 0; });
}
/** Over a court that is open to the sky. */
const roofless = (plan: Plan, x: number, z: number, y: number) => plan.rooms.some((r) => r.sky && y > r.y[1] + 1.2 && holds(r.corners, x, z));
export { roomAt };
export type { Box, Plan };
