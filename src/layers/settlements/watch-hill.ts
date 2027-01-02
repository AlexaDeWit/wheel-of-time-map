// Watch Hill, laid out by hand. Feet from the North Road, x east and z south.
//
// From The Eye of the World 10 and 11 and The Shadow Rising 31, 33 and 53: a round hill like a dome, its sides and top covered with
// houses, all of them thatched but for the inn on the crest, the White Boar. Riders on the North Road halt below it. For a time the
// Whitecloaks camp at its foot, and later the village shuts itself in behind wagons and carts and flies the Red Eagle. Open grass lies to the
// south-west, and a thicket more than a mile off. The hill is in world/hills.json. That one lane winds up it like the thread of a screw, with
// steep paths across, is a guess: a cart can climb that way, and old hilltop towns are often laid out so.
import { Way } from '../../core/ways';
import { stateOf } from '../../story/changes';
import { CAMP } from '../../kits/war/whitecloaks';
import { barricade } from './barricade';
import { cottages, road, scattered, seat, way, workshops } from './cottages';
import { standing } from './dress';
import { EARTH, GRASS } from './kits';
import { Use, type Builder, type P2 } from './plan';

const TAU = Math.PI * 2;
export const HILL: P2 = [-680, 0], FOOT = 600;
/** Where the Whitecloaks camp: south of the hill, between it and the open grass. */
export const BELOW: P2 = [-690, 960];
const DRESS = { kit: 'two-rivers', quarter: 'village' } as const;
/** A point on the hill by its way from the crest. Nothing up here is a true circle: the lanes give way to the ground. */
const lie = (a: number) => 1 + 0.07 * Math.sin(2 * a + 0.8) + 0.05 * Math.sin(3 * a + 2.1);
const at = (r: number, a: number): P2 => on(r * (r < 120 ? 1 : lie(a)), a);
const on = (r: number, a: number): P2 => [HILL[0] + r * Math.cos(a), HILL[1] + r * Math.sin(a)];

export function* watchHill(b: Builder): Generator<void, P2> {
  const north = road(b, -1.2, 0, 1700), south = road(b, 1.35, 0, 1900);
  way(b, [...north].reverse().concat(south), 24);
  // The lane starts at the road, and winds round the hill and up it to the inn.
  const turns = 2.15, WIND: P2[] = Array.from({ length: 62 }, (_, i) => { const t = i / 61, a = TAU * turns * t; return at(FOOT - 60 - (FOOT - 205) * t ** 0.92 + 20 * Math.sin(a * 1.7 + 1) * (1 - t), a); });
  way(b, [[6, -4], [-40, 4], ...WIND, on(104, TAU * turns + 0.5), on(72, TAU * turns + 0.9)], 15);
  // Steep paths for those on foot, and two lanes that leave the winding one.
  for (const a of [0.9, 2.05, 3.3, 5.3]) way(b, [on(94, a + 0.2), at(210, a + 0.1), at(330, a - 0.04), at(450, a + 0.05), at(FOOT, a - 0.02)], 7);
  const LOW: P2[][] = [[at(540, 0.35), at(640, 0.75), at(665, 1.2), at(640, 1.7), at(655, 2.2), at(690, 2.6)], [at(545, 5.9), at(650, 5.5), at(660, 5), at(625, 4.5), at(650, 4)], [at(430, 3.2), at(560, 3.12), at(690, 3.2), at(860, 3.1)]];
  for (const l of LOW) way(b, l, 12);
  yield;
  // Cropped grass over the hill and round it.
  for (let x = -FOOT - 60; x <= FOOT + 60; x += 52) for (let z = -FOOT - 60; z <= FOOT + 60; z += 52) { const r = Math.hypot(x, z); if (r < FOOT + 60) b.add('strip', GRASS, Use.Ground, HILL[0] + x, HILL[1] + z, 0, 53, 1.2, 53, 0, b.between(0.94, 1.12)); }

  // The White Boar on the crest, looking south over the camp and the road home.
  b.lane([on(40, Math.PI * 0.5), on(66, Math.PI * 0.5)], 84, Way.Trodden);
  seat(b, 'white-boar', ...on(6, -Math.PI / 2), 0, 128, 150);
  yield;
  // The smith and the others who live off the road keep to it, where a cart needs no climb.
  workshops(b, DRESS, south.filter(([x, z]) => Math.hypot(x, z) > 90), 1, 2); workshops(b, DRESS, north.filter(([x, z]) => Math.hypot(x, z) > 90), 1, 2);
  cottages(b, DRESS, WIND, [-1, 1], { gap: [14, 46], skip: 0.1, width: 13, deep: [62, 44, 30, 20] });
  yield;
  // Round the foot and along the road.
  for (const l of LOW) cottages(b, DRESS, l, [-1, 1], { gap: [18, 62], skip: 0.12, width: 12 });
  cottages(b, DRESS, north.filter(([x, z]) => Math.hypot(x, z) < 720), [-1, 1], { gap: [30, 84], skip: 0.15, width: 24 });
  cottages(b, DRESS, south.filter(([x, z]) => Math.hypot(x, z) < 620), [-1, 1], { gap: [30, 84], skip: 0.15, width: 24 });
  yield;

  const { now } = b.set;
  barricade(b, HILL, 760, 'watch-hill-ringed');
  // The camp's ground is trampled only while they are there.
  const camped = stateOf('whitecloak-camp-watch-hill', now) === 'as-drawn';
  b.ground.take(...BELOW, CAMP.w, CAMP.d, 0); // no tree at any date
  if (camped) {
    const [x, z] = BELOW;
    b.lane([[x - 190, z], [x + 190, z]], 300, Way.Grass); b.lane([[x, z - 190], [x, z + 190]], 34, Way.Trodden); b.lane([[x - 350, z], [x + 350, z]], 20, Way.Trodden);
    b.lane([[x + 350, z], [x + 560, z - 20], [x + 760, z + 20], south.find(([, v]) => v > z + 30) ?? [x + 900, z + 40]], 16, Way.Trodden);
    for (const s of [-1, 1]) b.add('strip', EARTH, Use.Ground, x + s * 254, z, 0, 112, 1.2, 320, 0, 0.9);
    b.build(standing('whitecloak-camp-watch-hill', now), x, z, 0);
  }
  yield;
  scattered(b, 190, () => { const a = b.between(0, TAU), r = 120 + 640 * Math.sqrt(b.rng()); return on(r, a); }, [20, 36]);
  return [-120, 560]; // on the grass below, with the whole hill to look at
}
