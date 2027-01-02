// The rooms of the keep of Fal Dara, in the frame of keep.ts: its courts are 30 feet up, and its front door looks out towards +z.
//
// From the books: what each room holds, as `says` tells below, and some of what lies near what. The broad stairs lead up to the
// men's apartments; a room there looks down on an inner court, and the corridor by it on the outer one; the women's apartments
// are a building of their own, over the cells. The way from one room to the next beyond that is ours.
import { Biome } from '../../contracts';
import { at } from '../../story/when';
import { CROPS, DARK, WATER, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import type { Finish, Inside, Rooms, Span } from '../rooms';
import { hawkBanner } from './forts';
import { garrison } from './keep-people';

const Q = Math.PI / 2, IRON: Mat = `metal|${Biome.BlastedLands}`, STEEL: Mat = `metal|${Biome.Ice}`, LINEN: Mat = 'sail|white', GOLD: Mat = 'sail|gold', RED: Mat = 'sail|red', BLACK: Mat = 'sail|black', NAVY: Mat = 'sail|navy', GREEN: Mat = 'sail|green', PALE: Mat = 'sail|pale', SACK: Mat = `sail|${Biome.Steppe}`, TILED: Mat = `stone|${Biome.Ocean}`, WHITE: Mat = 'whitestone', STONE: Mat = `stone|${Biome.Ice}`;
/** Which way a thing looks whose back is to that wall: `back` is the one towards -z. */
const TO = { back: 0, front: Math.PI, east: Q, west: -Q } as const;

/** Agelmar rides out with his armour and comes home with it. In the night of the raid the cells are daubed, and when the city is given up nothing burns on any hearth. */
const RIDES = at('EotW', 48), HOME = at('EotW', 53), RAID = at('TGH', 6), SCRUBBED = at('TGH', 10), LEFT = at('AMoL', 13);

// ---------- Heights and finishes ----------
/** Floors: of the front door, of the men's apartments, of the women's apartments and of the storerooms and the cells below. */
export const DOOR_SILL = 31.1;
const LOW: Span = [DOOR_SILL, 42.6], UP: Span = [44, 57], WOMEN: Span = [54.5, 68], STORES: Span = [14, 25], CELLS: Span = [4, 14.5];
/** Where the windows are that keep.ts shows: slits in the long walls of the main hall, and in that of the women's apartments. */
const SLITS = { y: 48.42, h: 5.8 } as const, HERS = { y: 59.06, h: 5.8 } as const;
const wall: Finish = { mat: 'stone', lay: 'blocks', shade: 0.98, size: 2.2 }, smooth: Finish = { mat: 'stone', shade: 1, size: 3 }, flags: Finish = { mat: 'stone', lay: 'slabs', shade: 0.84, size: 3.2 }, beams: Finish = { mat: 'wood', lay: 'boards', shade: 0.8, size: 1.1 }, rock: Finish = { mat: 'stone', lay: 'blocks', shade: 0.66, size: 2 }, rough: Finish = { mat: 'stone', lay: 'slabs', shade: 0.6, size: 2.8 }, white: Finish = { mat: WHITE, shade: 1.02, size: 3 };

/** What burns, until nobody is left to light it. */
class Fires {
  constructor(private readonly r: Rooms, private readonly lit: boolean) {}
  light(x: number, y: number, z: number, strength: number) { if (this.lit) this.r.light(x, y, z, strength); }
  /** An oil lamp on a table or a shelf. */
  lamp(b: Raise, x: number, y: number, z: number, floor: number, strength = 1) { b.put('oil-lamp', IRON, x, y, z, { shade: 1.2 }); if (this.lit) b.put('lamp-glass', 'glow', x, y + 0.66, z); this.light(x, floor + y + 1.5, z, strength); }
  /** One on an iron bracket on a wall. */
  sconce(b: Raise, x: number, z: number, turn: number, floor: number, strength = 1.9, y = 7) {
    const o = b.from(x, 0, z, turn); o.put('box', IRON, 0, y - 0.2, 0.35, { size: [0.16, 0.16, 0.7] }).put('oil-lamp', IRON, 0, y, 0.7, { shade: 0.8 });
    if (this.lit) o.put('lamp-glass', 'glow', 0, y + 0.66, 0.7); this.light(x - 1.6 * Math.sin(turn), floor + y + 1.1, z + 1.6 * Math.cos(turn), strength);
  }
  /** An iron ring of six lamps on a chain. */
  ring(b: Raise, x: number, y: number, z: number, high: number, floor: number, strength: number) {
    b.put('box', IRON, x, y + 1, z, { size: [0.14, high - y - 1, 0.14] }); for (const t of [0, Q / 1.5, Q / 0.75]) b.put('box', IRON, x, y + 0.9, z, { size: [6, 0.16, 0.16], turn: t });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, u = x + 2.9 * Math.cos(a), v = z + 2.9 * Math.sin(a); b.put('oil-lamp', IRON, u, y + 1, v, { shade: 0.8 }); if (this.lit) b.put('lamp-glass', 'glow', u, y + 1.66, v); }
    this.light(x, floor + y - 0.6, z, strength);
  }
  /** A fire in a cup on a post. */
  flame(b: Raise, x: number, y: number, z: number, floor: number, strength: number) { if (this.lit) b.put('flames', 'glow', x, y, z, { size: [1.3, 1.5, 1] }); this.light(x, floor + y + 1.6, z, strength); }
  rush(b: Raise, x: number, z: number, turn: number, floor: number, strength = 1.7) { const o = b.from(x, 0, z, turn); o.put('rush-torch', 'wood', 0, 4.6, 0, { shade: 0.9 }); if (this.lit) o.put('flames', 'glow', 0, 6.9, 0.76, { size: [0.5, 1, 0.4] }); this.light(x - 1.7 * Math.sin(turn), floor + 7.6, z + 1.7 * Math.cos(turn), strength); }
  hearth(b: Raise, part: 'great-hearth' | 'small-hearth', x: number, z: number, turn: number, floor: number, strength: number, size?: readonly [number, number, number]) {
    const o = b.from(x, 0, z, turn), great = part === 'great-hearth', k = great ? (size?.[0] ?? 17) / 17 : 1, [out, back] = great ? [4.6, 2.2] : [2.4, 1.3];
    o.put(part, 'stone', 0, 0, 0, { size, shade: 0.92 }).put('fire-logs', 'wood', 0, 0.3, great ? 1.7 : 1, { size: great ? [7 * k, 1.9, 2.1] : [2.5, 1.1, 1.15], shade: 0.8 });
    if (this.lit) { o.put('flames', 'glow', 0, great ? 1.4 : 1, great ? 1.9 : 1.1, { size: great ? [6.4 * k, 2.8, 1.6] : [2.3, 1.7, 0.9] }); for (const [d, y, s] of [[back, great ? 3 : 2, strength * 0.3], [out, 2.4, strength]]) this.light(x - d * Math.sin(turn), floor + y, z + d * Math.cos(turn), s); }
  }
}

