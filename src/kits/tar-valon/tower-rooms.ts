// The rooms of the White Tower, in the frame of theTower(): its shaft stands on (0, 0) and its stairs lead down towards +z.
//
// From the books: what each room holds, and much of its color, as `says` tells below. They never draw a plan. So where a room
// lies is ours, but for what follows from the view out of its windows and the floors that people count as they climb.
//
// A square ramp winds round an open middle from the lowest cellar to the Amyrlin's floor, twenty feet for each time round, and
// every other room opens off one of its corners. WHERE() says how high each corner is.
import { Biome } from '../../contracts';
import { at } from '../../story/when';
import type { Raise } from '../format';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { GRASS, type Mat } from '../../layers/settlements/kits';
import { book } from './build';
import { GILT } from './free-hand';
import { DARK, REDSTONE, WHITE } from './mats';
import { PAIR, SHAFT } from './tower-parts';

const Q = Math.PI / 2, IRON: Mat = `metal|${Biome.BlastedLands}`, LINEN: Mat = 'sail|white', GREEN: Mat = `stone|${Biome.Grassland}`, IVORY: Mat = `stone|${Biome.Ice}`, PINE: Mat = `wall|${Biome.Beach}`, STRIPED: Mat = 'wall', SILVER: Mat = 'sail|silver', GOLD: Mat = 'sail|gold', NAVY: Mat = 'sail|navy', RED: Mat = 'sail|red', LEAF: Mat = 'sail|green';
/** The colors of the Ajahs as they are in here, on floors, chairs and walls: Blue, Green, Yellow, Red, White, Gray and Brown. */
const SEVEN: readonly (readonly [Mat, number])[] = [['sail|blue', 1], ['sail|green', 1], [GOLD, 1], [RED, 1], [LINEN, 1], ['sail|silver', 0.7], ['wood', 1]];
/** Which way a thing looks whose back is to that wall: `back` is the one towards -z. */
const TO = { back: 0, front: Math.PI, east: Q, west: -Q } as const;

// ---------- What changes, and when ----------
/** Elaida takes the Amyrlin's rooms, moves out of them, and Egwene sits in them. Before her the raid opens the Hall to the sky. */
const ELAIDA = at('TSR', 47), MOVED = at('ACoS', 'prologue'), MELTED = at('TGS', 6), RAID = at('TGS', 40), EGWENE = at('TGS', 46), BLUE = at('ToM', 'prologue'), GLAZED = at('ToM', 3), SETTLED = at('ToM', 5), RUGS = at('ToM', 33), SEAT_GONE = at('AMoL', 32);

// ---------- Finishes ----------
const marble: Finish = { mat: WHITE, shade: 1, size: 4 }, plain: Finish = { mat: WHITE, shade: 0.96, size: 3.2 }, slabs: Finish = { mat: IVORY, lay: 'slabs', shade: 0.8, size: 3 }, pale: Finish = { mat: WHITE, lay: 'slabs', shade: 0.94, size: 3.4 }, rock: Finish = { mat: 'stone', lay: 'blocks', shade: 0.66, size: 2.4 }, rough: Finish = { mat: 'stone', lay: 'slabs', shade: 0.62, size: 3 }, scrubbed: Finish = { mat: 'wood', lay: 'boards', shade: 1.35 }, boards: Finish = { mat: 'wood', lay: 'boards', shade: 0.9 };
/** Tiles in the colors of the Ajahs. */
const ajahs = (size: number): Finish => ({ mat: WHITE, lay: 'tiles', mats: SEVEN.map(([m]) => m), shade: 0.68, size });

/** Feet of the corners of the ramp above the ground outside, from the lowest up: north-west, north-east, south-east, south-west, and round again. */
const RAMP = [...Array.from({ length: 17 }, (_, i) => -80 + i * 5), 6, 12, 18, 20, 25, 30, 35, 40] as const;
const CORE = 34, WIDE = 14;
/** The Amyrlin's floor, that of the Mistress of Novices below it, and the great hall. */
const HIGH = 40, MID = 30, HALL = SHAFT.base;
/** The bays of a wing's long walls, as front() in tower.ts lays them: 14 of them, the first one nearest to the shaft. */
export const bayAt = (i: number) => 131.786 + 23.5714 * i;
/** The windows there stand in pairs: how far from the middle of a bay, and half their width. The bays are a little narrower than they are modelled. */
const OFF = (PAIR.off * 23.5714) / 24, HALF = (PAIR.half * 23.5714) / 24 - 0.02;
/** The Hall of the Tower. Its rose window looks out of the end of the west wing. */
const COUNCIL = { x: -400, r: 42, wall: 57, rise: 32 } as const;
export const ROSE = { y: HALL + 20, w: 27.2 } as const;
/** Doors that the outside shows: of the kitchen yard, and on the Amyrlin's balcony. */
export const YARD_DOOR = { x: 171.1, w: 4.6, h: 8 } as const, BALCONY = { x: -214.3, doors: [-bayAt(3) - OFF, -bayAt(4) + OFF], w: HALF * 2, h: PAIR.sill + PAIR.spring } as const;
const WELLS = { from: 211, to: 319, half: 30 } as const;

// ---------- Small things ----------
const lampOn = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, strength = 0.8) => { b.put('oil-lamp', 'metal', x, y, z, { shade: 0.9 }).put('lamp-glass', 'glow', x, y + 0.66, z); r.light(x, floor + y + 1.5, z, strength); };
/** A tall lamp with a mirror, its back to a wall. */
const stand = (r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, strength = 1.5, lit = true) => { const o = b.from(x, 0, z, turn); o.put('stand-lamp', GILT, 0, 0, 0, { shade: 1.05 }); if (!lit) return; o.put('candle-flame', 'glow', 0, 5.25, 0.05, { size: [0.3, 0.75, 0.3] }); r.light(x - 1.1 * Math.sin(turn), floor + 6, z + 1.1 * Math.cos(turn), strength); };
/** A ring of eight lamps, `y` over the floor, on a chain from a ceiling `high` over it. */
const ringLamp = (r: Rooms, b: Raise, x: number, y: number, z: number, high: number, floor: number, strength: number) => { b.put('ring-lamp', GILT, x, y, z).put('box', IRON, x, y + 5, z, { size: [0.12, high - y - 5, 0.12] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.put('candle-flame', 'glow', x + 3.55 * Math.cos(a), y + 0.8, z + 3.55 * Math.sin(a), { size: [0.26, 0.62, 0.26] }); } r.light(x, floor + y + 1.4, z, strength); };
/** A lamp on an iron bracket, for stone walls far below. */
const sconce = (r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, y = 7, strength = 1.1) => { const o = b.from(x, 0, z, turn); o.put('box', IRON, 0, y - 0.2, 0.35, { size: [0.16, 0.16, 0.7] }).put('oil-lamp', 'metal', 0, y, 0.7, { shade: 0.8 }).put('lamp-glass', 'glow', 0, y + 0.66, 0.7); r.light(x - 1.5 * Math.sin(turn), floor + y + 1.1, z + 1.5 * Math.cos(turn), strength); };
const tapestry = (b: Raise, x: number, z: number, turn: number, field: Mat, on: Mat, w = 9, h = 14, y = 4) => { const figure = field === GOLD ? RED : field === LINEN ? 'sail|blue' : on; const o = b.from(x, 0, z, turn); for (const [part, mat] of [['tapestry-cloth', field], ['tapestry-cloth-figure', figure]] as const) o.put(part, mat, 0, y, 0.1, { size: [w, h, undefined], shade: 0.95 }); };
const runner = (b: Raise, x0: number, x1: number, z0: number, z1: number, mat: Mat, edge: Mat) => { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; b.put('box', edge, X, 0, Z, { size: [w, 0.04, d], shade: 0.85 }).put('box', mat, X, 0.03, Z, { size: [w - 0.9, 0.04, d - 0.9], shade: 0.9 }); };
/** A fire in a hearth whose back is to a wall. */
const fire = (r: Rooms, o: Raise, x: number, z: number, turn: number, floor: number, k: number, out: number, strength: number) => { o.put('fire-logs', 'wood', 0, 0.3, out * 0.55, { size: [3.6 * k, 1.3 * k, 1.5 * k], shade: 0.8 }).put('flames', 'glow', 0, 1.1 * k, out * 0.6, { size: [3.2 * k, 2 * k, 1.1 * k] }); for (const [d, y, s] of [[out * 0.7, 2, 0.5], [out + 1.8, 2.4, strength]]) r.light(x - d * Math.sin(turn), floor + y, z + d * Math.cos(turn), s); };
const books = (b: Raise, x: number, z: number, turn: number, rows = 5, w = 5) => { const o = b.from(x, 0, z, turn), dyes: Mat[] = [RED, NAVY, LEAF, `leaf|${Biome.Steppe}`, 'sail|blue', DARK]; o.put('shelves', 'wood', 0, 0, 0, { size: [w, undefined, undefined], shade: 1.1 }); for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) o.put('books', dyes[(i * 2 + j + Math.round(Math.abs(x))) % dyes.length], (j - 0.5) * (w / 2.2), 0.35 + i * 1.18, 0.5, { shade: 0.9, size: [w * 0.38, undefined, undefined] }); };
/** A way between two rooms, with a round head. */
const way = (r: Rooms, x: number, z: number, turn: number, y: number, w: number, h: number, trim?: Mat, arch = w / 2) => r.door({ at: [x, z], turn, w, h, y, mat: WHITE, shade: 0.97, ...(arch ? { arch } : {}), ...(trim && { trim }) });

