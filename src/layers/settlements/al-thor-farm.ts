// Tam al'Thor's farm in the Westwood, laid out by hand. Feet from the middle of the yard, x east and z south.
//
// From The Eye of the World 5 and The Shadow Rising 29: the yard has the house, the barn and a stone sheep pen at its
// three corners. The house is wooden, rectangular and once whitewashed, under steep thatch, with firewood along one
// side. Sheep are sheared under an open roof next to the pen, where there is also a stone dip. Tabac is cured in a
// high wooden cone out towards the crops and the wood. There are a smokehouse, a well, a vegetable garden, a field of
// tabac, and rows of apple and pear trees on the way in from the Quarry Road, which lies to the south (inferred).
// The map shows it as the story opens, before Winternight. All measures and directions are guesses. The
// buildings are the kit's (src/kits/two-rivers/al-thor-farm.ts). This lays the land round them.
import { CROPS, EARTH, GRASS, LANE, WORN, type Kit, type Mat } from './kits';
import { standing } from './dress';
import { Use, walk, type Builder, type P2 } from './plan';

const Q = Math.PI / 2;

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

  // The gallery's model: house, barn, pen and sheds, each on its own ground.
  b.build(standing('al-thor-farm'), 0, 0, 0);
  for (const [x, z, w, d, turn] of [[0, -52, 52, 36, 0], [-72, 22, 64, 42, Math.PI * 0.42], [62, 36, 56, 48, 0], [56, -6, 50, 24, 0], [38, -66, 22, 21, 0], [-62, -70, 30, 30, 0], [0, 0, 90, 80, 0]]) ground.take(x, z, w, d, turn);
  // The flock in its pen, and a few hens.
  for (let i = 0; i < 16; i++) { const s = b.between(4, 5); b.add('beast', 'whitestone', near, 62 + b.between(-19, 19), 36 + b.between(-15, 15), b.rng() * 6, s, s * 0.72, s * 0.44); }
  for (let i = 0; i < 6; i++) b.add('beast', 'whitestone', near, b.between(-34, 20), b.between(-8, 30), b.rng() * 6, 1.2, 1, 0.6);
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
