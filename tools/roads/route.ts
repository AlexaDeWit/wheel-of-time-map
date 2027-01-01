// Finds the way a road would really take between two places: along slopes and not up them, back and forth where there
// is no other way up, over the lowest gap, and straight across few rivers. Pure: roads.ts gives it the ground.
import type { XY } from '../../src/contracts';

/** The ground on a grid of `step` miles, with (i, j) at (i * step, j * step). */
export interface Land {
  step: number;
  /** Feet above the sea. */
  ft(i: number, j: number): number;
  /** How many miles of good level ground a mile here is worth: water, bogs, a river's edge. 1 or more, or a little
   *  less where there is a road already. */
  toll(i: number, j: number): number;
}

const FEET = 6000; // a mile of the books
/** Carts manage about one in ten. Steeper ground is climbed at an angle, or costs far more than going round. */
const EASY = 0.1, STEEP = 0.13;
/** What a mile at this grade is worth in level miles, where the road can be drawn no finer than the grid. */
export const climb = (grade: number) => { const g = grade * grade, h = g / (STEEP * STEEP); return 1 + g / (EASY * EASY) + h * h; };
/** The same on a grid too coarse for bends: what is steeper than easy is climbed on bends that are not drawn yet. */
export const wound = (grade: number) => (Math.abs(grade) < EASY ? 1 + (grade / EASY) ** 2 : (2 * Math.abs(grade)) / EASY);

/** Sixteen ways to go, in order round the compass. */
export const WAYS = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [-1, 2], [-1, 1], [-2, 1], [-1, 0], [-2, -1], [-1, -1], [-1, -2], [0, -1], [1, -2], [1, -1], [2, -1]] as const;
/** What a turn costs in miles, by sixteenths of a full one. A hairpin needs room and a wall to hold it up. */
const TURN = [0, 0.006, 0.02, 0.05, 0.1, 0.15, 0.2, 0.24, 0.3];

/** A queue that gives back the least first. */
class Queue {
  private keys = new Float64Array(1 << 16);
  private ids = new Int32Array(1 << 16);
  size = 0;
  push(key: number, id: number) {
    if (this.size === this.keys.length) {
      const k = new Float64Array(this.size * 2), d = new Int32Array(this.size * 2);
      k.set(this.keys); d.set(this.ids);
      this.keys = k; this.ids = d;
    }
    const { keys, ids } = this;
    let n = this.size++;
    while (n) { const up = (n - 1) >> 1; if (keys[up] <= key) break; keys[n] = keys[up]; ids[n] = ids[up]; n = up; }
    keys[n] = key; ids[n] = id;
  }
  /** The key of the last one taken. */
  key = 0;
  pop(): number {
    const { keys, ids } = this, top = ids[0], n = --this.size, key = keys[n], id = ids[n];
    this.key = keys[0];
    let at = 0;
    for (;;) {
      let kid = 2 * at + 1;
      if (kid >= n) break;
      if (kid + 1 < n && keys[kid + 1] < keys[kid]) kid++;
      if (keys[kid] >= key) break;
      keys[at] = keys[kid]; ids[at] = ids[kid]; at = kid;
    }
    keys[at] = key; ids[at] = id;
    return top;
  }
}

