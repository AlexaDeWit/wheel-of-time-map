import { Matrix4, MeshBasicMaterial, Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import { FEET_PER_MILE, type Ctx, type Line } from '../../contracts';
import type { Instances } from '../../core/shader';
import { Course } from '../water/course';
import { crossings } from './crossings';
import { Ferries } from './ferries';
import { banksOf, ferriesAt } from './landings';

const LAP = 21900, terrain = { elevFt: () => 500, onRefine: () => () => {} };
const course = (type: Line['type'], width: number, ...at: [number, number][]) =>
  new Course({ id: type, name: type, type, importance: 1, confidence: 'high', points: at.map(([x, y]) => [x, y, 500, width]) }, LAP, terrain);
const meet = (width: number) => crossings([course('road', 0.01, [0, 0], [20, 0])], [course('river', width, [10, 20], [10, -20])], LAP);
const world = (...bridges: [number, number][]) => ({ places: bridges.map((pos) => ({ id: 'b', pos, landmark: 'white-bridge' })), meta: { xMin: -LAP / 2, xMax: LAP / 2 } }) as unknown as Ctx['world'];

it('runs a ferry over wide water only, and never beside a great bridge', () => {
  expect(ferriesAt({ world: world() }, meet(0.05))).toHaveLength(0);
  expect(ferriesAt({ world: world() }, meet(0.4))).toHaveLength(1);
  expect(ferriesAt({ world: world([10.5, 0]) }, meet(0.4))).toHaveLength(0);
  expect(ferriesAt({ world: world([50, 0]) }, meet(0.4))).toHaveLength(1);
});

it('has one where masts must pass, though the water is narrow', () => {
  const [c] = meet(0.05), line = (id: string) => ({ id }) as Line;
  expect(ferriesAt({ world: world() }, [{ ...c, river: { line: line('river-mora') }, road: { line: line('borderlands-road') } } as unknown as typeof c])).toHaveLength(1);
});

it('puts both landings at the water, also where the river bends', () => {
  const [c] = crossings([course('road', 0.01, [0, 0], [20, 0.5])], [course('river', 0.4, [10, 4], [10, 0.4], [10.8, -0.2], [14, -0.5])], LAP);
  for (const s of banksOf(c, LAP)) {
    const p = c.road.place(s);
    let off = Infinity;
    for (let d = 0; d < c.river.length; d += 0.002) { const r = c.river.place(d); off = Math.min(off, Math.hypot(r.x - p.x, r.y - p.y) - r.halfWidth); }
    expect(Math.abs(off) * FEET_PER_MILE).toBeLessThan(30);
  }
});
it('lets two roads share a landing', () => {
  const [c] = meet(0.4);
  expect(ferriesAt({ world: world() }, [c, { ...c, downstream: c.downstream + 0.02 }])).toHaveLength(1);
});

it('sets a jetty on each bank, reaching over the water just above it', () => {
  const scene = new Scene(), [c] = meet(0.4);
  const ctx = { scene, terrain, world: world(), style: { material: () => new MeshBasicMaterial() }, space: { toScene: ([x, y]: number[], _: unknown, out: Vector3) => out.set(x, 0, -y) }, camera: { position: new Vector3(10, 1, 0) } } as unknown as Ctx;
  const ferries = new Ferries(ctx, [c]);
  ferries.update(1);
  const sides = (scene.children as Instances[]).map((mesh) => {
    const m = new Matrix4().fromArray(mesh.matrices, 0), at = new Vector3().setFromMatrixPosition(m);
    expect(at.y * FEET_PER_MILE - c.river.waterFt(c.downstream)).toBeCloseTo(4.4, 1);
    expect(m.determinant()).toBeGreaterThan(0);
    return Math.sign(at.x);
  });
  expect(sides.sort()).toEqual([-1, 1]);
  ferries.dispose();
  expect(scene.children).toHaveLength(0);
});
