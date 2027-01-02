// The Kin's farm, north of Ebou Dar over the river. Feet from the middle of the kit's ground, x east and z south.
//
// From The Path of Daggers 4 to 6: white buildings with flat roofs in a hollow among three low hills, olive groves to the north
// and east, and a stone table high over the barns. All of that is the kit's (src/kits/altaran/kins-farm.ts). This lays the
// farmyard, the track and the grass round it. Where the track runs is a guess: south, to the city.
import { Way } from '../../core/ways';
import { HILL } from '../../kits/altaran/outdoors';
import { Use, walk, type P2 } from './basics';
import { standing } from './dress';
import { GRASS } from './kits';
import type { Builder } from './plan';

export function* kinsFarm(b: Builder): Generator<void, P2> {
  for (let x = -480; x <= 480; x += 60) for (let z = -480; z <= 480; z += 60) if (Math.hypot(x / 540, z / 540) < 1) b.add('strip', GRASS, Use.Ground, x, z, 0, 61, 1.2, 61, 0, b.between(0.92, 1.04));
  const track: P2[] = [[20, 200], [26, 320], [34, 430], [60, 560], [90, 740]];
  for (const [x, z, w] of [[0, 200, 230], [-60, 180, 190], [70, 190, 190], [0, 265, 180], [0, 120, 130]]) b.lane([[x - 30, z], [x + 30, z]], w, Way.Trodden);
  b.lane(track, 14, Way.Dirt);
  for (const [x, z, turn] of walk(track, () => 24)) b.ground.take(x, z, 26, 20, turn);
  yield;
  b.build(standing('kins-farm', b.set.now), 0, 0, 0);
  b.build(standing('bowl-of-the-winds', b.set.now).map((p) => ({ ...p, up: p.up + HILL.high + 2.5, foot: { x: 0, z: 230 } })), 0, -230, 0); // on the stone table over the barns
  for (let x = -480; x <= 480; x += 40) for (let z = -480; z <= 400; z += 40) b.ground.take(x, z, 41, 41, 0);
  return [24, 330]; // at the south end of the yard
}
