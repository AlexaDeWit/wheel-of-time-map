// The whole layer over a made-up wood, with no screen: what a tree looks like must not hang on the camera.
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it } from 'vitest';
import { Biome, type Ctx, type XY } from '../../contracts';
import { Instances } from '../../core/shader';
import vegetation from './index';

const MILE = 6000;
function start(biome: Biome) {
  const scene = new Scene(), camera = new PerspectiveCamera(55, 0.45, 0.001, 5000), flight = { altitudeMiles: 0, pos: [0, 0] as XY };
  const space = { propScale: 1, exaggeration: 2, toScene: ([x, y]: XY, ft: number, out = new Vector3()) => out.set(x, (ft / MILE) * 2, -y) };
  const cover = { a: biome, b: biome, mix: 0, trees: 1, shore: 5 };
  vegetation.init({
    scene, camera, space, flight, quality: { tier: 'low' }, renderer: { compileAsync: async () => {} }, style: { material: () => new MeshBasicMaterial(), biomeColor: new Array(40).fill('#808080') },
    terrain: { elevFt: () => 100, cover: () => cover, onRefine: () => () => {} },
    world: { places: [], lines: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000 } },
  } as unknown as Ctx);
  const look = (pos: XY, heading: number) => {
    flight.pos = pos;
    camera.position.set(pos[0], (100 / MILE) * 2 + 120 / MILE, -pos[1]);
    camera.rotation.set(-0.1, -heading, 0, 'YXZ');
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (let i = 0; i < 300; i++) vegetation.update({ dt: 0.06, time: i, altitudeMiles: 120 / MILE });
  };
  /** Everything a style can colour or shape a tree by, under the tree's place in the world. */
  const trees = () => {
    const out = new Map<string, number[]>();
    scene.traverse((o) => {
      if (!(o instanceof Instances) || !o.visible) return;
      const a = o.matrices, { aSeed, aShade } = o.extra, n = o.geometry.instanceCount;
      for (let i = 0; i < n; i++) {
        const o = i * 16, at = [flight.pos[0] + a[o + 12], flight.pos[1] - a[o + 14]].map((v) => Math.round(v * 3000));
        out.set(at.join(), [aSeed[i], aShade[i], a[o], a[o + 2], a[o + 5]]);
      }
    });
    return out;
  };
  return { look, trees };
}
afterEach(() => vegetation.dispose!());

describe('the trees', () => {
  for (const biome of [Biome.Blight, Biome.Forest]) it(`look the same after the camera pans (${Biome[biome]})`, () => {
    const a = start(biome);
    a.look([0.2, 0.3], 0);
    const before = a.trees(), seeds = new Set([...before.values()].map((v) => v[0]));
    expect(before.size).toBeGreaterThan(200);
    expect(seeds.size).toBeGreaterThan(before.size * 0.9);
    expect(Math.min(...seeds)).toBeGreaterThan(0);
    a.look([0.24, 0.33], 0.15);
    let met = 0;
    // A few places fall on the edge between two squares of the grid used here, and are not found again.
    for (const [at, looks] of a.trees()) if (before.has(at)) { met++; expect(before.get(at)).toEqual(looks); }
    expect(met).toBeGreaterThan(before.size * 0.4);
  });
});
