// The many who go a little way out of a town and home again: on foot, and with carts. Each town has a timetable, like a coach
// office: every few seconds there is a slot, in which one party may set out. A party is back in the same slot some turns later,
// and sets out again. So nobody is ever in anybody's way, the roads grow thinner the farther one gets from a town, and who is on
// a given mile follows from the clock at once, however many there are. Pure.
import { FEET_PER_MILE } from '../../contracts';
import type { Course } from '../water/course';
import { APART, berth, chance, ease, lane as laneOf, SWING, type Skirt, type Stand } from './rounds';

const FT = 1 / FEET_PER_MILE;
/** Feet that the way to a rest and back may be longer where the road draws their lanes in. */
const NARROWED = 16;
/** How those of one sort go. Feet and seconds. Lanes are feet to the left of the middle of the road, seen from its start. */
export interface Pace {
  mph: number;
  /** Feet of road that a slot gives each party. */ gap: number;
  /** Seconds of the shortest turn: there and back. Others take twice, four times as long, and so on. */ turn: number;
  /** Lanes out and back once they have given way, and where they rest before they go home. On an empty road they keep nearer the middle. */
  out: number; back: number; rest: number;
  /** Feet that they take up on the outside of their lane, out and back. */ half: readonly [number, number];
  /** Radius of the circle on which something long turns. Those on foot just turn. */ bend: number;
}
export const PACES = {
  /** To market and home, or out to the fields. */
  near: { mph: 2.8, gap: 42, turn: 1560, out: 25.6, back: 29, rest: 33.2, half: [5.1, 1.7], bend: 0 },
  /** From one town to the next. */
  far: { mph: 3, gap: 48, turn: 0, out: 18.8, back: 22.2, rest: 33.2, half: [5.1, 1.7], bend: 0 },
  carts: { mph: 2, gap: 130, turn: 4320, out: -22.3, back: -30.3, rest: -39.5, half: [4, 5.4], bend: 11 },
} as const satisfies Record<string, Pace>;
/** A party at a moment. Written over at each call. */
export interface Trip {
  /** Slot and turn: the same for the same party for ever. */ slot: number; turn: number;
  /** Seconds since it set out. */ age: number;
}
/** Which way they are going, or whether they rest. */
export type Leg = 'out' | 'back' | 'rest';
export interface Spot extends Stand { /** East and north, one long, the way they face. */ dx: number; dy: number; /** Feet walked since they set out. */ walked: number; resting: boolean; leg: Leg; /** How much others mind them, 0 to 1: it grows as they set out and fades as they leave the road. */ there: number; /** And how much they give way themselves: not where they turn at the gate. */ gives: number }

