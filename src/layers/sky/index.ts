// The pack's sky, its sun and fill light, the Wheel's place in the sky, and smoke from every vent.
import { AmbientLight, DirectionalLight, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import type { Ctx, Layer, StylePack } from '../../contracts';
import { styledMaterial } from '../../core/shader';
import { smoke } from './smoke';

const backdrop = new Mesh<PlaneGeometry, ShaderMaterial>(new PlaneGeometry(2, 2)); // the whole screen
const sun = new DirectionalLight(), fill = new AmbientLight();
const at = new Vector3();
let ctx: Ctx;

function apply(style: StylePack) {
  sun.position.set(...style.sun.dir);
  sun.color.set(style.sun.color);
  sun.intensity = style.sun.intensity;
  fill.color.set(style.sun.ambient);
  // Drawn after the ground at the far plane, so a phone shades only the sky it can see.
  backdrop.material = styledMaterial({
    style, chunks: ['sky'], depthWrite: false,
    vertex: /* glsl */ `varying vec3 vDir;
      void main() {
        vDir = transpose(mat3(viewMatrix)) * vec3(position.xy / vec2(projectionMatrix[0][0], projectionMatrix[1][1]), -1.0);
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragment: { head: 'varying vec3 vDir;', main: 'gl_FragColor = vec4(styleSky(normalize(vDir)), 1.0);' },
  });
}

const WHEEL_MILES = 14;             // how high the Wheel hangs over Dragonmount
const LOWEST = 0.36, HIGHEST = 0.8; // radians above the horizon

/** The Wheel hangs over Dragonmount, so wherever you are in the world it points the way back there. */
function hangWheel() {
  const uniform = ctx.style.uniforms.uWheelDir as { value: Vector3 } | undefined;
  const home = ctx.world.places.find((p) => p.landmark === 'dragonmount');
  if (!uniform || !home) return; // the pack's own choice stands
  const { x, z } = ctx.space.toScene(home.pos, 0, at), eye = ctx.camera.position;
  const dx = x - eye.x, dz = z - eye.z, miles = Math.hypot(dx, dz);
  if (miles < 0.01) return;
  const up = Math.min(HIGHEST, Math.max(LOWEST, Math.atan2(WHEEL_MILES - eye.y, miles)));
  uniform.value.set((dx / miles) * Math.cos(up), Math.sin(up), (dz / miles) * Math.cos(up));
}

const sky: Layer = {
  name: 'sky',
  init(c) {
    ctx = c;
    backdrop.frustumCulled = false;
    backdrop.renderOrder = 1000;
    apply(c.style);
    ctx.scene.add(backdrop, sun, fill);
    smoke.init(c);
  },
  update(f) { hangWheel(); smoke.update(f); },
  restyle(style) { backdrop.material.dispose(); apply(style); smoke.restyle(style); },
  dispose() { smoke.dispose(); backdrop.material.dispose(); backdrop.geometry.dispose(); ctx.scene.remove(backdrop, sun, fill); },
};
export default sky;
