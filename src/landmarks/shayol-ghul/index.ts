// Shayol Ghul: black slopes over Thakan'dar, a valley that is always full of fog.
// From the books: the slopes, the sea of fog against black cliffs, the forges glowing red beneath it, vents
// that give off steam and smoke, and roiling grey clouds round the peak. The striped red, yellow and black
// sky is seen only from inside the Pit of Doom, so it isn't here. Ours: the height (none is given), a cloud
// lid low enough for the peak to show, which the books say is hidden, the shape of the cliffs that ring the valley, and every measurement.
import { Group } from 'three/webgpu';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import { at, bank, billowRing, block, footFt, Kit, noise, patch, ridges, riding, smokeVent, smooth, type Ground, type PlacedLandmark } from '../kit';

const SUMMIT_FT = 26_000, REACH = 18 * MILE;
/** The forge fires at the edge of the fog, and a steaming vent higher up. */
const FORGES = [[0.1, 5.6], [-1.3, 5.3], [1.6, 5.2]], VENT = [1.1 * MILE, 1.9 * MILE] as const;

function shapeFt(x: number, z: number, foot: number): number {
  const X = x / MILE, Z = z / MILE, r = Math.hypot(X, Z * (Z > 0 ? 0.92 : 1.1));
  const cone = Math.max(0, 1 - r / 9) ** 1.9;
  const peak = cone + (ridges(X * 0.6 + 3, Z * 0.6, 5) - 0.6) * 0.3 * smooth(0, 0.35, cone) * (1 - 0.6 * smooth(0.7, 1, cone));
  // Crags round the valley, open to the south where the way in runs.
  const gap = smooth(0.12, 0.3, Math.abs(Math.atan2(X, Z)));
  const crags = 0.3 * Math.exp(-(((r - 14) / 1.7) ** 2)) * (0.25 + ridges(X * 0.5, Z * 0.5 + 20, 5)) * gap;
  return foot - 300 + (SUMMIT_FT - foot + 300) * Math.max(peak, crags);
}

const shayolGhul: PlacedLandmark = {
  id: 'shayol-ghul', placeId: 'shayol-ghul', sizeFt: 2 * REACH, isGround: true,
  *build(level, style, rich = false) {
    const [rings, segments] = ([rich ? [120, 200] : [60, 110], [36, 72], [18, 36]] as const)[level];
    const onSlope = (x: number, z: number) => (g: Ground) => Math.max(shapeFt(x, z, footFt(g, REACH)), g.at(x, z));
    let foot = 0;
    const out = new Group().add(
      yield* patch(style, {
        rings, segments,
        point(ring, turn) {
          const r = REACH * (ring / rings) ** 1.35, a = turn * 2 * Math.PI;
          return [r * Math.sin(a), -r * Math.cos(a)];
        },
        height(x, z, ground, ring) {
          if (ring === 0) foot = footFt(ground, REACH);
          const land = ground.at(x, z), h = shapeFt(x, z, foot);
          return ring < rings && h > land + 40 ? h : land - 200;
        },
        cover(x, z, _h, slope) {
          const pale = smooth(0.55, 0.75, noise((x / MILE) * 0.9, (z / MILE) * 3)) * smooth(0.9, 0.3, slope);
          return { a: Biome.BlastedLands, b: Biome.Rock, mix: 0.35 * pale };
        },
      }),
      yield* patch(style, { // the fog of Thakan'dar, a sea of swells lapping round the foot
        doubleSided: true,
        rings: level === 0 ? 24 : 12, segments: level === 0 ? 72 : 36,
        point(ring, turn) {
          const r = 14 * MILE * (ring / (level === 0 ? 24 : 12)), a = turn * 2 * Math.PI;
          return [r * Math.sin(a), -r * Math.cos(a)];
        },
        height(x, z, ground, ring) {
          if (ring === 0) foot = footFt(ground, REACH);
          if (ring >= (level === 0 ? 23 : 11)) return Math.min(foot, ground.at(x, z)) - 400; // spills down over the rim
          return foot + 700 + 800 * noise((x / MILE) * 0.45 + 50, (z / MILE) * 0.45 + 50);
        },
        cover: () => ({ a: Biome.Ice }),
      }),
      bank(style, [...billowRing(24, 3.4, 17_000, 1.3, 2, 0.5), ...billowRing(34, 5, 17_000, 1.5, 3), ...billowRing(42, 7, 17_000, 1.7, 4, -0.4)], 0.006),
    );
    if (level < 2) {
      const kit = new Kit();
      for (const [x, z] of FORGES) kit.add('glow', block(700, 380, 420, 0.6), at(x * MILE, 0, z * MILE));
      out.add(riding(yield* kit.build(style), (g) => footFt(g, REACH) + 1_150));
    }
    return out.add(smokeVent(...VENT, 700, onSlope(...VENT)));
  },
};
export default shayolGhul;
