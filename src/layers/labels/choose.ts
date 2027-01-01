// Picks which names to show, so that they never overlap. Pure, so it can be tested without a screen.

export interface Candidate<T> {
  item: T;
  /** Middle of the text's box on screen, in CSS pixels, and its size. */
  x: number; y: number; w: number; h: number;
  /** Lower goes first. */
  rank: number;
  /** At most one name is shown per group, e.g. one per river. */
  group?: string;
}

/** Best rank first, skipping whatever would touch a name already chosen. `gap` is in pixels. */
export function choose<T>(all: Candidate<T>[], most: number, gap = 4): Candidate<T>[] {
  const kept: Candidate<T>[] = [], groups = new Set<string>();
  for (const c of [...all].sort((a, b) => a.rank - b.rank)) {
    if (kept.length >= most) break;
    if (c.group && groups.has(c.group)) continue;
    if (kept.some((k) => Math.abs(k.x - c.x) * 2 < k.w + c.w + gap * 2 && Math.abs(k.y - c.y) * 2 < k.h + c.h + gap * 2)) continue;
    kept.push(c);
    if (c.group) groups.add(c.group);
  }
  return kept;
}

/** How far away a place of each importance can still be named, in miles. Index 0 is unused. */
const REACH = [0, 9000, 2500, 700, 220, 90];
export function reachMiles(importance: number, altitudeMiles: number): number {
  return Math.min(REACH[importance], (importance === 1 ? 350 : 180) + altitudeMiles * 7);
}

/** Down among the houses, names of far things would show through the walls, so only what is close is named. */
const AFOOT = 0.05, AFOOT_REACH = 3;
export const footReach = (milesAboveGround: number) => (milesAboveGround < AFOOT ? AFOOT_REACH : Infinity);

/** Importance leads and distance adjusts it, so a village underneath can beat a far-off town. */
export function rankOf(importance: number, miles: number, altitudeMiles: number): number {
  return importance + 1.4 * Math.log10(Math.max(1, miles / Math.max(1, altitudeMiles)));
}

/** Keeps text on a slanted line upright. Takes and gives degrees. */
export function readable(deg: number): number {
  const d = ((deg % 180) + 180) % 180;
  return d > 90 ? d - 180 : d;
}

/** Points along a line about every `every` miles where its name could go, clear of its ends. */
export function spotsAlong(points: readonly (readonly number[])[], every: number): number[] {
  let total = 0;
  const at = points.map((p, i) => (i ? (total += Math.min(every, Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]))) : 0));
  const n = Math.max(1, Math.round(total / every)), out: number[] = [];
  for (let k = 0, i = 0; k < n; k++) {
    while (i < at.length - 1 && at[i] < ((k + 0.5) / n) * total) i++;
    if (out.at(-1) !== i) out.push(i);
  }
  return out;
}
