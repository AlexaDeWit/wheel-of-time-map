// The Black Tower, laid out by hand as it grows: from a farm in the woods to how it stood shortly before the Last Battle. Feet from the middle of its ground, x east
// and z south. What stood when is in `stages` in research/structures/black-tower.json.
//
// The novels tell of a square two miles on a side with a black wall fifty feet high and thirty thick, towers of a hundred
// feet at the corners and of seventy every hundred paces, a gate to the north, nearly two hundred houses in double rows on
// streets as broad as Tar Valon's, small bleached huts in the south, seven barracks, Logain's house, a hall for drinking, Taim's
// palace, and the foundations of the tower itself (WH prologue, KoD epilogue, ToM 46 and 56, AMoL 21). Where in the square
// any of it stands, apart from the gate and the huts, is a guess. So is the wood round the village: the place was cut out of a forest.
import { Way } from '../../core/ways';
import { GRASS, type Kit } from './kits';
import { kitOf } from '../../kits/found';
import { BLACK, INK } from '../../kits/black-tower/stuffs';
import { standing } from './dress';
import { stateOf } from '../../story/changes';
import { floor, homeOf, Use, walk, type Builder, type P2 } from './plan';

const HALF = 5280, THICK = 30, Q = Math.PI / 2, DRESS = { kit: 'black-tower', quarter: 'village' } as const;
/** Its named buildings: x, z and turn. Fronts are towards the street or square that they stand on. */
const STANDS: [id: string, x: number, z: number, turn: number][] = [
  ['taims-palace', 0, 620, 2 * Q], ['black-tower-foundations', -900, 560, 2 * Q], ['great-gathering', 420, 330, 2 * Q], ['logains-house', -1420, -1000, -Q],
  ...[-2150, -1780, -1410, -1040, -670, -300, 70].map((z): [string, number, number, number] => ['black-tower-barracks', 1560, z, Q]),
];
const STREETS = [-2100, -1700, -1300, -900, -500], SOUTH = 1150;

