import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ctx } from '../../contracts';
import { story } from '../../story/date';
import { at } from '../../story/when';
import neutral from '../../styles/neutral';
import { gloomAt, makeStorm, strikeAt } from './storm';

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
  afterEach(() => { vi.restoreAllMocks(); });
  it('ends the storm gently when the light has burned the clouds away', () => {
    const uStorm = { value: 0 }, camera = new PerspectiveCamera(), now = vi.spyOn(story, 'now', 'get').mockReturnValue(at('AMoL', 45));
    const storm = makeStorm({
      scene: new Scene(), camera, flight: { pos: [0, 0] }, style: { ...neutral, material: () => new MeshBasicMaterial(), uniforms: { uStorm } }, terrain: { elevFt: () => 0 },
      world: { places: [{ id: 'shayol-ghul', pos: [0, 0] }], meta: { xMin: -11000, xMax: 11000 } }, space: { exaggeration: 1, toScene: (_: unknown, __: number, out = new Vector3()) => out }, renderer: { compileAsync: async () => {}, compute: () => {} },
    } as unknown as Ctx)!;
    const look = (dt: number) => { storm.update({ dt, time: 0, altitudeMiles: 0 } as never); return uStorm.value; };
    expect(look(0.02)).toBe(1);
    now.mockReturnValue(at('AMoL', 48));
    const soon = look(0.5);
    expect(soon).toBeGreaterThan(0.5);
    expect(soon).toBeLessThan(1);
    for (let i = 0; i < 20; i++) look(0.5);
    expect(uStorm.value).toBe(0);
    now.mockReturnValue(at('EotW', 1));
    for (let i = 0; i < 20; i++) look(0.5);
    expect(uStorm.value).toBe(1);
  });
});
