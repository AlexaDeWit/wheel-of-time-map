// The valley of Rhuidean. Feet from the middle of the great plaza, x east and z south.
//
// From the book: a long, deep, barren valley between rugged mountains whose sides look as if an axe had cut them, with a
// floor of cracked clay and Chaendaer to the west (TSR 23). After the fight over it Chaendaer and some of the mountains in
// the east are lower, where one stood there is a fan of stone and earth across the north end, and the floor tilts to the
// south, where water rises out of a rift and makes a lake some three miles long that nearly reaches the city (TSR 58).
// How many mountains there are, their shapes and every measure in feet are made up.
import { Biome } from '../../contracts';
import { hash, noise } from '../noise';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** The floor is this long from the middle to either end, and round at its corners. */
const LONG = 31_000, ROUND = 8000;
/** From here to `FAR` out the valley fades into the land that the bake made. */
const NEAR = 62_000, FAR = 82_000;
/** The level of the lake, in feet from the height of the place. */
export const LAKE_FT = -36;
/** Round the city the ground is even as far as this. */
const EVEN = 9400;

/** A mountain: where its top is, how high it is over the floor, and how high after the fight. */
interface Peak { x: number; z: number; high: number; after?: number; /** Steepness of the face that looks at the valley. */ steep?: number; /** Half the length of its ridge. */ long?: number }
const PEAKS: Peak[] = [
  { x: -44_500, z: -15_000, high: 6000, after: 5000, steep: 0.5, long: 5500 }, // Chaendaer, where the map has its name
  // The west side, from north to south.
  { x: -22_500, z: -29_000, high: 3100 }, { x: -19_500, z: -16_000, high: 1900, steep: 0.6 }, { x: -18_500, z: -3500, high: 2250 }, { x: -19_000, z: 10_000, high: 2900 }, { x: -17_000, z: 23_500, high: 2500 },
  // The east side.
  { x: 21_500, z: -28_500, high: 3300, after: 2300 }, { x: 19_500, z: -14_500, high: 2700 }, { x: 20_000, z: -1000, high: 3700, after: 2500 }, { x: 18_500, z: 12_500, high: 2600 }, { x: 17_500, z: 25_500, high: 3300, after: 2650 },
  // The north end and the south.
  { x: 500, z: -39_500, high: 3500, after: 0 }, { x: -14_500, z: -42_500, high: 2700 }, { x: 15_500, z: -41_500, high: 3000 }, { x: -8500, z: 38_500, high: 2400 }, { x: 7000, z: 39_000, high: 2900 },
];
// More behind them, row after row.
for (const [row, n, far] of [[1, 11, 42_000], [2, 17, 57_000], [3, 22, 71_000]]) for (let i = 0; i < n; i++) {
  const a = ((i + 0.7 * (hash(i, row, 90) - 0.5)) / n) * 2 * Math.PI, r = far + 9000 * (hash(i, row + 9, 90) - 0.5), x = r * Math.cos(a), z = r * Math.sin(a) * 1.08;
  if (Math.hypot(x + 44_500, z + 15_000) > 15_000 && Math.hypot(x, z + 46_000) > 9000) PEAKS.push({ x, z, high: 2300 + 2300 * hash(i, row + 19, 90) });
}
// And the spurs and lower tops that fill the country between them.
for (let i = 0; i < 150; i++) {
  const a = i * 2.39996, r = 21_000 + 54_000 * Math.sqrt((i + 0.5) / 150), x = r * Math.cos(a) * 0.96, z = r * Math.sin(a) * 1.1;
  if (Math.abs(x) > 19_500 || Math.abs(z) > 42_000) PEAKS.push({ x, z, high: 900 + 1100 * hash(i, 5, 89) });
}
// Spurs that come down to the floor itself.
for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, z = -30_000 + (i >> 1) * 5700 + 2600 * hash(i, 6, 89); PEAKS.push({ x: side * (15_800 - 3600 * ss((z - 5000) / 20_000) + 1400 * hash(i, 7, 89)), z, high: 800 + 1100 * hash(i, 8, 89) }); }
/** Each is cut by a few planes: [cos, sin, steepness, feet out from the top before it falls]. */
interface Cut { x: number; z: number; high: number; after: number; planes: number[][]; /** The slope that is left where the top broke off. */ broken: number[]; far: number }
const cuts: Cut[] = PEAKS.map(({ x, z, high, after = high, steep, long }, k) => {
  const at = (n: number) => hash(k, n, 91), end = Math.abs(x) < 16_000 && Math.abs(z) > 34_000, face = (end ? Math.atan2(-z, -x * 0.6) : Math.atan2(-z * 0.12, -x)) + 0.4 * (at(3) - 0.5);
  const plane = (a: number, s: number, o: number) => [Math.cos(a), Math.sin(a), s, o];
  // A sheer face to the valley, a long back, and a ridge between them that is cut off at both ends.
  const front = steep ?? 0.62 + 0.45 * at(1), half = long ?? (high / 2700) * (2600 + 3600 * at(2));
  const planes = [
    plane(face, front, 0), plane(face + 0.5 + 0.3 * at(4), front * 0.95, half * 0.35), plane(face - 0.5 - 0.3 * at(6), front * 1.05, half * 0.35),
    plane(face + 1.5 + 0.3 * at(8), 0.34 + 0.3 * at(9), half), plane(face - 1.5 - 0.3 * at(10), 0.34 + 0.3 * at(11), half), plane(face + Math.PI + 0.7 * (at(12) - 0.5), 0.24 + 0.14 * at(13), 200),
  ];
  const b = at(14) * 6.28;
  return { x, z, high, after, planes, broken: [Math.cos(b), Math.sin(b), 0.13], far: high / 0.22 + half + 600 };
});

