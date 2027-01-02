// A narrow stair down inside the walls of the Stone, and what lies under it: the kitchens halfway, and at its foot a long corridor to
// guest rooms with windows to the north.
//
// From the books: enclosed stairs, one after another, built into the walls; guest rooms a hundred feet below the king's; a bedroom whose
// posts and wardrobe are carved with leopards, lions and hunts, and nothing gilded in it but the candlesticks; dark wood panels, and a table
// where young lords play cards for silver night after night; cooks, and a girl, in a kitchen. Ours: all sizes, what lies next to what, and
// everything in the kitchens.
import type { Inside, Rooms } from '../rooms';
import type { Mat } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import { GILT, GOLD, hung, IRON, MARBLE, OLD, Q, seamless, SILVER, stand, STONE, tapestry, TO, torch, worn } from './stuffs';

/** The shaft of the stair, how wide its flights are, and how far each goes down. */
const SHAFT = { x: [149.5, 173.5], z: [176, 200], wide: 6.5, fall: 7 } as const;
/** The floors: after eight flights, and after fourteen. */
export const KITCHEN = -56, GUESTS = -98;
/** The outer wall of the guest rooms, and the block that they make in the side of the Stone. */
export const NORTH = { x: 424, z: [86, 202], from: 330, foot: -190, top: -72 } as const;
/** The middles of their windows along it. */
export const LIGHTS = [103, 115, 131, 140, 149, 166, 174, 182] as const;
const WOOD = 'wood' as const, LINEN: Mat = 'sail|white', CLAY: Mat = `wood|${Biome.Desert}`;
const plaster = (shade = 0.94) => ({ mat: MARBLE, shade, size: 4 });

export const guestRooms: Inside = {
  says: [
    { what: 'Inside the Stone the stairs are narrow and enclosed, built into the walls one after another, so that whoever defends it can hold each of them.', basis: 'book', src: [{ book: 'TSR', ch: 3 }] },
    { what: 'The guest rooms lie a hundred feet below the king’s.', basis: 'book', src: [{ book: 'TSR', ch: 2 }] },
    { what: 'In one bedroom the posts of the bed are as thick as a leg, and beasts are carved all over them and over the tall wardrobe. Some have garnets for eyes. Only the candlesticks are gilded.', basis: 'book', src: [{ book: 'TSR', ch: 2 }] },
    { what: 'In a room with dark wood panels young lords sit at a game called chop, night after night. Servants in red and gold keep their silver cups full.', basis: 'book', src: [{ book: 'TSR', ch: 2 }] },
    { what: 'The bedroom beside it is full of gilding.', basis: 'inferred', src: [{ book: 'TSR', ch: 2 }], why: 'Perrin takes it that Mat got a better room than his, because Mat likes gaudy things. The books never show it.' },
    { what: 'The kitchens, the servants’ hall and the larder, and how all these rooms lie.', basis: 'guess', why: 'The books mention a kitchen, its cooks and a girl who works there, and say nothing of how it looks.' },
  ],
  build(r) {
    shaft(r); kitchens(r); corridors(r); carved(r); cards(r); gilded(r);
  },
};

