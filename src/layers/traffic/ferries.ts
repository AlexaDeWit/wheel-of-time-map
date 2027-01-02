// Where a road comes to a river that has a ferry: the boat that carries travellers over, and how they come and go in time for
// it. The boat's timetable is fixed, so each party rides out just so far that it is back at the landing when the boat is. Pure.
import { FEET_PER_MILE, type XY } from '../../contracts';
import { BOARDS, RAMP, toldOf, type Landing } from '../roads/landings';
import { Course } from '../water/course';
import { FERRY, SIZE } from './kinds';
import { APART, BEYOND, BULB, berth, ease, lane, SORTS, SWING, type Skirt, type Stand, type Way } from './rounds';
import { Track } from './track';
import { Trips, type Fleet } from './trips';

const FT = 1 / FEET_PER_MILE;
/** Feet from the head of the jetty to the middle of the boat that lies there. */
const LYING = SIZE.barge.long / 2 + 1;
/** Feet of the deck above the water, and how far from the middle of the boat one comes off it. */
const DECK = 2.2, OFF = 40;
/** Feet from the ramp to one's own side of the road. */
const SIDE = 160;
/** Seconds to get off a boat that has landed, and to be aboard before it leaves. */
const SETTLE = 40;
/** Miles that riders go out from the landing, at the most. */
export const OUT = 11.6;
const { mph, on, half } = SORTS.riders;

