// The rooms of the Tarasin Palace, in the frame of its recipe in palaces.ts, with the front towards +z.
//
// From the books: what each room holds and how it is painted, as `says` tells below. No plan is given, so where a room lies is ours, but for
// this much: the entry hall is behind the great doors, a sweeping stair goes up from there, the good rooms at the front look down on the
// square from high up, and the kennels are at the very top.
import { Biome } from '../../contracts';
import { type Mat } from '../../layers/settlements/kits';
import { at } from '../../story/when';
import type { Raise } from '../format';
import { bookWall, candle, fire, GILT, hung, IRON, LINEN, Q, runner, shut, stand, tapestry, TO } from '../furniture/setting';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { SKY } from './palace-parts';
import { BLUE, GREEN, PLASTER, TEAL, TILE } from './stuffs';

const book = (b: string, ...ch: number[]) => ch.map((c) => ({ book: b, ch: c }));
/** Mat Cauthon moves in, and is gone again. The Seanchan hold the palace. Suroth's gift stands on the queen's mantel. Maps fill the dancing floor. */
const MAT = at('ACoS', 28), GONE = at('ACoS', 40), HELD = at('TPoD', 7), CLOCK = at('WH', 28), MAPS = at('KoD', 'prologue');

const YELLOW: Mat = `roof|${Biome.Beach}`, PALE_BLUE: Mat = 'sail|sky', PALE_GREEN: Mat = 'sail|pale', GOLD: Mat = 'sail|gold', RED: Mat = 'sail|red', NAVY: Mat = 'sail|navy', LEAF: Mat = `leaf|${Biome.Forest}`, FRUIT: Mat = `wood|${Biome.Desert}`, SILVER: Mat = `metal|${Biome.Ice}`;
/** Floors: of the steps behind the doors, of the landing, of the top floor, and under the roof. */
const DOOR = 12, MID = 31, HIGH = 47, LOFT = 55;
/** How the third-floor windows of the long wing lie: eleven bays. */
export const bay = (i: number) => -126 + ((i + 0.5) / 11 - 0.5) * 148;
/** Which of them have windows in threes, and not the columned walk. */
export const THREES = [1, 2, 3, 4, 6, 8, 9, 10] as const;
/** The dancing floor, which reaches back out of the long wing, and its windows. */
export const DANCING = { x: [-172, -80] as Span, z: [61, 153] as Span, back: [-138, -116, -94], side: 82 } as const;
/** The little door in the right one of the great doors. */
export const WICKET = { x: 3.7, w: 4.4, h: 8.7 } as const;

const paint = (mat: Mat, shade = 1, size = 4): Finish => ({ mat, shade, size }), white = paint(PLASTER, 0.97), tiles = (mats: readonly Mat[], size = 2, shade = 0.95): Finish => ({ mat: mats[0], lay: 'tiles', mats, size, shade }), diamonds = (mats: readonly Mat[], size = 2.4, shade = 0.95): Finish => ({ mat: mats[0], lay: 'diamonds', mats, size, shade });
const way = (r: Rooms, x: number, z: number, turn: number, y: number, w: number, h: number, arch = w / 2) => r.door({ at: [x, z], turn, w, h, y, mat: PLASTER, ...(arch ? { arch } : {}) });
/** Three pointed windows over `sill`, as the part `triple` has them when it is `w` wide and `h` high. */
function threes(r: Rooms, x: number, z: number, turn: number, sill: number, out: number, w = 11, h = 10.7) {
  const k = w / 13, j = h / 12.6, c = Math.cos(turn), s = Math.sin(turn);
  for (const [u, high] of [[-4, 9], [0, 10.6], [4, 9]]) r.window({ at: [x + u * k * c, z + u * k * s], turn, w: 2.8 * k, h: high * j, y: sill + 0.5 * j, arch: 1.35 * k, out, mat: PLASTER, panes: [2, 4] });
}
/** A tall gilded chair, carved like bamboo. */
const seat = (b: Raise, x: number, z: number, turn: number, y = 0) => b.put('bamboo-chair', GILT, x, y, z, { turn, shade: 1.15 });
const table = (b: Raise, x: number, z: number, w = 3, mat: Mat = GILT) => b.put('common:round-table', mat, x, 0, z, { size: [w, 2.5, w], shade: 1.05 });
const mirror = (b: Raise, x: number, z: number, turn: number, y = 3.6, w = 3.4, h = 4.6) => { const o = b.from(x, 0, z, turn); o.put('box', SILVER, 0, y + 0.3, 0.06, { size: [w - 0.5, h - 0.6, 0.06], shade: 1.25 }).put('picture-frame', GILT, 0, y, 0, { size: [w, h, 0.25], shade: 1.1 }); };
const wardrobe = (b: Raise, x: number, z: number, turn: number, mat: Mat) => { const o = b.from(x, 0, z, turn); o.put('box', mat, 0, 0, 1.15, { size: [5.2, 8, 2.3], shade: 0.95 }).put('box', GILT, 0, 8, 1.2, { size: [5.7, 0.35, 2.6], shade: 1.1 }).put('box', GILT, 0, 0, 1.2, { size: [5.5, 0.4, 2.5], shade: 1.05 }); for (const s of [-1, 1]) { o.put('dark-panel', GILT, s * 1.3, 0.8, 2.3, { size: [2.1, 6.6, 0.1], shade: 1 }).put('box', mat, s * 1.3, 1.2, 2.4, { size: [1.6, 5.8, 0.08], shade: 1.15 }); } };
/** The queen's bed, or a great guest's. */
const bed = (b: Raise, x: number, z: number, turn: number, post: Mat, cover: Mat, shade = 1) => b.from(x, 0, z, turn).put('flower-bed', post, 0, 0, 4.9, { shade }).put('great-bedding', LINEN, 0, 1.7, 4.9).put('great-coverlet', cover, 0, 1.75, 5.6);
const basin = (b: Raise, x: number, z: number, turn: number, mat: Mat) => b.from(x, 0, z, turn).put('washstand', GILT, 0, 0, 0.1, { shade: 1 }).put('pitcher-and-basin', mat, 0, 2.56, 0.85, { shade: 1.05 });
/** Things on a wall of a corridor: a niche's worth of porcelain on a stand. */
const vase = (b: Raise, x: number, z: number, turn: number, mat: Mat, flowers = false) => { const o = b.from(x, 0, z, turn); o.put('plinth', PLASTER, 0, 0, 0.9).put('tall-vase', mat, 0, 3.4, 0.9, { shade: 1.05 }); if (flowers) o.put('cut-roses', RED, 0, 4.3, 0.9); };

