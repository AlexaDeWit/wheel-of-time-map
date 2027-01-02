// What stands on a market place: stalls back to back in rows, each trade keeping to its own, pens at the edge, and carts left
// wherever there was room. Pure, like plan.ts: feet from the town's middle.
//
// The books speak of markets everywhere and hardly ever of how one is set out. The order here is that of Salisbury's, as the
// Victoria County History of Wiltshire tells it (volume 6, 1962): rows of stalls that each belong to a trade, beasts kept to one side, the
// roads kept open. How many there are, and which goods, is ours. What a people sells by its streets is in kits/streets/people.ts.
import { WAYS, type People, type Ways } from '../../kits/streets/people';
import { THINGS, type Thing, type ThingName } from '../../kits/streets/things';
import type { P2 } from './basics';
import { areaOf, boxOf, inRing, over, Taken, toRing, type Market } from './grown';
import { seeded } from './random';
import type { Goods } from './squares';

export interface Stood { name: ThingName; x: number; z: number; turn: number }
const many = (...of: (ThingName | number)[]): ThingName[] => of.flatMap((name, i) => (typeof name === 'number' ? [] : Array.from({ length: of[i + 1] as number }, () => name)));
const COUNTERS: ReadonlySet<ThingName> = new Set<ThingName>(['stall', 'fruit', 'bread', 'cloth', 'pots', 'blades', 'fish']);
/** Every town needs these, whatever else it is known for. */
const DAILY: readonly ThingName[] = ['fruit', 'bread', 'pots', 'fruit'];
const GREENS: readonly ThingName[] = ['fruit', 'fruit', 'fruit', 'bread'];
/** What stands about on a market that sells one thing only. */
const BROUGHT: Record<Goods, readonly ThingName[]> = {
  cloth: ['sedan', 'porter', 'crates', 'crates'], greens: ['barrow', 'barrow', 'tray', 'sacks', 'sacks', 'coop', 'cart'],
  fish: many('tub', 5, 'crates', 4, 'barrels', 3, 'barrow', 3, 'porter', 2),
  hay: many('hay', 16, 'cart', 9, 'sacks', 4), horses: many('horse', 14, 'hay', 3, 'trough', 2),
};
/** In Far Madding the Amhara Market has no stalls, for all its name (WH 22). Which of the city's squares it is, no book says, so none has any. Its chief square lies round the Hall of the Counsels and is no market. */
const BARE: ReadonlySet<People> = new Set<People>(['far-madding']);
/** Feet between two rows, for people on foot with baskets, and from the last stall to the doors round about. */
const AISLE = 13, ROUND = 15;

