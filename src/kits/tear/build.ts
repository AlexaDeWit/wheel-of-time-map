// Ways to put Tairen parts together. See parts.ts.
import { Biome } from '../../contracts';
import { DARK, SLATE, TILE, type Mat } from '../../layers/settlements/kits';
import { EAVES } from '../../layers/settlements/basics';
import { EAVE, SAG, signs, type Plot, type Raise, type Say } from '../format';
import { SWEEP } from './parts';

export const GOLD: Mat = `roof|${Biome.Desert}`, GREEN: Mat = `roof|${Biome.Forest}`, BLUE: Mat = `roof|${Biome.Ocean}`, RED: Mat = TILE, YELLOW: Mat = `roof|${Biome.Steppe}`, /** The pale wood that the books tell of in a Tairen kitchen. */ PALE: Mat = `wood|${Biome.City}`, CANE: Mat = `wood|${Biome.Steppe}`, HERB: Mat = `leaf|${Biome.Forest}`;
export type Sides = ReturnType<Raise['walls']>;
export type Side = keyof Sides;
/** A roof over walls w by deep, `up` high. */
export interface Top { w: number; deep: number; rise: number; up: number }

/** How bright a roof is laid, so that tile and slate sit well beside each other. */
export const sheen = (mat: Mat) => (mat === TILE ? 1.5 : 1);
/** The outside of a hip roof's front slope, in the frame of the front wall. */
export const hipSlope = ({ deep, rise, up }: Top) => {
  const k = (1.05 * rise) / (0.58 * deep);
  return { k, /** How high it is so far out from the wall. */ at: (z: number) => up + rise - (z + deep / 2) * k, /** How far out it is at a height. */ out: (y: number) => (up + rise - y) / k - deep / 2 };
};
/** Corners that turn up, and a curl at each end of the ridge, on a hip roof from `Raise.hip()`. */
export function corners(b: Raise, { w, deep, rise, up }: Top, mat: Mat, shade = sheen(mat)) {
  const ex = 0.56 * EAVES * w, ez = 0.58 * deep, ridge = 0.2 * EAVES * w, run = { x: ex - ridge, z: ez }, drop = 1.05 * rise, sides = b.walls(0, 0);
  const share = Math.max(Math.min(0.34, 4.4 / drop, 5.5 / Math.max(run.x, run.z)), 2.3 / run.x), long = SWEEP.long / SWEEP.inset;
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const ends = k === 'left' || k === 'right', along = (ends ? run.z : run.x) * share, out = (ends ? run.x : run.z) * share, edge = ends ? ez : ex, face = ends ? ex : ez;
    for (const s of [1, -1]) sides[k].put(s > 0 ? 'sweep-r' : 'sweep-l', mat, s * (edge - (long * along) / 2), up - 0.05 * rise, face - out, { size: [long * along, drop * share, out], shade });
  }
  const cx = run.x * share, cz = run.z * share;
  for (const sx of [1, -1]) {
    for (const sz of [1, -1]) b.put('horn', mat, sx * (ex - cx), up - 0.05 * rise, sz * (ez - cz), { size: [undefined, drop * share, Math.hypot(cx, cz)], turn: Math.atan2(-sx * cx, sz * cz), shade });
    b.put('finial', mat, sx * ridge, up + rise, 0, { turn: -sx * Math.PI / 2, shade });
  }
}
/** A hip roof with all that belongs to it. */
export function hipped(b: Raise, t: Top, mat: Mat, { as }: { as?: 'roof' } = {}) {
  b.hip(t.w > 55 ? (mat === SLATE ? 'hip-great-slate' : 'hip-great') : mat === SLATE ? 'hip-slate' : 'hip-tile', mat, { ...t, as, shade: sheen(mat) });
  corners(b, t, mat);
}
/** A pitched roof whose edges turn up at the corners. */
export function pitched(b: Raise, t: Top, mat: Mat, walls: Mat, { as, place = 'alone' }: { as?: 'roof'; place?: Plot['place'] } = {}) {
  const shade = sheen(mat), name = mat === SLATE ? 'slate' : 'tile', { w, deep, rise, up } = t, out = (deep * EAVE) / 2, drop = rise * (1 + SAG), share = Math.min(0.42, 5.6 / drop);
  b.roof(name, mat, { ...t, as, place, shade }).gables(walls, { ...t, as });
  for (const s of [1, -1]) if (place === 'alone' || place === (s > 0 ? 'right' : 'left')) {
    for (const z of [1, -1]) b.put('horn', mat, s * (w / 2 + 0.1), up - SAG * rise, z * out * (1 - share), { size: [1.3, drop * share, out * share], turn: z > 0 ? 0 : Math.PI, shade });
    b.put('finial', mat, s * (w / 2 - 1), up + rise, 0, { turn: -s * Math.PI / 2, shade });
  }
}
/** Small windows in a hip roof's front slope, seen from `side`. `t` is as that side sees it. */
export function dormers(side: Raise, t: Top, xs: readonly number[], y: number, walls: Mat, mat: Mat) {
  const z = hipSlope(t).out(y - 0.3);
  for (const x of xs) side.put('dormer', walls, x, y, z).put('dormer-roof', mat, x, y + 4.2, z, { shade: sheen(mat) });
}
/** Facing on a wall, in as many rows as it is high. */
export function face(wall: Raise, part: string, mat: Mat, wide: number, high: number, y = 0, rows?: number, shade = 1) {
  const [, h] = wall.sizeOf(part), n = rows ?? Math.max(1, Math.round(high / h));
  for (let i = 0; i < n; i++) wall.bays(part, mat, wide, y + (i * high) / n, { size: [undefined, high / n], shade });
}
/** What walls of each material are dressed with: squared stone, rough stone, or planks. */
export function dress(wall: Raise, mat: Mat, wide: number, high: number, { rough = false, great = false, storeys = 1, foot = 1.6 } = {}) {
  if (mat === 'wood') face(wall, 'planks', mat, wide, high - foot, foot, storeys);
  else if (great) face(wall, 'ashlar-great', mat, wide, high - foot, foot);
  else if (mat !== 'whitestone') face(wall, rough ? 'fieldstone' : 'ashlar', mat, wide, high - foot, foot);
  if (foot) plinth(wall, wide, foot + 0.2);
}
/** Stones along the foot of a wall, as long as they may be. */
export function plinth(wall: Raise, wide: number, high = 1.8, shade = 0.9) {
  const n = Math.ceil(wide / 20.9), one = wide / n;
  for (let i = 0; i < n; i++) wall.put('footing', 'stone', (i + 0.5) * one - wide / 2, 0, 0, { size: [one, high, undefined], shade });
}
/** Evenly spread places along a wall. */
export const spread = (many: number, wide: number) => Array.from({ length: many }, (_, i) => ((i + 0.5) / many - 0.5) * wide);
export const lamp = (wall: Raise, x: number, y: number, z = 0.3) => { wall.put('lantern', DARK, x, y, z).put('lamplight', 'glow', x, y + 0.15, z + 1, { seen: 1 }); };
/** A door with the step up to it, and the clogs of whoever is in. */
export function entry(wall: Raise, x: number, { wide = 4.8, high = 8, clogs = 1, foot = 0.4, side = 1 } = {}) {
  wall.put('door', PALE, x, foot, 0.3, { size: [wide, high, undefined], shade: 1.15 }).put('steps', 'stone', x, -0.6, 0.3, { size: [5.2, 1.1, undefined] });
  for (let i = 0; i < clogs; i++) wall.put('clogs', PALE, x + side * (wide / 2 + 2.1), 0.02 + i * 0, 1.1 + i * 1.3, { shade: 1.25 });
}

