// Where a town stands: the lines and the water near it, and how far it moves back from a river or the sea. The bake uses this
// too, for its harbours, and the whole world is built again when it changes. So it has as few imports as it can.
import { Biome, FEET_PER_MILE, type Ctx, type Line, type Terrain, type XY } from '../../contracts';
import { Course } from '../water/course';

/** Null too where a test's terrain has no such thing. */
export const coverAt = (t: Partial<Terrain>, p: XY) => t.cover?.(p) ?? null;
export function isWet(t: Terrain, p: XY): boolean {
  const c = coverAt(t, p);
  return c ? c.biome === Biome.Ocean || c.biome === Biome.Shallows || c.biome === Biome.Lake : t.elevFt(p) <= 0.5;
}

/** Stretches of line near a town, in feet from its centre: x east, z south. */
export interface Stretch { type: Line['type']; ax: number; az: number; bx: number; bz: number; half: number }

/** Points `from` to `to` of a line, and the box they fill with their width: its middle and half its sides, in miles. */
interface Run { line: Line; from: number; to: number; x: number; y: number; wide: number; high: number }
const runs = new WeakMap<readonly Line[], Run[]>(), RUN = 24;
/** All roads and rivers in short runs, so that the few near a town are found at once. Made the first time. */
function runsOf(lines: readonly Line[]): Run[] {
  let out = runs.get(lines);
  if (out) return out;
  runs.set(lines, (out = []));
  for (const line of lines) if (line.type === 'road' || line.type === 'river') for (let from = 0; from < line.points.length - 1; from += RUN) {
    const to = Math.min(line.points.length - 1, from + RUN);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, half = 0;
    for (let i = from; i <= to; i++) { const [x, y, , w] = line.points[i]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); half = Math.max(half, w / 2); }
    out.push({ line, from, to, x: (x0 + x1) / 2, y: (y0 + y1) / 2, wide: (x1 - x0) / 2 + half, high: (y1 - y0) / 2 + half });
  }
  return out;
}
const courses = new WeakMap<Line, Course>();
/** The line as the map draws it, which bends between its points. */
const courseOf = (l: Line, { terrain, world: { meta } }: Ctx) => courses.get(l) ?? courses.set(l, new Course(l, meta.xMax - meta.xMin, terrain)).get(l)!;
/** Feet between the points of a road near a town. */
const BEND = 90;
/** Finds the runs ahead of time. */
export const readLines = (ctx: Ctx) => { runsOf(ctx.world.lines); };

export function linesNear(ctx: Ctx, pos: XY, reachFt: number): Stretch[] {
  const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin, reach = reachFt / FEET_PER_MILE, out: Stretch[] = [];
  for (const { line: l, from, to, x, y, wide, high } of runsOf(ctx.world.lines)) {
    const off = x - pos[0];
    if (Math.abs(y - pos[1]) > reach + high || (wide < lap / 4 && Math.abs(off - Math.round(off / lap) * lap) > reach + wide)) continue;
    const near = (p: Line['points'][number]): [number, number] => { const dx = p[0] - pos[0]; return [dx - Math.round(dx / lap) * lap, pos[1] - p[1]]; };
    for (let i = from + 1; i <= to; i++) {
      const [ax, az] = near(l.points[i - 1]), [bx, bz] = near(l.points[i]), half = l.points[i][3] / 2, r = reach + half;
      if (Math.min(ax, bx) > r || Math.max(ax, bx) < -r || Math.min(az, bz) > r || Math.max(az, bz) < -r || Math.abs(bx - ax) > lap / 2) continue;
      const put = (ax: number, az: number, bx: number, bz: number) => out.push({ type: l.type, ax: ax * FEET_PER_MILE, az: az * FEET_PER_MILE, bx: bx * FEET_PER_MILE, bz: bz * FEET_PER_MILE, half: half * FEET_PER_MILE });
      const course = l.type === 'road' ? courseOf(l, ctx) : null, span = course?.between(i);
      if (!span) { put(ax, az, bx, bz); continue; }
      const n = Math.min(400, Math.max(1, Math.ceil(((span[1] - span[0]) * FEET_PER_MILE) / BEND)));
      for (let k = 1, last = [ax, az]; k <= n; k++) {
        const p = course!.place(span[0] + ((span[1] - span[0]) * k) / n), dx = p.x - pos[0], to = k === n ? [bx, bz] : [dx - Math.round(dx / lap) * lap, pos[1] - p.y];
        if (Math.hypot((last[0] + to[0]) / 2, (last[1] + to[1]) / 2) < r + 0.1) put(last[0], last[1], to[0], to[1]);
        last = to;
      }
    }
  }
  return out;
}

export function distance(s: Stretch, x: number, z: number): number {
  const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.min(1, Math.max(0, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
}
export const inRiver = (rivers: Stretch[], x: number, z: number) => rivers.some((s) => distance(s, x, z) < s.half + 35);
export const worldFrom = (pos: XY) => (x: number, z: number): XY => [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE];

/** How far a great city's middle is from its river bank, in its own radii. Walls may touch the bank. */
const BANK = 0.9;
/** Finds `shift`, where a town recorded at `pos` is centred, in feet from there. `best` is the share of it that is under water. */
export function* standing(ctx: Ctx, pos: XY, R: number, fixed: boolean) {
  const near = linesNear(ctx, pos, R * 4 + 9000), rivers = near.filter((s) => s.type === 'river');
  yield;
  const world = worldFrom(pos);
  const wet = (x: number, z: number) => inRiver(rivers, x, z) || isWet(ctx.terrain, world(x, z));
  const share = (ox: number, oz: number) => {
    let n = 0;
    for (let i = 0; i < 40; i++) { const r = R * Math.sqrt((i + 0.5) / 40), a = i * 2.4; if (wet(ox + r * Math.cos(a), oz + r * Math.sin(a))) n++; }
    return n / 40;
  };
  // A place recorded on a river or a coast is moved to its nearer bank when most of it would be under water.
  let shift: [number, number] = [0, 0], best = share(0, 0);
  if (!fixed && best > 0.3) for (const d of [0.5, 1, 1.5, 2.2, 4]) {
    for (let k = 0; k < 16; k++) {
      const x = d * R * Math.cos((k / 16) * 2 * Math.PI), z = d * R * Math.sin((k / 16) * 2 * Math.PI), s = share(x, z);
      if (s < best - 0.05) { best = s; shift = [x, z]; }
      yield;
    }
    if (best < 0.25) break;
  }
  // And no great city straddles its river: it stands back until its edge is on the bank.
  let bank: [x: number, z: number, far: number] | null = null;
  if (!fixed && R > 2500) for (let k = 0; k < 4; k++) {
    let least = Infinity, over = 0, line = 0, ax = 0, az = 0;
    for (const s of rivers) {
      if (s.half < 75) continue; // streams may run through
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.min(1, Math.max(0, ((shift[0] - s.ax) * dx + (shift[1] - s.az) * dz) / (dx * dx + dz * dz || 1)));
      const x = shift[0] - s.ax - t * dx, z = shift[1] - s.az - t * dz, far = Math.hypot(x, z);
      if (far < least) { least = far; line = R * BANK + s.half; over = R * BANK + s.half - far; ax = x / (far || 1); az = z / (far || 1); }
    }
    if (over < 100) break;
    shift = [shift[0] + ax * over, shift[1] + az * over];
    bank = [ax, az, line];
  }
  return { near, wet, shift, best, bank };
}
