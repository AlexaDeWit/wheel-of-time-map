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
import { BLACK, INK, OAK } from '../../kits/black-tower/stuffs';
import { standing } from './dress';
import { stateOf } from '../../story/changes';
import { CRAFT, guardPosts, HALF, HIGH, on, SHOPS, STANDS, THICK, WALK } from './black-tower-ground';
import { floor, homeOf, Use, walk, type Builder, type P2 } from './plan';

const Q = Math.PI / 2, DRESS = { kit: 'black-tower', quarter: 'village' } as const;
const STREETS = [-2100, -1700, -1300, -900, -500], SOUTH = 1150;

export function* blackTower(b: Builder, _kit: Kit): Generator<void, P2> {
  const dry = (x: number, z: number) => !b.set.blocked(x, z);
  const lane = (pts: P2[], width: number) => {
    for (let i = 1; i < pts.length; i++) b.lane([pts[i - 1], pts[i]], width, Way.Dirt); // none is paved (AMoL 3), and each side alone, or its corners would be rounded
    for (const [x, z, turn] of walk(pts, () => 40)) if (dry(x, z)) b.ground.take(x, z, 44, width + 6, turn);
  };

  const is = stateOf('black-tower', b.set.now);
  if (is === 'gone') return [0, 0];
  if (is === 'farm' || is === 'named') {
    const id = is === 'farm' ? 'black-tower-farm' : 'black-tower-farm-named', [w, d] = kitOf('black-tower')!.buildings.find((k) => k.id === id)!.ground;
    b.ground.take(0, 0, w, d, 0);
    // A clearing in the woods, with its yard trodden bare, and a track that leads away to the south.
    b.clear.push({ x: 0, z: 0, r: Math.hypot(w, d) * 0.5, grassy: true });
    if (is === 'farm') { b.lane([[-62, -8], [62, -4]], 100, Way.Trodden); b.lane([[40, 92], [116, 90]], 46, Way.Trodden); } else { b.lane([[-150, -40], [30, -30]], 150, Way.Trodden); b.lane([[-80, 104], [80, 104]], 84, Way.Trodden); }
    for (const l of b.lanes) l.lonely = true;
    b.lane([[0, 52], [4, 150], [-10, d / 2 + 60]], 13, Way.Dirt);
    b.build(standing(id, b.set.now), 0, 0, 0);
    return [0, d / 2 + 20];
  }
  const whole = is === 'walled', WALL = HIGH[is as keyof typeof HIGH];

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
      for (const u of [from + run / 4, to - run / 4]) if (dry(...at(u))) b.add('curtain', BLACK, Use.Wall, ...at(u), turn, run / 2 + 1, WALL, THICK, 0, INK);
      if (i) tower(...at(from), 40, 70, turn);
    }
    yield;
  }
  if (is !== 'village') b.build(standing(gate.id, b.set.now), 0, -HALF, Math.PI);

  // Two men keep watch at each of these (ToM 53). By AMoL 14 they have roofs.
  if (is === 'founded' || whole) for (const { x, z, turn } of guardPosts()) if (dry(x, z)) b.build([{ shape: 'black-tower:guard-post', mat: OAK, x: 0, z: 0, up: WALL * WALK, turn: 0, w: 10, h: 10, d: 10, shade: 0.8, seen: 5, use: Use.Wall, order: 0 }], x, z, turn);
  yield;

  // A broad street from the gate to the palace, and the rows across it.
  lane([[0, -HALF + 60], [0, 330]], 100);
  lane([[-1340, -1000], [-1340, 330], [1340, 330], [1340, -2200]], 50);
  for (const z of STREETS) lane([[-1260, z], [1310, z]], 60);
  lane([[-700, SOUTH], [700, SOUTH]], 30); lane([[-700, SOUTH], [-700, 330]], 30);
  // Past the tree to the training grounds, and on through the wood to the Craft Town.
  lane([[1340, 330], [1340, 761], [1760, 761], [2070, 800]], 24); lane([[1340, 761], [1420, 1260], [1900, 1800], [2560, 2130], [2990, 2270]], 34);
  b.lane([[2190, 1060], [2930, 1040]], 330, Way.Trodden); b.lanes.at(-1)!.lonely = true;
  lane([[-1340, -430], [-1340, -170]], 30);
  yield;
  for (const [id, x, z, turn] of STANDS) {
    if (id === 'black-tower-foundations' && !whole && is !== 'founded' || id === 'great-gathering' && !whole) continue;
    const [w, d] = kitOf('black-tower')!.buildings.find((k) => k.id === id)!.ground;
    b.ground.take(x, z, w, d, turn);
    b.build(standing(id === 'black-tower-foundations' && stateOf('black-tower-under', b.set.now) === 'as-drawn' ? 'black-tower-foundations-dug' : id, b.set.now), x, z, turn);
    yield;
  }
  const houses = kitOf('black-tower')!.houses, [huts, full] = [houses.filter((h) => h.id === 'bleached-hut'), houses.filter((h) => !['bleached-hut', 'craft-house'].includes(h.id))];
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
  yield* craftTown(b, dry);

  // Trodden grass round the village, and the forest that is left inside the wall.
  const green = (a: number) => -0.25 * Math.sin(a) + Math.sqrt(1 - (0.25 * Math.cos(a)) ** 2) + 0.05 * Math.sin(5 * a + 1); // round a point 500 feet north
  yield* floor(b, 2000, green, 1, GRASS, 0.9);
  for (let i = 0; i < 2600; i++) {
    if (i % 80 === 0) yield;
    const x = b.between(-HALF + 120, HALF - 120), z = b.between(-HALF + 120, HALF - 120), w = b.between(30, 52);
    if ((Math.abs(x) < 1900 && z > -2500 && z < 1500) || (Math.abs(x - 2520) < 560 && Math.abs(z - 1000) < 440) || !dry(x, z) || !b.ground.free(x, z, w, w, 0)) continue;
    b.ground.take(x, z, w * 0.7, w * 0.7, 0);
    b.tree(Use.Field, x, z, w);
  }
  return [0, -2400];
}

