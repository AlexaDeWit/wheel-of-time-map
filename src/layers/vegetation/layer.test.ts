// The whole layer over a made-up wood, with no screen: what a tree looks like must not hang on the camera.
import { MeshBasicMaterial, type Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Biome, type Ctx, type XY } from '../../contracts';
import { Picked } from '../../core/picked';
import neutral from '../../styles/neutral';
import vegetation from './index';

const MILE = 6000;
/** The materials whose shaders were asked for ahead. */
const warmed = new Set<unknown>();
function start(biome: Biome, elevFt: (p: XY) => number = () => 100) {
  const scene = new Scene(), camera = new PerspectiveCamera(55, 0.45, 0.001, 5000), flight = { altitudeMiles: 0, pos: [0, 0] as XY };
  const space = { exaggeration: 1, toScene: ([x, y]: XY, ft: number, out = new Vector3()) => out.set(x, ft / MILE, -y) };
  let refine = (_x0: number, _y0: number, _x1: number, _y1: number) => {};
  const cover = { a: biome, b: biome, mix: 0, trees: 1, shore: 5 };
  vegetation.init({
    scene, camera, space, flight, quality: { tier: 'low' }, renderer: { compileAsync: async (m: Mesh) => { warmed.add(m.material); }, compute: () => {}, getArrayBufferAsync: async () => new ArrayBuffer(44) }, style: { material: () => new MeshBasicMaterial(), trees: neutral.trees, herbs: neutral.herbs, stock: neutral.stock },
    terrain: { elevFt, cover: () => cover, onRefine: (f: typeof refine) => { refine = f; return () => {}; } },
    world: { places: [], lines: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000 } },
  } as unknown as Ctx);
  const look = (pos: XY, heading: number, pitch = -0.1, feet = 120) => {
    flight.pos = pos;
    camera.position.set(pos[0], elevFt(pos) / MILE + feet / MILE, -pos[1]);
    camera.rotation.set(pitch, -heading, 0, 'YXZ');
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (let i = 0; i < 300; i++) vegetation.update({ dt: 0.06, time: i, altitudeMiles: 120 / MILE });
  };
  /** Everything a style can colour or shape a tree by, under the tree's place in the world. */
  const trees = () => {
    const out = new Map<string, number[]>(), flush = vi.spyOn(Picked.prototype, 'flush');
    vegetation.update({ dt: 0, time: 0, altitudeMiles: 0 });
    const { rows } = flush.mock.contexts[0] as Picked, things = (flush.mock.contexts[0] as Picked).things!, each = (things.length / rows.length) * 4;
    flush.mockRestore();
    for (let s = 0; s < rows.length; s += 4) if (rows[s + 3]) for (let o = (s / 4) * each; o < (s / 4 + 1) * each; o += 8) {
      if (!things[o + 3]) continue;
      const at = [camera.position.x + rows[s] + things[o], camera.position.z + rows[s + 2] + things[o + 2]].map((v) => Math.round(v * 3000));
      out.set(at.join(), [...things.slice(o + 3, o + 8), things[o + 1]]);
    }
    return out;
  };
  return { scene, look, trees, refine: (...a: [number, number, number, number]) => refine(...a) };
}
afterEach(() => vegetation.dispose!());

describe('the trees', () => {
  it('have their shader made before one is in view', async () => {
    warmed.clear();
    const { scene } = start(Biome.Forest), used = new Set(scene.children.map((o) => (o as Mesh).material));
    await vi.waitFor(() => expect(warmed.size).toBe(used.size));
    expect(used.size).toBe(1);
  });
  for (const biome of [Biome.Blight, Biome.Forest]) it(`look the same after the camera pans (${Biome[biome]})`, () => {
    const a = start(biome);
    a.look([0.2, 0.3], 0);
    const before = a.trees(), seeds = new Set([...before.values()].map((v) => v[4]));
    expect(before.size).toBeGreaterThan(200);
    expect(seeds.size).toBeGreaterThan(before.size * 0.8); // dice() gives a few of these 140,000 trees the same number
    expect(Math.min(...seeds)).toBeGreaterThan(0);
    a.look([0.24, 0.33], 0.15);
    let met = 0;
    // A few places fall on the edge between two squares of the grid used here, and are not found again.
    for (const [at, looks] of a.trees()) if (before.has(at)) { met++; expect(before.get(at)).toEqual(looks); }
    expect(met).toBeGreaterThan(before.size * 0.4);
  });
  it('stay on the graphics card while the camera turns and steps', () => {
    const a = start(Biome.Forest);
    a.look([0.2, 0.3], 0);
    const sent = vi.spyOn(Picked.prototype, 'send');
    a.look([0.2, 0.3], 0.1);
    a.look([0.2, 0.3], 0);
    const turned = sent.mock.calls.length;
    a.look([0.2, 0.3], 0.1);
    expect(sent).toHaveBeenCalledTimes(turned); // it was there before
    sent.mockClear();
    a.look([0.21, 0.3], 0.1);
    expect(sent.mock.calls.length).toBeLessThan(60); // a few squares at the far edge
    sent.mockRestore();
  });
  it('stand on a hillside far above the eye', () => {
    const a = start(Biome.Forest, ([, y]) => (y > 1 ? 4000 : 100));
    a.look([0, 0], 0, 1.05); // a cliff top a mile off, 1.3 miles up on screen
    const high = [...a.trees().keys()].filter((k) => Number(k.split(',')[1]) < -3300);
    expect(high.length).toBeGreaterThan(200);
  });
  it('follow the ground when it changes, near by and after a long flight above', () => {
    let ft = 100;
    const a = start(Biome.Forest, () => ft), heights = () => [...new Set([...a.trees().values()].map((v) => Math.round(v[5] * MILE)))];
    a.look([0.2, 0.3], 0);
    expect(heights()).toEqual([100]);
    ft = 160; a.refine(-20, -20, 20, 20); a.look([0.2, 0.3], 0);
    expect(heights()).toEqual([160]);
    a.look([0.2, 0.3], 0, -1, 40 * MILE);
    ft = 220; for (let i = 0; i < 600; i++) a.refine(-20, -20, 20, 20);
    a.look([0.2, 0.3], 0, -1, 40 * MILE);
    a.look([0.2, 0.3], 0);
    expect(heights()).toEqual([220]);
  });
});
