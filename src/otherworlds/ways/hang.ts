// Hangs the Ways on the map by one of their gates, for src/flight to walk about in. No three.js.
import { FEET_PER_MILE as MILE, type XY } from '../../contracts';
import { outOf, type Entrance, type Open } from '../../core/rooms';
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import { GATES, gateOf, ground, spotBy } from './net';

/** A gate on the map. */
export interface Gate { place: string; pos: XY; /** The way out of it, as for a doorway. */ turn: number; /** Feet before the slab's middle where one goes through, and how wide and high it opens. */ front: number; w: number; h: number; /** Of the ground there. */ elevFt(): number }
export function hang({ place, pos, turn: way, front, w, h, elevFt }: Gate, lap: number, name: (x: number, z: number, floor: number) => string | undefined, called: (place: string) => string): Open {
  const { at, turn: n } = gateOf(place), turn = way - n, c = Math.cos(turn), s = Math.sin(turn), m = outOf({ house: { id: '', pos, turn: way, elevFt } }, 0, front);
  const gate: Entrance = { at, turn: n, w, h, open: 0, part: '' };
  return {
    name: 'The Ways', lap, gates: [gate], people: [], words: { in: 'Step into the Ways', out: 'Leave the Ways', list: 'Waygates' },
    house: { id: 'ways', pos: [m[0] - (at[0] * c - at[2] * s) / MILE, m[1] + (at[0] * s + at[2] * c) / MILE], turn, elevFt: () => elevFt() - at[1] },
    plan: {
      rooms: GATES.map(({ y, gate: { place: id } }) => ({ id, name: `The gate at ${called(id)}`, corners: [], y: [y, y + 15] as const, part: '', spot: spotBy(id) })).sort((a, b) => a.name.localeCompare(b.name)), sees: {}, ways: [], stairs: [], wells: [], solid: [],
      own: { pace: 1.9, name, ground: (x, z, eye, from) => ground(x, z, eye, from, gate.open > 0 ? { place, w: gate.w } : undefined) },
    },
  };
}
/** The places whose Waygates lead in here, and whether one can be opened from a side at a date. */
export const LEADS_IN: readonly string[] = GATES.map((g) => g.gate.place);
export function opensAt(place: string, from: 'outside' | 'inside', now: When): boolean {
  const is = stateOf(place, now);
  return is !== 'walled' && is !== 'dead' && !(is === 'locked' && from === 'inside');
}
