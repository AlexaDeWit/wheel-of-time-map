// The docks and ships of a harbour, as a town of their own beside the town: laid out once from what the world says, so that
// nothing moves when the town or the ground comes in more finely. Pure, like plan.ts.
import type { Harbour } from '../../contracts';
import { raisePort } from '../../kits/ships/port';
import type { Placed } from '../../kits/format';
import { isThere } from '../../story/changes';
import type { When } from '../../story/when';
import { SEEN, Use } from './basics';
import type { Part, Root, Town } from './plan';
import { portFt } from './size';

/** A ship shows from as far off as this share of her length would. */
const SHARE = 0.55;
export function portPlan(port: Harbour, now?: When): Town {
  const parts: Part[] = [], details: Part[] = [], roots = new Map<Placed['foot'], { root: Root; long: number }>(), all = raisePort({ ...port, ships: port.ships.filter((s) => isThere(s[5], now)) });
  for (const p of all) if (!p.seen) {
    const { x, z } = p.foot!, mine = roots.get(p.foot), long = 2 * Math.hypot(p.x - x, p.z - z) + Math.max(p.w, p.d);
    if (mine) mine.long = Math.max(mine.long, long); else roots.set(p.foot, { root: { x, z }, long });
  }
  for (const { foot, as: _, ...p } of all) {
    const { root, long } = roots.get(foot)!;
    // All that makes up a ship's outline comes in as one, while she is a few pixels long.
    if (p.seen) details.push({ ...p, root, use: Use.Wall, seen: Math.min(p.seen, SEEN) }); else parts.push({ ...p, root, use: Use.Mark, seen: Math.round(long * SHARE) });
  }
  return { radius: portFt(port), parts, details, homes: [], streets: [], lanes: [], blocked: () => false, free: () => false, urban: false, beds: false };
}