/** A way between two rooms: square and plain, or under a round arch. */
const way = (r: Rooms, x: number, z: number, turn: number, y: number, w = 4.6, h = 8, arch = 0) => r.door({ at: [x, z], turn, w, h, y, mat: 'stone', shade: 0.9, ...(arch && { arch }) });
/** A shut door, for a room that we know nothing of. */
const shut = (b: Raise, x: number, z: number, turn: number) => b.from(x, 0, z, turn).put('door-strapped', 'wood', 0, 0, 0.02, { size: [4.4, 7.8, undefined], shade: 0.95 });
/** One that stands open, folded back against the wall. */
const open = (b: Raise, x: number, z: number, turn: number, w = 4.4, h = 7.9) => b.from(x, 0, z, turn).put('door-leaf', 'wood', 0, 0, 0.12, { size: [w, h, 0.34], shade: 0.9 });
const slit = (r: Rooms, x: number, z: number, turn: number, { y, h }: { y: number; h: number }, w = 0.9) => r.window({ at: [x, z], turn, w, h, y, out: 1.8, mat: 'stone', shade: 1.05, bare: true });
const hanging = (b: Raise, x: number, z: number, turn: number, field: Mat, hem: Mat, w = 7, h = 9, y = 3) => { b.from(x, 0, z, turn).put('box', 'wood', 0, y + h, 0.16, { size: [w + 0.8, 0.22, 0.22], shade: 0.8 }).put('battle-cloth', field, 0, y, 0.06, { size: [w, h, 0.1] }).put('box', hem, 0, y + 0.1, 0.1, { size: [w, 0.8, 0.06] }); };
const screen = (b: Raise, x: number, z: number, turn: number, silk: Mat, paint: Mat) => b.from(x, 0, z, turn).put('screen-frame', DARK, 0, 0, 0, { shade: 0.9 }).put('screen-cloth', silk, 0, 0, 0).put('screen-cloth-hunt', paint, 0, 0, 0);
const carpet = (b: Raise, x: number, z: number, w: number, d: number, dye: Mat, edge: Mat, y = 0) => b.put('box', edge, x, y, z, { size: [w, 0.04, d], shade: 0.85 }).put('box', dye, x, y + 0.03, z, { size: [w - 1, 0.04, d - 1], shade: 0.95 });
/** A bed on its tiled stove, with its head against a wall. */
const bed = (b: Raise, x: number, z: number, turn: number, dye: Mat) => b.from(x, 0, z, turn).put('stove-bed', TILED, 0, 0, 3.6, { shade: 0.95 }).put('bedding', LINEN, 0, 1.6, 3.55, { size: [4.2, 1.3, 6.5] }).put('comforter', dye, 0, 1.55, 4.7, { size: [4.7, 1.45, 4] });

// ---------- The hall, its broad stairs, and the corridors of the men's apartments ----------
function hall(r: Rooms, f: Fires) {
  r.room({ id: 'hall', name: 'The entrance hall', part: 'hall', spot: [0, 27, Math.PI], x: [-32, 32], z: [-22, 31], y: [LOW[0], 62.5], floor: { ...flags, size: 4 }, walls: { ...wall, size: 2.6 }, ceiling: beams });
  r.door({ at: [0, 32.5], turn: 0, w: 5.9, h: 9, y: DOOR_SILL, out: 2.4, mat: 'stone', shade: 0.9, leaf: { part: 'door-leaf', mat: 'wood', out: 1.1, shade: 0.9, size: [5.9, 9] } });
  for (const x of [-22.2, 22.2]) slit(r, x, 32.5, 0, SLITS);
  r.climb({ x: [-26, 26], z: [-18, 3], y: [LOW[0], UP[0]], up: '-z', mat: 'stone', shade: 0.95 }).climb({ x: [-26, 26], z: [-22, -18], y: [UP[0], UP[0]], up: '-z', mat: 'stone', shade: 0.95, smooth: true });
  const b = r.on('hall');
  for (const s of [-1, 1]) {
    for (const z of [26, 11]) f.sconce(b, s * 32, z, s > 0 ? TO.east : TO.west, LOW[0], 2.4, 8);
    hanging(b, s * 32, 18.5, s > 0 ? TO.east : TO.west, s > 0 ? NAVY : GREEN, GOLD, 9, 13, 5);
    hawkBanner(b.from(s * 18, 0, -22, TO.back), 0, 16, 0.3, 0.72); // on the wall over the stairs
    b.put('box', 'stone', s * 27.2, 0, 4.2, { size: [2.4, 4.4, 2.4], shade: 1.1 }).put('brazier', IRON, s * 27.2, 4.4, 4.2, { size: [2, 2.4, 2], shade: 1.1 }); f.flame(b, s * 27.2, 6.3, 4.2, LOW[0], 4);
    screen(b, s * 24, 28.4, TO.front, PALE, s > 0 ? NAVY : DARK);
    b.put('long-bench', 'wood', s * 30.6, 0, 18.5, { turn: Q, size: [8, undefined, undefined] });
  }
  for (const [x, z] of [[-13, 17], [13, 17], [0, -2]] as const) f.ring(b, x, 15, z, 31.4, LOW[0], 7);
  way(r, 0, -22.3, 0, UP[0], 18, 11);
  for (const s of [-1, 1]) way(r, s * 29, -22.3, 0, LOW[0], 4.6, 8.4);

  // The corridors upstairs: one behind the stairs, and one at each side of the hall that leads to the front.
  r.room({ id: 'men', name: 'The men’s apartments', part: 'up', spot: [0, -24, Math.PI], x: [-97, 97], z: [-34, -22.6], y: UP, floor: flags, walls: wall, ceiling: beams });
  const c = r.on('men');
  for (const s of [-1, 1]) c.from(s * 13.6, 0, -22.7, TO.front).put('gate-leaf', IRON, 0, 0, 0.5, { size: [9, 11, 0.7], shade: 1.2 });
  for (const x of [-89, -58, -28, 28, 58, 89]) f.sconce(c, x, x % 2 ? -22.6 : -34, x % 2 ? TO.front : TO.back, UP[0], 2);
  for (const x of [-10, 10]) f.sconce(c, x, -34, TO.back, UP[0], 2);
  hanging(c, 0, -34, TO.back, RED, GOLD, 9, 8.6, 2.6); hanging(c, 72, -34, TO.back, GREEN, GOLD, 7, 8, 3); hanging(c, -58, -34, TO.back, NAVY, GOLD, 7, 8, 3);
  screen(c, 66, -23.8, TO.front, PALE, DARK); screen(c, -72, -23.8, TO.front, PALE, NAVY);
  for (const x of [-46, 46, 90]) shut(c, x, -34, TO.back); for (const x of [-90, 82]) shut(c, x, -22.6, TO.front);
  for (const s of [-1, 1]) {
    const id = s > 0 ? 'east' : 'west', x: Span = s > 0 ? [35.6, 45.6] : [-45.6, -35.6], m = s * 40.6;
    r.room({ id, name: s > 0 ? 'The corridor to the Lord’s study' : 'The corridor to the infirmary', part: 'up', x, z: [-22, 31], y: UP, floor: flags, walls: wall, ceiling: beams });
    way(r, m, -22.3, 0, UP[0], 7, 9.6, 3.5); slit(r, s * 44.4, 32.5, 0, SLITS);
    const o = r.on(id), inner = s * 35.6, t = s > 0 ? TO.west : TO.east;
    for (const z of [-12, 10, 25]) f.sconce(o, inner, z, t, UP[0], 1.9); hanging(o, inner, -1, t, s > 0 ? GOLD : NAVY, s > 0 ? BLACK : GOLD, 8, 8.4, 2.8);
  }
}

