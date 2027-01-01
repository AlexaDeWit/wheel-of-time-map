// What the plans of towns and the building kits share. It imports nothing, so that each can use the other's work.

/** What a part is for. It decides when the part is drawn. */
export const enum Use {
  Mark,   // always, however far away
  House,  // until it comes to a few pixels
  Wall,   // once the town is big enough on screen
  Field,  // near by only
  Ground, // the floor, paving and canals: near by, close.ts lays finer ones
  Quarter, // blocks that stand for some houses from far off, and
  Ward,    // for more of them from farther still: see blocks.ts
}
/** How many uses there are. */
export const USES = 7;
/** Roofs in a row just meet: a gable is drawn a little wider than it is told. */
export const EAVES = 0.943;
