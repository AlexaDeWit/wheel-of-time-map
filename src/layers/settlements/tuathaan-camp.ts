// Camps of the Tuatha'an, the Traveling People. Feet from the middle, x east and z south.
//
// From The Eye of the World 25 and The Shadow Rising 41 and 42: wagons like small houses stand in a large rough circle round a few
// broad oaks, among them fires with kettles, firewood and washlines. Hobbled horses crop the long grass near by. All of that is the
// kit's (src/kits/tuathaan/wagons.ts). Where a caravan meets others, each has a circle of its own here, which is a guess. A camp is
// there only while the story has one in that spot: src/story/changes.ts says when. Before and after, it is a meadow.
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import tuathaan from '../../kits/tuathaan';
import { ring } from '../../kits/tuathaan/wagons';
import { stateOf } from '../../story/changes';
import { Way } from '../../core/ways';
import { type P2 } from './basics';
import type { Builder, Street } from './plan';
import { circlesOf } from './camps';

/** Where people go round: between the fires and the trees, and outside beyond the washing. */
const WALKS = [[55, 50, 8], [176, 166, 8]] as const;
const round = (x: number, z: number, rx: number, rz: number): P2[] => Array.from({ length: 25 }, (_, i) => [x + rx * Math.cos((i / 24) * 2 * Math.PI), z + rz * Math.sin((i / 24) * 2 * Math.PI)]);

export function* tuathaanCamp(b: Builder, id: string): Generator<void, { stand: P2; streets: Street[] }> {
  if (stateOf(id, b.set.now) === 'gone') return { stand: [0, 0], streets: [] };
  const circles = circlesOf(id), streets: Street[] = [];
  for (const [k, { x, z, turn }] of circles.entries()) {
    const made = Raise.from(tuathaan.id, tuathaan.parts, common, 7 + k * 13);
    ring.build(made);
    b.build(made.parts.filter((p) => p.shape !== 'common:yard'), x, z, turn);
    b.ground.take(x, z, 380, 360, turn);
const next = circles[(k + 1) % circles.length];
    // The meadow that they stand on, where the map has fields.
    b.lane([[x - 10, z], [x + 10, z]], 372, Way.Grass);
    if (next !== circles[k]) { b.lane([[x, z], [next.x, next.z]], 300 + 50 * Math.sin(k * 2.1), Way.Grass); b.lane([[x, z], [0, 0]], 430, Way.Grass); }
    for (const [rx, rz, width] of WALKS) streets.push({ pts: round(x, z, rx, rz), width, canal: false, way: Way.Grass });
    yield;
  }
  return { stand: [0, circles.length > 1 ? 30 : 100], streets };
}
