// The pack's sky, the Wheel's place in the sky, and smoke from every vent.
import { Mesh, PlaneGeometry, Vector3, type NodeMaterial } from 'three/webgpu';
import { cameraProjectionMatrix, normalize, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import type { Ctx, Layer, StylePack, XY } from '../../contracts';
import { globe } from '../../core/globe';
import { columnOf, styledMaterial, unview } from '../../core/shader';
import { smoke } from './smoke';

const backdrop = new Mesh<PlaneGeometry, NodeMaterial>(new PlaneGeometry(2, 2)); // the whole screen
const at = new Vector3();
let ctx: Ctx;

function apply(style: StylePack) {
  // Drawn after the ground at the far plane, so a phone shades only the sky it can see.
  const at = positionGeometry.xy, dir = varying(unview(vec3(at.x.div(columnOf(cameraProjectionMatrix, 0).x), at.y.div(columnOf(cameraProjectionMatrix, 1).y), -1)));
  backdrop.material = styledMaterial({ depthWrite: false, clip: vec4(at, 1, 1), color: () => vec4(style.shade.sky(normalize(dir)), 1) });
}

const WHEEL_MILES = 14;             // how high the Wheel hangs over Dragonmount
const LOWEST = 0.36, HIGHEST = 0.8; // radians above the horizon

/** The Wheel hangs over Dragonmount, so wherever you are in the world it points the way back there. */
function hangWheel() {
  const uniform = ctx.style.uniforms.uWheelDir as { value: Vector3 } | undefined;
  const home = ctx.world.places.find((p) => p.landmark === 'dragonmount');
  if (!uniform || !home) return; // the pack's own choice stands
  if (globe) { hangRound(uniform.value, home.pos); return; }
  const { x, z } = ctx.space.toScene(home.pos, 0, at), eye = ctx.camera.position;
  const dx = x - eye.x, dz = z - eye.z, miles = Math.hypot(dx, dz);
  if (miles < 0.01) return;
  const up = Math.min(HIGHEST, Math.max(LOWEST, Math.atan2(WHEEL_MILES - eye.y, miles)));
  uniform.value.set((dx / miles) * Math.cos(up), Math.sin(up), (dz / miles) * Math.cos(up));
}

/** On the globe the same, above a horizon that sinks. From orbit the Wheel has slid down behind the globe and frames it, so that
 *  the world hangs at its hub. That is this map's own picture and not one from the books. */
function hangRound(to: Vector3, home: XY) {
  const size = ctx.style.uniforms.uWheelSize as { value: number } | undefined, dip = globe!.uniforms.uDip.value as number, y = ctx.camera.position.y;
  globe!.seen(home[0], home[1], WHEEL_MILES, at);
  const flat = Math.hypot(at.x, at.z), t = Math.min(1, Math.max(0, Math.log(Math.max(y, 1) / 1500) / Math.log(5))), away = t * t * (3 - 2 * t);
  const hung = Math.min(HIGHEST, Math.max(LOWEST, Math.atan2(at.y, flat) + dip)) - dip, up = hung + (-Math.PI / 2 + 0.0005 - hung) * away;
  if (flat < 0.01) return;
  to.set((at.x / flat) * Math.cos(up), Math.sin(up), (at.z / flat) * Math.cos(up));
  if (size) size.value = 1 + (((Math.PI / 2 - dip) * 1.32) / 0.135 - 1) * away;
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
  update(f) { hangWheel(); smoke.update(f); },
  restyle(style) { backdrop.material.dispose(); apply(style); smoke.restyle(style); },
  dispose() { smoke.dispose(); backdrop.material.dispose(); backdrop.geometry.dispose(); ctx.scene.remove(backdrop); },
};
export default sky;
