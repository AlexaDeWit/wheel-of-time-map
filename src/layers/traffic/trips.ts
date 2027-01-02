// Where each vessel is at a moment. Nobody remembers anything: a vessel goes to and fro on its track for ever, and its place
// follows from the clock alone. So the one seen leaving Aringill today is a day's sail further on tomorrow. Pure.
import type { Kind } from './kinds';
import type { Course } from '../water/course';
import type { Spot, Track } from './track';

/** Seconds to gather way, and to lose it. */
const WAY = 240;
/** Seconds to swing round at anchor before the way back. */
const SWING = 560;
/** In half widths of the river: the way over which one goes from a berth into one's lane, or back. Short, so as to be clear of the
 *  next berth before one gets there. */
const INTO = 2.5;
/** Hours at anchor at the least, before the way back. */
const REST = 10;
/** Share of the way from the middle of a river to its bank: the first lane, the step to the next, and the berths. */
const LANES = { first: 0.12, step: 0.13, berth: 0.78 };
/** Miles from one berth to the next along the river, and the least that it may be across the water: on the inside of a bend they
 *  would bunch up. */
const APART = 0.08, BUNCH = 0.6 * APART;
/** Miles from an end of a track to its first `many` berths. All who lie at that town from that side find the same ones. */
function berthsAt(track: Track, far: boolean, many: number): number[] {
  const out: number[] = [], lie: [number, number][] = [], most = track.length * 0.2;
  for (let d = 0; out.length < many; d += APART) {
    if (d >= most) { out.push(most); continue; }
    const p = track.at(far ? track.length - d : d), off = (far ? -1 : 1) * LANES.berth * p.half, x = p.x + p.nx * off, y = p.y + p.ny * off;
    if (lie.every(([a, b]) => Math.hypot(a - x, b - y) > BUNCH)) { out.push(d); lie.push([x, y]); }
  }
  return out;
}

/** Water at a place along a course. */
export interface Afloat { course: Pick<Course, 'waterFt'>; s: number }
export interface Fleet {
  kind: Kind; track: Track; count: number;
  /** Miles an hour on the way out and on the way back. */
  out: number; back: number;
  slot: number;
  /** Different for every fleet, 0 to 1. */
  seed: number;
  /** Berths at both ends that other fleets have taken. */
  taken?: number;
  /** A ferry: it keeps its bow one way, as both its ends are alike, and lies at the bank for so many seconds. */
  ferry?: number;
  /** The part of its track that is open sea, or `true` for boats that work out there and have no berth. Few put out while the winter storms last. */
  sea?: Course | true;
  /** Whose water it floats on, where the track is not a river's own line. */
  water?: Afloat;
}
/** How a vessel lies. Written over at each call. */
export interface Pose {
  x: number; y: number;
  /** Radians from east towards north. */
  heading: number;
  /** 0 at rest, 1 under way. */
  way: number;
  /** For a fishing boat: 1 at its nets, 0 where it lies for the rest of the day. */ work?: number;
  course: Spot['course']; s: number;
}

/** Anything that is somewhere at every moment: a fleet under way, or boats at their nets. */
export interface Mover {
  readonly fleet: Pick<Fleet, 'kind' | 'count' | 'seed' | 'ferry' | 'sea'> & { track: Pick<Track, 'rough'>; water?: Afloat };
  /** All of them keep within so many miles of a place. */
  readonly round?: { x: number; y: number; r: number };
  /** Share of them that are out at work, which follows the sky and the season. Set before asking for a pose. */
  readonly work?: { share: number };
  /** Lets one go on towards where the hour wants it, no faster than it can be rowed. Once a frame, before its pose. */
  row?(i: number, time: number): void;
  /** They fish by lantern. */
  readonly lantern?: boolean;
  /** Miles from the start of the track, near enough to tell who is in reach. */
  roughly(i: number, time: number): number;
  pose(i: number, time: number, out: Pose): Pose;
}

