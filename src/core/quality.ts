import type { Quality } from '../contracts';

type Tier = Quality['tier'];
const TIERS: Tier[] = ['low', 'mid', 'high'];
/** maxTiles: room for all the ground round the camera, so that turning loads nothing. A tile takes 0.8 MB of the
 *  graphics card's memory and 0.5 MB of the page's. */
const LIMITS: Record<Tier, Omit<Quality, 'tier'>> = {
  low: { pixelRatio: 2, maxTiles: 208, maxInstances: 8_000, post: false },
  mid: { pixelRatio: 1.5, maxTiles: 256, maxInstances: 30_000, post: true },
  high: { pixelRatio: 2, maxTiles: 400, maxInstances: 100_000, post: true },
};

/** Where a low tier that is still too slow ends up. */
const LEAST_PIXELS = 1.5;
/** The most ground tiles any tier holds. */
export const MOST_TILES = Math.max(...TIERS.map((t) => LIMITS[t].maxTiles));

const settings = (tier: Tier): Quality =>
  ({ tier, ...LIMITS[tier], pixelRatio: Math.min(devicePixelRatio, LIMITS[tier].pixelRatio) });

/** `?tier=low|mid|high` forces a tier and stops automatic changes. */
export function startQuality(forced: string | null): { quality: Quality; locked: boolean } {
  if (TIERS.includes(forced as Tier)) return { quality: settings(forced as Tier), locked: true };
  const touch = matchMedia('(pointer: coarse)').matches;
  return { quality: settings(touch ? 'low' : (navigator.hardwareConcurrency ?? 4) >= 8 ? 'high' : 'mid'), locked: false };
}

/** Watches frame times and asks for one tier lower after about four slow seconds, and below the lowest for fewer pixels.
 *  Never climbs back. */
export class SlowFrameWatch {
  private slow = 0;
  /** Changes `quality` in place, so every holder of ctx.quality sees it. Returns true on a change. */
  step(dt: number, quality: Quality): boolean {
    if (dt > 0.5) return false; // a background tab or a load hitch, not a slow device
    const last = quality.tier === 'low', { pixelRatio } = quality, spare = last && pixelRatio > LEAST_PIXELS;
    const limit = quality.tier === 'high' || spare ? 1 / 40 : 1 / 26; // a phone that misses its beat falls to 30
    this.slow = Math.max(0, this.slow + (dt > limit ? dt : -dt));
    if (this.slow < 4 || (last && !spare)) return false;
    this.slow = 0;
    if (last) quality.pixelRatio = LEAST_PIXELS;
    else { Object.assign(quality, settings(TIERS[TIERS.indexOf(quality.tier) - 1])); quality.pixelRatio = Math.min(pixelRatio, quality.pixelRatio); }
    return true;
  }
}
