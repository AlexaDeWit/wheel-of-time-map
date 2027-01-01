// The Towers of Midnight, laid out by hand on the plain near Imfaral. Feet from the middle tower, x east and z south.
//
// From Towers of Midnight 1 and the glossaries: thirteen tall fortresses of rough black marble, on an open plain at the
// foot of misty foothills, where trees and scrub are cut so that nobody can come near unseen. Nobody has lived in them
// since Seanchan was conquered. That they stand in a ring, and everything else about the plan, is a guess. The
// fortresses are the kit's (src/kits/seanchan-home/midnight.ts), each on the ground under its own middle. This lays the
// plain round them.
import { GRASS, LANE, WORN } from './kits';
import { standing } from './dress';
import { Use, walk, type Builder, type P2 } from './plan';

const RING = 1400, TAU = Math.PI * 2, /** How far the grass is kept bare round them. Its edge is ragged. */ BARE = 2900, SOD = 110;

export function* towersOfMidnight(b: Builder): Generator<void, P2> {
  // Short grass, where the land from afar would show the fields of Imfaral.
  for (let x = -BARE; x <= BARE; x += SOD) {
    for (let z = -BARE; z <= BARE; z += SOD) if (Math.hypot(x, z) < BARE * b.between(0.84, 1) && !b.set.blocked(x, z)) b.add('strip', GRASS, Use.Ground, x, z, 0, SOD + 1, 1, SOD + 1, 0, 0.97 + 0.07 * Math.sin(x / 610 + Math.sin(z / 830)) * Math.cos(z / 540));
    yield;
  }
  // Paths join each tower to the middle and to its neighbours. They are short pieces, as the ground isn't level.
  const path = (pts: P2[], wide: number) => { for (const [x, z, turn] of walk(pts, () => 44)) if (!b.set.blocked(x, z)) b.add('strip', wide > 20 ? LANE : WORN, Use.Ground, x, z, turn, 46, 1.9, wide, 0, b.between(0.84, 0.94)); };
  const at = (k: number, r: number): P2 => [r * Math.sin((k * TAU) / 12), r * Math.cos((k * TAU) / 12)];
  for (let k = 0; k < 12; k++) {
    path([at(k, 262), at(k, RING - 130)], 22);
    path([at(k + 0.16, RING), at(k + 0.5, RING), at(k + 0.84, RING)], 12);
    yield;
  }
  // The way in comes from the south, between two towers, and round to the gate of the middle one.
  path([at(0.5, 2450), at(0.5, 420), at(0, 262)], 24);
  yield;
  // The trodden yards inside the walls.
  for (let k = -1; k < 12; k++) {
    const [x, z] = k < 0 ? [0, 0] : at(k, RING), far = k < 0 ? 180 : 110;
    for (let u = -far; u <= far; u += 40) for (let v = -far; v <= far; v += 40) if (Math.hypot(u, v) < far * 1.1) b.add('strip', WORN, Use.Ground, x + u, z + v, 0, 41, 1.6, 41, 0, b.between(0.78, 0.86));
  }
  b.build(standing('towers-of-midnight').filter((p) => p.shape !== 'strip'), 0, 0, 0);
  b.ground.take(0, 0, 2 * RING + 500, 2 * RING + 500, 0);
  return at(0.5, 900); // between two towers, looking at the middle one
}