// ---------- Lord Agelmar's ----------
function lords(r: Rooms, f: Fires, now: number) {
  const away = now >= RIDES && now < HOME, x0 = 46.2, x1 = 92, zs: Span = [7, 31];
  r.room({ id: 'study', name: 'Lord Agelmar’s study', part: 'study', spot: [50, 19, -Q], x: [x0, x1], z: zs, y: UP, floor: flags, walls: wall, ceiling: beams });
  way(r, 45.9, 19, Q, UP[0], 4.6, 8); for (const x of [66.67, 88.9]) slit(r, x, 32.5, 0, SLITS);
  const b = r.on('study'); open(b, x0, 23.9, TO.west);
  // The tapestry takes up the whole wall at the end.
  const t = b.from(x1, 0, 19, TO.east), size = [23.6, 12.4, undefined] as const;
  for (const [part, mat, shade] of [['battle-cloth', `sail|${Biome.Steppe}`, 0.95], ['battle-peaks', `sail|${Biome.Ocean}`, 0.85], ['battle-trollocs', BLACK, 1.2], ['battle-riders', STEEL, 1.05], ['battle-border', GOLD, 0.9]] as [string, Mat, number][]) t.put(part, mat, 0, 0.3, 0.05, { size, shade });
  const arms = b.from(64, 0, zs[0], TO.back); arms.put('arms-rack', DARK, 0, 1, 0); arms.put('box', DARK, -6.5, 0, 1.1, { size: [3.2, 0.3, 2], shade: 0.8 });
  if (!away) { arms.put('arms-steel', STEEL, 0, 1, 0).put('kite-shield', `sail|${Biome.Ocean}`, -1, 1.5, 0.2, { size: [2.5, 4.1, 0.5] }).put('three-foxes', GOLD, -1, 1.5, 0.2, { size: [2.5, 4.1, 0.5] }).put('armor-suit', STEEL, -6.5, 0.3, 1.1, { shade: 0.95 }); }
  // His table, littered with maps, sheafs of paper and pens.
  const d = b.from(74, 0, 19, Q); d.put('trestle-table', DARK, 0, 0, 0, { size: [9.6, undefined, 3.9], shade: 1.05 }).put('high-chair', DARK, 0, 0, -3.9, { shade: 1.05 }).put('box', GOLD, 0, 2.37, 1.99, { size: [9.2, 0.07, 0.04] });
  for (const [i, [x, z, w, h, a]] of ([[-3, 0.3, 2.6, 1.7, 0.2], [-1.6, -0.7, 1.9, 1.3, -0.3], [0.2, 0.5, 2.8, 1.8, 0.08], [0.9, -0.9, 1.1, 0.8, 0.5], [2.4, -0.3, 1.2, 0.85, -0.2], [3.4, 0.9, 1, 0.75, 0.35]] as const).entries()) d.put('box', i % 2 ? LINEN : `sail|${Biome.Beach}`, x, 2.55 + i * 0.022, z, { size: [w, 0.02, h], turn: a, shade: 1 - 0.03 * i });
  for (const [x, z] of [[-4.2, -0.9], [3.9, -0.9]] as const) d.put('mug', DARK, x, 2.55, z, { size: [0.3, 0.3, 0.24], shade: 0.5 }).put('box', LINEN, x, 2.7, z, { size: [0.05, 0.8, 0.14], turn: 0.4 }); f.lamp(d, -2.4, 2.66, -1.3, 0, 0); f.light(75, UP[0] + 4.3, 21.4, 1.4);
  for (const z of [15.6, 22.4]) b.put('chair', DARK, 67, 0, z, { turn: -Q + (z > 19 ? 0.25 : -0.25), shade: 1.05 });
  b.put('chest', DARK, 54, 0, 29.8, { turn: Math.PI, size: [4.4, 2.3, 2], shade: 1 }); b.put('chair', DARK, 59.5, 0, 29.4, { turn: Math.PI, shade: 1 });
  for (const x of [50, 58]) f.sconce(b, x, zs[0], TO.back, UP[0], 2.3); for (const x of [72, 83]) f.sconce(b, x, zs[0], TO.back, UP[0], 2.6); f.sconce(b, 77.5, zs[1], TO.front, UP[0], 2.6);

  // Where he had them to dinner. The table is twelve strides long.
  r.room({ id: 'dining', name: 'The dining chamber', part: 'dining', spot: [49, -12, -Q], x: [x0, 97], z: [-21.4, 6.2], y: UP, floor: flags, walls: wall, ceiling: beams });
  way(r, 45.9, -14, Q, UP[0], 4.6, 8);
  const e = r.on('dining'); open(e, x0, -9.2, TO.west); f.hearth(e, 'great-hearth', 97, -7.6, TO.east, UP[0], 5, [19, 11, 4.2]);
  for (let i = 0; i < 4; i++) e.put('trestle-table', DARK, 54.5 + i * 9, 0, -7.6, { size: [9, 2.6, 4], shade: 0.95 + 0.04 * (i % 2) });
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) e.put('chair', DARK, 53.6 + i * 4.8, 0, -7.6 + s * 3.2, { turn: s > 0 ? Math.PI : 0, shade: 1 });
  for (let i = 0; i < 6; i++) { const x = 55 + i * 5.6, s = i % 2 ? 1 : -1; if (now < LEFT) e.put('plate', STEEL, x, 2.6, -7.6 + s * 1.3).put('mug', STEEL, x + 0.9, 2.6, -7.6 + s * 1.1); }
  e.put('loaf', SACK, 63, 2.6, -7.4).put('pitcher-and-basin', STEEL, 72, 2.6, -7.7, { size: [1.2, 1.1, 1] }).put('mantel-clock', DARK, 76, 2.6, -7.6, { size: [0.9, 0.5, 0.6] }); f.lamp(e, 58.5, 2.6, -7.6, UP[0], 1.1); f.lamp(e, 78.5, 2.6, -7.6, UP[0], 1.1);
  for (const x of [56, 72, 88]) { f.sconce(e, x, -21.4, TO.back, UP[0], 2.4); f.sconce(e, x, 6.2, TO.front, UP[0], 2.4); }
}

