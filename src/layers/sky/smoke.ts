// Smoke from every Object3D named "smoke-vent" in the scene, whichever landmark owns it.
// The vent's world scale is its radius. A pack without shade.smoke has no smoke.
// A plume is one flat piece that faces the camera. Puffs only shape its outline, so it never falls apart.
import { Mesh, PlaneGeometry, Vector3, Vector4, type Node, type NodeMaterial, type Object3D } from 'three/webgpu';
import { Discard, cameraProjectionMatrix, length, mix, modelWorldMatrix, positionGeometry, uniform, uniformArray, varying, vec3, vec4 } from 'three/tsl';
import type { Ctx, Frame, StylePack } from '../../contracts';
import { columnOf, styledMaterial, toView, unview, warm } from '../../core/shader';

export const PUFFS = 20;
const DRIFT = 0.003;     // lives a second
const MOST = 8;          // plumes at once, the nearest: one draw call each. Enough for a burning harbour
const FADES = 600, SEEN = 1000; // vent radii from the camera between which a plume draws in to nothing: beyond, it is a few loose threads
const LOOK_EVERY = 0.5;  // seconds between looks through the scene, as models swap levels

const geometry = new PlaneGeometry(1, 1).translate(0.5, 0.5, 0); // corners 0..1
interface Plume { mesh: Mesh; puffs: Vector3[]; age: Vector3; box: Vector4; miles: number; /** Its shader is made. */ ready: boolean }

let ctx: Ctx, plumes: Plume[] = [], vents: Object3D[] = [], wait = 0, dressed = false;
const at = new Vector3(), size = new Vector3(), right = new Vector3(), up = new Vector3(), back = new Vector3(), out = new Vector3(), eye = new Vector3(), here = new Vector4();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function makeMaterial({ shade }: StylePack, p: Plume): NodeMaterial {
  const puffs = uniformArray(p.puffs, 'vec3'), age = uniform(p.age), box = uniform(p.box), ventMiles = uniform(0).onRenderUpdate(() => p.miles);
  const corner = mix(box.xy, box.zw, positionGeometry.xy), vent = toView(columnOf(modelWorldMatrix, 3));
  const view = vent.add(vec3(corner.mul(columnOf(modelWorldMatrix, 0).x), 0));
  const at = varying(corner), eye = varying(unview(view)), far = varying(length(vent)); // one distance for the whole plume, so it has one thread size
  return styledMaterial({
    clip: cameraProjectionMatrix.mul(vec4(view, 1)),
    color: () => {
      const c = shade.smoke!(at, far, { count: PUFFS, puff: (i) => puffs.element(i) as unknown as Node<'vec3'>, age, ventMiles }).toVar(), miles = length(eye).toVar();
      Discard(c.a.lessThan(0.5));
      return vec4(shade.haze(c.rgb, miles, eye.div(miles)), 1);
    },
  });
}

/** The middle of a puff of this age 0..1, and its radius, in vent radii from the vent. It rises fast, leans over and
 *  streams away downwind, as over a real volcano: from Dragonmount about 4 miles up and 10 miles out. The oldest slow
 *  down and draw in to a curl, close enough together that the plume stays in one piece. */
export function puffAt(a: number, seed: number, to: Vector4): Vector4 {
  const t = a - Math.max(0, a - 0.6) ** 2 / 0.8;
  return to.set(
    -44 * t ** 1.5 - 3 * t + 0.6 * a * Math.sin(seed * 4),
    0.2 + 14 * (1 - (1 - t) ** 2) * (0.35 + 0.65 * smooth(0, 0.25, a)),
    -8 * t * t + 0.6 * a * Math.cos(seed * 7),
    (1 + 4.8 * a ** 0.8) * smooth(0, 0.04, a) * (1 - smooth(0.85, 1, a)));
}

/** Where the puffs are now, youngest first, as they look on a flat piece as far ahead of the eye as `deep`. The plume is
 *  miles long, so each puff is set there by its own depth, or its tail would swing about as people turn. In vent radii. */
