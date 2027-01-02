// Where everyone on the roads is at a moment. A road is cut into stretches, from one town's outskirts to the next. On each
// stretch wagons and riders go round and round for ever: out on the right, round through a field, and back on the other
// side. All of one sort keep one pace, so a train stays a train and nobody drives into the one in front. Pure.
import { FEET_PER_MILE } from '../../contracts';
import type { Course } from '../water/course';
import { HOMES, type Team } from './rigs';

const FT = 1 / FEET_PER_MILE;
/** A sort of traffic: how fast, and how many feet left of the middle it goes, out and back: on the road, and where it turns round. */
export interface Sort { mph: number; on: readonly [number, number]; end: readonly [number, number] }
/** Trains keep next to the middle and riders go outside them. A bridge is 34 ft wide, and both fit. Ox-carts, the slowest, stay
 *  on the verge on one side both ways, so that they never have to cross in front of a train. */
export const SORTS = {
  trains: { mph: 2.5, on: [-6.4, 6.4], end: [-46, 46] },
  riders: { mph: 4.5, on: [-13.7, 13.7], end: [-64, 64] },
  carts: { mph: 2, on: [-33.4, -25], end: [-84, -26] },
} as const satisfies Record<string, Sort>;
export type SortName = keyof typeof SORTS;
/** Feet from the middle of a road that stay free of houses and trees: the outermost cart. Its driver stands a little beyond, so trees keep farther off. */
export const VERGE = 40;
/** Miles over which the two sides part before they turn. */
const PART = 0.07;

/** One of a party: how many feet behind the first, and to the left of the others. */
export interface Member { team: Team; behind: number; aside: number; seed: number }
/** Those of a party who go on foot. */
export interface Foot { behind: number; aside: number; seed: number }
export interface Party { foot?: Foot[]; sort: SortName; round: Way; /** Share of the round that it is ahead. */ phase: number; long: number; members: Member[]; seed: number }
/** How one of them stands. Written over at each call. */
export interface Stand { x: number; y: number; /** Miles along the road. */ s: number }

export const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

/** Miles of the half circle on which riders turn. */
export const BULB = Math.PI * SORTS.riders.end[1] * FT;
/** A way that goes on for ever. All but `road`, `from` and `to` go by miles of it. */
export interface Way {
  readonly road: Course; readonly from: number; readonly to: number; readonly length: number;
  along(d: number): number;
  middle(d: number, out: Stand): Stand;
  at(d: number, aside: number, out: Stand): Stand;
  /** Where part of the way is made by boat: the miles behind the middle of a party, those on foot, and the boards under one. */
  gone?(phase: number, time: number): number;
  walked?(d: number): number;
  onBoards?(d: number): { ft: number; much: number };
}
/** There and back on one stretch of a road. */
export class Round implements Way {
  readonly length: number;
  private readonly turn: number; private readonly way: number;
  constructor(readonly road: Course, readonly from: number, readonly to: number, readonly sort: Sort) {
    this.way = to - from;
    this.turn = (Math.PI * Math.abs(sort.end[1] - sort.end[0]) * FT) / 2;
    this.length = 2 * (this.way + this.turn);
  }
  private wrap(d: number) { return ((d % this.length) + this.length) % this.length; }
  /** Miles along the road after `d` miles of the round. */
  along(d: number): number {
    const t = this.wrap(d), { way, turn } = this;
    return t < way ? this.from + t : t < way + turn ? this.to : t < 2 * way + turn ? this.to - (t - way - turn) : this.from;
  }
  /** The middle of the road there. */
  middle(d: number, out: Stand): Stand {
    const s = this.along(d), p = this.road.place(s);
    out.x = p.x; out.y = p.y; out.s = s;
    return out;
  }
  at(d: number, aside: number, out: Stand): Stand {
    const t = this.wrap(d), { way, turn, from, to, sort: { on, end } } = this, r = Math.abs(end[1] - end[0]) / 2, mid = (end[0] + end[1]) / 2;
    let s: number, left: number;
    const side = (k: 0 | 1, v: number) => end[k] + (on[k] - end[k]) * ease(Math.min(v - from, to - v) / PART);
    if (t < way) { s = from + t; left = side(0, s) + aside; }
    else if (t < way + turn) { const a = ((t - way) / turn) * Math.PI; s = to + Math.sin(a) * (r - aside) * FT; left = mid - Math.cos(a) * (r - aside); }
    else if (t < 2 * way + turn) { s = to - (t - way - turn); left = side(1, s) - aside; }
    else { const a = ((t - 2 * way - turn) / turn) * Math.PI; s = from - Math.sin(a) * (r - aside) * FT; left = mid + Math.cos(a) * (r - aside); }
    const p = this.road.place(Math.min(this.road.length, Math.max(0, s)));
    out.x = p.x + p.nx * left * FT; out.y = p.y + p.ny * left * FT; out.s = s;
    return out;
  }
}
/** The fields at both ends of a way, with room beside the outermost horse, as circles. */
export function fields({ road, from, to }: Way, { end }: Sort): [x: number, y: number, radius: number][] {
  const r = Math.abs(end[1] - end[0]) / 2, mid = (end[0] + end[1]) / 2;
  // They part before they turn, so a field is longer than it is wide.
  return [[from, 1], [to, -1]].flatMap(([s, on]) => [0, 0.01, 0.02, 0.03, 0.04, 0.05].map((back): [number, number, number] => { const p = road.place(s + on * back); return [p.x + p.nx * mid * FT, p.y + p.ny * mid * FT, (r + 20) * FT]; }));
}
/** Miles of the round that a party's first has behind it at a moment, in seconds. */
export const gone = (p: Party, time: number) => p.round.gone ? p.round.gone(p.phase, time) + (p.long * FT) / 2 : p.phase * p.round.length + (time / 3600) * SORTS[p.sort].mph;

