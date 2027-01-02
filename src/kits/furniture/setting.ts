// What the rooms of ordinary houses share: lamps, fires, books, tables laid for somebody, a stair from floor to floor. Any people's
// building may use these. See docs/ROOMS.md.
import { Biome } from '../../contracts';
import { DARK, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import type { Finish, Room, Rooms, Span } from '../rooms';

export const IRON: Mat = `metal|${Biome.BlastedLands}`, PEWTER: Mat = `metal|${Biome.Ice}`, LINEN: Mat = 'sail|white', GILT: Mat = `stone|${Biome.Beach}`, Q = Math.PI / 2;
/** Which way a thing looks whose back is to that wall. */
export const TO = { back: 0, front: Math.PI, east: Q, west: -Q } as const;
/** A candle that burns. */
export const candle = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, strength = 0.35) => { b.put('candlestick', 'metal', x, y, z, { shade: 0.8 }).put('candle-flame', 'glow', x, y + 0.95, z); r.light(x, floor + y + 1.3, z, strength); };
/** An oil lamp on a table or a shelf. */
export const lamp = (r: Rooms, b: Raise, x: number, y: number, z: number, floor: number, strength = 0.8) => { b.put('oil-lamp', 'metal', x, y, z, { shade: 0.85 }).put('lamp-glass', 'glow', x, y + 0.66, z); r.light(x, floor + y + 1.5, z, strength); };
/** One on a chain from a ceiling `high` above the floor. */
export const hung = (r: Rooms, b: Raise, x: number, z: number, floor: number, high: number, long = 3, strength = 1.1) => { b.put('hanging-lamp', IRON, x, high - long, z, { size: [undefined, long], shade: 1.2 }).put('lamp-glass', 'glow', x, high - long + 0.45 * (long / 3), z); r.light(x, floor + high - long + 0.2, z, strength); };
/** A hearth with a fire in it, its back to a wall. */
export const fire = (r: Rooms, b: Raise, part: 'great-hearth' | 'small-hearth', x: number, z: number, turn: number, floor: number, strength: number, size?: readonly [number?, number?, number?], mat: Mat = 'stone', shade = 0.9) => {
  const at = b.from(x, 0, z, turn), great = part === 'great-hearth';
  at.put(part, mat, 0, 0, 0, { size, shade }).put('fire-logs', 'wood', 0, 0.3, great ? 1.7 : 1, { size: great ? [7, 1.9, 2.1] : [2.5, 1.1, 1.15], shade: 0.8 }).put('common:flames', 'glow', 0, great ? 1.5 : 1, great ? 1.9 : 1.1, { size: great ? [6.6, 2.9, 1.6] : [2.3, 1.7, 0.9] }).put('common:flames', 'glow', great ? 0.5 : 0.1, great ? 1.3 : 0.9, great ? 1.4 : 0.8, { size: great ? [5.6, 3.1, 1.3] : [1.9, 1.5, 0.7], turn: Math.PI, shade: 0.8 }).put('common:flames', 'glow', great ? -0.8 : -0.2, 0.7, great ? 2.5 : 1.5, { size: great ? [4.6, 1.9, 0.9] : [1.7, 1.1, 0.5], shade: 0.95 });
  const out = great ? 4.1 : 2.3, within = great ? 2.1 : 1.3;
  r.light(x - within * Math.sin(turn), floor + (great ? 3 : 2), z + within * Math.cos(turn), great ? 1.3 : 0.5); // on the stones behind it
  r.light(x - out * Math.sin(turn), floor + (great ? 2.4 : 1.7), z + out * Math.cos(turn), strength);
};