export const BOOK = {
  roofs: { what: 'The roofs are slate or tile, with sharp corners that turn up.', basis: 'book', src: [{ book: 'TDR', ch: 48 }, { book: 'TSR', ch: 22 }, { book: 'KoD', ch: 21 }] },
  walls: { what: 'Houses and inns are of wood or stone, inside the wall much as outside it.', basis: 'book', src: [{ book: 'TDR', ch: 48 }, { book: 'TDR', ch: 50 }] },
  clogs: { what: 'People wear high wooden platforms under their shoes against the mud, and leave them at the door.', basis: 'book', src: [{ book: 'TDR', ch: 48 }, { book: 'TDR', ch: 49 }] },
} satisfies Record<string, Say>;
export const GUESS = {
  curve: { what: 'How far the corners sweep, and the curls on the ridges.', basis: 'guess', why: 'The books say that corners are sharp and turn up, and no more.' },
  openings: { what: 'The casements are narrow, with slatted shutters. The doors are behind a high sill, and carved with tall grass.', basis: 'guess', why: 'No window or door of an ordinary house is described. A kitchen cupboard in the Maule is carved with such grass, and a sill keeps mud out.' },
} satisfies Record<string, Say>;

export interface Inn {
  /** The house itself. */
  w: number; deep: number; storeys: number; floor: number; rise: number; walls: Mat; roof: Mat;
  dormers?: number;
  /** Muddy streets have a boardwalk. */
  paved: boolean;
  shows: Parameters<typeof signs>[3]; board?: Mat;
  /** Brightness of the walls. */
  shade?: number;
}
/** An inn on a street, with its yard and its stable behind. It covers w + 24 by deep + 104, or a little more. */
export function inn(b: Raise, o: Inn) {
  const { w, deep, storeys, floor, rise, walls, roof } = o, h = storeys * floor, yardDeep = 58, house = b.from(0, 0, (yardDeep + 30) / 2), t = { w, deep, rise, up: h }, sides = house.walls(w, deep);
  house.put('body', walls, 0, 0, 0, { size: [w, h, deep], seen: 0, shade: o.shade });
  hipped(house, t, roof);
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const wide = k === 'front' || k === 'back' ? w : deep, wall = sides[k], many = Math.max(2, Math.floor(wide / 9.5)), xs = spread(many, wide * 0.95);
    if (walls === 'wood') { dress(wall, walls, wide, h, { storeys }); } else { face(wall, 'ashlar', walls, wide, h - 1.6, 1.6, undefined, o.shade); plinth(wall, wide, 1.8, 0.8); }
    for (let s = 1; s < storeys; s++) for (const x of xs) wall.put('window', PALE, x, s * floor + 2.2, 0.3, { size: [Math.min(5.6, wide / many - 0.7), undefined, undefined] });
    if (k === 'front' || k === 'back') wall.bays('pent', roof, wide, floor - 1.6, { z: 0.1, shade: sheen(roof) });
    if (k === 'left' || k === 'right') for (const x of xs) wall.put('window', PALE, x, 2.8, 0.3, { size: [Math.min(5.6, wide / many - 0.7), 4.6, undefined] });
  }
  const { front, back } = sides, door = -w * 0.04;
  entry(front, door, { wide: 5.6, high: Math.min(8, floor - 2), clogs: o.paved ? 1 : 2 });
  for (const s of [-1, 1]) for (const x of spread(Math.max(1, Math.floor((w / 2 - 6) / 10.5)), w / 2 - 7)) front.put('window-wide', PALE, door + s * (w / 4 + 2.2) + x - (s < 0 ? 0 : -0.6), 2.4, 0.3, { size: [8.2, Math.min(5.2, floor - 4.4), undefined] });
  for (const s of [-1, 1]) lamp(front, door + s * 4.1, 5.2);
  signs(front, door + 7.4, floor + 1.6, o.shows, o.board);
  entry(back, w * 0.22, { high: Math.min(8, floor - 2) });
  for (const x of spread(3, w * 0.5)) back.put('window', PALE, x - w * 0.2, 2.8, 0.3, { size: [undefined, 4.4, undefined] });
  for (const [x, z] of [[-0.3, -3], [0.24, 3.5], [0.34, -4]]) house.put('chimney', 'stone', x * w, h + rise * (Math.abs(x) > 0.3 ? 0.18 : 0.45), z, { size: [4.2, Math.min(23, rise * (Math.abs(x) > 0.3 ? 0.82 : 0.55) + 6.5), undefined], seen: 5 });
  if (o.dormers) for (const k of ['front', 'back'] as const) dormers(sides[k], t, spread(o.dormers, w * 0.56), h + 1.6, walls, roof);
  if (!o.paved) front.bays('walk', PALE, w, 0, { z: 6.2 });
  for (const s of [-1, 1]) front.put('bench', 'wood', door + s * w * 0.27, 0, 2, { size: [5.4, undefined, undefined] });

  // The yard, its stable under slate along the far side.
  const yard = house.from(0, 0, -deep / 2), W = w + 16, S = { w: W - 4, deep: 26, up: 11, rise: 14 }, stable = yard.from(0, 0, -yardDeep + S.deep / 2 - 13 + 10), wall = stable.walls(S.w, S.deep);
  yard.put('yard', `road|${Biome.City}`, 0, 0, -yardDeep / 2 + 6, { size: [W, 0.1, yardDeep - 16], seen: 0 });
  stable.put('body', 'stone', 0, 0, 0, { size: [S.w, S.up, S.deep], seen: 0 });
  pitched(stable, S, SLATE, 'stone');
  for (const k of ['front', 'back', 'left', 'right'] as const) face(wall[k], 'fieldstone', 'stone', k === 'front' || k === 'back' ? S.w : S.deep, S.up, 0);
  for (const x of spread(2, S.w * 0.8)) wall.front.put('barn-door', 'wood', x, 0, 0.3, { size: [9, 9.2, undefined] });
  for (const x of spread(3, S.w)) wall.front.put('window-small', PALE, x * 1.28, 5.6, 0.3);
  wall.front.put('trough', 'stone', 0, 0, 3).put('hitchrail', 'wood', 0, 0, 7.5);
  for (const x of [0, 2.5, 5]) back.put('barrel', 'wood', -w / 2 + 3 + x, 0, 2, { shade: b.between(0.9, 1.15) });
  back.put('firewood', 'wood', w * 0.42, 0, 0.5, { size: [7, 4.4, undefined] });
}
/** The ground an inn of this size needs. */
export const innGround = (w: number, deep: number): [number, number] => [w + 30, deep + 130];