const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
/** Share of the ships at sea that the winter storms of the south keep in harbour. Ours. */
const KEPT = 0.7;
/** Whether a ship is out in such a gale, 0 to 1. Each has its own number, and as the wind rises they turn back one by one. */
export const putsOut = (seed: number, gale: number) => ease((1.08 - (KEPT + 0.08) * gale - seed) / 0.08);
/** Whether a vessel is out at sea, 0 to 1. One in its berth or on a river isn't. It takes seconds to change, as it casts off or comes past the river's mouth. */
export const atSea = ({ sea }: Pick<Fleet, 'sea'>, { way, course, s }: Pick<Pose, 'way' | 'course' | 's'>) => (sea === true ? 1 : sea && course === sea ? Math.min(ease((way - 0.01) / 0.01), ease(s / 0.01)) : 0);
const chance = (i: number, seed: number) => { const v = Math.sin(i * 127.1 + seed * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
const angle = (v: number) => v - Math.round(v / (2 * Math.PI)) * 2 * Math.PI;
/** Seconds for so many miles, from rest to rest. */
const taken = (miles: number, mph: number) => (miles / mph) * 3600 + WAY;
/** Miles made in so many seconds of that. */
function made(t: number, miles: number, mph: number): number {
  const all = taken(miles, mph), v = mph / 3600, w = Math.min(WAY, all / 2);
  if (t <= 0) return 0;
  if (t >= all) return miles;
  if (t < w) return (v * t * t) / (2 * w);
  if (t > all - w) return miles - (v * (all - t) ** 2) / (2 * w);
  return v * (t - w / 2);
}

export class Trips implements Mover {
  /** Seconds from one start to the same start again. */
  readonly period: number;
  /** How many berths it needs at each end. */
  readonly berths: number;
  private readonly rest: number;
  private readonly phase: Float64Array;
  constructor(readonly fleet: Fleet) {
    const { track: { length }, out, back, count, ferry, seed } = fleet;
    this.rest = ferry ?? REST * 3600;
    this.period = taken(length, out) + taken(length, back) + 2 * this.rest;
    this.berths = Math.ceil((count * (this.rest + WAY * 4)) / this.period) + 2;
    this.phase = Float64Array.from({ length: count }, (_, i) => (i + 0.5 * chance(i, seed)) / count + seed);
  }
  /** Seconds since it last set out from the start. */
  since(i: number, time: number): number { return ((time / this.period + this.phase[i]) % 1) * this.period; }
  /** Seconds that the way out takes, and the miles made in so many of them, where nobody has a berth to keep. */
  get sailing() { return taken(this.fleet.track.length, this.fleet.out); }
  made(t: number) { return made(t, this.fleet.track.length, this.fleet.out); }
  /** What part of its round a vessel is in: on its way back, or else out, and the seconds since it started on that. */
  private home = false; private t = 0;
  private stage(i: number, time: number): 1 | -1 {
    const { track: { length }, out } = this.fleet, first = taken(length, out) + this.rest, t = this.since(i, time);
    this.home = t >= first;
    this.t = this.home ? t - first : t;
    return this.home ? -1 : 1;
  }
  roughly(i: number, time: number): number {
    this.stage(i, time);
    const { track: { length }, out, back } = this.fleet, from = this.start(i, 0), to = length - this.start(i, 1), d = made(this.t, to - from, this.home ? back : out);
    return this.home ? to - d : from + d;
  }

  /** Miles to its berth from the start of the track (0) or from its end (1). */
  private start(i: number, end: 0 | 1): number {
    const { track, count, ferry, taken: before = 0 } = this.fleet, n = this.berths, k = i % n, last = count - (count % n);
    if (ferry !== undefined) return 0;
    this.moored ??= [berthsAt(track, false, before + n + (count % n)), berthsAt(track, true, before + n + (count % n))];
    return this.moored[end][before + (i < last ? k : n + k)]; // the last few get berths of their own, next to the first few
  }
  private moored?: [number[], number[]];
  /** Miles left of the middle, as one goes out, for a vessel `d` miles along on the way out (1) or back (-1). */
  private side(d: number, half: number, on: number): number {
    const { slot, ferry } = this.fleet;
    if (ferry !== undefined) return 0;
    const lane = -on * (LANES.first + LANES.step * slot), a = this.from, b = this.to;
    // One lies on the side where one came in, and leaves from there.
    const start = on * LANES.berth, end = -on * LANES.berth, done = on > 0 ? d - a : b - d, left = b - a - done, off = (miles: number) => Math.max(0, 1 - miles / (INTO * half)) ** 2;
    return half * (lane + (start - lane) * off(done) + (end - lane) * off(left));
  }
  private from = 0; private to = 0;
  private point(d: number, on: number): [number, number] {
    const p = this.fleet.track.at(Math.min(this.fleet.track.length, Math.max(0, d))), off = this.side(d, p.half, on), lane = this.ferryLane;
    return [p.x + p.nx * (off + lane), p.y + p.ny * (off + lane)];
  }
  private ferryLane = 0;
  private headingAt(d: number, on: number): number {
    const e = 0.004, lo = Math.max(this.from, d - e), hi = Math.min(this.to, d + e), a = this.point(lo, on), b = this.point(hi, on);
    return Math.atan2((b[1] - a[1]) * on, (b[0] - a[0]) * on);
  }

  pose(i: number, time: number, out: Pose): Pose {
    const { fleet } = this, { track: { length }, ferry } = fleet, on = this.stage(i, time), { t } = this, mph = on < 0 ? fleet.back : fleet.out;
    this.from = this.start(i, 0); this.to = length - this.start(i, 1);
    this.ferryLane = ferry === undefined ? 0 : (i - (fleet.count - 1) / 2) * 0.045;
    const miles = this.to - this.from, d = made(t, miles, mph), at = on < 0 ? this.to - d : this.from + d, all = taken(miles, mph), [x, y] = this.point(at, on);
    out.heading = this.headingAt(at, ferry === undefined ? on : 1);
    if (ferry === undefined && t > all) { // it comes to lie with the stream, and turns before it leaves
      const { nx, ny } = fleet.track.at(at), lie = Math.atan2(-nx * on, ny * on), swing = taken(length, mph) + this.rest - SWING;
      out.heading += angle(lie - out.heading) * ease((t - all) / SWING);
      let turn = angle(this.headingAt(at, -on) - lie);
      if (turn < -2) turn += 2 * Math.PI; // all turn the same way
      out.heading += turn * ease((t - swing) / SWING);
    }
    const p = fleet.track.at(Math.min(length, Math.max(0, at)));
    out.x = x; out.y = y; out.course = p.course; out.s = p.s;
    out.way = Math.min(ease(t / WAY), ease((all - t) / WAY));
    return out;
  }
}
