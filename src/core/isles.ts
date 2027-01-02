// A city on an island in a lake, and the bridges that lead onto it. Where they stand is in world/isles.json: tools/solve/skeleton.py draws
// the shores from it, tools/roads leads the roads over, tools/harbours stands the bridges up, and the town builds its wall. Pure.
import given from '../../world/isles.json';
import { FEET_PER_MILE, type World, type XY } from '../contracts';

interface Isle {
  lake: string; radiusFt: number;
  /** Ground between the wall and the water. */
  strandFt: number;
  /** The building of the kits that each bridge is, and how long that is from the wall to the far shore. */
  bridge: string; longFt: number;
  /** Degrees clockwise from north. The first has the end of its spit for a way into the ring of the lake. */
  bridges: { to: string; heading: number }[];
  /** Where the wall runs: degrees clockwise from north, and its distance in shares of the radius. */
  wall: number[][];
}
const all = given as Record<string, Isle>;
/** Feet from the line of the wall to the near end of a bridge. */
export const FROM_WALL = 40;
const way = (heading: number): [x: number, z: number] => [Math.sin((heading * Math.PI) / 180), -Math.cos((heading * Math.PI) / 180)];

export const isleOf = (place: string): Isle | undefined => all[place];
/** The line of its wall in shares of its radius, x east and z south, and the ways its gates look, in radians clockwise from east. */
export function wallOf(place: string): { outline: [number, number][]; gates: number[] } | undefined {
  const isle = all[place];
  return isle && { outline: isle.wall.map(([h, r]) => { const [x, z] = way(h); return [x * r, z * r]; }), gates: isle.bridges.map((b) => { const [x, z] = way(b.heading); return Math.atan2(z, x); }) };
}
/** The middle of each bridge in feet from the middle of town, x east and z south, and the way out over it. */
export function bridgesOfIsle(place: string): { id: string; x: number; z: number; out: number; longFt: number }[] {
  const isle = all[place], far = isle && isle.radiusFt + FROM_WALL + isle.longFt / 2;
  return (isle?.bridges ?? []).map(({ heading }) => { const [x, z] = way(heading); return { id: isle.bridge, x: x * far, z: z * far, out: Math.atan2(z, x), longFt: isle.longFt }; });
}
/** Both ends of every such bridge in miles. */
export function isleBridges({ places }: Pick<World, 'places'>): { inner: XY; outer: XY; town: XY }[] {
  return places.flatMap(({ id, pos }) => bridgesOfIsle(id).map(({ x, z, out, longFt }) => {
    const end = (s: number): XY => [pos[0] + (x + (s * longFt * Math.cos(out)) / 2) / FEET_PER_MILE, pos[1] - (z + (s * longFt * Math.sin(out)) / 2) / FEET_PER_MILE];
    return { inner: end(-1), outer: end(1), town: pos };
  }));
}