function shaft(r: Rooms) {
  const { x: [x0, x1], z: [z0, z1], wide: w, fall } = SHAFT, a0 = x0 + w, a1 = x1 - w, c0 = z0 + w, c1 = z1 - w, flights = -GUESTS / fall;
  r.room({ id: 'wall-stair', part: 'stair', name: 'A stair inside the walls', x: [x0, x1], z: [z0, z1], y: [GUESTS, 13], floor: worn(3, 0.85), walls: seamless(0.9, 3.5), ceiling: seamless(0.8) });
  const look = { mat: STONE, shade: 0.9, thick: 1 };
  for (let k = 0; k < flights; k++) {
    const top = -k * fall, y = [top - fall, top] as const;
    if (k % 4 === 0) r.climb({ x: [a0, a1], z: [c1, z1], y, up: '-x', ...look });
    if (k % 4 === 1) r.climb({ x: [a1, x1], z: [c0, c1], y, up: '+z', ...look });
    if (k % 4 === 2) r.climb({ x: [a0, a1], z: [z0, c0], y, up: '+x', ...look });
    if (k % 4 === 3) r.climb({ x: [x0, a0], z: [c0, c1], y, up: '-z', ...look });
    const right = k % 4 === 1 || k % 4 === 2, front = k % 4 < 2;
    r.climb({ x: right ? [a1, x1] : [x0, a0], z: front ? [c1, z1] : [z0, c0], y: [top, top], up: '+x', smooth: true, ...look });
  }
  const b = r.on('wall-stair');
  // The pillar that it goes round, in lengths, as one part would be far too long for its stones.
  for (let y = 0; y < 111; y += 18.5) b.put('box', STONE, (a0 + a1) / 2, y, (c0 + c1) / 2, { size: [a1 - a0, 18.5, c1 - c0], shade: 0.86 });
  for (let k = 0; k <= flights; k++) { // a torch over every landing, on the outer wall
    const right = k % 4 === 1 || k % 4 === 2, front = k % 4 < 2, x = right ? x1 : x0, z = front ? z1 - 2 : z0 + 2;
    if (k === 0 || k === 8 || k === 14) { torch(r, b.from(0, -GUESTS - k * fall, 0), right ? x1 - 2.4 : x0 + 4.6, front ? z1 : z0, front ? TO.front : TO.back, -k * fall, 1.5); continue; }
    torch(r, b.from(0, -GUESTS - k * fall, 0), x, z, right ? TO.east : TO.west, -k * fall, 1.5);
  }
  r.door({ at: [148.75, 196.6], turn: -Q, w: 5.6, h: 10, y: 0, mat: STONE, shade: 0.9 });
  r.door({ at: [148.9, 196.6], turn: -Q, w: 5.6, h: 8.6, y: KITCHEN, mat: STONE, shade: 0.9 });
  r.door({ at: [174, 179.2], turn: -Q, w: 5.6, h: 9, y: GUESTS, mat: STONE, shade: 0.9 });
}

/** A hearth to cook on, cut into the wall, with a fire in it. */
function hearth(r: Rooms, room: string, x: number, z: number, turn: number, floor: number, strength = 4.5) {
  const at = r.on(room).from(x, 0, z, turn), out = (d: number, y: number, s: number) => r.light(x - d * Math.sin(turn), floor + y, z + d * Math.cos(turn), s);
  at.put('great-hearth', STONE, 0, 0, 0, { size: [15, 10.5, 3.6], shade: 1.15 }).put('fire-logs', WOOD, 0, 0.3, 1.7, { size: [7, 1.9, 2.1], shade: 0.8 }).put('flames', 'glow', 0, 1.5, 1.9, { size: [6.6, 2.9, 1.6] }).put('flames', 'glow', 0.5, 1.3, 1.4, { size: [5.6, 3.1, 1.3], turn: Math.PI, shade: 0.8 }).put('spit', IRON, 0, 0, 2.6, { shade: 1.2 });
  out(2.1, 3, 1.3); out(4.4, 2.6, strength);
}

