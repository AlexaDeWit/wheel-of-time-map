// The pack's sky, how its stars, Wheel and moon stand, and smoke from every vent.
import { Mesh, PlaneGeometry, type NodeMaterial, type Vector2, type Vector3 } from 'three/webgpu';
import { cameraProjectionMatrix, normalize, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import type { Ctx, Layer, StylePack } from '../../contracts';
import { globe, type Dir } from '../../core/globe';
import { columnOf, farthest, styledMaterial, unview } from '../../core/shader';
import { fires } from './fires';
import { clock, heavens, moonAge } from './heavens';
import { smoke } from './smoke';

const backdrop = new Mesh<PlaneGeometry, NodeMaterial>(new PlaneGeometry(2, 2)); // the whole screen
let ctx: Ctx;

function apply(style: StylePack) {
  // Drawn after the ground at the far plane, so a phone shades only the sky it can see.
  const at = positionGeometry.xy, dir = varying(unview(vec3(at.x.div(columnOf(cameraProjectionMatrix, 0).x), at.y.div(columnOf(cameraProjectionMatrix, 1).y), -1)));
  backdrop.material = styledMaterial({ depthWrite: false, clip: farthest(at), color: () => vec4(style.shade.sky(normalize(dir)), 1) });
}

// ?hour=0..24 stops the sky at that hour over the Westlands, and ?moon= sets the days since new moon. For pictures and checks.
const asked = (name: string) => { const v = new URLSearchParams(globalThis.location?.search).get(name); return v === null || v === '' || !Number.isFinite(+v) ? null : +v; };
let age = 0;

/** Stands the style's Wheel, stars and moon where heavens.ts has them. */
function hangSky() {
  const u = ctx.style.uniforms as Partial<Record<string, { value: unknown }>>, { days } = clock;
  const { wheel, moon, face } = heavens(globe!, days, age + days), put = (name: string, d: Dir) => { if (u[name]) globe!.toScene(d, u[name]!.value as Vector3); };
  put('uWheelDir', wheel.to); put('uSkyRight', wheel.right); put('uSkyUp', wheel.up);
  put('uMoonDir', moon.to); put('uMoonRight', moon.right); put('uMoonUp', moon.up);
  (u.uMoonFace?.value as Vector2 | undefined)?.set(...face);
}

const sky: Layer = {
  name: 'sky',
  init(c) {
    ctx = c;
    const hour = asked('hour');
    if (hour !== null) clock.hold(hour % 24, true);
    age = asked('moon') ?? moonAge(Date.now());
    backdrop.frustumCulled = false;
    backdrop.renderOrder = 1000;
    apply(c.style);
    ctx.scene.add(backdrop);
    fires.init(c);
    smoke.init(c);
  },
  update(f) { clock.step(f.dt); hangSky(); fires.update(); smoke.update(f); },
  restyle(style) { backdrop.material.dispose(); apply(style); smoke.restyle(style); },
  dispose() { fires.dispose(); smoke.dispose(); backdrop.material.dispose(); backdrop.geometry.dispose(); ctx.scene.remove(backdrop); },
};
export default sky;
