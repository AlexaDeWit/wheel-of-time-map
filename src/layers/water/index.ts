// Seas, lakes and rivers. What styleWater() is given: s.shore in miles, 0 at the shore and negative
// outwards; `flow` is 0 on still water, and 1 plus the miles downstream from the source on a river.
import { Color } from 'three';
import { Biome, type Layer, type StylePack } from '../../contracts';
import { layGround } from '../../core/ground';
import { Lakes } from './lakes';
import { Ribbons } from './ribbons';
import { Sea } from './sea';
import { RiverSurface } from './surface';

const riverLook = (style: StylePack) => ({
  chunk: 'water' as const,
  uniforms: { uRiver: { value: new Color(style.biomeColor[Biome.Lake]) } },
  minPixels: [0, 5, 3.6, 2.6, 1.8, 1.3],
  reach: [0, 60_000, 9_000, 4_500, 1_500, 320],
  head: 'uniform vec3 uRiver;',
  shade: /* glsl */ `
    s.normal = vec3(0.0, 1.0, 0.0);
    s.biomeA = ${Biome.Lake}; s.biomeB = ${Biome.Lake}; s.baseColor = uRiver;
    c = styleWater(s, clamp(vHalf * 60.0, 2.0, 60.0) * clamp(-s.shore / vHalf * 2.0, 0.0, 1.0), 1.0 + vAlong);
    alpha *= smoothstep(0.0, 1.0, vLeft / max(vHalf * 2.0, 0.001)); // melts into the water it joins
    alpha *= smoothstep(0.0, 1.0, vAlong / max(vHalf * 6.0, 0.05));`,
});

let parts: { update(f: Parameters<Layer['update']>[0]): void; restyle(s: StylePack): void; dispose(): void }[] = [];
let lift: (() => void) | undefined;
const water: Layer = {
  name: 'water',
  init(ctx) {
    const rivers = new Ribbons(ctx, ['river'], riverLook, 2);
    parts = [new Sea(ctx), new Lakes(ctx), rivers];
    const surface = new RiverSurface(rivers.courses, ctx.world.meta.xMax - ctx.world.meta.xMin);
    lift = layGround((p) => surface.feetAt(p));
  },
  update(f) { for (const p of parts) p.update(f); },
  restyle(style) { for (const p of parts) p.restyle(style); },
  dispose() { for (const p of parts) p.dispose(); parts = []; lift?.(); },
};
export default water;
