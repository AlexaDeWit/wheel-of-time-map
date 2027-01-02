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
import { SUNK, WORKS, type Works } from './works';
import { standing } from './dress';
import { portFt } from './size';

/** A ship shows from as far off as this share of her length would. */
const SHARE = 0.55;
/** The gallery's own water, in broad sheets. */
const isSea = (p: Placed) => p.mat === WATER && p.w * p.d > 2500;
/** The two ropes that a ferry is hauled along, from z to z: down from the posts at either end, and level between, wide enough apart for the boat. */
function hauled(from: number, to: number): Placed[] {
  const NEAR = 8.5, WIDE = 14, SPAN = 100, lean = Math.atan((WIDE - NEAR) / SPAN), out: Placed[] = [];
  const put = (shape: Placed['shape'], x: number, z: number, up: number, turn: number, w: number, h: number, d: number) => out.push({ shape, mat: 'sail', use: Use.Wall, order: 0, x, z, up, turn, w, h, d, shade: 0.8, seen: 0, seed: 0 });
  for (const s of [-1, 1]) {
    put('two-rivers:ferry-rope', (s * (NEAR + WIDE)) / 2, from + SPAN / 2, 4.4, -s * lean, 0.6, 6.6, SPAN);
    put('two-rivers:ferry-rope', (s * (NEAR + WIDE)) / 2, to - SPAN / 2, 4.4, Math.PI + s * lean, 0.6, 6.6, SPAN);
    put('common:box', s * WIDE, (from + to) / 2, 4, 0, 0.45, 0.45, to - from - 2 * SPAN);
  }
  return out;
}
/** The slopes at the ends of a bridge, as its own parts. */
const rampsOf = ({ over = 0, ramps = [] }: Works): Placed[] => ramps.map(({ from, long, wide }) => ({
  shape: 'cairhien:terrace-slope', mat: 'stone', use: Use.Wall, order: 0, x: 0, z: from + (Math.sign(from) * long) / 2, up: -SUNK, turn: from < 0 ? Math.PI : 0, w: wide, h: over + SUNK, d: long, shade: 0.9, seen: 0, seed: 0,
}));
/** A building of the kits that stands in the water, on its own stone. All of it goes by the height of the water, so it has one foot, at its seaward end. */
export function worksOf([id, x, z, turn, over]: NonNullable<Harbour['works']>[number], now?: When): Placed[] {
  const { keep, again, out, front, foot: by = front, ferry = 0 } = WORKS[id], parts = standing(id, now).filter((p) => !isSea(p) && (!keep || keep(p))), row = again ? parts.filter((p) => p.x < again.to && Math.abs(p.z) < 32) : [];
  const ropes = over ? hauled(17, over + ferry - 24) : [];
  const all = [...parts, ...rampsOf(WORKS[id]), ...ropes, ...Array.from({ length: again?.times ?? 0 }, (_, i) => row.map((p) => ({ ...p, x: p.x + (i + 1) * again!.by }))).flat()], way = turn + (out ? 0 : Math.PI / 2), foot = { x: x + by * Math.cos(way), z: z + by * Math.sin(way) };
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
