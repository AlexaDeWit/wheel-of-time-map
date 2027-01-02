// The Towers of Midnight, laid out by hand on the plain near Imfaral. Feet from the middle tower, x east and z south.
//
// From Towers of Midnight 1 and the glossaries: thirteen tall fortresses of rough black marble, on an open plain at the
// foot of misty foothills, where trees and scrub are cut so that nobody can come near unseen. Nobody has lived in them
// since Seanchan was conquered. That they stand in a ring, and everything else about the plan, is a guess. The
// fortresses are the kit's (src/kits/seanchan-home/midnight.ts), each on the ground under its own middle. This lays the
// plain round them.
import { Way } from '../../core/ways';
import { WORN } from './kits';
import { standing } from './dress';
import { Use, type Builder, type P2 } from './plan';

const RING = 1400, TAU = Math.PI * 2;

export function* towersOfMidnight(b: Builder): Generator<void, P2> {
  // No field or farm comes near: see `bareFt` in world/country.json. Paths join each tower to the middle and to its neighbours.
  const at = (k: number, r: number): P2 => [r * Math.sin((k * TAU) / 12), r * Math.cos((k * TAU) / 12)];
  for (let k = 0; k < 12; k++) {
    b.lane([at(k, 262), at(k, RING - 130)], 22);
    b.lane([at(k + 0.16, RING), at(k + 0.5, RING), at(k + 0.84, RING)], 12, Way.Trodden);
  }
  // The way in comes from the south, between two towers, and round to the gate of the middle one.
  b.lane([at(0.5, 2450), at(0.5, 420), at(0, 262)], 24);
  // The trodden yards inside the walls.
  for (let k = -1; k < 12; k++) {
    const [x, z] = k < 0 ? [0, 0] : at(k, RING), across = k < 0 ? 400 : 240;
    b.add('strip', WORN, Use.Ground, x, z, 0, across + 24, 1, across - 24, 0, 1); // longer than wide, or it has no round ends
  }
  yield;
  b.build(standing('towers-of-midnight').filter((p) => p.shape !== 'strip'), 0, 0, 0);
  b.ground.take(0, 0, 2 * RING + 500, 2 * RING + 500, 0);
  return at(0.5, 900); // between two towers, looking at the middle one
}
