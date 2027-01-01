// The scene-wide scale curve. Tune it here and nowhere else.

const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Vertical exaggeration: 2 up to 10 miles high, 20 from 3,000 miles. Climbing never makes a
 *  mountain overtake the camera (tested in core.test.ts). */
export function exaggerationAt(altitudeMiles: number): number {
  return 2 * 10 ** smooth(Math.log(Math.max(altitudeMiles, 1e-3) / 10) / Math.log(300));
}

// There is no such curve for the size of things. Towns, landmarks and bridges keep their true size from every
// height, or they would grow over the rivers, roads and fields around them.
