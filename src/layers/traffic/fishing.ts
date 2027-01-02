// Fishing boats at work. Fish keep to some waters and not to others: the deep outside of a bend, the slack where a stream comes
// in, the pools by a landing. So the boats lie there in twos and threes with long empty reaches between, drift a little
// together, and go out at dawn and dusk. The rest of the day, and for most of a hard winter, many lie pulled in at the bank.
// Like the vessels in trips.ts, where one lies follows from the clock and the sky. Only those on their way between the bank and
// the nets remember how far they have rowed, since the sky and the date can change faster than anybody rows. Pure.
import { FEET_PER_MILE } from '../../contracts';
import type { Course } from '../water/course';
import type { Fleet, Mover, Pose } from './trips';

/** Share of the way from the middle of a river to its bank. Ships have all that is nearer the middle. */
const SHARE = { from: 0.81, to: 0.93 }, QUIET = 0.5;
/** Feet from the bank to the middle of a boat that is pulled in with its bow to the land. */
const ASHORE = 9;
/** Feet that a group drifts from its place, along the river, and the seconds for one way there and back. */
const DRIFT = 45, ROUND = 1500;
/** Feet along the river from one boat of a group to the next, at the least: more than they drift apart and are long. */
const APART = 74;
/** Feet from one to the next where they lie pulled in at the bank, at the least. */
const BESIDE = 45;
/** Miles of water that a group wants for itself, and by a good landing. */
const EMPTY = 0.4, LANDING = 0.14;
/** Feet a second that they row, and the seconds of not being in sight after which a boat is simply where it was going. */
const ROWED = 3.5, AWAY = 5;
/** Seconds in which a boat off the coast comes or goes, for the sea has no bank near by to row to. */
const FADE = 8;
const chance = (i: number, seed: number) => { const v = Math.sin(i * 91.7 + seed * 211.3 + 3.1) * 43758.5453; return v - Math.floor(v); };
const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

/** Miles along a track, the share of the way from its middle to the left bank, or less than 0 to the right, and the group it is one of. */
export interface Boat { s: number; off: number; group: number }
/** How good a stretch is for fish, from 0, and on which side: 1 the left, -1 the right, 0 for both alike. */
export interface Ground { worth: number; side: number }
interface Moor { s: number; low: number; high: number; many: number }

/** What a river offers at a place. `mouths` are miles along it where others run in, and the side they come from. */
export function groundAt(c: Course, s: number, mouths: readonly { s: number; side: number }[]): Ground {
  const clamp = (v: number) => Math.min(c.length, Math.max(0, v)), { halfWidth } = c.place(s), look = Math.max(0.15, 3 * halfWidth), { nx: ax, ny: ay } = c.place(clamp(s - look)), { nx: bx, ny: by } = c.place(clamp(s + look));
  // The water is deep on the outside of a bend: on the right where the river turns left.
  const turn = Math.atan2(ax * by - ay * bx, ax * bx + ay * by), mouth = mouths.find((m) => Math.abs(m.s - s) < 0.25);
  if (mouth) return { worth: 1.3, side: mouth.side };
  return { worth: 0.12 + Math.min(1, Math.abs(turn) / 0.7), side: Math.abs(turn) > 0.12 ? -Math.sign(turn) : 0 };
}

/** Boats for a river, in order: for each landing so many between `low` and `high`, in groups on the best of the grounds near it. `quiet` is a river without ships. */
export function* berths(moors: readonly Moor[], clear: (s: number) => boolean, ground: (s: number) => Ground, quiet: boolean, seed: number, bank: (s: number, side: number) => readonly [number, number]): Generator<void, Boat[]> {
  const out: Boat[] = [], groups: number[] = [];
  let k = 0, group = 0;
  for (const { s, low, high, many } of moors) {
    for (let left = many; left > 0; group++) {
      yield;
      const dice = chance(k++, seed), want = Math.min(left, dice < 0.3 ? 1 : dice < 0.6 ? 2 : dice < 0.85 ? 3 : dice < 0.95 ? 4 : 6);
      left -= want;
      let best = -1, at = 0, side = 0;
      for (let j = 0; j < 7; j++) {
        const u = 2 * chance(k++, seed) - 1, v = s + Math.abs(u) ** 1.7 * (u < 0 ? low - s : high - s), g = ground(v), home = Math.abs(v - s) < 0.5, worth = (g.worth + (home ? 0.8 : 0)) * (0.35 + chance(k++, seed));
        if (worth <= best || !clear(v) || groups.some((o) => Math.abs(o - v) < (home ? LANDING : EMPTY))) continue;
        best = worth; at = v; side = g.side;
      }
      if (best < 0) continue;
      groups.push(at);
      const hand = side || (chance(k++, seed) < 0.5 ? 1 : -1), deep = chance(k++, seed);
      let along = 0;
      const taken: (readonly [number, number])[] = [];
      for (let i = 0; i < want; i++) {
        const from = quiet ? QUIET : SHARE.from, share = from + (SHARE.to - from) * Math.min(1, Math.max(0, deep + 0.8 * (chance(k++, seed) - 0.5)));
        // On the inside of a bend the bank is shorter than the river.
        const close = () => { const [x, y] = bank(at + along / FEET_PER_MILE, hand); return taken.some(([a, b]) => Math.hypot(a - x, b - y) * FEET_PER_MILE < BESIDE); };
        for (let j = 0; j < 8 && close(); j++) along += 30;
        const v = at + along / FEET_PER_MILE;
        if (clear(v) && !close()) { out.push({ s: v, off: hand * share, group }); taken.push(bank(v, hand)); }
        along += APART + 95 * chance(k++, seed) ** 2;
      }
    }
  }
  out.sort((a, b) => a.s - b.s);
  return out.filter((b, i) => !out.slice(Math.max(0, i - 8), i).some((a) => a.group !== b.group && Math.abs(a.s - b.s) * FEET_PER_MILE < 2 * DRIFT + APART && a.off * b.off > 0));
}