// ---------- Where the men sleep, and the infirmary ----------
function men(r: Rooms, f: Fires, now: number) {
  const z: Span = [-47, -34.6];
  r.room({ id: 'guest', name: 'A room in the men’s apartments', part: 'guest', spot: [20, -36, Math.PI + 0.4], x: [16.5, 34], z, y: UP, floor: flags, walls: smooth, ceiling: beams });
  way(r, 20.5, -34.3, 0, UP[0]); for (const x of [22.2, 28.4]) slit(r, x, -48.5, Math.PI, SLITS);
  const b = r.on('guest'); open(b, 25.2, -34.6, TO.front);
  bed(b, 34, -43.9, TO.east, NAVY); bed(b, 34, -37.7, TO.east, `sail|${Biome.Hills}`);
  b.put('wardrobe', DARK, 16.5, 0, -43.6, { turn: TO.west, shade: 1.1 }).put('washstand', 'wood', 25.2, 0, -46).put('pitcher-and-basin', STEEL, 25.2, 2.56, -46).put('chest', 'wood', 17.8, 0, -38.9, { turn: TO.west }); f.lamp(b, 17.8, 2, -38.9, UP[0], 1.5); f.sconce(b, 31, -34.6, TO.front, UP[0], 1.5);

  r.room({ id: 'warriors', name: 'Where the soldiers sleep', part: 'warriors', spot: [-49, -13, Q], x: [-97, -46.2], z: [-21.4, 6.2], y: UP, floor: flags, walls: wall, ceiling: beams });
  way(r, -45.9, -13, Q, UP[0]); const w = r.on('warriors'); f.hearth(w, 'great-hearth', -97, -7.6, TO.west, UP[0], 4.4, [15, 10.5, 3.8]);
  for (let i = 0; i < 6; i++) { const x = -87 + i * 7; bed(w, x, 6.2, TO.front, i % 2 ? NAVY : `sail|${Biome.Hills}`); w.put('chest', 'wood', x + 3.5, 0, 4.9, { turn: Math.PI, size: [2.1, 1.9, 1.6], shade: 0.9 + 0.05 * (i % 3) }); if (i < 4) { bed(w, x, -21.4, TO.back, i % 2 ? `sail|${Biome.Hills}` : NAVY); w.put('chest', 'wood', x + 3.5, 0, -20.3, { size: [2.1, 1.9, 1.6] }); } }
  if (now < LEFT) { for (const x of [-54.5, -62]) w.put('armor-suit', STEEL, x, 0, -19.8, { shade: x < -60 ? 0.85 : 0.95 }); w.put('arms-rack', DARK, -49.4, 1, -21.4, { size: [5, 8, undefined] }).put('arms-steel', STEEL, -50.2, 1, -21.4, { size: [6, 8, undefined], shade: 0.9 }); }
  w.put('round-table', 'wood', -70, 0, -7.6, { size: [4.4, 2.5, 4.4] }).put('stones-board', 'wood', -70, 2.5, -7.6).put('stones-laid', BLACK, -70, 2.66, -7.6); for (const s of [-1, 1]) w.put('stool', 'wood', -70 + s * 3.1, 0, -7.6); w.put('long-bench', 'wood', -84, 0, -11.4, { turn: 0.4 }).put('long-bench', 'wood', -84, 0, -3.6, { turn: -0.4 }); f.lamp(w, -71.3, 2.5, -8.6, UP[0], 1.4);
  for (const x of [-83.5, -62.5]) { f.sconce(w, x, 6.2, TO.front, UP[0], 1.9); } f.sconce(w, -66, -21.4, TO.back, UP[0], 1.9);

  r.room({ id: 'infirmary', name: 'The infirmary', part: 'infirmary', spot: [-49, 19, Q], x: [-97, -46.2], z: [6.8, 31], y: UP, floor: { mat: 'wood', lay: 'boards', shade: 1.15 }, walls: white, ceiling: { ...white, shade: 0.96 } });
  way(r, -45.9, 19, Q, UP[0]); for (const x of [-88.9, -66.67]) slit(r, x, 32.5, 0, SLITS);
  const i = r.on('infirmary'); for (let k = 0; k < 6; k++) { const x = -86 + k * 7; i.from(x, 0, 6.8, TO.back).put('stove-bed', TILED, 0, 0, 3.6, { shade: 1.05 }).put('bedding', LINEN, 0, 1.6, 3.55, { size: [4.2, 1.3, 6.5] }); if (k < 5) i.put('stool', 'wood', x + 3.5, 0, 8.6); }
  i.put('trestle-table', 'wood', -77, 0, 28.6, { size: [8, undefined, 2.8], shade: 1.1 }); for (const [x, part, mat] of [[-79.8, 'crock', WHITE], [-78.5, 'jar', GREEN], [-77.4, 'jar', NAVY], [-76, 'bowl', WHITE], [-74.6, 'pitcher-and-basin', WHITE]] as const) i.put(part, mat, x, 2.55, 28.6);
  i.put('shelves', 'wood', -58, 0, 31, { turn: Math.PI }).put('hung-herbs', 'leaf', -63, 8.4, 30.4).put('hung-herbs', CROPS[3], -61.6, 8.4, 30.4); for (const x of [-59, -58, -57]) for (const y of [1.7, 3.2, 4.7]) i.put('jar', [WHITE, GREEN, `wall|${Biome.Rock}`][Math.round(-x + y) % 3] as Mat, x, y, 30.5);
  slit(r, -98.5, 19, Q, { y: UP[0] + 0.6, h: 8.4 }, 6.4); f.light(-92, UP[0] + 7, 19, 2.2); // out to an archers' balcony
  for (const x of [-82.5, -68.5, -54.5]) f.sconce(i, x, 6.8, TO.back, UP[0], 1.7, 7.4); f.sconce(i, -72, 31, TO.front, UP[0], 2); f.sconce(i, -52, 31, TO.front, UP[0], 2);
}

