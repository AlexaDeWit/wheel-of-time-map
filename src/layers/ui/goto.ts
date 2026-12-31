// Flying to something so that it ends up in view. flyTo places the camera itself, so stand back from the target.
import { FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { lapDelta, reachOf, type Feature } from './feature';
import type { Target } from './news';

const HEIGHT: Record<string, number> = { city: 3.5, town: 2, village: 1, inn: 0.7, fortress: 2, ruin: 2, peak: 12, island: 12, pass: 6 };

/** How far back the camera must be for the target to sit mid-screen. flyTo ends looking down at least 20 degrees. */
export function standBack(height: number, pitchDeg: number): number {
  const down = Math.min(80, Math.max(20, -pitchDeg));
  return height / Math.tan((down * Math.PI) / 180);
}

function go(ctx: Ctx, pos: XY, height: number) {
  const { flight, terrain, camera } = ctx, h = (flight.headingDeg * Math.PI) / 180;
  const back = standBack(height, (camera.rotation.x * 180) / Math.PI);
  const ground = (Math.max(0, terrain.elevFt(pos)) / FEET_PER_MILE) * 2; // exaggeration is 2 this low, and hardly matters higher
  flight.enabled = true;
  return flight.flyTo([pos[0] - Math.sin(h) * back, pos[1] - Math.cos(h) * back], { altitudeMiles: ground + height });
}

export function goTo(ctx: Ctx, f: Feature) {
  const { meta } = ctx.world, lap = meta.xMax - meta.xMin;
  if (f.kind === 'place') return go(ctx, f.data.pos, HEIGHT[f.data.type] ?? 3);
  if (f.kind === 'region') return go(ctx, f.data.labelAt, Math.min(2500, Math.max(3, reachOf(f.data, lap) * 0.9)));
  // The nearest part of a river or road is the useful one.
  const [x, y] = ctx.flight.pos, far = (p: readonly number[]) => Math.hypot(lapDelta(x, p[0], lap), p[1] - y);
  const p = f.data.points.reduce((a, b) => (far(b) < far(a) ? b : a));
  return go(ctx, [p[0], p[1]], 12);
}
export const goToTarget = (ctx: Ctx, t: Target) => go(ctx, t.pos, Math.max(1.5, t.reach * 0.8));
