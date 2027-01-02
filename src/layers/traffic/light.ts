// The lanterns of ships, wagons and riders, and what else those share in how they are drawn. A lantern is a frame of iron and
// horn that hangs by its ring from a hook: a crook on a pole, or a rider's. The light in it is a shape of its own, since by
// night it has to show from miles away.
import { BufferAttribute, BufferGeometry, Color, type Material } from 'three/webgpu';
import { attribute } from 'three/tsl';
import { Biome, FEET_PER_MILE, type Placing, type StylePack } from '../../contracts';
import { Model } from '../../kits/model';
import { instance, Instances, turned } from '../../core/shader';
import { facing, type Cut } from './cut';

const FT = 1 / FEET_PER_MILE;
/** An instance's extra numbers: a seed, how fast it goes, where its sweeps or wheels are, and how dark it is. */
export const own = () => attribute<'vec4'>('aOwn', 'vec4');
export const lampAt: Placing = (p) => { const { axes, at } = instance(); return { fromEye: at.add(turned(axes, p)), axes, seed: own().x }; };
const dyedAt: Placing = (p) => ({ ...lampAt(p), tint: attribute<'vec3'>('aDye', 'vec3') });
const shape = (m: Model) => new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(m.pos), 3)).setAttribute('normal', new BufferAttribute(facing(m.pos), 3));
/** The light: round as a horn pane and narrower at both ends, about its own middle. `GLOW` is its size in a lantern. */
export const lampShape = () => shape(new Model().lathe([[0, -1.1], [0.5, -0.95], [0.66, -0.4], [0.66, 0.4], [0.5, 0.95], [0, 1.1]], 8));
export const GLOW = 0.21;
/** Feet from the hook down to the middle of the light, and down to the foot. */
const DOWN = 0.62, FOOT = 0.94;
/** What is round the light, hung from 0: a ring, a hood with a cap over its smoke hole, four bars, a hoop and a foot, and the pale horn
 *  that one sees by day. `dye` has the biome that colours each corner. */
