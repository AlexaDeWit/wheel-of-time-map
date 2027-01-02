// The Dragon's Fang: a teardrop on its point, scrawled on a door to accuse those inside of evil.
import { Biome } from '../contracts';
import type { Mat } from '../layers/settlements/kits';
import { Use } from '../layers/settlements/basics';
import type { Placed } from './format';
import { chance, type Model } from './model';

/** Half its width to the left and to the right, from the point up. A hand in a hurry doesn't draw it even. */
const EDGE: readonly (readonly [y: number, left: number, right: number])[] = [
  [0, 0.2, 0.28], [0.4, 0.04, 0.3], [0.8, -0.14, 0.38], [1.2, -0.38, 0.53], [1.6, -0.68, 0.74], [2, -0.92, 0.94], [2.3, -1, 1], [2.6, -0.88, 0.87], [2.84, -0.58, 0.56], [3, -0.14, 0.1],
];
function edge(y: number): [number, number] {
  const k = Math.max(1, EDGE.findIndex((e) => e[0] >= y)), [y0, a, b] = EDGE[k - 1], [y1, c, d] = EDGE[k], t = (y - y0) / (y1 - y0);
  return [a + (c - a) * t, b + (d - b) * t];
}
export function fang(m: Model, rich: boolean) {
  const right = EDGE.map(([y, , x]) => [x, y] as const), left = EDGE.map(([y, x]) => [x, y] as const).reverse(), round = [...right, ...left];
  if (!rich) { m.at(1).plate(round, 0.03, 0.03); return; }
  // The line first, thicker and thinner, then the stick rubbed across it, with the wood showing between the strokes.
  for (let i = 0; i < round.length; i++) {
    const [ax, ay] = round[i], [bx, by] = round[(i + 1) % round.length], w = (k: number) => 0.9 - 0.07 * chance(k % round.length, 3), a = w(i), b = w(i + 1), mid = 2;
    m.at(0.9 + 0.2 * chance(i, 4)).quad([ax * a, mid + (ay - mid) * a, 0.03], [ax, ay, 0.03], [bx, by, 0.03], [bx * b, mid + (by - mid) * b, 0.03]);
  }
  const inside = (x: number, y: number) => { if (y < 0.3 || y > 2.95) return false; const [l, r] = edge(y); return x > l + 0.06 && x < r - 0.06; };
  for (let k = 0; k < 19; k++) {
    const c = 0.3 + k * 0.17 + 0.05 * chance(k, 5), slope = 0.5 + 0.12 * chance(k, 8), high = 0.09 + 0.07 * chance(k, 6), xs = Array.from({ length: 41 }, (_, i) => -1 + i / 20).filter((x) => inside(x, c + slope * x) && inside(x, c + slope * x + high));
    if (xs.length < 2) continue;
    const x0 = xs[0], x1 = xs[xs.length - 1], z = 0.008 + 0.001 * (k % 2);
    m.at(0.7 + 1.2 * chance(k, 7)).quad([x0, c + slope * x0, z], [x1, c + slope * x1, z], [x1, c + slope * x1 + high, z], [x0, c + slope * x0 + high, z]);
  }
}

/** Charcoal. Woven turns the towns' DARK to wine. */
const CHARCOAL: Mat = `stone|${Biome.Snow}`, BLACK = 0.045;
/** How far the face of a door stands out, as a share of its depth, with its straps and panels: see the parts. */
const FACE: Record<string, number> = { door: 0.46, 'door-arched': 0.66, 'door-to-rooms': 0.42, 'door-leaf': 0.98 };
/** Scrawls it on the front door of a house that faces +z. One without such a door is left alone. `when`: see `Placed`. */
export function scrawl(parts: Placed[], when?: string): Placed[] {
  let on: Placed | undefined;
  for (const p of parts) if (p.shape.split(':')[1] in FACE && Math.abs(p.turn) < 0.01 && (!on || p.z > on.z)) on = p;
  if (on) parts.push({ shape: 'common:dragons-fang', mat: CHARCOAL, use: Use.Wall, order: 0, x: on.x, z: on.z + on.d * FACE[on.shape.split(':')[1]], up: on.up + on.h * 0.26, turn: on.turn, w: on.w * 0.42, h: on.h * 0.42, d: 0.03, shade: BLACK, seen: on.w * 0.42, seed: on.seed, ...(when && { when }), ...(on.foot && { foot: on.foot }) });
  return parts;
}