export interface Office {
  road: Course; pace: Pace;
  /** Miles along the road where they set out, and which way. */
  gate: number; way: 1 | -1;
  /** How many miles there are. */
  room: number;
  /** Parties that set out in a day of twelve hours, by how far they go: the first for the shortest turn. */
  daily: readonly number[];
  /** Places along the road where trains turn. */
  skirts: readonly Skirt[]; seed: number;
}
export class Timetable {
  /** Seconds to a slot, and how many slots to the shortest turn. */
  readonly tick: number; readonly slots: number;
  /** By slot, which turn is taken from there: 0 for none, 1 for the shortest. */
  private readonly who: Uint8Array;
  /** So many places to rest there are for each turn, half a gap apart. Whoever comes back to one finds it empty: nobody stays for so many slots. */
  private readonly places: number;
  /** Feet a second, and the seconds to turn at the gate. */
  readonly speed: number; private readonly gateway: number;
  private readonly turn: number;
  /** How many parties there are, once it is filled. */
  count = 0;
  constructor(readonly office: Office) {
    const { pace, room } = office, v = (this.speed = (pace.mph * FEET_PER_MILE) / 3600), tick = pace.gap / v;
    // Long ways have one turn, which fits the road.
    const turn = pace.turn || (2 * room * FEET_PER_MILE) / v + 2 * tick;
    this.tick = tick; this.slots = Math.max(2, 2 * Math.floor(turn / tick / 2)); this.places = pace.turn ? this.slots / 2 : 1; this.turn = this.slots * tick;
    this.gateway = pace.bend ? (Math.PI * Math.abs(pace.out - pace.back)) / 2 / v : 0;
    this.who = new Uint8Array(this.slots);
  }
  /** Gives the slots to parties. A long road has a great many, so it takes its time. Before that nobody sets out. */
  *fill(): Generator<void, this> {
    const { office: { pace, daily, seed, room } } = this;
    const want = daily.map((n) => (n * this.turn) / 43_200);
    // Who goes too far for the road goes as far as there is.
    for (let j = want.length - 1; j > 0; j--) if (this.most(j) > room) { want[j - 1] += want[j]; want[j] = 0; }
    if (!pace.turn || this.least(0) < room) {
      const all = want.reduce((n, k) => n + k, 0), share = all / this.slots;
      for (let i = 0; i < this.slots; i++) {
        if (i % 4000 === 3999) yield;
        if (chance(i, seed) >= Math.min(0.85, share)) continue;
        let k = chance(i, seed + 0.31) * all, j = 0;
        while (j < want.length - 1 && k >= want[j]) k -= want[j++];
        this.who[i] = j + 1; this.count += 2 ** j;
      }
    }
    return this;
  }
  /** Seconds that they need beside the way out and back. */
  private get spare() { const { out, back, rest, bend } = this.office.pace; return (bend ? Math.PI * bend : Math.abs(rest - out) + Math.abs(rest - back) + NARROWED) / this.speed + this.gateway; }
  private most(j: number) { return ((this.turn * 2 ** j - this.spare) * this.speed * FT) / 2; }
  private least(j: number) { return this.most(j) - (this.places * this.tick * this.speed * FT) / 2; }
  /** Seconds to where a party turns. It goes over the way home just between two others. */
  private out(slot: number, turn: number, j: number): number {
    const { pace: { out, back, bend, turn: short }, room } = this.office, { tick, speed, places } = this, most = Math.min(this.most(j), room) / (speed * FT);
    if (!short) return most;
    const over = (bend ? bend * 1.38 : Math.abs(back - out)) / speed + this.gateway, place = ((slot + turn * this.slots) * 37) % places;
    return ((Math.floor((2 * most + over) / tick - 0.5) - place + 0.5) * tick - over) / 2;
  }
  /** Calls `each` for every party that has somebody between two places, in miles along the road, or within `slack` feet behind. */
  visit(time: number, from: number, to: number, slack: number, each: (trip: Trip) => void): void {
    const { office: { gate, way, room }, speed, tick, slots, who, gateway } = this, near = Math.max(0, (way > 0 ? from - gate : gate - to)) * FEET_PER_MILE, far = Math.min(room, way > 0 ? to - gate : gate - from) * FEET_PER_MILE + slack;
    if (far < 0 || near > room * FEET_PER_MILE) return;
    const trip = this.trip, look = (k: number, home: boolean) => {
      const slot = ((k % slots) + slots) % slots, j = who[slot] - 1;
      if (j < 0) return;
      const n = 2 ** j, cycle = Math.floor(k / slots) - (home ? n : 0), turn = ((cycle % n) + n) % n, age = time - (slot + cycle * slots) * tick, whole = this.turn * n;
      if (age < 0 || age >= whole) return;
      const out = this.out(slot, turn, j) ;
      if ((age > whole - out) !== home) return;
      if (!home && age > out + gateway && out * speed + slack < near) return; // resting, but nearer to town
      trip.slot = slot; trip.turn = turn; trip.age = age;
      each(trip);
    };
    for (let k = Math.ceil((time - gateway - far / speed - (this.places + 3) * tick) / tick), last = Math.floor((time - Math.max(0, near - slack) / speed) / tick); k <= last; k++) look(k, false);
    for (let k = Math.ceil((time + Math.max(0, near - slack) / speed) / tick), last = Math.floor((time + far / speed) / tick); k <= last; k++) look(k, true);
  }
  private readonly trip: Trip = { slot: 0, turn: 0, age: 0 };
  /** Where somebody is who walks `behind` feet after the first of a party and `aside` feet to the left of the others. */
  at({ slot, turn, age }: Trip, behind: number, aside: number, out: Spot, how = APART): Spot {
    const { office: { pace: fixed, gate, way, road, skirts, room }, speed: v, gateway } = this, j = this.who[slot] - 1, whole = this.turn * 2 ** j, t = ((age - behind / v) % whole + whole) % whole, far = this.out(slot, turn, j);
    const homeward = whole - far, { bend } = fixed, side = Math.sign(fixed.out);
    // Their lanes here, which are on the road where it has room. Whoever walks rests beside it, nearer on a narrow one.
    const wide = road.place(Math.min(road.length, Math.max(0, gate + way * Math.min(room, Math.max(0, (t < homeward ? Math.min(t, far) : whole - t) * v * FT))))).halfWidth * FEET_PER_MILE;
    const back = laneOf(fixed.back, fixed.half[1], wide, how.by), pace = { out: laneOf(fixed.out, fixed.half[0], wide, how.by), back, rest: bend ? fixed.rest : Math.min(fixed.rest, Math.max(18.8, 18.8 + (wide - 15) * 2.4)) };
    // Feet that they walk to their rest and back from it. Giving way narrows that, and never makes it longer.
    const over = Math.abs(pace.rest - laneOf(fixed.out, fixed.half[0], wide, 0)), home = Math.abs(pace.rest - laneOf(fixed.back, fixed.half[1], wide, 0));
    // Feet out from the gate, feet left of the road's middle, and the way they face: along the road outwards, and to its left.
    let x: number, left: number, fx: number, fl = 0, walked = t * v, resting = false, leg: Leg = t < homeward ? 'out' : 'back', there = 1;
    if (t < gateway) { // round at the gate
      const r = Math.abs(pace.out - pace.back) / 2, a = (t / gateway) * Math.PI, mid = (pace.out + pace.back) / 2, on = Math.sign(pace.out - pace.back);
      x = -Math.sin(a) * r; left = mid - on * Math.cos(a) * r; fx = -Math.cos(a); fl = on * Math.sin(a);
    } else if (t < far + gateway) {
      x = (t - gateway) * v; fx = 1;
      const k = bend ? 1 : ease(x / 30); left = pace.back + (pace.out - pace.back) * k;
    } else if (t >= homeward) {
      x = (whole - t) * v; fx = -1;
      const k = bend ? ease((far * v - x) / 90) : 1; left = pace.rest + (pace.back - pace.rest) * k;
      if (!bend) left = pace.back;
    } else {
      x = far * v; const u = (t - far - gateway) * v;
      if (bend) {
        const a = Math.min(Math.PI, u / bend), on = Math.sign(pace.rest - pace.out);
        const r = Math.abs(pace.rest - pace.out) / 2;
        there = 1 - ease(a / Math.PI);
        x += Math.sin(a) * r; left = pace.out + on * (1 - Math.cos(a)) * r; fx = Math.cos(a); fl = on * Math.sin(a);
        resting = a >= Math.PI; if (resting) walked = (far + gateway) * v + Math.PI * bend;
      } else {
        const on = Math.sign(pace.rest - pace.out), still = (homeward - t) * v;
        if (u < over) { there = 1 - ease(u / over); left = pace.out + ((pace.rest - pace.out) * u) / over; fx = 0; fl = on; }
        else if (still < home) { leg = 'back'; there = 1 - ease(still / home); left = pace.back + ((pace.rest - pace.back) * still) / home; fx = 0; fl = -on; }
        else { left = pace.rest; fx = 0; fl = -on; resting = true; walked = (far + gateway) * v + over; }
      }
    }
    const s = gate + way * x * FT, lane = left + aside * (fx || 1) * way + side * SWING.ft * berth(skirts, s, how.time), p = road.place(Math.min(road.length, Math.max(0, s)));
    out.x = p.x + p.nx * lane * FT; out.y = p.y + p.ny * lane * FT; out.s = s; out.walked = walked; out.resting = resting; out.leg = resting ? 'rest' : leg; out.gives = ease(x / 40); out.there = there * ease(x / 34);
    // nx, ny points left of the road; the road itself runs along (ny, -nx).
    out.dx = p.ny * fx * way + p.nx * fl; out.dy = -p.nx * fx * way + p.ny * fl;
    return out;
  }
}
/** The ground that they all swing out over, round a place where others turn, as circles. */
export const wide = (road: Course, at: number): [x: number, y: number, radius: number][] => Array.from({ length: 15 }, (_, i): [number, number, number] => { const p = road.place(at + (i - 7) * 0.0135); return [p.x, p.y, 104 * FT]; });
