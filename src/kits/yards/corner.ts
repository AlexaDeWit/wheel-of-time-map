// The last house of a row, where its side stands on a street too. Left to the recipe that side is often blank, for most rows
// end at another house or a yard. On a corner it gets the windows of the front, in the same rhythm, and now and then a door of
// its own. What is hung there is copied from the house's own front, so it suits every people without knowing any of them. Pure, like the recipes.
import type { Placed, Plot } from '../format';
import { seeded } from '../../layers/settlements/random';

const GLASS = /window|casement|sash|slit|lattice|mullion|shutter|grille?|screen/, DOOR = /:[a-z-]*door[a-z-]*$/;
/** What belongs to a shop, or sticks out, and makes no sense a second time. */
const ONCE = /shop|counter|sign|stall|awning|stair|step|porch|balcon|gallery|oriel|hoist|lamp|bench|arch|portal|gate|flower|vine/;
/** What goes round a door, as tall as the storey in some houses. */
const FRAME = /doorway|surround|frame|hood/;
/** As many parts as a house may have: see docs/KITS.md. */
const MOST = 110;

/** A piece on a wall: how far along it from the middle, and how far out. */
interface Hung { p: Placed; u: number; out: number }
/** The pieces on one wall of a house below its eaves: what hangs there, the courses that run along it from end to end, and what
 *  stands in the way, such as a post, a chimney breast or a stair. */
function wallOf(parts: readonly Placed[], { w, deep, h, storeys }: Plot, side: 'front' | 'left' | 'right') {
  const turn = side === 'front' ? 0 : side === 'left' ? Math.PI / 2 : -Math.PI / 2, wide = side === 'front' ? w : deep, tall = h / storeys, on: Hung[] = [], courses: Hung[] = [], stands: Hung[] = [], by = new Map<string, number>();
  const all = parts.flatMap((p): Hung[] => {
    const u = side === 'front' ? p.x : side === 'left' ? p.z : -p.z, out = side === 'front' ? p.z - deep / 2 : side === 'left' ? -p.x - w / 2 : p.x - w / 2;
    if (p.as || p.up + p.h / 2 > h - 1 || Math.abs(u) > wide / 2 + 0.5) return [];
    if (Math.cos(p.turn - turn) > 0.999 && Math.abs(out) < 1.3) return [{ p, u, out }];
    // Anything else that comes out of the wall or stands before it.
    const c = Math.abs(Math.cos(p.turn - turn)), s = Math.abs(Math.sin(p.turn - turn)), reach = (p.w * s + p.d * c) / 2, along = p.w * c + p.d * s;
    if (out + reach > 0.4 && out - reach < 5) stands.push({ p: { ...p, w: along }, u, out });
    return [];
  });
  const key = ({ p }: Hung) => `${p.shape}/${p.up.toFixed(1)}`;
  for (const a of all) by.set(key(a), (by.get(key(a)) ?? 0) + a.p.w);
  for (const a of all) (by.get(key(a))! > wide * 0.9 ? courses : (a.p.h > tall * 0.9 && !FRAME.test(a.p.shape)) || a.p.w > 7.5 ? stands : on).push(a);
  return { on, courses, stands, wide, tall };
}
/** Pieces that hang together, such as a window with its frame, its sill and its shutters. */
function groups(on: readonly Hung[], tall: number): { floor: number; u: number; w: number; low: number; top: number; of: Hung[] }[] {
  const out: { floor: number; from: number; to: number; of: Hung[] }[] = [];
  for (const a of [...on].sort((p, q) => p.u - p.p.w / 2 - q.u + q.p.w / 2)) {
    const floor = Math.floor((a.p.up + a.p.h / 2) / tall), from = a.u - a.p.w / 2, to = a.u + a.p.w / 2, g = out.find((o) => o.floor === floor && from < o.to - 0.05 && to > o.from + 0.05);
    if (g) { g.of.push(a); g.to = Math.max(g.to, to); g.from = Math.min(g.from, from); } else out.push({ floor, from, to, of: [a] });
  }
  return out.map(({ floor, from, to, of }) => ({ floor, u: (from + to) / 2, w: to - from, low: Math.min(...of.map((a) => a.p.up)), top: Math.max(...of.map((a) => a.p.up + a.p.h)), of }));
}

