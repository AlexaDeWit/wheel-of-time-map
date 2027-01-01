// How the Royal Palace is put together: ranges under white tile, domes, towers, walks that wind, and what grows.
import { Biome } from '../../contracts';
import { WATER, type Mat } from '../../layers/settlements/kits';
import type { Raise } from '../format';
import { RED } from './mats';

export { WATER };
/** Gray stone underfoot, in yards and streets, and the pale gravel of the walks. */
export const PAVING: Mat = `stone|${Biome.Ice}`, GRAVEL: Mat = `stone|${Biome.Snow}`;
export const WHITE: Mat = 'whitestone', GOLD: Mat = 'metal', GRAY: Mat = `stone|${Biome.Ice}`;
/** Redstone, and the red tiles of the floors. */
export const REDSTONE: Mat = `stone|${Biome.Rock}`;
export const GRASS: Mat = `leaf|${Biome.Grassland}`, LEAF: Mat = 'leaf';
/** Petals and coloured glass: cloth takes a dye best. */
export const SCARLET: Mat = `sail|${Biome.Rock}`, SUN: Mat = `sail|${Biome.Beach}`, SNOW: Mat = `sail|${Biome.Snow}`, DAYLIGHT: Mat = `sail|${Biome.Ice}`, DEEP: Mat = `sail|${Biome.Ocean}`, VIOLET: Mat = `sail|${Biome.Blight}`;
export const FL = 18, TAU = Math.PI * 2;
type Side = 'front' | 'back' | 'left' | 'right';
export type Sides = Record<Side, Raise>;
/** Stretches of a wall, from one x to another as one faces it. */
type Runs = readonly (readonly [number, number])[];

/** Bays over a stretch of wall. */
export function run(wall: Raise, part: string, mat: Mat, [a, b]: readonly [number, number], y: number, how: { z?: number; high?: number; shade?: number; seen?: number } = {}) {
  return wall.from((a + b) / 2, 0, 0).bays(part, mat, b - a, y, { z: how.z, shade: how.shade, seen: how.seen ?? 0, size: [undefined, how.high, undefined] }).map((x) => x + (a + b) / 2);
}
/** A range of the palace, long along x, with its front along +z: floors of 18 ft, and a roof of white tile. `sides` says where
 *  one can see its walls; `above` leaves out the floors below that one. */
