// Roads and long walls, laid over the ground. They go through shade.terrain() with the pack's road colour,
// so they share the ground's light and texture.
import { Color } from 'three/webgpu';
import { exp2, float, floor, fract, int, length, log2, smoothstep, vec3, vec4 } from 'three/tsl';
import { Biome, type Layer, type StylePack } from '../../contracts';
import { layGround } from '../../core/ground';
import { sceneUniforms, surface } from '../../core/shader';
import { Course } from '../water/course';
import { Ribbons, type RibbonLook } from '../water/ribbons';
import { Bridges } from './bridges';
import { crossings } from './crossings';

const look = (style: StylePack): RibbonLook => {
  const { roads } = style, colour = new Color(roads.color), [dash, gap] = roads.dash ?? [0, 0];
  return {
    minPixels: [0, 1.8, 1.5, 1.2, 1, 0.9].map((k) => k * roads.minPixels),
    reach: [0, 4_000, 1_700, 900, 420, 200], // sooner gone than rivers, which shape the land
    shade({ at, miles, normal, along, halfPx, pixel, mile }) {
      const { uExaggeration } = sceneUniforms, slope = float(1).sub(normal.y.div(length(normal.mul(vec3(1, uExaggeration, 1)))).mul(uExaggeration));
      const c = style.shade.terrain(surface(at, miles, { normal, slope, shore: float(100), biomeA: int(Biome.Beach), baseColor: vec3(colour.r, colour.g, colour.b) }));
      if (!gap) return c;
      // Dashes keep their size on screen to within a factor of two, and give way to the plain road up close.
      const perMile = mile.div(pixel), period = exp2(floor(log2(float(dash + gap).div(perMile)))).toVar(), t = fract(along.div(period)).toVar(), on = dash / (dash + gap), soft = float(0.7).div(period.mul(perMile)).toVar();
      const off = smoothstep(float(on).sub(soft), soft.add(on), t).mul(float(1).sub(smoothstep(float(1).sub(soft), 1, t)));
      return vec4(c.rgb, c.a.mul(float(1).sub(off.mul(float(1).sub(smoothstep(2, 5, halfPx.div(pixel)))))));
    },
  };
};

let ribbons: Ribbons | undefined, bridges: Bridges | undefined, lift: (() => void) | undefined;
const roads: Layer = {
  name: 'roads',
  init(ctx) {
    ribbons = new Ribbons(ctx, ['road', 'wall'], look, 3);
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    const rivers = ctx.world.lines.filter((l) => l.type === 'river' && l.points.length > 1).map((l) => new Course(l, lap, ctx.terrain));
    const met = crossings(ribbons.courses.filter((c) => c.type === 'road'), rivers, lap);
    for (const { road, along, span } of met) road.gaps.push([along - span / 2, along + span / 2]);
    const laid = (bridges = new Bridges(ctx, met));
    lift = layGround((p) => laid.deckFt(p));
  },
  update(f) { ribbons?.update(f); bridges?.update(f.dt); },
  restyle(style) { ribbons?.restyle(style); bridges?.restyle(style); },
  dispose() { ribbons?.dispose(); bridges?.dispose(); lift?.(); ribbons = bridges = undefined; },
};
export default roads;
