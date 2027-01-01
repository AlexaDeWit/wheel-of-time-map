// The sea: one flat disc that follows the camera, shaded by depth and distance to the shore.
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, type Node, type NodeMaterial } from 'three/webgpu';
import { abs, float, int, max, min, mix, positionGeometry, select, smoothstep, texture, varying, vec2, vec3, vec4 } from 'three/tsl';
import { Biome, type Ctx, type StylePack } from '../../contracts';
import { DISC, globe } from '../../core/globe';
import { modelAt, sight, styledMaterial, surface, toClip, type V3 } from '../../core/shader';
import { eyeOf } from './course';
import { Field } from './field';

const RINGS = 12, SPOKES = 40, DEEP_FT = 3000;
/** Time to spend on sounding the sea in a frame. */
const SLICE_MS = 1;

/** The same in miles, with rings narrow enough to follow the globe. */
function round() {
  const radii: number[] = [];
  for (let r = DISC / 2 ** 14; r < DISC; r += Math.min(r, 14)) radii.push(r);
  return disc([...radii, DISC], 64);
}
/** A disc of radius 1 whose rings double in size, so numbers stay exact near the camera. */
function disc(radii = Array.from({ length: RINGS }, (_, r) => 2 ** (r + 1 - RINGS)), spokes = SPOKES) {
  const at = [0, 0, 0], index: number[] = [];
  for (let r = 0; r < radii.length; r++) for (let a = 0; a < spokes; a++) {
    const d = radii[r], t = (a / spokes) * Math.PI * 2, b = (a + 1) % spokes;
    at.push(d * Math.cos(t), 0, d * Math.sin(t));
    const i = 1 + r * spokes;
    if (!r) index.push(0, i + b, i + a);
    else index.push(i + a - spokes, i + b - spokes, i + a, i + a, i + b - spokes, i + b);
  }
  return new BufferGeometry().setIndex(index).setAttribute('position', new Float32BufferAttribute(at, 3));
}

export class Sea {
  private readonly mesh = new Mesh<BufferGeometry, NodeMaterial>(globe ? round() : disc());
  private readonly fields: Field[];
  private readonly unwatch: () => void;
  /** Which square goes first takes turns, so that a fast flight doesn't starve the wide one. */
  private turn = false;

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
    const colour = (b: Biome): V3 => { const c = new Color(style.biomeColor[b]); return vec3(c.r, c.g, c.b); }, at = modelAt(positionGeometry), vScene = varying(at);
    /** Height in feet and miles to the shore; .z is how much to trust them. */
    const sound = (f: Field): V3 => {
      const q = vScene.xz.sub(f.place.xy).div(max(f.place.z, float(1e-6))).toVar();
      const v = texture(f.texture, q.mul(0.5 * (f.n - 1)).add(0.5 * f.n).div(f.n)).level(int(0)).rg;
      return vec3(v, select(f.place.z.lessThanEqual(0), 0, float(1).sub(smoothstep(0.75, 0.98, max(abs(q.x), abs(q.y))))));
    };
    this.mesh.material = styledMaterial({
      clip: toClip(at), doubleSided: true,
      color: () => {
        const { miles, dir } = sight(at), w = sound(wide).toVar(), n = sound(near).toVar();
        const v = mix(mix(vec2(-DEEP_FT, -200), w.xy, w.z), n.xy, n.z).toVar(), depth = max(0, v.x.negate()).toVar(), shallow = float(1).sub(smoothstep(300, 600, depth)).toVar();
        const c = style.shade.water(surface(vScene, miles, {
          elevFt: float(0), shore: min(0, v.y), biomeA: select(depth.lessThan(600), int(Biome.Shallows), int(Biome.Ocean)) as unknown as Node<'int'>, biomeB: int(Biome.Ocean),
          biomeMix: float(1).sub(shallow), baseColor: mix(colour(Biome.Ocean), colour(Biome.Shallows), shallow),
        }), depth, float(0)).toVar();
        return vec4(style.shade.haze(c.rgb, miles, dir), 1);
      },
    });
  }

  update() {
    const { camera, space, terrain } = this.ctx, { far, position: p } = camera as Ctx['camera'] & { far: number };
    this.mesh.position.set(p.x, 0, p.z);
    if (!globe) this.mesh.scale.setScalar(far * 1.5);
    const eye = eyeOf(space, p, terrain);
    this.mesh.visible = !globe || eye.height < DISC * 0.8;
    if (!this.mesh.visible) return;
    const until = performance.now() + SLICE_MS;
    for (const f of (this.turn = !this.turn) ? this.fields : [...this.fields].reverse()) f.update(space, terrain, eye, until);
  }

  dispose() {
    this.unwatch();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    for (const f of this.fields) f.dispose();
  }
}
