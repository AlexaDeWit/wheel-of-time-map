// The storm that hangs over Shayol Ghul until the last day: how much of its gloom is over the camera, and its lightning, which the style's sky and light show.
//
// From the books: gray clouds that roil like a sea turned over, a twilight that never ends, and blue and red flashes of
// lightning that strikes upward, from the mountain and the valley into the clouds (LoC prologue, ToM and AMoL).
// Ours: how far the gloom reaches, how often lightning strikes and its shapes. It comes seconds apart and dies away softly, so that it never flickers.
import { BufferAttribute, BufferGeometry, Color, Mesh, type Material } from 'three/webgpu';
import { FEET_PER_MILE as MILE, type Ctx, type Frame, type StylePack, type XY } from '../../contracts';
import { standingFt } from '../../core/ground';
import { warm } from '../../core/shader';
import { stateOf } from '../../story/changes';
import { story } from '../../story/date';

/** Light burns the clouds away on the last day (AMoL 48). */
const OVER = new Set(['beam', 'clear']), CALMING = 2.5; // seconds

const EVERY = 6.5, LAST = 0.7;      // seconds between strikes, and how long one shows
const CLOUD_FT = 23_000, WIDE = 280; // feet above the sea where a strike ends, in the lid of cloud, and its width at the foot in feet
const SHAPES = 3;

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Even hash of two whole numbers, 0 to 1. */
export const dice = (i: number, k: number) => { let h = Math.imul(i + 7, 374761393) ^ Math.imul(k + 101, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** How much of the storm is over a place this many miles from the mountain and this many up. */
export const gloomAt = (miles: number, up: number) => (1 - ease(9, 55, miles)) * (1 - ease(7, 24, up));
/** The strike at a time: its number, how tall it stands and how brightly it shines, 0 to 1. */
export function strikeAt(time: number): { n: number; tall: number; light: number } {
  const n = Math.floor(time / EVERY), t = time - (n + 0.6 * dice(n, 1)) * EVERY;
  if (t < 0 || t > LAST) return { n, tall: 0, light: 0 };
  return { n, tall: ease(0, 0.09, t), light: ease(0, 0.09, t) * (1 - ease(0.12, LAST, t)) ** 1.5 };
}

/** One strike, a jagged tree with its foot on 0 and its top at 1. Two blades cross, so it shows from any side. `path` and `off` are the
 *  middle of each blade and the way out to its edge, so that a strike can thin to nothing where it stands. */
export interface Bolt { shape: BufferGeometry; path: Float32Array; off: Float32Array }
export function bolt(seed: number): Bolt {
  const path: number[] = [], off: number[] = [];
  const run = (x: number, y: number, z: number, top: number, lean: number, wide: number, k: number, depth: number) => {
    const n = Math.max(3, Math.round((top - y) * 16));
    for (let i = 0; i < n; i++) {
      const u = i / n, r = (j: number) => dice(k * 40 + i, seed * 9 + j) - 0.5, h = (top - y) / n;
      const nx = x + (lean + r(1) * 1.5) * h * 0.55, nz = z + r(2) * h * 0.8, ny = y + h, w0 = wide * (1 - 0.8 * u), w1 = wide * (1 - 0.8 * (u + 1 / n));
      for (const [ax, az] of [[1, 0], [0, 1]]) {
        const corner = (k: number) => { const top = k > 1, w = (top ? w1 : w0) * (k === 1 || k === 2 ? 1 : -1); path.push(...(top ? [nx, ny, nz] : [x, y, z])); off.push(ax * w, 0, az * w); };
        [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0].forEach(corner);
      }
      [x, y, z] = [nx, ny, nz];
      if (depth < 2 && i > 1 && dice(k * 40 + i, seed * 9 + 3) > 0.68) run(x, y, z, Math.min(1, y + 0.16 + 0.2 * dice(i, seed)), lean + (r(4) > 0 ? 1.3 : -1.3), wide * (1 - u) * 0.55, k * 3 + i + 1, depth + 1);
    }
  };
  run(0, 0, 0, 1, 0.3, WIDE / 2 / CLOUD_FT, 1, 0);
  const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(path.map((v, i) => v + off[i])), 3));
  g.computeVertexNormals();
  return { shape: g, path: new Float32Array(path), off: new Float32Array(off) };
}

