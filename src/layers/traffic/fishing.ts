// Fishing boats at work: each keeps to its own bit of water near a bank, drifts a little to and fro over it and swings
// slowly. Like the vessels in trips.ts, where one is follows from the clock alone. Pure.
import { FEET_PER_MILE } from '../../contracts';
import type { Fleet, Mover, Pose } from './trips';

/** Share of the way from the middle of a river to its bank: outside every lane and berth. */
const SHARE = { from: 0.87, to: 0.93 };
/** Feet it drifts from its place, along the river, and the seconds for one way there and back. */
const DRIFT = 150, ROUND = 2400;
const chance = (i: number, seed: number) => { const v = Math.sin(i * 91.7 + seed * 211.3 + 3.1) * 43758.5453; return v - Math.floor(v); };

export class Fishing implements Mover {
  constructor(readonly fleet: Fleet) {}
  private phase(i: number) { return chance(i, this.fleet.seed + 0.3) * 2 * Math.PI; }
  roughly(i: number): number { const { count, seed, track } = this.fleet; return ((i + 0.15 + 0.7 * chance(i, seed)) / count) * track.length; }
  pose(i: number, time: number, out: Pose): Pose {
    const { seed, track } = this.fleet, turn = ((time / ROUND) % 1) * 2 * Math.PI + this.phase(i), p = track.at(Math.min(track.length, Math.max(0, this.roughly(i) + (Math.sin(turn) * DRIFT) / FEET_PER_MILE)));
    const side = i % 2 ? 1 : -1, off = side * p.half * (SHARE.from + (SHARE.to - SHARE.from) * chance(i, seed + 0.6));
    out.x = p.x + p.nx * off; out.y = p.y + p.ny * off; out.course = p.course; out.s = p.s;
    out.heading = Math.atan2(-p.nx, p.ny) + 0.35 * Math.sin(turn * 2 + 1) + (chance(i, seed + 0.9) > 0.5 ? Math.PI : 0);
    out.way = 0;
    return out;
  }
}
