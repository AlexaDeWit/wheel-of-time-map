import { describe, expect, it, vi } from 'vitest';
import { Object3D, PerspectiveCamera, Scene, Vector4, type Mesh } from 'three/webgpu';
import { vec3, vec4 } from 'three/tsl';
import type { Ctx, StylePack } from '../../contracts';
import { PUFFS, puffAt, smoke } from './smoke';

describe('smoke', () => {
  it('stays in one piece from the vent to the end of its tail', () => {
    for (let n = 0; n < 2000; n++) {
      const turn = (n * 0.137) % 1, born = n * 7;
      let last = new Vector4(0, 0, 0, 1); // the vent itself
      for (let i = 0; i < PUFFS; i++) {
        const puff = puffAt((turn + i) / PUFFS, born - i, new Vector4());
        const apart = Math.hypot(puff.x - last.x, puff.y - last.y, puff.z - last.z);
        // Styles ruffle the edges by up to 15%.
        if (puff.w > 0.05) expect(apart, `puff ${i} at ${turn}`).toBeLessThan((puff.w + last.w) * 0.85);
        if (puff.w > 0.05) last = puff;
      }
    }
  });
  it('lets puffs come and go without a jump', () => {
    expect(puffAt(0, 3, new Vector4()).w).toBe(0);
    expect(puffAt(1, 3, new Vector4()).w).toBeCloseTo(0, 6);
  });
  it('shows once its shader is made, and not before', async () => {
    const scene = new Scene(), camera = new PerspectiveCamera(), vent = new Object3D(), made: (() => void)[] = [];
    vent.name = 'smoke-vent';
    vent.position.z = -20;
    scene.add(vent);
    const style = { shade: { smoke: () => vec4(1), haze: () => vec3(1) } } as unknown as StylePack;
    smoke.init({ scene, camera, style, renderer: { compileAsync: () => new Promise<void>((done) => made.push(done)) } } as unknown as Ctx);
    const plumes = scene.children.filter((o) => (o as Mesh).isMesh), look = () => { smoke.update({ dt: 1, time: 1, altitudeMiles: 1 }); return plumes.filter((p) => p.visible).length; };
    await vi.waitFor(() => expect(made.length).toBe(1));
    expect(look()).toBe(0);
    for (let i = 0; i < plumes.length; i++) { await vi.waitFor(() => expect(made.length).toBe(i + 1)); made[i](); }
    await vi.waitFor(() => expect(look()).toBe(1));
    smoke.dispose();
  });
});
