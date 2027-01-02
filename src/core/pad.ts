// Ground made level for something large that lays its own ground on top, such as Tar Valon's island.
// Pure: the terrain's worker uses it. pads.ts finds the pads.
import type { World, XY } from '../contracts';
import { tileSize, type TileId } from './tiles';

export interface Pad {
  /** Outline in world miles of what the landmark fills. Roads and rivers stop at it. */
  ring: XY[];
  /** Height of the landmark's streets and quays. elevFt() reports it inside the ring. */
  floorFt: number;
  /** How far under the floor the terrain lies, so that it never shows through. */
  dropFt: number;
  /** The same from half a mile beyond the ring, where the ground meets the rivers again. */
  outerDropFt: number;
  /** Miles beyond the ring over which elevFt() stays at the floor, and then comes down to the terrain. The
   *  landmark's own ground must follow elevFt() there. */
  bank: [level: number, end: number];
  /** Miles beyond the ring that the terrain is level, and where it has its own shape again. */
  ground: [level: number, end: number];
  /** Circles along the rivers outside the ring. There is no bank there. */
  mouths: { at: XY; radius: number }[];
  /** Bridges onto it: the end on the land, the end on the landmark, the place the landmark stands for, and the id of the
   *  village at the outer end. `tools/roads` leads roads to them. */
  bridges?: { outer: XY; inner: XY; town: XY; village?: string }[];
}
/** The default export of a `pad.ts` in a landmark's folder. Null where its place is not in this world. */
export type MakePad = (world: World) => Pad | null;

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const fall = (miles: number, [level, end]: [number, number]) => 1 - ease((miles - level) / (end - level));

/** Miles to the ring from outside it, 0 inside. */
export function milesOutside(ring: XY[], x: number, y: number): number {
  let best = Infinity, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], dx = ring[i][0] - ax, dy = ring[i][1] - ay, px = x - ax, py = y - ay;
    if (py < 0 !== py < dy && px < (dx * py) / dy) inside = !inside;
    const t = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, (px - dx * t) ** 2 + (py - dy * t) ** 2);
  }
  return inside ? 0 : Math.sqrt(best);
}

const dropAt = (p: Pad, miles: number) => p.dropFt + (p.outerDropFt - p.dropFt) * ease(miles / 0.5);

const boxes = new WeakMap<Pad, [number, number, number, number]>();
function touches(p: Pad, x0: number, y0: number, x1: number, y1: number, more: number): boolean {
  let b = boxes.get(p);
  if (!b) {
    const xs = p.ring.map(([x]) => x), ys = p.ring.map(([, y]) => y);
    boxes.set(p, b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
  }
  return b[0] - more < x1 && b[2] + more > x0 && b[1] - more < y1 && b[3] + more > y0;
}

/** The pads that shape a tile, its border included. */
export function padsIn(pads: Pad[], { z, tx, ty }: TileId): Pad[] {
  const s = tileSize(z), b = s / 64;
  return pads.filter((p) => touches(p, tx * s - b, ty * s - b, (tx + 1) * s + b, (ty + 1) * s + b, p.ground[1]));
}

/** Height of the terrain at a point, where it would be `ft` without the pads. */
export function levelled(pads: Pad[], x: number, y: number, ft: number): number {
  for (const p of pads) if (touches(p, x, y, x, y, p.ground[1])) {
    const miles = milesOutside(p.ring, x, y);
    ft += (p.floorFt - dropAt(p, miles) - ft) * fall(miles, p.ground);
  }
  return ft;
}

/** How far the ground that landmarks lay over the terrain stands above it at a point. */
export function laidOver(pads: Pad[], x: number, y: number): number {
  let ft = 0;
  for (const p of pads) if (touches(p, x, y, x, y, p.bank[1])) {
    const miles = milesOutside(p.ring, x, y);
    let share = fall(miles, p.bank);
    if (miles) for (const { at, radius } of p.mouths) share *= ease((Math.hypot(x - at[0], y - at[1]) - radius) / 0.2);
    ft = Math.max(ft, dropAt(p, miles) * share);
  }
  return ft;
}

/** Whether a landmark fills a point with ground or water of its own. */
export const isFilled = (pads: Pad[], x: number, y: number) => pads.some((p) => touches(p, x, y, x, y, 0) && !milesOutside(p.ring, x, y));

/** The stretches of a line that lie inside a ring, in miles along it. */
export function stretchesInside(pads: Pad[], length: number, place: (miles: number) => { x: number; y: number }): [number, number][] {
  const out: [number, number][] = [], step = 0.02;
  for (const { ring } of pads) {
    let from = -1;
    for (let s = 0; s <= length + step; ) {
      const { x, y } = place(Math.min(s, length)), away = s > length ? Infinity : milesOutside(ring, x, y);
      if (!away && from < 0) from = s;
      if (away && from >= 0) { out.push([from, Math.min(s, length)]); from = -1; }
      s += away ? Math.max(step, away === Infinity ? step : away * 0.5) : step;
    }
  }
  return out;
}

/** Recorded height of the river nearest to a point, if one runs within `miles`. */
export function riverFt({ lines }: World, [x, y]: XY, miles: number): number | null {
  let best = miles, ft: number | null = null;
  for (const l of lines) if (l.type === 'river') for (const p of l.points) {
    const d = Math.hypot(p[0] - x, p[1] - y);
    if (d < best) { best = d; ft = p[2]; }
  }
  return ft;
}