// ---------- The entry hall and the stair ----------
const MIDST = 139, RING = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);
const ring = (sides: number, r: number, cx: number, cz: number) => { const far = r / Math.cos(Math.PI / sides); return Array.from({ length: sides }, (_, i): [number, number] => { const a = ((i + 0.5) / sides) * Math.PI * 2; return [cx + far * Math.sin(a), cz + far * Math.cos(a)]; }); };
function hall(r: Rooms) {
  r.room({ id: 'porch', name: 'Behind the great doors', part: 'hall', x: [-9.6, 9.6], z: [175.7, 188.2], y: [DOOR, 42], floor: diamonds([TILE, BLUE], 2.6), walls: white, ceiling: paint(PALE_BLUE, 1.05) });
  r.room({ id: 'hall', name: 'The entry hall', part: 'hall', spot: [0, 166, Math.PI], plan: ring(16, SKY.half, 0, MIDST), y: [DOOR, 85], vault: { rise: SKY.rise }, floor: diamonds([TILE, BLUE], 3.4), walls: paint(PLASTER, 0.97, 5), ceiling: paint(PALE_BLUE, 1.05, 5) });
  r.door({ at: [WICKET.x, 188.6], turn: 0, w: WICKET.w, h: WICKET.h, y: DOOR, out: 1.05, mat: 'metal', shade: 0.9, leaf: { part: 'door-leaf', mat: 'metal', shade: 1.15, out: 0.3, size: [4.2, 8.6] } });
  way(r, 0, 175.35, 0, DOOR, 11, 24);
  const p = r.on('porch'); p.from(0, 0, 188.2, TO.front).put('great-leaves', 'metal', 0, 0, 0, { shade: 0.95 }); for (const s of [-1, 1]) stand(r, p, s * 9.5, 180, s > 0 ? TO.east : TO.west, DOOR, 1.6);
  const h = r.on('hall').from(0, 0, MIDST);
  for (const y of [14, 26, 38, 50, 62]) for (const [i, a] of RING.entries()) {
    const o = h.from(-SKY.half * Math.sin(a), 0, SKY.half * Math.cos(a), a + Math.PI); // its back to the wall
    o.put('gallery-walk-side', PLASTER, 0, y, 0, { shade: 1 });
    if (i % 2) o.put('door', 'wood', 0, y + 1, 0, { size: [4.2, 8], shade: 1.05 });
    if (i % 4 === 2) r.light(0 + (SKY.half - 3) * -Math.sin(a), DOOR + y + 7, MIDST + (SKY.half - 3) * Math.cos(a), 1.6);
    if (i % 4 === 2) o.put('hanging-lamp', IRON, 0, y - 4.4, 3, { size: [undefined, 3], shade: 1.2 }).put('lamp-glass', 'glow', 0, y - 3.95, 3);
  }
  h.put('sky-clouds', PLASTER, 0, 73, 0, { shade: 1.05 }).put('sky-sun', GILT, 0, 73, 0, { shade: 1.35 });
  for (const a of [1, 3, 5, 7, 9, 11, 13, 15].map((i) => RING[i])) { const X = 31.5 * -Math.sin(a), Z = 31.5 * Math.cos(a); h.put('orange-tub', BLUE, X, 0, Z, { shade: 1.2 }).put('orange-leaves', LEAF, X, 0, Z, { turn: a, shade: 1.05 }).put('orange-fruit', FRUIT, X, 0, Z, { turn: a, shade: 1.25 }); }
  for (const i of [2, 6, 10, 14]) for (const s of [-1, 1]) { const a = RING[i] + s * 0.12; stand(r, r.on('hall'), -35.4 * Math.sin(a), MIDST + 35.4 * Math.cos(a), a + Math.PI, DOOR, 2.4); }
  // Across from the way to the dancing floor is another, whose doors are shut.
  const e = r.on('hall').from(SKY.half, 0, MIDST, TO.east); for (const s of [-1, 1]) e.put('door', 'wood', s * 1.95, 0, 0, { size: [3.9, 10], shade: 1.1 });

  for (const X of [-8.4, 8.4]) r.who('hall', 'ebou-dar/palace-guard', 'guard', X, 169, Math.PI);
  r.goes('hall', 'ebou-dar/palace-maid', 'walk', [[24, 128, 4], [12, 120], [3.4, 112], [3.4, 92], [3.4, 56], [-4.6, 47], [-4.6, 30, 8]]);
  r.goes('hall', 'ebou-dar/palace-waiter', 'carry', [[-22, 152, 5], [-27, 139], [-58, 139], [-88, 139, 7]]);
  r.who('hall', 'ebou-dar/palace-maid', 'talk', 20, 158, 1.2); r.who('hall', 'ebou-dar/palace-man', 'listen', 17, 159.2, -1.95);

  r.room({ id: 'stairs', name: 'The stair with the painted risers', part: 'stairs', spot: [0, 97, Math.PI], x: [-19, 19], z: [34, 102.4], y: [DOOR, 61], floor: diamonds([PLASTER, TILE, YELLOW], 2.6), walls: paint(YELLOW, 1.4, 5), ceiling: paint(PALE_BLUE, 1.05, 5) });
  way(r, 0, 102.7, 0, DOOR, 12, 17);
  const s = r.on('stairs'), up = (x: Span, z: Span, y: Span, dir: '-z' | '+z', rails: readonly [boolean, boolean], thick?: number) => {
    r.climb({ x, z, y, up: dir, mat: PLASTER, shade: 1.03, rails, ...(thick && { thick }) });
    const n = Math.round((y[1] - y[0]) / 0.66), run = (z[1] - z[0]) / n, rise = (y[1] - y[0]) / n, w = x[1] - x[0] - (rails[0] ? 0.8 : 0) - (rails[1] ? 0.8 : 0), mid = (x[0] + x[1] + (rails[0] ? 0.8 : 0) - (rails[1] ? 0.8 : 0)) / 2;
    for (let i = 0; i < n; i++) s.put('box', i % 2 ? TILE : YELLOW, mid, y[0] - DOOR + i * rise + 0.03, dir === '-z' ? z[1] - i * run + 0.02 : z[0] + i * run - 0.02, { size: [w, rise - 0.1, 0.05], shade: 1.2 });
  };
  up([-7, 7], [60, 90], [DOOR, MID], '-z', [true, true]);
  for (const k of [-1, 1]) up(k > 0 ? [9, 19] : [-19, -9], [60, 84], [MID, HIGH], '+z', k > 0 ? [true, false] : [false, true], 1.4);
  for (const [z, y] of [[[34, 60], MID], [[84, 102.4], HIGH]] as const) r.climb({ x: [-19, 19], z, y: [y, y], up: '+z', mat: PLASTER, shade: 1.02, smooth: true, thick: 1.5 });
  for (const k of [-1, 1]) s.put('common:balustrade', PLASTER, k * 8, MID - DOOR, 60.3, { size: [2], shade: 1 });
  for (const x of [-6, 0, 6]) s.put('common:balustrade', PLASTER, x, HIGH - DOOR, 84.3, { shade: 1 });
  const landing = s.from(0, MID - DOOR, 0), top = s.from(0, HIGH - DOOR, 0);
  tapestry(s, -18.9, 47, TO.west, 'sail|blue', GOLD, 9, 12, MID - DOOR + 3); tapestry(s, 18.9, 47, TO.east, 'sail|green', LINEN, 9, 12, MID - DOOR + 3);
  for (const x of [-15, 15]) { vase(landing, x, 34, TO.back, YELLOW, true); for (const [z, y] of [[95, DOOR], [66, DOOR]] as const) stand(r, s, x > 0 ? 18.9 : -18.9, z, x > 0 ? TO.east : TO.west, y, 1.8); }
  for (const x of [-10, 10]) stand(r, landing, x, 34, TO.back, MID, 2); for (const x of [-12, 12]) stand(r, top, x, 102.3, TO.front, HIGH, 1.8);
  shut(top, 18.9, 96, TO.east); shut(landing, 18.9, 38, TO.east);
  for (const z of [57, 82]) for (const k of [-1, 1]) r.window({ at: [k * 19.5, z], turn: k > 0 ? -Q : Q, w: 4.2, h: 9, y: 18.3, arch: 2, out: 0.8, mat: PLASTER, panes: [2, 4] });
  for (const z of [57, 82]) for (const k of [-1, 1]) r.window({ at: [k * 19.5, z], turn: k > 0 ? -Q : Q, w: 4.2, h: 9, y: 49.3, arch: 2, out: 0.8, mat: PLASTER, panes: [2, 4] });
}

