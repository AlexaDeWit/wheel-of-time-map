// Smoke from every Object3D named "smoke-vent" in the scene, whichever landmark owns it.
// The vent's world scale is its radius. A pack without glsl.smoke has no smoke.
import {
  InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, Vector3, type Object3D, type ShaderMaterial,
} from 'three';
import { type Ctx, type Frame, type StylePack } from '../../contracts';
import { styledMaterial } from '../../core/shader';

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

function makeMaterial(style: StylePack): ShaderMaterial | null {
  const chunk = style.glsl.smoke;
  if (!chunk) return null;
  return styledMaterial({
    style, chunks: [],
    vertex: /* glsl */ `
      attribute float aPuff;
      varying vec2 vQ; varying float vAge, vSeed; varying vec3 vEye;
      void main() {
        vAge = fract(aPuff / ${PUFFS}.0 + uTime * 0.011); vSeed = aPuff; vQ = position.xy;
        // Rises fast, then leans over and streams away downwind. In vent radii.
        vec3 p = vec3(-8.6 * vAge * vAge - 1.6 * vAge, 0.3 + 8.6 * vAge - 2.4 * vAge * vAge, -3.0 * vAge * vAge);
        p += vec3(sin(aPuff * 4.0), 0.0, cos(aPuff * 7.0)) * 0.55 * vAge;
        float r = length(modelMatrix[0].xyz);
        vec4 m = viewMatrix * vec4(modelMatrix[3].xyz + p * r, 1.0);
        m.xy += position.xy * (0.8 + 3.8 * vAge) * r;
        vEye = transpose(mat3(viewMatrix)) * m.xyz;
        gl_Position = projectionMatrix * m;
      }`,
    fragment: {
      head: `varying vec2 vQ; varying float vAge, vSeed; varying vec3 vEye;\n${chunk}`,
      main: /* glsl */ `
        vec4 c = styleSmoke(vQ, vAge, vSeed);
        if (c.a < 0.5 || vAge < 0.02) discard;
        float miles = length(vEye);
        gl_FragColor = vec4(styleHaze(c.rgb, miles, vEye / miles), 1.0);`,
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
    const next = makeMaterial(style), old = plumes[0].userData.dressed ? plumes[0].material as ShaderMaterial : null;
    for (const p of plumes) { if (next) p.material = next; p.userData.dressed = !!next; if (!next) p.visible = false; }
    old?.dispose();
  },
  dispose() {
    for (const p of plumes) p.removeFromParent();
    if (plumes[0]?.userData.dressed) (plumes[0].material as ShaderMaterial).dispose();
    geometry.dispose();
    plumes = []; vents = [];
  },
};
