// Which places are towns, and how large. The page needs this much without the plans and the building kits.
import type { Harbour, Place } from '../../contracts';
import cities from '../../../world/cities.json';
import type { P2 } from './basics';
import { absent, own } from './kits';
import { hashText } from './random';

const SETTLED = new Set(['city', 'town', 'village', 'farm', 'inn', 'fortress', 'ruin', 'stedding']);
const RADIUS: Record<string, number[]> = { // by importance 1 to 5
  city: [6200, 4600, 3700, 3000, 2600], town: [2400, 2000, 1500, 1150, 900], village: [900, 700, 560, 460, 380],
  fortress: [1900, 1500, 1000, 800, 600], ruin: [3600, 2200, 1500, 1100, 700], inn: [180, 160, 140, 120, 120], farm: [420, 420, 420, 420, 420],
};
/** Feet. `homes` is how many mounds, and `waygate` where its Waygate stands, if the map has that as a place of its own: the two places' distance in feet. */
export interface Stedding { radius: number; homes: number; waygate?: P2 }
/** Twelve thousand people on average, five or six to a house. The Companion calls the young ones, such as Tsofu, much smaller. */
const OWN: Record<string, Partial<Stedding>> = {
  'stedding-tsofu': { homes: 300, waygate: [-2400, -5400] },
  'stedding-shangtai': { homes: 1600, waygate: [4800, -7800] },
};
const ACRES = 1.45; // to a house, in the middle and the thin edge together
export function sizeOf(id: string, hash: number): Stedding {
  const homes = OWN[id]?.homes ?? Math.round(1500 + 1400 * ((hash % 997) / 997)), radius = Math.sqrt((homes * ACRES * 43_560) / Math.PI);
  return { homes, radius, waygate: OWN[id]?.waygate };
}
/** Hawkwing's statue lies in one that was empty long before him. */
export const isStedding = (p: Place) => p.type === 'stedding' || p.id === 'artur-hawkwing-statue-ruin';
export const isTown = (p: Place) => SETTLED.has(p.type) && !absent.has(p.id);
export const radiusFt = (p: Place): number => isStedding(p) ? (p.type === 'ruin' ? 900 : p.status === 'inhabited' ? sizeOf(p.id, hashText(p.id)).radius : 1400) : (cities as Record<string, { radiusFt: number }>)[p.id]?.radiusFt ?? own[p.id]?.radius ?? RADIUS[p.type]?.[p.importance - 1] ?? 500;
/** Drawn by hand from what the books say of them: see `drawn` in plan.ts. */
const DRAWN = new Set(['emonds-field', 'al-thor-farm', 'black-tower', 'tar-valon']);
export const isDrawn = (p: Place) => DRAWN.has(p.id);
/** How far a harbour's docks and ships reach, in feet. */
export const portFt = ({ piers, ships }: Harbour) => Math.max(600, ...piers.map(([x, z, , long]) => Math.hypot(x, z) + long), ...ships.map(([, x, z]) => Math.hypot(x, z) + 200));