// ---------- The ramp ----------
/** The corner of the ramp at a height: 0 north-west, 1 north-east, 2 south-east, 3 south-west. */
const corner = (i: number): { x: Span; z: Span } => { const a: Span = [-CORE, -CORE + WIDE], b: Span = [CORE - WIDE, CORE]; return { x: i % 4 === 0 || i % 4 === 3 ? a : b, z: i % 4 < 2 ? a : b }; };
function core(r: Rooms) {
  r.room({ id: 'ramp', name: 'The ramp through the Tower', part: 'core', spot: [-27, -27, -Q / 2 + Math.PI], x: [-CORE, CORE], z: [-CORE, CORE], y: [0, 62], floor: pale, walls: { ...marble, size: 5 }, ceiling: { ...marble, size: 5 } });
  r.room({ id: 'deep', name: 'The ramp, below the ground', part: 'core', x: [-CORE, CORE], z: [-CORE, CORE], y: [-80, -0.5], floor: rough, walls: { ...rock, size: 4 }, ceiling: rock });
  r.well({ x: [-CORE, CORE], z: [-CORE, CORE], y: [-0.5, 0], mat: 'stone' });
  const air = r.on('ramp'); for (const [x, z, y] of [[-7, 5, 14], [8, 7, 28], [0, -9, 42]] as const) { ringLamp(r, air, x, y, z, 62, 0, 11); }
  const inner: Span = [-CORE + WIDE, CORE - WIDE], last = RAMP.length - 1;
  RAMP.forEach((y, i) => {
    const up = y >= 0, mat: Mat = up ? WHITE : 'stone', shade = up ? 0.95 : 0.72, c = corner(i), low = r.on(up ? 'ramp' : 'deep').from(0, y - (up ? 0 : -80), 0);
    if (i) r.climb({ ...c, y: [y, y], up: '+z', mat, shade, thick: 1.4, smooth: true, ...(i === last && { rails: [false, true] as const }) });
    if (i % 2 === 0 || up) { const [x, z] = [[-20.5, -33], [33, -20.5], [20.5, 33], [-33, 20.5]][i % 4]; if (up) stand(r, low, x, z, [TO.back, TO.east, TO.front, TO.west][i % 4], y, 4); else sconce(r, low, x, z + [-0.9, 0, 0.9, 0][i % 4], [TO.back, TO.east, TO.front, TO.west][i % 4], y, 7, 1.6); }
    if (i === last) return;
    const to = RAMP[i + 1], side = i % 4, run = { mat, shade, thick: 1.4, smooth: true, y: [y, to] as Span };
    if (up && y < 40) { const t = [TO.back, TO.east, TO.front, TO.west][side], [x, z] = [[0, -33.95], [33.95, 0], [0, 33.95], [-33.95, 0]][side]; if (!(side === 2 && y === 12)) tapestry(r.on('ramp').from(0, (y + to) / 2, 0), x, z, t, SEVEN[(i * 3) % 7][0], i % 2 ? GOLD : LINEN, 12, 10, 4.5); }
    if (side === 0) r.climb({ x: inner, z: c.z, up: '+x', rails: [false, true], ...run });
    if (side === 1) r.climb({ x: c.x, z: inner, up: '+z', rails: [true, false], ...run });
    if (side === 2) r.climb({ x: inner, z: c.z, up: '-x', rails: [true, false], ...run });
    if (side === 3) r.climb({ x: c.x, z: inner, up: '-z', rails: [false, true], ...run });
  });
}

// ---------- The great hall, and the way to the Hall of the Tower ----------
function entrance(r: Rooms) {
  const [x, z0, z1, top] = [30, 35, 142, 53];
  r.room({ id: 'great-hall', name: 'The entrance hall', part: 'entrance', spot: [0, 132, Math.PI], x: [-x, x], z: [z0, z1], y: [HALL, top], floor: ajahs(3.3), walls: { ...marble, size: 5 }, ceiling: { ...marble, shade: 0.96, size: 5 }, vault: { rise: 24, along: 'z' } });
  r.door({ at: [0, 144], turn: 0, w: 30.3, h: 34, y: HALL, out: 9.07, mat: WHITE, stands: 170 });
  way(r, -25.6, 34.5, 0, HALL, 7.8, 13); // onto the ramp
  const b = r.on('great-hall');
  for (const px of [2, 20]) { way(r, px, 34.5, 0, HALL, 14, 15); for (const u of [-3.5, 3.5]) b.put('balustrade', WHITE, px + u, 0, 35.2, { size: [7, 3.3, 0.7] }); } // one looks down on it from these
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) b.put('clustered-column', WHITE, s * 23.5, 0, 50 + i * 16.6, { size: [4.6, 35, 4.6], turn: i });
    const leaf = b.from(s * 16.9, 0, 133.6, s > 0 ? Q : -Q); leaf.put('tall-leaf', 'wood', 0, 0, 0, { size: [16, 34, 1], shade: 0.95 }).put('leaf-flame', SILVER, 0, 13, 0.1, { size: [4.6, 8, 0.9] });
    for (let i = 0; i < 5; i++) { const pz = 58.3 + i * 16.6, turn = s > 0 ? TO.east : TO.west; if (s < 0 && i < 2) { stand(r, b, -28.8, i ? 72 : 60, turn, HALL, 3); continue; } stand(r, b, s * 28.8, pz - 5, turn, HALL, 3); tapestry(b, s * 29.9, pz + 2, turn, SEVEN[(i + (s > 0 ? 0 : 3)) % 7][0], i % 2 ? GOLD : LINEN, 9.5, 20, 7); }
  }
  runner(b, -5, 5, 46, 136, RED, GOLD);
  // The long corridor to the west wing.
  const cz: Span = [76, 92], west = [-326, -31] as const;
  r.room({ id: 'west-corridor', name: 'A corridor in the west wing', part: 'corridor', x: west, z: cz, y: [HALL, 42], floor: ajahs(3.2), walls: marble, ceiling: { ...marble, shade: 0.96 }, vault: { rise: 7, along: 'x' } });
  way(r, -30.5, 84, Q, HALL, 11, 18);
  for (let i = 0; i < 9; i++) r.window({ at: [-bayAt(i), 93.5], turn: 0, w: 8.4, h: 13, y: 29, arch: 0.001, out: 1.35, mat: WHITE, panes: [4, 5] });
  const c = r.on('west-corridor');
  for (let i = 0; i < 9; i++) { const px = -bayAt(i), back = 76; stand(r, c, px, back + 1.2, TO.back, HALL, 2.2); if (i < 8) tapestry(c, px - 11.8, back + 0.05, TO.back, SEVEN[(i * 3 + 1) % 7][0], i % 2 ? LINEN : GOLD, 11, 15, 5); }
  for (let i = 0; i < 3; i++) stand(r, c, -52 - i * 24, 77.2, TO.back, HALL, 2.2);
  for (let i = 0; i < 6; i++) runner(c, -322 + i * 48, -276 + i * 48, 81, 87, i % 2 ? NAVY : RED, GOLD);
  for (const px of [-60, -108]) { c.put('chest', 'wood', px + 12, 0, 77.4, { shade: 1.05, size: [5, 2.4, 2] }).put('tall-vase', WHITE, px + 12, 2.4, 77.3).put('cut-roses', RED, px + 12, 3.2, 77.3, { size: [1.6, 1.2, 1.6] }); }
  // Before the Hall.
  r.room({ id: 'lobby', name: 'Before the Hall', part: 'corridor', x: [-356, -327], z: [-20, 92], y: [HALL, 46], floor: ajahs(3.2), walls: marble, ceiling: { ...marble, shade: 0.94, size: 4 } });
  way(r, -326.5, 84, Q, HALL, 11, 18);
  r.window({ at: [-bayAt(9), 93.5], turn: 0, w: 8.4, h: 13, y: 29, arch: 0.001, out: 1.35, mat: WHITE, panes: [4, 5] });
  way(r, -357.4, 0, Q, HALL, 13, 20);
  const l = r.on('lobby');
  for (const s of [-1, 1]) { const o = l.from(-355.4 + 0, 0, s * 11.4, TO.west); o.put('tall-leaf', 'wood', 0, 0, 0.6, { size: [6.5, 20, 0.7], shade: 0.72 }).put('leaf-flame', SILVER, 0, 7.5, 0.72, { size: [3, 5.4, 0.9], shade: 1.1 }); stand(r, l, -354.6, s * 17.6, TO.west, HALL, 2.4); }
  for (const z of [30, 50, 70]) { stand(r, l, -354.6, z, TO.west, HALL, 2); stand(r, l, -328.4, z + 6, TO.east, HALL, 2); tapestry(l, -355.9, z + 10, TO.west, SEVEN[(z / 10) % 7][0], GOLD, 11, 16, 5); tapestry(l, -327.1, z - 4, TO.east, SEVEN[(z / 10 + 2) % 7][0], LINEN, 11, 16, 5); }
  for (const z of [-8, 8]) l.put('long-bench', DARK, -328.6, 0, z, { turn: Q, size: [6, undefined, undefined] });
}