// ---------- For great houses ----------
/** A tall lamp with a mirror, its back to a wall. */
export const stand = (r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, strength = 1.5, lit = true) => { const o = b.from(x, 0, z, turn); o.put('common:stand-lamp', GILT, 0, 0, 0, { shade: 1.05 }); if (!lit) return; o.put('candle-flame', 'glow', 0, 5.25, 0.05, { size: [0.3, 0.75, 0.3] }); r.light(x - 1.1 * Math.sin(turn), floor + 6, z + 1.1 * Math.cos(turn), strength); };
/** A ring of eight lamps, `y` over the floor, on a chain from a ceiling `high` over it. */
export const ringLamp = (r: Rooms, b: Raise, x: number, y: number, z: number, high: number, floor: number, strength: number) => { b.put('ring-lamp', GILT, x, y, z).put('box', IRON, x, y + 5, z, { size: [0.12, high - y - 5, 0.12] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; b.put('candle-flame', 'glow', x + 3.55 * Math.cos(a), y + 0.8, z + 3.55 * Math.sin(a), { size: [0.26, 0.62, 0.26] }); } r.light(x, floor + y + 1.4, z, strength); };
/** A lamp on an iron bracket, for stone walls far below. */
export const sconce = (r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, y = 7, strength = 1.1) => { const o = b.from(x, 0, z, turn); o.put('box', IRON, 0, y - 0.2, 0.35, { size: [0.16, 0.16, 0.7] }).put('oil-lamp', 'metal', 0, y, 0.7, { shade: 0.8 }).put('lamp-glass', 'glow', 0, y + 0.66, 0.7); r.light(x - 1.5 * Math.sin(turn), floor + y + 1.1, z + 1.5 * Math.cos(turn), strength); };
export const tapestry = (b: Raise, x: number, z: number, turn: number, field: Mat, on: Mat, w = 9, h = 14, y = 4) => { const o = b.from(x, 0, z, turn); for (const [part, mat] of [['tapestry-cloth', field], ['tapestry-cloth-figure', on]] as const) o.put(part, mat, 0, y, 0.1, { size: [w, h, undefined], shade: 0.95 }); };
export const runner = (b: Raise, x0: number, x1: number, z0: number, z1: number, mat: Mat, edge: Mat) => { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; b.put('box', edge, X, 0, Z, { size: [w, 0.04, d], shade: 0.85 }).put('box', mat, X, 0.03, Z, { size: [w - 0.9, 0.04, d - 0.9], shade: 0.9 }); };
/** Books on a set of shelves, in a few dyes. */
export const library = (b: Raise, rows: number) => { const dyes: Mat[] = ['sail|red', 'sail|navy', 'sail|green', `leaf|${Biome.Steppe}`, 'sail|blue', DARK]; for (let i = 0; i < rows; i++) for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) b.put('books', dyes[(i * 3 + k * 2 + j) % dyes.length], -1.2 + k * 2.3 + j * 0.16, 0.2 + i * 1.5, 0.2 + j * 0.04, { size: [2, 0.95 + 0.1 * j], shade: 0.8 }); };
/** A door that is shut, for rooms we know nothing of. */
export const shut = (b: Raise, x: number, z: number, turn: number) => b.from(x, 0, z, turn).put('door', 'wood', 0, 0, 0, { size: [4.2, 7.2], shade: 1.05 });

