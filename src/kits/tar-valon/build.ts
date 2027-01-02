// Ways to put Tar Valon's parts together, and the facts that many of its buildings share.
import { EAVES } from '../../layers/settlements/basics';
import type { Mat } from '../../layers/settlements/kits';
import { type Plot, type Raise, type Say } from '../format';
import { house as shellOf, type Main } from '../andor/inns';
import { along, clad, corners, line, SIDES, type Box, type Side, type Walls } from '../andor/shell';
import { WHITE, sheen, SLATE } from './mats';

export { along, clad, corners, line, SIDES, type Box, type Main, type Side, type Walls };
export { entrance, lamp } from '../andor/shell';
export { book, chimneys, coachGate, hang, rows, stable, yardWall, YARD } from '../andor/inns';

/** Roofs here lean less than elsewhere: "slightly sloping". Bays made for a low pitch. */
export const lowCover = (roof: Mat, deep = 0) => (roof === SLATE ? (deep > 44 ? 'slates-great' : 'slates-low') : 'tiles-low');
/** The box and the low roof of a house in the city. */
export function lowShell(b: Raise, m: { w: number; deep: number; h: number; rise: number; body: Mat; roof: Mat; as?: 'roof'; place?: Plot['place']; shade?: number }): Walls {
  const r = { w: m.w, deep: m.deep, rise: m.rise, up: m.h, as: m.as };
  b.put('body', m.body, 0, 0, 0, { size: [m.w, m.h, m.deep], as: m.as && 'walls', seen: 0, shade: m.shade });
  b.roof(lowCover(m.roof, m.deep), m.roof, { ...r, place: m.place, shade: sheen(m.roof) }).gables(m.body, { ...r, shade: m.shade });
  return b.walls(m.w, m.deep);
}
export const house = shellOf;
/** Carving is white on white, so it is laid a little brighter than the wall. */
const CUT = 1.06;
export const frieze = (walls: Walls, box: Pick<Box, 'w' | 'deep'>, part: 'frieze' | 'waves' | 'cable', y: number, sides: readonly Side[] = ['front'], high?: number, mat: Mat = WHITE) => { for (const k of sides) walls[k].bays(part, mat, along(k, box) + 0.5, y, { z: 0.06, size: [undefined, high], seen: 3, shade: CUT }); };
/** Great leaves up the edge of a wall. */
export function climbing(wall: Raise, x: number, high: number, mat: Mat = WHITE) { const n = Math.max(1, Math.round(high / 10)), one = high / n; for (let i = 0; i < n; i++) wall.put('frieze-climbing', mat, x, i * one, 0.06, { size: [undefined, one, undefined], seen: 3, shade: CUT }); }
/** A tall window under a scallop. `y` is the underside of its sill, `high` its height up to the shell. */
export function shellWindow(wall: Raise, x: number, y: number, high = 7, wide = 5.2, mat: Mat = WHITE) {
  const k = high / 7.02, u = wide / 5.2;
  wall.put('surround-shell', mat, x, y, 0.12, { size: [wide, 9.2 * k, undefined], shade: CUT }).put('casement', 'wood', x, y + 0.66 * k, 0.2, { size: [3.4 * u, 6.1 * k, undefined] });
}
/** Somebody in stone, in a niche with a shell over her head. */
export function figure(wall: Raise, x: number, y: number, k = 1) {
  wall.put('niche', WHITE, x, y, 0.08, { size: [5.4 * k, 11.2 * k, 1.9 * k], shade: CUT }).put('statue', WHITE, x, y + 1.9 * k, 1.08 * k, { size: [2.85 * k, 6.1 * k, 2.85 * k], shade: 1.12, seen: 3 });
}
/** An open turret on the ridge. */
export function cupola(b: Raise, x: number, ridge: number, { k = 1, dome = WHITE, shade = 1 }: { k?: number; dome?: Mat; shade?: number } = {}) {
  b.put('cupola', WHITE, x, ridge - 3.4 * k, 0, { size: [9 * k, 13 * k, 9 * k], seen: 7 * k }).put('cupola-dome', dome, x, ridge + 9 * k, 0, { size: [9 * k, 8.5 * k, 9 * k], seen: 7 * k, shade });
}
/** A hip roof in tile or slate, as the towns draw it. */
export const hipped = (b: Raise, t: { w: number; deep: number; rise: number; up: number; as?: 'roof' }, roof: Mat) => b.hip(roof === SLATE ? 'slate-hip' : 'tile-hip', roof, { ...t, shade: sheen(roof) });
/** Bays of field wall from a to b. */
export const fieldWall = (b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], mat: Mat = 'stone', shade = 1) => b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).bays('field-wall', mat, Math.hypot(bx - ax, bz - az), 0, { shade });
/** Rough stone over walls, in one or two rows. */
export function rubbled(walls: Walls, box: Box, mat: Mat, sides: readonly Side[] = SIDES, shade = 1) { const n = Math.max(1, Math.round(box.h / 10.5)), one = box.h / n; for (const k of sides) for (let i = 0; i < n; i++) walls[k].bays('fieldstone', mat, along(k, box), i * one, { size: [undefined, one], seen: 0, shade }); }
export const reach = (w: number) => w * EAVES;

const src = (book: string, ch: number | string) => ({ book, ch });
export const BOOK = {
  harbor: { what: 'Round Southharbor people built what the Ogier did not, and tried to equal them, with statues in niches, cupolas on the roofs, worked cornices and carved friezes, even on inns for sailors and on chandlers’ shops.', basis: 'book', src: [src('TDR', 30)] },
  leaves: { what: 'One frieze of white stone, cut as huge grape leaves, runs up where two buildings join. Mat climbs it.', basis: 'book', src: [src('TDR', 30)] },
  roofs: { what: 'The tiled roofs slope only a little.', basis: 'book', src: [src('TDR', 30)] },
  bridges: { what: 'Bridges cross over the streets there, many of them wooden, none higher than the fourth storey.', basis: 'book', src: [src('TDR', 30)] },
  cobbles: { what: 'The streets by the harbor are cobbled.', basis: 'book', src: [src('TDR', 30), src('TDR', 31)] },
  inns: { what: 'Even the city’s inns, stables and plain dwellings carry carvings fit for a palace.', basis: 'book', src: [src('NS', 4), src('TDR', 11)] },
} satisfies Record<string, Say>;
export const GUESS = {
  white: { what: 'The walls are white stone, or brick between white corners.', basis: 'guess', why: 'The books call the city and its harbor walls white, and do not say what these newer houses are made of.' },
  shells: { what: 'There are scallop shells over the windows, and running waves and rope cut in the stone.', basis: 'guess', why: 'Ogier buildings in the city look like shells and waves, so those who copied them might have begun there.' },
  size: { what: 'Its size, its storeys, and where doors, windows and chimneys stand.', basis: 'guess', why: 'The books give none of these.' },
} satisfies Record<string, Say>;
export const unsigned = (what: string): Say => ({ what, basis: 'guess', why: 'The books never describe this sign, so the picture is ours and comes from the name.' });
