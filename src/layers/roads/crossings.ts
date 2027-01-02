// Where roads meet rivers. A narrow river gets a bridge, invented to fit. A wide one is left open, because
// a great bridge would be worth a mention in the books: those that get one are landmarks with their own models.
import type { Course } from '../water/course';

export interface Crossing {
  x: number; y: number;
  /** Unit vector along the road. */
  dx: number; dy: number;
  /** Miles of road over water. */
  span: number;
  road: Course; along: number;
  river: Course; downstream: number;
}

const STEP = 0.5, CELL = 8;
/** Steps along a line between two rests. */
const PIECE = 200;

/** Every crossing of a road and a river, found on their curves. */
export function crossings(roads: Course[], rivers: Course[], lap: number): Crossing[] {
  const work = crossing(roads, rivers, lap);
  for (;;) { const { value, done } = work.next(); if (done) return value; }
}
/** The same, a little at a time. */
export function* crossing(roads: Course[], rivers: Course[], lap: number): Generator<void, Crossing[]> {
  let n = 0;
  const cells = new Map<string, { c: Course; s: number }[]>();
  const wrap = (x: number) => x - Math.floor(x / lap) * lap;
  const key = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const c of roads) for (let s = 0; s < c.length; s += STEP) {
    if (++n % PIECE === 0) yield;
    const p = c.place(s), k = key(wrap(p.x), p.y);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push({ c, s });
  }
  const found: Crossing[] = [];
  if (!cells.size) return found;
  for (const river of rivers) for (let s = 0; s < river.length; s += STEP) {
    if (++n % PIECE === 0) yield;
    const a = river.place(s), b = river.place(Math.min(river.length, s + STEP));
    const near = new Set<string>();
    for (const ox of [-2, 2]) for (const oy of [-2, 2]) near.add(key(wrap(a.x + ox * STEP), a.y + oy * STEP));
    for (const k of near) for (const { c, s: t } of cells.get(k) ?? []) {
      const tEnd = Math.min(c.length, t + STEP), p = c.place(t), q = c.place(tEnd);
      const off = Math.round((a.x - p.x) / lap) * lap, rx = q.x - p.x, ry = q.y - p.y, wx = b.x - a.x, wy = b.y - a.y;
      const det = rx * wy - ry * wx;
      if (Math.abs(det) < 1e-9) continue;
      const ex = a.x - p.x - off, ey = a.y - p.y, u = (ex * wy - ey * wx) / det, v = (ex * ry - ey * rx) / det;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      found.push(met(c, t + (tEnd - t) * u, river, s + (Math.min(river.length, s + STEP) - s) * v, lap));
    }
  }
  return found;
}

/** The crossing near `t` miles along a road and `s` along a river: where their curves meet, and not the long steps above. A
 *  bridge that is off by more than a few feet has nobody on it. */
function met(road: Course, t: number, river: Course, s: number, lap: number): Crossing {
  const step = (c: Course, at: number) => { const lo = Math.max(0, at - 0.01), hi = Math.min(c.length, at + 0.01), p = c.place(lo), q = c.place(hi), long = hi - lo || 1; return { x: (q.x - p.x) / long, y: (q.y - p.y) / long }; };
  const from = t, by = s;
  for (let i = 0; i < 6; i++) {
    const p = road.place(t), q = river.place(s), r = step(road, t), w = step(river, s), det = r.x * w.y - r.y * w.x;
    if (Math.abs(det) < 0.05) break;
    const ex = q.x - p.x - Math.round((q.x - p.x) / lap) * lap, ey = q.y - p.y;
    t = Math.min(road.length, from + STEP, Math.max(0, from - STEP, t + (ex * w.y - ey * w.x) / det));
    s = Math.min(river.length, by + STEP, Math.max(0, by - STEP, s + (ex * r.y - ey * r.x) / det));
  }
  const p = road.place(t), q = river.place(s), r = step(road, t), w = step(river, s), run = Math.hypot(r.x, r.y) || 1;
  const slant = Math.max(0.35, Math.abs(r.x * w.y - r.y * w.x) / run / (Math.hypot(w.x, w.y) || 1));
  return { x: p.x, y: p.y, dx: r.x / run, dy: r.y / run, span: (2 * q.halfWidth) / slant, road, along: t, river, downstream: s };
}
