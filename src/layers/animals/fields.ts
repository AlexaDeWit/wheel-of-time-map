// The beasts of the fields (src/farmland/herds.ts) as herds that live. The fields say which beasts stand where, clear of roads, water and
// houses. They graze round those very places, and stay inside their own hedges. Which breed it is, is ours.
import { FEET_PER_MILE, type XY } from '../../contracts';
import type { Grazer } from '../../farmland/herds';
import { isLane, LANE, plotAt } from '../../farmland/plots';
import { ASLEEP, GRAZING, type Kept } from './homes';

const FT = 1 / FEET_PER_MILE;
/** Feet from a hedge or wall, and from where the field put one of them, or how far apart they keep. */
const HEDGE = 12, ROUND = 26;
const GAP: Record<Grazer['kind'], number> = { sheep: 4.6, goat: 4.6, cow: 9, horse: 11 };
/** Of the herds of cattle, the share that are black beef cattle and not milk cows. */
const BEEF = 0.35;

/** A field's beasts, and their middle. */
export function kept(all: readonly Grazer[]): { pos: XY; home: Kept; seed: number } {
  const { kind, x, y, seed } = all[0], pos: XY = [all.reduce((s, g) => s + g.x, 0) / all.length, all.reduce((s, g) => s + g.y, 0) / all.length], own = plotAt(x, y);
  const spots = all.map((g) => [(g.x - pos[0]) * FEET_PER_MILE, (pos[1] - g.y) * FEET_PER_MILE] as const), { plot: p } = own, room = (by: number) => (HEDGE + (isLane(by) ? LANE : 0)) * FT;
  let next = 0;
  return { pos, seed: 1 + Math.floor(seed * 1e6), home: {
    beast: kind === 'cow' && seed < BEEF ? 'beef' : kind, many: all.length, gap: GAP[kind], habits: GRAZING, night: ASLEEP,
    ...(kind === 'sheep' && { coat: 0 }), ...(kind === 'horse' && { bare: ['saddle'] }),
    patch: {
      spot: () => spots[next++ % spots.length],
      free(e, s) {
        if (!spots.some(([a, b]) => Math.hypot(a - e, b - s) < ROUND)) return false;
        const { i, j, plot, u, v } = plotAt(pos[0] + e * FT, pos[1] - s * FT);
        return i === own.i && j === own.j && plot.node === p.node && u - p.x0 > room(p.west) && p.x0 + p.w - u > room(p.east) && v - p.y0 > room(p.south) && p.y0 + p.h - v > room(p.north);
      },
    },
  } };
}
