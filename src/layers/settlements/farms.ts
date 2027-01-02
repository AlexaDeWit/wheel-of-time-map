// Two large farms of the Two Rivers, laid out by hand. Feet from the middle of each yard, x east and z south.
//
// The Aybaras' (The Shadow Rising 29 and 40): it sprawls, it lies almost at the Waterwood, and on a low hill beside it the family
// buries its dead under apple trees. Jac al'Seen's (The Shadow Rising 32 and 33): a rambling house, three tall barns, five curing sheds, a
// stone cote, railed yards, a wallow and a good-sized pond, as large as farms get here. The buildings are the kit's (src/kits/two-rivers/farms.ts),
// the animals live in src/layers/animals/homes.ts, and the Aybaras' hill is in world/hills.json. All distances and directions are guesses.
import { Way } from '../../core/ways';
import { stateOf } from '../../story/changes';
import { hedge, inOrder, scattered, seat, way } from './cottages';
import { standing } from './dress';
import { CROPS, EARTH, GRASS, WORN, type Mat } from './kits';
import { Use, type Builder, type P2 } from './plan';

const TAU = Math.PI * 2, Q = Math.PI / 2, use = Use.Field;
/** Grass all round, and bare trodden earth in the yard. */
function ground(b: Builder, rx: number, rz: number, yard: readonly (readonly [number, number, number, number])[]): void {
  for (let x = -rx; x <= rx; x += 50) for (let z = -rz; z <= rz; z += 50) if (Math.hypot(x / rx, z / rz) < 1) b.add('strip', GRASS, Use.Ground, x, z, 0, 51, 1.2, 51, 0, b.between(0.9, 1.06));
  for (const [x, z, long, wide] of yard) { b.lane([[x - long / 2, z], [x + long / 2, z]], wide, Way.Trodden); b.ground.take(x, z, long + wide * 0.8, wide, 0); }
}
/** A field in squares, which lie closer to the ground than one large sheet, in its hedge or wall. A weedy one has gone to grass and straw. */
function plot(b: Builder, x0: number, z0: number, nx: number, nz: number, crop: Mat, turn: number, { fence = 'leaf', weeds = false }: { fence?: Mat; weeds?: boolean } = {}): void {
  const w = nx * 50 + 8, d = nz * 50 + 8, x = x0 + (nx - 1) * 25, z = z0 + (nz - 1) * 25;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const tone = b.between(0.94, 1.04); b.add('field', weeds ? ((i * 2 + j) % 3 ? GRASS : WORN) : crop, use, x0 + i * 50, z0 + j * 50, turn, 50, weeds ? 1.8 : 2.4, 50, 0.4, tone); }
  b.ground.take(x, z, w + 8, d + 8, 0);
  for (const s of [-1, 1]) { hedge(b, [x - w / 2, z + (s * d) / 2], [x + w / 2, z + (s * d) / 2], fence); hedge(b, [x + (s * w) / 2, z - d / 2], [x + (s * w) / 2, z + d / 2], fence); }
}
/** Fruit trees in rows. */
function orchard(b: Builder, x0: number, z0: number, nx: number, nz: number, not: (x: number, z: number) => boolean = () => false): void {
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + i * 29 + b.between(-3, 3), z = z0 + j * 31 + b.between(-3, 3);
    if (not(x, z) || !b.ground.free(x, z, 16, 16, 0)) continue;
    b.ground.take(x, z, 24, 26, 0); b.tree(use, x, z, b.between(17, 23), 'fruit');
  }
}
/** The wood that comes up to the farm on one side, and lone trees elsewhere. `thick`: 0 to 1, by direction. */
function edge(b: Builder, many: number, rx: number, rz: number, thick: (a: number) => number): void {
  const from = b.parts.length;
  for (let i = 0; i < many; i++) {
    const a = b.between(0, TAU), r = b.between(0.86, 1.12), x = rx * r * Math.cos(a), z = rz * r * Math.sin(a);
    if (b.rng() > thick(a) || b.set.blocked(x, z) || !b.ground.free(x, z, 22, 22, 0)) continue;
    b.ground.take(x, z, 20, 20, 0); b.tree(use, x, z, b.between(30, 54));
  }
  inOrder(b, from, 0.3);
}