/** A chair's worth of things at a place on a table: what, then how much higher than the floor. */
const PLACE = [['common:mug', PEWTER], ['plate', PEWTER], ['bowl', 'whitestone'], ['common:mug', 'wood']] as const;
/** A long table with a bench on either side, a light on it and what people left there. `turn` 0 has it run along x. */
export function longTable(r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, { long = 8, light = true, chairs = false, seed = 0, strength = 0.45 } = {}) {
  const t = b.from(x, 0, z, turn), out = chairs ? 2.5 : 2.35;
  t.put('trestle-table', 'wood', 0, 0, 0, { size: [long], shade: 1.1 });
  for (const s of [-1, 1]) if (!chairs) t.put('long-bench', 'wood', 0.1 * s, 0, s * out, { size: [long - 1] }); else for (let i = 0, n = Math.max(1, Math.round(long / 3.2)); i < n; i++) t.put('chair', 'wood', ((i + 0.5) / n - 0.5) * long * 0.92, 0, s * out, { turn: s > 0 ? Math.PI : 0, shade: 1.1 });
  for (let i = 0; i < Math.round(long / 2.6); i++) { const [part, mat] = PLACE[(i * 3 + seed) % 4]; t.put(part, mat, (i - (Math.round(long / 2.6) - 1) / 2) * 2.4, 2.55, (i + seed) % 2 ? 0.85 : -0.8, { turn: i + seed, shade: part === 'bowl' ? 0.9 : 1 }); }
  if (light) candle(r, b, x + 0.6 * Math.cos(turn), 2.55, z + 0.6 * Math.sin(turn), floor, strength);
}
/** A small table with stools round it. */
export function smallTable(r: Rooms, b: Raise, x: number, z: number, floor: number, { seats = 3, chairs = false, light = true, seed = 0 } = {}) {
  b.put('common:round-table', 'wood', x, 0, z, { shade: 1.05 }).put('common:mug', PEWTER, x - 0.6, 2.5, z + 0.3, { turn: seed }).put('common:mug', PEWTER, x + 0.8, 2.5, z - 0.6, { turn: seed + 2 });
  for (let i = 0; i < seats; i++) { const a = 0.5 + seed + (i * 2 * Math.PI) / seats; b.put(chairs ? 'chair' : 'common:stool', 'wood', x + 2.7 * Math.cos(a), 0, z + 2.7 * Math.sin(a), { turn: a + Q, shade: 1.1 }); }
  if (light) candle(r, b, x + 0.1, 2.5, z + 0.5, floor);
}
/** Barrels in a row along a wall, lying in racks, with small casks on top. */
export function casks(b: Raise, x: number, z: number, turn: number, n: number) {
  const at = b.from(x, 0, z, turn);
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 2.95; at.put('cask-rack', 'wood', u, 0, 1.6, { shade: 0.9 }); for (const y of [0.5, 3.2]) at.put('cask-lying', 'wood', u, y, 1.7, { size: y > 1 ? [2.1, 2.1] : undefined, shade: 1.1 + 0.1 * ((i + Math.round(y)) % 3) }); }
  return at;
}
/** Beams under a ceiling `high` over the floor. They run along z, each at one of `xs`. */
export const beams = (b: Raise, xs: readonly number[], [z0, z1]: Span, high: number, shade = 0.85) => { for (const x of xs) b.put('box', 'wood', x, high - 0.9, (z0 + z1) / 2, { size: [0.85, 0.9, z1 - z0], shade }); };
/** Shelves of books from a to b along a wall, `rows` high. */
export function bookWall(b: Raise, x: number, z: number, turn: number, n: number, rows = 4) { for (let i = 0; i < n; i++) { const at = b.from(x, 0, z, turn).from((i - (n - 1) / 2) * 5, 0, 0); at.put('shelves', 'wood', 0, 0, 0, { shade: 1.05 }); library(at, rows); } }

/** What a great kitchen has against a wall `long` feet long: hearths with a kettle or a stove between them. Its middle is at x, z. */
export function kitchenWall(r: Rooms, b: Raise, x: number, z: number, turn: number, floor: number, things: readonly ('hearth' | 'stove' | 'dresser' | 'pots' | 'shelves' | 'barrel' | null)[], step = 6.4) {
  const wall = b.from(x, 0, z, turn);
  things.forEach((what, i) => {
    const u = (i - (things.length - 1) / 2) * step, at = wall.from(u, 0, 0), X = x + u * Math.cos(turn), Z = z + u * Math.sin(turn);
    if (what === 'hearth') { fire(r, b, 'small-hearth', X, Z, turn, floor, 1.8, [6, 9.4, 2.3]); at.put('common:kettle', IRON, 0.3, 1.7, 1.5, { shade: 1.2 }); }
    else if (what === 'stove') at.put('stove', IRON, 0, 0, 1.5, { shade: 1.15 }).put('stove-pipe', IRON, 1, 3.05, 0.7, { shade: 1.1 }).put('common:kettle', 'metal', -0.8, 3.1, 1.8).put('crock', IRON, 0.5, 3.1, 1.6, { size: [1.1, 0.9, 1.1], shade: 1.2 });
    else if (what === 'dresser') { at.put('dresser', 'wood', 0, 0, 0, { size: [5.2], shade: 1.1 }); for (let j = 0; j < 4; j++) at.put('plate', PEWTER, -1.8 + j * 1.2, 4.5, 0.45).put('bowl', 'whitestone', -1.8 + j * 1.2, 5.9, 0.45); at.put('bowl', 'whitestone', 0.8, 3.1, 1).put('crock', `wood|${Biome.Desert}`, -1.4, 3.1, 0.9, { shade: 0.9 }); }
    else if (what === 'pots') at.put('pot-rail', 'metal', 0, 4.8, 0, { size: [4.6], shade: 0.9 });
    else if (what === 'shelves') { at.put('shelves', 'wood', 0, 0, 0); for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) if ((k * 5 + j * 3) % 4) at.put('crock', (k + j) % 3 ? `wood|${Biome.Desert}` : 'whitestone', -1.75 + j * 1.17, 0.2 + k * 1.5, 0.55, { size: [0.85, 0.85 + 0.2 * ((k + j) % 2), 0.85], shade: 0.8 }); }
    else if (what === 'barrel') at.put('barrel', 'wood', -0.9, 0, 1.5, { shade: 1.1 }).put('barrel', 'wood', 1.9, 0, 1.6, { shade: 0.95 });
  });
}
/** A table where food is being made ready. */
export function worktable(b: Raise, x: number, z: number, turn: number, long = 9) {
  const t = b.from(x, 0, z, turn); t.put('trestle-table', 'wood', 0, 0, 0, { size: [long, 2.7, 3.6], shade: 1.25 });
  t.put('common:loaf', `wood|${Biome.Desert}`, -long * 0.32, 2.7, 0.4).put('common:loaf', `wood|${Biome.Desert}`, -long * 0.3, 2.7, -0.7, { turn: 0.5 }).put('bowl', 'whitestone', 0, 2.7, 0.1, { size: [1.1, 0.5, 1.1] }).put('crock', 'whitestone', long * 0.18, 2.7, -0.9, { shade: 0.85 }).put('plate', PEWTER, long * 0.33, 2.7, 0.8);
}