export function frameShape(): { shape: BufferGeometry; dye: Uint8Array<ArrayBuffer> } {
  const m = new Model(), ring = 8, r = 0.085;
  for (let i = 0; i < ring; i++) { const at = (k: number) => { const a = (k / ring) * 2 * Math.PI; return [0, -r + Math.cos(a) * r, Math.sin(a) * r] as const; }; m.beam(at(i), at(i + 1), 0.025); }
  m.lathe([[0, -0.3], [0.21, -0.37], [0.21, -0.35], [0.1, -0.24], [0.075, -0.2], [0.075, -0.17], [0, -0.16]], 8);
  m.lathe([[0, -FOOT], [0.19, -FOOT], [0.19, -FOOT + 0.05], [0.1, -FOOT + 0.07], [0.1, -FOOT + 0.1], [0, -FOOT + 0.1]], 8);
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 2 * Math.PI, x = Math.cos(a) * 0.175, z = Math.sin(a) * 0.175; m.beam([x, -FOOT + 0.04, z], [x, -0.35, z], 0.028, 0.028, false); }
  for (let i = 0; i < 8; i++) { const at = (k: number) => { const a = (k / 8) * 2 * Math.PI; return [Math.cos(a) * 0.178, -DOWN, Math.sin(a) * 0.178] as const; }; m.beam(at(i), at(i + 1), 0.022, 0.022, false); }
  const iron = m.pos.length / 3;
  m.lathe([[0.09, -FOOT + 0.1], [0.12, -DOWN], [0.09, -0.36]], 8);
  return { shape: shape(m), dye: new Uint8Array(m.pos.length / 3).map((_, i) => (i < iron ? Biome.BlastedLands : Biome.Snow)) };
}
/** Feet from which a lantern's frame is smaller than a pixel or two, and is left out. */
const SHOWN = 900;
/** All the lanterns of one layer: their frames and their lights, each one draw call. */
export class Lanterns {
  readonly frames: Instances; readonly lights: Instances;
  private n = 0; private lit = 0; private readonly dye: Uint8Array<ArrayBuffer>;
  constructor(style: StylePack, most: number) {
    const frame = frameShape();
    this.dye = frame.dye;
    this.frames = new Instances(frame.shape, this.iron(style), most, { aOwn: 4 });
    this.colour(style);
    this.lights = new Instances(lampShape(), this.fire(style), most, { aOwn: 4 });
  }
  private iron(style: StylePack): Material { return style.material('wall', { tint: `#${new Color(1, 1, 1).getHexString()}`, place: dyedAt }); }
  private colour(style: StylePack) { this.frames.geometry.setAttribute('aDye', new BufferAttribute(dyed({ dye: this.dye }, style), 3)); }
  private fire(style: StylePack): Material { return style.material('glow', { place: lampAt }); }
  get meshes(): [Instances, Instances] { return [this.frames, this.lights]; }
  begin() { this.n = this.lit = 0; }
  /** One that hangs from a hook so many miles from the eye, and faces along x and z. `size` is miles for each of its feet, `light` how large the
   *  light is against `lampShape`, in miles too, and `swing` in radians, forward. */
  hang([x, y, z]: readonly [number, number, number], fx: number, fz: number, swing: number, size: number, light: number, own: readonly number[]) {
    const run = Math.hypot(fx, fz) || 1, c = Math.cos(swing), s = Math.sin(swing), a = fx / run, b = fz / run;
    const fore = [c * a, s, c * b], up = [-s * a, c, -s * b], side = [-b, 0, a];
    const put = (mesh: Instances, i: number, k: number, down: number) => {
      if (i >= mesh.most) return i;
      mesh.matrices.set([...fore.map((v) => v * k), 0, ...up.map((v) => v * k), 0, ...side.map((v) => v * k), 0, x - up[0] * down, y - up[1] * down, z - up[2] * down, 1], i * 16); mesh.extra.aOwn.set(own, i * 4);
      return i + 1;
    };
    if (size > 0 && Math.hypot(x, y, z) < SHOWN * FT) this.n = put(this.frames, this.n, size, 0);
    if (light > 0) this.lit = put(this.lights, this.lit, light, DOWN * size);
  }
  end() { this.frames.show(this.n); this.lights.show(this.lit); }
  restyle(style: StylePack) { const old = this.meshes.map((m) => m.material as Material); this.frames.material = this.iron(style); this.lights.material = this.fire(style); this.colour(style); for (const m of old) m.dispose(); }
  dispose() { for (const m of this.meshes) { m.removeFromParent(); m.geometry.dispose(); (m.material as Material).dispose(); } }
}

/** A lantern is a light: by night it shows from miles away as a point that grows dimmer, never as a larger lantern. So once it
 *  would be smaller than `dot`, a share of the picture's height, it is drawn that large, and less and less towards `far`. */
export const LIGHT = { far: 6, dot: 0.005, least: 2.4, tall: 1.8 };
export const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
/** 0 by day, 1 at night at the camera, by the style's own Wheel. */
export function nightNow(style: StylePack): number { const to = style.uniforms.uWheelDir?.value as { y: number } | undefined; return to ? 1 - ease((to.y + 0.16) / 0.2) : 0; }
/** How many lanterns high the least light is, for each mile it is away, in a picture so many pixels high. */
export const dotFt = (high: number, pixels: number) => (Math.max(LIGHT.least, LIGHT.dot * high) * FEET_PER_MILE) / (pixels * LIGHT.tall);
/** How many lanterns wide a light looks at a distance. */
export const spreadOf = (far: number, dot: number) => dot * far * (1 - ease((far / LIGHT.far) * 2 - 1));
/** The size of a light against `lampShape`: that of the lantern near by, and of the least light from afar. None by day. */
export const lightOf = (grown: number, night: number, spread: number, big = 1) => Math.max(GLOW * big * grown * Math.min(1, night * 3), spread);
/** The colour of each corner, from the biomes that dye it. */
export function dyed({ dye }: Pick<Cut, 'dye'>, style: StylePack, paint?: (code: number) => string | undefined): Float32Array<ArrayBuffer> {
  const out = new Float32Array(dye.length * 3), known = new Map<number, Color>();
  dye.forEach((b, i) => { let c = known.get(b); if (!c) known.set(b, (c = new Color(paint?.(b) ?? style.biomeColor[b as Biome]))); c.toArray(out, i * 3); });
  return out;
}
