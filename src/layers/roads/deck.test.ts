import { Matrix4, MeshBasicMaterial, Scene, Vector3 } from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Ctx, Line } from '../../contracts';
import type { Instances } from '../../core/shader';
import { Course } from '../water/course';
import { Bridges } from './bridges';
import { crossings } from './crossings';

it('reports the deck where the arches are drawn', () => {
  const LAP = 21900, terrain = { elevFt: () => 500, onRefine: () => () => {} };
  const course = (type: Line['type'], width: number, points: [number, number][]) =>
    new Course({ id: type, name: type, type, importance: 1, confidence: 'high', points: points.map(([x, y]) => [x, y, 500, width]) }, LAP, terrain);
  for (const width of [0.005, 0.015, 0.1]) {
    const scene = new Scene(), road = course('road', 0.01, [[0, 0], [30, 20]]);
    const ctx = { scene, terrain, style: { material: () => new MeshBasicMaterial() }, world: { places: [], meta: { xMin: -LAP / 2, xMax: LAP / 2 } },
      space: { toScene: (_: unknown, __: unknown, out: Vector3) => out }, camera: { position: new Vector3(0, 1, 0) } } as unknown as Ctx;
    const bridges = new Bridges(ctx, crossings([road], [course('river', width, [[10, 20], [20, -5]])], LAP));
    bridges.update(1);
    const mesh = scene.children[0] as Instances, at = new Matrix4(), [c] = crossings([road], [course('river', width, [[10, 20], [20, -5]])], LAP);
    for (let i = 0; i < mesh.geometry.instanceCount; i++) for (const x of [-28, 0, 28]) {
      at.fromArray(mesh.matrices, i * 16);
      const seat = new Vector3().setFromMatrixPosition(at), top = new Vector3(x / 6000, 30 / 6000, 0).applyMatrix4(at).sub(seat);
      const drawn = (seat.y * 2 + top.y) * 3000; // exaggerated twofold near the ground
      expect(bridges.deckFt([c.x + seat.x + top.x, c.y - seat.z - top.z])).toBeCloseTo(drawn, 1);
    }
    expect(bridges.deckFt([c.x - c.dy * 0.01, c.y + c.dx * 0.01])).toBeNull();
  }
});
