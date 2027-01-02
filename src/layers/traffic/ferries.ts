// Where a road comes to a river that has a ferry: the boat that carries travellers over, and how they come and go in time for
// it. The boat's timetable is fixed, so each party rides out just so far that it is back at the landing when the boat is. Pure.
import { FEET_PER_MILE, type XY } from '../../contracts';
import type { Crossing } from '../roads/crossings';
import { Course } from '../water/course';
import { FERRY, SIZE } from './kinds';
import { BULB, ease, SORTS, type Stand, type Way } from './rounds';
import { Track } from './track';
import { Trips } from './trips';

const FT = 1 / FEET_PER_MILE;
/** Feet from the water's edge to the middle of the boat at its landing: the end of the boat is on the bank. */
const LYING = SIZE.barge.long / 2 - 4;
/** Feet of the deck above the water, and how far from the middle of the boat one comes off it. */
export const DECK = 2.2, OFF = 37;
/** Feet over which the way goes from the deck to the ground, and from there to one's own side of the road. */
const PLANK = 34, SIDE = 160;
/** Seconds to get off a boat that has landed, and to be aboard before it leaves. */
const SETTLE = 40;
/** Miles that riders go out from the landing, at the most. */
export const OUT = 11.6;
const { mph, on, end } = SORTS.riders;

/** The same for both layers that ask: 0 to 1. */
export const seedOf = (id: string) => ([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % 1000) / 1000;
/** The boat of a road. It sails on the clock, so the two layers that ask for it get the same. */
export class Ferry {
  readonly boat: Trips;
  /** Miles along the road where the middle of the boat lies on either side. */
  readonly low: number; readonly high: number;
  readonly lane: Course;
  constructor(readonly c: Crossing, seed: number, lap: number, flat: { elevFt(p: XY): number }) {
    const half = c.span / 2 - LYING * FT;
    this.low = c.along - half; this.high = c.along + half;
    this.lane = new Course({ id: 'ferry', name: '', type: 'river', importance: 5, confidence: 'high', points: [this.low, this.high].map((s) => { const p = c.road.place(s); return [p.x, p.y, 0, 0]; }) }, lap, flat);
    this.boat = new Trips({ kind: 'barge', track: this.track(lap), count: 1, out: FERRY.mph, back: FERRY.mph, slot: 0, seed, ferry: FERRY.rest, water: { course: c.river, s: c.downstream } });
  }
  track(lap: number) { return new Track([{ course: this.lane, from: 0, to: this.lane.length }], lap); }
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
  /** `room` is how many miles of road there are beyond the landings, towards the road's end and its start. `skirt` are places along
   *  the road, in miles, where trains turn: riders give them a wide berth. */
  constructor(readonly ferry: Ferry, room: readonly [far: number, near: number], private readonly skirt: readonly number[]) {
    const { boat } = this.ferry, cycle = boat.period, walk = (k: number) => (mph * (FERRY.rest - 2 * SETTLE + k * cycle)) / 3600, out = (k: number) => (walk(k) - BULB) / 2;
    const most = room.map((r) => { let k = 0; while (out(k + 1) <= Math.min(OUT, r)) k++; return k; });
    this.walks = [walk(most[0]), walk(most[1])]; this.outs = [out(most[0]), out(most[1])];
    this.over = ferry.lane.length;
    this.slots = most[0] + most[1] + 1;
    this.length = 2 * this.over + this.walks[0] + this.walks[1];
  }
  /** Miles along the road between which it runs. */
  get from() { return this.ferry.low - this.outs[1]; }
  get to() { return this.ferry.high + this.outs[0]; }
  get road() { return this.ferry.c.road; }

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
    const { side, w, all } = this.where(d), { low, high } = this.ferry;
    if (!side) return low + w;
    const out = this.outs[side > 0 ? 0 : 1], gone = Math.min(out, w, all - w);
    return side > 0 ? high + gone : low - gone;
  }
  middle(d: number, out: Stand): Stand { const s = this.along(d), p = this.road.place(s); out.x = p.x; out.y = p.y; out.s = s; return out; }
  /** How much of the deck's height one has still to come down from, 1 aboard. */
  aboard(d: number): number { const { side, w, all } = this.where(d); return side ? 1 - ease((Math.min(w, all - w) * FEET_PER_MILE - OFF) / PLANK) : 1; }
  at(d: number, aside: number, out: Stand): Stand {
    const { side, w, all } = this.where(d), t = this.wrap(d);
    if (!side) {
      const [a, b] = [this.ferry.lane.place(0), this.ferry.lane.place(this.over)], v = w / this.over, on = t < this.over ? 1 : -1;
      out.x = a.x + (b.x - a.x) * v + a.nx * aside * on * FT; out.y = a.y + (b.y - a.y) * v + a.ny * aside * on * FT; out.s = this.ferry.low + w;
      return out;
    }
    const way = this.outs[side > 0 ? 0 : 1], from = side > 0 ? this.ferry.high : this.ferry.low, right = on[0], r = end[1], homeward = w > way;
    let gone = Math.min(w, all - w), left: number;
    if (w > way && w < all - way) { const a = ((w - way) / BULB) * Math.PI; gone = way + Math.sin(a) * (r - aside) * FT; left = -Math.cos(a) * (r - aside); }
    else {
      const s = from + side * gone, wide = Math.max(1 - ease((way - gone) / 0.07), ...this.skirt.map((v) => 1 - ease((Math.abs(s - v) - 0.03) / 0.07)));
      left = (right + (end[0] - right) * wide) * ease((gone * FEET_PER_MILE - OFF - PLANK) / SIDE) * (homeward ? -1 : 1) + aside * (homeward ? -1 : 1);
    }
    const s = from + side * gone, p = this.road.place(Math.min(this.road.length, Math.max(0, s)));
    out.x = p.x + p.nx * left * side * FT; out.y = p.y + p.ny * left * side * FT; out.s = s;
    return out;
  }
}
