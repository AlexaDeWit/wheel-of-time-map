// Reads the ground round one town: the roads that reach it, and the water it can't build on.
import { Biome, FEET_PER_MILE, type Ctx, type Line, type Terrain, type XY } from '../../contracts';
import type { Setting } from './plan';

/** Not in the contract yet: the terrain layer may offer it later. */
interface Cover { cover?(p: XY): { biome: Biome; trees: number; shore: number } | null }
export const coverAt = (t: Terrain, p: XY) => (t as Terrain & Cover).cover?.(p) ?? null;
export function isWet(t: Terrain, p: XY): boolean {
  const c = coverAt(t, p);
  return c ? c.biome === Biome.Ocean || c.biome === Biome.Shallows || c.biome === Biome.Lake : t.elevFt(p) <= 0.5;
}

/** Stretches of line near a town, in feet from its centre: x east, z south. */
export interface Stretch { type: Line['type']; ax: number; az: number; bx: number; bz: number; half: number }

export function linesNear(ctx: Ctx, pos: XY, reachFt: number): Stretch[] {
  const { xMin, xMax } = ctx.world.meta, lap = xMax - xMin, reach = reachFt / FEET_PER_MILE, out: Stretch[] = [];
  for (const l of ctx.world.lines) {
    if (l.type !== 'road' && l.type !== 'river') continue;
    const near = (p: Line['points'][number]): [number, number] => { const dx = p[0] - pos[0]; return [dx - Math.round(dx / lap) * lap, pos[1] - p[1]]; };
    for (let i = 1; i < l.points.length; i++) {
      const [ax, az] = near(l.points[i - 1]), [bx, bz] = near(l.points[i]), half = l.points[i][3] / 2, r = reach + half;
      if (Math.min(ax, bx) > r || Math.max(ax, bx) < -r || Math.min(az, bz) > r || Math.max(az, bz) < -r || Math.abs(bx - ax) > lap / 2) continue;
      out.push({ type: l.type, ax: ax * FEET_PER_MILE, az: az * FEET_PER_MILE, bx: bx * FEET_PER_MILE, bz: bz * FEET_PER_MILE, half: half * FEET_PER_MILE });
    }
  }
  return out;
}

function distance(s: Stretch, x: number, z: number): number {
  const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.min(1, Math.max(0, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - s.ax - t * dx, z - s.az - t * dz);
}

/** Directions in which roads cross a circle round the town. */
export function roadsOut(near: Stretch[], r: number): number[] {
  const out: number[] = [];
  for (const s of near) {
    if (s.type !== 'road') continue;
    // Where the segment enters and leaves the circle: |a + t(b - a)| = r.
    const dx = s.bx - s.ax, dz = s.bz - s.az, A = dx * dx + dz * dz, B = s.ax * dx + s.az * dz, C = s.ax * s.ax + s.az * s.az - r * r, D = B * B - A * C;
    if (A === 0 || D <= 0) continue;
    for (const t of [(-B - Math.sqrt(D)) / A, (-B + Math.sqrt(D)) / A]) if (t >= 0 && t < 1) out.push(Math.atan2(s.az + t * dz, s.ax + t * dx));
  }
  return out;
}

export interface Clear { x: number; z: number; r: number }
export interface Site { set: Setting; /** Where the town is centred, in feet from the place. */ shift: [number, number] }

/** `clear` holds circles kept for landmark models, in feet from the place. */
export function survey(ctx: Ctx, pos: XY, R: number, clear: Clear[], fixed: boolean): Site {
  const near = linesNear(ctx, pos, R * 4 + 9000), rivers = near.filter((s) => s.type === 'river');
  const world = (x: number, z: number): XY => [pos[0] + x / FEET_PER_MILE, pos[1] - z / FEET_PER_MILE];
  const wet = (x: number, z: number) => rivers.some((s) => distance(s, x, z) < s.half + 35) || isWet(ctx.terrain, world(x, z));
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
    }
    if (best < 0.25) break;
  }
  const [ox, oz] = shift, drowned = best > 0.8; // the coast is too coarse here to say: build anyway
  const blocked = (x: number, z: number) => clear.some((c) => Math.hypot(x + ox - c.x, z + oz - c.z) < c.r) || (!drowned && wet(x + ox, z + oz));
  let shore: Setting['shore'];
  for (let k = 0; k < 24; k++) for (let r = R * 0.1; r < R * 1.4; r += R * 0.06) {
    const a = (k / 24) * 2 * Math.PI;
    if (shore && r >= shore.distance) break;
    if (wet(ox + r * Math.cos(a), oz + r * Math.sin(a))) { shore = { angle: a, distance: r }; break; }
  }
  const moved = near.map((s) => ({ ...s, ax: s.ax - ox, bx: s.bx - ox, az: s.az - oz, bz: s.bz - oz }));
  return { shift, set: { roads: roadsOut(moved, R), blocked, farmed: (x, z) => { const c = coverAt(ctx.terrain, world(x + ox, z + oz)); return c?.biome === Biome.Farmland || c?.biome === Biome.City; }, shore: drowned ? undefined : shore } };
}
