import { describe, expect, it } from 'vitest';
import { gloomAt, strikeAt } from './storm';

describe('the storm over Shayol Ghul', () => {
  it('never flickers: strikes are seconds apart and each dies away once', () => {
    let lit = 0, last = -Infinity, before = 0;
    for (let t = 0; t < 1200; t += 1 / 120) {
      const { light, tall } = strikeAt(t);
      expect(light).toBeGreaterThanOrEqual(0); expect(light).toBeLessThanOrEqual(1);
      expect(tall).toBeGreaterThanOrEqual(light - 1e-9);
      if (light > 0 && before === 0) { expect(t - last).toBeGreaterThan(1.5); last = t; lit++; }
      before = light;
    }
    expect(lit).toBeGreaterThan(150);
  });
  it('lifts little by little with distance and height', () => {
    expect(gloomAt(0, 0)).toBe(1);
    expect(gloomAt(60, 0)).toBe(0);
    expect(gloomAt(0, 30)).toBe(0);
    for (let d = 0; d < 60; d++) expect(Math.abs(gloomAt(d, 0) - gloomAt(d + 1, 0))).toBeLessThan(0.05);
  });
});
