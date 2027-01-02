// The beasts of the fields (src/farmland/herds.ts) as herds that live. The fields say which beasts stand where, clear of roads, water and
// houses. They graze round those very places, and stay inside their own hedges. Which breed it is, is ours.
import { FEET_PER_MILE, type XY } from '../../contracts';
import type { Grazer } from '../../farmland/herds';
import { isLane, LANE, plotAt } from '../../farmland/plots';
import type { When } from '../../story/when';
import { ASLEEP, GRAZING, type Kept } from './homes';
import type { Habits } from './mind';
import { lambing } from './wild';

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

const WATCH: Habits = { lie: [5, 3, 9], stand: [3, 1, 4], walk: [2, 4, 10] }, FROLIC: Habits = { stand: [3, 1, 2], walk: [3, 2, 5], trot: [2, 2, 6], graze: [1, 1, 2], lie: [1, 2, 6] };
/** Share of the flocks with a dog, of those with so many sheep or more, and lambs to a ewe in spring. */
const DOG = 0.5, FLOCK = 5, LAMBS = 0.6;
/** What goes with a flock: a dog that lies and watches it, and lambs in spring. The books have dogs about the farms and lambs born dead in the
 *  bad spring (EotW 1, 34). How many there are is ours. */
export function beside(all: readonly Grazer[], now: When): { pos: XY; home: Kept; seed: number }[] {
  if (all[0].kind !== 'sheep' || all.length < FLOCK) return [];
  const flock = kept(all), { pos, seed, home: { patch } } = flock, spots = all.map((g) => [(g.x - pos[0]) * FEET_PER_MILE, (pos[1] - g.y) * FEET_PER_MILE] as const), out: ReturnType<typeof beside> = [];
  const among = (x: number, z: number, by: number) => spots.some(([a, b]) => Math.hypot(a - x, b - z) < by);
  let next = 0;
  // Each keeps clear of where the ewes began, and they never go far from there.
  if (lambing(now)) out.push({ pos, seed: seed + 1, home: { beast: 'lamb', many: Math.round(all.length * LAMBS), gap: 2.2, habits: FROLIC, night: ASLEEP, patch: { spot: (rng) => { const [x, z] = spots[next++ % spots.length], a = rng() * Math.PI * 2; return [x + 3.2 * Math.cos(a), z + 3.2 * Math.sin(a)]; }, free: patch.free } } });
  if ((all[0].seed * 7919) % 1 < DOG) out.push({ pos, seed: seed + 2, home: { beast: 'sheepdog', many: 1, gap: 5, habits: WATCH, night: ASLEEP, patch: { spot: (rng) => { const [x, z] = spots[Math.floor(rng() * spots.length)], a = rng() * Math.PI * 2; return [x + 14 * Math.cos(a), z + 14 * Math.sin(a)]; }, free: (x, z) => !among(x, z, 9) && patch.free(x, z) } } });
  return out;
}
