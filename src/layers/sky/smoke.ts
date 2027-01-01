// Smoke from every Object3D named "smoke-vent" in the scene, whichever landmark owns it.
// The vent's world scale is its radius. A pack without glsl.smoke has no smoke.
// A plume is one flat piece that faces the camera. Puffs only shape its outline, so it never falls apart.
import { Mesh, PlaneGeometry, Vector3, Vector4, type Object3D, type ShaderMaterial } from 'three';
import type { Ctx, Frame, StylePack } from '../../contracts';
import { styledMaterial } from '../../core/shader';

const PUFFS = 18;        // the pack's shader counts on this
const DRIFT = 0.011;     // lives a second
const MOST = 3;          // plumes at once: one draw call each
const SEEN = 500;        // vent radii from the camera beyond which a plume is under a few pixels
const LOOK_EVERY = 0.5;  // seconds between looks through the scene, as models swap levels

const geometry = new PlaneGeometry(1, 1).translate(0.5, 0.5, 0); // corners 0..1
interface Plume { mesh: Mesh; puffs: Vector3[]; age: Vector3; box: Vector4; miles: { value: number } }

let ctx: Ctx, plumes: Plume[] = [], vents: Object3D[] = [], wait = 0, dressed = false;
const at = new Vector3(), size = new Vector3(), right = new Vector3(), up = new Vector3(), out = new Vector3();
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const makeMaterial = (style: StylePack, p: Plume): ShaderMaterial => styledMaterial({
  style, chunks: [],
  uniforms: { uPuffs: { value: p.puffs }, uPuffAge: { value: p.age }, uBox: { value: p.box }, uVentMiles: p.miles },
  vertex: /* glsl */ `
    uniform vec4 uBox; varying vec2 vP; varying vec3 vEye; varying float vFar;
    void main() {
      vP = mix(uBox.xy, uBox.zw, position.xy);
      vec4 m = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
      vFar = length(m.xyz); // one distance for the whole plume, so it has one thread size
      m.xy += vP * modelMatrix[0].x;
      vEye = transpose(mat3(viewMatrix)) * m.xyz;
      gl_Position = projectionMatrix * m;
    }`,
  fragment: {
    head: `varying vec2 vP; varying vec3 vEye; varying float vFar;\n${style.glsl.smoke}`,
    main: /* glsl */ `
      float miles = length(vEye);
      vec4 c = styleSmoke(vP, vFar);
      if (c.a < 0.5) discard;
      gl_FragColor = vec4(styleHaze(c.rgb, miles, vEye / miles), 1.0);`,
  },
});

/** Where the puffs are now, seen from the camera, youngest first. */
function shape(p: Plume, time: number, far: number) {
  const turn = time * DRIFT * PUFFS, born = Math.floor(turn);
  p.age.set((turn - born) / PUFFS, 1 / PUFFS, born % 6000);
  p.box.set(0, 0, 0, 0);
  p.puffs.forEach((puff, i) => {
    const a = (turn - born + i) / PUFFS, seed = born - i;
    // Rises fast, then leans over and streams away downwind. In vent radii.
    out.set(-8.6 * a * a - 1.6 * a + 0.5 * a * Math.sin(seed * 4), 0.3 + 8.6 * a - 2.4 * a * a, -3 * a * a + 0.5 * a * Math.cos(seed * 7));
    const r = (0.8 + 3.8 * a) * smooth(0, 0.04, a) * (1 - smooth(0.8, 1, a)); // the oldest draw in to a curl
    puff.set(out.dot(right), out.dot(up), r);
    const b = p.box, wide = r * 1.15 + 0.01 * far; // and room for a whole thread past the edge
    b.set(Math.min(b.x, puff.x - wide), Math.min(b.y, puff.y - wide), Math.max(b.z, puff.x + wide), Math.max(b.w, puff.y + wide));
  });
}

function shown(o: Object3D | null): boolean {
  for (; o; o = o.parent) { if (!o.visible) return false; if (o === ctx.scene) return true; }
  return false;
}
function undress() {
  if (dressed) for (const { mesh } of plumes) (mesh.material as ShaderMaterial).dispose();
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
      return { mesh, puffs: Array.from({ length: PUFFS }, () => new Vector3()), age: new Vector3(), box: new Vector4(), miles: { value: 1 } };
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
      const radius = vent.getWorldScale(size).y * ctx.space.exaggeration; // the mountain below is stretched as much
      return { x: at.x, y: at.y, z: at.z, radius, far: at.distanceTo(ctx.camera.position) / radius };
    }).filter((v) => v.far < SEEN).sort((a, b) => a.far - b.far);
    right.setFromMatrixColumn(ctx.camera.matrixWorld, 0);
    up.setFromMatrixColumn(ctx.camera.matrixWorld, 1);
    plumes.forEach((p, i) => {
      const v = near[i];
      p.mesh.visible = !!v && dressed;
      if (!p.mesh.visible) return;
      p.mesh.position.set(v.x, v.y, v.z);
      p.mesh.scale.setScalar(v.radius);
      p.miles.value = v.radius;
      shape(p, time, v.far);
    });
  },
  restyle(style: StylePack) {
    undress();
    if (!style.glsl.smoke) { for (const p of plumes) p.mesh.visible = false; return; }
    for (const p of plumes) p.mesh.material = makeMaterial(style, p);
    dressed = true;
  },
  dispose() {
    undress();
    for (const p of plumes) p.mesh.removeFromParent();
    geometry.dispose();
    plumes = []; vents = [];
  },
};