// ---------- On the level of the courts ----------
function court(r: Rooms, f: Fires, now: number) {
  const y = LOW[0];
  r.room({ id: 'low', name: 'A corridor behind the hall', part: 'low', x: [-97, 97], z: [-34, -22.6], y: LOW, floor: flags, walls: wall, ceiling: { ...wall, shade: 0.9 } });
  const c = r.on('low'); for (const x of [-84, -56, -14, 14, 40, 84]) f.sconce(c, x, -22.6, TO.front, y, 2); for (const x of [-78, 26, 78]) f.sconce(c, x, -34, TO.back, y, 2);
  hanging(c, -4, -34, TO.back, NAVY, GOLD, 8, 7.4, 2.8); hanging(c, -66, -34, TO.back, GREEN, BLACK, 6.4, 7.4, 2.8); screen(c, 51, -32.8, TO.back, PALE, DARK); for (const x of [-90, 38, 66, 90]) shut(c, x, -34, TO.back);
  r.room({ id: 'passage', name: 'The way out to the small court', part: 'low', x: [4, 16], z: [-47, -34.6], y: LOW, floor: flags, walls: wall, ceiling: wall });
  way(r, 10, -34.3, 0, y, 5, 8.4); r.door({ at: [10, -48.5], turn: Math.PI, w: 4.4, h: 8, y, out: 2.3, mat: 'stone', shade: 0.9, leaf: { part: 'door-leaf', mat: 'wood', out: 1.1, shade: 0.9, size: [4.4, 8] } });
  const p = r.on('passage'); f.sconce(p, 4, -41, TO.west, y, 1.6); p.from(16, 0, -41, TO.east).put('pegs', 'wood', 0, 5.4, 0).put('hung-cloth', NAVY, -0.8, 1.7, 0.2).put('hung-cloth', SACK, 0.8, 1.7, 0.2);

  // The baths.
  r.room({ id: 'baths', name: 'The baths', part: 'baths', spot: [62, -20, 0], x: [36, 97], z: [-22, 31], y: LOW, floor: { mat: TILED, lay: 'tiles', mats: [TILED, WHITE], shade: 1, size: 1.6 }, walls: { mat: WHITE, shade: 0.74, size: 3 }, ceiling: { ...wall, shade: 0.85 } });
  way(r, 62, -22.3, 0, y, 4.6, 8); const b = r.on('baths');
  for (const [x, z, t] of [[51, 7, 0], [82, 7, 0]] as const) { b.put('pool-rim', STONE, x, 0, z, { size: [24, undefined, 32], turn: t, shade: 1.05 }); if (now < LEFT) b.put('box', WATER, x, 0.3, z, { size: [21.5, 0.75, 27.2], shade: 2.2 }); }
  for (let i = 0; i < 4; i++) { f.sconce(b, 36, -12 + i * 12, TO.west, y, 1.7); f.sconce(b, 97, -12 + i * 12, TO.east, y, 1.7); } for (const x of [50, 66, 82]) f.sconce(b, x, 31, TO.front, y, 1.7);
  for (const x of [44, 78, 90]) { b.put('long-bench', 'wood', x, 0, -19.6); b.from(x, 0, -22, TO.back).put('pegs', 'wood', 0, 5.4, 0).put('hung-cloth', LINEN, -0.8, 1.9, 0.2, { size: [1.5, 3.4, 0.5] }).put('hung-cloth', LINEN, 0.8, 1.9, 0.2, { size: [1.5, 3.4, 0.5] }); } for (const x of [40, 94]) b.put('stove', IRON, x, 0, -19.4, { shade: 1.1 }).put('kettle', IRON, x, 3.1, -19.6, { size: [1.5, 1.4, 1.1] });

  // The kitchen, with the buttery at its end.
  r.room({ id: 'kitchen', name: 'The kitchen and the buttery', part: 'kitchen', spot: [-62, -20, 0], x: [-97, -36], z: [-22, 31], y: LOW, floor: flags, walls: wall, ceiling: beams });
  way(r, -62, -22.3, 0, y, 4.6, 8); const k = r.on('kitchen');
  f.hearth(k, 'great-hearth', -97, 14, TO.west, y, 5, [17, 10.4, 4.2]); f.hearth(k, 'great-hearth', -66, 31, TO.front, y, 5, [17, 10.4, 4.2]);
  for (const [x, z] of [[-76, 4], [-62, 4], [-76, 16], [-62, 16]] as const) { k.put('trestle-table', 'wood', x, 0, z, { size: [10, 2.7, 4], shade: 1.15 }); k.put('long-bench', 'wood', x, 0, z - 3.1, { size: [7, undefined, undefined] }); }
  for (const [x, z, part, mat] of [[-79, 4, 'loaf', SACK], [-77.4, 4.4, 'loaf', SACK], [-74, 3.6, 'bowl', WHITE], [-64, 4, 'crock', `wall|${Biome.Rock}`], [-60, 4.3, 'bowl', WHITE], [-64.4, 16, 'loaf', SACK], [-60, 16, 'crock', WHITE]] as [number, number, string, Mat][]) k.put(part, mat, x, 2.7, z); f.lamp(k, -76, 2.7, 3.2, y, 1.3); f.lamp(k, -62, 2.7, 15.2, y, 1.3);
  for (const x of [-88, -46]) k.from(x, 0, -22, TO.back).put('pot-rail', IRON, 0, 6.4, 0.1).put('dresser', 'wood', 0, 0, 0, { size: [undefined, 5.9, undefined] }); for (let i = 0; i < 4; i++) { k.from(-36, 0, -12 + i * 4, TO.east).put('cask-rack', 'wood', 0, 0, 1.4).put('cask-lying', 'wood', 0, 0.56, 1.4).put('cask-lying', 'wood', 0, 3.26, 1.4, { shade: 0.9 }); }
  for (const z of [10, 24]) f.sconce(k, -36, z, TO.east, y, 2.2); f.sconce(k, -97, -8, TO.west, y, 2.2); f.sconce(k, -74, -22, TO.back, y, 2); k.put('hung-herbs', 'leaf', -52, 9.6, 30.2).put('hung-herbs', CROPS[3], -50.6, 9.6, 30.2).put('wood-box', 'wood', -83.5, 0, 29.6, { turn: Math.PI, size: [3.4, undefined, undefined] }).put('wood-box', 'wood', -95.6, 0, 27, { turn: TO.west, size: [3.4, undefined, undefined] });
}