// ---------- Where the corridors meet, and the yellow room ----------
function meeting(r: Rooms) {
  const cx = -6, cz = 20, R = 11, out = (deg: number, k: number, side: number): [number, number] => { const a = (deg * Math.PI) / 180; return [cx + k * Math.sin(a) + side * Math.cos(a), cz + k * Math.cos(a) - side * Math.sin(a)]; };
  /** A corridor's corners, from the round room to the wall where x or z has a value. */
  const spoke = (deg: number, end: ['x' | 'z', number]): [number, number][] => { const a = (deg * Math.PI) / 180, far = (side: number) => { const [x, z] = out(deg, 0, side); return end[0] === 'x' ? (end[1] - x) / Math.sin(a) : (end[1] - z) / Math.cos(a); }; return [out(deg, R + 0.6, -3), out(deg, far(-3), -3), out(deg, far(3), 3), out(deg, R + 0.6, 3)]; };
  const open = (deg: number) => { const [x, z] = out(deg, R + 0.3, 0); way(r, x, z, (-deg * Math.PI) / 180, MID, 5.4, 10); };
  r.room({ id: 'meeting', name: 'Where five corridors meet', part: 'public', spot: [-6, 27, Math.PI], plan: ring(10, R, cx, cz), y: [MID, 46], floor: tiles([TEAL, PLASTER, YELLOW, PLASTER, TILE], 0.9), walls: paint(TILE, 1.75), ceiling: paint(PALE_GREEN, 1) });
  way(r, cx, 33, 0, MID, 6, 11);
  const both = { part: 'public', y: [MID, 44] as Span };
  r.room({ id: 'east-spoke', name: 'A corridor with green walls', ...both, plan: spoke(72, ['x', 19]), floor: diamonds([PLASTER, BLUE], 2), walls: paint(PALE_GREEN, 0.95), ceiling: paint(YELLOW, 1.4) }); open(72);
  r.room({ id: 'queens-way', name: 'The way to the yellow room', ...both, plan: spoke(144, ['z', -3.2]), floor: diamonds([TILE, PLASTER, TEAL], 2), walls: paint(PALE_BLUE, 1.05), ceiling: paint(PLASTER, 0.97) }); open(144);
  r.room({ id: 'west-spoke', name: 'A corridor with blue walls', ...both, plan: spoke(216, ['x', -19]), floor: diamonds([YELLOW, GREEN], 2), walls: paint(TEAL, 1.35), ceiling: paint(TILE, 1.75) }); open(216);
  const b = r.on('meeting'); hung(r, b, cx, cz, MID, 15, 4.6, 3.4);
  const side = (deg: number): [number, number, number] => { const [x, z] = out(deg, R, 0); return [x, z, Math.PI - (deg * Math.PI) / 180]; };
  shut(b, ...side(288)); vase(b, ...side(108), YELLOW); vase(b, ...side(252), 'sail|blue', true); vase(b, ...side(36), TEAL); vase(b, ...side(324), YELLOW, true);
  const e = r.on('east-spoke'), eastZ = cz + 25 / Math.tan((72 * Math.PI) / 180); shut(e, 19, eastZ, TO.east); hung(r, e, 11, cz + 17 / Math.tan((72 * Math.PI) / 180), MID, 13, 3, 1.8);
  const w = r.on('west-spoke'); shut(w, -19, cz - 13 / Math.tan((36 * Math.PI) / 180), TO.west); hung(r, w, -15, 7.6, MID, 13, 3, 1.5);
  const q = r.on('queens-way'); hung(r, q, 6, 3.4, MID, 13, 3, 1.8);

  r.room({ id: 'yellow-room', name: 'Where the queen receives', part: 'public', spot: [9, -8, 2.5], x: [-19, 19], z: [-32.4, -3.8], y: [MID, 46], floor: tiles([PLASTER, TEAL, PLASTER, YELLOW], 1.7), walls: paint(YELLOW, 1.4), ceiling: paint(PALE_BLUE, 1.05) });
  way(r, 10.8, -3.5, 0, MID, 5.4, 10);
  const y = r.on('yellow-room');
  fire(r, y, 'great-hearth', -2, -32.4, TO.back, MID, 3.2, [15, 11, 3.6], PLASTER, 1.05); y.from(-2, 0, -32.4).put('sea-lintel', PLASTER, 0, 6.4, 3.2, { size: [14.4, 2.7, 1], shade: 1.1 });
  seat(y, -7, -22.5, 0.6 + Math.PI); seat(y, 3.4, -22.5, Math.PI - 0.6); table(y, -1.8, -21.4, 2.6).put('common:teapot', YELLOW, -1.8, 2.5, -21.4).put('bowl', PLASTER, -1, 2.5, -20.8);
  y.put('rug', 'sail|blue', -2, 0, -21, { size: [16, undefined, 9], shade: 0.95 });
  const desk = y.from(-19, 0, -12, TO.west); desk.put('carved-table', GILT, 0, 0, 1.4, { size: [5, 2.6, 2.4], shade: 1.1 }).put('common:inkstand', SILVER, -1.2, 2.6, 1.3).put('open-book', LINEN, 0.4, 2.6, 1.5, { size: [1.1, 0.06, 0.8] }); mirror(y, -19, -12, TO.west, 4, 3.4, 4.8); seat(y, -14.7, -12, -Q);
  for (const [x, z, t] of [[18.9, -8, TO.east], [-18.9, -28.5, TO.west]] as const) stand(r, y, x, z, t, MID, 1.8); vase(y, 17, -32.4, TO.back, YELLOW, true); vase(y, -15.5, -32.4, TO.back, YELLOW); seat(y, 17.3, -26, Q); seat(y, 17.3, -12.6, Q);
  r.who('yellow-room', 'ebou-dar/palace-maid', 'stand', -14, -6.4, Math.PI - 0.5);
  for (const k of [-1, 1]) r.window({ at: [k * 19.5, -18], turn: k > 0 ? -Q : Q, w: 4.2, h: 9, y: 33.8, arch: 2, out: 0.8, mat: PLASTER, panes: [2, 4] });
}

