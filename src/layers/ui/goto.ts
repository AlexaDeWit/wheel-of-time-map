// Flying to something, at a height that suits its size.
import { FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { standingFt } from '../../core/ground';
import { lapDelta, reachOf, type Feature } from './feature';
import { CAMPS } from '../settlements/camps';
import { LONE } from '../settlements/lone-places';
import type { Target } from './news';

const HEIGHT: Record<string, number> = { city: 3.5, town: 2, village: 1, farm: 0.25, inn: 0.7, fortress: 2, ruin: 2, peak: 12, island: 12, pass: 6 };

function go(ctx: Ctx, pos: XY, height: number) {
  // As drawn, models that lay their own ground included. `|| 0` keeps a missing height from losing the camera.
  const ground = ((standingFt(ctx.terrain, pos) || 0) / FEET_PER_MILE) * ctx.space.exaggeration;
  ctx.flight.enabled = true;
  return ctx.flight.flyTo(pos, { altitudeMiles: ground + height, look: true });
}

/** Places with streets, or at least lanes, to stand in. */
const STREETS = new Set(['city', 'town', 'village', 'farm', 'fortress', 'stedding']);
/** What the button says at a place without streets that one can still come down to. */
export const visitOf = (id: string) => (id === 'shayol-ghul' ? 'Stand before the cave' : LONE[id]?.visit);
export const hasStreets = (f: Feature) => f.kind === 'place' && (STREETS.has(f.data.type) || f.data.id in CAMPS || !!visitOf(f.data.id));

export function goTo(ctx: Ctx, f: Feature) {
  const { meta } = ctx.world, lap = meta.xMax - meta.xMin;
  if (f.kind === 'place') return go(ctx, f.data.pos, f.data.id in CAMPS || LONE[f.data.id]?.visit ? 0.5 : HEIGHT[f.data.type] ?? 3);
  if (f.kind === 'region') return go(ctx, f.data.labelAt, Math.min(2500, Math.max(3, reachOf(f.data, lap) * 0.9)));
  // The nearest part of a river or road is the useful one.
  const [x, y] = ctx.flight.pos, far = (p: readonly number[]) => Math.hypot(lapDelta(x, p[0], lap), p[1] - y);
  const p = f.data.points.reduce((a, b) => (far(b) < far(a) ? b : a));
  return go(ctx, [p[0], p[1]], 12);
}
export const goToTarget = (ctx: Ctx, t: Target) => go(ctx, t.pos, Math.max(1.5, t.reach * 0.8));
