// Roads and long walls, laid over the ground. They go through styleTerrain() with the pack's road colour,
// so they share the ground's light and texture.
import { Color, Vector2 } from 'three';
import { Biome, type Layer, type StylePack } from '../../contracts';
import { layGround } from '../../core/ground';
import { Course } from '../water/course';
import { Ribbons } from '../water/ribbons';
import { Bridges } from './bridges';
import { crossings } from './crossings';

const look = ({ roads }: StylePack) => ({
  chunk: 'terrain' as const,
  uniforms: { uRoad: { value: new Color(roads.color) }, uDash: { value: new Vector2(...(roads.dash ?? [0, 0])) } },
  minPixels: [0, 1.8, 1.5, 1.2, 1, 0.9].map((k) => k * roads.minPixels),
  reach: [0, 4_000, 1_700, 900, 420, 200], // sooner gone than rivers, which shape the land
  head: 'uniform vec3 uRoad; uniform vec2 uDash;',
  shade: /* glsl */ `
    s.shore = 100.0; s.slope = 1.0 - 1.0 / length(vNormal / vec3(uExaggeration, 1.0, uExaggeration));
    s.biomeA = ${Biome.Beach}; s.biomeB = ${Biome.Beach}; s.baseColor = uRoad;
    c = styleTerrain(s);
    if (uDash.y > 0.0) {
      // Dashes keep their size on screen to within a factor of two, and give way to the plain road up close.
      float mile = projectionMatrix[1][1] * uView.y * 0.5 / s.viewMiles / uPixel;
      float period = exp2(floor(log2((uDash.x + uDash.y) / mile))), at = fract(vAlong / period), on = uDash.x / (uDash.x + uDash.y);
      float soft = 0.7 / (period * mile);
      float gap = smoothstep(on - soft, on + soft, at) * (1.0 - smoothstep(1.0 - soft, 1.0, at));
      alpha *= 1.0 - gap * (1.0 - smoothstep(2.0, 5.0, vEdge.y / uPixel));
    }`,
});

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