// ---------- The Hall of the Tower ----------
function council(r: Rooms, now: number) {
  const { x: X, r: R, wall, rise } = COUNCIL, open = now >= RAID && now < GLAZED, rose = now >= GLAZED, floor = HALL, plan: [number, number][] = [], arc = (a: number): [number, number] => [X + R * Math.cos(a), R * Math.sin(a)];
  // Round, but flat where the door is and where the window is.
  const door = 0.21, pane = 0.36, n = 9; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const t = s > 0 ? i / n : 1 - i / n; plan.push(arc(s * (door + (Math.PI - pane - door) * t))); }
  r.room({ id: 'council', name: 'The Hall of the Tower', part: 'council', spot: [X + 24, 0, Q], plan, y: [floor, floor + wall], floor: { mat: WHITE, shade: 0.98, size: 3 }, walls: { ...marble, size: 4.4 }, ceiling: { ...marble, shade: 0.97, size: 5.5 }, vault: { rise } });
  const b = r.on('council').from(X, 0, 0), west = -R * Math.cos(pane);
  if (open || rose) r.window({ at: [-441, 0], turn: Q, w: ROSE.w, h: ROSE.w, y: ROSE.y, out: 9, mat: WHITE, bare: true, ...(open ? { shade: 0.6 } : {}) });
  const glass = b.from(west + 0.1, ROSE.y - floor + ROSE.w / 2, 0, TO.west);
  if (rose) { glass.put('rose-tracery', WHITE, 0, 0, -0.4); for (const [part, k] of [['rose-glass-in', 14], ['rose-glass-out', 28]] as const) for (let i = 0; i < k; i++) glass.put(`${part}-${i}`, SEVEN[i % 7][0], 0, 0, -0.35, { shade: 1.35 }); glass.put('rose-flame', WHITE, 0, 0, -0.3, { shade: 1.5 }); } else if (!open) b.from(west, 14, 0, TO.west).put('leaf-flame', SILVER, 0, 0, 0.1, { size: [16, 28, 1.2], shade: 1.1 });
  // Great hall lamps hang from the dome.
  for (const [lx, lz] of [[14, 14], [14, -14], [-14, 14], [-14, -14]] as const) ringLamp(r, b, lx, 30, lz, wall + 26, floor, 6);
  // The Flame in the middle of the floor, and seven colors that wind out from it.
  for (const [i, [mat, shade]] of SEVEN.entries()) b.put('hall-spiral', mat, 0, 0, 0, { turn: (i / 7) * Math.PI * 2, shade });
  b.put('floor-flame', WHITE, 0, 0, 0, { turn: -Q, shade: 1.15 });
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * Math.PI * 2; if (Math.abs(Math.sin(a / 2)) < 0.2) continue; const ring = 36, px = ring * Math.cos(a), pz = ring * Math.sin(a); b.put('hall-stage', WHITE, px, 0, pz, { turn: a - Q, shade: 0.94 }); }
  // Three painted chairs for each Ajah, and the Seat across from the door.
  const order = [0, 1, 2, 3, 4, 5, 6] as const, here = order.filter((k) => k !== 0 || now < ELAIDA || now >= BLUE), places = here.length === 7 ? [36, 69, 102, 135, -40, -84, -128] : [40, 84, 128, -40, -84, -128];
  here.forEach((k, i) => { for (let j = -1; j <= 1; j++) { const a = ((places[i] + j * 7.6) * Math.PI) / 180, [mat, shade] = SEVEN[k]; b.put('sitters-chair', mat, 37 * Math.cos(a), 1.08, 37 * Math.sin(a), { turn: a + Q, shade }); } });
  if (now < SEAT_GONE) { const o = b.from(-35.4, 1.08, 0, TO.west), shown = now >= ELAIDA && now < EGWENE ? SEVEN.filter((_, i) => i !== 0) : SEVEN; o.put('amyrlin-seat', PINE, 0, 0, 0, { shade: 1.05, size: [4.4, 9.8, 3.4] }); shown.forEach(([mat, shade], i) => o.put('seat-stripe', mat, (i - (shown.length - 1) / 2) * 0.4, 2.6, -1.3, { size: [0.36, 5.6, undefined], shade })); }
  for (const a of [18, 52.5, 85, 118.5, 151]) for (const s of [-1, 1]) { const t = (s * a * Math.PI) / 180; stand(r, b.from(0, 1.08, 0), 40 * Math.cos(t), 40 * Math.sin(t), t + Q, 0, 0, true); r.light(X + 38.4 * Math.cos(t), floor + 7.2, 38.4 * Math.sin(t), 3.2); }
  for (let i = 0; i < 12; i++) { const t = ((i + 0.5) / 12) * Math.PI * 2; if (Math.abs(t - Math.PI) < 0.4 || i === 0 || i === 11) continue; b.put('clustered-column', WHITE, 41.2 * Math.cos(t), 0, 41.2 * Math.sin(t), { size: [4.2, wall + 1, 4.2], turn: -t, shade: 1.03 }); }
  for (const at of [26, wall - 1]) for (let i = 0; i < 48; i++) { const t = ((i + 0.5) / 48) * Math.PI * 2, d = Math.abs(t - Math.PI); if (d < 0.4) { if (at > 50 && d < 0.06) b.put('box', WHITE, west + 0.5, at, 0, { size: [1.4, 1.3, 31], shade: 1.06 }); continue; } b.put('box', WHITE, 41.8 * Math.cos(t), at, 41.8 * Math.sin(t), { size: [5.6, 1.3, 1.5], turn: t + Q, shade: 1.06 }); }
  if (open) b.put('hall-breach', WHITE, west + 1.2, ROSE.y - floor - 7, 0, { turn: TO.west, shade: 0.9 });
}

