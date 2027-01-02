// The palace of the First, on the rocks at the end of the headland. From the books: it is of stone, close above the
// sea, with a long feast hall that has a huge hearth at each end, kitchens that open into it, a back hallway, store
// rooms, and the First's own rooms up a stair. The plan that ties them together is ours.
import { carve } from '../heraldry/banner';
import type { Building, Raise, Say } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { BOOK, FILL, HONFLEUR, SIDES, along, colours, entry, glazed, lamp, spread, tree, watch, type Side, type Walls } from './build';
import { BLUE, BLUE_CLOTH, BRONZE, CANVAS, GLOW, GOLD, GROUND, OLIVE, PAVING, PEARL, ROCK, RUG, STONE, TEAL, WATER, WHITE_PAINT, WOOD, tone } from './stuffs';

const S = tone(STONE), R = tone(ROCK), TOP = 15, FLOOR = 20;
/** Runs a moulding along a wall, in threes where the wall is long enough. */
const lay = (wall: Raise, name: string, long: number, y: number, how: Parameters<Raise['bays']>[4] = {}) => { const big = wall.sizeOf(`long-${name}`)[0], n = Math.max(1, Math.round(long / big)), r = long / n / big; wall.bays(r > 1.55 || r < 1 / 1.55 ? name : `long-${name}`, STONE, long, y, how); };
interface Hole { x: number; w: number; y: number; h: number }
/** A wall one can see through: boxes round its openings. Its outer face is at z = 0. */
function pierced(wall: Raise, long: number, high: number, thick: number, holes: readonly Hole[], y = 0) {
  let x = -long / 2;
  const box = (a: number, b: number, y0: number, y1: number) => { if (b - a > 0.05 && y1 - y0 > 0.05) wall.put('box', STONE, (a + b) / 2, y + y0, -thick / 2, { size: [b - a, y1 - y0, thick], seen: 0, shade: S }); };
  for (const o of [...holes].sort((a, b) => a.x - b.x)) { box(x, o.x - o.w / 2, 0, high); box(o.x - o.w / 2, o.x + o.w / 2, 0, o.y); box(o.x - o.w / 2, o.x + o.w / 2, o.y + o.h, high); x = o.x + o.w / 2; }
  box(x, long / 2, 0, high);
}
/** A tall window with its shell. `open` is for a wall with a room behind it. y is the floor. */
function grand(wall: Raise, x: number, y: number, k = 1, { open = false, metal = GOLD as Mat, iron = false } = {}) {
  const z = open ? 0 : 0.34; // clear of the cut stone on a dressed wall
  wall.put(open ? 'shell-frame' : 'shell-frame-blind', STONE, x, y + 1.4, z, { size: [11 * k, 19 * k * 0.86, undefined], shade: 1.03 * S, seen: 6 });
  const at = y + 1.4 + 1.2 * k * 0.86, size = [7 * k, 13 * k * 0.86, undefined] as const;
  wall.put('sash', metal, x, at, open ? -0.4 : z + 0.06, { size, seen: 5, shade: tone(metal) });
  if (iron) wall.put('scrolls', BRONZE, x, at - 0.2, z + 0.5, { size: [8 * k, 12 * k * 0.86, undefined], seen: 4, shade: 0.62 });
}
/** Dresses a wing: foot, band between the floors, cornice, and pillars at its corners. */
function dress(s: Walls, box: { w: number; deep: number }, high: number, sides: readonly Side[], band = true) {
  for (const k of sides) {
    const wide = along(k, box), at = s[k];
    lay(at, 'footing', wide, 0, { size: [undefined, 2.6, undefined], shade: 0.9 * S });
    if (band) lay(at, 'course', wide, FLOOR - 0.6, { shade: 1.04 * S }); lay(at, 'cornice', wide, high - 2.6, { size: [undefined, 2.6, undefined], shade: 1.04 * S });
    const m = Math.ceil(wide / 58), r = Math.ceil(high / 50); for (let j = 0; j < r; j++) for (const x of spread(m, wide)) s[k].put('ashlar-great', STONE, x, (j * high) / r, 0, { size: [wide / m, high / r, 0.34], shade: S });
    for (const e of [-1, 1]) s[k].put('pilaster', STONE, e * (wide / 2 - 1.9), 0, 0.02, { size: [undefined, high - 2.6, undefined], seen: 4, shade: 1.04 * S });
  }
}
/** A wing with rooms we do not show. */
function wing(b: Raise, w: number, deep: number, high: number, rise: number, sides: readonly Side[], band = true): Walls {
  const s = b.put('block', STONE, 0, 0, 0, { size: [w, high, deep], seen: 0, shade: S }).walls(w, deep);
  b.hip(w > 95 ? 'hip-great' : w > 52 ? 'hip-wide' : 'hip-tile', TEAL, { w, deep, rise, up: high, shade: tone(TEAL) }); dress(s, { w, deep }, high, sides, band);
  return s;
}

