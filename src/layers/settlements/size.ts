// Which places are towns, and how large. The page needs this much without the plans and the building kits.
import { CAMPS, campFt } from './camps';
import type { Harbour, Place } from '../../contracts';
import cities from '../../../world/cities.json';
import type { P2 } from './basics';
import { LONE } from './lone-places';
import { hashText } from './random';

/** Feet, for towns that are not as large as their kind and importance would have them. Emond's Field is as far as from the Wagon
 *  Bridge to past the last houses, Watch Hill as from the road to the far side of its hill, and the Black Tower to the corners of its wall, two miles on a side. The
 *  Towers of Midnight are the ring of towers in towers-of-midnight.ts and the bare plain round it. */
const RADII: Record<string, number> = {
  'tar-valon': 26_000, 'fal-dara': 1900, baerlon: 1900, whitebridge: 1900, aringill: 1500, 'four-kings': 1000,
  'emonds-field': 1100, 'watch-hill': 1300, 'deven-ride': 940, salidar: 1050, 'aybara-farm': 640, 'al-seen-farm': 640, 'taren-ferry': 480, tremonsien: 620, jurador: 1700, maderin: 2000,
  malden: 1300, 'cold-rocks-hold': 1700, 'smoke-springs-hold': 1250, 'kins-farm': 560, 'towers-of-midnight': 2500, 'shadar-logoth': 5200, 'seven-towers': 5600, 'black-tower': 7600, rhuidean: 9000,
};
/** Never drawn here: a landmark's own model fills them. */
const absent = new Set(['stone-of-tear']);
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
export const isTown = (p: Place) => p.id in LONE || (SETTLED.has(p.type) || p.id === 'kins-farm' || p.id in CAMPS) && !absent.has(p.id);
export const radiusFt = (p: Place): number => LONE[p.id]?.radius ?? (isStedding(p) ? (p.type === 'ruin' ? 900 : p.status === 'inhabited' ? sizeOf(p.id, hashText(p.id)).radius : 1400) : (cities as Record<string, { radiusFt: number }>)[p.id]?.radiusFt ?? RADII[p.id] ?? (p.id in CAMPS ? campFt(p.id) : undefined) ?? RADIUS[p.type]?.[p.importance - 1] ?? 500);
/** Drawn by hand from what the books say of them: see `drawn` in plan.ts. */
const DRAWN = new Set(['emonds-field', 'al-thor-farm', 'black-tower', 'tar-valon', 'towers-of-midnight', 'kins-farm', 'shadar-logoth', 'rhuidean', 'seven-towers', 'aybara-farm', 'al-seen-farm', 'watch-hill', 'deven-ride', 'salidar']);
export const isDrawn = (p: Place) => DRAWN.has(p.id) || p.id in LONE;
/** How far a harbour's docks and ships reach, in feet. */
export const portFt = ({ piers, ships, works }: Harbour) => Math.max(600, ...(works ?? []).map(([, x, z]) => Math.hypot(x, z) + 500), ...piers.map(([x, z, , long]) => Math.hypot(x, z) + long), ...ships.map(([, x, z]) => Math.hypot(x, z) + 200));
