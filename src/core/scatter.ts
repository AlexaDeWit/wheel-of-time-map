import { InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import { FEET_PER_MILE, type Ctx, type XY } from '../contracts';
import { Anchors } from './anchors';
import { seated } from './shader';

/** One simple shape at many places. A stand-in: everything hangs off one anchor, with no culling. */
export function scatter(ctx: Ctx, geometry: BufferGeometry, material: Material, spots: { pos: XY; size: number }[]) {
  const mesh = new InstancedMesh(geometry, seated(material), spots.length);
  mesh.frustumCulled = false;
  ctx.scene.add(mesh);
  const anchors = new Anchors(), home = spots[0]?.pos ?? [0, 0], lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
  anchors.add(mesh, home, () => 0, false);
  let stale = true;
  const stop = ctx.terrain.onRefine(() => { stale = true; });
  const m = new Matrix4(), at = new Vector3(), turn = new Quaternion(), size = new Vector3();
  return {
    update() {
      anchors.update(ctx.space);
      if (!stale) return;
      stale = false;
      spots.forEach((s, i) => {
        const dx = s.pos[0] - home[0];
        at.set(dx - Math.round(dx / lap) * lap, ctx.terrain.elevFt(s.pos) / FEET_PER_MILE, home[1] - s.pos[1]);
        mesh.setMatrixAt(i, m.compose(at, turn, size.setScalar(s.size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    restyle(next: Material) { mesh.material = seated(next); },
    dispose() { stop(); mesh.removeFromParent(); mesh.dispose(); geometry.dispose(); },
  };
}