export function* blackTower(b: Builder, _kit: Kit): Generator<void, P2> {
  const dry = (x: number, z: number) => !b.set.blocked(x, z);
  const lane = (pts: P2[], width: number) => {
    for (let i = 1; i < pts.length; i++) b.lane([pts[i - 1], pts[i]], width, Way.Paved); // each side alone, or its corners would be rounded
    for (const [x, z, turn] of walk(pts, () => 40)) if (dry(x, z)) b.ground.take(x, z, 44, width + 6, turn);
  };

  const is = stateOf('black-tower', b.set.now);
  if (is === 'gone') return [0, 0];
  if (is === 'farm' || is === 'named') {
    const id = is === 'farm' ? 'black-tower-farm' : 'black-tower-farm-named', [w, d] = kitOf('black-tower')!.buildings.find((k) => k.id === id)!.ground;
    b.ground.take(0, 0, w, d, 0);
    b.build(standing(id, b.set.now), 0, 0, 0);
    return [0, d / 2 + 20];
  }
  // At first the wall is nowhere above fifteen feet and has no towers (WH prologue). How high it is in between is a guess.
  const whole = is === 'walled', WALL = whole ? 50 : is === 'village' ? 13 : 26;

  // The wall, with the kit's gate in its north side.
  const gate = kitOf('black-tower')!.buildings.find((g) => g.id === (whole ? 'black-tower-gate-finished' : 'black-tower-gate'))!, half = gate.ground[0] / 2;
  const tower = (x: number, z: number, w: number, h: number, turn: number) => { if (whole && dry(x, z)) b.add('tower', BLACK, Use.Wall, x, z, turn, w, h, w, 0, INK); };
  for (let side = 0; side < 4; side++) {
    const turn = side * Q, c = Math.cos(turn), s = Math.sin(turn), at = (u: number): P2 => [u * c + HALF * s, u * s - HALF * c], n = 36, run = (2 * HALF) / n;
    tower(...at(-HALF), 64, 100, turn);
    for (let i = 0; i < n; i++) {
      const from = -HALF + i * run, to = from + run;
      if (side === 0 && to > -half && from < half) { // as far as the gate's own wall
        for (const [p, q] of [[from, Math.min(to, -half)], [Math.max(from, half), to]]) if (q - p > 1) b.add('curtain', BLACK, Use.Wall, ...at((p + q) / 2), turn, q - p, WALL, THICK, 0, INK);
        continue;
      }
      if (dry(...at((from + to) / 2))) b.add('curtain', BLACK, Use.Wall, ...at((from + to) / 2), turn, run + 1, WALL, THICK, 0, INK);
      if (i) tower(...at(from), 40, 70, turn);
    }
    yield;
  }
  if (is !== 'village') b.build(standing(gate.id, b.set.now), 0, -HALF, Math.PI);

  // A broad street from the gate to the palace, and the rows across it.
  lane([[0, -HALF + 60], [0, 330]], 100);
  lane([[-1340, -1000], [-1340, 330], [1340, 330], [1340, -2200]], 50);
  for (const z of STREETS) lane([[-1260, z], [1310, z]], 60);
  lane([[-700, SOUTH], [700, SOUTH]], 30); lane([[-700, SOUTH], [-700, 330]], 30);
  yield;
  for (const [id, x, z, turn] of STANDS) {
    if (id === 'black-tower-foundations' && !whole && is !== 'founded' || id === 'great-gathering' && !whole) continue;
    const [w, d] = kitOf('black-tower')!.buildings.find((k) => k.id === id)!.ground;
    b.ground.take(x, z, w, d, turn);
    b.build(standing(id, b.set.now), x, z, turn);
    yield;
  }
  const houses = kitOf('black-tower')!.houses, [huts, full] = [houses.filter((h) => h.id === 'bleached-hut'), houses.filter((h) => h.id !== 'bleached-hut')];
  const row = function* (z: number, wide: number, reach: number, plot: number, from: typeof houses): Generator<void, void> {
    for (const side of [-1, 1]) {
      yield;
      for (let x = -reach; x < reach; x += plot + b.between(50, 86)) {
        let pick = b.rng() * from.reduce((a, h) => a + h.weight, 0);
        const h = from.find((k) => (pick -= k.weight) <= 0) ?? from[0], w = Math.min(h.w[1], plot * b.between(0.55, 0.72)), deep = 92, at = z + side * (wide / 2 + deep / 2 + 8);
        if (!dry(x, at) || !b.ground.free(x, at, w + 10, deep, 0)) continue;
        b.ground.take(x, at, w + 10, deep, 0);
        homeOf(b, DRESS, h, x, at, side < 0 ? 0 : Math.PI, w, deep, h.storeys[1], 1);
      }
    }
  };
  for (const z of STREETS) yield* row(z, 60, 1240, 62, full);
  yield* row(SOUTH, 30, 680, 40, huts);

  // Trodden grass round the village, and the forest that is left inside the wall.
  const green = (a: number) => -0.25 * Math.sin(a) + Math.sqrt(1 - (0.25 * Math.cos(a)) ** 2) + 0.05 * Math.sin(5 * a + 1); // round a point 500 feet north
  yield* floor(b, 2000, green, 1, GRASS, 0.9);
  for (let i = 0; i < 2600; i++) {
    if (i % 80 === 0) yield;
    const x = b.between(-HALF + 120, HALF - 120), z = b.between(-HALF + 120, HALF - 120), w = b.between(30, 52);
    if ((Math.abs(x) < 1900 && z > -2500 && z < 1500) || !dry(x, z) || !b.ground.free(x, z, w, w, 0)) continue;
    b.ground.take(x, z, w * 0.7, w * 0.7, 0);
    b.tree(Use.Field, x, z, w);
  }
  return [0, -2400];
}
