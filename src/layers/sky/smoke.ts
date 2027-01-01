// Smoke from every Object3D named "smoke-vent" in the scene, whichever landmark owns it.
// The vent's world scale is its radius. A pack without shade.smoke has no smoke.
import {
  InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, Vector3, type NodeMaterial, type Object3D,
} from 'three/webgpu';
import { Discard, attribute, cameraProjectionMatrix, cameraViewMatrix, cos, fract, length, modelWorldMatrix, positionGeometry, sin, varying, vec3, vec4 } from 'three/tsl';
import { type Ctx, type Frame, type StylePack } from '../../contracts';
import { columnOf, sceneUniforms, styledMaterial, unview } from '../../core/shader';

const PUFFS = 18;
const MOST = 3;          // plumes at once: one draw call each
const SEEN = 500;        // vent radii from the camera beyond which a plume is under a few pixels
const LOOK_EVERY = 0.5;  // seconds between looks through the scene, as models swap levels

const geometry = new InstancedBufferGeometry();
geometry.index = new PlaneGeometry(2, 2).index;
geometry.setAttribute('position', new PlaneGeometry(2, 2).attributes.position);
geometry.setAttribute('aPuff', new InstancedBufferAttribute(Float32Array.from({ length: PUFFS }, (_, i) => i), 1));
geometry.instanceCount = PUFFS;

let ctx: Ctx, plumes: Mesh[] = [], vents: Object3D[] = [], wait = 0;
const at = new Vector3(), size = new Vector3();

function makeMaterial({ shade }: StylePack): NodeMaterial | null {
  if (!shade.smoke) return null;
  const puff = attribute<'float'>('aPuff', 'float'), age = fract(puff.div(PUFFS).add(sceneUniforms.uTime.mul(0.011))), age2 = age.mul(age);
  // Rises fast, then leans over and streams away downwind. In vent radii.
  const p = vec3(age2.mul(-8.6).sub(age.mul(1.6)), age.mul(8.6).sub(age2.mul(2.4)).add(0.3), age2.mul(-3)).add(vec3(sin(puff.mul(4)), 0, cos(puff.mul(7))).mul(age.mul(0.55)));
  const r = length(columnOf(modelWorldMatrix, 0)), corner = positionGeometry.xy;
  const mid = cameraViewMatrix.mul(vec4(columnOf(modelWorldMatrix, 3).add(p.mul(r)), 1)).xyz, view = mid.add(vec3(corner.mul(age.mul(3.8).add(0.8)).mul(r), 0));
  const vQ = varying(corner), vAge = varying(age), vSeed = varying(puff), vEye = varying(unview(view));
  return styledMaterial({
    clip: cameraProjectionMatrix.mul(vec4(view, 1)),
    color: () => {
      const c = shade.smoke!(vQ, vAge, vSeed).toVar(), miles = length(vEye).toVar();
      Discard(c.a.lessThan(0.5).or(vAge.lessThan(0.02)));
      return vec4(shade.haze(c.rgb, miles, vEye.div(miles)), 1);
    },
  });
}

function shown(o: Object3D | null): boolean {
  for (; o; o = o.parent) { if (!o.visible) return false; if (o === ctx.scene) return true; }
  return false;
}

export const smoke = {
  init(c: Ctx) {
    ctx = c;
    plumes = Array.from({ length: MOST }, () => {
      const m = new Mesh(geometry);
      m.frustumCulled = false;
      m.visible = false;
      ctx.scene.add(m);
      return m;
    });
    smoke.restyle(c.style);
  },
  update({ dt }: Frame) {
    wait -= dt;
    if (wait <= 0 || vents.some((v) => !shown(v))) {
      wait = LOOK_EVERY;
      vents = [];
      ctx.scene.traverseVisible((o) => { if (o.name === 'smoke-vent') vents.push(o); });
    }
    const near = vents.map((vent) => {
      vent.getWorldPosition(at);
      const radius = vent.getWorldScale(size).y * ctx.space.exaggeration; // the mountain below is stretched as much
      return { x: at.x, y: at.y, z: at.z, radius, far: at.distanceTo(ctx.camera.position) / radius };
    }).filter((v) => v.far < SEEN).sort((a, b) => a.far - b.far);
    plumes.forEach((p, i) => {
      const v = near[i];
      p.visible = !!v && !!p.userData.dressed;
      if (!v) return;
      p.position.set(v.x, v.y, v.z);
      p.scale.setScalar(v.radius);
    });
  },
  restyle(style: StylePack) {
    const next = makeMaterial(style), old = plumes[0].userData.dressed ? plumes[0].material as NodeMaterial : null;
    for (const p of plumes) { if (next) p.material = next; p.userData.dressed = !!next; if (!next) p.visible = false; }
    old?.dispose();
  },
  dispose() {
    for (const p of plumes) p.removeFromParent();
    if (plumes[0]?.userData.dressed) (plumes[0].material as NodeMaterial).dispose();
    geometry.dispose();
    plumes = []; vents = [];
  },
};