/** The middle of the hill where the Aybaras bury their dead. */
export const GRAVES: P2 = [60, 430];
export function* aybaraFarm(b: Builder): Generator<void, P2> {
  const left = stateOf('aybara-farm', b.set.now) === 'burnt', from = b.parts.length;
  ground(b, 620, 600, [[0, 14, 120, 84], [-60, 44, 90, 50]]);
  way(b, [[-20, 30], [-170, 78], [-360, 60], [-560, 96], [-760, 80]], 12); // to Emond's Field
  way(b, [[10, 40], [18, 150], [46, 270], [GRAVES[0], GRAVES[1] - 56]], 6);
  seat(b, 'aybara-farm', 0, 0, 0, 300, 250);
  b.build(standing('aybara-graves', b.set.now), ...GRAVES, 0); b.ground.take(...GRAVES, 118, 86, 0);
  yield;
  plot(b, -420, -290, 5, 4, CROPS[2], 0, { weeds: left }); plot(b, -110, -380, 4, 4, CROPS[0], Q, { fence: 'stone', weeds: left }); plot(b, 210, -250, 5, 4, CROPS[3], 0, { weeds: left });
  plot(b, 230, 30, 4, 3, CROPS[0], Q, { fence: 'stone', weeds: left }); plot(b, -480, 190, 5, 4, CROPS[3], 0, { weeds: left });
  b.add('field', left ? WORN : EARTH, use, 20, -100, 0, 58, 1.6, 30, 0.4, 1); // the kitchen garden
  yield;
  // Apple trees over the hill, round the graves and not on them, and more apple and pear in rows on the way down to the yard.
  orchard(b, GRAVES[0] - 190, GRAVES[1] - 130, 14, 9, (x, z) => Math.hypot((x - GRAVES[0]) / 220, (z - GRAVES[1]) / 165) > 1 || Math.abs(x - GRAVES[0]) < 62 && Math.abs(z - GRAVES[1]) < 46);
  orchard(b, -170, 170, 11, 3); orchard(b, 250, 230, 7, 3);
  b.tree(use, GRAVES[0] - 74, GRAVES[1] - 30, 46, 'oak'); // by the graves
  for (const [x, z, kind] of [[-84, -118, 'oak'], [150, -96, 'oak'], [-168, 90, 'ash']] as const) b.tree(Use.Mark, x, z, 42, kind);
  edge(b, 420, 610, 590, (a) => 0.12 + 0.88 * Math.max(0, Math.cos(a)) ** 0.6); // the Waterwood, to the east
  scattered(b, 30, () => [b.between(-540, 400), b.between(-480, 480)], [22, 36]);
  inOrder(b, from, 0.1);
  return [-16, 52]; // in the yard, before the house
}

/** Jac al'Seen's pond. */
export const POND = { x: 30, z: 224, long: 64, wide: 86 } as const;
export function* alSeenFarm(b: Builder): Generator<void, P2> {
  const from = b.parts.length, { x: px, z: pz, long, wide } = POND;
  ground(b, 620, 560, [[0, 14, 150, 100], [-70, 30, 90, 60]]);
  way(b, [[-60, 40], [-84, 92], [-76, 190], [-30, 320], [70, 420], [330, 470], [700, 430]], 13); // round the pond, and off to the North Road
  for (const [w, kind] of [[wide + 14, Way.Trodden], [wide, Way.Water]] as const) b.lanes.push({ pts: [[px, pz], [px + long * 0.6, pz + 4], [px + long, pz + 10]], width: w, way: kind });
  b.ground.take(px + long / 2, pz, long + wide + 20, wide + 22, 0);
  seat(b, 'al-seen-farm', 0, 0, 0, 420, 340);
  yield;
  plot(b, -400, -430, 7, 4, CROPS[2], 0); plot(b, 20, -430, 6, 4, CROPS[0], Q, { fence: 'stone' }); plot(b, 250, -190, 6, 5, CROPS[3], 0); plot(b, 270, 120, 5, 5, CROPS[0], 0, { fence: 'stone' });
  plot(b, -500, -160, 5, 4, CROPS[3], Q, { fence: 'stone' }); plot(b, -490, 100, 5, 4, CROPS[2], 0); plot(b, -360, 340, 5, 3, CROPS[0], Q);
  b.add('field', EARTH, use, 30, -118, 0, 74, 1.6, 26, 0.4, 1);
  yield;
  orchard(b, 160, 190, 4, 7);
  for (const [x, z] of [[-196, -104], [176, -40], [-190, 20]] as const) b.tree(Use.Mark, x, z, 44, 'oak');
  for (const [x, z] of [[px - 58, pz - 24], [px + 116, pz + 34], [px + 20, pz + 62]] as const) b.tree(use, x, z, 30, 'willow');
  edge(b, 200, 620, 560, (a) => 0.1 + 0.3 * Math.max(0, -Math.cos(a))); // copses, and a few more towards the Westwood
  scattered(b, 30, () => [b.between(-560, 560), b.between(-500, 500)], [22, 38]);
  inOrder(b, from, 0.1);
  return [-30, 66];
}
