// The pack's sky, how its stars, Wheel and moon stand, and smoke from every vent.
import { Mesh, PlaneGeometry, type NodeMaterial, type Vector2, type Vector3 } from 'three/webgpu';
import { cameraProjectionMatrix, normalize, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import type { Ctx, Layer, StylePack } from '../../contracts';
import { globe, type Dir } from '../../core/globe';
import { columnOf, styledMaterial, unview } from '../../core/shader';
import { daysAt, heavens, moonAge } from './heavens';
import { smoke } from './smoke';

const backdrop = new Mesh<PlaneGeometry, NodeMaterial>(new PlaneGeometry(2, 2)); // the whole screen
let ctx: Ctx;

function apply(style: StylePack) {
  // Drawn after the ground at the far plane, so a phone shades only the sky it can see.
  const at = positionGeometry.xy, dir = varying(unview(vec3(at.x.div(columnOf(cameraProjectionMatrix, 0).x), at.y.div(columnOf(cameraProjectionMatrix, 1).y), -1)));
  backdrop.material = styledMaterial({ depthWrite: false, clip: vec4(at, 1, 1), color: () => vec4(style.shade.sky(normalize(dir)), 1) });
}

// ?hour=0..24 stops the sky at that hour over the Westlands, and ?moon= sets the days since new moon. For pictures and checks.
const asked = (name: string) => { const v = new URLSearchParams(globalThis.location?.search).get(name); return v === null || v === '' || !Number.isFinite(+v) ? null : +v; };
let hour: number | null = null, age = 0;

/** Stands the style's Wheel, stars and moon where heavens.ts has them. */
function hangSky(seconds: number) {
  const u = ctx.style.uniforms as Partial<Record<string, { value: unknown }>>, days = hour === null ? daysAt(seconds) : (hour + 12) / 24;
  const { wheel, moon, face } = heavens(globe!, days, age + days), put = (name: string, d: Dir) => { if (u[name]) globe!.toScene(d, u[name]!.value as Vector3); };
  put('uWheelDir', wheel.to); put('uSkyRight', wheel.right); put('uSkyUp', wheel.up);
  put('uMoonDir', moon.to); put('uMoonRight', moon.right); put('uMoonUp', moon.up);
  (u.uMoonFace?.value as Vector2 | undefined)?.set(...face);
}

const sky: Layer = {
  name: 'sky',
  init(c) {
    ctx = c;
    hour = asked('hour');
    age = asked('moon') ?? moonAge(Date.now());
    backdrop.frustumCulled = false;
    backdrop.renderOrder = 1000;
    apply(c.style);
    ctx.scene.add(backdrop);
    smoke.init(c);
  },
  update(f) { hangSky(f.time); smoke.update(f); },
  restyle(style) { backdrop.material.dispose(); apply(style); smoke.restyle(style); },
  dispose() { smoke.dispose(); backdrop.material.dispose(); backdrop.geometry.dispose(); ctx.scene.remove(backdrop); },
};
export default sky;