/** The same for both layers that ask: 0 to 1. */
export const seedOf = (id: string) => ([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % 1000) / 1000;
/** The boat of a landing. It sails on the clock, so the two layers that ask for it get the same. */
export class Ferry {
  readonly boat: Trips;
  readonly lane: Course;
  /** Miles from the water's edge to the middle of the boat as it lies there. */
  readonly off: number;
  constructor(readonly land: Landing, private readonly lap: number, flat: { elevFt(p: XY): number }) {
    const { c, ends: [[x, y]], dir: [dx, dy], long } = land, told = toldOf(c);
    this.off = (land.head + LYING) * FT;
    const at = (v: number): XY => [x + dx * v, y + dy * v];
    this.lane = new Course({ id: 'ferry', name: '', type: 'river', importance: 5, confidence: 'high', points: [this.off, long - this.off].map((v) => [...at(v), 0, 0]) }, lap, flat);
    this.boat = new Trips(this.fleet(1, seedOf(told?.id ?? `${c.road.line.id} ${c.river.line.id}`)));
    this.others = Math.max(0, Math.ceil(((told?.boats ?? 1) - 1) / 2) * 2);
  }
  // Theirs are lanes of their own, so there is an even number.
  private fleet(count: number, seed: number): Fleet {
    const { c } = this.land, track = new Track([{ course: this.lane, from: 0, to: this.lane.length }], this.lap);
    return { kind: 'barge', track, count, out: FERRY.mph, back: FERRY.mph, slot: 0, seed, ferry: FERRY.rest, water: { course: c.river, s: c.downstream } };
  }
  /** Boats that the books tell of beside this one. They keep to both sides of it. */
  private readonly others: number;
  *fleets(): Generator<Trips | void> {
    for (const t of this.others ? [this.boat, new Trips(this.fleet(this.others, this.boat.fleet.seed + 0.21))] : [this.boat]) { yield* t.fleet.track.ready(); yield t; }
  }
}

/** Over on the boat, out along the road, round through a field, back, over again, and the same on the other bank. Written like a
 *  Round: miles of the whole way, of which the boat makes some. */
export class Passage implements Way {
  readonly length: number;
  /** How many parties it holds, one to each passage of the boat either way. */
  readonly slots: number;
  /** Miles that one walks on the far bank and on the near one. */
  private readonly walks: readonly [number, number];
  private readonly outs: readonly [number, number];
  private readonly over: number;
  /** `room` is how many miles of road there are beyond the water, towards the road's end and its start. `skirts` are places along
   *  the road where trains turn: riders give them a wide berth. */
  constructor(readonly ferry: Ferry, room: readonly [far: number, near: number], private readonly skirts: readonly Skirt[], /** Miles along the road near which they don't turn, if they can help it. */ avoid: readonly number[] = []) {
    const { boat } = this.ferry, cycle = boat.period, walk = (k: number) => (mph * (FERRY.rest - 2 * SETTLE + k * cycle)) / 3600, out = (k: number) => (walk(k) - BULB) / 2;
    const most = room.map((r, i) => { let k = 0; while (out(k + 1) <= Math.min(OUT, r + this.ferry.off)) k++; while (k > 0 && avoid.some((v) => Math.abs(ferry.land.banks[i ? 0 : 1] + (i ? -1 : 1) * (out(k) - this.ferry.off) - v) < BEYOND)) k--; return k; });
    this.walks = [walk(most[0]), walk(most[1])]; this.outs = [out(most[0]), out(most[1])];
    this.over = ferry.lane.length;
    this.slots = most[0] + most[1] + 1;
    this.length = 2 * this.over + this.walks[0] + this.walks[1];
  }
  /** Miles along the road between which it runs. */
  get from() { return this.ferry.land.banks[0] - this.outs[1] + this.ferry.off; }
  get to() { return this.ferry.land.banks[1] + this.outs[0] - this.ferry.off; }
  get road() { return this.ferry.land.c.road; }

  /** Miles of the whole way that the middle of a party has behind it. */
  gone(phase: number, time: number): number {
    const { boat } = this.ferry, { period } = boat, half = period / 2, n = this.slots, [far, near] = this.walks;
    const since = boat.since(0, time), trips = Math.round((time - since) / period), turn = (((trips + Math.round(phase * n)) % n) + n) % n, t = turn * period + since;
    // From the boat's start with us aboard: over, a walk, over, a walk.
    const walk = (s: number, miles: number) => Math.min(miles, Math.max(0, ((s - SETTLE) * mph) / 3600)), k = Math.round(((far / mph) * 3600 - FERRY.rest + 2 * SETTLE) / period);
    const back = half + k * period;
    if (t < half) return t < boat.sailing ? boat.made(t) : this.over + walk(t - boat.sailing, far);
    if (t < back) return this.over + walk(t - boat.sailing, far);
    return this.over + far + (t < back + boat.sailing ? boat.made(t - back) : this.over + walk(t - back - boat.sailing, near));
  }
  /** Miles on one's own feet: nobody walks while the boat does. */
  walked(d: number): number {
    const t = this.wrap(d), { over } = this, [far] = this.walks;
    return d - t + (t < over ? 0 : t < over + far ? t - over : t < 2 * over + far ? far : t - 2 * over);
  }
  private wrap(d: number) { return ((d % this.length) + this.length) % this.length; }
  /** Which bank one is on, how many miles one has come from the boat there, and how many it takes to come back to it. */
  private where(d: number) {
    const t = this.wrap(d), { over } = this, [far, near] = this.walks;
    if (t < over) return { side: 0, w: t, all: over } as const;
    if (t < over + far) return { side: 1, w: t - over, all: far } as const;
    if (t < 2 * over + far) return { side: 0, w: this.over - (t - over - far), all: over } as const;
    return { side: -1, w: t - 2 * over - far, all: near } as const;
  }
  along(d: number): number {
    const { side, w, all } = this.where(d), { land: { banks: [lo, hi], long }, off } = this.ferry, over = (v: number) => lo + ((hi - lo) * v) / long;
    if (!side) return over(off + w);
    const back = Math.min(this.outs[side > 0 ? 0 : 1], w, all - w) - off; // miles in from the water's edge
    return side > 0 ? (back > 0 ? hi + back : over(long + back)) : back > 0 ? lo - back : over(-back);
  }
  middle(d: number, out: Stand): Stand { return this.stand(d, 0, out); }
  /** The same for one who is `left` feet to the left of it, as the road runs. Over water and on the jetty the way is straight, and then it comes to the road. */
  private stand(d: number, left: number, out: Stand): Stand {
    const { side, w, all } = this.where(d), { land: { ends, dir: [dx, dy], foot }, off } = this.ferry, s = this.along(d);
    const back = side ? Math.min(this.outs[side > 0 ? 0 : 1], w, all - w) - off : 0, road = side ? ease((back * FEET_PER_MILE - foot - RAMP) / SIDE) : 0;
    const [x, y] = ends[side > 0 ? 1 : 0], v = side ? side * back : off + w;
    out.s = s; out.x = x + dx * v - dy * left * FT; out.y = y + dy * v + dx * left * FT;
    if (road > 0) { const p = this.road.place(Math.min(this.road.length, Math.max(0, s))); out.x += (p.x + p.nx * left * FT - out.x) * road; out.y += (p.y + p.ny * left * FT - out.y) * road; }
    return out;
  }
  /** What one stands on at a boat or a jetty: feet above the water, and how much it counts beside the ground, 0 to 1. */
  readonly boards = { ft: 0, much: 0 };
  onBoards(d: number) {
    const { side, w, all } = this.where(d), { land: { foot }, off } = this.ferry, { boards } = this, out = Math.min(w, all - w) * FEET_PER_MILE;
    boards.ft = side ? DECK + (BOARDS - DECK) * ease((out - OFF) / 8) : DECK;
    boards.much = side ? Math.min(1, Math.max(0, 1 - (out - off * FEET_PER_MILE - foot) / RAMP)) : 1;
    return boards;
  }
  /** Whether one is on the boat. */
  aboard(d: number): boolean { const { side, w, all } = this.where(d); return !side || Math.min(w, all - w) * FEET_PER_MILE < OFF; }
  side(d: number): 1 | -1 { const { side, w, all } = this.where(d); return side ? ((w > all / 2 ? 1 : -1) * side as 1 | -1) : this.wrap(d) < this.over ? -1 : 1; }
  at(d: number, aside: number, out: Stand, how = APART): Stand {
    const { side, w, all } = this.where(d);
    if (!side) return this.stand(d, aside * (this.wrap(d) < this.over ? 1 : -1), out);
    const { land: { banks, foot }, off } = this.ferry, way = this.outs[side > 0 ? 0 : 1], s = this.along(d), calm = Math.abs(lane(on[0], half, this.road.place(Math.min(this.road.length, Math.max(0, s))).halfWidth * FEET_PER_MILE, how.by)), r = calm + berth(this.skirts, s, how.time) * ease((way - Math.min(w, all - w)) / 0.07) * (SWING.rider - calm), turn = w > way ? -1 : 1;
    let left: number, more = 0;
    if (w > way && w < all - way) { const a = ((w - way) / BULB) * Math.PI; more = Math.sin(a) * (r - aside) * FT; left = -Math.cos(a) * (r - aside); }
    else {
      const gone = Math.min(w, all - w);
      left = (-r * ease(((gone - off) * FEET_PER_MILE - foot - RAMP) / SIDE) + aside) * turn;
    }
    this.stand(d, left * side, out);
    if (more) { const p = this.road.place(Math.min(this.road.length, Math.max(0, (side > 0 ? banks[1] : banks[0]) + side * (way - off + more)))); out.x = p.x + p.nx * left * side * FT; out.y = p.y + p.ny * left * side * FT; }
    return out;
  }
}
