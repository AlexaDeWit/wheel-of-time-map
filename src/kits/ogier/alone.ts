// What stands in a stedding, one thing at a time.
import type { Building, Raise } from '../format';
import { SAYS, ferns, greatTree, hall, house, path, src, tree } from './build';
import { BLUE, GRASS, GRAY, LANE, POLISHED, ROSE, STONE, SUNG, TROD, WHITE, YELLOW } from './stuffs';
import { STUMP_R } from './trees';

const T35 = src('TGH', 35), T36 = src('TGH', 36), T37 = src('TGH', 37);
export const ogierHouse: Building = {
  id: 'ogier-house', name: 'An Ogier house', place: 'stedding-tsofu', ground: [130, 130], sign: null,
  says: [SAYS.mound, SAYS.frames, SAYS.steps, SAYS.glass, SAYS.door, SAYS.bank, SAYS.size, { what: 'A bench has been sung from one piece of wood, and someone who tends trees has left tools there.', basis: 'guess', why: 'The men carry shovels, mattocks, saws and buckets of pitch. Where they put them down is ours.' }],
  build(b) {
    house(b, { chimneys: [[-0.24, -0.3]] });
    b.put('yard', LANE, 0, 0.03, 54, { shade: TROD, size: [22, undefined, 18], seen: 0 });
    b.put('bench-sung', SUNG, -19, 0, 49, { turn: -0.15, shade: 1.2 });
    b.from(21, 0, 46, 0.25).put('tools', SUNG, 0, 0, 0, { shade: 1.1 }); b.put('bucket', SUNG, 26, 0, 49, { shade: 1 });
  },
};
export const guestHouse: Building = {
  id: 'tsofu-guest-house', name: 'The house for human guests', place: 'stedding-tsofu', ground: [250, 160], sign: null,
  says: [
    { what: 'Human guests are given a house covered in wildflowers, with steps down to its door.', basis: 'book', src: T35 },
    { what: 'The rooms inside are twenty paces across and the painted ceilings two spans up or more. A man could walk upright into the stone fireplace, which looks worn by water.', basis: 'book', src: T35 },
    { what: 'The chairs lift a man’s heels from the floor and the table comes higher than his waist, though the Ogier did their best to make them small.', basis: 'book', src: T35 },
    SAYS.frames, { what: 'A larger mound has a lower one on either side.', basis: 'guess', why: 'Rooms of sixty feet need more than one ordinary mound would hold.' }, SAYS.glass, SAYS.door, SAYS.bank, SAYS.size,
  ],
  build(b) {
    for (const s of [-1, 1]) b.from(s * 72, 0, -14, s * -0.9).put('earth-house', GRASS, 0, 0, 0, { size: [88, 14.5, 90], seen: 0, turn: Math.PI }).put('grass-house', GRASS, 0, 0, 0, { size: [88, 14.5, 90], seen: 2, shade: 1.1, turn: Math.PI }).put('flowers-house-1', YELLOW, 0, 0, 0, { size: [88, 14.5, 90], seen: 5, turn: Math.PI });
    house(b, { wide: 1.3, high: 1.12, windows: [-0.6, 0.6], chimneys: [[-0.35, -0.25], [0.4, -0.2]], dyes: [WHITE, BLUE, ROSE] });
    b.put('yard', LANE, 0, 0.03, 67, { shade: TROD, size: [26, undefined, 18], seen: 0 });
    for (const s of [-1, 1]) b.put('bench-sung', SUNG, s * 24, 0, 62, { turn: s * 0.2, shade: 1.2 });
  },
};
export const stumpHall: Building = {
  id: 'tsofu-stump-hall', name: 'The hall of the Elders', place: 'stedding-tsofu', ground: [480, 640], sign: null,
  says: [
    { what: 'Almost at the foot of a Great Tree is a grassy mound far bigger than any other, so big that one may as well call it a hill. Wide stone steps lead down to a broad door.', basis: 'book', src: T36 },
    { what: 'The hall inside has no windows. Its thick beams are like great roots more than four spans up, its walls are as rough as a cliff, and its floor is of large smooth stones of no regular shape.', basis: 'book', src: T36 },
    { what: 'Seven Elders sit on a dais facing the door, in heavy chairs carved with vines. The eldest sits a little higher.', basis: 'book', src: T36 },
    SAYS.tree, SAYS.tall, SAYS.roots,
    { what: 'The size of the hill, the rock around the steps and the vine on the doors.', basis: 'guess', why: 'The hall could stand in any palace, and no measure is given but its height.' }, SAYS.bank,
  ],
  build(b) {
    hall(b.from(0, 0, 130));
    greatTree(b, 12, -84, 1.04);
    b.put('yard', LANE, 0, 0.03, 274, { shade: TROD, size: [44, undefined, 40], seen: 0 });
    for (const s of [-1, 1]) b.put('bench-sung', SUNG, s * 34, 0, 262, { turn: s * 0.2, shade: 1.2 });
  },
};
/** The stump, with its steps. */
export function stump(b: Raise) {
  b.put('wild-stump', 'trunk', 0, 0, 0, { seen: 0 }).put('wild-stump-top', POLISHED, 0, 0, 0, { seen: 0, shade: 0.76 });
  for (const a of STEPS) b.from(-Math.sin(a) * (STUMP_R + 7), 0, Math.cos(a) * (STUMP_R + 7), a).put('steps-stump', SUNG, 0, 0, 0, { seen: 0, shade: 1.2 });
}
/** Where its steps are, a quarter turn being -x. */
export const STEPS = [0.1, 1.35, 2.7, 3.95, 5.2];
export const greatStump: Building = {
  id: 'tsofu-great-stump', name: 'The stump in the middle of the town', place: 'stedding-tsofu', ground: [360, 360], sign: null,
  says: [
    { what: 'What can only be the stump of a Great Tree, nearly a hundred paces across, in the middle of a large open space.', basis: 'book', src: T35 },
    { what: 'The top has been polished like a floor, and here and there steps lead up to it.', basis: 'book', src: T35 },
    { what: 'The town meets here.', basis: 'inferred', src: [...T35, ...src('KoD', 19)], why: 'The assembly of a stedding is called the Stump, and Loial pictures speaking there with a crowd standing all round him.' },
    { what: 'How high it stands, and its five flights of wooden steps.', basis: 'guess', why: 'Only the steps themselves are told.' },
  ],
  build: stump,
};
export const greatTreeAlone: Building = {
  id: 'stedding-great-tree', name: 'A Great Tree', place: 'stedding-tsofu', ground: [480, 480], sign: null,
  says: [SAYS.tree, SAYS.tall, SAYS.roots, { what: 'Ogier never cut one down unless it dies, which hardly ever happens. Some of the largest were seedlings in the Age of Legends.', basis: 'book', src: T35 }, { what: 'Its bark, its limbs and how its leaves lie in layers.', basis: 'guess', why: 'No book says what kind of tree it is.' }, { what: 'The mound at its foot is an ordinary house, for scale.', basis: 'guess', why: 'Several Great Trees do grow right in the town.' }],
  build(b) { greatTree(b, 0, -30); house(b.from(62, 0, 138, 0.2)); },
};
/** The clearing of the Waygate, with its warning. */
export function gate(b: Raise) {
  const r = 31, n = 24, one = (2 * Math.PI * r) / n;
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; b.from(-Math.sin(a) * r, 0, Math.cos(a) * r, a).put('briar-wall', STONE, 0, 0, 0, { size: [one * 1.06, 1.7 + 0.25 * Math.sin(i * 1.9), undefined], seen: 0, shade: GRAY * 1.05 }); }
  b.put('waygate', STONE, 0, 0, -4, { seen: 0, shade: GRAY * 1.1 });
}
export const waygate: Building = {
  id: 'tsofu-waygate', name: 'The Waygate of Stedding Tsofu', place: 'tsofu-waygate', ground: [230, 230], sign: null,
  says: [
    { what: 'Past a tall oak, in a small clearing, is a big slab. Its front is carved all over with close, tangled vines and the leaves of about a hundred kinds of plant.', basis: 'book', src: T36 },
    { what: 'The Waygate is just outside the stedding, for the Ways were begun with the One Power.', basis: 'book', src: T36 },
    { what: 'The low stone coping round the edge of the clearing seems to have grown there. It suggests the roots of itch oak and burningleaf, of briar and bramble, to warn people away.', basis: 'book', src: T36 },
    { what: 'One leaf with three points, of Avendesora, is the key.', basis: 'book', src: [...T36, ...src('EotW', 44)] },
    { what: 'It is smooth behind.', basis: 'inferred', src: src('TGH', 33), why: 'Told of the Waygate in Cairhien, which is also called square and taller than a man.' },
    { what: 'Its measure of eleven feet by twelve, and the width of the clearing.', basis: 'guess', why: 'A horse and rider must fit through half of it. Small is all that is said of the clearing.' },
  ],
  build(b) {
    gate(b);
    tree(b, -50, 62, 104, 'oak');
    for (let i = 0; i < 15; i++) { const a = 0.62 + (i / 14) * 5.04, r = b.between(52, 92); tree(b, -Math.sin(a) * r, Math.cos(a) * r, b.between(62, 96)); }
    for (let i = 0; i < 9; i++) { const a = b.rng() * 6.28; ferns(b, 40 * Math.sin(a), 40 * Math.cos(a), 2); }
    path(b, [[-8, 110], [-13, 76], [-4, 38]], 7);
  },
};
export function portal(b: Raise) { b.put('wild-portal-stone', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 0.95 }); }
export const portalStone: Building = {
  id: 'tsofu-portal-stone', name: 'The Portal Stone near Stedding Tsofu', place: 'tsofu-waygate', ground: [170, 170], sign: null,
  says: [
    { what: 'The Ogier found this weathered column of gray stone, covered with signs, and set it upright. No coping warns anyone off it.', basis: 'book', src: T37 },
    { what: 'It rises from leaf mould with a few wildflowers. The beech beside it is nearly a hundred feet high, its trunk four paces through.', basis: 'book', src: T37 },
    { what: 'It is a pace thick and three spans high.', basis: 'inferred', src: src('TGH', 13), why: 'So is the one in Kinslayer’s Dagger. This one is not measured.' },
    { what: 'The signs themselves.', basis: 'guess', why: 'No book draws them.' },
  ],
  build(b) {
    portal(b);
    const beech = b.from(-22, 0, -14);
    beech.put('wild-trunk', 'trunk', 0, 0, 0, { size: [19.5, 62, 19.5], seen: 0, shade: 1.25 }).put('wild-crown', 'leaf', 0, 36, 0, { size: [72, 62, 72], seen: 0 });
    for (let i = 0; i < 7; i++) { const a = 1.9 + i * 0.66; tree(b, Math.sin(a) * 58, Math.cos(a) * 58, b.between(48, 76)); }
    for (let i = 0; i < 6; i++) { const a = b.rng() * 6.28, r = b.between(9, 30); ferns(b, r * Math.sin(a), r * Math.cos(a), 2); }
  },
};