function kitchens(r: Rooms) {
  const floor = KITCHEN, [x0, x1] = [66, 148.3], [z0, z1] = [166, 204], mid = (z0 + z1) / 2;
  const walls = seamless(1.05), roof = seamless(1);
  r.room({ id: 'kitchen', part: 'kitchen', spot: [143, 190, Q], name: 'The kitchens', x: [x0, x1], z: [z0, z1], y: [floor, floor + 11], vault: { rise: 8, along: 'x' }, floor: worn(3, 0.86), walls, ceiling: roof });
  r.room({ id: 'servants-hall', part: 'kitchen', spot: [90, 162, Math.PI], name: 'The servants’ hall', x: [72, 104], z: [128, 165], y: [floor, floor + 12], floor: worn(3, 0.86), walls: plaster(0.86), ceiling: roof });
  r.room({ id: 'larder', part: 'kitchen', name: 'The larder', x: [110, 134], z: [140, 165], y: [floor, floor + 10], floor: worn(3, 0.8), walls, ceiling: roof });
  r.door({ at: [88, 165.5], turn: 0, w: 6, h: 8.6, y: floor, mat: STONE, shade: 0.9 }); r.door({ at: [122, 165.5], turn: 0, w: 5, h: 8, y: floor, mat: STONE, shade: 0.9 });

  const b = r.on('kitchen'), front = b.from(0, 0, z1, TO.front), back = b.from(0, 0, z0, TO.back), east = b.from(x1, 0, 0, TO.east);
  hearth(r, 'kitchen', x0, mid, TO.west, floor, 5); hearth(r, 'kitchen', 104, z1, TO.front, floor); hearth(r, 'kitchen', 82, z1, TO.front, floor, 3.6);
  for (const x of [-93, -115]) front.put('pot-rail', IRON, x, 5.6, 0, { size: [4.4], shade: 1.3 });
  // Two long rows of tables down the middle.
  for (const [x, z] of [[92, 180.6], [104.5, 180.6], [117, 180.6], [92, 189.6], [104.5, 189.6], [117, 189.6]] as const) b.put('trestle-table', WOOD, x, 0, z, { size: [10.5, 2.75, 3.8], shade: 1.2 });
  const on = (part: string, mat: Mat, x: number, z: number, size?: readonly [number?, number?, number?], shade = 1, turn = 0) => b.put(part, mat, x, 2.75, z, { size, shade, turn });
  for (const [x, z, t] of [[88.6, 181, 0], [89.9, 180, 0.5], [89.4, 181.6, 1.2], [102, 190, 0.2], [103.2, 189, 0.9], [101, 188.9, 2]] as const) on('loaf', CLAY, x, z, undefined, 1, t);
  for (const [x, z] of [[93.6, 180.8], [107, 181.2], [115.4, 190.1], [119.4, 180.2]] as const) on('bowl', MARBLE, x, z, [1.5, 0.6, 1.5], 0.9);
  for (const [x, z] of [[95.6, 179.8], [108.2, 190.4], [113.2, 180]] as const) on('crock', CLAY, x, z);
  for (const [x, z, t] of [[105, 180.4, 0.3], [118, 189.4, 1.9], [92.6, 189.4, 0.8]] as const) on('fish', SILVER, x, z, undefined, 1.05, t);
  for (const [x, z] of [[100.8, 180.2], [115.6, 180.8], [94.8, 190.6]] as const) on('plate', SILVER, x, z);
  for (const x of [89, 97, 105, 113, 121]) b.put('hung-herbs', `leaf|${x % 4 === 1 ? Biome.Steppe : Biome.Forest}`, x, 9, 185, { size: [1.1, 2.4, 1.1], shade: 0.9 });
  // Barrels, a dresser and crocks along the walls, and a stone trough for washing up.
  for (const x of [-139, -135.6, -132.4, -129]) front.put('barrel', WOOD, x, 0, 1.6, { shade: 1 + 0.05 * (x % 3) });
  back.put('dresser', WOOD, 100, 0, 0, { shade: 1 }).put('dresser', WOOD, 108, 0, 0, { shade: 1.05 }); for (const x of [98.6, 99.8, 101.2, 106.6, 108, 109.4]) for (const y of [3.1, 4.5]) back.put('plate', SILVER, x, y, 0.7); for (const x of [98.4, 100.4, 107.2, 109.6]) back.put('crock', CLAY, x, 5.9, 0.6, { size: [0.7, 0.9, 0.7] });
  back.put('wash-trough', STONE, 138, 0, 0, { shade: 1.5 }); back.put('pot-rail', IRON, 138, 5.4, 0, { shade: 1.2 }); east.put('kettle', IRON, 180, 0, 1, { size: [1.5, 1.4, 1.2] });
  for (const [x, z] of [[74, 200.6], [74, 169.4], [77.4, 169]] as const) b.put('basket-of', CLAY, x, 0, z, { turn: x });
  hung(r, b, 98, 185, floor, 18.4, 10.4, 3.4, 0.9); hung(r, b, 118, 185, floor, 18.4, 10.4, 3.4, 0.9); hung(r, b, 138, 185, floor, 18.4, 10.4, 3, 0.9);

  const h = r.on('servants-hall'); // where those eat who serve
  for (const x of [80.5, 95.5]) { for (const z of [139, 150.5]) { h.put('trestle-table', WOOD, x, 0, z, { size: [10.5, 2.55, 3.2], turn: Q, shade: 1.1 }); for (const s of [-1, 1]) h.put('long-bench', WOOD, x + s * 2.6, 0, z, { size: [9], turn: Q }); } }
  for (const [x, z] of [[80, 136], [81, 141.6], [80.2, 148], [95, 135.8], [96, 147.6], [95.2, 153]] as const) h.put('mug', SILVER, x, 2.55, z).put('plate', SILVER, x + 0.9, 2.55, z + 1.2).put('loaf', CLAY, x + 0.2, 2.55, z + 2.4, { turn: x });
  hung(r, h, 88, 145, floor, 12, 7, 3.2, 0.8); h.from(72, 0, 146, TO.west).put('pegs', WOOD, 0, 5.4, 0).put('hung-cloth', 'sail|navy', 0.5, 1.9, 0.1, { shade: 0.5 });

  const l = r.on('larder'), shelf = l.from(134, 0, 0, TO.east), far = l.from(0, 0, 140, TO.back);
  for (const z of [145, 151.5]) { shelf.put('shelves', WOOD, z, 0, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i * 5 + j * 3 + z * 2) % 4) shelf.put(j % 3 === 1 ? 'loaf' : 'crock', (i + j) % 3 ? CLAY : MARBLE, z - 1.75 + j * 1.17, 0.2 + i * 1.5, 0.55, { size: j % 3 === 1 ? undefined : [0.85, 1, 0.85], shade: 0.85 }); }
  for (const [i, x] of [113, 116.4, 119.8, 123.2].entries()) { far.put('cask-rack', WOOD, x, 0, 1.6, { shade: 0.9 }); for (const y of [0.5, 3.2]) if ((i + y) % 3) far.put('cask-lying', WOOD, x, y, 1.7, { size: y > 1 ? [2.2, 2.2] : undefined, shade: 1.1 }); }
  for (const [x, z] of [[112, 161], [112, 157.4], [115.4, 161.8], [112, 150]] as const) l.put('barrel', WOOD, x, 0, z, { shade: 0.95 });
  for (const [x, z] of [[131, 161.6], [131, 158]] as const) l.put('crate', WOOD, x, 0, z); l.put('basket-of', CLAY, 127, 0, 162.4);
  for (const x of [114, 118, 126, 130]) l.put('hung-herbs', `leaf|${Biome.Forest}`, x, 7.6, 149, { size: [1, 2.2, 1], shade: 0.8 });
  hung(r, l, 122, 152, floor, 10, 6.6, 1.8, 0.6);
}