/** The house again, with a front on that side too. Its own frame has the front towards +z. */
export function cornered(parts: readonly Placed[], plot: Plot, side: 'left' | 'right', seed: number): Placed[] {
  const front = wallOf(parts, plot, 'front'), { on, courses, stands, wide, tall } = wallOf(parts, plot, side), had = groups(on, tall);
  const all = groups(front.on, tall), names = (g: { of: Hung[] }) => g.of.map((a) => a.p.shape), lit = all.filter((g) => names(g).some((n) => GLASS.test(n)) && !names(g).some((n) => ONCE.test(n) || DOOR.test(n)) && g.w < 7.5 && g.top - g.low < tall);
  const old = had.filter((g) => names(g).some((n) => GLASS.test(n))), blocks = [...had.filter((g) => !old.includes(g)), ...stands.map(({ p, u }) => ({ u, w: p.w, low: p.up, top: p.up + p.h }))];
  const clash = (u: number, w: number, low: number, top: number) => blocks.some((g) => Math.abs(g.u - u) < (g.w + w) / 2 - 0.1 && g.low < top - 0.1 && g.top > low + 0.1);
  /** Would a course of this wall, such as a sloping foot, swallow some of it? */
  const sunk = (of: readonly Hung[], lower: number) => courses.some(({ p: c, out }) => of.some(({ p, out: far }) => (GLASS.test(p.shape) || DOOR.test(p.shape)) && out + c.d / 2 > far + p.d / 2 + 0.02 && c.up < p.up - lower + p.h - 0.1 && c.up + c.h > p.up - lower + 0.15));
  /** With at most so many on each floor. */
  const fitted = (most: number): { gone: Set<Placed>; added: Placed[] } => {
    const rng = seeded(seed + 77), gone = new Set<Placed>(), added: Placed[] = [];
    const hang = (of: readonly Hung[], from: number, u: number, lower = 0) => { for (const { p, u: at, out } of of) { const v = u + at - from; added.push({ ...p, up: p.up - lower, turn: side === 'left' ? p.turn + Math.PI / 2 : p.turn - Math.PI / 2, x: side === 'left' ? -plot.w / 2 - out : plot.w / 2 + out, z: side === 'left' ? v : -v }); } };
    for (let f = 0; f < plot.storeys; f++) {
      const here = lit.filter((g) => g.floor === f), like = here[0] ?? lit.find((g) => g.floor === f + 1), lower = here[0] ? 0 : tall;
      if (!like || like.low - lower < f * tall + 0.5 || sunk(like.of, lower)) continue;
      const row = lit.filter((g) => g.floor === like.floor), gaps = row.slice(1).map((g, i) => g.u - row[i].u).filter((d) => d > like.w + 0.5), step = Math.max(like.w + 2.2, Math.min(13, ...gaps)), n = Math.min(most, Math.floor((wide - 2.5) / step));
      if (n <= old.filter((g) => g.floor === f).length) continue;
      // A door towards the back, as the shop has the corner. It opens onto the street, so not one that needs a step.
      const door = f === 0 && rng() < 0.4 ? all.find((g) => g.floor === 0 && g.w < 7 && g.low < 0.7 && names(g).some((d) => DOOR.test(d)) && !names(g).some((d) => ONCE.test(d)) && !sunk(g.of, 0)) : undefined, at = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * Math.min(step * (5 / most), (wide - 2.5) / n)), way = side === 'left' ? at[0] : at[n - 1];
      const put = at.flatMap((u) => { const g = door && u === way && (n > 1 || rng() < 0.5) ? door : like, low = g.low - (g === like ? lower : 0); return clash(u, g.w, low, low + g.top - g.low) ? [] : [{ g, u }]; });
      if (put.length <= old.filter((g) => g.floor === f).length) continue;
      for (const g of old) if (g.floor === f) for (const a of g.of) gone.add(a.p);
      for (const { g, u } of put) hang(g.of, g.u, u, g === like ? lower : 0);
    }
    return { gone, added };
  };
  for (let most = 5; most > 0; most--) { const { gone, added } = fitted(most); if (added.length && parts.length - gone.size + added.length <= MOST) return [...parts.filter((p) => !gone.has(p)), ...added]; }
  return [...parts];
}
