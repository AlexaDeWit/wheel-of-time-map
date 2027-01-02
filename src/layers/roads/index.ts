// Roads and long walls. Near by, a road is part of the ground, whose shader draws it: see core/waypaint.ts. Further off,
// where that would be too thin to see, it is a line over the ground that goes through shade.terrain() with the pack's
// road colour, so the two look alike and one comes in over the other.
import { Color } from 'three/webgpu';
import { exp2, float, floor, fract, int, length, log2, smoothstep, vec3, vec4 } from 'three/tsl';
import { Biome, type Layer, type StylePack } from '../../contracts';
import { layGround } from '../../core/ground';
import { sceneUniforms, surface } from '../../core/shader';
import { laySolids } from '../../core/solids';
import { layWays } from '../../core/ways';
import { Course } from '../water/course';
import { Ribbons, type RibbonLook } from '../water/ribbons';
import { Bridges } from './bridges';
import { Causeways } from './causeways';
import { Ferries } from './ferries';
import { kitBridges } from './kit-bridges';
import { banksOf, toldOf } from './landings';
import { crossings } from './crossings';
import { WIDEST } from './span';
import { inside, planned, sheetsOf } from './sheets';

const look = (style: StylePack): RibbonLook => {
  const { roads } = style, colour = new Color(roads.color), [dash, gap] = roads.dash ?? [0, 0];
  return {
    faint: [0, 0.9, 0.8, 0.7, 0.55, 0.45],
    reach: [0, 4_000, 1_700, 900, 420, 200], // sooner gone than rivers, which shape the land
    from: { type: 'road', miles: [1.3, 1.8] }, // the ground's own gives out after that: see GONE in core/ways.ts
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

let ribbons: Ribbons | undefined, bridges: Bridges | undefined, ferries: Ferries | undefined, causeways: Causeways | undefined, lift: (() => void)[] = [];
const roads: Layer = {
  name: 'roads',
  init(ctx) {
    ribbons = new Ribbons(ctx, ['road', 'wall'], look, 3);
    const lap = ctx.world.meta.xMax - ctx.world.meta.xMin;
    const rivers = ctx.world.lines.filter((l) => l.type === 'river' && l.points.length > 1).map((l) => new Course(l, lap, ctx.terrain));
    const ways = ribbons.courses.filter((c) => c.type === 'road'), met = crossings(ways, rivers, lap), towns = planned(ctx.world);
    for (const c of met) c.road.gaps.push(c.span > WIDEST || toldOf(c) ? banksOf(c, lap) : [c.along - c.span / 2, c.along + c.span / 2]);
    const kits = kitBridges(ctx, met);
    for (const c of ways) c.cuts.push(...inside(c, towns, lap), ...kits.over(c));
    const laid = (bridges = new Bridges(ctx, met.filter((c) => !kits.carries(c))));
    ferries = new Ferries(ctx, met);
    const dams = (causeways = new Causeways(ctx, ways));
    lift = [layGround((p, eyeFt) => laid.deckFt(p, eyeFt)), layGround(kits.deckFt), layGround(dams.deckFt), laySolids(laid.solids), laySolids(ferries.solids), laySolids(dams.solids), ...[...sheetsOf(ways), ...dams.sheets].map(layWays)];
  },
  update(f) { ribbons?.update(f); bridges?.update(f.dt); ferries?.update(f.dt); causeways?.update(f.dt); },
  restyle(style) { ribbons?.restyle(style); bridges?.restyle(style); ferries?.restyle(style); causeways?.restyle(style); },
  dispose() { ribbons?.dispose(); bridges?.dispose(); ferries?.dispose(); causeways?.dispose(); for (const off of lift) off(); lift = []; ribbons = bridges = ferries = causeways = undefined; },
};
export default roads;
