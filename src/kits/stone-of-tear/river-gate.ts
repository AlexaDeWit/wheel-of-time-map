// The small gate at the foot of the Stone by the river, and what lies behind it: the guardroom, the cells, and deeper still the Great Holding.
// Its y = 0 is the quay, and the gate faces the water. All the rest is inside the rock.
//
// From the books: a small gate not far from the river, for thief-catchers who bring prisoners; a door of iron bars with an
// enormous lock; a guardroom with irons on its walls; rough wooden doors along a corridor lit by rush torches; and below the dungeons a
// narrow hallway with doors gone to rot, and filthy rooms full of crates, barrels and shapes under canvas. Ours: every measure, how many
// cells there are, and that one stair joins it all.
import type { Building, Raise } from '../format';
import type { Inside, Rooms } from '../rooms';
import { BLACK, CANVAS, FLOOR, GOLD, IRON, IVORY, OLD, Q, REDSTONE, rough, RUSH, seamless, SILVER, STONE, STRAW, TO, torch, greyed, greyRooms } from './stuffs';

/** The floors: of the cells, and of the Great Holding. */
const DUNGEON = -16, HOLDING = -40;
const WOOD = 'wood' as const;
/** Cells, by the middle of their doors along the corridor and the side they are on. The others are shut. */
const CELLS = [-78, -92, -106, -120, -134] as const, OPEN: readonly (readonly [z: number, side: 1 | -1, name: string])[] = [[-92, 1, 'A cell with a broken door'], [-106, -1, 'A cell'], [-120, 1, 'A cell with scratches on its wall']];

