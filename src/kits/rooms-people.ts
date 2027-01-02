// Where everybody in a building's rooms is, and the light on them. The worker that draws the rooms works it out with them, and
// layers/rooms/people.ts puts the figures there. How to place somebody is in docs/ROOMS.md.
import type { MoveName } from '../people/moves';
import { chance } from './model';
import { EYE, footing, roomAt, type Figure, type Plan } from './rooms';

/** Numbers of each point that somebody can be at: x, y and z in the building's frame, the day and the lamplight there, about 1
 *  for plenty, and how much more comes from one side than from the other, along x and along z. */
export const POINT = 7;
export interface Somebody {
  look: string; does: MoveName; /** As in Figure. */ turn: number; seat?: number; when?: string; hours?: 'day' | 'night'; round?: boolean;
  /** One point, or their whole way with one for every PACE feet or so. */
  at: Float32Array<ArrayBuffer>;
  /** The part of the building that each point is in. */
  parts: string[];
  /** Seconds of rest at some of the points. */
  rests: [point: number, seconds: number][];
  /** Who they go along with, and the points at which the way turns, which two who go together have at the same time. */
  after?: Figure['after']; turns?: number[];
  dyes?: Figure['dyes'];
  seed: number;
}
export const PACE = 2;
type P3 = [number, number, number];
/** The height of a chest, and the ways that one may face there. */
const CHEST = 3.6, SIDES: P3[] = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
/** Seconds that somebody rests who comes to a corner, if the recipe doesn't say. */
const TURNS = 0;

/** `lightAt` gives the day and the lamplight on a surface at a point that faces some way, or null in the thickness of a wall. */
export function peopled(figures: readonly Figure[], plan: Plan, lightAt: (p: P3, n: P3) => [number, number] | null): Somebody[] {
  return figures.map(({ look, does, way, y, turn, seat, when, hours, round, after, dyes }, i): Somebody => {
    const points: number[] = [], parts: string[] = [], rests: Somebody['rests'] = [], turns: number[] = [];
    let floor = y, last: number[] = [0.3, 0.3, 0, 0], part = '';
    const put = (x: number, z: number) => {
      floor = footing(plan, x, z, floor + EYE)?.floor ?? floor;
      const at: P3 = [x, floor + CHEST, z], lit = SIDES.map((n) => lightAt(at, n));
      if (lit.every((l) => l)) {
        const [day, lamp] = [0, 1].map((k) => lit.reduce((s, l) => s + l![k], 0) / lit.length), sum = lit.map((l) => l![0] + l![1]), more = (a: number, b: number) => (sum[a] - sum[b]) / (sum[a] + sum[b] + 0.02);
        last = [day, lamp, more(0, 1), more(2, 3)];
      }
      part = roomAt(plan, x, z, floor + 1)?.part ?? part;
      points.push(x, floor, z, ...last); parts.push(part);
    };
    const all = round ? [...way, way[0]] : way;
    all.forEach(([x, z, rest = TURNS], k) => {
      if (k) { const [px, pz] = all[k - 1], n = Math.max(1, Math.round(Math.hypot(x - px, z - pz) / PACE)); for (let j = 1; j < n; j++) put(px + ((x - px) * j) / n, pz + ((z - pz) * j) / n); }
      if (rest) rests.push([parts.length, rest]);
      turns.push(parts.length);
      put(x, z);
    });
    return { look, does, turn, at: Float32Array.from(points), parts, rests, seed: Math.floor(chance(i, 61) * 1e6), ...(seat !== undefined && { seat }), ...(when && { when }), ...(hours && { hours }), ...(round && { round, turns }), ...(after && { after }), ...(dyes && { dyes }) };
  });
}
