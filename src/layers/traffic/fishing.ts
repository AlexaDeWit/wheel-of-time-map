// Fishing boats at work: each keeps to its own bit of water near a bank, drifts a little to and fro over it and swings
// slowly. Like the vessels in trips.ts, where one is follows from the clock alone. Pure.
import { FEET_PER_MILE } from '../../contracts';
import type { Fleet, Mover, Pose } from './trips';

/** Share of the way from the middle of a river to its bank: outside every lane and berth. */
const SHARE = { from: 0.87, to: 0.93 };
/** Feet it drifts from its place, along the river, and the seconds for one way there and back. */
const DRIFT = 150, ROUND = 2400;
/** Miles from one boat to the next: more than both of them drift and are long. */
const APART = (2 * DRIFT + 50) / FEET_PER_MILE;
const chance = (i: number, seed: number) => { const v = Math.sin(i * 91.7 + seed * 211.3 + 3.1) * 43758.5453; return v - Math.floor(v); };

/** Places for boats along a river, in miles, in order: `many` of them from `low` to `high`, thickest round `s`. None is near another. */
export function* berths(spots: readonly { s: number; low: number; high: number; many: number }[], clear: (s: number) => boolean, seed: number): Generator<void, number[]> {
  const out: number[] = [];
  let k = 0;
  for (const { s, low, high, many } of spots) {
    yield;
    for (let i = 0; i < many; i++) { const u = 2 * chance(k++, seed) - 1, at = s + Math.abs(u) ** 1.5 * (u < 0 ? low - s : high - s); if (clear(at)) out.push(at); }
  }
  out.sort((a, b) => a - b);
  return out.filter((s, i) => i === 0 || s - out[i - 1] > APART);
}

export class Fishing implements Mover {
  /** `places` are miles along the track. */
  constructor(readonly fleet: Fleet, private readonly places: readonly number[], readonly round?: Mover['round']) {}
  private phase(i: number) { return chance(i, this.fleet.seed + 0.3) * 2 * Math.PI; }
  roughly(i: number): number { return this.places[i]; }
  pose(i: number, time: number, out: Pose): Pose {
    const { seed, track } = this.fleet, turn = ((time / ROUND) % 1) * 2 * Math.PI + this.phase(i), p = track.at(Math.min(track.length, Math.max(0, this.roughly(i) + (Math.sin(turn) * DRIFT) / FEET_PER_MILE)));
    const side = i % 2 ? 1 : -1, off = side * p.half * (SHARE.from + (SHARE.to - SHARE.from) * chance(i, seed + 0.6));
    out.x = p.x + p.nx * off; out.y = p.y + p.ny * off; out.course = p.course; out.s = p.s;
    out.heading = Math.atan2(-p.nx, p.ny) + 0.35 * Math.sin(turn * 2 + 1) + (chance(i, seed + 0.9) > 0.5 ? Math.PI : 0);
    out.way = 0;
    return out;
  }
}

/** Boats off a shore of the sea. The bake has found water for them: World.shoals. */
export class Shoal implements Mover {
  readonly fleet: Mover['fleet'];
  /** Everybody is within so many miles of there. */
  readonly round: { x: number; y: number; r: number };
  private readonly at: readonly number[];
  constructor([x, y, ...boats]: readonly number[], seed: number) {
    this.at = boats.map((v, i) => (i % 2 ? y : x) + v / 100);
    this.round = { x, y, r: boats.reduce((n, v, i) => (i % 2 ? n : Math.max(n, Math.hypot(v, boats[i + 1]) / 100)), 0) };
    this.fleet = { kind: 'fisher', track: { rough: Float64Array.from(this.at) }, count: boats.length / 2, seed, water: SEA, sea: true };
  }
  roughly(i: number): number { return i; }
  pose(i: number, time: number, out: Pose): Pose {
    const { at, fleet: { seed } } = this, turn = ((time / ROUND + chance(i, seed)) % 1) * 2 * Math.PI, way = chance(i, seed + 0.4) * 2 * Math.PI, off = (Math.sin(turn) * DRIFT) / FEET_PER_MILE;
    out.x = at[i * 2] + Math.cos(way) * off; out.y = at[i * 2 + 1] + Math.sin(way) * off; out.s = 0; out.way = 0;
    out.heading = way + 0.35 * Math.sin(turn * 2 + 1);
    return out;
  }
}
const SEA = { course: { waterFt: () => 0 }, s: 0 };