// ---------- The dancing floor ----------
function dancing(r: Rooms, now: number) {
  const { x, z } = DANCING, tall = 30, maps = now >= MAPS;
  r.room({ id: 'passage', name: 'The way to the dancing floor', part: 'passage', x: [-79.3, -36.7], z: [134.6, 143.4], y: [DOOR, 25], floor: diamonds([GREEN, PLASTER, TILE], 2.4), walls: paint(TEAL, 1.4), ceiling: paint(YELLOW, 1.4) });
  way(r, -36.35, MIDST, Q, DOOR, 7, 11); way(r, -79.65, MIDST, Q, DOOR, 7.4, 11.4);
  const p = r.on('passage'); for (const X of [-70, -46]) { tapestry(p, X, 134.6, TO.back, X < -60 ? 'sail|green' : 'sail|blue', GOLD, 7, 8.4, 2.4); stand(r, p, X + 8, 143.3, TO.front, DOOR, 1.8); } vase(p, -58, 134.6, TO.back, YELLOW, true);
  r.room({ id: 'ballroom', name: 'The dancing floor', part: 'ballroom', spot: [-85, 120, 1.9], x, z, y: [DOOR, DOOR + tall], floor: diamonds([GREEN, TEAL], 3.2, 1.15), walls: paint(TILE, 1.75, 5), ceiling: paint(PALE_BLUE, 1.05, 5) });
  for (const X of DANCING.back) threes(r, X, 60, 0 + Math.PI, 16, 1.2, 16, 17.6); threes(r, -79, DANCING.side, -Q, 16, 1.2, 16, 17.6);
  const b = r.on('ballroom'), cx = (x[0] + x[1]) / 2, cz = (z[0] + z[1]) / 2;
  // Overhead, birds fly among clouds over the front half, and fish swim among the waves of the other. They meet in the middle.
  for (let i = 0; i < 4; i++) { const X = x[0] + 11.5 + i * 23; for (let j = 0; j < 4; j++) { const Z = z[0] + 11.5 + j * 23, cloud = (i + j) % 2 === 0, turn = ((i * 3 + j) % 4) * 0.5 * (cloud ? 1 : 0); if (cloud) b.put('ceiling-clouds', PLASTER, X, tall - 0.16, Z, { turn, shade: 1.05 }).put('ceiling-birds', i % 2 ? RED : YELLOW, X, tall - 0.24, Z, { turn: turn + 0.4, shade: 1.1 }); else b.put('ceiling-waves', TEAL, X, tall - 0.16, Z, { size: [23, undefined, 20], shade: 1.15 }).put('ceiling-foam', PLASTER, X, tall - 0.2, Z, { size: [23, undefined, 20] }).put('ceiling-fish', j % 2 ? YELLOW : TILE, X, tall - 0.26, Z, { shade: 1.25 }); } }
  b.put('box', GILT, cx, tall - 0.9, z[0] + 0.35, { size: [92, 0.9, 0.7] }).put('box', GILT, cx, tall - 0.9, z[1] - 0.35, { size: [92, 0.9, 0.7] }); for (const X of x) b.put('box', GILT, X + (X < cx ? 0.35 : -0.35), tall - 0.9, cz, { size: [0.7, 0.9, 92] });
  for (const [X, Z] of [[-149, 84], [-103, 84], [-149, 130], [-103, 130]]) r.light(X, DOOR + 16, Z, 5);
  for (let i = 0; i < 6; i++) for (const [X, Z, t] of [[x[0] + 0.1, z[0] + 8 + i * 15.2, TO.west], [x[0] + 8 + i * 15.2, z[1] - 0.1, TO.front]] as const) stand(r, b, X, Z, t, DOOR, 2.6);
  if (!maps) { for (let i = 0; i < 9; i++) { seat(b, x[0] + 15.6 + Math.floor(i / 2) * 15.2 + (i % 2 ? 2 : -2), z[1] - 2, Math.PI); if (i < 8) seat(b, x[0] + 2, z[0] + 15.6 + Math.floor(i / 2) * 15.2 + (i % 2 ? 2 : -2), -Q); } return; }
  // The Seanchan plan their war here: maps on long tables, clerks' desks in rows, and shelves of reports.
  for (let i = 0; i < 3; i++) { const X = -150 + i * 22; b.put('trestle-table', 'wood', X, 0, 92, { size: [14, 2.8, 7], shade: 1.1 }).put('box', LINEN, X, 2.8, 92, { size: [12, 0.05, 5.6], shade: 0.95 }).put('box', GREEN, X - 1.6, 2.84, 91.6, { size: [5.6, 0.04, 3.4], turn: 0.2, shade: 1.2 }).put('box', 'sail|blue', X + 3.6, 2.84, 92.8, { size: [3, 0.04, 2.8], turn: -0.1, shade: 1.1 }); for (let k = 0; k < 6; k++) b.put('box', k % 2 ? TILE : BLUE, X - 4.6 + k * 1.7, 2.86, 90.6 + ((k * 7) % 5) * 0.6, { size: [0.2, 0.34, 0.2], shade: 1.3 }); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const X = -156 + j * 17, Z = 110 + i * 11; b.put('carved-table', 'wood', X, 0, Z, { size: [5.4, 2.6, 2.8], shade: 1.1 }).put('common:inkstand', IRON, X - 1.6, 2.6, Z - 0.5).put('open-book', LINEN, X + 0.3, 2.6, Z + 0.3).put('common:stool', 'wood', X, 0, Z + 2.4, { shade: 1.1 }); if ((i + j) % 2) candle(r, b, X + 2, 2.6, Z - 0.6, DOOR, 0.5); }
  for (const [X, Z, t] of [[-150, 86.6, 0], [-128, 97.4, Math.PI], [-103, 86.6, 0.2]] as const) r.who('ballroom', X < -140 ? 'seanchan/noble' : 'seanchan/sojhin', 'stand', X, Z, t);
  bookWall(b, -116, z[0], TO.back, 2, 4); bookWall(b, x[1], 109, TO.east, 3, 4);
}

