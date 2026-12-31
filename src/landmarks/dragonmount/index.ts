// Dragonmount: one jagged, broken-topped fang on a rolling plain, always trailing a thread of smoke.
// From the books: black rock with a white cap, trees that give out less than halfway up, and clouds that
// wreathe it less than halfway to the peak. The rent in its side comes from a readers' encyclopaedia.
// The books give no height. 30,000 ft is our choice. So is turning the rent towards Tar Valon, and so is the
// glow in the crater. The style draws the smoke from "smoke-vent".
import { Group, Mesh } from 'three';
import { Biome, FEET_PER_MILE as MILE } from '../../contracts';
import { drum, footFt, noise, patch, ridges, riding, sheet, smokeVent, smooth, type Ground, type PlacedLandmark } from '../kit';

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
        const land = ground.at(x, z), h = shapeFt(x, z, foot);
        return ring < rings && h > land + 40 ? h : land - 200; // under the terrain wherever that is higher
      },
      cover(x, z, h, slope) {
        const wild = noise((x / MILE) * 1.3, (z / MILE) * 1.3) - 0.5;
        if (Math.hypot(x - VENT.x, z) < VENT.radius * 1.25) return { a: Biome.BlastedLands };
        const snow = smooth(19_000, 21_000, h + 6_000 * wild - 2_400 * slope);
        if (snow > 0) return { a: Biome.BlastedLands, b: Biome.Snow, mix: snow };
        const rock = smooth(8_500, 12_000, h + 4_000 * wild + 1_500 * slope);
        return { a: Biome.Conifer, b: Biome.BlastedLands, mix: rock, trees: 0.8 * (1 - rock) };
      },
    });
    const glow = new Mesh(drum(VENT.radius * 0.55, VENT.radius * 0.45, 30, 14).deleteAttribute('uv'), style.material('glow'));
    glow.position.set(VENT.x, 0, VENT.z);
    const wreath = sheet(style, {
      radiusFt: 8 * MILE, height: () => 13_000, a: Biome.Ice, b: Biome.Snow, cover: 0.62, bands: false, speed: 0.004,
    });
    return new Group().add(mountain, wreath, riding(glow, ventFt), smokeVent(VENT.x, VENT.z, VENT.radius, ventFt));
  },
};
export default dragonmount;
