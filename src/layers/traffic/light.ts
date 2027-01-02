// What ships and wagons share in how they are drawn: their lanterns, and colours from the style.
import { BufferAttribute, BufferGeometry, Color } from 'three/webgpu';
import { attribute } from 'three/tsl';
import { type Biome, FEET_PER_MILE, type Placing, type StylePack } from '../../contracts';
import { instance, turned } from '../../core/shader';
import type { Cut } from './cut';

/** An instance's extra numbers: a seed, how fast it goes, where its sweeps or wheels are, and how dark it is. */
export const own = () => attribute<'vec4'>('aOwn', 'vec4');
export const lampAt: Placing = (p) => { const { axes, at } = instance(); return { fromEye: at.add(turned(axes, p)), axes, seed: own().x }; };
/** A small one, eight faces. */
export function lampShape(): BufferGeometry {
  const at: number[] = [], r = 0.7, h = 1.1;
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 2, p = [r * Math.cos(a), 0, -r * Math.sin(a)], q = [r * Math.cos(b), 0, -r * Math.sin(b)]; at.push(...p, ...q, 0, h, 0, ...q, ...p, 0, -h, 0); }
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  g.computeVertexNormals();
  return g;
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
/** The colour of each corner, from the biomes that dye it. */
export function dyed({ dye }: Pick<Cut, 'dye'>, style: StylePack, paint?: (code: number) => string | undefined): Float32Array<ArrayBuffer> {
  const out = new Float32Array(dye.length * 3), known = new Map<number, Color>();
  dye.forEach((b, i) => { let c = known.get(b); if (!c) known.set(b, (c = new Color(paint?.(b) ?? style.biomeColor[b as Biome]))); c.toArray(out, i * 3); });
  return out;
}