// ---------- The top floor ----------
function upstairs(r: Rooms, now: number) {
  const corr: Span = [105.9, 113.9], front: Span = [114.7, 160.2], y: Span = [HIGH, 60], tall = y[1] - y[0];
  r.room({ id: 'link', name: 'Off the head of the stair', part: 'corridor', x: [-38, -19.6], z: [97.6, 105.3], y, floor: diamonds([BLUE, PLASTER], 2), walls: paint(PLASTER, 0.97), ceiling: paint(TEAL, 1.4) }); way(r, -19.3, 99.9, Q, HIGH, 4.4, 9); way(r, -33.5, 105.6, 0, HIGH, 5, 9);
  hung(r, r.on('link'), -27, 101.5, HIGH, tall, 3, 1.6);
  r.room({ id: 'corridor', name: 'The corridor of the best rooms', part: 'corridor', x: [-196, -29], z: corr, y, floor: diamonds([YELLOW, PLASTER, GREEN], 2.4), walls: paint(TILE, 1.75), ceiling: paint(PALE_GREEN, 1) });
  const c = r.on('corridor'); runner(c, -192, -40, 108, 111.8, BLUE, GOLD);
  for (const x of [-186, -166, -146, -126, -106, -86, -66]) { r.window({ at: [x, 105.45], turn: Math.PI, w: 4.2, h: 9, y: 49.3, arch: 2, out: 0.8, mat: PLASTER, panes: [2, 4] }); stand(r, c, x + 10, corr[0] + 0.1, TO.back, HIGH, 1.7); }
  for (const [x, dye, on] of [[-176, 'sail|green', GOLD], [-120, 'sail|blue', LINEN], [-46, 'sail|green', GOLD]] as const) tapestry(c, x, corr[1], TO.front, dye, on, 7, 9, 2); vase(c, -110, corr[1], TO.front, YELLOW, true); vase(c, -62, corr[1], TO.front, YELLOW); vase(c, -32, corr[1], TO.front, 'sail|blue', true);
  r.goes('corridor', 'ebou-dar/palace-waiter', 'carry', [[-52, 110, 6], [-150, 110, 6]]); r.who('corridor', 'ebou-dar/palace-man', 'stand', -79, 112.4, Math.PI);
  for (const i of THREES) threes(r, bay(i), 160.6, 0, 47.8, 0.9);

  // The queen's own rooms.
  const gold: Finish = paint(PLASTER, 1), one = 'queens';
  r.room({ id: 'queens-sitting', name: 'The queen’s sitting room', part: one, spot: [-64, 120, 0.5], x: [-92.8, -52.5], z: front, y, floor: diamonds([PALE_GREEN, PLASTER], 2.2, 1), walls: paint(PLASTER, 1), ceiling: paint(PALE_BLUE, 1.05) }); way(r, -74, 114.3, 0, HIGH, 6, 9.4);
  const s = r.on('queens-sitting');
  for (const [x, z, t] of [[-82, 126, 0.3], [-62, 130, 2.9], [-80, 148, 3.3], [-61, 151, 0.1]] as const) s.put('ceiling-clouds', PLASTER, x, tall - 0.16, z, { size: [20, undefined, 15], turn: t, shade: 1.05 }); s.put('rug', RED, -73, 0, 143, { size: [22, undefined, 14], shade: 0.95 }).put('rug', GOLD, -73, 0.03, 143, { size: [20, undefined, 12], shade: 0.9 });
  fire(r, s, 'small-hearth', -52.5, 137, TO.east, HIGH, 2.4, [7.4, 10.4, 2.4], PLASTER, 1.05); s.from(-52.5, 0, 137, TO.east).put('sea-lintel', PLASTER, 0, 4.4, 1.9, { size: [6.9, 1.2, 0.6], shade: 1.06 });
  if (now >= CLOCK) s.from(-52.5, 0, 137, TO.east).put('cylinder-clock', GILT, 0, 5.7, 1.5, { shade: 1.3 }); else s.from(-52.5, 0, 137, TO.east).put('tall-vase', YELLOW, 0, 5.7, 1.5);
  for (const [x, z, t] of [[-78, 139, 2.4], [-68, 139, -2.4], [-79, 147, 0.7], [-67.5, 147.4, -0.8]] as const) seat(s, x, z, t); table(s, -73, 143, 3.4).put('tall-vase', 'sail|blue', -73, 2.5, 143).put('cut-roses', RED, -73, 3.4, 143);
  const wine = s.from(-92.8, 0, 130, TO.west); wine.put('carved-table', GILT, 0, 0, 1.6, { shade: 1.1 }); for (const [u, m] of [[-2.6, 'sail|blue'], [-1.2, YELLOW], [2.4, 'sail|blue']] as const) wine.put('tall-vase', m, u, 2.55, 1.5, { shade: 1.1 }); wine.put('common:bowl', GILT, 0.6, 2.55, 1.6, { size: [1.1, 0.7, 1.1], shade: 1 }); // where wine is mulled
  for (const [x, z, t] of [[-92.7, 120, TO.west], [-52.6, 122, TO.east], [-52.6, 153, TO.east], [-92.7, 152, TO.west]] as const) stand(r, s, x, z, t, HIGH, 2); r.who('queens-sitting', 'ebou-dar/palace-maid', 'stand', -89, 135.5, -Q); mirror(s, -62, 114.7, TO.back, 3.4, 4.6, 5.6); vase(s, -84, 114.7, TO.back, YELLOW, true);
  r.room({ id: 'queens-bed', name: 'The queen’s bedchamber', part: one, spot: [-98, 150, 1.4], x: [-132, -93.4], z: front, y, floor: tiles([PLASTER, TEAL], 1.9, 1.05), walls: paint(PALE_GREEN, 0.95), ceiling: gold }); way(r, -93.1, 141, Q, HIGH, 4.4, 9);
  const q = r.on('queens-bed'); bed(q, -116, 114.7, TO.back, GILT, 'sail|green', 1.05); q.put('rug', GOLD, -116, 0, 134, { size: [18, undefined, 11], shade: 0.9 });
  wardrobe(q, -132, 122, TO.west, GREEN); wardrobe(q, -132, 129, TO.west, GREEN); mirror(q, -132, 140, TO.west, 2.6, 4.6, 6.6); basin(q, -132, 148.5, TO.west, YELLOW); seat(q, -127.5, 140, -Q); seat(q, -105, 148, 2.2); table(q, -101.6, 149.4, 2.4);
  for (const [x, z, t] of [[-107, 114.8, TO.back], [-125, 114.8, TO.back], [-93.5, 152, TO.east], [-131.9, 154, TO.west]] as const) stand(r, q, x, z, t, HIGH, 2);

  // The rooms she gives to Mat Cauthon.
  const his = now >= MAT && now < GONE, two = 'guests';
  r.room({ id: 'mat-sitting', name: 'The sitting room of the best guest', part: two, spot: [-146, 119, 0.3], x: [-159.3, -132.6], z: front, y, floor: diamonds([PLASTER, BLUE, TILE], 2.4), walls: paint(PLASTER, 1), ceiling: paint(PALE_BLUE, 1.05) }); way(r, -142, 114.3, 0, HIGH, 4.8, 9);
  const m = r.on('mat-sitting'); m.put('rug', NAVY, -146, 0, 139, { size: [16, undefined, 11], shade: 1 });
  fire(r, m, 'small-hearth', -132.6, 137, TO.east, HIGH, 2.2, [7, 10, 2.3], PLASTER, 1.05); m.from(-132.6, 0, 137, TO.east).put('mantel-clock', GILT, 0, 4.9, 1.3, { shade: 1.35 });
  for (const [x, z, t, mat] of [[-142, 135, -2.3, RED], [-142, 142.5, -0.8, 'sail|blue'], [-150.5, 139, 1.5, RED]] as const) m.put('heavy-chair', mat, x, 0, z, { turn: t, shade: 1.05 }); table(m, -146, 139, 3.2);
  const shelf = m.from(-155, 0, 114.7); shelf.put('shelves', RED, 0, 0, 0, { size: [4.4, 5, 1.1], shade: 1 }).put('books', NAVY, -0.9, 1.7, 0.2).put('books', 'sail|green', 1, 3.2, 0.2); // a dozen of them
  mirror(m, -159.3, 148, TO.west); mirror(m, -159.3, 137, TO.west); mirror(m, -132.6, 125, TO.east); for (const [x, z, t] of [[-159.2, 152.5, TO.west], [-132.7, 130, TO.east], [-132.7, 144, TO.east], [-149.5, 114.8, TO.back]] as const) stand(r, m, x, z, t, HIGH, 1.9);
  if (his) m.put('open-book', LINEN, -146.3, 2.5, 139.6, { turn: 0.5 }).put('common:round-table', RED, -137.4, 0, 117.4, { size: [2, 2.5, 2] }).put('box', TILE, -137.4, 2.5, 117.4, { size: [1.1, 0.7, 0.8], shade: 1.15 }); // what he reads to the boy, and the box for the key
  r.room({ id: 'mat-closet', name: 'Between the guest’s rooms', part: two, x: [-172.5, -159.9], z: [114.7, 139.8], y, floor: diamonds([PLASTER, BLUE, TILE], 2.4), walls: paint(PALE_GREEN, 0.95), ceiling: paint(PLASTER, 1) }); way(r, -159.6, 128, Q, HIGH, 4.4, 8.8); way(r, -172.85, 130, Q, HIGH, 4.4, 8.8); way(r, -166.4, 140.2, 0, HIGH, 3.8, 8.4);
  const e = r.on('mat-closet'); wardrobe(e, -166.4, 114.7, TO.back, TILE); stand(r, e, -161.6, 114.8, TO.back, HIGH, 1.5); stand(r, e, -171, 114.8, TO.back, HIGH, 1.3); vase(e, -171, 138.4, TO.west, YELLOW); if (his) e.put('chest', 'wood', -161.2, 0, 121.4, { turn: TO.east, shade: 0.9 });
  r.room({ id: 'mat-bed', name: 'The bedchamber with the red bed', part: two, spot: [-177, 152, 2.2], x: [-197, -173.2], z: [124, 160.2], y, floor: tiles([TILE, PLASTER, BLUE, PLASTER], 1.9, 1), walls: paint(YELLOW, 1.4), ceiling: paint(PLASTER, 1) });
  const n = r.on('mat-bed'); bed(n, -182.6, 124, TO.back, RED, 'sail|blue', 1); n.put('rug', 'sail|blue', -184, 0, 145, { size: [15, undefined, 10], shade: 0.95 });
  for (const [x, z, t] of [[-197, 136, TO.west], [-197, 144, TO.west], [-173.2, 138.5, TO.east], [-173.2, 146.5, TO.east]] as const) mirror(n, x, z, t, 3, 3.6, 5); basin(n, -197, 150.5, TO.west, TILE); n.put('heavy-chair', 'sail|blue', -189.6, 0, 151, { turn: 2.4 }).put('heavy-chair', RED, -176, 0, 142.5, { turn: Q }); table(n, -193, 156, 2.4);
  for (const [x, z, t] of [[-175.6, 124.1, TO.back], [-173.3, 156.5, TO.east], [-196.9, 140, TO.west], [-196.9, 158.4, TO.west]] as const) stand(r, n, x, z, t, HIGH, 1.9);
  r.room({ id: 'nerim', name: 'The serving man’s room', part: two, x: [-197, -183.5], z: [114.7, 123.4], y: [HIGH, 55.5], floor: { mat: 'wood', lay: 'boards', shade: 1.05, size: 1 }, walls: white, ceiling: white }); way(r, -186.3, 123.7, 0, HIGH, 3, 6.8, 0);
  const d = r.on('nerim'); d.put('narrow-bed', 'wood', -195.1, 0, 119, { shade: 1.1 }).put('narrow-bedding', LINEN, -195.1, 1.25, 119).put('chest', 'wood', -190, 0, 115.7, { shade: 0.95 }).put('common:stool', 'wood', -191.8, 0, 121.6); candle(r, d, -191.8, 1.7, 121.6, HIGH, 0.9);
  r.room({ id: 'sulking', name: 'The sulking room', part: two, spot: [-161.8, 143, 0.7], x: [-172.5, -159.9], z: [140.6, 160.2], y, floor: tiles([BLUE, PLASTER], 1.7, 1), walls: paint(PALE_BLUE, 0.95), ceiling: paint(YELLOW, 1.4) });
  const u = r.on('sulking'); u.put('heavy-chair', RED, -163, 0, 155, { turn: 1.9 }); mirror(u, -172.5, 145.5, TO.west); mirror(u, -159.9, 148, TO.east); stand(r, u, -160, 144, TO.east, HIGH, 1.6); stand(r, u, -172.4, 158.6, TO.west, HIGH, 1.5);
  if (his) u.put('narrow-bed', TILE, -170.4, 0, 152, { shade: 1.1 }).put('narrow-bedding', LINEN, -170.4, 1.25, 152).put('comforter', 'sail|green', -170.4, 1.15, 152.9, { size: [3.2, undefined, 4.6] }); // a boy's, put there to keep someone out
}

