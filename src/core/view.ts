// Leaves out what the camera can't see. three.js looks for things where the flat scene has them, so it would skip what
// the globe carries into view and draw what it carries out of it.
import { Frustum, Matrix4, Sphere, Vector3, type Camera, type Mesh, type PerspectiveCamera, type Scene } from 'three/webgpu';
import { bent, globe } from './globe';

const frustum = new Frustum(), matrix = new Matrix4(), ball = new Sphere(), flat = new Sphere(), rim = new Vector3();

/** What a camera sees, as six planes. Always ask here: depth runs backwards (see docs/ENGINE.md), and by themselves three's planes take it forwards. */
export const sightOf = (camera: Camera, out: Frustum): Frustum =>
  out.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);

/** From a ball in the flat scene to one round the same things as drawn. */
export function bentBall({ center: c, radius: r }: Sphere, out: Sphere): Sphere {
  bent(out.center.copy(c));
  let wide = r;
  // The globe may stretch the ground a little, in any direction, and bends what is large.
  for (let i = 0; i < 8; i++) wide = Math.max(wide, bent(rim.set(c.x + r * Math.cos((i * Math.PI) / 4), c.y, c.z + r * Math.sin((i * Math.PI) / 4))).distanceTo(out.center));
  out.radius = wide * 1.1;
  return out;
}

/** Hides, for this frame, what has frustumCulled set and is out of view or behind the globe. Hidden through `layers`,
 *  because `visible` belongs to the map's layers. */
export function skipUnseen(scene: Scene, camera: PerspectiveCamera) {
  scene.updateMatrixWorld(); // things may have been moved in this frame
  sightOf(camera, frustum);
  scene.traverseVisible((o) => {
    const { geometry: g } = o as Mesh;
    if (!g) return;
    if (o.frustumCulled) { o.userData.culls = true; o.frustumCulled = false; }
    if (!o.userData.culls) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    bentBall(flat.copy(g.boundingSphere!).applyMatrix4(o.matrixWorld), ball);
    const seen = frustum.intersectsSphere(ball) && !globe?.behind(ball.center.sub(camera.position), ball.radius);
    if (seen) o.layers.enable(0); else o.layers.disable(0);
  });
}