const HW = 156, HD = 52, HH = 35, THICK = 4;
function feastHall(b: Raise) {
  const s = b.walls(HW, HD), bays = 7, xs = spread(bays, 132);
  // Windows over the court, with the door in the middle. At the back, doors to the kitchens and the hallway.
  pierced(s.front, HW, HH, THICK, xs.map((x, i) => (i === 3 ? { x, w: 9, y: 0, h: 14 } : { x, w: 7.6, y: 3.3, h: 13.6 })));
  pierced(s.back, HW, HH, THICK, [{ x: -52, w: 9, y: 0, h: 11 }, { x: 0, w: 9, y: 0, h: 11 }, { x: 52, w: 9, y: 0, h: 11 }]);
  for (const k of ['left', 'right'] as const) pierced(s[k], HD - 2 * THICK, HH, THICK, []);
  xs.forEach((x, i) => { if (i !== 3) grand(s.front, x, 0.8, 1.06, { open: true }); });
  for (const x of spread(8, 151)) s.front.put('pilaster', STONE, x, 0, 0.02, { size: [undefined, HH - 2.6, undefined], seen: 4, shade: 1.04 * S });
  for (const k of ['front', 'back'] as const) lay(s[k], 'cornice', HW, HH - 2.6, { size: [undefined, 2.6, undefined], shade: 1.04 * S });
  lay(s.front, 'footing', HW, 0, { size: [undefined, 2.6, undefined], shade: 0.9 * S });
  // The great door, under the hawk.
  s.front.put('doorway', STONE, 0, 0, 0.1, { size: [9.6, 13, 1.3], seen: 0, shade: S }).put('door', BRONZE, 0, 0, 0.3, { size: [6.5, 11.6, undefined], seen: 0, shade: 1.1 }).put('shell', STONE, 0, 13, 0.1, { size: [9.4, 4.8, 1.2], seen: 0, shade: S }).put('steps', STONE, 0, -1, 0, { size: [6.7, 1.3, 2.8], shade: S }); carve(s.front, 'mayene', GOLD, 0, 19, 0.3, 11.4, { seen: 0, shade: 1.1 });
  for (const t of [-1, 1]) lamp(s.front, t * 7, 7, 0.8);
  for (let i = 0; i < 10; i++) b.put(i === 0 || i === 9 ? 'hall-tile-end' : 'hall-tile', TEAL, (i - 4.5) * (HW / 10), HH - 0.06 * 18, 0, { size: [HW / 10, 18 * 1.06, HD * 1.2], turn: i === 0 ? Math.PI : 0, seen: 0, shade: tone(TEAL) });
  b.gables(STONE, { w: HW, deep: HD, rise: 18, up: HH, shade: S });
  // Inside: a ceiling like a hull turned over, a hearth at each end, and the tables laid.
  const IN = HW - 2 * THICK;
  b.put('strip', PAVING, 0, 0, 0, { size: [IN + 2, 0.3, HD - 6], seen: 0, shade: 1.06 });
  for (const x of spread(10, IN)) b.put('vault', WOOD, x, 17.6, 0, { size: [IN / 10, undefined, undefined], seen: 0, shade: 1.25 });
  for (const t of [-1, 1]) {
    const end = b.from(t * (IN / 2), 0, 0, t * (Math.PI / 2)); // it looks down the hall
    end.put('hearth', STONE, 0, 0.3, 0, { size: [28, 19, undefined], seen: 0, shade: 1.03 * S }); for (const x of [-4.6, 4.6]) end.put('embers', GLOW, x, 0.9, 2.6, { size: [7, 3.2, 1.6], seen: 2 });
    for (const x of [-18.3, 18.3]) carve(end, 'mayene', GOLD, x, 8.6, 0.1, 5.6, { seen: 2 });
    b.put('chimney-great', STONE, t * (HW / 2 + 4), 0, 0, { size: [20, 72, 8], turn: Math.PI / 2, seen: 0, shade: S });
    for (const x of spread(4, 104)) b.put('board', WOOD, x, 0.3, t * 11, { size: [12.5, undefined, undefined], seen: 2 });
  }
  for (const x of spread(4, 104)) b.put('rug', RUG, x, 0.32, 0, { size: [20, undefined, 9], seen: 2, shade: 1.35 });
  for (const x of spread(3, 104)) b.put('lamp-ring', BRONZE, x, 20, 0, { size: [11, 13, 11], seen: 2, shade: 1.2 }).put('lamp-flames', GLOW, x, 20.4, 0, { size: [11, 2.4, 11], seen: 1 });
  for (const x of [-52, 0, 52]) { const door = b.from(x, 0.3, -HD / 2 + THICK); door.put('doorway', STONE, 0, 0, 0, { size: [9.4, 11, undefined], seen: 2, shade: S }).put('door', WOOD, 0, 0, 0.15, { size: [6.2, 9.6, undefined], seen: 2 }); }
  for (const x of spread(10, 140)) b.from(0, 0, -HD / 2 + THICK).put('drape', BLUE_CLOTH, x, 11.4, 0, { size: [14, undefined, undefined], seen: 3, shade: tone(BLUE_CLOTH) });
}
const PW = 40, PD = 40;
/** A bedchamber over the sea, hung with blue under a ceiling inlaid with mother-of-pearl. y = 0 is its floor. */
function pearlRoom(b: Raise, high: number) {
  const s = b.walls(PW, PD), open = spread(3, 36).map((x) => ({ x, w: 7.6, y: 2.4, h: 11.6 }));
  pierced(s.back, PW, high, 2, open); pierced(s.left, PD - 4, high, 2, open.slice(1, 2)); pierced(s.front, PW, high, 2, [{ x: 0, w: 6, y: 0, h: 9 }]); pierced(s.right, PD - 4, high, 2, []);
  for (const o of open) grand(s.back, o.x, 0, 1, { open: true }); grand(s.left, 0, 0, 1, { open: true });
  b.put('strip', WOOD, 0, 0.02, 0, { size: [PW - 2, 0.25, PD - 2], seen: 0, shade: 1.5 });
  b.put('coffer', WHITE_PAINT, 0, 16.6, 0, { seen: 0 }); ['inlay-a', 'inlay-b', 'inlay-c'].forEach((p, i) => b.put(p, PEARL[i], 0, 16.5, 0, { seen: 2, shade: [1.25, 2.9, 3.6][i] }));
  const inner = b.walls(PW - 4, PD - 4); for (const k of SIDES) for (const x of [-11.5, 0, 11.5]) inner[k].from(0, 0, 0, Math.PI).put('drape', BLUE_CLOTH, x, 11.1, 0.1, { seen: 2, shade: tone(BLUE_CLOTH) });
  b.put('bedstead', GOLD, 11, 0.3, 0, { turn: Math.PI / 2, seen: 2 }).put('bedding', CANVAS, 11, 0.3, 0, { turn: Math.PI / 2, seen: 2, shade: 1.1 }).put('rug', RUG, -2, 0.3, 0, { size: [15, undefined, 11], seen: 2, shade: 1.35 });
  b.put('lamp-ring', GOLD, -4, 9.6, 0, { size: [5.6, 7, 5.6], seen: 2 }).put('lamp-flames', GLOW, -4, 9.8, 0, { size: [5.6, 1.4, 5.6], seen: 1 });
  inner.right.from(0, 0, 0, Math.PI).put('sash', BRONZE, 0, 3, 0.2, { size: [5, 9, undefined], seen: 2 }).put('sash-pane', WATER, 0, 3, 0.1, { size: [5, 9, undefined], seen: 2, shade: 1.3 }); // a mirror
}

