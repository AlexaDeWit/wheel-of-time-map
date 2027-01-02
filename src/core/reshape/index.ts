// Land round a place that the bake can't give: too particular for it, or not the same all through the story. The terrain
// makes its tiles anew when the date turns such a place. Pure, as the terrain's worker and the plans of towns both use it.
//
// To shape land of your own, write a `Form` in a file beside this one and add it to FORMS, with its subject in
// story/changes.ts if the story changes it. docs/ENGINE.md, "Ground that changes".
import { FEET_PER_MILE } from '../../contracts';
import type { State } from '../../story/when';
import { tileSize, type TileId } from '../tiles';
import { alcairDal } from './alcair-dal';
import { bloodSprings, kandorFord, tarwinsGap } from './battlegrounds';
import { emondsField } from './emonds-field';
import { mistHollow } from './mist-hollow';
import { natrinsBarrow } from './natrins-barrow';
import { eyeOfTheWorld } from './eye-of-the-world';
import { rebelLake } from './rebel-lake';
import { malden } from './malden';
import { merrilor } from './merrilor';
import { rhuidean } from './rhuidean';

/** What a form is asked at one point, and answers in place. */
export interface Ground {
  /** Feet: the land as it would be without the form, and then as it is. */
  ft: number;
  /** The kind of ground (Biome), or -1 to leave it. Set it only where the form alone makes the land. */
  biome: number;
  /** What share of that ground is wood, 0 to 1. Without it nothing grows there. */
  trees?: number;
}
export interface Form {
  /** Nothing farther than this from its middle is touched, in feet. */
  reach: number;
  /** In SUBJECTS of story/changes.ts, whose state says which land it is. */
  subject?: string;
  /** x and z in feet from the middle, east and south. `baseFt` is the recorded height of the place. */
  shape(x: number, z: number, state: State, baseFt: number, out: Ground): void;
  /** Where the land has to be finer than elsewhere, as for a canyon narrower than one of its cells: a circle, and how deep the tiles go
   *  there. At 12 a cell is drawn 220 ft wide, and each step down halves that. */
  finer?: { x: number; z: number; r: number; depth: number }[];
  /** Circles where nobody ploughs while the story has it so: x and z from the middle, and how far, in feet. */
  bare?(state: State): readonly (readonly [x: number, z: number, r: number])[];
  /** A lake that fills part of it while the story has it so. */
  lake?: Basin;
}
export interface Basin {
  /** Its shore when it is full. All in feet: from the middle, and from the height of the place. */
  ring(): [x: number, z: number][];
  levelFt: number; bedFt: number;
  full(state: State): boolean;
}
export const FORMS: Record<string, Form> = { rhuidean, 'emonds-field': emondsField, 'mist-camp': mistHollow, malden, 'natrins-barrow': natrinsBarrow, 'eye-of-the-world': eyeOfTheWorld, 'rebel-lake': rebelLake, 'field-of-merrilor': merrilor, 'alcair-dal': alcairDal,
  'tarwins-gap': tarwinsGap, 'blood-springs': bloodSprings, 'kandor-ford': kandorFord };

/** A form on the map, in miles, as a worker can be told of it. */
export interface Shaped { place: string; x: number; y: number; baseFt: number; state: State }

/** From this depth on. Samples of the tiles above lie a mile and more apart. */
const FROM_DEPTH = 5;
/** Those that shape a tile, its border included. `within` asks for those that shape any tile in it. */
export function shapedNear(all: readonly Shaped[], { z, tx, ty }: TileId, within = false): Shaped[] {
  if (z < FROM_DEPTH && !within) return [];
  const s = tileSize(z), b = s / 64;
  return all.filter(({ place, x, y }) => { const r = FORMS[place].reach / FEET_PER_MILE; return x + r > tx * s - b && x - r < (tx + 1) * s + b && y + r > ty * s - b && y - r < (ty + 1) * s + b; });
}
/** Whether a form wants a tile as deep as this one here. */
export function finerNear(all: readonly Shaped[], { z, tx, ty }: TileId): boolean {
  const s = tileSize(z);
  return all.some(({ place, x, y }) => FORMS[place].finer?.some((f) => {
    const cx = x + f.x / FEET_PER_MILE, cy = y - f.z / FEET_PER_MILE, r = f.r / FEET_PER_MILE;
    return z <= f.depth && Math.hypot(Math.max(tx * s - cx, 0, cx - (tx + 1) * s), Math.max(ty * s - cy, 0, cy - (ty + 1) * s)) < r;
  }));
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

/** Where nobody ploughs just now, in miles. */
export const bareIn = (near: readonly Shaped[]): { x: number; y: number; r: number }[] => near.flatMap(({ place, x, y, state }) => (FORMS[place].bare?.(state) ?? []).map(([dx, dz, r]) => ({ x: x + dx / FEET_PER_MILE, y: y - dz / FEET_PER_MILE, r: r / FEET_PER_MILE })));
