// Scenes of the novels that have a mark on the map, at the very spot. Few of them, and quiet: a mark shows only to someone who is close
// by, and only once the date has come to its chapter, so never before the book is open. What the books tell and what is ours stand
// apart on its card. Tie a mark to the thing it belongs to, such as a wall of a kit, and not to numbers that a change there would
// leave behind. See "Marks for scenes" in docs/TIME.md.
import type { Source, XY } from '../contracts';
import { FEET_PER_MILE } from '../contracts';
import { BY_THE_WALK, ELAYNES_TREE, inCaemlyn, RAND_LANDS, TOP } from '../kits/andor/palace-hill';
import { at, type When } from './when';

/** Feet from the middle of its place, x east and z south. */
type Spot = readonly [x: number, z: number];
export interface Scene {
  id: string;
  /** The place on the map that it happens in. */
  place: string;
  /** As on the map. */
  name: string;
  /** The chapter that tells it. */
  from: When;
  spot: Spot;
  /** Feet from the land up to the ground there, if a kit has raised it, as under a palace. */
  on?: number;
  /** Feet from that ground up to the name, and from how far away that is seen. */
  up: number; reach: number;
  /** Where a visitor is set down, and what they look at. */
  stand: Spot; facing: Spot;
  /** What the button says. */
  visit: string;
  /** What the chapter tells, and then what we made up about the spot. */
  what: string; src: Source[]; ours: string;
}
export const SCENES: readonly Scene[] = [
  {
    id: 'rand-meets-elayne', place: 'caemlyn', name: 'Where Rand meets Elayne', from: at('EotW', 40),
    spot: inCaemlyn(RAND_LANDS), on: TOP, up: 7, reach: 260, stand: inCaemlyn(BY_THE_WALK), facing: inCaemlyn(ELAYNES_TREE), visit: 'Stand in the garden',
    what: 'Rand has climbed a wall to see the false Dragon brought in, and hasn’t asked himself whose wall it is. Then a girl speaks from the tree above him, and he starts so badly that he falls into the Queen’s own garden. She climbs down after him in silk and velvet, with her brother behind her, and has his cuts washed and bandaged before she asks his name. Hers is Elayne, and one day the throne of Andor will be hers.',
    src: [{ book: 'EotW', ch: 39 }, { book: 'EotW', ch: 40 }],
    ours: 'No book says which corner of the palace grounds this is. We chose the stretch of wall from which a climber could watch the last bend of the road to the gates, and the tree is as tall as Elayne would need to see it too.',
  },
];
export const isTold = (s: Scene, now: When) => s.from <= now;
export const scenesAt = (place: string, now: When) => SCENES.filter((s) => s.place === place && isTold(s, now));
/** A spot of a scene on the map, and the way from one to another in degrees. */
export const onMap = (pos: XY, [x, z]: Spot): XY => [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE];
export const headingOf = ({ stand: [x, z], facing: [u, v] }: Scene) => ((Math.atan2(u - x, z - v) * 180) / Math.PI + 360) % 360;