// ---------- The Amyrlin's floor ----------
function amyrlin(r: Rooms, now: number) {
  const top = HIGH + 17, xs = { study: [-236, -191] as Span, sitting: [-190.4, -155.8] as Span, bed: [-155.2, -122] as Span }, back: Span = [-92, -62], floors: Finish = { mat: REDSTONE, lay: 'diamonds', mats: [REDSTONE, `wall|${Biome.Rock}`], shade: 1, size: 2.2 };
  const elaida = now >= ELAIDA && now < MOVED, bare = now >= MOVED && now < EGWENE, egwene = now >= EGWENE;
  r.room({ id: 'high-corridor', name: 'The Amyrlin’s corridor', part: 'amyrlin', x: [-210, -35], z: [-36, -20], y: [HIGH, HIGH + 14], floor: { ...ajahs(3.2), lay: 'diamonds' }, walls: marble, ceiling: { ...marble, shade: 0.96 }, vault: { rise: 7, along: 'x' } });
  way(r, -34.5, -27, Q, HIGH, 10, 13);
  const c = r.on('high-corridor'); for (let i = 0; i < 7; i++) { const px = -48 - i * 24; stand(r, c, px, -34.9, TO.back, HIGH, 2); stand(r, c, px - 12, -21.1, TO.front, HIGH, 2); if (i < 5) tapestry(c, px - 12, -35.95, TO.back, SEVEN[(i * 2) % 7][0], i % 2 ? LINEN : GOLD, 10, 11, 2.6); if (i < 6) tapestry(c, px - 24, -20.05, TO.front, SEVEN[(i * 2 + 3) % 7][0], i % 2 ? GOLD : LINEN, 10, 11, 2.6); }
  // Where the Keeper of the Chronicles has her desk.
  r.room({ id: 'keeper', name: 'The Keeper’s antechamber', part: 'amyrlin', spot: [-197, -40, Math.PI], x: [-213, -180], z: [-61.4, -36.6], y: [HIGH, HIGH + 15], floor: slabs, walls: plain, ceiling: plain });
  way(r, -194, -36.3, 0, HIGH, 6, 10.5); way(r, -206, -61.7, 0, HIGH, 5.4, 10);
  const k = r.on('keeper'); k.put('carved-table', 'wood', -196, 0, -55.6, { shade: 1.1 }).put('high-chair', 'wood', -196, 0, -59, { shade: 1.1 }); k.put('inkstand', SILVER, -194, 2.55, -55.4).put('open-book', LINEN, -196.4, 2.55, -55, { turn: Math.PI }); lampOn(r, k, -198.6, 2.55, -55.8, HIGH, 1.2);
  for (const z of [-50, -43]) k.put('chair', 'wood', -211.4, 0, z, { turn: -Q, shade: 1.05 }); stand(r, k, -181.4, -50, TO.east, HIGH, 2); stand(r, k, -211.6, -57, TO.west, HIGH, 1.6); books(k, -181, -43, TO.east); books(k, -181, -57, TO.east); runner(k, -200, -188, -53, -40, NAVY, GOLD); tapestry(k, -184.6, -61.3, TO.back, LEAF, LINEN, 7, 10, 3);

  // The study. What it is built of never changes, and everything else does.
  r.room({ id: 'study', name: 'The Amyrlin’s study', part: 'amyrlin', spot: [-206, -65, Math.PI], x: xs.study, z: back, y: [HIGH, top], floor: floors, walls: plain, ceiling: { ...marble, shade: 0.97 } });
  const s = r.on('study'), sill = HIGH + PAIR.sill, tall = PAIR.spring + PAIR.half, tallWindow = (x: number, room: string) => { r.window({ at: [x, -93.5], turn: Math.PI, w: HALF * 2, h: tall, arch: PAIR.half, y: sill, out: 1.35, mat: WHITE, panes: [2, 4] }); r.on(room).from(x, PAIR.sill, -92, TO.back).put('pearl-frame', IVORY, 0, 0, 0, { shade: 1.2, size: [6.4, 11.6, undefined] }); };
  for (const x of [-bayAt(4) - OFF, -bayAt(3) + OFF]) tallWindow(x, 'study');
  for (const x of BALCONY.doors) { r.window({ at: [x, -93.5], turn: Math.PI, w: BALCONY.w, h: PAIR.half, arch: PAIR.half - 0.001, y: HIGH + BALCONY.h, out: 1.35, mat: WHITE, panes: [2, 1] }); r.door({ at: [x, -93.5], turn: Math.PI, w: BALCONY.w, h: BALCONY.h, y: HIGH, out: 1.75, mat: WHITE, leaf: { part: 'glazed-leaf', mat: 'wood', out: 1.1, shade: 1.1 } }); s.from(x, 0, -92, TO.back).put('pearl-frame', IVORY, 0, 0, 0, { shade: 1.2, size: [6.4, 14.6, undefined] }); }
  for (let i = 0; i < 6; i++) for (const [px, pz, turn] of [[-236, -89 + i * 4.8, TO.west], [-191, -89 + i * 4.8, TO.east]] as const) { if (turn === TO.west && (i === 2 || i === 3)) continue; if (turn === TO.east && i === 4) continue; const o = s.from(px, 0, pz, turn); o.put('beast-panel', STRIPED, 0, 0, 0, { size: [4.6, 12.5, undefined], shade: 1.08 }).put('beast-stripes', 'wood', 0, 0, 0, { size: [4.6, 12.5, undefined], shade: 1.15 }); }
  for (const px of [-233.4, -228.8, -224.2, -219.6, -215, -199, -194.4]) { const o = s.from(px, 0, -62, TO.front); o.put('beast-panel', STRIPED, 0, 0, 0, { size: [4.4, 12.5, undefined], shade: 1.08 }).put('beast-stripes', 'wood', 0, 0, 0, { size: [4.4, 12.5, undefined], shade: 1.15 }); }
  const hearth = s.from(-236, 0, -77, TO.west); hearth.put('kandori-hearth', GILT, 0, 0, 0, { size: [10.4, 15, 4], shade: 1.05 }); if (!bare) fire(r, hearth, -236, -77, TO.west, HIGH, 1.15, 2.8, 3.4);
  const desk = s.from(-214.3, 0, -80, TO.back); // whoever sits here has the windows behind them
  if (bare) { desk.put('carved-table', 'wood', 0, 0, 0, { shade: 1.25 }); stand(r, s, -233.4, -65, TO.west, HIGH, 0, false); stand(r, s, -193.4, -65, TO.east, HIGH, 0, false); }
  else {
    for (const [px, pz, turn] of [[-233.6, -65, TO.west], [-193.4, -64.2, TO.east], [-193.4, -89.4, TO.east]] as const) stand(r, s, px, pz, turn, HIGH, 1.7);
    if (elaida) {
      desk.put('ring-table', DARK, 0, 0, 0, { shade: 1.35 }).put('heavy-chair', DARK, 0, 0, -4, { shade: 1.3 }).put('ivory-flame', IVORY, 0, 3.6, -5, { size: [1, 1.8, undefined], shade: 1.3 });
      for (const [i, px] of [-1.5, 0, 1.5].entries()) desk.put('lacquer-box', [RED, NAVY, LEAF][i], px, 2.55, 0.9, { shade: 0.8 });
      desk.put('inkstand', SILVER, -2.8, 2.55, 0.2).put('open-book', LINEN, 0, 2.55, -0.9, { turn: Math.PI }); for (const px of [-2, 2]) desk.put('chair', 'wood', px, 0, 5, { turn: Math.PI });
      s.put('plinth', WHITE, -202, 0, -87.5).put('tall-vase', WHITE, -202, 3.4, -87.5, { size: [1.1, 1.5, 1.1], shade: 1.1 }).put('cut-roses', RED, -202, 4.3, -87.5, { size: [2.4, 1.8, 2.4] });
      for (const [px, pz, turn, mat] of [[-222, -62.1, TO.front, `sail|${Biome.Hills}`], [-191.3, -79, TO.east, `sail|${Biome.Ocean}`]] as const) s.from(px, 5.4, pz, turn).put('picture-frame', GILT, 0, 0, 0.3, { size: [5.4, 4, undefined], shade: 1.15 }).put('painted-scene', mat, 0, 0.35, 0.34, { size: [4.7, 3.3, undefined] });
      runner(s, -222, -206, -76, -66, `sail|${Biome.Forest}`, GOLD);
    } else if (egwene) {
      const late = now >= SETTLED;
      desk.put(late ? 'carved-table' : 'trestle-table', 'wood', 0, 0, 0, { shade: 1.15, size: [late ? 8.6 : 6.4, undefined, late ? 4.2 : 3] }).put('high-chair', 'wood', 0, 0, -3.8, { shade: 1.1 }).put('inkstand', SILVER, -1.6, 2.55, 0).put('open-book', LINEN, 0.3, 2.55, -0.6, { turn: Math.PI });
      for (const px of late ? [-3.4, 3.4] : [-2.5, 2.5]) { desk.put('bearer-lamp', 'metal', px, 2.55, 0, { shade: 1.15 }).put('candle-flame', 'glow', px, 4.15, 0.03, { size: [0.2, 0.5, 0.2] }); r.light(-214.3 + px, HIGH + 5.2, -79, 1); }
      if (late) for (const z of [-88, -82, -76]) books(s, -192, z, TO.east, 5, 5.4); else s.put('shelves', 'wood', -192, 0, -84, { turn: Q });
      if (now >= RUGS) { s.put('rug', LEAF, -214, 0, -70.6, { size: [15, undefined, 9], shade: 1 }); }
      for (const px of [-2.2, 2.2]) desk.put('chair', 'wood', px, 0, 5, { turn: Math.PI + px * 0.1 });
    } else {
      // Siuan Sanche, a fisherman's daughter from Tear.
      s.put('rug', `sail|${Biome.Ocean}`, -214.3, 0, -70.4, { size: [8, undefined, 5.2], shade: 0.95 });
      desk.put('trestle-table', 'wood', 0, 0, 0, { size: [6.2, undefined, 2.8], shade: 1.05 }).put('high-chair', 'wood', 0, 0, -3.6).put('chest', DARK, 1.9, 2.5, 0.2, { size: [1.5, 0.8, 1], shade: 0.7 }).put('inkstand', SILVER, -1.2, 2.5, 0.2); lampOn(r, s, -216.6, 2.5, -80, HIGH, 1.1);
      s.put('chair', 'wood', -211.4, 0, -74, { turn: Math.PI - 0.3 });
      for (const [i, [px, pz]] of ([[-228, -66.4], [-223.4, -65.8], [-218.8, -66.4], [-199.5, -72], [-197.6, -78], [-199.5, -84]] as const).entries()) { const o = s.from(px, 0, pz, i < 3 ? Math.PI : Q); o.put('book-stand', 'wood', 0, 0, 0, { shade: 1.05 }).put('open-book', [LINEN, LINEN, `sail|${Biome.Steppe}` as Mat][i % 3], 0, 3.45, 0.02); }
      lampOn(r, hearth, -3.6, 7.3, 2.3, 0, 0); r.light(-233, HIGH + 9, -80.4, 0.7);
      hearth.put('boats-drawing', LINEN, 0, 9, 1.95, { size: [3.2, 2.3, undefined], shade: 1.1 });
    }
  }
  // Her own rooms.
  r.room({ id: 'sitting', name: 'The Amyrlin’s sitting room', part: 'amyrlin', x: xs.sitting, z: back, y: [HIGH, top], floor: boards, walls: plain, ceiling: marble });
  way(r, -190.7, -69.2, Q, HIGH, 4.4, 9, 'wood', 0);
  for (const x of [-bayAt(2) - OFF, -bayAt(2) + OFF, -bayAt(1) - OFF]) tallWindow(x, 'sitting');
  const d = r.on('sitting'), green = d.from(-173, 0, -62, TO.front); green.put('kandori-hearth', GREEN, 0, 0, 0, { size: [9, 14, 3.6], shade: 1.1 }); if (!bare) fire(r, green, -173, -62, TO.front, HIGH, 1, 2.5, 3); d.put('rug', `sail|${Biome.Forest}`, -173, 0, -76, { size: [18, undefined, 12], shade: 1.1 });
  for (const [px, t] of [[-184.6, LEAF], [-161.4, `sail|${Biome.Forest}` as Mat]] as const) tapestry(d, px, -62.05, TO.front, t, LINEN, 8, 11, 3);
  for (const [px, pz, turn] of [[-178.4, -72.4, 0.5], [-167.6, -72.4, -0.5]] as const) { d.put('high-chair', 'wood', px, 0, pz, { turn, shade: 1.15 }); } d.put('round-table', 'wood', -173, 0, -75, { size: [3, 2.2, 3], shade: 1.15 }); d.put('tall-vase', WHITE, -173, 2.2, -75, { size: [0.7, 0.9, 0.7] });
  stand(r, d, -188.6, -88, TO.west, HIGH, 1.6, !bare); stand(r, d, -157.2, -88, TO.east, HIGH, 1.6, !bare); books(d, -156.8, -77, TO.east, 5, 6);
  r.room({ id: 'bedroom', name: 'The Amyrlin’s bedroom', part: 'amyrlin', x: xs.bed, z: back, y: [HIGH, top], floor: boards, walls: plain, ceiling: marble });
  way(r, -155.5, -67, Q, HIGH, 4, 8.6, 'wood', 0);
  for (const x of [-bayAt(1) + OFF, -bayAt(0) - OFF, -bayAt(0) + OFF]) tallWindow(x, 'bedroom');
  const e = r.on('bedroom'), bed = e.from(-126.2, 0, -76, Q); bed.put('four-poster', 'wood', 0, 0, 0, { shade: 1.2 }).put('bedding', LINEN, 0, 1.1, 0.05).put('comforter', egwene ? LEAF : elaida ? RED : `sail|${Biome.Ocean}`, 0, 0.95, 1.05);
  e.put('chest', DARK, -152.6, 0, -80, { turn: -Q, size: [5, 2.4, 2.2] }).put('washstand', 'wood', -136, 0, -63.2, { turn: Math.PI }).put('pitcher-and-basin', WHITE, -136, 2.56, -63.2, { turn: Math.PI }).put('rug', `sail|${Biome.Ocean}`, -140, 0, -76, { size: [10, undefined, 7] }); stand(r, e, -123.6, -65, TO.east, HIGH, 1.8, !bare); stand(r, e, -153.6, -74, TO.west, HIGH, 1.5, !bare); tapestry(e, -146, -62.05, TO.front, NAVY, LINEN, 8, 11, 3);
}

