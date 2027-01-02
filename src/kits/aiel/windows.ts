// The great windows of coloured glass in Rhuidean: tall calm people, sunrises and skies full of stars (TSR 24).
import type { Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { BLUE, GOLD, LINEN, MARBLE, NIGHT, PALE, ROSE, SKIN, SKY } from './mats';

const BLACK = NIGHT;
/** What a great window shows, from its ground forward. */
const SCENES = {
  blue: [['glass-ground', SKY, 1.15], ['glass-robe', BLUE, 1.35], ['glass-skin', LINEN, 1], ['glass-hair', BLACK, 0.7]],
  red: [['glass-ground', GOLD, 1], ['glass-robe', ROSE, 1.3], ['glass-skin', SKIN, 1.15], ['glass-hair', BLACK, 0.9]],
  dawn: [['glass-ground', ROSE, 1.5], ['glass-sun', GOLD, 1.25], ['glass-hills', PALE, 0.8]],
  night: [['glass-ground', BLUE, 0.9], ['glass-stars', LINEN, 1.15], ['glass-hills', NIGHT, 1]],
} as const satisfies Record<string, readonly (readonly [string, Mat, number])[]>;
/** `k` is its size against one 20 wide and 24 high. The middle of its sill is at (x, y). */
export function great(wall: Raise, x: number, y: number, k: number, scene: keyof typeof SCENES, z = 0.3, figure = k) {
  for (const [part, mat, shade] of SCENES[scene]) { const own = /robe|skin|hair/.test(part) ? figure : k; wall.put(part, mat, x, y + 2 * (k - own), z, { size: [20 * own, 25 * own, undefined], shade, seen: 6 }); }
  wall.put('window-great', MARBLE, x, y, z, { size: [20 * k, 25 * k, Math.min(3, 1.5 * k)], seen: 0 });
}
