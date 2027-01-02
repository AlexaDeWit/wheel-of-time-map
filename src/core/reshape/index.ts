// Land round a place that the bake can't give: too particular for it, or not the same all through the story. The terrain
// makes its tiles anew when the date turns such a place. Pure, as the terrain's worker and the plans of towns both use it.
//
// To shape land of your own, write a `Form` in a file beside this one and add it to FORMS, with its subject in
// story/changes.ts if the story changes it. docs/ENGINE.md, "Ground that changes".
import { FEET_PER_MILE, type World, type XY } from '../../contracts';
import { stateOf } from '../../story/changes';
import type { State, When } from '../../story/when';
import { tileSize, type TileId } from '../tiles';
import { rhuidean } from './rhuidean';

/** What a form is asked at one point, and answers in place. */
export interface Ground {
  /** Feet: the land as it would be without the form, and then as it is. */
  ft: number;
  /** The kind of ground (Biome), or -1 to leave it. Set it only where the form alone makes the land. */
  biome: number;
}
export interface Form {
  /** Nothing farther than this from its middle is touched, in feet. */
  reach: number;
  /** In SUBJECTS of story/changes.ts, whose state says which land it is. */
  subject?: string;
  /** x and z in feet from the middle, east and south. `baseFt` is the recorded height of the place. */
  shape(x: number, z: number, state: State, baseFt: number, out: Ground): void;
  /** A lake that fills part of it while the story has it so. */
  lake?: Basin;
}
export interface Basin {
  /** Its shore when it is full. All in feet: from the middle, and from the height of the place. */
  ring(): [x: number, z: number][];
  levelFt: number; bedFt: number;
  full(state: State): boolean;
}
const FORMS: Record<string, Form> = { rhuidean };

/** A form on the map, in miles, as a worker can be told of it. */
export interface Shaped { place: string; x: number; y: number; baseFt: number; state: State }

/** One for each lap of the world that a tile may lie on. */
export function shapedIn({ places, meta }: World, now: When): Shaped[] {
  const lap = meta.xMax - meta.xMin;
  return places.flatMap((p) => (p.id in FORMS ? [-lap, 0, lap].map((by) => ({ place: p.id, x: p.pos[0] + by, y: p.pos[1], baseFt: p.elevFt, state: stateIn(p.id, now) })) : []));
}
const stateIn = (place: string, now: When): State => { const { subject } = FORMS[place]; return subject ? stateOf(subject, now) : 'as-drawn'; };

/** From this depth on. Samples of the tiles above lie a mile and more apart. */
const FROM_DEPTH = 5;
/** Those that shape a tile, its border included. */
export function shapedNear(all: readonly Shaped[], { z, tx, ty }: TileId): Shaped[] {
  if (z < FROM_DEPTH) return [];
  const s = tileSize(z), b = s / 64;
  return all.filter(({ place, x, y }) => { const r = FORMS[place].reach / FEET_PER_MILE; return x + r > tx * s - b && x - r < (tx + 1) * s + b && y + r > ty * s - b && y - r < (ty + 1) * s + b; });
}
/** The same for two tiles that hold the same land. */
export const lookOfShaped = (near: readonly Shaped[]) => near.map((f) => `${f.place}:${f.state}`).join();

/** The land at a point in miles. `out.ft` goes in as it would be otherwise. */
export function reshape(near: readonly Shaped[], x: number, y: number, out: Ground) {
  for (const { place, x: cx, y: cy, baseFt, state } of near) {
    const dx = (x - cx) * FEET_PER_MILE, dz = (cy - y) * FEET_PER_MILE, { reach, shape } = FORMS[place];
    if (dx * dx + dz * dz < reach * reach) shape(dx, dz, state, baseFt, out);
  }
}

/** A lake that comes or goes with the story: its shore in miles round the world, its levels above the sea. */
export interface DatedLake { ring: XY[]; levelFt: number; bedFt: number; full(now: When): boolean }
export const datedLakes = ({ places }: World): DatedLake[] => places.flatMap((p) => {
  const lake = FORMS[p.id]?.lake;
  return lake ? [{ ring: lake.ring().map(([x, z]): XY => [p.pos[0] + x / FEET_PER_MILE, p.pos[1] - z / FEET_PER_MILE]), levelFt: p.elevFt + lake.levelFt, bedFt: p.elevFt + lake.bedFt, full: (now) => lake.full(stateIn(p.id, now)) }] : [];
});