const inside: Inside = {
  says: [
    { what: 'Thief-catchers bring their prisoners in from the river, by a small gate. Past a door of iron bars with an enormous lock lies the guardroom.', basis: 'book', src: [{ book: 'TDR', ch: 54 }, { book: 'TDR', ch: 55 }] },
    { what: 'The cells are bare stone behind doors of rough wood. Somebody has scratched a plea for death into one of the walls.', basis: 'book', src: [{ book: 'TDR', ch: 55 }, { book: 'TSR', ch: 5 }] },
    { what: 'The Great Holding lies deeper than the dungeons: a row of filthy, crowded rooms behind rotten doors. No place but the White Tower has more things of the One Power, and the Tairens can’t bear to look at them.', basis: 'book', src: [{ book: 'TSR', ch: 6 }, { book: 'TSR', ch: 9 }] },
    { what: 'Among the crates stands a tall doorframe of twisted redstone.', basis: 'book', src: [{ book: 'TSR', ch: 6 }, { book: 'TSR', ch: 15 }] },
    { what: 'One stair leads from the gate to the cells and on to the Great Holding. There are ten cells and two rooms of treasures.', basis: 'guess', why: 'The books tell of many more corridors down here, and nobody draws a plan of them.' },
    { what: 'The Defenders at the gate and in the guardroom.', basis: 'guess', why: 'The one time that a novel shows these cells, the guards aren’t Defenders. Who keeps them at other times isn’t told.' },
    { what: 'What lies in the open crates.', basis: 'guess', why: 'The books speak of figurines, and of shapes that nobody had a name for.' },
  ],
  build(r) {
    const rock = (shade = 0.8) => seamless(shade, 4);
    r.room({ id: 'gate-passage', part: 'gate', name: 'Inside the river gate', x: [-5, 5], z: [-14, 20], y: [0, 10], floor: rough(0.8), walls: rock(0.84), ceiling: rock(0.74) });
    r.room({ id: 'gate-stair', part: 'gate', name: 'The dungeon stair', x: [-5, 5], z: [-45, -14.8], y: [DUNGEON, 9], floor: rough(0.78), walls: rock(), ceiling: rock(0.7) });
    r.room({ id: 'guardroom', part: 'gate', spot: [0, -49, Math.PI], name: 'The guardroom', x: [-15, 15], z: [-69, -45.8], y: [DUNGEON, -5], floor: rough(0.84), walls: rock(0.84), ceiling: rock(0.72) });
    r.room({ id: 'cells', part: 'cells', spot: [0, -72, Math.PI], name: 'The corridor of cells', x: [-4, 4], z: [-142, -69.8], y: [DUNGEON, -7], floor: rough(0.78), walls: rock(0.82), ceiling: rock(0.7) });
    for (const [z, side, name] of OPEN) r.room({ id: `cell${z}`, part: 'cells', name, x: side > 0 ? [5, 15] : [-15, -5], z: [z - 5.5, z + 5.5], y: [DUNGEON, -7.6], floor: rough(0.74), walls: rock(0.74), ceiling: rock(0.64) });
    r.room({ id: 'deep-stair', part: 'deep', name: 'The stair to the Great Holding', x: [-4, 4], z: [-188, -142.8], y: [HOLDING, -7], floor: rough(0.68), walls: rock(0.72), ceiling: rock(0.6) });
    r.room({ id: 'holding-hall', part: 'deep', name: 'The hallway to the Great Holding', x: [-3.5, 3.5], z: [-236, -188.8], y: [HOLDING, HOLDING + 8.6], floor: rough(0.66), walls: rock(0.7), ceiling: rock(0.58) });
    r.room({ id: 'great-holding', part: 'holding', spot: [0, -240, Math.PI], name: 'The Great Holding', x: [-34, 30], z: [-290, -236.8], y: [HOLDING, HOLDING + 15], floor: rough(0.64), walls: rock(0.72), ceiling: rock(0.56) });
    r.room({ id: 'holding-store', part: 'deep', name: 'A room of the Great Holding', x: [4.3, 26], z: [-226, -202], y: [HOLDING, HOLDING + 10], floor: rough(0.62), walls: rock(0.68), ceiling: rock(0.56) });

    r.door({ at: [0, 22], turn: 0, w: 4.8, h: 8, y: 0, out: 4.2, mat: STONE, shade: 0.75, leaf: { part: 'great-door-leaf', mat: WOOD, shade: 0.9, out: 1.4, size: [4.8, 8] } });
    const way = (x: number, z: number, turn: number, y: number, w: number, h: number) => r.door({ at: [x, z], turn, w, h, y, mat: STONE, shade: 0.74 });
    way(0, -14.4, 0, 0, 6, 8.4); way(0, -45.4, 0, DUNGEON, 5, 8); way(0, -69.4, 0, DUNGEON, 5, 8); way(0, -142.4, 0, DUNGEON, 5, 7.6); way(0, -188.4, 0, HOLDING, 5, 7.6); way(0, -236.4, 0, HOLDING, 4.4, 7.6); way(3.9, -214, -Q, HOLDING, 4, 7.4);
    for (const [z, side] of OPEN) way(side * 4.5, z, -side * Q, DUNGEON, 3.4, 6.6);
    r.climb({ x: [-5, 5], z: [-40, -14.8], y: [DUNGEON, 0], up: '+z', mat: STONE, shade: 0.76 });
    r.climb({ x: [-4, 4], z: [-181, -142.8], y: [HOLDING, DUNGEON], up: '+z', mat: STONE, shade: 0.66 });

    passage(r); guardroom(r); cells(r); holding(r); guards(r);
    greyRooms(r);
  },
};

/** An iron gate that stands open, its hinge at a point: `at` looks the way it has swung. */
const swung = (at: Raise, w: number, h: number) => at.put('bar-gate', IRON, w / 2, 0, 0, { size: [w, h], shade: 1.25 });

function guards(r: Rooms) {
  const DEFENDER = 'tear/defender', OFF = 'tear/off-duty';
  r.who('gate-passage', DEFENDER, 'guard', -3.8, 14, -Q); r.who('guardroom', DEFENDER, 'guard', 7.6, -48, Math.PI);
  r.who('guardroom', OFF, 'lean', -11, -57.4, -Q, { seat: 1.5 }); r.who('guardroom', OFF, 'lean', -4.4, -57.4, Q, { seat: 1.5 });
  r.goes('cells', OFF, 'walk', [[0.4, -74, 8], [0.4, -138, 12]]);
}