// ---------- Below: storerooms, and the cells ----------
function below(r: Rooms, f: Fires, now: number) {
  r.room({ id: 'cellar-stairs', name: 'The head of the cellar stairs', part: 'low', x: [-60, -18], z: [-47, -34.6], y: LOW, floor: flags, walls: wall, ceiling: wall });
  way(r, -23.5, -34.3, 0, LOW[0]); const a = r.on('cellar-stairs'); f.sconce(a, -18, -41, TO.east, LOW[0], 2); f.sconce(a, -44, -34.6, TO.front, LOW[0], 1.6);
  const stair: { x: Span; z: Span } = { x: [-56, -29], z: [-47, -41] }; r.climb({ ...stair, y: [STORES[0], LOW[0]], up: '+x', mat: 'stone', shade: 0.8 }).well({ ...stair, y: [STORES[1], LOW[0]], mat: 'stone', shade: 0.75 });
  for (let i = 0; i < 5; i++) a.put('balustrade', 'stone', -53.3 + i * 5.4, 0, -40.7, { size: [5.4, 3.1, 0.5] }); a.put('balustrade', 'stone', -56.4, 0, -44, { turn: Q, size: [6, 3.1, 0.5] });

  const y = STORES[0], z: Span = [-47, -37]; r.room({ id: 'stores', name: 'The corridor of the storerooms', part: 'stores', spot: [-60, -42, Q], x: [-140, -28], z, y: STORES, floor: rough, walls: rock, ceiling: { ...rock, shade: 0.5 } });
  const c = r.on('stores'); for (const x of [-64, -92, -112, -134]) f.rush(c, x, x === -92 || x === -134 ? -47 : -37, x === -92 || x === -134 ? TO.back : TO.front, y, 1.8); f.rush(c, -36, -37, TO.front, y, 1.5); for (const x of [-70, -106]) shut(c, x, -47, TO.back);
  const low: Finish = { ...rock, shade: 0.58 }, store = (id: string, name: string, xs: Span, deep: number, door: number) => { r.room({ id, name, part: 'stores', spot: [door, -38, 0], x: xs, z: [-36.4, deep], y: [y, y + 10.4], floor: rough, walls: rock, ceiling: low }); way(r, door, -36.7, 0, y); return r.on(id); };
  // Half the first one is stacked up to the ceiling with sacks. A lantern and a blanket show where the off-duty throw dice.
  const g = store('grain', 'A storeroom full of grain', [-100, -72], -8, -80), dice = [-82, -26] as const;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) if (!(i === 0 && k > 1)) g.put('sacks', SACK, -95.6 + j * 8.6, k * 2.4, -19.6 + i * 3.2, { size: [8.4, undefined, 3.5], turn: (i + j + k) % 2 ? 0 : Math.PI, shade: 0.88 + 0.06 * ((i * 3 + j + k * 2) % 4) });
  g.put('box', NAVY, dice[0], 0, dice[1], { size: [4.6, 0.06, 3.8], turn: 0.3, shade: 0.8 }); for (const [x, z2] of [[-82.4, -26.2], [-81.7, -25.7], [-82, -26.9]] as const) g.put('box', LINEN, x, 0.06, z2, { size: [0.14, 0.14, 0.14], turn: x * 3 }); for (const [x, z2] of [[-85.4, -27.4], [-79, -27], [-82.6, -22.8]] as const) g.put('stool', 'wood', x, 0, z2, { size: [1.3, 1.2, 1.3] }); f.lamp(g, -84.6, 0.06, -24.4, y, 1.7); f.lamp(g, -79.4, 0.06, -24.2, y, 1.4);
  const s = store('roots', 'A storeroom of roots, beer and salted beef', [-134, -106], -6, -120);
  for (const q of [-30, -23, -16]) s.from(-134, 0, q, TO.west).put('root-rack', 'wood', 0, 0, 0).put('heaped-roots', `sail|${Biome.Beach}`, 0, 0, 0, { shade: q === -23 ? 0.5 : 1 }); for (let i = 0; i < 6; i++) s.from(-106, 0, -33 + i * 4.3, TO.east).put('cask-rack', 'wood', 0, 0, 1.4).put('cask-lying', 'wood', 0, 0.56, 1.4).put('cask-lying', 'wood', 0, 3.26, 1.4, { shade: 0.88 }); for (let i = 0; i < 9; i++) s.put('barrel', 'wood', -130 + (i % 5) * 4.2, 0, -8 - Math.floor(i / 5) * 3.6, { shade: 0.85 + 0.05 * (i % 4) }); f.rush(s, -120, -6, TO.front, y, 1.4); f.lamp(s, -126, 3.1, -11.6, y, 1);

  // Down to the cells. They lie under the women's apartments.
  const floor = CELLS[0]; r.room({ id: 'deep', name: 'The way down to the cells', part: 'deep', x: [-152, -140.6], z: [-99.4, -36], y: [floor, 25], floor: rough, walls: rock, ceiling: { ...rock, shade: 0.45 } });
  way(r, -140.3, -42, Q, y, 6, 8.4); r.climb({ x: [-152, -140.6], z: [-61, -36], y: [y, y], up: '+z', mat: 'stone', shade: 0.62, smooth: true }).climb({ x: [-152, -140.6], z: [-80, -61], y: [floor, y], up: '+z', mat: 'stone', shade: 0.7 });
  const d = r.on('deep'); f.sconce(d.from(0, 10, 0), -152, -50, TO.west, y, 1.5); f.sconce(d, -152, -70, TO.west, floor, 1.3, 15); f.sconce(d, -140.6, -90, TO.east, floor, 1.5);
  const daubed = now >= RAID && now < SCRUBBED, dark: Finish = { ...rock, shade: 0.6 }, blood = (b: Raise, x: number, z2: number, t: number, w = 11) => { if (daubed) b.from(x, 0, z2, t).put('daubed-cloth', RED, 0, 2.6, 0.02, { size: [w, 5.2, undefined], shade: 0.42 }); };
  r.room({ id: 'guards', name: 'The guardroom of the cells', part: 'deep', spot: [-146, -102, Math.PI], x: [-164, -134], z: [-123, -100], y: CELLS, floor: rough, walls: dark, ceiling: { ...dark, shade: 0.45 } });
  way(r, -146, -99.7, 0, floor); const u = r.on('guards'); u.from(-142, 0, -100, TO.front).put('door-strapped', 'wood', 0.6, 0, 0.1, { size: [4.4, 7.8, undefined], shade: 0.8 }); u.from(-154.4, 0, -123, TO.back).put('door-strapped', IRON, 0, 0, 0.1, { size: [4.6, 7.9, undefined], shade: 1 });
  for (const [x, q, t] of [[-151, -113, 0.2], [-158, -106, 1.3], [-140, -108, 2], [-143, -117, 0.7]] as const) u.put('straw-rug', `leaf|${Biome.Steppe}`, x, 0, q, { turn: t, size: [13, undefined, 10] });
  u.put('trestle-table', 'wood', -157.6, 0, -112, { turn: Q, size: [8, undefined, 3.2], shade: 0.9 }); for (const s2 of [-1, 1]) u.put('long-bench', 'wood', -157.6 + s2 * 2.9, 0, -112, { turn: Q }); u.put('mug', 'wood', -157, 2.55, -110).put('mug', 'wood', -158.2, 2.55, -114).put('plate', STEEL, -157.4, 2.55, -112.6); f.lamp(u, -157.6, 2.55, -111.2, floor, 2.2);
  u.from(-157.6, 0, -123, TO.back).put('shelves', 'wood', -2.9, 0, 0, { shade: 0.85 }); for (const x of [-162, -160.6, -159.4]) u.put('oil-lamp', IRON, x, 3.2, -122.5); f.sconce(u, -134, -112, TO.east, floor, 1.9); blood(u, -134, -106, TO.east, 10); blood(u, -148.8 + 9, -123, TO.back, 10); blood(u, -164, -106, TO.west, 9);

  r.room({ id: 'cells', name: 'The cells', part: 'cells', spot: [-149, -126, Math.PI], x: [-155, -143], z: [-171, -123.6], y: CELLS, floor: rough, walls: dark, ceiling: { ...dark, shade: 0.4 } });
  way(r, -149, -123.3, 0, floor); const h = r.on('cells'); f.sconce(h, -143, -131 - 9.5, TO.east, floor, 1.3); f.sconce(h, -155, -131 - 24, TO.west, floor, 1.3); h.put('stool', 'wood', -149, 0, -169).put('straw-rug', `leaf|${Biome.Steppe}`, -149, 0, -150, { turn: 1.4 }); blood(h, -149, -171, TO.back, 11);
  for (const s2 of [-1, 1]) for (let i = 0; i < 3; i++) {
    const m = -132 - i * 15.5, id = `cell-${s2 < 0 ? 'w' : 'e'}${i + 1}`, xs: Span = s2 < 0 ? [-166.4, -155.6] : [-142.4, -131.6], t = s2 < 0 ? TO.west : TO.east, back = s2 < 0 ? xs[0] : xs[1], front = s2 < 0 ? -155.3 : -142.7;
    r.room({ id, name: 'A cell', part: 'cells', x: xs, z: [m - 5.6, m + 5.6], y: [floor, floor + 9], floor: rough, walls: dark, ceiling: { ...dark, shade: 0.4 } }); r.door({ at: [front, m], turn: t, w: 10, h: 8, y: floor, mat: 'stone', shade: 0.55 });
    const o = r.on(id); for (const k of [-1, 1]) o.from(front, 0, m + k * 3.35, t).put('portcullis', IRON, 0, 0, 0, { size: [3.3, 8, 0.4], shade: 1.1 });
    const q = o.from(back, 0, m, t); q.put('long-bench', 'wood', -1.6, 0, 1.3, { size: [6.6, 1.5, 2.4], shade: 0.8 }).put('bedding', `sail|${Biome.Hills}`, -1.6, 1.5, 1.3, { size: [2.2, 0.5, 6.2], turn: Q, shade: 0.7 }).put('stool', 'wood', 3.6, 0, 2); o.put('straw-rug', `leaf|${Biome.Steppe}`, (xs[0] + xs[1]) / 2, 0, m, { turn: i, size: [8, undefined, 7] });
  }
}

