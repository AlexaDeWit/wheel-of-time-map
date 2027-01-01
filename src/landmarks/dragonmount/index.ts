// Dragonmount: one jagged, broken-topped fang on a rolling plain, always trailing a thread of smoke.
// From the books: black rock with a white cap, trees that give out less than halfway up, and clouds that
// wreathe it less than halfway to the peak. The rent in its side comes from a readers' encyclopaedia.
// The books give no height. 30,000 ft is our choice. So is turning the rent towards Tar Valon, and so is the
// glow in the crater and the woods' patchy edge. The rock is black in the books: a
// style dyes it to its own palette, as Woven does in plum. The style draws the smoke from "smoke-vent".
import { Group, Mesh } from 'three/webgpu';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import { bank, billowRing, drum, footFt, noise, patch, ridges, riding, smokeVent, smooth, type Ground, type PlacedLandmark } from '../kit';

const SUMMIT_FT = 30_000, REACH = 14 * MILE;
const VENT = { x: 0.12 * MILE, z: 0, radius: 1_800 };
const TO_TAR_VALON = [Math.cos(0.36), -Math.sin(0.36)]; // east-north-east

function shapeFt(x: number, z: number, foot: number): number {
  const X = x / MILE, Z = z / MILE, far = smooth(0.5, 4, Math.hypot(X, Z));
  // Bend the plan a little, so that it is no perfect cone.
  const r = Math.hypot(X + 1.4 * (noise(X * 0.35 + 7, Z * 0.35) - 0.5) * far, Z + 1.4 * (noise(X * 0.35, Z * 0.35 + 40) - 0.5) * far);
  const cone = 1.28 * Math.max(0, 1 - r / 14) ** 2.7;
  let h = cone + (ridges(X * 0.45, Z * 0.45, 5) - 0.6) * 0.34 * smooth(0.02, 0.4, cone);
  // The broken summit: a jagged rim, highest on the side away from the rent, so that it reads as a fang.
  h = Math.min(h, 0.84 + 0.24 * (noise(X * 2.4, Z * 2.4) - 0.3) - 0.11 * Math.max(-1, Math.min(1, X * TO_TAR_VALON[0] + Z * TO_TAR_VALON[1])));
  h -= 0.13 * smooth(0.42, 0.12, Math.hypot(X - VENT.x / MILE, Z));                          // the crater
  const along = X * TO_TAR_VALON[0] + Z * TO_TAR_VALON[1], across = X * TO_TAR_VALON[1] - Z * TO_TAR_VALON[0];
  const width = 0.28 + 0.1 * along + 0.12 * (noise(along * 2, 5) - 0.5);
  h -= 0.27 * Math.exp(-((across / width) ** 2)) * smooth(-0.15, 0.6, along) * (1 - smooth(1, 3.4, along)); // the rent
  return foot + (SUMMIT_FT - foot) * h;
}

const dragonmount: PlacedLandmark = {
  id: 'dragonmount', placeId: 'dragonmount', sizeFt: 2 * REACH, isGround: true,
  build(level, style, rich = false) {
    const [rings, segments] = ([rich ? [120, 220] : [56, 112], [34, 72], [16, 36]] as const)[level];
    const ventFt = (g: Ground) => Math.max(shapeFt(VENT.x, VENT.z, footFt(g, REACH)), g.at(VENT.x, VENT.z)) + 100;
    let foot = 0;
    const mountain = patch(style, {
      rings, segments,
      point(ring, turn) {
        const r = REACH * (ring / rings) ** 1.7, a = turn * 2 * Math.PI;
        return [r * Math.sin(a), -r * Math.cos(a)];
      },
      height(x, z, ground, ring) {
        if (ring === 0) foot = footFt(ground, REACH);
        const land = ground.at(x, z), full = shapeFt(x, z, foot);
        // The lowest slopes sink by an uneven amount, so the mountain meets the fields in spurs and not in a circle.
        const h = full - 1_400 * noise((x / MILE) * 0.55 + 9, (z / MILE) * 0.55 + 60) * (1 - smooth(500, 4_000, full - foot));
        return ring < rings && h > land + 40 ? h : land - 200; // under the terrain wherever that is higher
      },
      layers: [Biome.Grassland, Biome.Hills, Biome.Rock, Biome.Snow],
      cover(x, z, h, slope) {
        const wild = noise((x / MILE) * 0.5, (z / MILE) * 0.5) - 0.5, rise = h - foot;
        const woods = smooth(0.38, 0.5, noise((x / MILE) * 0.7 + 30, (z / MILE) * 0.7));
        if (Math.hypot(x - VENT.x, z) < VENT.radius * 1.25) return { layer: 2 };
        const snow = smooth(20_000, 21_500, h + 5_000 * wild - 1_200 * slope), rock = smooth(8_000, 10_500, h + 3_000 * wild);
        return { layer: smooth(700, 2_600, rise + 1_500 * wild) + rock + snow, trees: 0.9 * woods * smooth(300, 2_000, rise) * (1 - rock) };
      },
    });
    const glow = new Mesh(drum(VENT.radius * 0.55, VENT.radius * 0.45, 30, 14).deleteAttribute('uv'), style.material('glow'));
    glow.position.set(VENT.x, 0, VENT.z);
    // An upper row tucked against the rock, and lower, smaller billows in front of it.
    const wreath = bank(style, [...billowRing(24, 5.2, 11_200, 0.95, 2, 0.15), ...billowRing(26, 6.1, 11_200, 0.9, 3, -0.4)], 0.002);
    return new Group().add(mountain, wreath, riding(glow, ventFt), smokeVent(VENT.x, VENT.z, VENT.radius, ventFt));
  },
};
export default dragonmount;
