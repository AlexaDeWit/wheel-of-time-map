// Which places are towns, and how large. The page needs this much without the plans and the building kits.
import type { Harbour, Place } from '../../contracts';
import cities from '../../../world/cities.json';
import { absent, own } from './kits';

const SETTLED = new Set(['city', 'town', 'village', 'farm', 'inn', 'fortress', 'ruin', 'stedding']);
const RADIUS: Record<string, number[]> = { // by importance 1 to 5
  city: [6200, 4600, 3700, 3000, 2600], town: [2400, 2000, 1500, 1150, 900], village: [900, 700, 560, 460, 380],
  fortress: [1900, 1500, 1000, 800, 600], ruin: [3600, 2200, 1500, 1100, 700], stedding: [2600, 2400, 2100, 1700, 1500], inn: [180, 160, 140, 120, 120], farm: [420, 420, 420, 420, 420],
};
export const isTown = (p: Place) => SETTLED.has(p.type) && !absent.has(p.id);
export const radiusFt = (p: Place): number => (cities as Record<string, { radiusFt: number }>)[p.id]?.radiusFt ?? own[p.id]?.radius ?? RADIUS[p.type]?.[p.importance - 1] ?? 500;
/** Drawn by hand from what the books say of them: see `drawn` in plan.ts. */
const DRAWN = new Set(['emonds-field', 'al-thor-farm', 'tar-valon']);
export const isDrawn = (p: Place) => DRAWN.has(p.id);
/** How far a harbour's docks and ships reach, in feet. */
export const portFt = ({ piers, ships }: Harbour) => Math.max(600, ...piers.map(([x, z, , long]) => Math.hypot(x, z) + long), ...ships.map(([, x, z]) => Math.hypot(x, z) + 200));
