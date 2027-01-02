// What the years do to a row of houses. They went up together, and then each owner went their own way: one added a storey,
// one lost his house to a fire and built in other stone, and one had half his roof laid again. From afar the row is still one
// shape, so all of this shows only near by. Pure, like plan.ts.
import type { House, Placed } from '../../kits/format';
import { choose, houseOf, keep, tonesOf } from './dress';
import type { Mat } from './kits';
import type { Home } from './plan';
import { seeded, type Rng } from './random';

/** A number from 0 to 1 that belongs to one house of a row, so that nothing else about it depends on the answer. */
const own = (seed: number, i: number, what: number) => seeded(Math.floor(seed * 4294967296) + i * 0x9e3779b1 + what * 0x85ebca6b)();
/** Shares of the houses in rows: a storey less than the others, one more, rebuilt since, and with a roof that was mended. */
const LOWER = 0.3, RAISED = 0.14, REBUILT = 0.45, MENDED = 0.24;

export interface Grown { storeys: number; body: Mat; roof: Mat; /** None for a people without houses of their own. */ house?: House; /** How much brighter its walls and its roof are than the row's, if they are of something else. */ lit?: readonly [walls: number, roof: number] }
/** House number `i` of a home as it stands today. */
export function grownHouse(h: Home, i: number, rng: Rng): Grown {
  const { count, dress } = h, first = dress && houseOf(dress, h.house!), [least, most] = first?.storeys ?? [1, 4], row = count > 1 && !h.was, luck = row ? rng() : 1;
  const storeys = h.hall ? 1 : Math.max(least, Math.min(most, h.storeys - (luck < LOWER ? 1 : 0) + (luck > 1 - RAISED ? 1 : 0)));
  if (!dress || !first) return { storeys, body: h.body, roof: h.roof };
  if (!i) return { storeys, body: h.body, roof: h.roof, house: first };
  // Rebuilt in what such a house is built of here, each as often as the kit says, so a town keeps the mix that is told of it. It may well be the same again.
  const other = (of: readonly Mat[], now: Mat, what: number) => (own(h.seed, i, what) < REBUILT ? of[Math.floor(own(h.seed, i, what + 1) * of.length)] : now);
  const body = other(keep(first.bodies, dress.bodies), h.body, 1), roof = other(keep(first.roofs, dress.roofs), h.roof, 3);
  const house = choose(rng, dress, { storeys, row: true, w: h.w / count, body, roof, kind: h.kind });
  const fits = house.bodies.includes(body) && house.roofs.includes(roof) ? house : first;
  if (body === h.body && roof === h.roof) return { storeys, body, roof, house: fits };
  // Each material comes out of the recipes at a brightness of its own, and the row has that of its first house.
  const was = tonesOf(dress, first, h.body, h.roof), is = tonesOf(dress, fits, body, roof);
  return { storeys, body, roof, house: fits, lit: [body === h.body ? 1 : is[0] / was[0], roof === h.roof ? 1 : is[1] / was[1]] };
}

/** One stretch of a roof that was laid again, and how much brighter or darker that came out. The bays of a roof each stand at an x of their own. */
export function mended(parts: readonly Placed[], roof: Mat, seed: number, i: number): { at: number; shade: number } | undefined {
  const luck = own(seed, i, 5), bays = parts.filter((p) => p.as === 'roof' && p.mat === roof && !p.shape.endsWith(':gable-wall'));
  if (luck > MENDED || bays.length < 2 || new Set(bays.map((p) => p.x)).size < 2) return undefined; // a hip roof is two halves about one middle
  return { at: bays[Math.floor(own(seed, i, 6) * bays.length)].x, shade: own(seed, i, 7) < 0.6 ? 1.2 : 0.8 };
}
