// Tam al'Thor's farm in the Westwood, laid out by hand. Feet from the middle of the yard, x east and z south.
//
// From The Eye of the World 5 and The Shadow Rising 29: the yard has the house, the barn and a stone sheep pen at its
// three corners. The house is wooden, rectangular and once whitewashed, under steep thatch, with firewood along one
// side. Sheep are sheared under an open roof next to the pen, where there is also a stone dip. Tabac is cured in a
// high wooden cone out towards the crops and the wood. There are a smokehouse, a well, a vegetable garden, a field of
// tabac, and rows of apple and pear trees on the way in from the Quarry Road, which lies to the south (inferred).
// The map shows it as the story opens, before Winternight. All measures and directions are guesses. The gallery's
// model of it has the same plan in finer parts, and can take this one's place when kits join towns.
import { CROPS, EARTH, GRASS, LANE, THATCH, WORN, type Kit, type Mat } from './kits';
import { Use, walk, type Builder, type P2 } from './plan';

const DARK: Mat = 'trunk', Q = Math.PI / 2;

export function* alThorFarm(b: Builder, kit: Kit): Generator<void, P2> {
  const near = Use.Field, { ground } = b;
  // The clearing's grass, the trodden yard, and the cart track that leaves for the Quarry Road.
  const road = b.set.roads.find((a) => Math.sin(a) > 0.5) ?? 1.35;
  for (let x = -400; x <= 400; x += 50) for (let z = -350; z <= 350; z += 50) if (Math.hypot(x / 430, z / 380) < 1) b.add('strip', GRASS, Use.Ground, x, z, 0, 51, 1.2, 51, 0, b.between(0.88, 1.06));
  for (let i = 0; i < 9; i++) b.add('strip', i < 5 ? LANE : WORN, Use.Ground, b.between(-26, 26), b.between(-22, 22), b.rng() * 3, b.between(42, 64), 1.6 + i * 0.15, b.between(36, 52), 0, 0.95);
  for (const [x, z, turn] of walk([[2, 30], [10, 150], [430 * Math.cos(road), 430 * Math.sin(road)]], () => 18)) {
    b.add('strip', LANE, Use.Ground, x, z, turn, 21, 2, 9, 0, 0.95);
    ground.take(x, z, 24, 16, turn);
  }
  yield;

  /** Boarded walls on a stone footing, under a thatched gable. */
  const shed = (x: number, z: number, turn: number, w: number, d: number, h: number, rise: number, shade: number, use = Use.Mark) => {
    b.add('block', 'stone', use, x, z, turn, w + 1.4, 1.8, d + 1.4, 0, 0.8);
    b.add('body', 'wood', use, x, z, turn, w, h, d, 0, shade);
    b.add('gable', THATCH, use, x, z, turn, w + 2, rise, d + 3, h, 1);
    ground.take(x, z, w + 10, d + 10, turn);
  };
  const hole = (x: number, z: number, turn: number, w: number, h: number, up: number) => b.add('block', DARK, near, x, z, turn, w, h, 0.8, up, 0.6);
  // The house looks south over the yard. Little of its whitewash has lasted the winter.
  shed(0, -62, 0, 42, 26, 9.5, 23, 1.3);
  for (const side of [-1, 1]) { const z = -62 + side * 13.1; hole(0, z, 0, 3.6, 6.6, 1); for (const x of [-13, 13]) hole(x, z, 0, 3.4, 3.2, 3.6); }
  b.add('block', 'stone', Use.Mark, -12, -62, 0, 4.8, 15, 4.2, 23, 0.85); // the chimney
  for (const [v, h] of [[-8, 7.6], [0, 7.6], [8, 5]]) b.add('block', 'wood', near, 22.6, -62 + v, Q, 7.8, h, 2.4, 0, 0.8); // firewood, up to the eaves
  // The barn, its doors towards the yard, and the smokehouse behind.
  shed(-82, 26, Q, 54, 32, 13, 27, 0.9);
  hole(-65.8, 26, Q, 12, 11, 0);
  shed(46, -78, 0, 12, 11, 9, 9, 0.8);
  hole(46, -72.4, 0, 3.8, 6.6, 0.4);
  yield;

  // The pen: stone walls, and a rail gate to the yard. Inside, the flock.
  const PX = 74, PZ = 44, W = 52, D = 44;
  for (const [x, z, turn, long] of [[PX, PZ - D / 2, 0, W], [PX, PZ + D / 2, 0, W], [PX + W / 2, PZ, Q, D], [PX - W / 2, PZ - 14, Q, 16], [PX - W / 2, PZ + 14, Q, 16]]) b.add('block', 'stone', Use.Wall, x, z, turn, long, 4.4, 2, 0, 0.95);
  for (const up of [1, 2.6]) b.add('block', 'wood', near, PX - W / 2, PZ, Q, 12, 0.5, 0.5, up, 0.9);
  ground.take(PX, PZ, W + 8, D + 8, 0);
  for (let i = 0; i < 16; i++) { const s = b.between(4, 5); b.add('beast', 'whitestone', near, PX + b.between(-20, 20), PZ + b.between(-16, 16), b.rng() * 6, s, s * 0.72, s * 0.44); }
  // The shearing shed is a roof on posts, with the dipping trough beside it.
  for (const u of [-12, 0, 12]) for (const v of [-6, 6]) b.add('block', 'wood', near, 68 + u, v - 4, 0, 0.9, 8, 0.9, 0, 0.85);
  b.add('gable', THATCH, Use.Wall, 68, -4, 0, 28, 11, 17, 8, 1);
  b.add('block', 'stone', near, 94, 2, 0, 9, 2.2, 2.8, 0, 0.9);
  ground.take(76, -2, 50, 24, 0);
  // The curing shed, a tall tight cone between the yard and the trees; the well; and a few hens.
  b.add('tower', 'wood', Use.Mark, -84, -76, 0, 20, 7, 20, 0, 0.85); b.add('cone', 'wood', Use.Mark, -84, -76, 0, 22, 32, 22, 6, 0.8);
  hole(-84, -65.8, 0, 6, 6.6, 0);
  ground.take(-84, -76, 30, 30, 0);
  b.add('tower', 'stone', near, 14, -20, 0, 5.6, 3, 5.6, 0, 0.9); b.add('block', 'wood', near, 14, -20, 0, 7, 0.5, 0.5, 6.4, 0.9);
  for (const x of [-3, 3]) b.add('block', 'wood', near, 14 + x, -20, 0, 0.5, 6.6, 0.5, 0, 0.9);
  for (let i = 0; i < 6; i++) b.add('beast', 'whitestone', near, b.between(-34, 20), b.between(-8, 30), b.rng() * 6, 1.2, 1, 0.6);
  ground.take(0, 0, 90, 80, 0);
  yield;

  // Fields reach from the yard to the trees: the tabac field by the curing shed, barley, and hay. Small squares lie
  // closer to the ground than one large one. The vegetable garden is behind the house.
  const plot = (x0: number, z0: number, nx: number, nz: number, mat: Mat, turn: number) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { b.add('field', mat, near, x0 + i * 52, z0 + j * 52, turn, 52, 2.4, 52, 0.4, b.between(0.94, 1.04)); ground.take(x0 + i * 52, z0 + j * 52, 52, 52, 0); }
    const w = nx * 52 + 8, d = nz * 52 + 8, x = x0 + (nx - 1) * 26, z = z0 + (nz - 1) * 26, hedge = kit.fields.hedge ?? 'stone';
    for (const s of [-1, 1]) { b.add('block', hedge, near, x, z + (s * d) / 2, 0, w, 3.2, 1.8, 0, 0.9); b.add('block', hedge, near, x + (s * w) / 2, z, Q, d, 3.2, 1.8, 0, 0.9); }
  };
  plot(-300, -130, 4, 4, CROPS[2], 0); plot(-64, -270, 5, 3, CROPS[3], Q); plot(-240, 128, 4, 3, CROPS[0], 0);
  b.add('field', EARTH, near, -14, -108, 0, 46, 1.6, 26, 0.4, 1);
  ground.take(-14, -108, 56, 34, 0);

  // Apple and pear trees in rows, between the yard and the road.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const x = 120 + i * 30 + b.between(-3, 3), z = 130 + j * 32 + b.between(-3, 3), big = b.between(17, 22);
    if (Math.hypot(x / 420, z / 375) > 0.95 || !ground.free(x, z, 18, 18, 0)) continue;
    ground.take(x, z, 26, 28, 0);
    b.add('trunk', 'trunk', near, x, z, 0, 1.6, 7, 1.6); b.add('crown', 'leaf', near, x, z, b.rng() * 6, big, big * 0.8, big, 5);
  }

  // Trees that were left standing: a few round the yard, and the first of the wood round the edge.
  const tree = (x: number, z: number, size: number) => {
    const h = size * b.between(0.9, 1.2), turn = b.rng() * 6;
    b.add('trunk', 'trunk', near, x, z, turn, size * 0.09, h * 0.4, size * 0.09); b.add('crown', 'leaf', near, x, z, turn, size * b.between(0.8, 1), h * 0.8, size * b.between(0.8, 1), h * 0.26);
  };
  for (let i = 0; i < 150; i++) {
    const a = b.rng() * 6.283, edge = i > 12, r = edge ? b.between(0.84, 1.04) : b.between(0.25, 0.7), x = 420 * r * Math.cos(a), z = 375 * r * Math.sin(a);
    if (b.set.blocked(x, z) || !ground.free(x, z, 24, 24, 0)) continue;
    ground.take(x, z, 22, 22, 0);
    tree(x, z, edge ? b.between(30, 52) : b.between(22, 34));
  }
  // Ground and crops come before what stands on them.
  for (const p of b.parts) if (p.use === near) p.order = (p.shape === 'field' ? 0 : p.shape === 'beast' ? 0.7 : 0.25) + 0.2 * b.rng();
  return [16, 56]; // at the foot of the yard, looking at the house
}