function corridors(r: Rooms) {
  const walls = seamless(0.92), ceiling = seamless(0.84);
  r.room({ id: 'long-corridor', part: 'long', name: 'A corridor of the Stone', x: [174.5, 360], z: [172, 186], y: [GUESTS, GUESTS + 14], floor: worn(4), walls, ceiling });
  r.room({ id: 'guest-corridor', part: 'guest-way', spot: [366, 187, Math.PI], name: 'The guests’ corridor', x: [361, 371], z: [96, 190], y: [GUESTS, GUESTS + 14], floor: worn(4), walls, ceiling });
  r.door({ at: [360.5, 179], turn: -Q, w: 8, h: 11, y: GUESTS, mat: STONE, shade: 0.9 });
  const b = r.on('long-corridor'), back = b.from(0, 0, 172, TO.back), front = b.from(0, 0, 186, TO.front), DYES: Mat[] = ['sail|green', 'sail|red', 'sail|navy'];
  for (let i = 0; i < 6; i++) { const x = 192 + i * 29; stand(r, b, x, 184.2, GUESTS, 1.7); if (i < 5) { tapestry(back, x + 14.5, 2.4, DYES[i % 3], i % 2 ? GOLD : LINEN, 10, 10); b.put('rug', DYES[(i + 1) % 3], x + 14.5, 0, 179, { size: [8, undefined, 6.4], shade: 0.7 }); } }
  for (const [x, what, mat] of [[206, 'jar', 'sail|blue'], [264, 'wolf', SILVER], [322, 'jar', MARBLE]] as const) front.from(-x, 0, 1.4).put('pedestal', MARBLE, 0, 0, 0).put(what, mat, 0, 3.6, 0, what === 'jar' ? { size: [1, 1.4, 1] } : {});
  for (const x of [235, 293]) front.put('gilt-chest', WOOD, -x, 0, 1.3, { shade: 1.1 });
  const g = r.on('guest-corridor'), west = g.from(361, 0, 0, TO.west);
  for (const z of [104, 125, 156]) { stand(r, g, 362.6, z, GUESTS, 1.7); }
  for (const z of [114.5, 140.5]) tapestry(west, -z, 2.4, z > 120 ? 'sail|red' : 'sail|blue', GOLD, 10, 10);
  g.put('rug', 'sail|red', 366, 0, 124, { size: [30, undefined, 5.4], turn: Q, shade: 0.7 });
}