// ---------- The women's apartments ----------
function women(r: Rooms, f: Fires, now: number) {
  const y = WOMEN[0], kind: Finish = { mat: 'stone', lay: 'blocks', shade: 1.06, size: 2.2 };
  // A covered way leads over from the men's side.
  r.room({ id: 'tower-way', name: 'A turn of the corridor', part: 'way', x: [-86, -74], z: [-62.4, -34.6], y: UP, floor: flags, walls: wall, ceiling: beams }); way(r, -80, -34.3, 0, UP[0], 6, 9); const t = r.on('tower-way'); f.sconce(t, -74, -48, TO.east, UP[0], 2); hanging(t, -86, -48, TO.west, NAVY, GOLD, 7, 8, 3);
  r.room({ id: 'way', name: 'The way to the women’s apartments', part: 'way', x: [-148.5, -73], z: [-74.5, -63], y: [UP[0], 65.5], floor: flags, walls: wall, ceiling: beams }); way(r, -80, -62.7, 0, UP[0], 8, 10, 4);
  r.climb({ x: [-134, -114], z: [-74.5, -63], y: [UP[0], y], up: '-x', mat: 'stone', shade: 0.95 }).climb({ x: [-148.5, -134], z: [-74.5, -63], y: [y, y], up: '-x', mat: 'stone', shade: 0.95, smooth: true });
  const w = r.on('way'); for (const x of [-78, -92, -106]) f.sconce(w, x, -74.5, TO.back, UP[0], 2); f.sconce(w.from(0, 10.5, 0), -141, -74.5, TO.back, y, 1.8, 6); screen(w, -99, -64.3, TO.front, PALE, RED); hanging(w, -85, -74.5, TO.back, GREEN, GOLD, 7, 9, 3);

  r.room({ id: 'women', name: 'The entrance to the women’s apartments', part: 'women', spot: [-157, -68.5, Q], x: [-187.4, -153.5], z: [-79, -58], y: WOMEN, floor: flags, walls: kind, ceiling: beams }); way(r, -151, -69, Q, y, 7, 9, 3.5);
  const e = r.on('women'); for (const s of [-1, 1]) e.from(-153.6, 0, -69 + s * 5.7, TO.east).put('door-leaf', 'wood', 0, 0, 0.14, { size: [4.2, 8.6, 0.34], shade: 1 });
  carpet(e, -170, -69, 30, 9, RED, GOLD); for (const x of [-160, -178]) { e.put('long-bench', DARK, x, 0, -77.6).put('round-table', DARK, x - 6, 0, -77.2, { size: [2.4, 2.4, 2.4] }); f.lamp(e, x - 6, 2.4, -77.2, y, 1.6); } hanging(e, -169, -79, TO.back, `sail|${Biome.Ocean}`, GOLD, 9, 9, 2.6); f.sconce(e, -178, -58, TO.front, y, 2); f.sconce(e, -159, -58, TO.front, y, 1.8); screen(e, -184, -60.4, TO.front, PALE, GREEN);
  r.room({ id: 'women-corridor', name: 'A corridor in the women’s apartments', part: 'women', x: [-198.5, -188], z: [-190, -46], y: WOMEN, floor: flags, walls: kind, ceiling: beams }); way(r, -187.7, -69, Q, y, 6, 9, 3);
  const c = r.on('women-corridor'); for (let i = 0; i < 6; i++) { f.sconce(c, -198.5, -56 - i * 25, TO.west, y, 2); if (i < 5) hanging(c, -198.5, -68.5 - i * 25, TO.west, [GREEN, NAVY, RED, GOLD, `sail|${Biome.Ocean}`][i] as Mat, [GOLD, GOLD, GOLD, BLACK, GOLD][i] as Mat, 8, 9, 2.6); } for (let i = 0; i < 3; i++) carpet(c, -193, -70 - i * 46, 6, 42, [NAVY, RED, GREEN][i], GOLD); shut(c, -193.2, -190, TO.back);
  const east: Span = [-187.4, -153.5], windows = (id: string, zs: readonly number[], dye: Mat) => { for (const z of zs) { slit(r, -152.3, z, -Q, { ...HERS }, 0.68); r.on(id).from(-153.5, 0, z, TO.east).put('curtains', dye, 0, 3.6, 0.25, { size: [4.4, 7.6, undefined] }); } };

  // Two tapestries of waterfalls, flowers, and the chair where Nynaeve knits.
  r.room({ id: 'hers', name: 'A room in the women’s apartments', part: 'hers', spot: [-172, -56, Math.PI * 1.25], x: [-176.5, -153.5], z: [-57.4, -46], y: WOMEN, floor: flags, walls: kind, ceiling: beams }); way(r, -173, -57.7, 0, y, 4, 7.6);
  const b = r.on('hers'); windows('hers', [-51.3], `sail|${Biome.Beach}`); bed(b, -163, -46, TO.front, `sail|${Biome.Ocean}`); b.put('round-table', 'wood', -167.2, 0, -47.6, { size: [2.4, 2.4, 2.4] }).put('bowl', WHITE, -167.7, 2.4, -47.6).put('morningstars', LINEN, -167.7, 2.5, -47.6); f.lamp(b, -166.7, 2.4, -47.4, y, 1.8);
  b.put('rug', RED, -169.4, 0, -52.4, { size: [7, undefined, 5] }).put('high-chair', 'wood', -170, 0, -51, { turn: -2.4, shade: 1.1 }).put('wardrobe', 'wood', -176.5, 0, -50.4, { turn: TO.west, shade: 1.05 }); for (const x of [-171.6, -156.4]) b.from(x, 0, -46, TO.front).put('battle-cloth', `sail|${Biome.Ocean}`, 0, 3, 0.06, { size: [4.4, 6.4, 0.1] }).put('battle-peaks', `sail|${Biome.Forest}`, 0, 3, 0.08, { size: [4.4, 6.4, undefined] }).put('box', LINEN, 0, 3.8, 0.2, { size: [0.6, 4, 0.03] }); f.sconce(b, -160, -57.4, TO.back, y, 1.2);

  r.room({ id: 'amalisa', name: 'A hearth among layered carpets', part: 'amalisa', spot: [-185, -88, -Q], x: east, z: [-109.5, -79.6], y: WOMEN, floor: flags, walls: kind, ceiling: beams }); way(r, -187.7, -88, Q, y, 4.4, 8);
  const a = r.on('amalisa'); windows('amalisa', [-84.7, -101.3], GOLD); f.hearth(a, 'great-hearth', -170, -109.5, TO.back, y, 4.6, [14, 10, 3.6]);
  carpet(a, -170, -95, 28, 22, RED, GOLD); carpet(a, -166, -99, 15, 10, NAVY, GOLD, 0.07); carpet(a, -177, -91, 11, 8, GREEN, GOLD, 0.07);
  for (const [i, [x, z, d]] of ([[-176.5, -101, 0.6], [-163.5, -101, -0.6], [-178.5, -94.5, 1.3], [-161, -94.5, -1.3], [-171, -89, 2.9]] as const).entries()) a.put('high-chair', DARK, x, 0.1, z, { turn: Math.PI - d, shade: 1.05 }).put('box', [GOLD, RED, GREEN, NAVY, GOLD][i], x, 1.55, z, { size: [1.6, 0.28, 1.5], turn: Math.PI - d }); for (const [x, z, m] of [[-169, -96.5, GOLD], [-173.5, -97.5, GREEN], [-166.5, -93.5, RED]] as const) a.put('box', m, x, 0.12, z, { size: [2, 0.6, 2], turn: x });
  a.put('open-book', `sail|${Biome.Forest}`, -165.6, 5.96, -106.4, { size: [1, 0.2, 0.7] }).put('round-table', DARK, -184.6, 0, -106.4); f.lamp(a, -184.6, 2.5, -106.4, y, 2); f.sconce(a, -170, -79.6, TO.front, y, 2.4); f.sconce(a, -187.4, -98, TO.west, y, 2); screen(a, -180, -82, TO.front, PALE, RED); shut(a, -160.5, -109.5, TO.back);

  r.room({ id: 'anteroom', name: 'An anteroom', part: 'anteroom', x: east, z: [-143, -110.1], y: WOMEN, floor: flags, walls: kind, ceiling: beams }); way(r, -187.7, -126, Q, y, 4.6, 8);
  const n = r.on('anteroom'); windows('anteroom', [-118, -134.7], `sail|${Biome.Ocean}`); carpet(n, -170, -126.5, 30, 26, NAVY, GOLD); carpet(n, -172, -124, 16, 12, RED, GOLD, 0.07); carpet(n, -161, -131, 11, 9, GREEN, GOLD, 0.07); f.hearth(n, 'small-hearth', -172, -110.1, TO.front, y, now >= at('TGH', 4) && now < at('TGH', 5) ? 0 : 2.6);
  for (const [x, z, d] of [[-166, -117, 2.6], [-178, -117, 3.7], [-182, -135, 0.9], [-163, -126, -1.9]] as const) n.put('chair', DARK, x, 0.1, z, { turn: d, size: [1.9, 3.6, 1.8], shade: 1.1 }); for (const [x, z] of [[-172, -130], [-158.4, -138.8]] as const) { n.put('round-table', DARK, x, 0.1, z); n.put('books', NAVY, x + 0.3, 2.6, z, { size: [1.2, 0.8, 0.7] }); f.lamp(n, x - 0.9, 2.6, z, y, 1.8); } n.put('long-bench', DARK, -178, 0.1, -141, { size: [7, 1.6, 1.6] }).put('box', GOLD, -178, 1.72, -141, { size: [6.8, 0.25, 1.5] }); f.sconce(n, -187.4, -116, TO.west, y, 1.8); f.sconce(n, -187.4, -135, TO.west, y, 1.8);

  // Where the Amyrlin Seat received them. The golden chest is on the table for her audience alone: it goes back to Agelmar's strongroom, and is stolen from there.
  r.room({ id: 'amyrlin', name: 'The chambers kept for great guests', part: 'amyrlin', spot: [-170, -146, Math.PI], x: east, z: [-190, -143.6], y: WOMEN, floor: flags, walls: kind, ceiling: beams }); way(r, -170, -143.3, 0, y, 4.6, 8);
  const m = r.on('amyrlin'); windows('amyrlin', [-151.3, -168, -184.7], RED); carpet(m, -170, -166, 26, 34, `sail|${Biome.Ocean}`, GOLD); open(m, -165.2, -143.6, TO.front); f.hearth(m, 'great-hearth', -187.4, -168, TO.west, y, 4.6, [14, 10, 3.6]);
  const table = m.from(-169, 0.07, -172); table.put('trestle-table', DARK, 0, 0, 0, { size: [9, 2.6, 4], shade: 1.1 }).put('high-chair', DARK, 0, 0, -3.8, { size: [2.8, 5.8, 2.5], shade: 1.1 }); f.lamp(table, 3.6, 2.6, -0.4, 0, 0); f.light(-165.6, y + 4.4, -170.6, 1.8); table.put('open-book', LINEN, -2.4, 2.6, -0.4, { turn: Math.PI }); if (now >= at('TGH', 4) && now < at('TGH', 5)) table.put('chest', GOLD, 0, 2.6, 0.3, { size: [2.2, 1.1, 1.5], shade: 1.1 });
  for (const s of [-1, 1]) m.put('chair', DARK, -169 + s * 9, 0.07, -158, { turn: Math.PI + s * 0.5, size: [1.9, 3.6, 1.8] }); hanging(m, -170, -190, TO.back, GREEN, GOLD, 12, 9.6, 2.4); f.sconce(m, -180, -190, TO.back, y, 2); f.sconce(m, -160, -190, TO.back, y, 2); f.sconce(m, -187.4, -152, TO.west, y, 2); f.sconce(m, -157, -143.6, TO.front, y, 1.6); screen(m, -182, -146.4, TO.front, PALE, NAVY);
}

