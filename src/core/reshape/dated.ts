// What the map's date makes of the forms in this folder: the land as it stands, and the lakes that come with it. Apart from
// index.ts, which the baking of the roads loads too, so that a new chapter in story/changes.ts never bakes the world again.
import { FEET_PER_MILE, type World, type XY } from '../../contracts';
import { stateOf } from '../../story/changes';
import type { State, When } from '../../story/when';
import { FORMS, type Shaped } from '.';

/** One for each lap of the world that a tile may lie on. */
export function shapedIn({ places, meta }: World, now: When): Shaped[] {
  const lap = meta.xMax - meta.xMin;
  return places.flatMap((p) => (p.id in FORMS ? [-lap, 0, lap].map((by) => ({ place: p.id, x: p.pos[0] + by, y: p.pos[1], baseFt: p.elevFt, state: stateIn(p.id, now) })) : []));
}
const stateIn = (place: string, now: When): State => { const { subject } = FORMS[place]; return subject ? stateOf(subject, now) : 'as-drawn'; };

/** A lake that comes or goes with the story: its shore in miles round the world, its levels above the sea. */
export interface DatedLake { ring: XY[]; levelFt: number; bedFt: number; full(now: When): boolean }
export const datedLakes = ({ places }: World): DatedLake[] => places.flatMap((p) => {
  const lake = FORMS[p.id]?.lake;
  return lake ? [{ ring: lake.ring().map(([x, z]): XY => [p.pos[0] + x / FEET_PER_MILE, p.pos[1] - z / FEET_PER_MILE]), levelFt: p.elevFt + lake.levelFt, bedFt: p.elevFt + lake.bedFt, full: (now) => lake.full(stateIn(p.id, now)) }] : [];
});
