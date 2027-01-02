// Country roads as part of the land (core/ways.ts), in pieces of a few miles that are worked out when somebody comes near.
import { FEET_PER_MILE, type World, type XY } from '../../contracts';
import { codeOf, thinned, Way, type Sheet } from '../../core/ways';
import { charts } from '../settlements/charts';
import { cultureOf, kits } from '../settlements/kits';
import { LONE } from '../settlements/lone-places';
import { isTown, radiusFt } from '../settlements/size';
import type { Course } from '../water/course';

/** Miles of road in a sheet, and between the points looked at on it. */
const PIECE = 12, STEP = 0.01;

export function sheetsOf(roads: readonly Course[]): Sheet[] {
  return roads.flatMap((c) => Array.from({ length: Math.ceil(c.length / PIECE) }, (_, i): Sheet => {
    const from = i * PIECE, to = Math.min(c.length, from + PIECE), mid = c.place((from + to) / 2), pos: XY = [mid.x, mid.y];
    return { pos, reach: (to - from) * 0.75 + 0.1, shapes: () => {
      const out: number[] = [];
      for (const run of c.drawn(from, to, STEP)) thinned(run.map((p): XY => [(p.x - pos[0]) * FEET_PER_MILE, (pos[1] - p.y) * FEET_PER_MILE]), mid.halfWidth * 2 * FEET_PER_MILE, codeOf(Way.Dirt), out);
      return new Float32Array(out);
    } };
  }));
}

/** Towns whose streets are laid out by a plan of their own, where the country road ends at the edge: see `joined` in plan.ts. What stands alone has
 *  no streets, and the road runs on past it. */
export function planned({ places, meta }: World): { pos: XY; r: number }[] {
  const moved = (meta as { relief?: { cities?: Record<string, number[]> } }).relief?.cities ?? {};
  return places.filter((p) => isTown(p) && !(p.id in LONE) && (charts[p.id] || kits[cultureOf(p)].layout === 'grid')).map((p) => ({ pos: moved[p.id] ? [moved[p.id][0], moved[p.id][1]] as XY : p.pos, r: radiusFt(p) / FEET_PER_MILE }));
}
/** Stretches of a road inside circles, in miles along. */
export function inside(c: Course, circles: readonly { pos: XY; r: number }[], lap: number): [number, number][] {
  const out: [number, number][] = [];
  for (const { pos, r } of circles) for (let s = 0, from = -1; ; ) {
    const p = c.place(Math.min(s, c.length)), dx = p.x - pos[0], off = Math.hypot(dx - Math.round(dx / lap) * lap, p.y - pos[1]) - r, last = s >= c.length;
    if (off < 0 && from < 0) from = s;
    if (from >= 0 && (off >= 0 || last)) { out.push([from ? from : -1, last && off < 0 ? c.length + 1 : s]); from = -1; }
    if (last) break;
    s += Math.max(0.005, Math.abs(off) * 0.9);
  }
  return out;
}
