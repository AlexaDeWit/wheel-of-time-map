import { afterEach, describe, expect, it, vi } from 'vitest';
import { SlowFrameWatch, startQuality } from './quality';

describe('a device that cannot keep up', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('steps down tier by tier, then to fewer pixels, and never to more', () => {
    vi.stubGlobal('devicePixelRatio', 2.6);
    const { quality } = startQuality('high'), watch = new SlowFrameWatch(), seen = [`${quality.tier} ${quality.pixelRatio}`];
    for (let i = 0; i < 1000; i++) if (watch.step(0.05, quality)) seen.push(`${quality.tier} ${quality.pixelRatio}`);
    expect(seen).toEqual(['high 2', 'mid 1.5', 'low 1.5']);
  });
  it('takes pixels from a phone only once', () => {
    vi.stubGlobal('devicePixelRatio', 2.6);
    const { quality } = startQuality('low'), watch = new SlowFrameWatch();
    expect(quality.pixelRatio).toBe(2);
    for (let i = 0; i < 1000; i++) watch.step(1 / 60, quality);
    expect(quality.pixelRatio).toBe(2);
    let steps = 0;
    for (let i = 0; i < 1000; i++) steps += +watch.step(1 / 30, quality);
    expect([steps, quality.pixelRatio]).toEqual([1, 1.5]);
  });
  it('asks a coarse screen for no more pixels than it has', () => {
    vi.stubGlobal('devicePixelRatio', 1);
    expect(startQuality('low').quality.pixelRatio).toBe(1);
  });
});
