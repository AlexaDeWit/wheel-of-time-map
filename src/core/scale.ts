// The scene-wide scales. Tune them here and nowhere else.

/** How much taller than real all heights are drawn: not at all, from a street or from space. The real scale of
 *  the world should be felt. From high up, mountains show through light, shadow and weave, which a style may strengthen. */
export const EXAGGERATION = 1;

/** Size multiplier for buildings, trees and landmarks: true size near the ground, larger from afar. */
export function propScaleAt(altitudeMiles: number): number {
  return Math.max(1, (altitudeMiles / 3) ** 0.6);
}