/** A door from the corridor, and windows to the north. */
function guestRoom(r: Rooms, id: string, name: string, z: readonly [number, number], door: number, walls: Parameters<Rooms['room']>[0]['walls'], look: number) {
  r.room({ id, part: 'guests', spot: [375, door, look], name, x: [372, 414], z, y: [GUESTS, GUESTS + 14], floor: { mat: WOOD, lay: 'boards', shade: 0.9 }, walls, ceiling: plaster(0.84) });
  r.door({ at: [371.5, door], turn: -Q, w: 4.6, h: 8.6, y: GUESTS, mat: STONE, shade: 0.9, trim: OLD });
  for (const w of LIGHTS) if (w > z[0] && w < z[1]) { r.window({ at: [416, w], turn: -Q, w: 3.4, h: 10.4, y: GUESTS + 2.6, out: 8.1, mat: MARBLE, panes: [2, 4] }); }
}

function carved(r: Rooms) {
  guestRoom(r, 'carved-room', 'A bedroom full of carved beasts', [96, 122], 109, plaster(0.9), -Q);
  const b = r.on('carved-room'), south = b.from(0, 0, 122, TO.front), north = b.from(0, 0, 96, TO.back);
  /** Animals in relief, in the same wood as what they are on. */
  const relief = (at: typeof b, what: 'leopard' | 'wolf' | 'stag', x: number, y: number, z: number, big: number, turn = 0, shade = 1.25) => at.put(what, WOOD, x, y, z, { size: [big, undefined, 0.5], turn, shade });
  const bed = north.from(398, 0, 0.4);
  bed.put('great-bed', WOOD, 0, 0, 0, { shade: 0.85 }).put('great-bedding', LINEN, 0, 1.1, 0.3);
  relief(bed, 'leopard', -2.4, 3.4, 0.55, 2.8); relief(bed, 'leopard', 2.4, 3.4, 0.55, 2.8, Math.PI); relief(bed, 'stag', 0, 4.9, 0.55, 2); for (const x of [-4.2, 4.2]) bed.put('wolf-eyes', 'sail|red', x * 0.9, 4.45, 0.9);
  for (const x of [-5.2, 5.2]) for (const y of [2.6, 6.6]) for (const z of [0.4, 8.4]) bed.put('leopard', WOOD, x, y, z, { size: [1.3, 0.9, 0.8], turn: (x + y + z) % 3, shade: 1.1 });
  const w = south.from(-384, 0, 0);
  w.put('gilt-wardrobe', WOOD, 0, 0, 0, { size: [8, 11, 2.8], shade: 0.8 });
  for (const [x, y, k] of [[-1.9, 1.7, 'leopard'], [1.9, 1.7, 'wolf'], [-1.9, 4.5, 'stag'], [1.9, 4.5, 'leopard'], [-1.9, 7.6, 'wolf'], [1.9, 7.6, 'stag']] as const) relief(w, k, x, y, 2.75, 2.4, x > 0 ? Math.PI : 0);
  south.put('marble-mantel', MARBLE, -400, 0, 0, { size: [11, 11.6, 3.2] }).put('fire-logs', WOOD, -400, 0.1, 1.1, { shade: 0.5 });
  for (const s of [-1, 1]) south.put('candlestick', GOLD, -400 + s * 4.2, 6.96, 1.9, { size: [0.7, 1.4, 0.7] }).put('candle-flame', 'glow', -400 + s * 4.2, 8.36, 1.9); r.light(400, GUESTS + 9, 118.6, 1.6);
  b.put('padded-bench', WOOD, 400, 0, 114.4, { shade: 0.9 }).put('bench-pad', 'sail|red', 400, 0, 114.4, { shade: 0.85 });
  b.put('rug', 'sail|green', 393, 0, 110, { size: [12, undefined, 8], shade: 0.7 });
  b.put('chest', WOOD, 410, 0, 109, { turn: Q }).put('round-table', WOOD, 377.6, 0, 99.6, { shade: 0.9 }).put('pitcher-and-basin', MARBLE, 377.6, 2.5, 99.6).put('candlestick', GOLD, 378.8, 2.5, 100.2).put('candle-flame', 'glow', 378.8, 3.45, 100.2); r.light(378.8, GUESTS + 4, 100.2, 1.2);
  b.put('chair', WOOD, 381.4, 0, 101, { turn: Q + 0.4, size: [1.9, 4, 1.8], shade: 0.85 });
}

