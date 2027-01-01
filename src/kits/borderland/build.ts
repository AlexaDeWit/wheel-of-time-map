// Ways to put Borderland parts together, for any Borderland kit. See parts.ts.
import { DARK, type Mat } from '../../layers/settlements/kits';
import { EAVE, SAG, type Plot, type Raise } from '../format';

export interface Roof { w: number; deep: number; h: number; rise: number }
/** The outside of a pitched roof, in the frame of the front or back wall: how far out it is at a height, and how high at a
 *  distance from the ridge's line. Carried on below its eaves, it is the roof that `lowEaves` lays. */
export const slope = ({ deep, h, rise }: Roof) => {
  const top = h + rise, k = (rise * (1 + SAG)) / ((deep * EAVE) / 2);
  return { /** Feet from the wall, out. */ out: (y: number) => (top - y) / k - deep / 2, up: (z: number) => top - (z + deep / 2) * k, k };
};
/** Carries the roof on both long sides down to `foot` above the ground, on a low stone wall. */
export function lowEaves(sides: ReturnType<Raise['walls']>, roof: Roof, mat: Mat, foot = 3.2, { shade, stone = 'stone' }: { shade?: number; stone?: Mat } = {}) {
  const s = slope(roof), from = roof.h - SAG * roof.rise + 0.25, edge = s.out(foot);
  for (const side of [sides.front, sides.back]) {
    side.bays('skirt', mat, roof.w, foot, { z: s.out(from) , size: [undefined, from - foot, edge - s.out(from)], shade });
    side.put('block', stone, 0, 0, (edge - 1) / 2, { size: [roof.w - 0.3, foot + 0.35, edge - 1], shade: 0.96 });
  }
  return edge;
}
/** A window that looks out of the roof, in a little gable of its own. `y` is its sill. */
export function dormer(side: Raise, roof: Roof, x: number, y: number, walls: Mat, mat: Mat, { wide = 6, shade = 1 } = {}) {
  const s = slope(roof), face = s.out(y - 0.6) - 0.2, high = 5.4, top = y + high, back = s.out(top + 3), deep = face - back;
  side.put('box', walls, x, y - 0.8, face - deep / 2, { size: [wide, high + 0.8, deep], seen: 6 });
  side.put('window-shuttered', 'wood', x, y + 0.3, face, { size: [Math.min(5.6, wide - 0.3), undefined, undefined] });
  const rise = wide * 1.05, far = s.out(top + rise * 0.92);
  side.put('little-roof', mat, x, top - 0.1, (face + 1.2 + far) / 2, { size: [wide + 1.8, rise, face + 1.2 - far], seen: 6, shade });
}
/** A door under a steep little porch that comes out through low eaves. Returns where its front is. */
export function porch(side: Raise, roof: Roof, x: number, walls: Mat, mat: Mat, { door = 'door-strapped', wide = 8, high = 8.4, foot = 3.2, shade = 1 } = {}): number {
  const s = slope(roof), front = Math.max(1.5, s.out(foot) + 1.4), rise = wide * 1.1, far = Math.min(front - 4.5, s.out(high + rise * 0.9));
  side.put('block', walls, x, 0, front / 2, { size: [wide, high, front], seen: 8 });
  side.put('little-roof', mat, x, high - 0.1, (front + 1.5 + far) / 2, { size: [wide + 2, rise, front + 1.5 - far], seen: 8, shade });
  const w = Math.min(wide - 1.6, side.sizeOf(door)[0] * 1.1), h = Math.min(high - 0.6, side.sizeOf(door)[1]);
  side.put(door, 'wood', x, 0.4, front, { size: [w, h, undefined], shade: 1.1 });
  return front;
}
/** A lamp on a bracket, burning. */
export function lamp(wall: Raise, x: number, y: number, z = 0) { wall.put('lantern', DARK, x, y, z).put('lamplight', 'glow', x, y + 0.15, z + 1, { seen: 1 }); }
export function streetLamp(b: Raise, x: number, z: number) { b.put('lamp-post', DARK, x, 0, z, { seen: 5 }).put('lamplight', 'glow', x, 10.3, z, { size: [0.55, 1, 0.55], seen: 1.5 }); }
/** A chimney that comes out of the roof near its ridge. `z` is from the ridge's line. */
export function chimney(b: Raise, roof: Roof, x: number, z: number, over = 7, mat: Mat = 'stone', wide = 5) {
  const s = slope(roof), from = s.up(Math.abs(z) + wide / 2 - roof.deep / 2) - 1, tall = Math.max(14, roof.h + roof.rise + over - from);
  b.put('chimney-cornerwise', mat, x, from, z, { size: [wide, tall, wide], seen: 6 });
}
/** Stone facing on a wall, in as many rows as it is high. */
export function stones(wall: Raise, mat: Mat, wide: number, high: number, y = 0, part = 'ashlar') {
  const [w, h] = wall.sizeOf(part), n = Math.max(1, Math.round(high / h)), many = Math.max(1, Math.round(wide / w));
  for (let i = 0; i < n; i++) for (let k = 0; k < many; k++) wall.put(part, mat, ((k + 0.5) / many - 0.5) * wide, y + (i * high) / n, 0, { size: [wide / many, high / n] });
}
/** Which walls of a house in a row stand free. */
export const free = (p: Plot) => ({ left: p.place === 'alone' || p.place === 'left', right: p.place === 'alone' || p.place === 'right' });
/** A wooden gallery round the top of a square tower `w` by `d`, its floor at `up`, under a pointed roof. */
export function hoardings(t: Raise, w: number, d: number, up: number, rise: number, mat: Mat = 'wood') {
  const s = t.walls(w, d);
  for (const k of ['front', 'back'] as const) s[k].bays('hoarding', 'wood', w + 12, up - 4);
  for (const k of ['left', 'right'] as const) s[k].bays('hoarding', 'wood', d, up - 4);
  t.put('spire', mat, 0, up + 7.2, 0, { size: [w + 16, rise, d + 16], seen: 0, shade: 0.9 });
}
