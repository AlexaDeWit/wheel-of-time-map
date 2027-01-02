// Lightning, wherever the story's weather has thunder in it: bolts that come down with the rain, others that run from cloud to cloud, and
// flashes that only light the sky from within. The bolts are cut as those over Shayol Ghul are (layers/blight/storm.ts).
//
// From the books: forks that light the night over Four Kings (EotW 32) and come off the sea with the cemaros (TPoD 21), and, in the last
// books, lightning between clouds that bring no rain and hardly ever touch the ground (TGS 35, ToM 4, AMoL 13).
// Ours: how often it comes, where each bolt falls, and that it only ever glows up and dies away, seconds apart, so that it never flickers.
import { Mesh, type BufferGeometry, type Material, type Vector3 } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type StylePack, type XY } from '../../contracts';
import { warm } from '../../core/shader';
import { bolt, dice, type Bolt } from '../blight/storm';

/** Seconds from one chance of lightning to the next, and how long one shows. */
const EVERY = 7, LAST = 0.75;
/** Feet above the ground where the clouds begin, and how wide a bolt is for each mile to it, as a share of what storm.ts cuts: one dazzles as much from afar. */
const CLOUDS = 5200, WIDE = 0.4;
/** How dark the clouds are that lightning comes from, as a share of those over Shayol Ghul. */
const DARK = { rain: 0.85, dry: 0.45 };
/** Miles from the eye that a bolt may be. */
const NEAR = 0.9, FAR = 5;
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export type Sort = 'down' | 'across' | 'within';
/** The lightning at a time, with so much thunder in the air and so much rain, each from 0 to 1. `light` is 0 for most of the time. */
export function lightningAt(time: number, thunder: number, rain: number): { n: number; light: number; sort: Sort; miles: number; way: number } {
  const n = Math.floor(time / EVERY), t = time - (n + 0.5 * dice(n, 11)) * EVERY, comes = dice(n, 12) < thunder * (0.55 + 0.35 * rain);
  const sort = dice(n, 13) < 0.06 + 0.5 * rain ? 'down' : dice(n, 14) < 0.55 ? 'across' : 'within';
  return { n, sort, miles: NEAR + (FAR - NEAR) * Math.sqrt(dice(n, 15)), way: dice(n, 16) * 2 * Math.PI, light: comes && t > 0 && t < LAST ? ease(0, 0.09, t) * (1 - ease(0.13, LAST, t)) ** 1.5 : 0 };
}
/** The same as the weather changes. Each bolt keeps the weather it was made in, so that none turns into another or breaks off halfway. */
export function lightning() {
  let made = -1, thick = 0, wet = 0;
  return (time: number, thunder: number, rain: number) => {
    const n = Math.floor(time / EVERY);
    if (n !== made) { made = n; thick = thunder; wet = rain; }
    return lightningAt(time, thick, wet);
  };
}
/** How much of a storm is seen from so many miles above the ground: from above the clouds the land is a map again. */
export const fromBelow = (up: number) => 1 - ease(1.6, 5, up);

export interface Thunder { update(time: number, thunder: number, rain: number, up: number): void; restyle(style: StylePack): void; dispose(): void }
export function makeThunder(ctx: Ctx): Thunder {
  const shapes: Bolt[] = [11, 12, 13, 14].map((seed) => bolt(seed)), mesh = new Mesh<BufferGeometry, Material>(shapes[0].shape), still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const strike = lightning();
  let ready = false, last = -1, much = 0, foot = 0;
  const at: [number, number] = [0, 0];
  /** The storm over Shayol Ghul sets the flash anew in every frame. Without it nothing else would. */
  const alone = !ctx.world.places.some((p) => (p.landmark ?? p.id) === 'shayol-ghul');
  mesh.frustumCulled = false; mesh.visible = false;
  ctx.scene.add(mesh);
  const restyle = (style: StylePack) => {
    ready = false;
    const old = mesh.material, mine = (mesh.material = style.material('glow', { tint: style.dyes.silver }));
    old.dispose();
    void warm(mesh, ctx, () => mesh.material === mine).then(() => { ready = mesh.material === mine; });
  };
  restyle(ctx.style);
  return {
    restyle,
    update(time, thunder, rain, up) {
      const u = ctx.style.uniforms as Partial<Record<string, { value: any }>>;
      if (alone) u.uFlash?.value.set(0, 0, 0);
      // Over Shayol Ghul hangs a storm of its own.
      const other = alone ? 0 : u.uStorm?.value ?? 0, below = fromBelow(up), seen = below * (1 - other), { n, light, sort, miles, way } = strike(time, thunder, rain);
      if (u.uStorm) u.uStorm.value = Math.max(other, below * Math.min(1, thunder * 1.3) * (DARK.dry + (DARK.rain - DARK.dry) * rain));
      if (!light || !seen || still?.matches) { mesh.visible = false; return; } // who asks for less motion sees none
      if (n !== last) { // it stays where it began, and as strong, though the eye flies on
        last = n; much = seen;
        const [x, y] = ctx.flight.pos;
        at[0] = x + miles * Math.cos(way); at[1] = y + miles * Math.sin(way);
        foot = Math.max(0, ctx.terrain.elevFt(at as XY));
      }
      (u.uFlash?.value as Vector3 | undefined)?.addScalar(0.24 * light * much * (1 - 0.6 * ease(NEAR, FAR, miles)) * (sort === 'within' ? 0.7 : 1));
      mesh.visible = ready && sort !== 'within';
      if (!mesh.visible) return;
      const { shape, path, off } = shapes[Math.floor(dice(n, 17) * shapes.length)], a = shape.attributes.position, to = a.array as Float32Array, high = ctx.space.exaggeration;
      for (let i = 0; i < to.length; i++) to[i] = path[i] + off[i] * light * much * WIDE * miles * (1 + 0.5 * rain); // rain greys it
      a.needsUpdate = true;
      mesh.geometry = shape;
      const down = sort === 'down', k = (down ? CLOUDS + 200 : CLOUDS * (1.2 + dice(n, 18))) / MILE;
      ctx.space.toScene(at as XY, down ? foot - 100 : foot + CLOUDS, mesh.position);
      mesh.rotation.set(0, way + 1.2, down ? 0 : Math.PI / 2 - 0.15, 'YXZ');
      mesh.scale.set(k, k * high, k);
    },
    dispose() { mesh.removeFromParent(); mesh.material.dispose(); for (const { shape } of shapes) shape.dispose(); },
  };
}