/** Share of the boats that are out, by how high the sun's wheel stands, as its height over the land from -1 to 1. Most go at first
 *  and last light. By night only those fish who do it by lantern. `winter` and `gale` go from 0 to 1. */
export function outNow(high: number, lantern: boolean, winter: number, gale = 0): number {
  const night = 1 - ease((high + 0.2) / 0.2), noon = ease((high - 0.2) / 0.4), day = 0.92 - 0.5 * noon, dark = lantern ? 0.9 : 0.04;
  return (day + (dark - day) * night) * (1 - 0.6 * winter) * (1 - 0.9 * gale);
}
/** Whether a boat is out while such a share of them are: 0 at the bank, 1 at its nets. */
const working = (i: number, seed: number, share: number) => (share > chance(i, seed + 0.71) ? 1 : 0);
/** How far each of some boats is on its way, from 0 to 1. */
class Oars {
  private readonly at = new Map<number, { work: number; time: number }>();
  constructor(private readonly goal: (i: number) => number) {}
  /** `speed` is the share of the way that it does in a second. */
  row(i: number, time: number, speed: number): void {
    const to = this.goal(i), b = this.at.get(i), dt = b ? time - b.time : Infinity;
    if (!b) this.at.set(i, { work: to, time });
    else { b.work = dt < 0 || dt > AWAY ? to : b.work + Math.max(-dt * speed, Math.min(dt * speed, to - b.work)); b.time = time; }
  }
  /** Where nobody has rowed it, it is where it wants to be. */
  work(i: number): number { return this.at.get(i)?.work ?? this.goal(i); }
}

export class Fishing implements Mover {
  readonly work = { share: 1 };
  constructor(readonly fleet: Fleet, readonly boats: readonly Boat[], readonly round?: Mover['round'], readonly lantern = false) {}
  private readonly oars = new Oars((i) => working(i, this.fleet.seed, this.work.share));
  roughly(i: number): number { return this.boats[i].s; }
  row(i: number, time: number): void {
    const { s, off } = this.boats[i];
    this.oars.row(i, time, ROWED / Math.max(20, this.fleet.track.at(s).half * FEET_PER_MILE * (1 - Math.abs(off)) - ASHORE));
  }
  pose(i: number, time: number, out: Pose): Pose {
    const { seed, track } = this.fleet, { s, off, group } = this.boats[i], turn = (time / ROUND + chance(group, 0.3)) * 2 * Math.PI, work = this.oars.work(i);
    const p = track.at(Math.min(track.length, Math.max(0, s + (Math.sin(turn) * DRIFT) / FEET_PER_MILE))), side = Math.sign(off), far = side * (p.half * Math.abs(off) * work + (p.half - ASHORE / FEET_PER_MILE) * (1 - work));
    out.x = p.x + p.nx * far; out.y = p.y + p.ny * far; out.course = p.course; out.s = p.s;
    // Along the stream at the nets, more or less, and bow to the land at the bank. They back out from there, and turn near the nets.
    const on = chance(i, seed + 0.9) > 0.3 ? 1 : -1, along = Math.atan2(-p.nx * on, p.ny * on) + 0.9 * (chance(i, seed + 0.5) - 0.5) + 0.2 * Math.sin(turn * 2 + i), in_ = Math.atan2(p.ny * side, p.nx * side) + 0.5 * (chance(i, seed + 0.2) - 0.5), by = in_ - along;
    out.heading = along + (by - Math.round(by / (2 * Math.PI)) * 2 * Math.PI) * (1 - ease((work - 0.6) / 0.4));
    out.way = 0; out.work = work;
    return out;
  }
}

/** Boats off a shore of the sea. The bake has found water for them: World.shoals. */
export class Shoal implements Mover {
  readonly work = { share: 1 };
  readonly fleet: Mover['fleet'];
  /** Everybody is within so many miles of there. */
  readonly round: { x: number; y: number; r: number };
  private readonly at: readonly number[];
  private readonly oars = new Oars((i) => working(i, this.fleet.seed, this.work.share));
  row(i: number, time: number): void { this.oars.row(i, time, 1 / FADE); }
  constructor([x, y, ...boats]: readonly number[], seed: number) {
    this.at = boats.map((v, i) => (i % 2 ? y : x) + v / 100);
    this.round = { x, y, r: boats.reduce((n, v, i) => (i % 2 ? n : Math.max(n, Math.hypot(v, boats[i + 1]) / 100)), 0) };
    this.fleet = { kind: 'fisher', track: { rough: Float64Array.from(this.at) }, count: boats.length / 2, seed, water: SEA, sea: true };
  }
  roughly(i: number): number { return i; }
  pose(i: number, time: number, out: Pose): Pose {
    const { at, fleet: { seed } } = this, turn = ((time / ROUND + chance(i, seed)) % 1) * 2 * Math.PI, way = chance(i, seed + 0.4) * 2 * Math.PI, off = (Math.sin(turn) * DRIFT) / FEET_PER_MILE;
    out.x = at[i * 2] + Math.cos(way) * off; out.y = at[i * 2 + 1] + Math.sin(way) * off; out.s = 0; out.way = 0; out.work = this.oars.work(i);
    out.heading = way + 0.35 * Math.sin(turn * 2 + 1);
    return out;
  }
}
const SEA = { course: { waterFt: () => 0 }, s: 0 };
