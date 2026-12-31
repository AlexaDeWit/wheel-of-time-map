// The sea: one flat disc that follows the camera, shaded by depth and distance to the shore.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, type ShaderMaterial } from 'three';
import { Biome, type Ctx, type StylePack } from '../../contracts';
import { styledMaterial } from '../../core/shader';
import { eyeOf } from './course';
import { Field } from './field';

const RINGS = 12, SPOKES = 40, DEEP_FT = 3000;

/** A disc of radius 1 whose rings double in size, so numbers stay exact near the camera. */
function disc() {
  const at = [0, 0, 0], index: number[] = [];
  for (let r = 0; r < RINGS; r++) for (let a = 0; a < SPOKES; a++) {
    const d = 2 ** (r + 1 - RINGS), t = (a / SPOKES) * Math.PI * 2, b = (a + 1) % SPOKES;
    at.push(d * Math.cos(t), 0, d * Math.sin(t));
    const i = 1 + r * SPOKES;
    if (!r) index.push(0, i + b, i + a);
    else index.push(i + a - SPOKES, i + b - SPOKES, i + a, i + a, i + b - SPOKES, i + b);
  }
  return new BufferGeometry().setIndex(index).setAttribute('position', new Float32BufferAttribute(at, 3));
}

export class Sea {
  private readonly mesh = new Mesh<BufferGeometry, ShaderMaterial>(disc());
  private readonly fields: Field[];
  private readonly unwatch: () => void;

  constructor(private readonly ctx: Ctx) {
    const n = ctx.quality.tier === 'low' ? 80 : 128;
    this.fields = [new Field(n, 2), new Field(n, 12)];
    this.unwatch = ctx.terrain.onRefine((...box) => { for (const f of this.fields) f.touch(ctx.space, ...box); });
    this.mesh.frustumCulled = false;
    this.restyle(ctx.style);
    ctx.scene.add(this.mesh);
  }

  restyle(style: StylePack) {
    this.mesh.material?.dispose?.();
    const [near, wide] = this.fields;
    this.mesh.material = styledMaterial({
      style, chunks: ['water'], doubleSided: true,
      uniforms: {
        uOcean: { value: new Color(style.biomeColor[Biome.Ocean]) }, uShallows: { value: new Color(style.biomeColor[Biome.Shallows]) },
        uNear: { value: near.texture }, uWide: { value: wide.texture }, uNearAt: near.place, uWideAt: wide.place,
      },
      vertex: 'varying vec3 vScene; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vScene = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragment: {
        head: /* glsl */ `
          varying vec3 vScene; uniform vec3 uOcean, uShallows, uNearAt, uWideAt; uniform sampler2D uNear, uWide;
          /** Height in feet and miles to the shore; .z is how much to trust them. */
          vec3 sound(sampler2D map, vec3 at) {
            if (at.z <= 0.0) return vec3(0.0);
            vec2 q = (vScene.xz - at.xy) / at.z;
            float n = float(textureSize(map, 0).x);
            vec2 v = texture2D(map, (q * 0.5 * (n - 1.0) + 0.5 * n) / n).rg;
            return vec3(v, 1.0 - smoothstep(0.75, 0.98, max(abs(q.x), abs(q.y))));
          }`,
        main: /* glsl */ `
          vec3 toEye = vScene - cameraPosition;
          vec3 wide = sound(uWide, uWideAt), near = sound(uNear, uNearAt);
          vec2 v = mix(vec2(-${DEEP_FT}.0, -200.0), wide.xy, wide.z);
          v = mix(v, near.xy, near.z);
          float depth = max(0.0, -v.x), shallow = 1.0 - smoothstep(300.0, 600.0, depth);
          Surface s;
          s.world = worldAt(vScene); s.normal = vec3(0.0, 1.0, 0.0); s.elevFt = 0.0; s.slope = 0.0;
          s.shore = min(0.0, v.y); s.trees = 0.0; s.guess = 0.0; s.viewMiles = length(toEye);
          s.biomeA = depth < 600.0 ? ${Biome.Shallows} : ${Biome.Ocean}; s.biomeB = ${Biome.Ocean};
          s.biomeMix = 1.0 - shallow; s.baseColor = mix(uOcean, uShallows, shallow);
          vec4 c = styleWater(s, depth, 0.0);
          gl_FragColor = vec4(styleHaze(c.rgb, s.viewMiles, normalize(toEye)), 1.0);`,
      },
    });
  }

  update() {
    const { camera, space, terrain, quality } = this.ctx, { far, position: p } = camera as Ctx['camera'] & { far: number };
    this.mesh.position.set(p.x, 0, p.z);
    this.mesh.scale.setScalar(far * 1.5);
    const eye = eyeOf(space, p, terrain);
    let rows = quality.tier === 'low' ? 8 : 12;
    for (const f of this.fields) rows -= f.update(space, terrain, eye, rows);
  }

  dispose() {
    this.unwatch();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    for (const f of this.fields) f.dispose();
  }
}
