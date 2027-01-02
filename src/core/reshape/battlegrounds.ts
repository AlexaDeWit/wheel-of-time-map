// Three more battlefields: Tarwin's Gap, Blood Springs, and the ford from Kandor into Arafel. Feet from each place, x east and
// z south.
//
// The Gap is a broad, rocky pass between jagged black peaks (EotW 51, ToM epilogue), or a long and narrow one between craggy
// rises, that opens into a valley (AMoL 6). In the first battle the ground at its northern end rises in waves and the mountains
// come down on the Trollocs (EotW 51 and 53). At Blood Springs the Mora guards the army's western side, low hills stand close by,
// and there is rough land to the east (AMoL 18, 24, 28). The river out of Kandor can be crossed at one place, less than a
// quarter of a mile north of hills that run east and west. West of the river and north of the hills lies a plain (AMoL 25).
// The earlier fighting was in those hills too, on their north-west side, with a camp in a valley behind them (AMoL 9 and 13).
// Every outline and every measure but that quarter mile is made up.
import { Biome } from '../../contracts';
import { noise } from '../noise';
import type { Form } from '.';
import { pits, ss } from './merrilor';

const { hypot, max, sin, abs } = Math;

/** Is the ground burnt black at a point? `share` goes from 0, where nothing happened, to 1. In ragged pieces, more of them where it was worst. */
const burnt = (x: number, z: number, share: number) => share > 0 && noise(x / 420, z / 360, 88) + 0.45 * noise(x / 110, z / 100, 89) > 0.62 - 0.95 * Math.min(1, share);

// ---------- Tarwin's Gap. It runs north from the place itself, which is its southern mouth.
/** Where the walls begin, and where they have sunk back into the mountains. */
const SOUTH = 5200, NORTH = -32_500;
/** Where a young man stood on his own between two armies, and how far from him the ground first rises. */
export const STOOD = -6200, FIRST_WAVE = 2300;
/** Feet east of the place to the middle of the pass. */
export const midway = (z: number) => (z > 0 ? 0 : 1100 * sin(z / 7200) * ss(-z / 5000)) + 260 * sin(z / 2100 + 1);
/** Feet from its middle to the foot of either wall. */
export const halfway = (z: number) => 2050 + 420 * sin(z / 3900 + 2) + 2600 * ss((z + 900) / 4600) + 2200 * ss((-z - 24_000) / 9000) - 500 * Math.exp(-(((z + 9500) / 2600) ** 2));
/** How much of the Gap's own shape the land has at this point of its length. */
const along = (z: number) => ss((SOUTH - z) / 5200) * ss((z - NORTH) / 9000);
/** What came down: 0 where the walls still stand, 1 where the slide was worst. */
const slid = (x: number, z: number) => ss((-z - 11_500) / 3500) * ss((z + 27_000) / 5000) * ss(0.62 + 1.5 * noise(x / 3300, z / 2600, 91));

/** Heaps that Asha'man pushed up before the mouth of the pass, like a wall with gaps in it (AMoL 7): middle, half length, height. */
export const HEAPS: readonly (readonly [x: number, z: number, long: number, high: number])[] = [[-2050, -1500, 300, 24], [-1290, -1680, 260, 29], [-560, -1560, 290, 26], [190, -1720, 250, 31], [900, -1600, 300, 25], [1680, -1750, 280, 28], [2300, -1580, 240, 22]];

