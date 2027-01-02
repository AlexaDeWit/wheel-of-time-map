// Where no wild plant stands: on roads, in rivers and in lakes. Exact to the foot, as lines and lakes are drawn, and the
// same from any distance. The tiles of the ground are too coarse for it.
import { FEET_PER_MILE, type World, type XY } from '../contracts';
import { Course } from '../layers/water/course';

/** Miles across a square of the lookup, and how far from an edge it still tells the distance. */
const SIDE = 2, MARGIN = 0.02;
/** Miles that a straight piece of a road may leave its curve: 2 ft. */
const STRAY = 2 / FEET_PER_MILE;
/** Feet from the edge of the nearest road, and of the nearest river or lake: below 0 on it, and no more than about a hundred. `middle` is
 *  how far off the middle of that road is, or 0 where travellers turn round. */
export interface Room { road: number; water: number; middle: number }
interface Square { fields: number[]; roads: number[]; rivers: number[]; shores: number[]; lakes: (readonly XY[])[] }

const STRIDE = 5;
/** `whole`: from the middle of the line, and not from its edge. */
function nearest(s: readonly number[], x: number, y: number, whole = false): number {
  let best = MARGIN;
  for (let i = 0; i < s.length; i += STRIDE) {
    const dx = s[i + 2] - s[i], dy = s[i + 3] - s[i + 1], t = Math.min(1, Math.max(0, ((x - s[i]) * dx + (y - s[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - s[i] - t * dx, y - s[i + 1] - t * dy) - (whole ? 0 : s[i + 4]));
  }
  return best;
}
function within(ring: readonly XY[], x: number, y: number): boolean {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; }
  return odd;
}

type Look = (p: XY, into: Room) => Room;
const looks = new WeakMap<object, Look>();
/** Reads the roads, rivers and lakes of a world, once. What it returns fills `into` and gives it back. */
export function roomOf(world: Pick<World, 'meta'> & Partial<Pick<World, 'lines' | 'regions' | 'clearings'>>): Look {
  let look = looks.get(world);
  if (!look) looks.set(world, (look = read(world)));
  return look;
}
function read({ meta, lines = [], regions = [], clearings = [] }: Pick<World, 'meta'> & Partial<Pick<World, 'lines' | 'regions' | 'clearings'>>): Look {
  const lap = meta.xMax - meta.xMin, squares = new Map<number, Square>();
  const key = (i: number, j: number) => (i + 65536) * 131072 + j + 65536, wrap = (x: number) => x - Math.floor((x - meta.xMin) / lap) * lap;
  /** Every square that a box reaches, and again a lap further on where it crosses the edge of the map. */
  const reach = (x0: number, y0: number, x1: number, y1: number, put: (s: Square, off: number) => void) => {
    for (const off of [-lap, 0, lap]) {
      if (x1 + off < meta.xMin - MARGIN || x0 + off > meta.xMax + MARGIN) continue;
      for (let i = Math.floor((x0 + off - MARGIN) / SIDE); i <= Math.floor((x1 + off + MARGIN) / SIDE); i++) for (let j = Math.floor((y0 - MARGIN) / SIDE); j <= Math.floor((y1 + MARGIN) / SIDE); j++) {
        let s = squares.get(key(i, j));
        if (!s) squares.set(key(i, j), (s = { fields: [], roads: [], rivers: [], shores: [], lakes: [] }));
        put(s, off);
      }
    }
  };
  const segment = (kind: 'roads' | 'rivers' | 'shores', [ax, ay]: XY, [bx, by]: XY, half: number) => {
    bx -= Math.round((bx - ax) / lap) * lap;
    // A long one goes in piece by piece, so that it is not put in every square of its box.
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / SIDE)), at = (k: number): XY => [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n];
    for (let k = 0; k < n; k++) { const [x0, y0] = at(k), [x1, y1] = at(k + 1); reach(Math.min(x0, x1) - half, Math.min(y0, y1) - half, Math.max(x0, x1) + half, Math.max(y0, y1) + half, (s, off) => s[kind].push(x0 + off, y0, x1 + off, y1, half)); }
  };
  const flat = { elevFt: () => 0 };
  for (const line of lines) if (line.type === 'road' && line.points.length > 1) { // along the curve that is drawn, to within STRAY
    const c = new Course(line, lap, flat);
    const part = (s: number, e: number, a: ReturnType<Course['place']>, b: ReturnType<Course['place']>): void => {
      const m = (s + e) / 2, mid = c.place(m);
      if (e - s > 2 || (e - s > 0.02 && Math.hypot(mid.x - (a.x + b.x) / 2, mid.y - (a.y + b.y) / 2) > STRAY)) { part(s, m, a, mid); part(m, e, mid, b); }
      else segment('roads', [a.x, a.y], [b.x, b.y], Math.max(a.halfWidth, b.halfWidth));
    };
    for (let i = 1; i < c.ends.length; i++) part(c.ends[i - 1], c.ends[i], c.place(c.ends[i - 1]), c.place(c.ends[i]));
  }
  for (const { type, points } of lines) if (type === 'river') for (let i = 1; i < points.length; i++) {
    const [ax, ay, , wide] = points[i - 1], [bx, by] = points[i];
    segment('rivers', [ax, ay], [bx, by], Math.max(wide, points[i][3]) / 2);
  }
  for (const [x, y, r] of clearings) reach(x - r, y - r, x + r, y + r, (s, off) => s.fields.push(x + off, y, r));
  for (const { type, rings } of regions) if (type === 'lake') for (const raw of rings) {
    if (raw.length < 3) continue;
    const ring = raw.map(([x, y]): XY => [x - Math.round((x - raw[0][0]) / lap) * lap, y]), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
    ring.forEach((p, i) => segment('shores', p, ring[(i + 1) % ring.length], 0));
    const moved = new Map<number, XY[]>();
    reach(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (s, off) => { let r = moved.get(off); if (!r) moved.set(off, (r = ring.map(([x, y]): XY => [x + off, y]))); s.lakes.push(r); });
  }
  return ([px, y], into) => {
    const x = wrap(px), s = squares.get(key(Math.floor(x / SIDE), Math.floor(y / SIDE)));
    into.road = into.middle = into.water = MARGIN * FEET_PER_MILE;
    if (!s) return into;
    const shore = nearest(s.shores, x, y);
    into.road = nearest(s.roads, x, y) * FEET_PER_MILE;
    into.middle = nearest(s.roads, x, y, true) * FEET_PER_MILE;
    for (let i = 0; i < s.fields.length; i += 3) if (Math.hypot(x - s.fields[i], y - s.fields[i + 1]) < s.fields[i + 2]) into.middle = 0;
    into.water = Math.min(nearest(s.rivers, x, y), s.lakes.some((ring) => within(ring, x, y)) ? -shore : shore) * FEET_PER_MILE;
    return into;
  };
}
