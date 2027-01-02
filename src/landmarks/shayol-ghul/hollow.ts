// The way down into the Pit of Doom, as plain sums: a tunnel, a ledge, and a round hall that rises through the mountain.
// All in feet from the middle of the cave's mouth: `d` to the west and into the mountain, `n` to the south, `y` up.
// From the books: wide enough for two abreast, slanting down almost from the start, with teeth of stone overhead. Further on it has lost
// all the height that the path won. It opens on a wide ledge over a lake of molten stone, in a great hole with no roof (LoC
// prologue, AMoL 25). Ours are all the measures, a tunnel wider than that so that one doesn't scrape along it, and where it bends.
import type { Cave } from '../../core/caves';
import { noise, smooth } from '../kit';

export const DEEP = 1_700, GRADE = 0.33;
/** The hall: its radius at the bottom, how far the ledge reaches into it, how far below it the lake lies, and how high over the lake the sky hangs. */
export const HALL = { radius: 250, ledge: 74, lake: 44, sky: 1_150 };
/** The tunnel's floor, its middle, half its width and its height. */
export const floorOf = (d: number) => -GRADE * Math.max(0, Math.min(DEEP, d) - 10);
export const middle = (d: number) => (11 * Math.sin(d / 131) + 5 * Math.sin(d / 57 + 1)) * smooth(10, 110, d) * smooth(DEEP - 4, DEEP - 110, d);
export const halfOf = (d: number) => 7.4 + 2.6 * noise(d / 43, 5) * smooth(0, 60, d);
export const tallOf = (d: number) => 12.5 + 6 * noise(d / 52, 9) * smooth(0, 80, d);
export const LEDGE_Y = floorOf(DEEP), LAKE_Y = LEDGE_Y - HALL.lake, SKY_Y = LAKE_Y + HALL.sky;
/** The hall's radius at a height. It draws together on the way up. */
export const radiusAt = (y: number) => HALL.radius * (1 - 0.36 * smooth(70, 760, y - LAKE_Y));
/** How far in the ledge breaks off. */
export const edgeAt = (n: number) => DEEP + HALL.ledge + 9 * Math.sin(n / 19) + 5 * Math.sin(n / 7.3 + 2) + 0.0011 * n * n;

/** What is here for an eye at a height. `hall` is false once nothing is left of it. */
export function hollowAt(d: number, n: number, y: number, hall = true): Cave | null {
  const far = Math.hypot(d - DEEP - HALL.radius, n), within = radiusAt(y);
  if (d < 0 || (d > DEEP - 60 && far < HALL.radius + 60 ? y > SKY_Y + 20 : y > 36)) return null;
  if (far < HALL.radius + 60 && d > DEEP - 2) {
    const ledge = d < edgeAt(n), wall = far > within - 4 && !(d < DEEP + 5 && Math.abs(n) < halfOf(DEEP) - 1), floorFt = ledge ? LEDGE_Y : LAKE_Y;
    return { floorFt, roofFt: hall ? SKY_Y - 25 : LEDGE_Y + 40, wall: wall || (!hall && d > edgeAt(n) - 9), drop: !ledge };
  }
  const off = Math.abs(n - middle(d)), wide = halfOf(d);
  if (d > DEEP + 4 || off > wide + 45) return null;
  return { floorFt: floorOf(d), roofFt: floorOf(d) + Math.max(8.6, tallOf(d) * 0.7), wall: off > wide - 0.8 };
}
