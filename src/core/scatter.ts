import { InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry, type Material } from 'three';
import type { Ctx, XY } from '../contracts';

/** One simple shape at many places, re-seated each frame. A stand-in: fine for hundreds, not for thousands. */
export function scatter(ctx: Ctx, geometry: BufferGeometry, material: Material, spots: { pos: XY; size: number }[]) {
  const mesh = new InstancedMesh(geometry, material, spots.length);
  mesh.frustumCulled = false;
  ctx.scene.add(mesh);
  let elev: number[] | null = null;
  const stop = ctx.terrain.onRefine(() => { elev = null; });
  const m = new Matrix4(), at = new Vector3(), turn = new Quaternion(), size = new Vector3();
  return {
    mesh,
    update() {
      elev ??= spots.map((s) => ctx.terrain.elevFt(s.pos));
      spots.forEach((s, i) => {
        ctx.space.toScene(s.pos, elev![i], at);
        mesh.setMatrixAt(i, m.compose(at, turn, size.setScalar(s.size * ctx.space.propScale)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { stop(); mesh.removeFromParent(); mesh.dispose(); geometry.dispose(); },
  };
}