function passage(r: Rooms) {
  const b = r.on('gate-passage'); torch(r, b, -5, 8, TO.west, 0, 1.5); torch(r, b, 5, -8, TO.east, 0, 1.3);
  for (const z of [3, -4]) b.put('box', BLACK, 0, 9.9, z, { size: [1.1, 0.12, 1.1], shade: 0.15 }); // holes to shoot down through
  const s = r.on('gate-stair'); torch(r, s, -5, -42.6, TO.west, DUNGEON, 1.4); s.from(0, 16, 0).put('rush-torch', RUSH, 4.6, 3.6, -28, { turn: TO.east, shade: 0.8 });
}
function guardroom(r: Rooms) {
  const b = r.on('guardroom'), west = b.from(-15, 0, -57, TO.west), east = b.from(15, 0, -57, TO.east), back = b.from(0, 0, -69, TO.back);
  swung(b.from(3, 0, -46.4, TO.front + 0.35), 5, 8); // the door of iron bars
  west.put('guard-irons', IRON, 0, 3.2, 0, { shade: 1.25, when: 'stone-guardroom-irons' }); east.put('guard-irons', IRON, 2, 3.2, 0, { shade: 1.25, when: 'stone-guardroom-irons' });
  b.put('trestle-table', WOOD, -7.6, 0, -56, { size: [8, 2.7, 3.2], turn: Q, shade: 0.85 }); for (const x of [-11, -4.4]) b.put('stool', WOOD, x, 0, -57.4, { shade: 0.85 });
  b.put('mug', SILVER, -7.2, 2.7, -58).put('mug', SILVER, -8.1, 2.7, -53.6, { turn: 2 }).put('plate', SILVER, -7.8, 2.7, -55.4);
  b.put('oil-lamp', IRON, -7.4, 2.7, -56.6, { shade: 1.2 }).put('lamp-glass', 'glow', -7.4, 3.36, -56.6); r.light(-7.4, DUNGEON + 4.3, -56.6, 1);
  back.put('bench', WOOD, 9.6, 0, 1, { size: [7], shade: 0.8 }); b.put('barrel', WOOD, 13, 0, -48, { shade: 0.9 });
  torch(r, b, 15, -50.5, TO.east, DUNGEON, 1.6); torch(r, b, -15, -65.6, TO.west, DUNGEON, 1.6); torch(r, b, 15, -65, TO.east, DUNGEON, 1.3);
}
function cells(r: Rooms) {
  const b = r.on('cells');
  swung(b.from(-2.4, 0, -70.2, -Q - 0.2), 4.8, 7.8); // the smaller gate of iron
  for (const z of CELLS) for (const side of [-1, 1] as const) if (!OPEN.some(([c, s]) => c === z && s === side)) b.from(side * 4, 0, z, side > 0 ? TO.east : TO.west).put('cell-door', WOOD, 0, 0, 0, { shade: 0.75 + 0.1 * Math.sin(z * side) });
  torch(r, b, -4, -85, TO.west, DUNGEON, 1.3); torch(r, b, 4, -113, TO.east, DUNGEON, 1.3); torch(r, b, -4, -139.5, TO.west, DUNGEON, 1.2);
  b.put('bench', WOOD, 2.9, 0, -99, { size: [4.6], turn: TO.east, shade: 0.8 });
  // The doors of the three that stand open, swung in against their walls.
  const split = r.on('cell-92'), dark = r.on('cell-106'), plea = r.on('cell-120');
  split.from(5.3, 0, -93.9, -Q - 1.35).put('cell-door-split', WOOD, 1.7, 0, 0, { shade: 0.9 }); dark.from(-5.3, 0, -104.1, Q - 1.35).put('cell-door', WOOD, 1.7, 0, 0, { shade: 0.8 }); plea.from(5.3, 0, -121.9, -Q - 1.35).put('cell-door', WOOD, 1.7, 0, 0, { shade: 0.85 });
  split.put('bedding-straw', STRAW, 13, 0, -90, { shade: 0.7 }); r.light(8, DUNGEON + 6.4, -92, 0.35);
  dark.put('bedding-straw', STRAW, -13, 0, -108.4, { turn: 0.1, shade: 0.6 }).from(-15, 1.6, -103.4, TO.west).put('shackles', IRON, 0, 0, 0, { shade: 1.3 }); r.light(-8, DUNGEON + 6.4, -106, 0.35);
  plea.put('bedding-straw', STRAW, 12.6, 0, -123.4, { turn: 1.45, shade: 0.55 }).from(15, 3.4, -118.6, TO.east).put('scratches', FLOOR, 0, 0, 0, { shade: 1.25 }); r.light(8, DUNGEON + 6.4, -120, 0.5);
}
function holding(r: Rooms) {
  const s = r.on('deep-stair'); torch(r, s, -4, -185.6, TO.west, HOLDING, 1.2);
  const b = r.on('holding-hall');
  for (const z of [-196, -208, -221, -231]) for (const side of [-1, 1] as const) if (!(side > 0 && z < -200 && z > -225)) b.from(side * 3.5, 0, z, side > 0 ? TO.east : TO.west).put('cell-door', OLD, 0, 0, 0, { size: [3.6, 7.2], shade: 1.1 });
  b.put('footprints', STONE, 0.3, 0, -200, { shade: 0.7 }).put('footprints', STONE, -0.4, 0, -214, { shade: 0.7 }).put('footprints', STONE, 0.2, 0, -228, { shade: 0.7 });
  r.light(0, HOLDING + 6, -213, 0.35); b.put('oil-lamp', GOLD, 2.7, 0, -191, { shade: 0.8 }).put('lamp-glass', 'glow', 2.7, 0.66, -191); r.light(2.2, HOLDING + 1.8, -191.6, 0.9);

  const g = r.on('great-holding'), floor = HOLDING;
  // A way is left free from the door to the doorframe at the far side.
  g.put('redstone-doorway', REDSTONE, 2, 0, -281, { turn: 0.25, shade: 1.35 });
  for (let i = 0; i < 4; i++) g.put('footprints', STONE, [0.2, -1.2, 0.4, 1.4][i], 0, -243 - i * 10, { turn: [0, 0.12, -0.14, -0.1][i], shade: 0.66 });
  const crate = (x: number, z: number, y = 0, big = 1, turn = 0) => g.put('crate', x * z % 3 > 1 ? WOOD : OLD, x, y, z, { size: [3.6 * big, 3 * big, 3 * big], turn, shade: 0.75 + 0.3 * Math.abs(Math.sin(x * 1.7 + z)) });
  for (const [x, z, n] of [[-31, -240, 3], [-27, -240.2, 2], [-31, -244, 2], [26.5, -240, 3], [22, -239.8, 2], [27, -244.4, 2], [-31.4, -262, 3], [-31, -266, 2], [27.4, -262, 3], [27, -266.4, 3], [22.6, -264, 1], [-30.6, -287, 3], [-26.4, -287, 2], [-22, -287.4, 2], [27, -287, 3], [22.6, -286.8, 2], [11, -287.4, 2], [-12.6, -252, 2], [-13, -256, 1], [13.6, -269, 2]] as const) for (let y = 0; y < n; y++) crate(x + 0.5 * Math.sin(y * 3 + x), z + 0.4 * Math.cos(y * 2 + z), y * 3, 1, 0.14 * Math.sin(x + y * 2));
  for (const [x, z, k, high, wide, turn] of [[-20, -243, '', 6.4, 6, 0.4], [14, -243.4, '-b', 5, 7.6, 1.2], [-22, -256, '-b', 7.6, 5, 2.2], [20, -254, '', 4.6, 8.6, 0.2], [-20, -272, '', 8.6, 6.6, 1.5], [-10.4, -280, '-b', 5.6, 7, 0.9], [16, -279, '', 7, 5.6, 2.8], [-29, -276, '-b', 5.2, 6.6, 0.1]] as const) g.put(`canvas-shape${k}`, CANVAS, x, 0, z, { size: [wide, high, 4.2 * (wide / 5.4)], turn, shade: 0.62 + 0.1 * Math.sin(x) });
  for (const [x, z] of [[-8.4, -262], [-10.8, -264], [10, -256], [12.4, -257.6], [-16, -262.6], [8.6, -250]] as const) g.put('barrel', x > 0 ? OLD : WOOD, x, 0, z, { shade: 0.8 }).put('curios', [IVORY, GOLD, SILVER, 'stone', IRON, REDSTONE][Math.abs(Math.round(x)) % 6] as typeof IVORY, x, 3, z, { size: [1.7, 0.9, 1.1], turn: x, shade: 0.85 });
  for (const [x, z, turn] of [[-30.8, -252.6, TO.west], [29.4, -251, TO.east]] as const) g.from(x, 0, z, turn).put('rotted-door', OLD, 0, 0, 0, { shade: 1.05 });
  g.put('trestle-table', OLD, 12, 0, -262.6, { size: [7, 2.7, 3], turn: 0.3, shade: 1 }).put('curios', GOLD, 11, 2.7, -262.4, { turn: 0.6 }).put('curios', IVORY, 13.6, 2.7, -263.2, { turn: 2.4, shade: 0.9 });
  // Lamps that somebody set down and left burning, as those who search here do.
  for (const [x, z, y] of [[-8.9, -261.4, 3], [9.2, -262, 2.7], [5.6, -284, 0], [-15, -246, 0], [18, -247.6, 0]] as const) { g.put('oil-lamp', GOLD, x, y, z, { shade: 0.9 }).put('lamp-glass', 'glow', x, y + 0.66, z); r.light(x, floor + y + 1.6, z, 2.3); }

  const q = r.on('holding-store');
  for (const [x, z, n] of [[24, -204, 2], [24, -208, 1], [20, -204, 2], [24, -224, 3], [20, -224, 2], [15.6, -224, 1]] as const) for (let y = 0; y < n; y++) q.put('crate', y ? OLD : WOOD, x, y * 3, z, { turn: 0.1 * Math.sin(x + z + y), shade: 0.8 });
  q.put('canvas-shape', CANVAS, 22, 0, -215, { size: [6, 5.4, 4.6], turn: 1.7, shade: 0.6 }).put('canvas-shape-b', CANVAS, 9, 0, -204.6, { size: [5, 3.8, 3.4], shade: 0.55 }).put('barrel', OLD, 15, 0, -208).put('oil-lamp', GOLD, 15, 3, -208).put('lamp-glass', 'glow', 15, 3.66, -208); r.light(15, floor + 4.7, -208, 1.5);
}

