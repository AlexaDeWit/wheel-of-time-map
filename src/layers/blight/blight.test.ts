// The undergrowth over made-up ground, with no screen: what a plant is must not hang on the camera, and healthy country has none.
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Biome, type Ctx, type XY } from '../../contracts';
import { Picked } from '../../core/picked';
import neutral from '../../styles/neutral';
import { DYES, PLANTS, plantShapes } from './plants';
import blight, { dice, plantAt } from './index';

const MILE = 6000;
function start(biomeAt: (p: XY) => Biome) {
  const camera = new PerspectiveCamera(55, 1, 0.0005, 100), flight = { pos: [0, 0] as XY }, uFoul = { value: 0 };
  blight.init({
    scene: new Scene(), camera, flight, quality: { tier: 'low' }, style: { material: () => new MeshBasicMaterial(), blight: neutral.blight, uniforms: { uFoul } },
    space: { exaggeration: 1, toScene: ([x, y]: XY, ft: number, out = new Vector3()) => out.set(x, ft / MILE, -y) },
    renderer: { compileAsync: async () => {}, compute: () => {} },
    terrain: { elevFt: () => 100, cover: (p: XY) => ({ biome: biomeAt(p), trees: 0.6, shore: 5 }), onRefine: () => () => {} },
    world: { places: [], lines: [], regions: [], meta: { xMin: -11000, xMax: 11000, yMin: -5000, yMax: 5000 } },
  } as unknown as Ctx);
  let now = 0;
  const look = (pos: XY, feet = 6) => {
    flight.pos = pos;
    camera.position.set(pos[0], (100 + feet) / MILE, -pos[1]);
    camera.updateMatrixWorld();
    for (let i = 0; i < 120; i++) blight.update({ dt: 0.06, time: (now += 0.06), altitudeMiles: 0 });
    const plants = new Map<string, string>(), flush = vi.spyOn(Picked.prototype, 'flush');
    blight.update({ dt: 0, time: now, altitudeMiles: 0 });
    const p = flush.mock.contexts[0] as Picked | undefined;
    flush.mockRestore();
    if (p) for (let s = 0, each = (p.things!.length / p.rows.length) * 4; s < p.rows.length; s += 4) if (p.rows[s + 3]) for (let o = (s / 4) * each; o < (s / 4 + 1) * each; o += 8) {
      const t = p.things!;
      if (t[o + 3]) plants.set([camera.position.x + p.rows[s] + t[o], camera.position.z + p.rows[s + 2] + t[o + 2]].map((v) => Math.round(v * MILE)).join(), [...t.slice(o + 3, o + 8)].map((v) => v.toFixed(3)).join());
    }
    return plants;
  };
  return { look, uFoul };
}
afterEach(() => blight.dispose());

describe('what grows in the Blight', () => {
  it('stands only on sick ground', () => {
    const { look, uFoul } = start(([x]) => (x < 50 ? Biome.Blight : Biome.Grassland));
    expect(look([0, 0]).size).toBeGreaterThan(300);
    expect(uFoul.value).toBeGreaterThan(0.9);
    expect(look([100, 0]).size).toBe(0);
    expect(uFoul.value).toBeLessThan(0.01);
  });
  it('is the same plant from wherever one looks', () => {
    const { look } = start(() => Biome.Blight), here = look([0, 0]), there = look([0.03, 0.01]);
    let shared = 0;
    for (const [at, how] of here) if (there.has(at)) { shared++; expect(there.get(at)).toBe(how); }
    expect(shared).toBeGreaterThan(200);
  });
  it('sinks away as the camera climbs', () => {
    const { look } = start(() => Biome.Blight);
    expect(look([0, 0], 2000).size).toBe(0);
  });
  it('leaves the Blasted Lands bare, and grows only knife-grass on stone', () => {
    const on = (b: Biome) => new Set(Array.from({ length: 4000 }, (_, i) => plantAt(dice(i, 1, 1), dice(i, 2, 1), b, 0.6, dice(i, 3, 1), dice(i, 4, 1))));
    expect([...on(Biome.BlastedLands)]).toEqual([-1]);
    expect([...on(Biome.Rock)].sort()).toEqual([-1, 0]);
    expect(on(Biome.Blight).size).toBe(PLANTS.length + 1);
  });
  it('comes in whole shapes that wear the style\'s dyes', () => {
    for (const g of plantShapes()) {
      const at = g.getAttribute('position').array, band = g.getAttribute('aBand').array;
      expect([...at].every(Number.isFinite)).toBe(true);
      expect(Math.max(...[...band].map((b) => Math.floor(b / 4)))).toBeLessThan(DYES.length);
      expect(at.length / 9).toBeLessThan(400);
    }
  });
});