export interface Storm { update(f: Frame): void; restyle(style: StylePack): void; dispose(): void }
/** Null where the world has no Shayol Ghul. */
export function makeStorm(ctx: Ctx): Storm | null {
  const at = ctx.world.places.find((p) => (p.landmark ?? p.id) === 'shayol-ghul')?.pos as XY | undefined;
  if (!at) return null;
  const lap = ctx.world.meta.xMax - ctx.world.meta.xMin, shapes = Array.from({ length: SHAPES }, (_, i) => bolt(i)), mesh = new Mesh<BufferGeometry, Material>(shapes[0].shape), flash = new Color(), made = new Color();
  let dyes: { material: Material; light: Color }[] = [], ready = false, last = -1, foot = 0, now = shapes[0], calmed = -1;
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const where: [number, number] = [0, 0];
  mesh.frustumCulled = false;
  mesh.visible = false;
  function restyle(style: StylePack) {
    ready = false;
    dyes = [style.blight.blue, style.blight.red].map((d) => ({ material: style.material('glow', { tint: d }), light: made.set(d).clone() }));
    const mine = dyes;
    for (const d of dyes) { const m = new Mesh(shapes[0].shape, d.material); m.frustumCulled = false; m.visible = false; ctx.scene.add(m); void warm(m, ctx, () => dyes === mine).then(() => { m.removeFromParent(); if (d === mine[1] && dyes === mine) ready = true; }); }
  }
  restyle(ctx.style);
  ctx.scene.add(mesh);
  return {
    restyle,
    update({ dt, time }) {
      const calm = OVER.has(stateOf('shayol-sky', story.now)) ? 1 : 0;
      calmed = calmed < 0 ? calm : calmed + Math.max(-dt / CALMING, Math.min(dt / CALMING, calm - calmed));
      const [px, py] = ctx.flight.pos, dx = at[0] - px, away = Math.hypot(dx - Math.round(dx / lap) * lap, at[1] - py), up = ctx.camera.position.y - ctx.terrain.elevFt([px, py]) / MILE;
      const u = ctx.style.uniforms as Partial<Record<string, { value: any }>>, gloom = gloomAt(away, up) * (1 - calmed), { n, tall, light } = strikeAt(time);
      if (u.uStorm) u.uStorm.value = gloom;
      const dye = dyes[dice(n, 2) > 0.4 ? 0 : 1];
      flash.copy(dye.light).multiplyScalar(still?.matches ? 0 : 0.3 * light * gloom); // for those who ask for less motion only the bolt shows, not the flash
      u.uFlash?.value.set(flash.r, flash.g, flash.b);
      // Seen from as far as the mountain is, but not from so high that the land is a map.
      mesh.visible = ready && !calmed && light > 0 && away < 150 && up < 30;
      if (!mesh.visible) return;
      if (n !== last) { // from the slopes, or anywhere along the valley to the east
        const valley = dice(n, 3) > 0.3, a = dice(n, 4) * Math.PI * 2, r = 2.4 + 2.2 * dice(n, 5);
        where[0] = at[0] + (valley ? 4.5 + 8 * dice(n, 4) : r * Math.cos(a)); where[1] = at[1] + (valley ? (dice(n, 5) - 0.5) * 3 : r * Math.sin(a));
        now = shapes[Math.floor(dice(n, 6) * SHAPES)];
        mesh.geometry = now.shape;
        foot = standingFt(ctx.terrain, where) - 300; last = n;
      }
      mesh.material = dye.material;
      mesh.rotation.y = dice(n, 7) * 6;
      ctx.space.toScene(where, foot, mesh.position);
      const k = Math.max(4_000, CLOUD_FT - foot) / MILE, a = now.shape.attributes.position, to = a.array as Float32Array, wide = (light * CLOUD_FT) / MILE / k;
      for (let i = 0; i < to.length; i++) to[i] = now.path[i] + now.off[i] * wide;
      a.needsUpdate = true;
      mesh.scale.set(k, k * tall * ctx.space.exaggeration, k);
    },
    dispose() { mesh.removeFromParent(); for (const { shape } of shapes) shape.dispose(); dyes = []; const u = ctx.style.uniforms as Partial<Record<string, { value: any }>>; if (u.uStorm) u.uStorm.value = 0; u.uFlash?.value.set(0, 0, 0); },
  };
}
