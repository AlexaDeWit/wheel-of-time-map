// The pack's sky, how its stars and Wheel stand, and smoke from every vent.
import { Mesh, PlaneGeometry, type NodeMaterial, type Vector3 } from 'three/webgpu';
import { cameraProjectionMatrix, normalize, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import type { Ctx, Layer, StylePack } from '../../contracts';
import { globe } from '../../core/globe';
import { columnOf, styledMaterial, unview } from '../../core/shader';
import { heavens } from './heavens';
import { smoke } from './smoke';

const backdrop = new Mesh<PlaneGeometry, NodeMaterial>(new PlaneGeometry(2, 2)); // the whole screen
let ctx: Ctx;

function apply(style: StylePack) {
  // Drawn after the ground at the far plane, so a phone shades only the sky it can see.
  const at = positionGeometry.xy, dir = varying(unview(vec3(at.x.div(columnOf(cameraProjectionMatrix, 0).x), at.y.div(columnOf(cameraProjectionMatrix, 1).y), -1)));
  backdrop.material = styledMaterial({ depthWrite: false, clip: vec4(at, 1, 1), color: () => vec4(style.shade.sky(normalize(dir)), 1) });
}

/** Stands the style's stars and Wheel where heavens.ts has them. */
function hangSky() {
  const u = ctx.style.uniforms as Partial<Record<'uWheelDir' | 'uSkyRight' | 'uSkyUp', { value: Vector3 }>>;
  if (!globe) return; // the pack's own choice stands
  const { dir } = ctx.style.sun, { to, right, up } = heavens(globe, ctx.camera.position.y, Math.atan2(dir[0], -dir[2]));
  if (u.uWheelDir) globe.toScene(to, u.uWheelDir.value);
  if (u.uSkyRight) globe.toScene(right, u.uSkyRight.value);
  if (u.uSkyUp) globe.toScene(up, u.uSkyUp.value);
}

const sky: Layer = {
  name: 'sky',
  init(c) {
    ctx = c;
    backdrop.frustumCulled = false;
    backdrop.renderOrder = 1000;
    apply(c.style);
    ctx.scene.add(backdrop);
    smoke.init(c);
  },
  update(f) { hangSky(); smoke.update(f); },
  restyle(style) { backdrop.material.dispose(); apply(style); smoke.restyle(style); },
  dispose() { smoke.dispose(); backdrop.material.dispose(); backdrop.geometry.dispose(); ctx.scene.remove(backdrop); },
};
export default sky;