function shape(p: Plume, time: number, far: number, ventDeep: number, deep: number) {
  const turn = time * DRIFT * PUFFS, born = Math.floor(turn), thin = 1 - smooth(FADES, SEEN, far);
  p.age.set((turn - born) / PUFFS, 1 / PUFFS, born % 6000);
  p.box.set(0, 0, 0, 0);
  p.puffs.forEach((puff, i) => {
    puffAt((turn - born + i) / PUFFS, born - i, here);
    out.set(here.x, here.y, here.z).multiplyScalar(thin); // it draws in whole, or it would fall into dots
    const ahead = (ventDeep - out.dot(back)) / deep, k = 1 / Math.max(0.1, ahead); // `back` points from the scene to the eye
    const r = here.w * k * thin * smooth(0.1, 0.25, ahead); // none behind the eye
    puff.set((eye.x + out.dot(right)) * k - eye.x, (eye.y + out.dot(up)) * k - eye.y, r);
    const b = p.box, wide = r * 1.15 + 0.01 * far; // and room for a whole thread past the edge
    if (r > 0) b.set(Math.min(b.x, puff.x - wide), Math.min(b.y, puff.y - wide), Math.max(b.z, puff.x + wide), Math.max(b.w, puff.y + wide));
  });
}

function shown(o: Object3D | null): boolean {
  for (; o; o = o.parent) { if (!o.visible) return false; if (o === ctx.scene) return true; }
  return false;
}
function undress() {
  if (dressed) for (const { mesh } of plumes) (mesh.material as NodeMaterial).dispose();
  dressed = false;
}

export const smoke = {
  init(c: Ctx) {
    ctx = c;
    plumes = Array.from({ length: MOST }, () => {
      const mesh = new Mesh(geometry);
      mesh.frustumCulled = false;
      mesh.visible = false;
      ctx.scene.add(mesh);
      return { mesh, puffs: Array.from({ length: PUFFS }, () => new Vector3()), age: new Vector3(), box: new Vector4(), miles: 1, ready: false };
    });
    smoke.restyle(c.style);
  },
  update({ dt, time }: Frame) {
    wait -= dt;
    if (wait <= 0 || vents.some((v) => !shown(v))) {
      wait = LOOK_EVERY;
      vents = [];
      ctx.scene.traverseVisible((o) => { if (o.name === 'smoke-vent') vents.push(o); });
    }
    const near = vents.map((vent) => {
      vent.getWorldPosition(at);
      const radius = vent.getWorldScale(size).y;
      return { x: at.x, y: at.y, z: at.z, radius, far: at.distanceTo(ctx.camera.position) / radius };
    }).filter((v) => v.far < SEEN).sort((a, b) => a.far - b.far);
    right.setFromMatrixColumn(ctx.camera.matrixWorld, 0);
    up.setFromMatrixColumn(ctx.camera.matrixWorld, 1);
    back.setFromMatrixColumn(ctx.camera.matrixWorld, 2);
    plumes.forEach((p, i) => {
      const v = near[i];
      p.mesh.visible = !!v && dressed && p.ready;
      if (!p.mesh.visible) return;
      // The vent from the eye, in vent radii. Once it is well out of the picture, or behind, the tail may still be in it.
      eye.set(v.x, v.y, v.z).sub(ctx.camera.position).divideScalar(v.radius);
      const ventDeep = -eye.dot(back), deep = Math.max(ventDeep, v.far * 0.3);
      p.mesh.position.set(v.x, v.y, v.z).addScaledVector(back, (ventDeep - deep) * v.radius);
      eye.set(eye.dot(right), eye.dot(up), 0);
      p.mesh.scale.setScalar(v.radius);
      p.miles = v.radius;
      shape(p, time, v.far, ventDeep, deep);
    });
  },
  restyle(style: StylePack) {
    undress();
    if (!style.shade.smoke) { for (const p of plumes) p.mesh.visible = false; return; }
    dressed = true;
    for (const p of plumes) { // made before the first vent is near, and not when it comes into view
      const mine = (p.mesh.material = makeMaterial(style, p)), current = () => dressed && p.mesh.material === mine;
      p.ready = false;
      warm(p.mesh, ctx, current).then(() => { if (current()) p.ready = true; });
    }
  },
  dispose() {
    undress();
    for (const p of plumes) p.mesh.removeFromParent();
    geometry.dispose();
    plumes = []; vents = [];
  },
};