const GROUND_W = 500, GROUND_D = 480;
function build(whole: Raise) {
  // Sea on three sides, and the town's square in front.
  whole.put('strip', WATER, 0, 0, -50, { size: [498, 0.25, 378], seen: 0 }).put('strip', PAVING, 0, 0.05, 189, { size: [368, 0.4, 100], seen: 0 });
  const X = 184, BACK = -142, FRONT = 138, mid = (BACK + FRONT) / 2;
  whole.put('terrace', GROUND, 0, 0, mid, { size: [2 * X, TOP, FRONT - BACK], seen: 0, shade: 0.95 });
  // Rocks under the back and both sides, and more of them out in the surf.
  const rocks = (at: Raise, long: number, salt: number) => { const n = Math.round(long / 32); spread(n, long).forEach((x, i) => { at.put('terrace-crag', ROCK, x, 0, -1, { size: [(long / n) * 1.12, TOP + 0.5 + 0.9 * ((i * 7 + salt) % 3), 15 + 7 * ((i * 5 + salt) % 3) / 2], seen: 0, shade: R * (0.94 + 0.05 * ((i + salt) % 4)) }); if (i % 2 === 0) at.put('long-surf', CANVAS, x + long / n / 2, 0.1, 15 + 3 * ((i * 5 + salt) % 3), { size: [(long / n) * 1.95, undefined, undefined], seen: 2 }); }); };
  rocks(whole.from(0, 0, BACK, Math.PI), 2 * X + 8, 1); rocks(whole.from(-X, 0, mid, Math.PI / 2), FRONT - BACK, 2); rocks(whole.from(X, 0, mid, -Math.PI / 2), FRONT - BACK, 0);
  for (const [x, z, k] of [[-150, -186, 1.7], [-120, -200, 1], [-20, -192, 1.3], [64, -198, 2.1], [84, -184, 1.1], [172, -190, 1.9], [214, -96, 1.5], [-216, -70, 1.6], [218, 24, 1.2]] as const) whole.put('boulder', ROCK, x, -0.5, z, { size: [14 * k, 7.5 * k, 11 * k], turn: x, seen: 0, shade: R }), k > 1.25 && whole.put('surf', CANVAS, x, 0.1, z - 6 * k, { size: [20, undefined, 7], turn: Math.PI, seen: 2 });
  // The wall to the square, and the stair.
  const face = whole.from(0, 0, FRONT); for (const s of [-1, 1]) { for (const x of spread(3, X - 32)) face.put('ashlar-great', STONE, s * (32 + (X - 32) / 2) + x, 0, 0.5, { size: [(X - 32) / 3, 20, undefined], seen: 0, shade: S }); lay(face.from(s * (32 + (X - 32) / 2), TOP, 0), 'balustrade', X - 32, 0, { z: -0.8, seen: 3, shade: S }); }
  for (const s of [-1, 1]) face.put('block', STONE, s * (32 + (X - 32) / 2), 0, -1.6, { size: [X - 32, TOP, 4], seen: 0, shade: S });
  face.put('flight', STONE, 0, 0, 0, { size: [64, TOP, 30], seen: 0, shade: S });
  const b = whole.from(0, TOP, 0);
  for (const s of [-1, 1]) colours(b, s * 36, 0, FRONT - 5, { pole: 32, k: 1.05 });
  b.put('strip', PAVING, 0, 0.02, 86, { size: [84, 0.25, 104], seen: 0 }).put('strip', PAVING, 0, 0.02, -60, { size: [172, 0.2, 30], seen: 0 });

  feastHall(b.from(0, 0, 10));
  // The back hallway: one low floor, with a walk on its roof.
  const hall = b.from(0, 0, -24).put('block', STONE, 0, 0, 0, { size: [HW, 15, 16], seen: 0, shade: S }).walls(HW, 16).back;
  for (const x of spread(9, 148)) if (x) hall.put('window', BRONZE, x, 3, 0.36, { size: [6.6, 8, undefined], seen: 4, shade: 1 }); entry(hall, 0, WOOD); lay(hall, 'cornice', HW, 13, { shade: S }); lay(hall, 'balustrade', HW, 15, { z: -0.8, seen: 3, shade: S });

  // East: a wing with the stair, and the First's own range along the sea, its upper floor all glass.
  const H2 = 2 * FLOOR, east = wing(b.from(112, 0, 0, Math.PI / 2), 124, 46, H2, 15, ['front', 'back', 'left', 'right']); // `front` looks west on the court, `right` north to the town
  for (const x of spread(7, 116)) { const u = x; if (u > -28 && u < 44) continue; grand(east.front, u, FLOOR, 0.9); grand(east.front, u, 0, 0.9, { metal: BRONZE }); }
  for (const x of spread(7, 116)) { grand(east.back, x, FLOOR, 0.9); grand(east.back, x, 0, 0.9, { metal: BRONZE }); }
  const town = [...SIDES].sort((p, q) => zOf(east[q]) - zOf(east[p]))[0]; for (const x of [-12, 12]) { grand(east[town], x, FLOOR, 0.95); grand(east[town], x, 0, 0.95, { metal: BRONZE }); }
  const sea = b.from(38, 0, -88), LONG = 148, DEEP = 40, s = sea.put('block', STONE, 0, 0, 0, { size: [LONG, H2, DEEP], seen: 0, shade: S }).walls(LONG, DEEP);
  // Its roof runs on over the pearl chamber at the end.
  const over = sea.from(PW / 2, 0, 0); over.hip('hip-great', TEAL, { w: LONG + PW, deep: DEEP, rise: 13.5, up: H2, shade: tone(TEAL) });
  dress(s, { w: LONG, deep: DEEP }, H2, ['front', 'back', 'left']);
  for (const x of spread(7, LONG - 6)) { grand(s.back, x, 0, 0.95, { metal: BRONZE }); if (x < 62) { grand(s.front, x, 0, 0.9, { metal: BRONZE }); grand(s.front, x, FLOOR, 0.9); } }
  glazed(s.back, 16, FLOOR + 2, 99, 12.5, { roof: TEAL }); for (const x of [-47, -65]) grand(s.back, x, FLOOR, 0.95, { iron: true }); // she once spoke of ironwork for her bedchamber windows
  grand(s.left, 0, FLOOR, 1, { iron: true }); grand(s.left, 0, 0, 1, { metal: BRONZE });
  const pearl = b.from(38 + LONG / 2 + PW / 2, 0, -88); pearl.put('block', STONE, 0, 0, 0, { size: [PW, FLOOR, PD], seen: 0, shade: S }); pearlRoom(pearl.from(0, FLOOR, 0, 0), FLOOR);
  const under = pearl.walls(PW, PD); for (const k of ['back', 'right', 'front'] as const) { for (const x of spread(2, PD - 6)) under[k].put('window', BRONZE, x, 5, 0.36, { size: [7, 8, undefined], shade: 1 }); lay(under[k], 'course', PW, FLOOR - 0.6, { shade: 1.04 * S }); lay(under[k], 'cornice', PW, H2 - 2.6, { size: [undefined, 2.6, undefined], shade: 1.04 * S }); under[k].put('ashlar-great', STONE, 0, 0, 0, { size: [PW, FLOOR + 1, 0.34], shade: S }); under[k].put('footing', STONE, 0, 0, 0, { size: [20, 2.4, undefined], shade: S }); }
  watch(b, 112, 30, H2 + 13, STONE, 1.25);

  // West: kitchens, with a yard of their own and store rooms round it.
  const west = b.from(-112, 0, 0, Math.PI / 2), low = 24, k = wing(west, 124, 46, low, 15, ['front', 'back', 'left', 'right'], false);
  for (const side of ['front', 'back'] as const) for (const x of spread(9, 116)) { const out = side === 'back'; if (out && x > -28 && x < 44) continue; k[side].put('window', WHITE_PAINT, x, 3.4, 0.36, { size: [7.4, 8, undefined], seen: 4 }); if (Math.round(x) % 2) k[side].put('window', WHITE_PAINT, x, 14.6, 0.36, { size: [6, 5.4, undefined], seen: 4 }); }
  for (const e of ['left', 'right'] as const) { entry(k[e], 0, WOOD, { high: 10, z: 0.34 }); for (const x of [-14, 14]) k[e].put('window', WHITE_PAINT, x, 3.4, 0.36, { size: [7.4, 8, undefined], seen: 4 }); }
  for (const x of [-38, 0, 38]) west.put('chimney-great', STONE, x, 0, 0, { size: [14, 52, 6.4], seen: 0, shade: S });
  const stores = b.from(-121, 0, -98), t = stores.put('block', STONE, 0, 0, 0, { size: [114, 13, 24], seen: 0, shade: S }).walls(114, 24); stores.roof('low', BLUE, { w: 114, deep: 24, rise: 8, up: 13, shade: tone(BLUE) }).gables(STONE, { w: 114, deep: 24, rise: 8, up: 13, shade: S });
  for (const x of spread(5, 110)) t.front.put('barn-door', WOOD, x, 0, 0.3, { size: [9, 9, undefined] }); for (const x of spread(5, 110)) t.back.put('window-small', WOOD, x, 6, 0.3); for (const w of [t.front, t.back]) for (const x of spread(5, 114)) w.put('fieldstone', STONE, x, 0, 0, { size: [22.8, 13, undefined], shade: S });
  b.put('well', STONE, -62, 0, -62, { seen: 3 }).put('firewood', WOOD, -101, 0, -65, { seen: 3 }).put('firewood', WOOD, -112, 0, -65, { seen: 3 }); for (let i = 0; i < 6; i++) b.put('barrel', WOOD, -56 + (i % 6) * 2.6, 0, -81 + Math.floor(i / 6) * 2.6, { shade: b.between(0.8, 1.15) });

  // A kitchen garden on the far side, and the First's own walk under the east windows.
  for (const z of spread(4, 84)) for (const x of [-151, -166]) b.put('garden-bed', OLIVE, x, 0, z, { seen: 3 }); 
  b.put('strip', PAVING, 156, 0.02, -10, { size: [12, 0.25, 150], seen: 0 }); for (const z of spread(4, 124)) { tree(b, 145, z - 10, z % 2 ? 16 : 19, 'fig'); tree(b, 168, z - 2, 15, 'olive'); }
  const rail = b.from(X - 1.5, 0, 0, Math.PI / 2); lay(rail, 'balustrade', 250, 0, { seen: 3, shade: S }); lay(b.from(108, 0, BACK + 1.5), 'balustrade', 150, 0, { seen: 3, shade: S });
  // The sea tower, where a lamp burns for the boats.
  const light = b.from(-49, 0, -118), high = 96;
  light.put('shaft', STONE, 0, 0, 0, { size: [21, high, 21], seen: 0, shade: S }).put('tower-ring', STONE, 0, high - 6.7, 0, { size: [20, 6.7, 20], seen: 0, shade: S }).put('beacon', BRONZE, 0, high, 0, { seen: 0, shade: 1.15 }).put('beacon-flame', GLOW, 0, high + 0.2, 0, { seen: 0 });
  colours(light, 0, high + 18.5, 0, { pole: 27, k: 1.2 });

  // The guardhouses at the head of the stair, for the Winged Guards, and the garden of figs between them and the hall.
  for (const side of [-1, 1]) {
    const g = b.from(side * 142, 0, 104), w = wing(g, 64, 32, 24, 11, SIDES, false); for (const x of spread(5, 58)) { if (Math.abs(x) < 3) { entry(w.front, x, WOOD, { high: 10, z: 0.34 }); continue; } w.front.put('window', BRONZE, x, 3, 0.36, { size: [7, 7.4, undefined] }); }
    for (const x of spread(5, 58)) { w.front.put('window', BRONZE, x, 14.4, 0.36, { size: [6.4, 6.4, undefined] }); w.back.put('window', BRONZE, x, 14.4, 0.36, { size: [6.4, 6.4, undefined] }); } for (const q of ['left', 'right'] as const) for (const y of [3, 14.4]) w[q].put('window', BRONZE, 0, y, 0.36);
    for (const [x, z, h, kind] of [[52, 112, 19, 'fig'], [66, 92, 22, 'fig'], [56, 70, 18, 'olive'], [74, 58, 20, 'olive'], [82, 116, 17, 'olive']] as const) tree(b, side * x, z, h, kind);
    for (const z of [50, 76, 102, 126]) b.from(side * 43, 0, z, Math.PI / 2).put('hedge', 'leaf', 0, 0, 0, { size: [undefined, 3.6, undefined], seen: 3 });
    for (const x of [30, 58]) tree(b, side * x - 4, -58, 15, x > 40 ? 'fig' : 'olive');
  }
  b.put('basin', STONE, 0, 0.2, 88, { size: [34, undefined, 34], seen: 0, shade: S }).put('water', WATER, 0, 2, 88, { size: [29, undefined, 29], seen: 0 }).put('fountain-bowls', STONE, 0, 0.8, 88, { size: [16, 13, 16], seen: 0, shade: S }).put('fountain-falls', WATER, 0, 0.8, 88, { size: [16, 13, 16], seen: 3, shade: 1.2 });
}
/** How far north a wall faces, for a wing that has been turned. */
const zOf = (wall: Raise) => { const p = wall.from(0, 0, 0).parts.length; wall.put('box', STONE, 0, 0, 1); return wall.parts.splice(p)[0].z; };

