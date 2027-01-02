// The valley of Malden, and the country east of it as far as the lake that the town drinks from. Feet from the middle of the town, x east
// and z south.
//
// From Crossroads of Twilight 8 and Knife of Dreams 26 and 29: a ridge with trees along its top, which drops rather steeply for two
// hundred paces to seven hundred of cleared ground, and then the tents; the town halfway to the next ridge, which has nothing on it
// taller than a bush, and a saddle with a mill-crowned stretch about a mile north of it; one more ridge with trees and a clearing, and
// another before the lake, five miles away, where most of the shore is low. The heights are ours.
import { Biome } from '../../contracts';
import { noise } from '../noise';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
type XZ = readonly [x: number, z: number];
/** The line of the aqueduct: over the town wall, across three ridges, and the lake. */
export const WALL: XZ = [600, -1030], MILLS: XZ = [9200, -5600], CLEARING: XZ = [17_500, -7000], LAST: XZ = [24_300, -7400], OUTLET: XZ = [28_860, -7600];
/** How high its roof lies over the middle of the town at each of them. It falls all the way from the lake. */
export const ROOF: readonly (readonly [XZ, number])[] = [[OUTLET, 124.6], [LAST, 123.6], [CLEARING, 120], [MILLS, 115], [WALL, 54]];
/** How high the roof is over the ground at most where the aqueduct runs along a ridge. */
export const LOW = 5.4;
/** The lake: its middle, half its length and width. */
export const LAKE = { x: 31_300, z: -7000, long: 3400, wide: 2500, level: 120 } as const;
/** How far from the town the tents begin and, on average, end. */
export const CAMP = { from: 1500, to: 6350 } as const;

/** Where the top of each ridge runs, going south. */
export const WEST = (z: number) => -9200 + 330 * Math.sin(z / 4300 + 1), EAST = (z: number) => MILLS[0] + 300 * Math.sin((z - MILLS[1]) / 4700), WOODED = (z: number) => CLEARING[0] + 380 * Math.sin((z - CLEARING[1]) / 5200), THIRD = (z: number) => LAST[0] + 420 * Math.sin((z - LAST[1]) / 5600);
/** One ridge: `d` feet east of its top, and over how many feet it falls to the west and the east. */
const ridge = (d: number, west: number, east: number) => (d < 0 ? 1 - ss(-d / west) : 1 - ss(d / east));
const along = (z: number, from: number, seed: number) => (1 + 0.16 * noise(z / 2600, seed, 91) * ss((Math.abs(z - from) - 500) / 1800)) * (1 - ss((Math.abs(z) - 13_000) / 7000));
const shoreOf = (x: number, z: number) => Math.hypot((x - LAKE.x) / LAKE.wide, (z - LAKE.z) / LAKE.long) * (1 + 0.1 * noise(x / 1700, z / 1700, 92) + 0.03 * noise(x / 500, z / 500, 93));
/** The shore of the lake at a heading, 0 east and a quarter turn south. */
export function shoreAt(a: number, at = 1): [x: number, z: number] {
  let lo = 0, hi = 2 * LAKE.long;
  while (hi - lo > 2) { const r = (lo + hi) / 2; if (shoreOf(LAKE.x + r * Math.cos(a), LAKE.z + r * Math.sin(a)) < at) lo = r; else hi = r; }
  return [LAKE.x + hi * Math.cos(a), LAKE.z + hi * Math.sin(a)];
}
/** Feet over the middle of the town. */
export function valleyFt(x: number, z: number): number {
  const swell = 5 * noise(x / 2700, z / 2700, 94) * ss((Math.hypot(x, z) - 1400) / 1600);
  // East of the last ridge the land is as high as the lake, and boggy.
  const floor = swell + 14 * ss((x - 9200) / 3000) + 12 * ss((x - 17_500) / 3000), up = ss((x - THIRD(z) + 1500) / 1500), flat = 121.6 + 0.9 * noise(x / 1500, z / 1500, 95);
  const saddle = 1 - 0.55 * (1 - ss((Math.abs(z - 300) - 250) / 1300));
  const ridges = 118 * ridge(x - WEST(z), 1900, 620) * along(z, -99_999, 96) + (ROOF[3][1] - LOW) * ridge(x - EAST(z), 720, 1700) * along(z, MILLS[1], 97) * saddle + (ROOF[2][1] - LOW - 14) * ridge(x - WOODED(z), 1500, 1900) * along(z, CLEARING[1], 98);
  const land = (floor + ridges) * (1 - up) + flat * up, q = shoreOf(x, z);
  return q < 1 ? LAKE.level - 24 * ss((1 - q) / 0.35) : land + (LAKE.level + 1.5 + Math.max(0, land - LAKE.level - 1.5) * ss((q - 1) / 0.5) - land) * (1 - ss((q - 1) / 0.6));
}
/** 1 where all of the land is this file's, 0 where none is. */
const MID = 11_000, own = (x: number, z: number) => 1 - ss((Math.hypot((x - MID) / 1.25, z) - 19_500) / 12_500);

const RIDGES = Array.from({ length: 15 }, (_, i) => (i - 7) * 1900).flatMap((z): [number, number, number][] => [[WEST(z) - 1750, z, 1900], [EAST(z) + 200, z, 1250], [WOODED(z) + 700, z, 1900]]);

export const malden: Form = {
  reach: 51_500, subject: 'malden-camp',
  lake: { ring: () => Array.from({ length: 96 }, (_, i) => shoreAt((i / 96) * 2 * Math.PI, 1.01)), levelFt: LAKE.level, bedFt: LAKE.level - 24, full: () => true },
  // While the Shaido are there, and on the ground they spoiled, nobody ploughs. Nor does anybody on the ridges at any time.
  bare: (state) => (state === 'gone' ? RIDGES : [...RIDGES, [0, 0, 8700]]),
  shape(x, z, _state, baseFt, out) {
    const k = own(x, z); if (k <= 0) return;
    out.ft += (baseFt + valleyFt(x, z) - out.ft) * k;
    if (k < 0.5) return;
    if (shoreOf(x, z) < 1) { out.biome = Biome.Lake; return; }
    const w = x - WEST(z), e = x - WOODED(z), open = Math.hypot(x - CLEARING[0], z - CLEARING[1]), wild = noise(x / 900, z / 900, 99);
    const wood = w < -10 && w > -4300 + 900 * wild ? 0.8 : e > -420 + 200 * wild && e < 2300 + 700 * wild && open > 560 && Math.abs(z - pipeZ(x)) > 130 ? 0.7 : Math.abs(z) > 9300 + 900 * wild && Math.abs(z) < 15_000 && w > 0 && x < EAST(z) ? 0.6 : 0; // trees to hide an army in, at both ends of the valley
    out.biome = wood ? Biome.Forest : shoreOf(x, z) < 1.25 + 0.15 * wild ? Biome.Swamp : Biome.Grassland;
    out.trees = wood ? wood + 0.12 * wild : 0.015;
  },
};
/** How far south the aqueduct is at a point east of the town. */
export function pipeZ(x: number): number {
  for (let i = 1; i < ROOF.length; i++) { const [[bx, bz]] = ROOF[i - 1], [[ax, az]] = ROOF[i]; if (x >= ax && x <= bx) return az + ((bz - az) * (x - ax)) / (bx - ax); }
  return x < WALL[0] ? WALL[1] : OUTLET[1];
}
