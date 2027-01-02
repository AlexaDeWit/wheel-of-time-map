// Rows of houses wall to wall along the streets of a crowded city: as long and as deep as the ground allows, and shorter where streets bend or
// meet, so that no gap is left but those that are meant. Pure, like plan.ts.
import type { P2 } from './basics';
import type { Box } from './plotted';

/** What is tried for a row of houses, in shares of its width and its depth, if the city doesn't say. */
const SIZES = [[1, 1], [1, 0.72], [0.6, 1], [0.6, 0.72], [0.34, 1], [0.34, 0.6]] as const;
/** The same where a row is as long as its block. It gives up yard before it gives up a house. */
export const CLOSE = [[1, 1], [1, 0.84], [1, 0.68], [1, 0.54], [0.72, 1], [0.72, 0.68], [0.5, 1], [0.5, 0.68]] as const;
/** Feet: the least front that a house needs. */
const LEAST = 34, STEP = 12;

export interface Rows<F> {
  /** Feet of front for the next row, and of the gap after it. 0 for a stretch of `gap` feet with no house at all. */
  wide(front: F, x: number, z: number): number; gap(front: F, x: number, z: number): number;
  /** Feet from the street to the end of the yards. */
  deep(front: F): number;
  /** Is there room? The first asks of a small plot whether a row is worth trying at all. */
  clear(at: Box): boolean; fits(at: Box, front: F): boolean;
  stand(at: Box, front: F): void;
  /** If given, a row is as long as the ground that is free, up to this many feet, and `wide` only says where there is none. So a block between two lanes is one row or a few
   *  even ones, with no stump left over. */
  most?(front: F, x: number, z: number): number;
  /** In place of SIZES. */
  sizes?: readonly (readonly [w: number, d: number])[];
}
/** Fills both sides of every street, in the order given: the first gets the corners. */
export function* wallToWall<F extends { pts: readonly P2[]; width: number }>(fronts: readonly F[], how: Rows<F>): Generator<void, void> {
  for (const front of fronts) for (const side of [-1, 1]) {
    yield;
    const { pts, width } = front, deep = how.deep(front), far = [0];
    for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let from = 0, i = 1, w = 0; from < far[far.length - 1] - LEAST;) {
      const place = (wide: number, d: number): Box => {
        const mid = from + wide / 2;
        while (i > 1 && far[i - 1] > mid) i--;
        while (i < pts.length - 1 && far[i] < mid) i++;
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], t = (mid - far[i - 1]) / (far[i] - far[i - 1]), turn = Math.atan2(bz - az, bx - ax), off = side * (width / 2 + d / 2 + 3);
        return { x: ax + (bx - ax) * t - off * Math.sin(turn), z: az + (bz - az) * t + off * Math.cos(turn), turn: side < 0 ? turn : turn + Math.PI, w: wide, d };
      };
      const least = place(LEAST, deep / 2);
      if (!w) { w = how.wide(front, least.x, least.z); if (!w) { from += how.gap(front, least.x, least.z); continue; } }
      let plot: Box | undefined;
      if (how.most && how.clear(least)) {
        const most = how.most(front, least.x, least.z), end = far[far.length - 1] - from;
        let run = LEAST;
        while (run < most * 2 && run + STEP <= end) { const start = from; from += run - LEAST + STEP; const ok = how.clear(place(LEAST, deep * 0.7)); from = start; if (!ok) break; run += STEP; }
        w = run > most ? run / Math.ceil(run / most) : run;
      }
      if (how.clear(least)) for (const [u, v] of how.sizes ?? SIZES) if (w * u >= LEAST && from + w * u <= far[far.length - 1]) { const at = place(w * u, deep * v); if (how.fits(at, front)) { plot = at; break; } }
      if (!plot) { from += 16; continue; } // the next begins a few steps on
      from += plot.w + how.gap(front, plot.x, plot.z); w = 0;
      how.stand(plot, front);
    }
  }
}
