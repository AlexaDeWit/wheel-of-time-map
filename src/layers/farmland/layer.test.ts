// The whole layer over made-up country, with no screen: what stands somewhere must not hang on the camera.
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Biome, FEET_PER_MILE, type Ctx, type XY } from '../../contracts';
import { Picked } from '../../core/picked';
import neutral from '../../styles/neutral';
import { herds } from '../../farmland/herds';
import farmland from './index';

function start(tilled: number) {
  const scene = new Scene(), camera = new PerspectiveCamera(55, 0.45, 0.0001, 5000), flight = { altitudeMiles: 0, pos: [0, 0] as XY };
  const space = { exaggeration: 1, toScene: ([x, y]: XY, ft: number, out = new Vector3()) => out.set(x, ft / FEET_PER_MILE, -y) };
  let refine = (_x0: number, _y0: number, _x1: number, _y1: number) => {}, ft = 100;
  farmland.init({
    scene, camera, space, flight, quality: { tier: 'low' }, renderer: { compileAsync: async () => {}, compute: () => {} }, style: { material: () => new MeshBasicMaterial(), trees: neutral.trees, herbs: neutral.herbs, stock: neutral.stock },
    terrain: { elevFt: () => ft, cover: () => ({ biome: Biome.Farmland, trees: 0, shore: 5, tilled }), onRefine: (f: typeof refine) => { refine = f; return () => {}; } },
    world: { places: [], regions: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000 }, lines: [{ id: 'r', type: 'road', points: [[-1, 0, 0, 0.004], [1, 0, 0, 0.004]] }] },
  } as unknown as Ctx);
  const look = (pos: XY, feet = 5.5) => {
    flight.pos = pos;
    camera.position.set(pos[0], (ft + feet) / FEET_PER_MILE, -pos[1]); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (let i = 0; i < 80; i++) farmland.update({ dt: 0.06, time: i, altitudeMiles: feet / FEET_PER_MILE });
  };
  /** Everything on the card that is shown, under its kind and its place in feet. */
  const things = () => {
    const out = new Map<string, number[]>(), flush = vi.spyOn(Picked.prototype, 'flush'), rest = vi.spyOn(Picked.prototype, 'rest');
    farmland.update({ dt: 0, time: 0, altitudeMiles: 0 });
    const pool = (flush.mock.contexts[0] ?? rest.mock.contexts[0]) as Picked, { rows } = pool, all = pool.things!, each = (all.length / rows.length) * 4;
    flush.mockRestore(); rest.mockRestore();
    for (let s = 0; s < rows.length; s += 4) if (rows[s + 3]) for (let o = (s / 4) * each; o < (s / 4 + 1) * each; o += 12) if (all[o + 3]) {
      const at = [camera.position.x + rows[s] + all[o], camera.position.z + rows[s + 2] + all[o + 2]].map((v) => Math.round(v * FEET_PER_MILE));
      out.set([...at, all[o + 5]].join(), [...all.slice(o + 3, o + 12), all[o + 1] * FEET_PER_MILE]);
    }
    return out;
  };
  return { look, things, lift: (to: number) => { ft = to; refine(-20, -20, 20, 20); } };
}
afterEach(() => farmland.dispose!());

describe('the farmland', () => {
  it('stays the same while someone walks through it, and keeps off a road', () => {
    const a = start(1);
    a.look([0.2, 0.05]);
    const before = a.things();
    expect(before.size).toBeGreaterThan(500);
    expect(Math.min(...[...before.keys()].map((k) => Math.abs(Number(k.split(',')[1]))))).toBeGreaterThanOrEqual(18); // the road is 24 feet wide
    a.look([0.26, 0.09]);
    let met = 0;
    for (const [at, own] of a.things()) if (before.has(at)) { met++; expect(before.get(at)).toEqual(own); }
    expect(met).toBeGreaterThan(before.size * 0.5);
  });
  it('tells where its beasts are, as long as they are near, and leaves them to the animals layer', () => {
    const a = start(1);
    a.look([2.1, 1.4]);
    const all = [...herds.values()].flat(), shown = a.things();
    expect(all.length).toBeGreaterThan(5);
    for (const b of all) { expect(b.ft).toBe(100); expect([...shown.keys()].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x - b.x * FEET_PER_MILE, z + b.y * FEET_PER_MILE) < 0.8; })).toBe(false); }
    a.look([2.1, 1.4], 9000);
    expect(herds.size).toBe(0);
  });
  it('has nothing where nobody tills', () => { const a = start(0); a.look([0.2, 0.3]); expect(a.things().size).toBe(0); });
  it('rests when nobody is near the ground, and follows the ground when that changes', () => {
    const a = start(1);
    a.look([0.2, 0.3], 9000);
    expect(a.things().size).toBe(0);
    a.look([0.2, 0.3]); // straight down
    expect(a.things().size).toBeGreaterThan(500);
    a.lift(160); a.look([0.2, 0.3]);
    expect([...new Set([...a.things().values()].map((v) => Math.round(v[9])))]).toEqual([160]);
  });
});