// ---------- Under the roof ----------
function kennels(r: Rooms, now: number) {
  const RAW: Mat = `wood|${Biome.City}`, rough: Finish = { mat: RAW, lay: 'boards', shade: 0.8, size: 0.9 }, X0 = -188.4, X1 = -157, Z0 = 18, DEEP = 8.2, part = 'attic', y: Span = [LOFT, LOFT + 7.1];
  r.room({ id: 'attic-stair', name: 'The stair to the attic', part: 'attic', x: [-196, -189.1], z: [75.4, 105.3], y: [HIGH, 62.1], floor: rough, walls: paint(PLASTER, 0.9), ceiling: paint(PLASTER, 0.85) }); way(r, -192.5, 105.6, 0, HIGH, 3.8, 7.6, 0);
  r.climb({ x: [-196, -189.1], z: [83.6, 100], y: [HIGH, LOFT], up: '-z', mat: 'wood', shade: 1, thick: 1 }).climb({ x: [-196, -189.1], z: [75.4, 83.6], y: [LOFT, LOFT], up: '-z', mat: 'wood', shade: 1, smooth: true, thick: 1 });
  r.room({ id: 'kennels', name: 'The attic at the very top', part, spot: [-180.5, 79.5, Math.PI], x: [X0, X1], z: [Z0, Z0 + 10 * DEEP], y, floor: rough, walls: { ...rough, across: true, shade: 0.78 }, ceiling: { ...rough, shade: 0.62 } }); way(r, -188.75, 79.5, Q, LOFT, 3.2, 6.6, 0);
  const s = r.on('attic-stair'); hung(r, s, -192.5, 101.5, HIGH, 15.1, 5, 1.1); hung(r, s, -192.5, 79.5, HIGH, 15.1, 1.6, 1.2);
  const k = r.on('kennels'), halls = [-180.55, -164.85], across = [2, 7];
  for (const x of halls) for (const row of [0, 2, 4, 7, 9]) { const z = Z0 + (row + 0.5) * DEEP, o = k.from(x + 1.9, 0, z); o.put('common:stand-lamp', IRON, 0, 0, 0, { size: [0.9, 5.6, 0.9], turn: Q, shade: 1.1 }).put('candle-flame', 'glow', -0.05, 4.25, 0, { size: [0.22, 0.5, 0.22] }); r.light(x + 1.1, LOFT + 5, z, 2.2); }
  if (now < HELD) { // what an attic has in it
    for (let i = 0; i < 26; i++) { const x = [-186, -175.4, -169.6, -159.6][i % 4] + ((i * 5) % 3) * 0.5, z = Z0 + 3 + ((i * 37) % 76); if (Math.abs(z - 79.5) < 4) continue; if (i % 3) k.put('crate', 'wood', x, 0, z, { turn: i, shade: 0.9 + 0.05 * (i % 4) }); else k.put('chest', 'wood', x, 0, z, { turn: i * 1.7, shade: 0.85 }); }
    for (const [x, z] of [[-172.5, 40], [-172.5, 66]]) k.put('barrel', 'wood', x, 0, z).put('common:stool', 'wood', x + 2.4, 0, z + 1);
    return;
  }
  r.goes('kennels', 'seanchan/suldam', 'walk', [[halls[0] - 0.5, 30, 6], [halls[0] - 0.5, 92, 6]]);
  // Four rows of cells of rough boards, and two narrow passages between them. Two more cut across.
  const cells = [[X0, 5.6, 1], [-178.3, 5.6, -1], [-172.7, 5.6, 1], [-162.6, 5.6, -1]] as const, seen = new Set(['0,3', '1,5', '2,1', '3,6', '1,8', '0,5']);
  for (const [c, [x0, w, out]] of cells.entries()) for (let row = 0; row < 10; row++) {
    if (across.includes(row)) continue;
    const z0 = Z0 + row * DEEP, mid = z0 + DEEP / 2, fx = out > 0 ? x0 + w : x0, turn = out > 0 ? -Q : Q, open = seen.has(`${c},${row}`);
    k.put('rough-boards', RAW, fx, 0, z0 + 2.9 + (DEEP - 2.9) / 2, { turn, size: [DEEP - 2.9, undefined, undefined], shade: 0.88 }); // the front of it
    if (open) k.put('board-door', RAW, fx - out * 1.35, 0, z0 + 0.35, { shade: 0.96 }); else k.put('board-door', RAW, fx, 0, z0 + 1.45, { turn, shade: 0.96 });
    for (const [z, need] of [[z0, true], [z0 + DEEP, across.includes(row + 1)]] as const) if (need && z > Z0 + 1) k.put('rough-boards', RAW, x0 + w / 2, 0, z, { size: [w, undefined, undefined], shade: 0.83 });
    if (c === 1) k.put('rough-boards', RAW, x0 + w, 0, mid, { turn: Q, size: [DEEP, undefined, undefined], shade: 0.83 });
    if (!open) continue;
    const back = out > 0 ? x0 : x0 + w, o = k.from(back, 0, mid, out > 0 ? -Q : Q); // its back to the far wall, x along it
    const u = out > 0 ? -1 : 1; // towards the bed's end
    o.put('narrow-bed', 'wood', 0.5 * u, 0, 1.75, { turn: Q, size: [3, 2.6, 6.4], shade: 0.95 }).put('narrow-bedding', LINEN, 0.5 * u, 1.15, 1.75, { turn: Q, size: [2.7, 0.8, 6], shade: 0.8 });
    const side = k.from(x0 + w / 2, 0, z0 + DEEP - 0.1, Math.PI); side.put('washstand', 'wood', -1.4 * out, 0, 0, { size: [1.7, 2.5, 1.2], shade: 0.9 }).put('pitcher-and-basin', PLASTER, -1.4 * out, 2.45, 0.6, { size: [1, 0.8, 0.8], shade: 0.9 }); k.from(x0 + w / 2, 0, z0 + DEEP - 0.1, Math.PI).put('box', SILVER, -1.4 * out, 4.2, 0.12, { size: [0.8, 1, 0.05], shade: 1.1 });
    const front = k.from(fx - out * 0.12, 0, mid + 1.2, -turn); front.put('common:pegs', 'wood', 0, 5.4, 0, { size: [2.6, 0.5, 0.5] }).put('hung-cloth', `stone|${Biome.Rock}`, -0.7, 1.9, 0.1, { shade: 1 }).put('hung-cloth', `stone|${Biome.Rock}`, 0.5, 1.9, 0.1, { shade: 1.06 });
    o.put('adam', SILVER, -1.4 * u, 0, 0.1, { shade: 1.2 });
  }
}