/** The Craft Town, the larger of the two (WH prologue). Nobody planned it: streets that wind out from a square, and two lanes that join them. */
function* craftTown(b: Builder, dry: (x: number, z: number) => boolean): Generator<void, void> {
  const [X, Z] = CRAFT, house = kitOf('black-tower')!.houses.find((h) => h.id === 'craft-house')!, near = (pts: P2[]): P2[] => pts.map(([x, z]) => [X + x, Z + z]);
  const streets: [pts: P2[], width: number][] = [
    [[[-90, -20], [-330, -130], [-560, -300], [-730, -370]], 36], [[[60, -60], [190, -330], [170, -620], [330, -900], [300, -1180]], 30], [[[90, 20], [400, 60], [690, -40], [960, 40], [1270, 10]], 32],
    [[[50, 80], [160, 330], [420, 560], [500, 850], [760, 1060]], 30], [[[-50, 90], [-130, 380], [-60, 700], [-200, 1000], [-150, 1230]], 30], [[[-100, 40], [-380, 190], [-600, 260], [-900, 250], [-1160, 380]], 28],
    [[[-330, -130], [-300, -420], [-60, -560], [170, -620]], 24], [[[400, 60], [560, 300], [420, 560]], 22], [[[690, -40], [600, -330], [420, -560], [170, -620]], 22], [[[-60, 700], [-360, 620], [-380, 190]], 22], [[[420, 560], [170, 760], [-60, 700]], 22],
  ];
  // From the gates of the yards to the streets.
  for (const [id, v, [x, z]] of [['craft-town-masons', 74, [-730, -370]], ['craft-town-carpenters', 70, [420, -560]], ['craft-town-stables', 100, [-600, 260]]] as const) { const pts: P2[] = [on(id)(0, v), [X + x, Z + z]]; b.lane(pts, 24, Way.Dirt); for (const [u, w, turn] of walk(pts, () => 26)) b.ground.take(u, w, 30, 28, turn); }
  b.lane([[X - 75, Z], [X + 75, Z]], 190, Way.Dirt); b.ground.take(X, Z, 235, 190, 0);
  for (const [pts, width] of streets) { b.lane(near(pts), width, Way.Dirt); for (const [x, z, turn] of walk(near(pts), () => 26)) b.ground.take(x, z, 30, width + 4, turn); }
  yield;
  for (const [id, x, z, turn] of SHOPS) { const [w, d] = kitOf('black-tower')!.buildings.find((k) => k.id === id)!.ground; b.ground.take(X + x, Z + z, w, d, turn); b.build(standing(id, b.set.now), X + x, Z + z, turn); }
  for (const [pts, width] of streets) for (const side of [-1, 1]) {
    yield;
    for (const [x, z, turn] of walk(near(pts), () => b.between(50, 74))) {
      const w = b.between(...house.w), deep = b.between(74, 104), out = side * (width / 2 + deep / 2 + b.between(3, 14)), px = x - out * Math.sin(turn), pz = z + out * Math.cos(turn), face = (side < 0 ? turn : turn + Math.PI) + b.between(-0.07, 0.07);
      if (!dry(px, pz) || !b.ground.free(px, pz, w + 8, deep - 4, face)) continue;
      b.ground.take(px, pz, w + 8, deep - 4, face);
      homeOf(b, DRESS, house, px, pz, face, w, deep, b.rng() < 0.45 ? 1 : 2, 1);
    }
  }
}
