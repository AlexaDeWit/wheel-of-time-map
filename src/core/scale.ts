// The two scene-wide scale curves. Tune them here and nowhere else.

const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Vertical exaggeration: 2 up to 10 miles high, 20 from 3,000 miles. Climbing never makes a
 *  mountain overtake the camera (tested in core.test.ts). */
export function exaggerationAt(altitudeMiles: number): number {
  return 2 * 10 ** smooth(Math.log(Math.max(altitudeMiles, 1e-3) / 10) / Math.log(300));
}

/** Size multiplier for buildings, trees and landmarks: true size near the ground, larger from afar. */
export function propScaleAt(altitudeMiles: number): number {
  return Math.max(1, (altitudeMiles / 3) ** 0.6);
}