/** Where the table stands that they play at, and the chairs round it: the last is Mat's. */
export const CARDS = { x: 392, z: 139, r: 4.1, seats: [0.15, 1.15, 2.2, 3.2, 4.2, 5.25] } as const;
function cards(r: Rooms) {
  const panels = { mat: WOOD, lay: 'boards', across: true, size: 1.1, shade: 0.72 } as const;
  guestRoom(r, 'card-room', 'A sitting room with dark panels', [123, 157], 140, panels, -Q);
  const b = r.on('card-room'), south = b.from(0, 0, 157, TO.front), north = b.from(0, 0, 123, TO.back), { x, z } = CARDS;
  b.put('rug-great', 'sail|red', x, 0, z, { size: [20, undefined, 15], shade: 0.75 }).put('rug-scrolls', GOLD, x, 0, z, { size: [20, undefined, 15], shade: 0.9 });
  b.put('round-table', WOOD, x, 0, z, { size: [4.86, 2.55, 4.86], shade: 0.9 });
  for (const t of CARDS.seats) b.put('gilt-chair', WOOD, x + CARDS.r * Math.sin(t), 0, z - CARDS.r * Math.cos(t), { turn: t, shade: 0.8, size: [2.5, 4.9, 2.4] });
  CARDS.seats.forEach((t, i) => { b.put('cards-laid', MARBLE, x + 1.75 * Math.sin(t), 2.55, z - 1.75 * Math.cos(t), { turn: t, when: 'stone-card-game' }).put('coins', i % 2 ? SILVER : GOLD, x + 1.9 * Math.sin(t + 0.32), 2.55, z - 1.9 * Math.cos(t + 0.32), { turn: i, when: 'stone-card-game' }).put('goblet', SILVER, x + 1.95 * Math.sin(t - 0.33), 2.55, z - 1.95 * Math.cos(t - 0.33), { when: 'stone-card-game' }); });
  b.put('coins', SILVER, x, 2.55, z, { size: [1.3, 0.34, 1.1], when: 'stone-card-game' }).put('coins', GOLD, x + 0.3, 2.55, z + 0.2, { size: [0.9, 0.4, 0.8], turn: 2, when: 'stone-card-game' });
  south.put('marble-mantel', MARBLE, -381, 0, 0, { size: [11, 11.6, 3.2] }).put('fire-logs', WOOD, -381, 0.1, 1.1, { shade: 0.5 });
  north.put('dresser', WOOD, 380, 0, 0, { shade: 0.8 }).put('goblet', SILVER, 378.6, 3.1, 0.8).put('goblet', SILVER, 379.4, 3.1, 0.9).put('pitcher-and-basin', SILVER, 381.4, 3.1, 0.8).put('plate', SILVER, 379, 4.5, 0.5).put('plate', SILVER, 380.6, 4.5, 0.5).put('plate', SILVER, 379.8, 5.9, 0.5);
  north.put('wall-mirror', GILT, 402, 3.6, 0).put('mirror-glass', SILVER, 402, 3.95, 0); b.put('gilt-chest', WOOD, 410.6, 0, 126.8, { turn: Q });
  for (const [u, v] of [[375, 126.6], [411, 154], [411, 134.6], [375, 153]] as const) stand(r, b, u, v, GUESTS, 1.7);
  hung(r, b, x, z, GUESTS, 14, 9.4, 3.6, 0.8);
}

