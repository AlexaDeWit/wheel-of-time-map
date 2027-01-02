// Holes that the story tears in the ground, which the bake knows nothing of: the page cuts them into its land from their
// day on. Pure, as the terrain's worker uses it. When a hole opens is in story/changes.ts, where its place is then 'gone'.
import { Biome, FEET_PER_MILE, type Place, type World, type XY } from '../contracts';
import { tileSize, type TileId } from './tiles';

/** `radius` and `waterDeep` in miles. The hole is the lower half of a ball, with water this deep at the bottom.
 *  `off`: its middle, in miles east and north of the place. */
const HOLES: Record<string, { radius: number; waterDeep: number; off: XY }> = {
  'shadar-logoth': { radius: 1.5, waterDeep: 0.09, off: [-0.13, -0.1] }, // about three miles across and perhaps half as deep, with water and ice at the bottom (CoT 19). Away from the Arinelle, which would pour into it
};
/** The middle in miles, the height of the rim, and that of the water, which may be far below the sea. */
export interface Hollow { place: string; x: number; y: number; radius: number; rimFt: number; waterFt: number }

/** Miles round the middle where no sea is drawn: a little more than the hole, as coarse ground slopes into it from further out. */
export const dryRadius = ({ radius }: Hollow) => radius + 0.4;

/** All of them, whether they are open yet or not. */
export const hollowsIn = (places: readonly Place[]): Hollow[] => places.flatMap((p) => {
  const it = HOLES[p.id];
  return it ? [{ place: p.id, x: p.pos[0] + it.off[0], y: p.pos[1] + it.off[1], radius: it.radius, rimFt: p.elevFt, waterFt: p.elevFt - (it.radius - it.waterDeep) * FEET_PER_MILE }] : [];
});
/** Miles from the middle to the edge of the water. */
export const waterRadius = ({ radius, rimFt, waterFt }: Hollow) => Math.sqrt(radius ** 2 - ((rimFt - waterFt) / FEET_PER_MILE) ** 2);

let known: { list: Hollow[]; lap: number } = { list: [], lap: Infinity };
/** Called once, before anybody asks floorFt(). */
export const knowHollows = ({ places, meta }: World) => (known = { list: hollowsIn(places), lap: meta.xMax - meta.xMin }).list;
/** The ground that one can come down to where the terrain is `ft` high: never below the water. That is the sea, but in a
 *  hole it lies deeper. */
export function floorFt([x, y]: XY, ft: number): number {
  if (ft >= 0) return ft;
  for (const h of known.list) {
    const dx = x - h.x;
    if (Math.hypot(known.lap === Infinity ? dx : dx - Math.round(dx / known.lap) * known.lap, y - h.y) < h.radius) return Math.max(h.waterFt, ft);
  }
  return 0;
}

/** How far beyond its radius a hole changes the land. */
const SPARE = 0.1;
/** Those that shape a tile, its border included. */
export function hollowsNear(list: readonly Hollow[], { z, tx, ty }: TileId): Hollow[] {
  const s = tileSize(z), b = s / 64;
  return list.filter(({ x, y, radius }) => { const r = radius + SPARE; return x + r > tx * s - b && x - r < (tx + 1) * s + b && y + r > ty * s - b && y - r < (ty + 1) * s + b; });
}

/** Uneven by place, about -1 to 1, in waves a mile long and shorter. */
const uneven = (x: number, y: number) => (Math.sin(x * 23.1 + 2.1 * Math.sin(y * 17.3)) + Math.sin(y * 29.7 + 1.7 * Math.sin(x * 21.9)) + 0.7 * Math.sin(x * 61 + y * 47 + 2 * Math.sin(y * 53))) / 2.7;
/** How far the side has fallen in, 0 to 1, by the direction from the middle. Most of it still stands. */
const fallen = (a: number) => Math.min(1, Math.max(0, Math.sin(a * 2 + 0.6) * 0.7 + Math.sin(a * 5 + 2.2) * 0.45 + Math.sin(a * 11) * 0.15 - 0.25));

/** What a hole makes of a point in miles where the land is `ft` high. Null where it leaves the land alone. */
export function hollowed(h: Hollow, x: number, y: number, ft: number): { ft: number; biome: Biome; /** Share of the trees that are left. */ trees: number } | null {
  const dx = x - h.x, dy = y - h.y, r = Math.hypot(dx, dy);
  if (r >= h.radius + SPARE) return null;
  const down = Math.min(1, Math.max(0, (r - h.radius) / 0.04)); // trees at the very edge have gone over it
  if (r >= h.radius) return { ft, biome: -1 as Biome, trees: down };
  const ball = h.rimFt - Math.sqrt(h.radius ** 2 - r * r) * FEET_PER_MILE;
  // Where the side has fallen in, it leans back from the rim instead of standing upright.
  const lean = h.rimFt - ((h.radius - r) / (0.04 + 0.42 * fallen(Math.atan2(dy, dx)))) * FEET_PER_MILE;
  const rough = uneven(x, y) * 90 * Math.min(1, (h.radius - r) / 0.05);
  const own = Math.max(ball, lean) + rough;
  if (own > h.waterFt + 8) return { ft: Math.min(ft, own), biome: own < ft ? Biome.Rock : -1 as Biome, trees: 0 };
  // Ice with open water between. Its height passes through the water's gently, so that even coarse ground cuts a clean edge.
  const ice = Math.sin(x * 38 + 1.9 * Math.sin(y * 27)) + Math.sin(y * 43 + 2.2 * Math.sin(x * 23)) + 0.45 + 0.8 * Math.sin(x * 11 + 2 * Math.sin(y * 8));
  return { ft: h.waterFt + Math.max(-40, Math.min(10, ice * 24)), biome: ice > 0 ? Biome.Ice : Biome.Lake, trees: 0 };
}
