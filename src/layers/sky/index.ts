// STUB, owned by the Style piece. The pack's sky behind everything, plus one sun and even fill light.
import { AmbientLight, BoxGeometry, DirectionalLight, Mesh, ShaderMaterial } from 'three';
import type { Ctx, Layer, StylePack } from '../../contracts';
import { styledMaterial } from '../../core/shader';

const dome = new Mesh<BoxGeometry, ShaderMaterial>(new BoxGeometry(1, 1, 1).scale(-1, 1, 1));
const sun = new DirectionalLight(), fill = new AmbientLight();
let ctx: Ctx;

function apply(style: StylePack) {
  sun.position.set(...style.sun.dir);
  sun.color.set(style.sun.color);
  sun.intensity = style.sun.intensity;
  fill.color.set(style.sun.ambient);
  dome.material = styledMaterial({
    style, chunks: ['sky'], depthTest: false, depthWrite: false, doubleSided: true,
    vertex: 'varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }',
    fragment: { head: 'varying vec3 vDir;', main: 'gl_FragColor = vec4(styleSky(normalize(vDir)), 1.0);' },
  });
}

const sky: Layer = {
  name: 'sky',
  init(c) {
    ctx = c;
    dome.frustumCulled = false;
    dome.renderOrder = -1000;
    apply(c.style);
    ctx.scene.add(dome, sun, fill);
  },
  update() {},
  restyle(style) { dome.material.dispose(); apply(style); },
  dispose() { dome.material.dispose(); dome.geometry.dispose(); ctx.scene.remove(dome, sun, fill); },
};
export default sky;