export const inside: Inside = {
  turns: [RIDES, HOME, at('TGH', 4), at('TGH', 5), RAID, SCRUBBED, LEFT],
  says: [
    { what: 'Stone corridors, smooth-walled and draughty, have a few simple tapestries and long painted screens with hunts and battles on the silk.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'TGH', ch: 2 }] },
    { what: 'Broad stairs, where twenty men could climb side by side, lead to the men’s apartments and their wide doors bound with iron.', basis: 'book', src: [{ book: 'TGH', ch: 2 }] },
    { what: 'Lord Agelmar’s study is as warlike as the rest: arrowslits, a strapped door, a chest, a littered table and hardly a chair to spare. A battle against Trollocs in a mountain pass fills one wall.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'On one of his racks are a two-handed sword, a broadsword, a mace and a kite-shaped shield with three foxes, and on the other a whole suit of armour. Both are empty while he rides to Tarwin’s Gap.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'EotW', ch: 53 }] },
    { what: 'The table in the bare dining chamber is twelve of Rand’s strides long, with a wide fireplace at the end of the room.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'EotW', ch: 47 }] },
    { what: 'Men’s rooms are bare. Their beds stand on tiled platforms with a small fire inside, which keeps them warm through a winter’s night.', basis: 'book', src: [{ book: 'TGH', ch: 2 }, { book: 'TGH', ch: 6 }] },
    { what: 'The baths have big tiled pools, and men and women of every rank share them.', basis: 'book', src: [{ book: 'TGH', ch: 2 }] },
    { what: 'In the women’s apartments there are carpets in layers, cushions, flowers, waterfalls on the tapestries and curtains beside the arrowslits, so that these look more like windows.', basis: 'book', src: [{ book: 'TGH', ch: 4 }, { book: 'TGH', ch: 6 }] },
    { what: 'The infirmary is long and white-walled, with beds down the side and daylight from an archers’ balcony at the end.', basis: 'book', src: [{ book: 'TGH', ch: 7 }] },
    { what: 'Rush torches light the storerooms deep below, with their grain sacks, racks of turnips and beets, wine, ale and salted beef.', basis: 'book', src: [{ book: 'TGH', ch: 3 }] },
    { what: 'The cells are under the women’s apartments. A guardroom strewn with straw leads to a wide hall with iron grilles on either side.', basis: 'book', src: [{ book: 'TGH', ch: 3 }] },
    { what: 'After the Trollocs’ raid the walls of the guardroom are daubed with lines in blood.', basis: 'book', src: [{ book: 'TGH', ch: 6 }] },
    ...garrison.says,
    { what: 'Somebody scrubs the walls once the hunt for the Horn has left.', basis: 'guess', why: 'The books never return to the cells.' },
    { what: 'Nothing burns in there any more once Fal Dara is given up.', basis: 'inferred', src: [{ book: 'AMoL', ch: 13 }], why: 'Everybody has gone south.' },
    { what: 'Which room lies where, how large each is, the infirmary’s remedies, the kitchen, the soldiers’ sleeping hall and the covered way between the two apartments.', basis: 'guess', why: 'The books tell what the rooms hold, and hardly ever how one gets from one to the next.' },
  ],
  build(r, now) { const f = new Fires(r, now < LEFT); hall(r, f); lords(r, f, now); men(r, f, now); court(r, f, now); below(r, f, now); women(r, f, now); garrison.build(r, now); },
};