/** The cells within `wide` miles of a line, numbered, with their ground read once. */
function strip(land: Land, line: XY[], wide: number) {
  const { step } = land, xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), r = Math.ceil(wide / step);
  const i0 = Math.floor(Math.min(...xs) / step) - r - 2, j0 = Math.floor(Math.min(...ys) / step) - r - 2;
  const w = Math.ceil(Math.max(...xs) / step) + r + 3 - i0, h = Math.ceil(Math.max(...ys) / step) + r + 3 - j0;
  const number = new Int32Array(w * h), cells: number[] = [];
  const reach = (wide / step) ** 2;
  for (let n = 0; n < Math.max(1, line.length - 1); n++) {
    const [ax, ay] = line[n].map((v) => v / step), [bx, by] = line[Math.min(n + 1, line.length - 1)].map((v) => v / step), dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1;
    for (let j = Math.floor(Math.min(ay, by)) - r; j <= Math.ceil(Math.max(ay, by)) + r; j++) for (let i = Math.floor(Math.min(ax, bx)) - r; i <= Math.ceil(Math.max(ax, bx)) + r; i++) {
      const at = (j - j0) * w + i - i0;
      if (number[at]) continue;
      const t = Math.min(1, Math.max(0, ((i - ax) * dx + (j - ay) * dy) / len));
      if ((i - ax - t * dx) ** 2 + (j - ay - t * dy) ** 2 <= reach) number[at] = cells.push(at);
    }
  }
  const ft = new Float32Array(cells.length + 1), toll = new Float32Array(cells.length + 1);
  cells.forEach((at, n) => { const i = (at % w) + i0, j = Math.floor(at / w) + j0; ft[n + 1] = land.ft(i, j); toll[n + 1] = land.toll(i, j); });
  const nearest = ([x, y]: XY) => number[(Math.round(y / step) - j0) * w + Math.round(x / step) - i0];
  const place = (n: number): XY => [((cells[n - 1] % w) + i0) * step, (Math.floor(cells[n - 1] / w) + j0) * step];
  return { number, cells, ft, toll, w, nearest, place, count: cells.length + 1 };
}

/** The broad way from the first point of a line to its last, never more than `wide` miles off it. */
export function broadWay(land: Land, line: XY[], wide: number): XY[] {
  const s = strip(land, line, wide), from = s.nearest(line[0]), to = s.nearest(line.at(-1)!);
  const cost = new Float64Array(s.count).fill(Infinity), back = new Int32Array(s.count), queue = new Queue();
  const moves = WAYS.map(([i, j]) => ({ at: j * s.w + i, miles: Math.hypot(i, j) * land.step }));
  cost[from] = 0;
  queue.push(0, from);
  while (queue.size) {
    const n = queue.pop(), c = queue.key;
    if (n === to) break;
    if (c > cost[n]) continue;
    for (const { at, miles } of moves) {
      const m = s.number[s.cells[n - 1] + at];
      if (!m) continue;
      const next = c + miles * (s.toll[n] + s.toll[m]) / 2 * wound((s.ft[m] - s.ft[n]) / (miles * FEET));
      if (next < cost[m]) { cost[m] = next; back[m] = n; queue.push(next, m); }
    }
  }
  if (!Number.isFinite(cost[to])) throw new Error(`No way from ${line[0]} to ${line.at(-1)}`);
  const out: XY[] = [];
  for (let n = to; n; n = back[n]) out.push(s.place(n));
  return out.reverse();
}

/** The way bend by bend, within `wide` miles of a broad one. `heading` is the way it sets out, of WAYS, or -1. */
export function closeWay(land: Land, line: XY[], wide: number, heading = -1): { points: XY[]; headings: number[] } {
  const s = strip(land, line, wide), from = s.nearest(line[0]), to = s.nearest(line.at(-1)!);
  const cost = new Float64Array(s.count * 16).fill(Infinity), back = new Int32Array(s.count * 16).fill(-1), queue = new Queue();
  const moves = WAYS.map(([i, j]) => ({ at: j * s.w + i, miles: Math.hypot(i, j) * land.step }));
  for (let d = 0; d < 16; d++) if (heading < 0 || d === heading) { cost[from * 16 + d] = 0; queue.push(0, from * 16 + d); }
  let end = -1;
  while (queue.size) {
    const state = queue.pop(), c = queue.key, n = state >> 4, was = state & 15;
    if (n === to) { end = state; break; }
    if (c > cost[state]) continue;
    for (let d = 0; d < 16; d++) {
      const { at, miles } = moves[d], m = s.number[s.cells[n - 1] + at];
      if (!m) continue;
      const turn = Math.abs(d - was), next = c + TURN[turn > 8 ? 16 - turn : turn] + miles * (s.toll[n] + s.toll[m]) / 2 * climb((s.ft[m] - s.ft[n]) / (miles * FEET)), to = m * 16 + d;
      if (next < cost[to]) { cost[to] = next; back[to] = state; queue.push(next, to); }
    }
  }
  if (end < 0) throw new Error(`No way from ${line[0]} to ${line.at(-1)}`);
  const points: XY[] = [], headings: number[] = [];
  for (let n = end; n >= 0; n = back[n]) { points.push(s.place(n >> 4)); headings.push(n & 15); }
  return { points: points.reverse(), headings: headings.reverse() };
}

