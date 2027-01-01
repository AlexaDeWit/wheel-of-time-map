// The whole layer over made-up country, with no screen: what grows somewhere must not hang on the camera.
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Biome, FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { Picked } from '../../core/picked';
import neutral from '../../styles/neutral';
import undergrowth from './index';

function start(biome: Biome, trees = 0, tilled = 0) {
  const scene = new Scene(), camera = new PerspectiveCamera(55, 0.45, 0.0001, 5000), flight = { altitudeMiles: 0, pos: [0, 0] as XY };
  const space = { exaggeration: 1, toScene: ([x, y]: XY, ft: number, out = new Vector3()) => out.set(x, ft / FEET_PER_MILE, -y) };
  let refine = (_x0: number, _y0: number, _x1: number, _y1: number) => {}, ft = 100;
  undergrowth.init({
    scene, camera, space, flight, quality: { tier: 'low' }, renderer: { compileAsync: async () => {}, compute: () => {} }, style: { material: () => new MeshBasicMaterial(), trees: neutral.trees, herbs: neutral.herbs, stock: neutral.stock },
    terrain: { elevFt: () => ft, cover: () => ({ biome, trees, shore: 5, tilled }), onRefine: (f: typeof refine) => { refine = f; return () => {}; } },
    world: { places: [], regions: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000 }, lines: [{ id: 'r', type: 'road', points: [[-1, 0, 0, 0.004], [1, 0, 0, 0.004]] }] },
  } as unknown as Ctx);
  const look = (pos: XY, heading = 0, feet = 5.5) => {
    flight.pos = pos;
    camera.position.set(pos[0], (ft + feet) / FEET_PER_MILE, -pos[1]); camera.rotation.set(0, -heading, 0, 'YXZ'); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (let i = 0; i < 60; i++) undergrowth.update({ dt: 0.06, time: i, altitudeMiles: feet / FEET_PER_MILE });
  };
  /** Every plant on the card that is shown, under its place in feet. */
  const plants = () => {
    const out = new Map<string, number[]>(), flush = vi.spyOn(Picked.prototype, 'flush'), rest = vi.spyOn(Picked.prototype, 'rest');
    undergrowth.update({ dt: 0, time: 0, altitudeMiles: 0 });
    const pool = (flush.mock.contexts[0] ?? rest.mock.contexts[0]) as Picked, { rows } = pool, things = pool.things!, each = (things.length / rows.length) * 4;
    flush.mockRestore(); rest.mockRestore();
    for (let s = 0; s < rows.length; s += 4) if (rows[s + 3]) for (let o = (s / 4) * each; o < (s / 4 + 1) * each; o += 12) if (things[o + 3]) {
      const at = [camera.position.x + rows[s] + things[o], camera.position.z + rows[s + 2] + things[o + 2]].map((v) => Math.round(v * FEET_PER_MILE * 2) / 2);
      out.set(at.join(), [...things.slice(o + 3, o + 12), things[o + 1] * FEET_PER_MILE]);
    }
    return out;
  };
  return { look, plants, lift: (to: number) => { ft = to; refine(-20, -20, 20, 20); } };
}
afterEach(() => undergrowth.dispose!());

describe('the undergrowth', () => {
  it('stays the same while someone walks through it', () => {
    const a = start(Biome.Grassland);
    a.look([0.2, 0.3]);
    const before = a.plants();
    expect(before.size).toBeGreaterThan(300);
    a.look([0.203, 0.302], 2);
    let met = 0;
    for (const [at, own] of a.plants()) if (before.has(at)) { met++; expect(before.get(at)).toEqual(own); }
    expect(met).toBeGreaterThan(before.size * 0.4);
  });
  it('keeps off a road, and off tilled land', () => {
    const a = start(Biome.Grassland);
    a.look([0.2, 0]);
    const far = [...a.plants().keys()].map((k) => Math.abs(Number(k.split(',')[1])));
    expect(Math.min(...far)).toBeGreaterThanOrEqual(14.5); expect(Math.min(...far)).toBeLessThan(25); // the road is 24 feet wide
    undergrowth.dispose!();
    const b = start(Biome.Farmland);
    b.look([0.2, 0.3]);
    expect(b.plants().size).toBe(0);
  });
  it('grows crops in a field that is worked', () => {
    const a = start(Biome.Farmland, 0, 1);
    a.look([0.2, 0.3]);
    expect(a.plants().size).toBeGreaterThan(100);
  });
  it('rests when nobody is near the ground, and follows the ground when that changes', () => {
    const a = start(Biome.Forest, 0.8);
    a.look([0.2, 0.3], 0, 9000);
    expect(a.plants().size).toBe(0);
    a.look([0.2, 0.3]); // straight down
    expect(a.plants().size).toBeGreaterThan(100);
    a.lift(160); a.look([0.2, 0.3]);
    expect([...new Set([...a.plants().values()].map((v) => Math.round(v[9])))]).toEqual([160]);
  });
});
