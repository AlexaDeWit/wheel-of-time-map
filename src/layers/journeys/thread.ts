// The road as one bright thread laid over the land. Its color comes from the style, like everything else's.
import { Color } from 'three/webgpu';
import { abs, clamp, mix, renderGroup, smoothstep, uniform, vec3, vec4 } from 'three/tsl';
import type { Ctx, Line, StylePack, XY } from '../../contracts';
import { ease } from '../../flight/view';
import { Ribbons, type RibbonLook } from '../water/ribbons';

const WIDE = 5; // CSS pixels, edges included

export class Thread {
  private readonly ribbons: Ribbons;
  private readonly shown = uniform(0).setGroup(renderGroup);
  private gone = false;

  constructor(ctx: Ctx, ways: readonly (readonly XY[])[]) {
    const look = (style: StylePack): RibbonLook => {
      const color = (name: string) => { const c = new Color(style.css[name]); return vec3(c.r, c.g, c.b); };
      const core = color('--ui-accent'), edge = color('--label-halo');
      return {
        thread: WIDE, faint: Array(6).fill(1), reach: Array(6).fill(40_000),
        shade: ({ across, half }) => vec4(mix(core, edge, smoothstep(0.45, 0.7, clamp(abs(across).div(half), 0, 1))), this.shown),
      };
    };
    const lines = ways.map((w, i): Line => ({ id: `journey-${i}`, name: '', type: 'road', importance: 1, confidence: 'low', points: w.map((p) => [p[0], p[1], 0, 0.004]) }));
    // The same context with other lines in it. It stays live: the style and the quality are still the map's own.
    const own = Object.create(ctx, { world: { value: { ...ctx.world, lines } } }) as Ctx;
    this.ribbons = new Ribbons(own, ['road'], look, 4);
  }
  restyle(style: StylePack) { this.ribbons.restyle(style); }
  update(f: { dt: number; time: number; altitudeMiles: number }) {
    this.shown.value += ((this.gone ? 0 : 1) - this.shown.value) * ease(f.dt, 0.25);
    this.ribbons.update(f);
  }
  /** Fades out. Dispose of it once `faded`. */
  leave() { this.gone = true; }
  get faded() { return this.gone && this.shown.value < 0.02; }
  dispose() { this.ribbons.dispose(); }
}