/** A point every `gap` miles or less, with the corners of the grid worn off. The ends stay where they are. */
export function ease(line: XY[], gap: number, rounds: number): XY[] {
  let out: XY[] = [line[0]];
  for (let n = 1; n < line.length; n++) {
    const [ax, ay] = line[n - 1], [bx, by] = line[n], parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / gap - 1e-6));
    for (let k = 1; k <= parts; k++) out.push([ax + ((bx - ax) * k) / parts, ay + ((by - ay) * k) / parts]);
  }
  for (let k = 0; k < rounds; k++) out = out.map((p, n, all): XY => {
    if (!n || n === all.length - 1) return p;
    const a = all[n - 1], b = all[n + 1];
    return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
  });
  return out;
}

export type Point = [x: number, y: number, ft: number];

/** Leaves out the points that lie close to the line through the rest (Douglas-Peucker): within `off` miles, which each
 *  point has its own of, and within a foot of its height for each thousandth of a mile of that. */
export function thin(line: Point[], off: number[]): Point[] {
  const keep = new Uint8Array(line.length), todo = [[0, line.length - 1]];
  keep[0] = keep[line.length - 1] = 1;
  while (todo.length) {
    const [a, b] = todo.pop()!, [ax, ay] = line[a], dx = line[b][0] - ax, dy = line[b][1] - ay, len = dx * dx + dy * dy || 1;
    let far = 1, at = 0;
    for (let n = a + 1; n < b; n++) {
      const [x, y] = line[n], t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / len)), d = Math.max(Math.hypot(x - ax - t * dx, y - ay - t * dy), Math.abs(line[n][2] - line[a][2] - t * (line[b][2] - line[a][2])) / 1000) / off[n];
      if (d > far) { far = d; at = n; }
    }
    if (at) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return line.filter((_, n) => keep[n]);
}

/** A height for a road at each point of it: the ground's, but never steeper than `most`. Half of what is too steep is dug
 *  through and half is filled up. Ends and even ground stay as they are. */
export function grade(line: XY[], ft: number[], most: number): number[] {
  const high = [...ft], low = [...ft], gap = line.map((p, n) => (n ? Math.hypot(p[0] - line[n - 1][0], p[1] - line[n - 1][1]) * FEET * most : 0));
  for (let n = 1; n < ft.length; n++) { high[n] = Math.max(high[n], high[n - 1] - gap[n]); low[n] = Math.min(low[n], low[n - 1] + gap[n]); }
  for (let n = ft.length - 2; n >= 0; n--) { high[n] = Math.max(high[n], high[n + 1] - gap[n + 1]); low[n] = Math.min(low[n], low[n + 1] + gap[n + 1]); }
  return high.map((h, n) => (h + low[n]) / 2);
}

/** The same ground with its smallest bumps worn off, which a road cuts through. */
export function worn(land: Land): Land {
  return { ...land, ft: (i, j) => {
    let sum = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) sum += land.ft(i + a, j + b) * (a ? 1 : 2) * (b ? 1 : 2);
    return sum / 16;
  } };
}

/** The same ground, but dearer the further it lies from a line: half as much again at 15 miles. */
export function beside(land: Land, line: XY[]): Land {
  return { ...land, toll: (i, j) => {
    const x = i * land.step, y = j * land.step;
    let least = Infinity;
    for (let n = 1; n < line.length; n++) {
      const [ax, ay] = line[n - 1], dx = line[n][0] - ax, dy = line[n][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      least = Math.min(least, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
    }
    return land.toll(i, j) * (1 + least / 450);
  } };
}