// ---------- The galleries of the Accepted and of the novices ----------
/** A hollow in a wing, `s` its side, with the gallery `k` open to walk on. */
function gallery(r: Rooms, id: string, name: string, part: string, s: 1 | -1, k: number, floor: Finish, cells: readonly (readonly [bay: number, side: 1 | -1])[]) {
  const { from, to, half } = WELLS, x0 = s > 0 ? from : -to, x1 = s > 0 ? to : -from, y = k * 10 + 0.7, deep = 5, mx = (x0 + x1) / 2;
  r.room({ id, name, part, x: [x0, x1], z: [-half, half], y: [0, 150], floor, walls: { ...plain, size: 6 }, ceiling: plain, sky: true });
  const b = r.on(id), open = (i: number, t: 1 | -1) => cells.some(([j, u]) => j === i && u === t);
  for (const t of [1, -1] as const) {
    const wall = b.from(mx, 0, t * half, t > 0 ? Math.PI : 0), end = b.from(t > 0 ? x1 : x0, 0, 0, t > 0 ? Q : -Q);
    for (let g = 1; g < 6; g++) { for (let i = 0; i < 9; i++) wall.put('gallery-walk', WHITE, -48 + i * 12, g * 10, 0, { shade: 0.99 }); for (let i = 0; i < 4; i++) end.put('gallery-walk', WHITE, -18.75 + i * 12.5, g * 10, 0, { size: [12.5, undefined, undefined], shade: 0.97 }); }
    for (let g = 2; g < 5; g++) for (const [o, n, w] of [[wall, 9, 12], [end, 4, 12.5]] as const) for (let i = 0; i < n; i++) o.put('gallery-far', WHITE, (i - (n - 1) / 2) * w, g * 30, 0, { size: [w, undefined, undefined], shade: 0.98 }).put('gallery-far-doors', 'wood', (i - (n - 1) / 2) * w, g * 30, 0, { size: [w, undefined, undefined] });
    for (let g = 0; g < 6; g++) for (let i = 0; i < 4; i++) if (g || i === 0 || i === 3) end.put('plain-door', 'wood', -18.75 + i * 12.5, g * 10 + (g ? 0.7 : 0), 0.02, { shade: 1.15 });
    for (let i = 0; i < 10; i++) wall.put('box', WHITE, -53.5 + i * 11.9, 0, 4.5, { size: [1, 10, 1], shade: 0.96 });
    for (let g = 0; g < 6; g++) for (let i = 0; i < 9; i++) if (!(g === k && open(t > 0 ? 8 - i : i, t))) wall.put('plain-door', 'wood', -48 + i * 12, g * 10 + (g ? 0.7 : 0), 0.02, { shade: 1.15 });
  }
  // What one walks on up there, and a rail to keep one from falling.
  const go = (x: Span, z: Span, up: '+x' | '+z', rails?: readonly [boolean, boolean]) => r.climb({ x, z, y: [y, y], up, mat: WHITE, smooth: true, unseen: true, thick: 0.7, ...(rails && { rails }) });
  for (const t of [1, -1]) { go([x0 + deep, x1 - deep], t > 0 ? [half - deep, half] : [-half, -half + deep], '+x', t > 0 ? [true, false] : [false, true]); for (const x of [[x0, x0 + deep], [x1 - deep, x1]] as Span[]) go(x, t > 0 ? [half - deep, half] : [-half, -half + deep], '+x'); }
  go([x0, x0 + deep], [-half + deep, half - deep], '+z', [false, true]); go([x1 - deep, x1], [-half + deep, half - deep], '+z', [true, false]);
  return { b, y, x: (i: number) => x0 + 6 + 12 * i };
}
function accepted(r: Rooms) {
  const cells = [[3, -1], [5, -1], [4, 1]] as const, { b, y, x } = gallery(r, 'accepted', 'The Accepted’s gallery', 'accepted', -1, 4, { mat: GRASS, shade: 0.9, size: 6 }, cells);
  r.rooms[r.rooms.length - 1].spot = [-214, -26, Q, y];
  way(r, -210.5, -25, Q, HIGH, 7, 8.6); // from the Amyrlin's corridor
  for (const [px, pz, k] of [[-284, -12, 1], [-264, 9, 1.2], [-246, -10, 0.9], [-300, 12, 0.8], [-228, 12, 1]] as const) b.put('bush', 'leaf', px, 0, pz, { size: [8 * k, 9 * k, 8 * k], turn: px, shade: 0.7 });
  for (const [px, pz] of [[-274, 2], [-255, -3]] as const) b.put('bench', WHITE, px, 0, pz, { turn: px });
  for (const [n, [i, t]] of cells.entries()) {
    const id = `accepted-${n + 1}`, cx = x(i), z0 = t * 30.6, z1 = t * 43;
    r.room({ id, name: 'An Accepted’s room', part: 'accepted-rooms', x: [cx - 5.6, cx + 5.6], z: z0 < z1 ? [z0, z1] : [z1, z0], y: [y, y + 8.8], floor: scrubbed, walls: plain, ceiling: plain });
    r.door({ at: [cx, t * 30.3], turn: 0, w: 3, h: 6.8, y, mat: 'wood', trim: 'wood' });
    const c = r.on(id), inward = t > 0 ? TO.front : TO.back, e = c.from(cx, 0, z1, inward);
    e.put('wall-bed', 'wood', -1.9, 0, 0, { shade: 1.2, size: [6.8, undefined, 3.2] }).put('wall-bed-bedding', LINEN, -1.9, 1.3, 0.1, { size: [6.4, undefined, 2.9] }).put('washstand', 'wood', 4, 0, 0.9, { shade: 1.15 }).put('pitcher-and-basin', WHITE, 4, 2.56, 0.9);
    const h = c.from(cx + 5.6, 0, t * 36, Q); h.put('small-hearth', 'stone', 0, 0, 0, { size: [4.4, 8.7, 1.7], shade: 1 }); fire(r, h, cx + 5.6, t * 36, Q, y, 0.62, 1.7, 1.3);
    for (const [u, v, turn] of [[1.2, 34, -0.8], [1.3, 38, -2.2]] as const) c.put('high-chair', 'wood', cx + u, 0, t * v, { turn: t > 0 ? turn : Math.PI - turn, size: [2, 3.8, 2], shade: 1.1 });
    c.put('round-table', 'wood', cx - 3.9, 0, t * 33.4, { size: [2.4, 2.4, 2.4], shade: 1.15 }); lampOn(r, c, cx - 3.9, 2.4, t * 33.4, y, 0.8); c.put('rug', [LEAF, NAVY, RED][n], cx - 0.5, 0, t * 36, { size: [5, undefined, 3.4], turn: Q }); c.from(cx - 5.6, 0, t * 37.4, -Q).put('pegs', 'wood', 0, 5, 0).put('hung-cloth', LINEN, -1, 1.3, 0.2).put('hung-cloth', LINEN, 0.6, 1.3, 0.2, { shade: 0.95 });
  }
}
function novices(r: Rooms) {
  const cells = [[2, -1], [4, -1], [6, 1]] as const, { b, y, x } = gallery(r, 'novices', 'The Novices’ Court', 'novices', 1, 3, { ...slabs, size: 4 }, cells);
  r.rooms[r.rooms.length - 1].spot = [214, 25, -Q];
  for (const [px, pz] of [[240, 0], [290, 0]] as const) { b.put('bench', WHITE, px, 0, pz - 6).put('bench', WHITE, px, 0, pz + 6, { turn: Math.PI }); } b.put('bush', 'leaf', 265, 0, 0, { size: [11, 13, 11], shade: 0.8 });
  for (const [n, [i, t]] of cells.entries()) {
    const id = `novice-${n + 1}`, cx = x(i), z0 = t * 30.6, z1 = t * 39.6, white: Finish = { mat: WHITE, shade: 1.02, size: 2.6 };
    r.room({ id, name: 'A novice’s room', part: 'novice-rooms', x: [cx - 4, cx + 4], z: z0 < z1 ? [z0, z1] : [z1, z0], y: [y, y + 8.2], floor: scrubbed, walls: white, ceiling: white });
    r.door({ at: [cx, t * 30.3], turn: 0, w: 3, h: 6.8, y, mat: 'wood', trim: 'wood' });
    const c = r.on(id), e = c.from(cx, 0, z1, t > 0 ? TO.front : TO.back), w = c.from(cx - 4, 0, t * 34.4, -Q);
    e.put('wall-bed', 'wood', -0.6, 0, 0, { shade: 1.2, size: [6.6, undefined, 2.6] }).put('wall-bed-bedding', LINEN, -0.6, 1.3, 0.1); w.put('pegs', 'wood', 0, 5.2, 0, { shade: 1.1 }).put('hung-cloth', LINEN, -1, 1.5, 0.2).put('box', 'wood', 0, 6.4, 0.35, { size: [3, 0.1, 0.7] });
    c.put('washstand', 'wood', cx + 3.1, 0, t * 33.2, { turn: Q, size: [2, 2.5, 1.4], shade: 1.1 }).put('pitcher-and-basin', WHITE, cx + 3.1, 2.48, t * 33.2, { turn: Q }); c.put('stool', 'wood', cx + 2.4, 0, t * 35.7); c.put('candlestick', 'metal', cx - 3.6, 6.5, t * 33.6).put('candle-flame', 'glow', cx - 3.6, 7.45, t * 33.6); r.light(cx - 3, y + 7, t * 33.8, 0.9);
  }
}