export const tarwinsGap: Form = {
  reach: 36_000, subject: 'tarwins-gap-land',
  shape(x, z, state, baseFt, out) {
    const e = along(z), off = abs(x - midway(z)) - halfway(z) - 420 * noise(x / 1500, z / 1500, 92) - 150 * noise(x / 420, z / 420, 93);
    // The plain before the pass lies open, for armies to camp on (AMoL 6).
    if (z > -1200 && hypot(x / 5600, (z - 5300) / 5400) < 1 + 0.5 * noise(x / 1500, z / 1500, 108)) { out.biome = Biome.Blight; out.trees = 0; }
    if (e <= 0 || off > 14_000) return;
    const floor = baseFt + 260 * ss(-z / 15_000) + 24 * noise(x / 900, z / 900, 94) + 7 * noise(x / 210, z / 210, 95), broken = state !== 'as-drawn';
    if (off <= 0) {
      let ft = floor + 90 * ss(1 + off / 700); // the ground steepens before the walls begin
      let heap = 0;
      if (broken) {
        const gone = hypot(x - midway(STOOD), z - STOOD) - FIRST_WAVE, north = ss((STOOD - 900 - z) / 1500), run = gone / 560 + 0.8 * noise(x / 1700, z / 1700, 96);
        if (gone > 0) ft += north * ss((z + 27_000) / 6000) * (10 + 26 * ss(gone / 5000)) * ss(gone / 700) * (sin(run * 6.283) + 0.35 * noise(x / 130, z / 130, 97));
        if (state === 'heaped') for (const [hx, hz, long, high] of HEAPS) { const r = hypot((x - hx - midway(hz)) / long, (z - hz) / 105), up = high * (1 - ss((r + 0.3 * noise(x / 70, z / 70, 104)) / 1.15)); if (r < 1.4 && up > heap) heap = up; }
        ft += heap + slid(x, z) * (70 * ss(1 + off / 1900) + 26 * noise(x / 260, z / 260, 98));
      }
      out.ft += (ft - out.ft) * e;
      // Stone shows through wherever the soil is thin. Nothing tall grows on any of it.
      out.biome = noise(x / 520, z / 760, 99) + 0.5 * noise(x / 130, z / 130, 100) > (broken && z < STOOD - FIRST_WAVE ? -0.35 : 0.02) ? Biome.Rock : Biome.Blight;
      if (heap > 3 || broken && burnt(x, z, max(0.75 * ss((STOOD - 1700 - z) / 1600) * ss((z + 21_000) / 9000), state === 'heaped' ? 0.9 - abs(z + 1900) / 3600 : 0))) out.biome = Biome.BlastedLands;
      out.trees = 0;
      return;
    }
    // Two steps of crag with a ledge between them, and teeth along the top. Gullies come down to the pass and part the heights.
    const teeth = 1 - abs(noise(x / 1900, z / 1500, 101)) * 2, fine = 1 - abs(noise(x / 560, z / 480, 102)) * 2, down = broken ? 0.55 * slid(x, z) : 0;
    const gully = ss(1 - abs(noise(x / 9000 + 0.3 * noise(x / 1400, z / 1400, 105), z / 2300, 106)) / 0.16) * ss(off / 1500), far = off + 1500 * noise(x / 3600, z / 3100, 107) * ss(off / 2500);
    const crest = (1000 + 800 * noise(x / 5200, z / 4300, 103) + 480 * teeth + 190 * fine) * (1 - down) * (1 - 0.62 * gully), climb = 0.58 * ss(off / 820) + 0.42 * ss((far - 1100) / 1500);
    const behind = ss((14_000 - max(off, far)) / 10_500), wall = floor + 90 + max(out.ft - floor - 90, crest * behind) * climb;
    const own = e * ss((14_000 - off) / 4000);
    out.ft += (wall - out.ft) * own;
    if (own > 0.5 && crest * behind > 420) out.biome = Biome.Rock;
  },
};