export const riverGate: Building = {
  id: 'stone-river-gate', name: 'The river gate of the Stone', place: 'tear-city', ground: [70, 60], sign: null,
  says: [
    { what: 'There is a small gate in the Stone, not far from the river.', basis: 'book', src: [{ book: 'TDR', ch: 54 }, { book: 'TDR', ch: 55 }] },
    { what: 'It opens on the quay, under two arrowslits.', basis: 'guess', why: 'The books only say what it is for.' },
  ],
  build(b) {
    const at = b.from(0, 0, 6), front = b.from(0, 0, 26);
    at.put('box', STONE, 0, -4, 0, { size: [44, 38, 40], seen: 0, shade: 0.98 }); front.put('box', STONE, 0, 31.8, 0.6, { size: [46.4, 2.2, 1.2], seen: 0, shade: 1.04 }); front.bays('merlons', STONE, 44, 34, { z: -1.4, size: [undefined, 7.5, 2.6], seen: 0 });
    for (const s of [-1, 1]) b.from(s * 22, 0, 6, s > 0 ? -Q : Q).bays('merlons', STONE, 40, 34, { z: -2.6, size: [undefined, 7.5, 2.6], seen: 0 });
    front.put('door-frame', STONE, 0, 0, 0, { size: [9, 12.2, 1.4], seen: 0 }).put('great-door-to-rooms', WOOD, 0, 0, 0, { size: [4.8, 8, 0.1], seen: 0, shade: 0.95 });
    for (const x of [-15, 15]) front.put('arrowslit', STONE, x, 12, 0, { seen: 2 });
    greyed(b);
  },
  inside,
};