function gilded(r: Rooms) {
  guestRoom(r, 'gilded-room', 'A bedroom full of gilding', [158, 190], 174, { mat: 'sail|red', shade: 0.72, size: 3 }, -Q);
  r.door({ at: [404, 157.5], turn: 0, w: 4.4, h: 8.6, y: GUESTS, mat: MARBLE, trim: GILT });
  const b = r.on('gilded-room'), south = b.from(0, 0, 190, TO.front), bed = south.from(-396, 0, 0.4);
  bed.put('great-bed', GILT, 0, 0, 0).put('great-bedding', LINEN, 0, 1.1, 0.3).put('bed-curtains', 'sail|green', 0, 1.9, 0, { size: [undefined, 8.4], shade: 0.9 });
  const carpet = { size: [20, undefined, 13] as const }; b.put('rug-great', 'sail|blue', 394, 0, 172, { ...carpet, shade: 0.7 }).put('rug-scrolls', GOLD, 394, 0, 172, carpet).put('rug-scrolls-b', 'sail|red', 394, 0, 172, carpet);
  south.put('gilt-wardrobe', GILT, -380, 0, 0, { shade: 0.9 }); b.from(414, 0, 0, TO.east).put('gilt-chest', WOOD, 161.6, 0, 1.4, { shade: 1.1 });
  const north = b.from(0, 0, 158, TO.back); north.put('marble-mantel', MARBLE, 386, 0, 0, { size: [11, 11.6, 3.2] }).put('fire-logs', WOOD, 386, 0.1, 1.1, { shade: 0.5 }); for (const s of [-1, 1]) north.put('leopard', GOLD, 386 + s * 2.9, 6.96, 1.9, { turn: s > 0 ? Math.PI : 0 });
  for (const w of LIGHTS) if (w > 158) b.from(414, 0, w, TO.east).put('silk-curtains', 'sail|green', 0, 1, 0, { size: [6.2, 12.6], shade: 1.1 }).put('curtain-eagles', GOLD, 0, 1, 0, { size: [6.2, 12.6] });
  for (const [x, z, t] of [[406, 168, 2.6], [380, 168, 0.9]] as const) b.put('gilt-chair', GILT, x, 0, z, { turn: t });
  b.put('round-table', GILT, 409, 0, 171, { size: [3, 2.5, 3] }).put('pitcher-and-basin', SILVER, 409, 2.5, 171);
  for (const [u, v] of [[375, 161], [375, 187], [411, 187]] as const) stand(r, b, u, v, GUESTS, 1.9);
  hung(r, b, 394, 172, GUESTS, 14, 9, 3, 0.8);
}
