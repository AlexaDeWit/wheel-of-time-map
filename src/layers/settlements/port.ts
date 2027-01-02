// The docks and ships of a harbour, as a town of their own beside the town: laid out once from what the world says, so that
// nothing moves when the town or the ground comes in more finely. Pure, like plan.ts.
import type { Harbour } from '../../contracts';
import { raisePort } from '../../kits/ships/port';
import { stand, type Placed } from '../../kits/format';
import { isThere } from '../../story/changes';
import type { When } from '../../story/when';
import { SEEN, Use } from './basics';
import { WATER } from './kits';
import type { Part, Root, Town } from './plan';
import { WORKS } from './works';
import { standing } from './dress';
import { portFt } from './size';

/** A ship shows from as far off as this share of her length would. */
const SHARE = 0.55;
/** The gallery's own water, in broad sheets. */
const isSea = (p: Placed) => p.mat === WATER && p.w * p.d > 2500;
/** A building of the kits that stands in the water, on its own stone. All of it goes by the height of the water, so it has one foot, at its seaward end. */
export function worksOf([id, x, z, turn, over]: NonNullable<Harbour['works']>[number], now?: When): Placed[] {
  const { keep, again, out, front, ferry = 0 } = WORKS[id], parts = standing(id, now).filter((p) => !isSea(p) && (!keep || keep(p))), row = again ? parts.filter((p) => p.x < again.to && Math.abs(p.z) < 32) : [];
  const ropes: Placed[] = [];
  // The ropes that a ferry is hauled along, from the posts at the end of its landing to the far bank.
  const from = 17, to = over ? over + ferry - 24 : 0, n = over ? Math.ceil((to - from) / 100) : 0, d = (to - from) / n;
  for (let i = 0; i < n; i++) for (const s of [-8.5, 8.5]) ropes.push({ shape: 'two-rivers:ferry-rope', mat: 'sail', use: Use.Wall, order: 0, x: s, z: from + (i + 0.5) * d, up: 4.4, turn: 0, w: 0.6, h: 6.6, d, shade: 0.8, seen: 0, seed: 0 });
  const all = [...parts, ...ropes, ...Array.from({ length: again?.times ?? 0 }, (_, i) => row.map((p) => ({ ...p, x: p.x + (i + 1) * again!.by }))).flat()], way = turn + (out ? 0 : Math.PI / 2), foot = { x: x + front * Math.cos(way), z: z + front * Math.sin(way) };
  return stand(all.map(({ foot: _, ...p }) => p), x, z, turn).map((p) => ({ ...p, foot }));
}
export function portPlan(port: Harbour, now?: When): Town {
  const parts: Part[] = [], details: Part[] = [], roots = new Map<Placed['foot'], { root: Root; long: number }>(), all = raisePort({ ...port, ships: port.ships.filter((s) => isThere(s[5], now)) });
  for (const w of port.works ?? []) all.push(...worksOf(w, now));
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
