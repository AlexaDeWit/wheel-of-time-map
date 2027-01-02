// Who steps aside for whom. Everybody keeps on the road for as long as there is room. Where two would meet who cannot both have
// it, the one farther out goes onto the verge and comes back once the other is by: a rider for a train, a cart for a rider,
// whoever walks for them all. It follows from where everybody is at this moment, and nothing is remembered. Pure.
import { FEET_PER_MILE } from '../../contracts';
import { ease, lane, SORTS, type How, type Party, type Stand } from './rounds';
import { cartOr, LONG } from './rigs';
import { PACES, type Spot, type Timetable, type Trip } from './timetable';

const FT = 1 / FEET_PER_MILE;
/** From the middle of the road outwards. Each gives way to those before it on its own side. */
type Rank = 'train' | 'rider' | 'far' | 'near' | 'cart' | 'cart-home';
const KINDS: Record<Rank, { /** Feet from the middle to their outer edge, out of everybody's way. */ edge: number; /** Their lane then, and what they take up of the road on its outside and inside. */ out: number; half: number; inner: number; yields: readonly Rank[]; /** Feet from which they begin to step aside: the slower, the sooner. */ from: number }> = {
  train: { edge: 12.3, out: 6.4, half: 5.9, inner: 4, yields: [], from: 0 },
  rider: { edge: 17, out: SORTS.riders.on[1], half: SORTS.riders.half, inner: 3.3, yields: ['train'], from: 150 },
  far: { edge: 23.9, out: PACES.far.out, half: PACES.far.half[0], inner: 1.7, yields: ['train', 'rider'], from: 100 },
  near: { edge: 30.7, out: PACES.near.out, half: PACES.near.half[0], inner: 1.7, yields: ['train', 'rider', 'far'], from: 100 },
  cart: { edge: 26.2, out: -PACES.carts.out, half: PACES.carts.half[0], inner: 5.2, yields: ['train', 'rider'], from: 260 },
  'cart-home': { edge: 35.6, out: -PACES.carts.back, half: PACES.carts.half[1], inner: 3.9, yields: ['train', 'rider', 'cart'], from: 260 },
};
/** Feet within which anybody matters to anybody. */
const FARTHEST = 20 + Math.max(...Object.values(KINDS).map((k) => k.from));
/** Feet between two by which the one has made room. */
const BY = 25;
interface Mover { kind: Rank; side: 1 | -1; s: number; half: number; /** Feet a second, as the road runs. */ v: number; /** Feet from the middle of the road to its edge. */ wide: number; /** See Spot. */ there: number; gives: number; how: How }
const near = (off: number, from: number) => 1 - ease((off - BY) / (from - BY));

/** All on one road near whoever looks, at one moment. Filled anew for each: `clear`, then `party` and `trip`, then `settle`. */
export class Meeting {
  private readonly all: Mover[] = []; /** The same in order along the road. */ private readonly row: Mover[] = []; private many = 0; private time = 0;
  private readonly spot = {} as Spot; private readonly stand = {} as Stand;
  clear(time: number): void { this.many = 0; this.time = time; }
  private add(kind: Rank, side: 1 | -1, lo: number, hi: number, v: number, wide: number, there = 1, gives = 1): How {
    const o = (this.all[this.many++] ??= { how: {} } as Mover);
    o.kind = kind; o.side = side; o.s = ((lo + hi) / 2) * FEET_PER_MILE; o.half = ((hi - lo) / 2) * FEET_PER_MILE; o.v = v; o.wide = wide; o.there = there; o.gives = gives;
    o.how.time = this.time; o.how.by = 0; o.how.rate = 0;
    return o.how;
  }
  /** A train or riders whose first is `d` miles into the round. What comes back holds once all is settled. */
  party(p: Party, d: number): How {
    const { round, long, sort } = p, kind = sort === 'trains' ? 'train' : 'rider', tail = d - long * FT, a = round.along(d), b = round.along(tail), now = round.side(d), was = round.side(tail), v = (-now * SORTS[sort].mph * FEET_PER_MILE) / 3600, wide = round.road.place(Math.min(round.road.length, Math.max(0, round.middle(d, this.stand).s))).halfWidth * FEET_PER_MILE;
    if (now === was) return this.add(kind, now, Math.min(a, b), Math.max(a, b), v, wide);
    // They are turning: some go one way and some the other.
    const end = was < 0 ? Math.max(a, b, round.to) : Math.min(a, b, round.from);
    this.add(kind, was, Math.min(b, end), Math.max(b, end), -v, wide);
    return this.add(kind, now, Math.min(a, end), Math.max(a, end), v, wide);
  }
  /** One of a timetable. */
  trip(t: Timetable, trip: Trip): How {
    const { road, pace, way } = t.office, q = t.at(trip, 0, 0, this.spot), carts = pace === PACES.carts, on = q.leg === 'back' ? -way : way, wide = road.place(Math.min(road.length, Math.max(0, q.s))).halfWidth * FEET_PER_MILE;
    const half = (carts ? LONG[cartOr(trip, t.office)] / 2 + 6 : 5) * FT, s = carts ? q.s : q.s - on * half;
    const how = this.add(carts ? (q.leg === 'back' ? 'cart-home' : 'cart') : pace === PACES.far ? 'far' : 'near', carts ? -1 : 1, s - half, s + half, on * t.speed, wide, q.leg === 'rest' ? 0 : q.there, q.gives); // whoever rests is out of the way, but those behind may not be there yet
    return how;
  }
  /** Works out who gives way, and how far they are at it. */
  settle(): void {
    const { all, many, row } = this;
    row.length = many;
    let longest = 0;
    for (let i = 0; i < many; i++) { row[i] = all[i]; longest = Math.max(longest, all[i].half); }
    row.sort((a, b) => a.s - b.s);
    for (let i = 0, first = 0; i < many; i++) {
      const a = row[i], { yields, out, half, inner, from } = KINDS[a.kind];
      if (!yields.length) continue;
      const room = lane(out, half, a.wide, 0) - inner; // feet from the middle that they leave free on an empty road
      let now = 1, soon = 1;
      while (row[first].s < a.s - 2 * longest - FARTHEST) first++;
      for (let j = first; j < many && row[j].s <= a.s + a.half + longest + FARTHEST; j++) {
        const b = row[j], off = Math.abs(a.s - b.s) - a.half - b.half;
        if (b.side !== a.side || off > from + 20 || KINDS[b.kind].edge <= room || !yields.includes(b.kind)) continue;
        now *= 1 - b.there * near(off, from); soon *= 1 - b.there * near(Math.abs(a.s - b.s + a.v - b.v) - a.half - b.half, from);
      }
      a.how.by = (1 - now) * a.gives; a.how.rate = (now - soon) * a.gives;
    }
  }
}