// ---------- The Mistress of Novices ----------
function mistress(r: Rooms) {
  r.room({ id: 'novices-corridor', name: 'The way to the novices', part: 'mistress', x: [35, 210], z: [20, 36], y: [MID, MID + 11], floor: pale, walls: marble, ceiling: { ...marble, shade: 0.96 }, vault: { rise: 6, along: 'x' } });
  way(r, 34.5, 27, -Q, MID, 10, 13); way(r, 210.5, 25, -Q, MID, 8, 9);
  const c = r.on('novices-corridor'); for (let i = 0; i < 8; i++) { stand(r, c, 46 + i * 22, 21.1, TO.back, MID, 2); if (i % 2 === 0) tapestry(c, 57 + i * 22, 20.05, TO.back, SEVEN[(i + 1) % 7][0], LINEN, 9, 8.6, 1.6); }
  r.room({ id: 'mistress', name: 'The study of the Mistress of Novices', part: 'mistress', spot: [159, 38.6, 0], x: [150, 168], z: [36.6, 54], y: [MID, MID + 9.6], floor: boards, walls: { mat: DARK, shade: 0.75, size: 3 }, ceiling: { ...plain, shade: 0.8 } });
  r.door({ at: [159, 36.3], turn: 0, w: 3.6, h: 7.4, y: MID, mat: DARK, trim: DARK, shade: 0.9 });
  const b = r.on('mistress'), walls: readonly (readonly [number, number, number])[] = [...[152.25, 156.75, 161.25, 165.75].map((x) => [x, 54, TO.front] as const), ...[38.8, 43.1, 47.4, 51.7].flatMap((z) => [[150, z, TO.west], [168, z, TO.east]] as const), [153.3, 36.6, TO.back], [164.8, 36.6, TO.back]];
  for (const [x, z, t] of walls) b.from(x, 0, z, t).put('dark-panel', DARK, 0, 0, 0, { size: [4.3, 9.3, undefined], shade: 0.85 });
  b.put('trestle-table', DARK, 159, 0, 47, { size: [6.4, undefined, 3], shade: 0.9 }).put('chair', DARK, 159, 0, 50.2, { turn: Math.PI, shade: 0.9 }).put('open-book', LINEN, 159.4, 2.5, 47.4, { turn: Math.PI }).put('inkstand', SILVER, 161, 2.5, 47); lampOn(r, b, 156.6, 2.5, 47, MID, 1.3);
  b.put('stool', DARK, 157, 0, 43).put('chair', DARK, 161.4, 0, 43, { shade: 0.9 }); const h = b.from(150, 0, 47.5, TO.west); h.put('small-hearth', 'stone', 0, 0, 0, { size: [5, 9.4, 1.9], shade: 0.75 }); fire(r, h, 150, 47.5, TO.west, MID, 0.8, 1.9, 2); books(b, 167.2, 49, TO.east, 5); lampOn(r, h, 1.6, 5.7, 1.1, 0, 0); r.light(152, MID + 7, 49, 0.5); b.put('dresser', DARK, 166.6, 0, 42.2, { turn: Q, shade: 0.9 });
  b.from(160, 4.2, 53.9, TO.front).put('picture-frame', 'wood', 0, 0, 0.2, { size: [2.6, 3.4, undefined], shade: 1.1 }).put('box', SILVER, 0, 0.35, 0.25, { size: [2, 2.7, 0.04], shade: 1.4 }); // a mirror with little gilt left on it
}

