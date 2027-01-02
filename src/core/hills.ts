// Hills under a town that the books tell of: the bake knows nothing of them, and the page raises them on its land. Pure, as the
// terrain's worker and the plans of towns both use it. How high they are and where is in world/hills.json. Hills that were cut
// square are in terraces.ts.
import given from '../../world/hills.json';
import { FEET_PER_MILE, type Place, type World, type XY } from '../contracts';
import { seated, spreadOf, terraceFt, type Terraces } from './terraces';
import { tileSize, type TileId } from './tiles';

/** `at` in feet from the middle of town, x east and z south. `rise`: feet from there, and feet of height. Each is a step, level at both ends. */
interface Hill { at: number[]; rise: number[][]; /** It breaks off in a bluff between these two distances from the middle of town, in feet. */ bluff?: number[] }
/** Within the first of `level`, in feet from the middle, all other unevenness of the land is gone. Past the second it is as it was. */
interface Hills { level: number[]; /** The level ground lies so many feet above the water of this lake, and not at the height of the middle. */ over?: { lake: string; ft: number }; hills: Hill[]; /** What is cut square. The other hills then keep off it. */ terraces?: Terraces }
/** The hills of a town on the map: its middle in miles, and the height of the land there without them. */
export interface Raised extends Hills { x: number; y: number; baseFt: number; /** Miles. */ reach: number }

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const all = given as Record<string, Hills>;

/** Feet that the hills of a town add to the land at a point, in feet from its middle. */
export function riseFt(hills: readonly Hill[], x: number, z: number): number {
  let sum = 0;
  for (const { at, rise, bluff } of hills) {
    const r = Math.hypot(x - at[0], z - at[1]);
    if (r >= rise[rise.length - 1][0]) continue;
    let ft = rise[0][1];
    for (let i = 1; i < rise.length && r > rise[i - 1][0]; i++) ft = rise[i - 1][1] + (rise[i][1] - rise[i - 1][1]) * ease((r - rise[i - 1][0]) / (rise[i][0] - rise[i - 1][0]));
    sum += bluff ? ft * (1 - ease((Math.hypot(x, z) - bluff[0]) / (bluff[1] - bluff[0]))) : ft;
  }
  return sum;
}
export const hillsOf = (place: string): readonly Hill[] => all[place]?.hills ?? [];
export const terracesOf = (place: string): Terraces | undefined => all[place]?.terraces;
/** Where the middle of a town with terraces is, in miles. Its streets have to lie so on the ground's samples that each step falls between two. */
export function terracedAt({ meta }: World, place: Place): XY | undefined {
  const [x, y] = meta.relief?.cities?.[place.id] ?? place.pos;
  return all[place.id]?.terraces && [seated(x), seated(y)];
}

export function hillsIn(world: World): Raised[] {
  const { places, meta, regions } = world;
  const lap = meta.xMax - meta.xMin;
  return places.flatMap((p) => {
    const mine = all[p.id];
    if (!mine) return [];
    const [x, y] = terracedAt(world, p) ?? meta.relief?.cities?.[p.id] ?? p.pos, reach = Math.max(mine.level[1], mine.terraces ? spreadOf(mine.terraces) : 0, ...mine.hills.map((h) => Math.hypot(...h.at) + h.rise[h.rise.length - 1][0])) / FEET_PER_MILE;
    return [-lap, 0, lap].map((by) => ({ ...mine, x: x + by, y, baseFt: mine.over ? (regions.find((r) => r.id === mine.over!.lake)?.levelsFt?.[0] ?? p.elevFt - mine.over.ft) + mine.over.ft : p.elevFt, reach }));
  });
}
/** Those that shape a tile, its border included. */
export function hillsNear(hills: readonly Raised[], { z, tx, ty }: TileId): Raised[] {
  const s = tileSize(z), b = s / 64;
  return hills.filter(({ x, y, reach }) => x + reach > tx * s - b && x - reach < (tx + 1) * s + b && y + reach > ty * s - b && y - reach < (ty + 1) * s + b);
}
/** Height of the land at a point in miles, where it would be `ft` without hills. */
export function raisedFt(hills: readonly Raised[], x: number, y: number, ft: number): number {
  for (const h of hills) {
    const dx = (x - h.x) * FEET_PER_MILE, dz = (h.y - y) * FEET_PER_MILE, r = Math.hypot(dx, dz);
    if (r > h.reach * FEET_PER_MILE) continue;
    ft += (h.baseFt - ft) * (1 - ease((r - h.level[0]) / (h.level[1] - h.level[0]))) + riseFt(h.hills, dx, dz) + (h.terraces ? terraceFt(h.terraces, dx, dz) : 0);
  }
  return ft;
}
