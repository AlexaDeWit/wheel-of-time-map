import type { Quality } from '../contracts';

type Tier = Quality['tier'];
const TIERS: Tier[] = ['low', 'mid', 'high'];
const LIMITS: Record<Tier, Omit<Quality, 'tier'>> = {
  low: { pixelRatio: 1.5, maxTiles: 60, maxInstances: 8_000, post: false },
  mid: { pixelRatio: 1.5, maxTiles: 120, maxInstances: 30_000, post: true },
  high: { pixelRatio: 2, maxTiles: 220, maxInstances: 100_000, post: true },
};

const settings = (tier: Tier): Quality =>
  ({ tier, ...LIMITS[tier], pixelRatio: Math.min(devicePixelRatio, LIMITS[tier].pixelRatio) });

/** `?tier=low|mid|high` forces a tier and stops automatic changes. */
export function startQuality(forced: string | null): { quality: Quality; locked: boolean } {
  if (TIERS.includes(forced as Tier)) return { quality: settings(forced as Tier), locked: true };
  const touch = matchMedia('(pointer: coarse)').matches;
  return { quality: settings(touch ? 'low' : (navigator.hardwareConcurrency ?? 4) >= 8 ? 'high' : 'mid'), locked: false };
}

/** Watches frame times and asks for one tier lower after about four slow seconds. Never climbs back. */
export class SlowFrameWatch {
  private slow = 0;
  /** Changes `quality` in place, so every holder of ctx.quality sees it. Returns true on a change. */
  step(dt: number, quality: Quality): boolean {
    if (dt > 0.5) return false; // a background tab or a load hitch, not a slow device
    const limit = quality.tier === 'high' ? 1 / 40 : 1 / 26;
    this.slow = Math.max(0, this.slow + (dt > limit ? dt : -dt));
    if (this.slow < 4 || quality.tier === 'low') return false;
    this.slow = 0;
    Object.assign(quality, settings(TIERS[TIERS.indexOf(quality.tier) - 1]));
    return true;
  }
}