const src = (book: string, ch?: number | string) => (ch === undefined ? { book } : { book, ch });
const says: Say[] = [
  { what: 'The palace is right over the sea. Waves and gulls are heard from a bedroom, and in a storm the sea breaks on the rocks outside.', basis: 'book', src: [src('AMoL', 37), src('AMoL', 44)] },
  { what: 'Its walls are stone.', basis: 'book', src: [src('AMoL', 37)] },
  { what: 'The stone is pale, and the roofs are tiled green and blue.', basis: 'guess', why: 'Neither colour is told.' },
  { what: 'The feast hall is long, with an enormous hearth at either end. In the Last Battle its tables are chopped up for the fires, and the wounded lie in rows in their place.', basis: 'book', src: [src('AMoL', 37)] },
  { what: 'Doors lead from the hall to the kitchens. There are a back hallway and store rooms, and a stair up to the First’s own rooms.', basis: 'book', src: [src('AMoL', 37)] },
  { what: 'One fine room has blue cloth draped below a ceiling inlaid with mother-of-pearl.', basis: 'inferred', src: [src('AMoL', 37), src('AMoL', 18)], why: 'Egwene wakes in such a room in Mayene, among the healers. That it is in the palace is our reading.' },
  { what: 'In the room where Perrin is nursed there is gold and bronze on the windows, the mirrors and the bedposts.', basis: 'book', src: [src('AMoL', 37)] },
  { what: 'All the great windows are gilded or bronze.', basis: 'guess', why: 'The books say so of one room.' },
  { what: 'Scrolls of iron guard the First’s bedchamber windows.', basis: 'guess', why: 'She tells Perrin that she wants some (TSR 14). She is teasing him, and nobody ever sees them.' },
  { what: 'The banner is a golden hawk on blue. It has a gold fringe when the First is present.', basis: 'book', src: [src('TSR', 'glossary'), src('Companion')] },
  { what: 'The fringe flies here, so the First is at home.', basis: 'guess', why: 'We chose the day.' },
  { what: 'The Winged Guards, about two thousand of them, are all the army Mayene has. They wear red breastplates and helmets with a rim, and their officers’ helmets have wings.', basis: 'book', src: [src('LoC', 17), src('Companion')] },
  { what: 'The hall’s ceiling is built like a ship turned upside down.', basis: 'history', read: [HONFLEUR], why: 'The port of Honfleur put its shipbuilders’ skills into a great wooden church. The shape is our choice.' },
  FILL.galleries, BOOK.glass, BOOK.figs,
  { what: 'The plan, the tower with its lamp, the guardhouses, the garden, and every size.', basis: 'guess', why: 'No one in the books ever walks up to this palace and describes it.' },
];
export const palace: Building = { id: 'mayene-palace', name: 'The palace of the First', place: 'mayene', ground: [GROUND_W, GROUND_D], sign: null, says, build };
