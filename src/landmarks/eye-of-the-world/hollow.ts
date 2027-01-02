// The way down to the Eye of the World and the cavern it lies in, as plain sums. All in feet: `x` east of the arch, `d` north of it and
// into the hill, `y` up from the ground under the arch.
//
// From the book (EotW 50): behind the arch a corridor winds gently down, its walls rounded overhead as the arch is, and high enough for the Green
// Man. It opens on a vast dome over a pool in the shape of an eye, and the walk between pool and wall is some five paces
// wide. Ours are all other measures, how the corridor winds, that one comes out at the long side of the pool, and how deep it is once empty.
import { BANK } from '../../kits/green-man/parts';
import { ARCH_Z } from '../../kits/green-man/scenes';
import type { Cave } from '../../core/caves';
import { smooth } from '../kit';

/** Where the corridor begins, south of the clearing's middle. */
export const MOUTH_Z = ARCH_Z - 2.3;
/** Half the corridor's width, and how high its walls stand before they round over. */
export const OPEN = 5, SPRING = 13, TALL = OPEN + SPRING;
export const DEEP = 380;
/** The corridor's middle and floor. It sets out level, and is level again before the cavern. */
export const middle = (d: number) => 26 * (1 - Math.cos(Math.max(0, Math.min(DEEP, d)) / 67));
const SLOPE = 0.2;
/** Before its beginning, the floor lies with the land, which falls away from the arch a little. */
export const floorOf = (d: number) => { if (d < 0) return 0.15 * d; const t = Math.max(0, Math.min(DEEP, d)); return -SLOPE * (t - 5 * smooth(0, 14, t) - Math.max(0, t - DEEP + 20) ** 2 / 40); };
export const FLOOR = floorOf(DEEP);

/** The pool: half its length and its width, the edging round it, and the walk to the wall. */
export const POOL = { long: 62, wide: 27, edge: 1.3, walk: 15.5, deep: 13 } as const;
/** The outline of an eye, 1 on its edge and less within. `x` and `z` from its middle. */
export const almond = (x: number, z: number) => Math.abs(z / POOL.wide) + Math.abs(x / POOL.long) ** 1.7;
export const shore = (n: number, grow = 0): [x: number, z: number][] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI, u = Math.cos(a), x = Math.sign(u) * Math.abs(u) ** 0.8, z = Math.sign(Math.sin(a)) * (1 - Math.abs(x) ** 1.7);
  return [x * (POOL.long + grow), z * (POOL.wide + grow)];
});
/** How far the wall is from the middle of the pool, by the way one looks: a walk's width from the nearest water. */
const ROUND = 180, walls: number[] = [];
export function wallAt(a: number): number {
  if (!walls.length) {
    const edge = shore(160), off = POOL.edge + POOL.walk;
    for (let i = 0; i < ROUND; i++) {
      const c = Math.cos((i / ROUND) * 2 * Math.PI), s = Math.sin((i / ROUND) * 2 * Math.PI);
      let r = 20;
      while (almond(r * c, r * s) < 1 || edge.some(([x, z]) => Math.hypot(r * c - x, r * s - z) < off)) r += 0.25;
      walls.push(r);
    }
  }
  const t = (((a / (2 * Math.PI)) % 1) + 1) % 1 * ROUND, i = Math.floor(t);
  return walls[i % ROUND] + (walls[(i + 1) % ROUND] - walls[i % ROUND]) * (t - i);
}
/** The wall stands upright so far, and then draws in to a dome. */
export const UPRIGHT = 21, HIGH = 62;
export const domeAt = (share: number) => UPRIGHT + (HIGH - UPRIGHT) * Math.sqrt(Math.max(0, 1 - share * share));
/** Half the flat piece of wall that the corridor comes through, and where the middle of the pool is. */
export const PANEL = 9;
const reach = (() => { let r = 0; for (let i = 0; i < 6; i++) r = wallAt(-Math.PI / 2 + Math.asin(Math.min(1, PANEL / (r || 44)))); return Math.sqrt(r * r - PANEL * PANEL); })();
export const MID = { x: middle(DEEP), d: DEEP + reach } as const;

/** The steps in the empty pool, from its near side to the crystal in its middle. */
export const STAIR = { half: 3, from: POOL.wide + 0.4, to: 6.5, n: 20 } as const;
/** The ground of the empty pool, under the walk. */
export const bowl = (x: number, z: number) => -POOL.deep * (1 - Math.min(1, almond(x, z)) ** 3);
/** `z` is from the pool's middle, and the corridor is where it is less than nothing. */
export const stair = (z: number) => -POOL.deep * Math.min(1, Math.max(0, Math.ceil(((z + STAIR.from) / (STAIR.from - STAIR.to)) * STAIR.n) / STAIR.n));

/** What is here for an eye at a height. */
export function hollowAt(x: number, d: number, y: number, empty: boolean): Cave | null {
  const u = x - MID.x, v = d - MID.d, r = Math.hypot(u, v), wall = wallAt(Math.atan2(v, u)), door = v < 0 && Math.abs(u) < OPEN - 1;
  if (d > DEEP - 1 && r < wall + 30) {
    if (y > FLOOR + HIGH + 25) return null;
    const inPool = almond(u, v) < 1, onStair = empty && Math.abs(u) < STAIR.half && v < -STAIR.to + 1 && v > -STAIR.from - 1;
    const low = !inPool && !onStair ? 0 : empty ? Math.max(bowl(u, v), onStair ? stair(v) : -Infinity) : 0;
    return { floorFt: FLOOR + low, roofFt: FLOOR + (d < DEEP + 2 ? TALL - 4 : domeAt(Math.min(1, r / wall)) - 5), wall: (r > wall - 1.8 && !door) || (empty && r < 3), drop: inPool && !onStair && (!empty || low > -POOL.deep * 0.8) };
  }
  const t = Math.max(0, d), off = Math.abs(x - middle(t)), floorFt = floorOf(d);
  // Under the arch itself only the opening counts, and behind it, where the bank is thin, little more: see bankAt().
  if (d < -6 || d > DEEP || off > (d < 4 ? OPEN - 0.7 : d < 80 ? OPEN + 3 : OPEN + 30) || y > floorFt + TALL) return null;
  return { floorFt, roofFt: floorFt + TALL - 2.5, wall: off > OPEN - 0.9 };
}

/** The bank round the arch, which one can walk about on. It stops whoever comes up to its face, and whoever reaches its brow.
 *  `landFt` is how high the land lies there, from the foot of the arch as everything else. */
export function bankAt(x: number, d: number, y: number, landFt: (x: number, d: number) => number): Cave | null {
  const across = Math.abs(x) / BANK.half, back = (d + 2) / BANK.back;
  if (d < 0 || across > 1 || back > 1) return null;
  const top = ((BANK.high - 2) * (1 - across ** 2) ** 1.5 - 3) * (1 - back ** 3) - 6 * back ** 3, land = landFt(x, d);
  if (top < land + 0.3) return null;
  return y > top - 1 ? { floorFt: top, roofFt: Infinity, drop: d < 8 && top > land + 6 } : { floorFt: land, roofFt: Infinity, wall: true };
}