/** Sets out one market. `clear` says if a thing may stand with a corner at a point: no street, water, wall or house is there. */
export function* setOut(market: Market, people: People, city: boolean, seed: number, clear: (x: number, z: number, room: number) => boolean): Generator<void, Stood[]> {
  const rng = seeded(seed), out: Stood[] = [], taken = new Taken(), { ring, turn, chief, sells, exact } = market, between = (a: number, b: number) => a + (b - a) * rng(), stray = (by: number) => (exact ? 0 : between(-by, by)), pick = <T>(of: readonly T[]) => of[Math.floor(rng() * of.length)];
  const c = Math.cos(turn), s = Math.sin(turn), at = (o: P2, u: number, v: number): P2 => [o[0] + u * c - v * s, o[1] + u * s + v * c];
  /** Would it stand on open ground, `room` feet from whatever is round about? */
  const fits = (name: ThingName, x: number, z: number, way: number, room: number) => {
    const { long, deep } = THINGS[name] as Thing, a = Math.cos(way), b = Math.sin(way);
    return [-0.5, 0, 0.5].every((i) => [-0.5, 0.5].every((j) => { const px = x + i * long * a - j * deep * b, pz = z + i * long * b + j * deep * a; return inRing(ring, px, pz) && toRing(ring, px, pz) > room && clear(px, pz, 2); }));
  };
  const put = (name: ThingName, x: number, z: number, way: number, room: number, air = 1): boolean => {
    const { long, deep } = THINGS[name] as Thing, box = Taken.box({ x, z, turn: way, w: long + air, d: deep + air });
    if (!fits(name, x, z, way, room) || !taken.free(box)) return false;
    taken.take(box); out.push({ name, x, z, turn: way });
    return true;
  };
  // They gather where there is most room, away from the road.
  let focus: P2 | undefined, most = 24;
  if (exact) { const { x, z } = boxOf(ring); focus = [x, z]; } else for (const [x, z] of over(ring, 16)) { const room = Math.min(toRing(ring, x, z), 70) * between(0.9, 1); if (room > most && clear(x, z, 14)) { most = room; focus = [x, z]; } }
  if (!focus || (chief && BARE.has(people))) return out;
  yield;
  // A smaller square may be where beasts are sold.
  const beasts = sells ? sells === 'horses' || sells === 'hay' : !chief && rng() < (city ? 0.35 : 1), reach = 420;
  if (!BARE.has(people) && !beasts) {
    const known = WAYS[people].trade.filter((n) => COUNTERS.has(n)), goods = sells === 'cloth' ? ['cloth' as const] : sells === 'greens' ? GREENS : sells === 'fish' ? ['fish' as const] : [...known, ...known, ...DAILY], places: { name: ThingName; x: number; z: number; turn: number; far: number }[] = [], { deep, long } = THINGS.stall;
    for (let v = -reach, row = 0; v < reach; v += deep * 2 + 1.2 + AISLE + (exact ? 2 : between(0, 5)), row++) {
      if (row % 3 === 0) yield;
      const lean = stray(0.03);
      for (let u = -reach + (exact ? 0 : between(0, 30)); u < reach;) { // one trade after another along it, with ways through between them
        const n = exact ? 5 : 3 + Math.floor(rng() * 4), one = pick(goods), next = pick(goods), far = exact ? 0 : between(0, 70);
        for (let i = 0; i < n; i++, u += long + (exact ? 1 : between(0.5, 1.4))) for (const side of [-1, 1]) {
          if (rng() < 0.1) continue; // nobody came
          const [x, z] = at(focus, u, v + u * lean + side * (deep / 2 + 0.5) + stray(0.4));
          places.push({ name: side < 0 ? one : next, x, z, turn: turn + lean + (side < 0 ? Math.PI : 0) + stray(0.025), far: Math.hypot(x - focus[0], z - focus[1]) + far });
        }
        u += exact ? 12 : between(9, 16);
      }
    }
    let left = Math.round(exact ? Math.min(90, areaOf(ring) / 1000) : Math.min(chief ? (city ? 150 : 60) : city ? 46 : 30, areaOf(ring) / 1700));
    for (const p of places.sort((a, b) => a.far - b.far)) { if (!left) break; if (put(p.name, p.x, p.z, p.turn, ROUND, 0)) left--; }
  }
  yield;
  // Pens, two deep along an alley. Those of the chief market lie at its edge.
  const rim = [...over(ring, 14)].filter(([x, z]) => { const room = toRing(ring, x, z); return room > 16 && room < 34; }), from = beasts || !rim.length ? focus : pick(rim);
  let pens = BARE.has(people) ? 0 : sells === 'hay' || sells === 'cloth' ? 0 : beasts ? 16 : city ? 4 : 6;
  for (const [u, v] of spiral(7)) { if (!pens) break; const [x, z] = at(from, u * 17.5, v * 12 + Math.floor(v / 2) * 12); if (put('pen', x, z, turn, 9, 0)) pens--; }
  // What came with the sellers. A pump, a trough and a board stand on every one, and the town's scales wherever goods go by weight.
  const loose: ThingName[] = ['pump', 'trough', 'notices', ...(beasts || sells === 'greens' ? [] : ['scales'] as const), ...(sells ? BROUGHT[sells] : []), 'cart', 'hay', 'coop', 'sacks', 'cart', 'crates', 'barrels', 'horse', ...(beasts ? ['hay', 'cart', 'trough', 'horse'] as const : []), ...(chief && city ? ['pies', 'barrow', 'tray', 'pies', 'cart', 'porter'] as const : ['barrow'] as const)], spots = [...over(ring, 9)];
  for (const name of BARE.has(people) ? ['pump', 'notices', 'pies', 'tray', 'barrow'] as const : loose) for (let i = 0; i < 24 && spots.length; i++) { const [x, z] = pick(spots); if (Math.hypot(x - focus[0], z - focus[1]) < reach / 2 && put(name, x + between(-4, 4), z + between(-4, 4), exact ? Math.floor(rng() * 4) * (Math.PI / 2) : rng() * 6.28, 9, 5)) break; }
  // Lamps round the edge, where the people have them.
  const { lamps: every }: Ways = WAYS[people];
  if (every) for (let i = 0, gone = 0; i < ring.length; i++) { const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length]; gone += Math.hypot(bx - ax, bz - az); if (gone < every * 0.8) continue; const d = Math.hypot(focus[0] - bx, focus[1] - bz) || 1; if (put('lamp', bx + ((focus[0] - bx) / d) * 9, bz + ((focus[1] - bz) / d) * 9, 0, 1, 3)) gone = 0; }
  return out;
}
/** Whole steps outwards from the middle: across first, then up and down. */
function* spiral(reach: number): Generator<P2> { for (let n = 0; n <= reach; n++) for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) if (Math.max(Math.abs(u), Math.abs(v)) === n) yield [u, v]; }