// ---------- The kitchens ----------
function kitchens(r: Rooms) {
  const z0 = -95;
  r.room({ id: 'kitchen-way', name: 'The way to the kitchens', part: 'kitchen', x: [-34, 123], z: [-50, -35], y: [0, 12], floor: pale, walls: plain, ceiling: plain });
  way(r, -27, -34.5, 0, 0, 9, 10);
  const w = r.on('kitchen-way'); for (let i = 0; i < 6; i++) sconce(r, w, -10 + i * 24, -50, TO.back, 0, 7, 1.7);
  r.room({ id: 'kitchen', name: 'The main kitchen', part: 'kitchen', spot: [131, -48, -Q], x: [124, 210], z: [-92, -21], y: [0, 22], floor: slabs, walls: { ...plain, size: 4 }, ceiling: { ...plain, shade: 0.9, size: 5 } });
  way(r, 123.5, -42, Q, 0, 8, 10);
  r.door({ at: [YARD_DOOR.x, -93.5], turn: Math.PI, w: YARD_DOOR.w, h: YARD_DOOR.h, y: 0.3, out: 1.6, mat: WHITE, trim: 'wood', leaf: { part: 'door-leaf', mat: 'wood', out: 1, size: [YARD_DOOR.w, YARD_DOOR.h], shade: 1.1 } });
  for (const i of [1, 2, 3]) r.window({ at: [bayAt(i), z0 + 1.5], turn: Math.PI, w: 8.4, h: 13, y: 4, out: 1.35, mat: WHITE, panes: [4, 5] });
  const k = r.on('kitchen');
  for (const [x, z, turn, roast] of [[124, -62, TO.west, 1], [124, -80, TO.west, 0], [210, -76, TO.east, 1], [210, -56, TO.east, 0], [210, -36, TO.east, 0], [140, -21, TO.front, 0], [196, -21, TO.front, 1]] as const) {
    const o = k.from(x, 0, z, turn); o.put('great-hearth', 'stone', 0, 0, 0, { size: [15, 12, 4.2], shade: 0.95 }); fire(r, o, x, z, turn, 0, 1.7, 4.2, 4.4);
    if (roast) o.put('spit-roast', IRON, 0, 0, 5.6, { shade: 1.1, size: [12, undefined, undefined] }); else for (const u of [-2, 2]) o.put('kettle', IRON, u, 2.4, 2.8, { size: [1.6, 1.5, 1.4] });
  }
  k.from(124, 0, -71.2, TO.west).put('dog-wheel', `sail|${Biome.Steppe}`, 0, 1.2, 1, { shade: 0.9 });
  k.from(168, 0, -21, TO.front).put('bread-ovens', `wall|${Biome.Rock}`, 0, 0, 0, { size: [13, 9, 3.6], shade: 0.9 });
  for (const x of [148, 167, 186]) for (const z of [-73, -55, -38]) { k.put('trestle-table', PINE, x, 0, z, { size: [13, 2.8, 4.4], shade: 1.45 }); const turns = Math.round(x + z) % 3; for (const [u, part, mat] of turns === 0 ? [[-4.6, 'loaf', `sail|${Biome.Steppe}`], [-3, 'loaf', `sail|${Biome.Steppe}`], [0, 'bowl', WHITE], [3, 'crock', `wall|${Biome.Rock}`]] as const : turns === 1 ? [[-4, 'crock', `wall|${Biome.Rock}`], [-1, 'plate', WHITE], [1.5, 'plate', WHITE], [4.4, 'jar', 'sail|green']] as const : [[-4, 'bowl', WHITE], [0, 'loaf', `sail|${Biome.Steppe}`], [2.4, 'bowl', `wall|${Biome.Rock}`], [4.6, 'mug', SILVER]] as const) k.put(part, mat as Mat, x + u, 2.8, z + ((Math.round(u) % 2) * 0.6)); }
  for (const [x, z, t] of [[146, -91.8, TO.back], [185, -91.8, TO.back], [209.8, -46, TO.east], [124.2, -52, TO.west]] as const) { const o = k.from(x, 0, z, t); o.put('pot-rail', 'metal', 0, 7.6, 0.1, { shade: 1.05 }).put('hung-herbs', 'leaf', -3.6, 8.2, 0.4).put('hung-herbs', `leaf|${Biome.Steppe}`, 3.6, 8.2, 0.4); }
  for (const [x, z] of [[157, -46], [177, -64]] as const) ringLamp(r, k, x, 12.5, z, 22, 0, 4);
  // Where the novices and the Accepted eat.
  r.room({ id: 'dining', name: 'The novices’ dining hall', part: 'dining', spot: [167, 86, Math.PI], x: [124, 210], z: [-20, 92], y: [0, 22], floor: ajahs(3.4), walls: { mat: WHITE, shade: 1.02, size: 4 }, ceiling: { ...plain, shade: 0.95, size: 5 } });
  way(r, 153, -20.5, 0, 0, 7, 10); way(r, 210.5, 0, -Q, 0, 10, 12);
  for (const i of [1, 2, 3]) r.window({ at: [bayAt(i), 93.5], turn: 0, w: 8.4, h: 13, y: 4, out: 1.35, mat: WHITE, panes: [4, 5] });
  const d = r.on('dining');
  for (let j = 0; j < 7; j++) for (const x of [134, 149.5, 184.5, 200]) { const z = -5 + j * 13.4; if (x === 200 && Math.abs(z) < 9) continue; d.put('trestle-table', 'wood', x, 0, z, { size: [9, 2.5, 3.2], shade: 1.1 }); for (const t of [-1, 1]) for (const u of [-2.3, 2.3]) d.put('long-bench', 'wood', x + u, 0, z + t * 2.7, { size: [4, undefined, 1], shade: 1.05 }); if ((j + Math.round(x)) % 2) d.put('bowl', WHITE, x - 2, 2.5, z + 0.6).put('mug', SILVER, x + 1.6, 2.5, z - 0.7).put('loaf', `sail|${Biome.Steppe}`, x, 2.5, z); }
  for (let j = 0; j < 4; j++) { stand(r, d, 125.6, 1 + j * 26, TO.west, 0, 2.4); stand(r, d, 208.4, 15 + j * 24, TO.east, 0, 2.4); } for (const z of [14, 44, 72]) ringLamp(r, d, 167, 12.5, z, 22, 0, 5);
  // And a back way to the Accepted's garden.
  r.room({ id: 'garden-way', name: 'A back corridor', part: 'garden', x: [-210, -35], z: [-34, -20], y: [0, 11], floor: pale, walls: plain, ceiling: plain });
  way(r, -34.5, -27, Q, 0, 8, 9.6); way(r, -210.5, -25, Q, 0, 7, 9);
  const g = r.on('garden-way'); for (let i = 0; i < 7; i++) sconce(r, g, -48 - i * 25, i % 2 ? -34 : -20, i % 2 ? TO.back : TO.front, 0, 7, 1.7); for (let i = 0; i < 4; i++) g.from(-66 - i * 36, 0, -34, TO.back).put('plain-door', 'wood', 0, 0, 0.02, { shade: 1 });
}