export function range(b: Raise, long: number, deep: number, floors: number, sides: Partial<Record<Side, Runs | true>>, { upper = 'bay-upper', rise = Math.max(10.2, deep * 0.25), balconies = [] as readonly Side[], from = 0, roof = true } = {}): Sides {
  const s = b.walls(long, deep), h = floors * FL;
  b.put('block', WHITE, 0, 0, 0, { size: [long, h, deep], seen: 0 });
  for (const [k, runs] of Object.entries(sides) as [Side, Runs | true][]) {
    const wide = k === 'front' || k === 'back' ? long : deep;
    for (const r of runs === true ? ([[-wide / 2, wide / 2]] as Runs) : runs) for (let f = from; f < floors; f++) {
      const xs = run(s[k], f ? (f === 2 ? 'bay-screen' : upper) : 'bay-ground', WHITE, r, f * FL);
      if (f && balconies.includes(k)) xs.forEach((x, i) => { if ((i + f) % 2) s[k].put('lace-balcony', WHITE, x, f * FL - 2.7, 0.6, { seen: 9 }); });
    }
  }
  if (roof) b.roof('white-tiles', WHITE, { w: long, deep, rise, up: h, shade: 0.94 }).gables(WHITE, { w: long, deep, rise, up: h });
  else for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? long : deep; run(s[k], 'balustrade', WHITE, [-wide / 2, wide / 2], h, { z: -0.6 }); }
  return s;
}
/** A gilded dome, its foot at y, `wide` across. */
export function domed(b: Raise, x: number, y: number, z: number, wide: number) {
  const k = wide / 60, up = y + 16 * k;
  b.put('dome-drum', WHITE, x, y, z, { size: [wide, 16 * k, wide], seen: 0 }).put('dome-gold', GOLD, x, up, z, { size: [wide, 36.8 * k, wide], seen: 0 });
  const f = Math.min(2.1, Math.max(0.5, k * 1.1)); b.put('finial', GOLD, x, up + 36.4 * k, z, { size: [5 * f, 15 * f, 5 * f], seen: 2 });
}
const WIND = 0.5;
/** The banner of Andor, white on red, at the top of whatever is at y. */
export function banner(b: Raise, x: number, y: number, z: number) {
  const fly = b.from(x, y, z, WIND); fly.put('flagpole', GOLD, 0, 0, 0, { size: [1.3, 27, 1.3], seen: 0 }).put('banner', RED, 0.2, 16, 0, { seen: 0, shade: 2.3 });
  for (const s of [-1, 1]) fly.from(4.8, 16.5, s * 0.08, s > 0 ? 0 : Math.PI).put('lion-great', WHITE, 0, 0, 0, { seen: 2, shade: 1.1 });
}
/** A slender tower from the ground, `high` to the floor of its open top, under a white needle or a small gilded dome. */
export function towered(b: Raise, x: number, z: number, high: number, k: number, { top = 'needle' as 'needle' | 'dome', flag = true, gong = false } = {}) {
  b.put('palace-tower', WHITE, x, 0, z, { size: [18 * k, high, 18 * k], seen: 0 }).put('belvedere', WHITE, x, high - 1, z, { size: [17.4 * k, undefined, 17.4 * k], seen: 0 });
  if (gong) b.put('great-gong', GOLD, x, high - 1, z, { seen: 4, shade: 0.75 });
  const up = high + 13.8;
  if (top === 'needle') { const h = 46 * Math.min(1.8, k * 1.1); b.put('needle', WHITE, x, up, z, { size: [16 * k, h, 16 * k], seen: 0 }); if (flag) banner(b, x, up + h - 6, z); }
  else { const w = 16 * k; b.put('dome-gold', GOLD, x, up, z, { size: [Math.max(21.5, w), Math.max(21.5, w) * 0.72, Math.max(21.5, w)], seen: 0 }); if (flag) banner(b, x, up + Math.max(21.5, w) * 0.7, z); else b.put('finial', GOLD, x, up + Math.max(21.5, w) * 0.7, z, { size: [3, 9, 3], seen: 2 }); }
}
/** Flat ground of one stuff: paving, gravel or lawn. */
export const ground = (b: Raise, mat: Mat, x: number, z: number, w: number, d: number, shade = 1, y = 0.25) => b.put('strip', mat, x, 0, z, { size: [w, y, d], seen: 0, shade });