/** Half the width of the floor this far south. It narrows towards the south. */
const wide = (z: number) => 13_000 - 3800 * ss((z - 5000) / 20_000) + 1500 * noise(z / 9000, 4.5, 92);
/** Feet outside the floor, and less than 0 on it. */
function outside(x: number, z: number): number {
  const u = Math.abs(x + 900 * noise(z / 12_000, 9.5, 93)) - wide(z) + ROUND, v = Math.abs(z) - LONG + ROUND + 1400 * noise(x / 6000, 2.5, 94);
  return Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(0, Math.max(u, v)) - ROUND;
}
/** Feet from the height of the place to the floor. Everything in the city is set on this. */
export function floorFt(x: number, z: number, lake: boolean): number {
  const r = Math.hypot(x, z), rough = r > EVEN ? 7 * noise(x / 1900, z / 1900, 95) * ss((r - EVEN) / 2500) : 0;
  if (!lake) return rough;
  // It tilts a little under the city and steeply past it, into a basin that rises again to both sides.
  const shore = 1300 * noise(x / 5200, z / 5200, 88) + 420 * noise(x / 1500, z / 1500, 87), u = Math.abs(x + 700 + shore) / 9500, basin = ss((z - 9300 + shore) / 9500) * (1 - 0.97 * ss((u - 0.3) / 0.62));
  return -0.0022 * Math.max(-20_000, Math.min(z, 9000)) - 150 * basin + rough * (1 - basin);
}

/** Feet from the height of the place to the land, and whether that is rock. */
function heightFt(x: number, z: number, lake: boolean): { ft: number; rock: boolean } {
  const off = outside(x, z);
  let ft = floorFt(x, z, lake), rock = false;
  if (off > -900) {
    // Grooves and ledges in the faces, and the broken edge of every ridge.
    const big = noise(x / 2600, z / 2600, 96), small = noise(x / 900, z / 900, 97), fine = noise(x / 330, z / 330, 98), worn = Math.max(0, off);
    // Broken stone at the foot of the mountains, and the lower ridges that join them.
    let high = (1 - Math.exp(-worn / 2600)) * (420 + 900 * (0.35 - Math.abs(noise(x / 9000, z / 9000, 99))) + 420 * (0.3 - Math.abs(big)) + 90 * small);
    for (const c of cuts) {
      const dx = x - c.x + 420 * big + 150 * small, dz = z - c.z + 420 * small + 130 * fine, top = lake ? c.after : c.high;
      if (!top || dx * dx + dz * dz > c.far * c.far) continue;
      let fall = 0;
      for (const [cos, sin, steep, from] of c.planes) { const f = steep * (dx * cos + dz * sin - from); if (f > fall) fall = f; }
      let here = c.high - fall;
      if (top < c.high) here = Math.min(here, top - c.broken[2] * (dx * c.broken[0] + dz * c.broken[1]) + 130 * small + 60 * fine); // its top slid away
      if (here > high) high = here;
    }
    high *= ss((off + 900) / 2200) * 0.5 + 0.5 * ss(off / 1400);
    if (high > 0) ft = ft * (1 - ss(high / 900)) + high;
    rock = high > 24;
  }
  if (lake && z < -14_000) { // what is left of the mountain in the north
    const dx = x - 1500, dz = z + 46_000, d = Math.hypot(dx, dz), a = Math.abs(Math.atan2(dx, dz)), fan = 880 - 0.029 * d - 500 * ss((a - 0.55) / 0.6) + 30 * noise(x / 900, z / 900, 97) + 14 * noise(x / 330, z / 330, 98);
    if (fan > ft) { ft = fan; rock = true; }
  }
  return { ft, rock };
}

/** The shore, found by walking out from the deepest part until the ground is dry, and a few paces on. */
const shore = () => Array.from({ length: 180 }, (_, i): [number, number] => {
  const a = (i / 180) * 2 * Math.PI, at = (r: number): [number, number] => [-700 + r * Math.cos(a), 19_500 + r * Math.sin(a)];
  let r = 0;
  while (r < 20_000 && heightFt(...at(r), true).ft < LAKE_FT) r += 40;
  return at(r + 70);
});

export const rhuidean: Form = {
  reach: FAR / 0.97, subject: 'rhuidean',
  lake: { ring: shore, levelFt: LAKE_FT, bedFt: -230, full: (state) => state !== 'fog' },
  shape(x, z, state, baseFt, out) {
    const r = Math.hypot(x, z * 0.97);
    if (r >= FAR) return;
    const lake = state !== 'fog', { ft, rock } = heightFt(x, z, lake), own = 1 - ss((r - NEAR) / (FAR - NEAR));
    out.ft += (baseFt + ft - out.ft) * own;
    if (own === 1) out.biome = lake && ft < LAKE_FT ? Biome.Lake : rock ? Biome.Rock : Biome.Desert;
  },
};
