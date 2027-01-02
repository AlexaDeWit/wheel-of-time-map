// Seas, lakes and rivers. What styleWater() is given: s.shore in miles, 0 at the shore and negative
// outwards; `flow` is 0 on still water, and 1 plus the miles downstream from the source on a river.
import { Color } from 'three/webgpu';
import { abs, clamp, int, max, min, select, smoothstep, vec3, vec4 } from 'three/tsl';
import { Biome, type Layer, type StylePack } from '../../contracts';
import { layGround } from '../../core/ground';
import { surface } from '../../core/shader';
import { Lakes } from './lakes';
import { Ribbons, type RibbonLook } from './ribbons';
import { Sea } from './sea';
import { RiverSurface } from './surface';

const riverLook = (style: StylePack): RibbonLook => {
  const river = new Color(style.biomeColor[Biome.Lake]);
  return {
    faint: [0, 1, 1, 0.9, 0.7, 0.5],
    reach: [0, 60_000, 9_000, 4_500, 1_500, 320],
    shade({ at, miles, across, half, along, left }) {
      const shore = min(0, abs(across).sub(half)).toVar();
      const s = surface(at, miles, { shore, biomeA: int(Biome.Lake), baseColor: vec3(river.r, river.g, river.b) });
      const c = style.shade.water(s, clamp(half.mul(60), 2, 60).mul(clamp(shore.negate().div(half).mul(2), 0, 1)), along.add(1));
      // Melts into the water it joins, and in from nothing at its source. In the sea it runs out as a long tongue of current:
      // the sea lies under it there (terrain/channels.ts), and takes over from the banks inwards.
      const tongue = left.negate().mul(2).sub(across.div(half).pow(2)), join = left.div(max(half.mul(2), 0.001));
      return vec4(c.rgb, c.a.mul(smoothstep(0, 1, select(left.lessThan(0), tongue, join))).mul(smoothstep(0, 1, along.div(max(half.mul(6), 0.05)))));
    },
  };
};

let parts: { update(f: Parameters<Layer['update']>[0]): void; restyle(s: StylePack): void; dispose(): void }[] = [];
let lift: (() => void) | undefined;
const water: Layer = {
  name: 'water',
  init(ctx) {
    const rivers = new Ribbons(ctx, ['river'], riverLook, 2);
    const lakes = new Lakes(ctx);
    parts = [new Sea(ctx), { update: ({ dt }) => lakes.update(dt), restyle: (style) => lakes.restyle(style), dispose: () => lakes.dispose() }, rivers];
    const surface = new RiverSurface(rivers.courses, ctx.world.meta.xMax - ctx.world.meta.xMin);
    lift = layGround((p) => surface.feetAt(p) ?? lakes.feetAt(p));
  },
  update(f) { for (const p of parts) p.update(f); },
  restyle(style) { for (const p of parts) p.restyle(style); },
  dispose() { for (const p of parts) p.dispose(); parts = []; lift?.(); },
};
export default water;
