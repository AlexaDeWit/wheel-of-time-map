import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, expect, it, vi } from 'vitest';
import type { Ctx } from '../../contracts';
import { story } from '../../story/date';
import { at } from '../../story/when';
import neutral from '../../styles/neutral';
import { makeStorm, strikeAt } from './storm';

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

it('strikes seldom, and only once at a time', () => {
  let strikes = 0, lit = false;
  for (let t = 0; t < 650; t += 0.02) { const on = strikeAt(t).light > 0; if (on && !lit) strikes++; lit = on; }
  expect(strikes).toBeLessThanOrEqual(101);
});