export const tarasinRooms: Inside = {
  turns: [MAT, GONE, HELD, CLOCK, MAPS].sort((a, b) => a - b),
  says: [
    { what: 'Nobody opens the great doors for a visitor with a letter. A small door in one of them leads into a grand hall with a floor of red and blue marble. Five balconies with stone rails ring it, under a dome painted as the sky, with clouds and a sun.', basis: 'book', src: book('ACoS', 16) },
    { what: 'Inside, the walls and ceilings are painted in every color, and no two corridors match. Floor tiles lie in diamonds, stars and triangles, and yellow Sea Folk porcelain stands along the walls.', basis: 'book', src: book('ACoS', 16) },
    { what: 'The risers of the sweeping marble stair are painted yellow and red. Further on, five corridors meet like the spokes of a wheel.', basis: 'book', src: book('ACoS', 16) },
    { what: 'Queen Tylin receives Mat in a room with yellow walls and a pale blue ceiling. A stormy sea is carved over its white fireplace, and the gilded chairs are carved to look like bamboo.', basis: 'book', src: book('ACoS', 16) },
    { what: 'Tall windows in threes open from the queen’s sitting room onto a long screened balcony over the square. Her mantel is carved with waves.', basis: 'book', src: book('WH', 17, 30) },
    { what: 'Mat has a sitting room, a small one that people here call a sulking room, and a vast bedchamber. Its red bed has posts carved with flowers. A little door leads to his man’s room, which has no window.', basis: 'book', src: book('ACoS', 28) },
    { what: 'The Seanchan keep their damane at the very top of the palace, in rows of tiny cells made of rough wood, along narrow passages. Each has a bed, a washstand, a small mirror and pegs for gray dresses, and an a’dam on a hook.', basis: 'book', src: book('WH', 19, 20, 31) },
    { what: 'The dancing floor is some thirty paces each way. Its walls are pale red and its tiles green, and on the ceiling fish and birds play among waves and clouds. Later the Seanchan fill it with maps, clerks and reports.', basis: 'book', src: [{ book: 'KoD', ch: 'prologue' }] },
    { what: 'Where each room lies, the shape of the hall and the stair, the little trees in tubs, and the color of every wall not named here.', basis: 'guess', why: 'The books lead us from room to room without a plan. The palace has many more, and we leave their doors shut.' },
  ],
  build(r, now) { hall(r); meeting(r); dancing(r, now); upstairs(r, now); kennels(r, now); },
};
