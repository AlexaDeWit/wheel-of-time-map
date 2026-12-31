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

/** Every crossing of a road and a river, found on their curves. */
export function crossings(roads: Course[], rivers: Course[], lap: number): Crossing[] {
  const cells = new Map<string, { c: Course; s: number }[]>();
  const wrap = (x: number) => x - Math.floor(x / lap) * lap;
  const key = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const c of roads) for (let s = 0; s < c.length; s += STEP) {
    const p = c.place(s), k = key(wrap(p.x), p.y);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push({ c, s });
  }
  const found: Crossing[] = [];
  if (!cells.size) return found;
  for (const river of rivers) for (let s = 0; s < river.length; s += STEP) {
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
      const run = Math.hypot(rx, ry), slant = Math.max(0.35, Math.abs(det) / run / Math.hypot(wx, wy));
      found.push({ x: p.x + rx * u, y: p.y + ry * u, dx: rx / run, dy: ry / run, span: (a.halfWidth + b.halfWidth) / slant, road: c, along: t + (tEnd - t) * u, river, downstream: s + (Math.min(river.length, s + STEP) - s) * v });
    }
  }
  return found;
}