export const chance = (i: number, seed: number) => { const v = Math.sin(i * 127.1 + seed * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };
/** Feet from the front of one to the front of the next in a train, and what a guard on horseback keeps. */
const FILE = 78, GUARD = 26;
/** A merchant's wagons, with guards in pairs before and behind them. */
export function train(wagons: number, guards: number, seed: number): { members: Member[]; long: number } {
  const members: Member[] = [], put = (team: Team, behind: number, aside = 0) => members.push({ team, behind, aside, seed: chance(members.length, seed) }), ahead = Math.ceil(guards / 4) * 2;
  let at = 0;
  const ride = (n: number) => { for (let i = 0; i < n; i++) { put('rider', at + 3 * chance(i, seed + 0.4), i % 2 ? 1.8 : -1.8); if (i % 2 || i === n - 1) at += GUARD; } };
  ride(Math.min(guards, ahead)); at += 30;
  for (let i = 0; i < wagons; i++) { put('wagon', at); at += FILE; }
  ride(Math.max(0, guards - ahead));
  return { members, long: at };
}
/** Feet from the front of one home of the Tuatha'an to the front of the next: there is room between them for those who walk. */
const HOME = 62;
/** A caravan of the Tuatha'an. The Mahdi, or Seeker, drives first, in one of the two wagons that are told. Who wants to stretch their legs walks between the wagons. */
export function caravan(wagons: number, seed: number): { members: Member[]; long: number; foot: Foot[] } {
  const members = Array.from({ length: wagons }, (_, i): Member => ({ team: HOMES[i ? 2 + Math.floor(chance(i, seed) * (HOMES.length - 2)) : +(chance(0, seed + 0.63) < 0.5)], behind: 30 + i * HOME, aside: 0.5, seed: chance(i, seed + 0.5) }));
  const foot = members.flatMap(({ behind }, i) => Array.from({ length: Math.floor(chance(i, seed + 0.21) * 4.4) }, (_, k): Foot => ({ behind: behind + 22 + 5.5 * (k >> 1) + 2 * chance(k, seed + i), aside: (k % 2 ? -1 : 1) * (1 + 1.6 * chance(k, seed + i + 0.5)), seed: Math.floor(chance(i * 7 + k, seed + 0.77) * 1e6) })));
  return { members, long: 30 + wagons * HOME, foot };
}
/** So many parties on one round, spread out unevenly but never one into the next. */
export function spread(round: Round, sort: SortName, count: number, seed: number, make: (seed: number, i: number) => Pick<Party, 'members' | 'long' | 'foot'>): Party[] {
  const made = Array.from({ length: count }, (_, i) => { const mine = chance(i, seed + 0.17); return { ...make(mine, i), seed: mine }; }), longest = made.reduce((n, p) => Math.max(n, p.long), 0);
  const free = Math.max(0, 1 - ((longest + 200) * FT * count) / round.length);
  return made.map((p, i) => ({ ...p, sort, round, phase: (i + free * chance(i, seed)) / count }));
}