export interface Bedroom { x: Span; z: Span; /** Where its floor is. */ y: number; /** The wall that the head of the bed is against, and the one with the fire, if it has one. */ bed: keyof typeof TO; fire?: keyof typeof TO; dye: Mat; rich?: boolean }
/** What belongs in a guest's room. Leave its other walls for the door and the window. */
export function bedroom(r: Rooms, id: string, { x: [x0, x1], z: [z0, z1], y, bed, fire: hot, dye, rich = false }: Bedroom) {
  const b = r.on(id), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, at = (w: keyof typeof TO): [number, number, number] => w === 'back' ? [mx, z0, 0] : w === 'front' ? [mx, z1, TO.front] : w === 'east' ? [x1, mz, TO.east] : [x0, mz, TO.west];
  const [bx, bz, bt] = at(bed), head = b.from(bx, 0, bz, bt);
  head.put('four-poster', 'wood', 0, 0, 3.8, { shade: rich ? 1 : 1.15 }).put('bedding', LINEN, 0, 1.1, 3.85).put('comforter', dye, 0, 0.95, 4.85);
  head.put('common:round-table', 'wood', 4.5, 0, 1.6, { size: [2.4, 2.4, 2.4], shade: 1.1 }); candle(r, b, bx + 4.5 * Math.cos(bt) - 1.6 * Math.sin(bt), 2.4, bz + 4.5 * Math.sin(bt) + 1.6 * Math.cos(bt), y, 0.6);
  b.put('rug', dye, mx, 0, mz, { shade: 0.85 });
  if (!hot) return b;
  const [fx, fz, ft] = at(hot); fire(r, b, 'small-hearth', fx, fz, ft, y, 1.4, undefined, rich ? 'whitestone' : 'stone', rich ? 1 : 0.9);
  const warm = b.from(fx, 0, fz, ft); warm.put('fire-irons', IRON, 3.3, 0, 1.2, { shade: 1.3 }).put('candlestick', 'metal', 1.4, 4.4, 0.9, { shade: 0.8 }).put('chair', 'wood', -2.6, 0, 5, { turn: Math.PI - 0.5, shade: 1.1 });
  return b;
}

