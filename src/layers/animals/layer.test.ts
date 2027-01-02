// The whole layer over flat ground, with no screen.
import { MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import { afterEach, expect, it, vi } from 'vitest';
import { Biome, FEET_PER_MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { Crowd, type Person } from '../../people/crowd';
import { herds, type Grazer } from '../../farmland/herds';
import { story } from '../../story/date';
import { at } from '../../story/when';
import animals from './index';

const FARM: XY = [100, 50], ground = { here: true };
function start(places = [{ id: 'al-thor-farm', pos: FARM }]) {
  const scene = new Scene(), camera = new PerspectiveCamera(55, 1, 0.0001, 5000), flight = { altitudeMiles: 0, pos: [0, 0] as XY }, there = new Set<Person>(), of = new Map<Person, Crowd>(), { add, remove, dispose } = Crowd.prototype;
  vi.spyOn(Crowd.prototype, 'add').mockImplementation(function (this: Crowd, p) { const m = add.call(this, p); there.add(m); of.set(m, this); return m; });
  vi.spyOn(Crowd.prototype, 'remove').mockImplementation(function (this: Crowd, p) { remove.call(this, p); there.delete(p); });
  vi.spyOn(Crowd.prototype, 'dispose').mockImplementation(function (this: Crowd) { dispose.call(this); for (const p of there) if (of.get(p) === this) there.delete(p); });
  const style = { id: 'woven', uniforms: {}, material: () => new MeshBasicMaterial() } as unknown as StylePack;
  animals.init({
    scene, camera, flight, style, quality: { tier: 'mid' }, renderer: { compileAsync: async () => {}, domElement: { height: 800 } }, terrain: { elevFt: () => (ground.here ? 300 : 0), cover: () => (ground.here ? { biome: Biome.Grassland, tilled: 0 } : null) },
    space: { toScene: ([x, y]: XY, ft: number, out = new Vector3()) => out.set(x, ft / FEET_PER_MILE, -y) }, world: { places, meta: { xMin: -11000, xMax: 11000 } },
  } as unknown as Ctx);
  const look = async (pos: XY, feet: number) => {
    flight.pos = pos; flight.altitudeMiles = (300 + feet) / FEET_PER_MILE;
    camera.position.set(pos[0], flight.altitudeMiles, -pos[1]); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (let i = 0; i < 250; i++) { animals.update({ dt: 0.05, time: i, altitudeMiles: flight.altitudeMiles }); if (i < 3) { await new Promise((r) => setTimeout(r, 30)); await vi.dynamicImportSettled(); } }
  };
  return { look, there, style };
}
afterEach(() => { animals.dispose(); vi.restoreAllMocks(); });

it('has the herds of a place only while the camera is near, on the ground, wherever the camera is', async () => {
  const a = start();
  await a.look([90, 50], 60);
  expect(a.there.size).toBe(0);
  await a.look([100.05, 50], 60);
  expect(a.there.size).toBe(24); // sheep, hens, a rooster and Bela
  for (const p of a.there) { expect(p.y).toBe(300); expect(Math.hypot(p.x + 300, p.z)).toBeLessThan(100); } // the farm is 300 ft west of the camera
  await a.look([100.05, 50], 9000);
  expect(a.there.size).toBe(0);
  await a.look([100, 50], 20);
  expect(a.there.size).toBe(24);
  animals.restyle(a.style);
  expect(a.there.size).toBe(0);
  await a.look([100, 50], 20);
  expect(a.there.size).toBe(24);
});

it('brings the beasts of the fields near by to life, and lets them go with their field', async () => {
  const a = start(), flock = (n: number, seed: number): Grazer[] => Array.from({ length: n }, (_, i) => ({ kind: 'sheep', x: 7.5 + (i * 6) / FEET_PER_MILE, y: 7.5, ft: 300, turn: 0, size: 1, seed: seed + i / 100 }));
  herds.set('a', flock(5, 0.1));
  await a.look([7.5, 7.5], 60);
  const was = a.there.size, [first] = a.there;
  expect(was).toBeGreaterThan(2);
  herds.set('a', flock(5, 0.1)); await a.look([7.5, 7.5], 60); // the same again
  expect(a.there.has(first)).toBe(true); expect(a.there.size).toBe(was);
  // Other sheep in the same field, as when its ground comes in finer, and each time with a dog of their own.
  for (const seed of [0.6, 0.7]) { herds.set('a', flock(5, seed)); await a.look([7.5, 7.5], 60); expect([...a.there].filter((p) => p.model === 'sheepdog')).toHaveLength(1); }
  herds.clear(); await a.look([7.5, 7.5], 60);
  expect(a.there.size).toBe(0);
});

it('brings the Shadow where the books have it, in its chapter only', async () => {
  const a = start([{ id: 'algarins-manor', pos: [300, 50] }, { id: 'artur-hawkwing-statue-ruin', pos: [500, 50] }]), count = (of: RegExp) => [...a.there].filter((p) => of.test(p.model)).length;
  const now = vi.spyOn(story, 'now', 'get');
  now.mockReturnValue(at('KoD', 18)); await a.look([300, 50], 60); expect(count(/trolloc|myrddraal/)).toBe(0);
  now.mockReturnValue(at('KoD', 19)); ground.here = false; await a.look([300, 50], 60); expect(a.there.size).toBe(0); // while the ground is on its way
  ground.here = true; await a.look([300, 50], 60); expect(count(/trolloc/)).toBeGreaterThan(900); expect(count(/myrddraal/)).toBe(24);
  now.mockReturnValue(at('KoD', 21)); await a.look([300, 50], 60); expect(count(/trolloc/)).toBe(0);
  now.mockReturnValue(at('EotW', 29)); await a.look([500.3, 50.05], 60); expect(count(/raven/)).toBeGreaterThan(400);
}, 60_000);