// ---------- Blood Springs. The Mora comes down from the north-east and passes on the western side.
/** Hills beside the river, for archers: middle, half length, half width, height, and the way they lie. */
const KNOLLS = [[4700, 400, 1500, 800, 105, -0.48], [7600, 1900, 1600, 850, 125, -0.2], [1300, 2900, 1300, 850, 95, 0.2], [13_200, 3300, 1500, 850, 100, 0.7], [9800, 4600, 1600, 900, 115, 1.2]] as const;
export const LOOKOUT = { x: 4700, z: 400 } as const;
/** Feet from the middle of the Mora, which runs straight here. More than 0 on the side where the army stands, with the river on its west. */
export const fromMora = (x: number, z: number) => 0.463 * (x - 300) + 0.886 * z;
/** Where the lines met, upstream of the hills on the same side of the river: 0 where nothing happened, 0.9 at the worst. */
export const SPRINGS_FIELD = { x: 9900, z: -1300 } as const;
export const springsTorn = (x: number, z: number) => (fromMora(x, z) < 620 ? 0 : 0.9 * (1 - hypot((x - SPRINGS_FIELD.x) / 4300, (z - SPRINGS_FIELD.z) / 3100)));
function knolls(list: typeof KNOLLS | typeof RIDGE, x: number, z: number, seed: number): number {
  let ft = 0;
  for (const [cx, cz, long, deep, high, turn] of list) {
    const u = x - cx, v = z - cz, c = Math.cos(turn), s = sin(turn), r = hypot((u * c + v * s) / long, (v * c - u * s) / deep);
    if (r < 1.9) ft = max(ft, high * (1 + 0.12 * noise(x / 500, z / 500, seed)) * (1 - ss((r + 0.16 * noise(x / 700, z / 700, seed + 1)) / 1.55)));
  }
  return ft;
}
export const bloodSprings: Form = {
  reach: 21_000, subject: 'blood-springs-land',
  shape(x, z, state, _baseFt, out) {
    const edge = ss((20_500 - hypot(x, z)) / 5000), rough = ss((x - 9000) / 4500) * ss((abs(fromMora(x, z)) - 450) / 1200) * edge;
    out.ft += edge * knolls(KNOLLS, x, z, 111) + rough * (46 * noise(x / 1100, z / 900, 113) + 24 * (1 - 2 * abs(noise(x / 420, z / 380, 114))));
    if (state !== 'as-drawn') { if (burnt(x, z, 1.1 * springsTorn(x, z))) out.biome = Biome.BlastedLands; out.ft += pits(x, z, 190, 115, springsTorn) + pits(x, z, 70, 119, springsTorn); }
  },
};

// ---------- The ford into Arafel, and the hills south-west of it.
/** Middle, half length, half width, height and turn of each hill, in a line that runs west. */
const RIDGE = [
  [-2570, 1620, 940, 800, 120, 0.1], [-5200, 3300, 1900, 1250, 185, -0.12], [-9000, 3000, 2000, 1150, 165, 0.1], [-12_800, 2500, 1900, 1000, 175, -0.1], [-16_500, 2900, 1900, 1100, 160, 0.14], [-20_200, 3400, 1800, 1100, 140, -0.05],
  [-4300, 7600, 2100, 1300, 170, 0.15], [-9400, 8300, 2300, 1200, 190, -0.1], [-15_400, 8400, 2400, 1300, 175, 0.08], [-20_300, 8000, 1800, 1200, 150, 0],
] as const;
/** The valley where the first camp stood, between the two lines of hills. The ground there is burnt once the camp is. */
export const VALLEY = { x: -13_200, z: 5500 } as const;
/** Where the ground was torn: on the plain below the hills in the first weeks, and later by the ford and on the last hills. */
export const churned = (x: number, z: number, last: boolean) => max(1 - hypot((x + 13_500) / 6000, (z + 1400) / 2600), last ? 1 - hypot((x + 1500) / 2900, (z + 300) / 2700) : 0, last ? 0.8 - hypot((x + 2600) / 3000, (z - 2000) / 1500) : 0);
export const kandorFord: Form = {
  reach: 26_500, subject: 'kandor-ford-land',
  shape(x, z, state, _baseFt, out) {
    out.ft += ss((26_000 - hypot(x, z)) / 4000) * knolls(RIDGE, x, z, 121);
    if (state === 'as-drawn') return;
    const share = (px: number, pz: number) => 1.05 * churned(px, pz, state === 'torn');
    if (burnt(x, z, max(share(x, z), state === 'scarred' ? 0 : 1.5 - hypot((x - VALLEY.x) / 820, (z - VALLEY.z) / 360)))) out.biome = Biome.BlastedLands;
    out.ft += pits(x, z, 190, 123, share) + pits(x, z, 70, 127, share);
  },
};