// ---------- Below the ground ----------
function below(r: Rooms, now: number) {
  const west = -34.5, z: Span = [-34, -20];
  r.room({ id: 'stores', name: 'A storeroom', part: 'stores', x: [-120, -35], z: [-62, -20], y: [-20, -8], floor: rough, walls: rock, ceiling: { ...rock, shade: 0.5 } });
  way(r, west, -27, Q, -20, 8, 9.6);
  const s = r.on('stores'); for (const [x, pz] of [[-46, -40], [-62, -40], [-78, -40], [-94, -40]] as const) for (const t of [0, 1]) s.put('cask-rack', 'wood', x, 0, pz - t * 4, { turn: t ? Math.PI : 0 }); for (let i = 0; i < 9; i++) s.put('chest', 'wood', -44 - i * 8.4, 0, -59.6, { shade: 0.85 + (i % 3) * 0.1, size: [4, 2.4 + (i % 2) * 0.5, 2.2] }); for (let i = 0; i < 6; i++) s.put('crock', `wall|${Biome.Rock}`, -117.8, 0, -56 + i * 3.2, { size: [1.6, 2, 1.6] }); for (const x of [-56, -84, -110]) { sconce(r, s, x, -20, TO.front, -20, 7, 1.8); sconce(r, s, x, -62, TO.back, -20, 7, 1.3); }
  for (const x of [-70, -102]) s.put('clustered-column', 'stone', x, 0, -31, { size: [3.4, 12, 3.4], shade: 0.7 });

  // The cells.
  const y = -40; r.room({ id: 'cells', name: 'The cells', part: 'cells', spot: [-22, -40, -Q], x: [-34, 74], z: [-46, -35], y: [y, y + 9.5], floor: rough, walls: rock, ceiling: { ...rock, shade: 0.5 } });
  way(r, -27, -34.5, 0, y, 7, 8.4);
  const c = r.on('cells'); for (const x of [-4, 24, 52]) sconce(r, c, x, -35, TO.front, y, 6.4, 1.6); for (const x of [-22, 37, 64]) c.from(x, 0, -46, TO.back).put('door', DARK, 0, 0, 0, { size: [4, 7.4, undefined], shade: 0.7 }); for (const x of [-26, 10]) c.put('stool', 'wood', x, 0, -37); c.put('round-table', 'wood', 7, 0, -37.2, { size: [2.4, 2.4, 2.4], shade: 0.8 });
  for (const [i, x] of [2, 20].entries()) {
    const id = `cell-${i + 1}`; r.room({ id, name: 'A cell', part: 'cells', x: [x - 4.6, x + 4.6], z: [-57, -46.6], y: [y, y + 8.6], floor: rough, walls: rock, ceiling: { ...rock, shade: 0.5 } }); r.door({ at: [x, -46.3], turn: 0, w: 8, h: 8, y, mat: 'stone', shade: 0.65 });
    const o = r.on(id), gone = i === 1 && now >= MELTED; for (const t of [-1, 1]) o.put(gone ? 'melted-bars' : 'cell-bars', IRON, x + t * 2.7, 0, -46.3, { size: [2.6, 8, undefined], shade: 1.2, turn: t > 0 ? 0 : Math.PI });
    o.from(x, 0, -57, TO.back).put('wall-bed', 'wood', -1, 0, 0, { shade: 0.8 }).put('wall-bed-bedding', `sail|${Biome.Hills}`, -1, 1.3, 0.1, { shade: 0.7 }); o.put('stool', 'wood', x + 3.2, 0, -50.4); if (i) { o.put('chair', 'wood', x + 2.6, 0, -53, { turn: Q }); lampOn(r, o, x + 3.2, 2, -50.4, y, 0.6); }
  }

  // Where a novice is tested for Accepted.
  const a = -60; r.room({ id: 'arches-way', name: 'Far below the Tower', part: 'arches', x: [-71, -35], z, y: [a, a + 14], floor: rough, walls: { ...rock, shade: 0.8 }, ceiling: rock });
  r.door({ at: [west, -27], turn: Q, w: 10, h: 12, y: a, mat: 'stone', shade: 0.75 });
  const ring = (x: number, R: number, flat: number): [number, number][] => Array.from({ length: 24 }, (_, i): [number, number] => { const t = flat + ((Math.PI * 2 - 2 * flat) * i) / 23; return [x + R * Math.cos(t), -27 + R * Math.sin(t)]; }), smooth: Finish = { mat: `stone|${Biome.Ice}`, shade: 0.94, size: 3.4 };
  r.room({ id: 'arches', name: 'A round chamber, far below', part: 'arches', spot: [-76, -27, Q], plan: ring(-102, 30, 0.24), y: [a, a + 16], floor: { ...smooth, shade: 0.8, size: 3 }, walls: smooth, ceiling: smooth, vault: { rise: 15 } });
  r.door({ at: [-72, -27], turn: Q, w: 11, h: 12.5, y: a, mat: 'stone', shade: 0.9 });
  const h = r.on('arches-way'); for (const t of [-1, 1]) { h.from(-69.9, 0, -27 + t * 6.2, t > 0 ? 0 : Math.PI).put('tall-leaf', 'wood', 3.1 * t, 0, 0, { size: [5.8, 12.6, 0.8], shade: 0.7 }); } sconce(r, h, -50, -34, TO.back, a, 7, 1.8); sconce(r, h, -50, -20, TO.front, a, 7, 1.8);
  const o = r.on('arches').from(-102, 0, -27); o.put('silver-ring', `glow|${Biome.Ice}`, 0, 0, 0, { shade: 0.58, size: [10.4, 0.5, 10.4] });
  for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2 + 0.5, e = o.from(2.75 * Math.cos(t), 0.35, 2.75 * Math.sin(t), t + Q); e.put('silver-arch', `glow|${Biome.Ice}`, 0, 0, 0, { shade: 0.64 }).put('arch-flame', `glow|${Biome.Ice}`, 0, 0.3, 0, { shade: 1.35 }); }
  r.light(-102, a + 4, -20, 2.2); r.light(-102, a + 4, -34, 2.2); r.light(-94, a + 4, -27, 2.2);
  for (let i = 0; i < 10; i++) { const t = 0.55 + (i / 9) * (Math.PI * 2 - 1.1); stand(r, r.on('arches'), -102 + 27.4 * Math.cos(t), -27 + 27.4 * Math.sin(t), t + Q, a, 3); }
  o.put('trestle-table', 'wood', 8, 0, 15, { size: [6, 2.5, 2.6], turn: -0.5, shade: 1.05 }); for (const u of [-1.4, 0, 1.4]) o.from(8, 2.5, 15, -0.5).put('silver-chalice', SILVER, u, 0, 0, { shade: 1.2 });

  // And at the very bottom, where an Accepted is tested for the shawl.
  const d = -80; r.room({ id: 'ring-way', name: 'The lowest cellar', part: 'oval', x: [-151, -35], z, y: [d, d + 10], floor: rough, walls: rock, ceiling: { ...rock, shade: 0.5 } });
  r.door({ at: [west, -27], turn: Q, w: 8, h: 9, y: d, mat: 'stone', shade: 0.7 }); const v = r.on('ring-way'); for (let i = 0; i < 5; i++) sconce(r, v, -46 - i * 23, i % 2 ? -34 : -20, i % 2 ? TO.back : TO.front, d, 6.6, 1.5);
  r.room({ id: 'oval', name: 'The lowest chamber', part: 'oval', spot: [-156, -27, Q], plan: ring(-180, 28, 0.25), y: [d, d + 15], floor: { ...marble, size: 3, shade: 0.9 }, walls: marble, ceiling: marble, vault: { rise: 11 } });
  r.door({ at: [-152, -27], turn: Q, w: 8, h: 9, y: d, mat: WHITE });
  const u = r.on('oval').from(-180, 0, -27); for (const [i, m] of ([`glow|${Biome.Ocean}`, `glow|${Biome.Grassland}`, `glow|${Biome.Rock}`] as Mat[]).entries()) u.put(`oval-ring-${'abc'[i]}`, m, 0, 0, 0, { turn: Q, shade: 0.9 });
  r.light(-174, d + 4, -27, 1.6); r.light(-186, d + 4, -27, 1.6); for (let i = 0; i < 12; i++) { const t = 0.5 + (i / 11) * (Math.PI * 2 - 1); stand(r, r.on('oval'), -180 + 21 * Math.cos(t), -27 + 21 * Math.sin(t), t + Q, d, 2.6); }
}

export const inside: Inside = {
  turns: [ELAIDA, MOVED, MELTED, RAID, EGWENE, BLUE, GLAZED, SETTLED, RUGS, SEAT_GONE],
  says: [
    { what: 'In the corridors the floor tiles repeat the colours of the seven Ajahs, and lamps with mirrors behind their flames light the way between white walls and hangings.', basis: 'book', src: book('NS', 3, ['TDR', 13], ['CoT', 21]) },
    { what: 'The Hall of the Tower is a round room under a great dome. A platform with stairs along its front runs round it and holds the Sitters’ chairs, three to an Ajah, each painted in the colour it speaks for.', basis: 'book', src: book('ACoS', 32, ['TGS', 46]) },
    { what: 'Each of its tall, dark doors has a silver Flame inlaid in the wood. Across from them waits the Amyrlin Seat, carved all over with vines and painted in every Ajah’s colour.', basis: 'book', src: book('TDR', 22, ['TGS', 46]) },
    { what: 'Elaida had the blue taken off the Seat, and the Blue sisters’ chairs carried out. For a while only eighteen are left, spread wider so that the gap won’t show.', basis: 'book', src: book('ACoS', 32, ['TGS', 46]) },
    { what: 'The raid blew out the far wall, and the Seat had Dragonmount at its back until Egwene filled the hole with a rose window.', basis: 'book', src: book('TGS', 46, ['TGS', 'epilogue'], ['ToM', 14]) },
    { what: 'The Amyrlin’s study has a hearth of golden marble from Kandor, polished redstone on the floor, and walls of a pale striped wood with beasts and birds carved in it that nobody has ever met. Its tall windows look down on a garden that is hers alone.', basis: 'book', src: book('TDR', 12) },
    { what: 'What else is in there tells who sits in it. Siuan Sanche hung up one small drawing of fishing boats and worked at a plain table.', basis: 'book', src: book('TDR', 12) },
    { what: 'Elaida brought in a table carved with rings linked by threes, and lined up her lacquer boxes on it. Later she moved higher up the Tower and left these rooms bare.', basis: 'book', src: book('TFoH', 'prologue', ['LoC', 7], ['CoT', 21]) },
    { what: 'Egwene began with a desk and two bronze lamps on it, each a woman with a flame between her hands. By and by there were shelves of books, and rugs of green and gold.', basis: 'book', src: book('TGS', 'epilogue', ['ToM', 5], ['ToM', 33]) },
    { what: 'A novice sleeps in a little white room without a window, in a bed built against the wall. There is a stool with three legs, and the floorboards are almost white from her own scrubbing.', basis: 'book', src: book('TDR', 13) },
    { what: 'The Accepted have more space, a small rug and a fire of their own.', basis: 'book', src: book('TDR', 16) },
    { what: 'Dark panels and plain, stout furniture fill the small study of the Mistress of Novices. Hardly any gilt is left on the frame of her mirror, and generations of girls in trouble have stared at it.', basis: 'book', src: book('NS', 5, ['TFoH', 15], ['KoD', 'prologue']) },
    { what: 'Novices eat beside the main kitchen, in a large white room whose tables have place for six or eight on small benches.', basis: 'book', src: book('KoD', 24) },
    { what: 'Far below the ground three arches of silver touch on a silver ring, each just high enough to walk under, and the light between them flickers. This is where a novice is tested for Accepted.', basis: 'book', src: book('TGH', 23) },
    { what: 'In the bedrock under the Tower an oval ring balances on its narrow end with nothing to hold it up, and its colours never stay the same. Whoever wants the shawl has to step through it.', basis: 'book', src: book('NS', 9) },
    { what: 'Leane Sharif’s cell has iron bars, until the day they melt and run.', basis: 'book', src: book('TGS', 6) },
    { what: 'Corridors and ramps wind up through the Tower in spirals. Ours is one square ramp from the lowest cellar to the Amyrlin’s floor.', basis: 'inferred', src: book('NS', 7, ['TDR', 13], ['TDR', 15]), why: 'People in the books climb them every day, and no book says how many there are or how they join.' },
    { what: 'The Hall lies at the end of the west wing, and its doors face east.', basis: 'inferred', src: book('TGS', 46), why: 'Through the hole in its far wall one sees Dragonmount, which lies west of the city.' },
    { what: 'How the other rooms lie to one another, the colours of carpets and hangings that nobody describes, and the great silver Flame on the Hall’s wall before the raid.', basis: 'guess', why: 'The books name these rooms and never draw a plan. We kept to the floors and the distances that people walk in them. Only the cells differ: in the book each is a cage of its own with room to walk round it, and they lie less deep.' },
  ],
  build(r, now) { entrance(r); core(r); council(r, now); amyrlin(r, now); accepted(r); mistress(r); novices(r); kitchens(r); below(r, now); },
};
