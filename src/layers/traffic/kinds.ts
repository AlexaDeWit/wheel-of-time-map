// What the page has to know of each kind of vessel without the kits themselves.
import type { Name } from '../../kits/ships/vessels';

/** Kinds that ply the rivers. To add one, give it a line in each table here and a look in hulls.ts. */
export const KINDS = ['runner', 'spray', 'tub', 'barge', 'fisher', 'raker', 'skimmer', 'soarer', 'darter', 'squat'] as const satisfies readonly Name[];
export type Kind = (typeof KINDS)[number];
/** Miles an hour down a river and up it. A slim ship with wind and current runs as fast as a horse trots (TFoH 49), and a day's
 *  sail is some thirty miles (tools/solve/speeds.json). The rest is ours.
 *  At sea a raker may make Tanchico from Tear in ten days. The next quickest take half as long again, and most more than twice as
 *  long (TSR 20).
 *  A fisher stays where it is. */
export const MPH: Record<Kind, readonly [down: number, up: number]> = { runner: [7, 3.5], spray: [5.5, 3], tub: [4.5, 2.5], barge: [3.5, 1.8], fisher: [0, 0], raker: [11, 11], skimmer: [7.4, 7.4], soarer: [7, 7], darter: [6, 6], squat: [4.5, 4.5] };
/** Feet: from end to end, without a bowsprit, and where the lamp hangs, forward of the middle and above the water. */
export const SIZE: Record<Kind, { long: number; beam: number; lamp: readonly [number, number] }> = {
  runner: { long: 96, beam: 13, lamp: [-40, 15] }, spray: { long: 80, beam: 23, lamp: [-34, 16] }, tub: { long: 69, beam: 27, lamp: [-30, 17] }, barge: { long: 89, beam: 25, lamp: [-40, 10] },
  fisher: { long: 22, beam: 7, lamp: [9, 4] },
  raker: { long: 310, beam: 34, lamp: [-130, 30] }, skimmer: { long: 232, beam: 42, lamp: [-98, 30] }, soarer: { long: 154, beam: 27, lamp: [-62, 24] },
  darter: { long: 98, beam: 17, lamp: [-38, 17] }, squat: { long: 130, beam: 38, lamp: [-56, 24] },
};
/** The hook that a vessel's lantern hangs from, a little ahead of where its pole stands, and how large it is: ships have great ones. */
export const hookOf = (kind: Kind) => { const { long, lamp: [x, y] } = SIZE[kind], big: 1 | 1.7 = long > 60 ? 1.7 : 1; return { x: x + 0.75 * big, y: y + 0.5 * big, big }; };
/** A ferry crawls, and lies so many seconds at each bank. */
export const FERRY = { mph: 1.8, rest: 900 };
