// What the plans of towns and the building kits share. It imports nothing, so that each can use the other's work.

/** What a part is for. It decides when the part is drawn. */
export const enum Use {
  Mark,   // always, however far away
  House,  // until a whole piece of town comes to a pixel: the same walls and roof from the street to there
  Wall,   // once the town is big enough on screen
  Field,  // near by only
  Ground, // the floor, paving and canals: near by, close.ts lays finer ones
  Ward,   // blocks that stand for the houses of a piece of town from there on: see blocks.ts
}
/** How many uses there are. */
export const USES = 6;
/** Roofs in a row just meet: a gable is drawn a little wider than it is told. */
export const EAVES = 0.943;
/** How big a house's own shape looks, in feet, when it begins to come in: what makes it differ from its terrace.
 *  Nothing of it shows from further off. */
export const SEEN = 9;
/** The same for the largest paving stones, which come up last of all. */
export const STONES_SEEN = 1;
/** The least room behind a house for a yard, in feet. */
export const YARD = 12;
/** How high what lies on a town's ground is from afar. */
export const THICK = 0.6;
/** The share of a town's ground that shows its floor and nothing else. */
export const FLOOR = 0.01;
/** Side of a square of country, in feet: four miles. */
export const COUNTRY = 24_000;
export type P2 = [number, number];

/** Walks a polyline in even steps, giving the point and the heading. */
export function* walk(pts: P2[], step: () => number): Generator<[x: number, z: number, turn: number]> {
  let left = step() / 2;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax);
    let at = left;
    for (; at < len; at += step()) yield [ax + ((bx - ax) * at) / len, az + ((bz - az) * at) / len, turn];
    left = at - len;
  }
}