// ---------- Stairs ----------
/** Feet of floor at either end of a flight, its breadth, and the heights between which one still walks upright. */
const END = 4.6, BROAD = 5.2, TALL = 6.5;
export interface Stairwell {
  id: string; name: string; x: Span; z: Span; /** Which way the flights rise, all of them: back along the other side of the well one comes to the next. */ up: '+x' | '-x'; /** The side of the well they are on. */ side: 'front' | 'back';
  /** Floor and ceiling of each storey. */ storeys: readonly Span[]; floor: Finish; walls: Finish; ceiling: Finish; mat?: Mat; part?: string;
  /** What one storey has unlike the others, counted from the lowest. */ but?: Readonly<Record<number, Partial<Pick<Room, 'name' | 'floor' | 'walls' | 'ceiling'>>>>;
}
/** Where somebody stands before the first step of a flight, and where they come to its top. */
export const foot = ({ x, up }: Pick<Stairwell, 'x' | 'up'>) => (up === '+x' ? x[0] + END / 2 : x[1] - END / 2);
export const head = ({ x, up }: Pick<Stairwell, 'x' | 'up'>) => (up === '+x' ? x[1] - END / 2 : x[0] + END / 2);
/** A stair through all storeys of a house, one flight over the other. It needs about 24 feet by 12. The rooms are `id-0`, `id-1` and so on; doors in them are yours to make. */
export function stairwell(r: Rooms, o: Stairwell) {
  const { x, z, up, side, storeys, mat = 'wood' } = o, plus = up === '+x', lane: Span = side === 'front' ? [z[1] - BROAD, z[1]] : [z[0], z[0] + BROAD], run: Span = [x[0] + END, x[1] - END], long = run[1] - run[0], edge = side === 'front' ? lane[0] : lane[1];
  storeys.forEach((y, k) => r.room({ id: `${o.id}-${k}`, name: o.name, x, z, y, floor: o.floor, walls: o.walls, ceiling: o.ceiling, ...(o.part && { part: o.part }), ...o.but?.[k] }));
  for (let k = 0; k + 1 < storeys.length; k++) {
    const y: Span = [storeys[k][0], storeys[k + 1][0]], off = long * Math.max(0.1, (storeys[k][1] - y[0] - TALL) / (y[1] - y[0])), open: Span = plus ? [run[0] + off, run[1]] : [run[0], run[1] - off];
    r.climb({ x: run, z: lane, y, up, mat, shade: 1.05, thick: 1, rails: side === 'front' ? [true, false] : [false, true] });
    r.well({ x: open, z: lane, y: [storeys[k][1], y[1]], mat: 'whitestone' });
    const b = r.on(`${o.id}-${k + 1}`), n = Math.round((open[1] - open[0]) / 5.8), one = (open[1] - open[0]) / n;
    for (let i = 0; i < n; i++) b.put('common:balustrade', 'wood', open[0] + (i + 0.5) * one, 0, edge, { size: [one], shade: 1.1 });
    if (k + 2 >= storeys.length) b.put('common:balustrade', 'wood', plus ? open[0] : open[1], 0, (lane[0] + lane[1]) / 2, { size: [BROAD], turn: Q, shade: 1.1 });
  }
}

/** The turn of somebody who looks along x and z. */
export const facing = (x: number, z: number) => Math.atan2(-x, z);
/** People at a longTable(): who they are, how far along it from its middle, and on which side. */
export function diners(r: Rooms, room: string, x: number, z: number, turn: number, who: readonly (readonly [look: string, along: number, side: number])[], { chairs = false, long = 8, hours }: { chairs?: boolean; long?: number; hours?: 'day' | 'night' } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn), out = chairs ? 2.5 : 2.35, n = Math.max(1, Math.round(long / 3.2));
  for (const [look, along, side] of who) { const u = chairs ? ((Math.round((along / (long * 0.92) + 0.5) * n - 0.5) + 0.5) / n - 0.5) * long * 0.92 : along, v = side * out; r.who(room, look, 'lean', x + u * c - v * s, z + u * s + v * c, turn + (side > 0 ? Math.PI : 0), { seat: 1.5, ...(hours && { hours }) }); }
}
/** People on the stools of a smallTable() with this seed: who, and which stool. */
export function stools(r: Rooms, room: string, x: number, z: number, seed: number, who: readonly (readonly [look: string, i: number])[], { seats = 3, hours }: { seats?: number; hours?: 'day' | 'night' } = {}) {
  for (const [look, i] of who) { const a = 0.5 + seed + (i * 2 * Math.PI) / seats; r.who(room, look, 'lean', x + 2.7 * Math.cos(a), z + 2.7 * Math.sin(a), facing(-Math.cos(a), -Math.sin(a)), { seat: 1.5, ...(hours && { hours }) }); }
}
