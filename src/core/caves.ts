// Rooms under the ground, which one walks into from outside. The land over a cave stays where it is, so what one stands on
// there goes by how high one is: within the cave it is its floor, and on the hill above it is the hill.
import type { XY } from '../contracts';

/** What a cave has at a point, in feet above the sea. */
export interface Cave {
  floorFt: number; /** Infinity where one only stands on something, under the open sky. */ roofFt: number;
  /** Rock: nobody goes here. */
  wall?: boolean;
  /** Far below the rest, such as a lake under a ledge. Nobody on foot steps off. */
  drop?: boolean;
}
/** Miles round a place whose caves lie so shallow that the flaps under the edges of the land's tiles would hang down into them. There the land has none. */
export const SHALLOW: Record<string, number> = { 'eye-of-the-world': 0.2 };
/** Null where the point is not in the cave, nor in the rock close round it. `ft` is the height of the eye above the sea. */
export type Under = (p: XY, ft: number) => Cave | null;
const caves = new Set<Under>();
export function openCave(fn: Under): () => void {
  caves.add(fn);
  return () => { caves.delete(fn); };
}
export const caveAt: Under = (p, ft) => { for (const fn of caves) { const c = fn(p, ft); if (c) return c; } return null; };

/** Somewhere high over the land to stand, with a way in beside it. Close over it one stands on it, and from further off it is a part of the building that it belongs to. */
export type DeckAt = (p: XY) => number | null;
const decks = new Set<DeckAt>();
export function openDeck(fn: DeckAt): () => void {
  decks.add(fn);
  return () => { decks.delete(fn); };
}
/** Feet above the sea of the deck at a point, for somebody who is going to land there. */
export const deckAt: DeckAt = (p) => { for (const fn of decks) { const ft = fn(p); if (ft !== null) return ft; } return null; };