type Spot = readonly [number, number];
/** A walk along a bent line, laid piece by piece. Returns where each piece lies and which way it runs. */
export function walk(b: Raise, points: readonly Spot[], wide = 6.5, part: 'flag-walk' | 'yard' = 'flag-walk', mat: Mat = GRAY, shade = 1): { x: number; z: number; turn: number }[] {
  // Catmull-Rom through the points, in short steps, and then a piece every ten feet.
  const fine: Spot[] = [], P = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
  for (let i = 0; i < points.length - 1; i++) for (let j = 0; j < 12; j++) { const t = j / 12, [p, q, r, s] = [P(i - 1), P(i), P(i + 1), P(i + 2)], c = (k: 0 | 1) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3); fine.push([c(0), c(1)]); }
  fine.push(P(points.length - 1));
  const out: { x: number; z: number; turn: number }[] = [], step = 10.5; let gone = step / 2;
  for (let i = 1; i < fine.length; i++) { const [a, c] = [fine[i - 1], fine[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); while (gone < l) { const t = gone / l; out.push({ x: a[0] + (c[0] - a[0]) * t, z: a[1] + (c[1] - a[1]) * t, turn: Math.atan2(c[1] - a[1], c[0] - a[0]) }); gone += step; } gone -= l; }
  for (const o of out) if (part === 'yard') b.put('yard', mat, o.x, 0.04, o.z, { size: [step + 2, 0.12, wide], turn: o.turn, seen: 0, shade }); else b.put(part, mat, o.x, 0, o.z, { size: [12, undefined, wide], turn: o.turn, seen: 5, shade });
  return out;
}
export const tree = (b: Raise, x: number, z: number, high: number, { bloom, shade = 1, low = false }: { bloom?: Mat; shade?: number; low?: boolean } = {}) => {
  const w = high * (low ? 1.25 : 0.74), h = high * (low ? 0.6 : 0.72), y = high - h;
  b.put('trunk', 'trunk', x, 0, z, { size: [high * 0.07, high * 0.55, high * 0.07], seen: 0 }).put('leafy-crown', LEAF, x, y, z, { size: [w, h, w], turn: x * 1.7, seen: 0, shade });
  if (bloom) b.put('crown-bloom', bloom, x, y, z, { size: [w, h, w], turn: x * 1.7, seen: 6 });
};
export const bed = (b: Raise, x: number, z: number, w: number, petals: Mat, shade = 1, d = w) => b.put('bed-leaves', LEAF, x, 0, z, { size: [w, undefined, d], seen: 6, shade: 0.95 }).put('bed-flowers', petals, x, 0, z, { size: [w, undefined, d], seen: 5, shade });
export const rose = (b: Raise, x: number, z: number, w: number, petals: Mat, shade = 1) => b.put('bush', LEAF, x, 0, z, { size: [w, w * 0.72, w], seen: 4, shade: 0.9, turn: x }).put('bush-bloom', petals, x, 0, z, { size: [w * 1.08, w * 0.8, w * 1.08], seen: 3, shade, turn: x });
/** Flowers along a walk, on one side and then the other. */
export const edged = (b: Raise, pieces: readonly { x: number; z: number; turn: number }[], petals: readonly Mat[], wide = 6.5) => pieces.forEach((m, i) => { const r = b.rng(); if (r < 0.3) return; const s = r < 0.65 ? 1 : -1, d = wide / 2 + 4, x = m.x - Math.sin(m.turn) * s * d, z = m.z + Math.cos(m.turn) * s * d; if (i % 4 === 3) rose(b, x, z, 4.8, petals[i % petals.length]); else b.from(x, 0, z, m.turn).put('bed-leaves', LEAF, 0, 0, 0, { size: [10, undefined, 6.4], seen: 4, shade: 0.95 }).put('bed-flowers', petals[i % petals.length], 0, 0, 0, { size: [10, undefined, 6.4], seen: 4 }); });
/** A low hedge from a to b. */
export function hedge(b: Raise, [ax, az]: Spot, [bx, bz]: Spot, high = 3.5) { b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)).bays('hedge', LEAF, Math.hypot(bx - ax, bz - az), 0, { size: [undefined, high, undefined], seen: 4, shade: 0.9 }); }
/** Roses on slats against a wall. */
export const trellis = (wall: Raise, x: number, petals: Mat, shade = 1, w = 10) => wall.put('trellis', WHITE, x, 0, 0, { size: [w, undefined, undefined], seen: 4 }).put('trellis-leaves', LEAF, x, 0, 0, { size: [w, undefined, undefined], seen: 5 }).put('trellis-roses', petals, x, 0, 0, { size: [w, undefined, undefined], seen: 4, shade });
/** Ten feet of arbour over a walk: vines, and roses if `petals` are given. */
export function arbour(b: Raise, { x, z, turn }: { x: number; z: number; turn: number }, petals?: Mat) {
  const at = b.from(x, 0, z, turn - Math.PI / 2); at.put('hoops', 'wood', 0, 0, 0, { seen: 6 }).put('hoop-leaves', LEAF, 0, 0, 0, { seen: 0, shade: 0.95 }); if (petals) at.put('hoop-roses', petals, 0, 0, 0, { seen: 5, shade: 1.6 });
}
export function fountain(b: Raise, x: number, z: number, wide: number, mat: Mat = WHITE, { lilies = false } = {}) {
  const k = wide / 30;
  b.put('basin', mat, x, 0, z, { size: [wide, undefined, wide], seen: 0 }).put('water', WATER, x, 1.9, z, { size: [25.8 * k, undefined, 25.8 * k], seen: 0 });
  const s = [14 * k, 12 * Math.sqrt(k), 14 * k] as const; b.put('fountain-bowls', mat, x, 0.6, z, { size: s, seen: 0 }).put('fountain-falls', WATER, x, 0.6, z, { size: s, seen: 3, shade: 1.2 });
  if (lilies) { const p = Math.min(24, 20 * k); b.put('lilies', LEAF, x, 2, z, { size: [p, undefined, p], seen: 3 }).put('lily-flowers', SNOW, x, 2, z, { size: [p, undefined, p], seen: 2 }); fishes(b, x, 2, z, 18 * k); }
}
/** Bright fish: gold, white and red. */
export const fishes = (b: Raise, x: number, y: number, z: number, w: number) => [GOLD, SNOW, SCARLET].forEach((m, i) => b.put('fish', m, x, y - 0.1, z, { size: [w, undefined, w], turn: i * 2.1, seen: 1 }));
export const pond = (b: Raise, x: number, z: number, w: number, turn = 0) => {
  const d = w * 0.73, at = b.from(x, 0, z, turn); at.put('pond-rim', GRAY, 0, 0, 0, { size: [w, undefined, d], seen: 0 }).put('pond-water', WATER, 0, 0, 0, { size: [w, undefined, d], seen: 0 });
  for (const [u, v, s] of [[-0.18, 0.1, 15], [0.16, -0.08, 13], [0.02, 0.2, 11]] as const) at.put('lilies', LEAF, u * w, 0.4, v * d, { size: [s, undefined, s], seen: 3, turn: u * 9 }).put('lily-flowers', SNOW, u * w, 0.4, v * d, { size: [s, undefined, s], seen: 2, turn: u * 9 });
  fishes(at, 0.05 * w, 0.4, -0.02 * d, w * 0.4);
};
export const bench = (b: Raise, x: number, z: number, turn = 0) => b.put('stone-bench', WHITE, x, 0, z, { turn, seen: 2 });
/** A wall between two courts, with a round-headed way through it if `door` is given: how far along it, in feet. */
export function partition(b: Raise, [ax, az]: Spot, [bx, bz]: Spot, high = 12) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  at.put('block', WHITE, 0, 0, 0, { size: [long, high, 2], seen: 0 }); for (const t of [0, Math.PI]) at.from(0, 0, 0, t).bays('cornice', WHITE, long, high - 1.6, { z: 0.9, seen: 2 });
  return at;
}
/** Stables of white stone: round-headed doors in a row, and above them a floor of rooms. */
export function stables(b: Raise, long: number, deep: number, floors: number): Sides {
  const s = b.walls(long, deep), h = 17 + (floors - 1) * FL, n = Math.round(long / 19), one = long / n;
  b.put('block', WHITE, 0, 0, 0, { size: [long, h, deep], seen: 0 });
  for (let i = 0; i < n; i++) { const x = (i + 0.5) * one - long / 2; s.front.put('coach-doors', 'wood', x, 0, 0.12, { size: [10.4, 13.4, undefined], seen: 0, shade: 0.95 }).put('coach-arch', WHITE, x, 0, 0, { size: [14.6, 15, undefined], seen: 0 }); if (i % 2) s.front.put('hitchrail', 'wood', x + one / 2, 0, 5); }
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? long : deep; s[k].bays('cornice', WHITE, wide, 15.2, { seen: 2 }); if (floors > 1) run(s[k], 'bay-upper', WHITE, [-wide / 2, wide / 2], 17); }
  b.roof('white-tiles', WHITE, { w: long, deep, rise: 11, up: h, shade: 0.94 }).gables(WHITE, { w: long, deep, rise: 11, up: h });
  return s;
}
