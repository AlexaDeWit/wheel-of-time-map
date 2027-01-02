// Alcair Dal, the Golden Bowl. Feet from the middle of the bowl, x east and z south.
//
// From the book: a canyon almost perfectly round, whose gray wall slopes on every side except one, opposite the way in, where it curls inward like a
// wave. One comes in by a wide gorge with steep walls that winds into the mountains from a narrow gap. South of the gap is a long,
// wide hollow with heights round it, among dry hills like a swell at sea. The mountains are no giants, but jagged slabs,
// tumbled about (TSR 34, 57). Every measure in feet is ours, and so are the bends of the gorge, which way the bowl lies from the gap
// and where each mountain is. The curl itself overhangs, which no ground can: src/kits/aiel/bowl.ts builds it.
import { Biome } from '../../contracts';
import { hash, noise } from '../noise';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
type P2 = readonly [x: number, z: number];
/** The floor is level as far as this. Then the wall climbs to its lip, as steep as people can still sit on. */
export const FLOOR = 205, LIP = 500, LIP_FT = 172;
/** How much of the far end a direction is: 1 where the wall curls, 0 where it slopes. `a` is counted from north. */
export const farEnd = (x: number, z: number) => 1 - ss((Math.abs(Math.atan2(x, -z)) - 0.86) / 0.3);
/** The way in, from the floor of the bowl to the gap. */
export const GORGE: readonly P2[] = [[0, 120], [-15, 330], [-90, 560], [-60, 800], [90, 980], [170, 1180], [90, 1400], [-50, 1590], [-40, 1830], [0, 2050]];
/** Half the width of its floor, and how steep its walls are. */
const HALF = 50, STEEP = 2.7;
export const GAP: P2 = [0, 1930];
/** The fair lies here, and the camps on the five heights round it: where, how high over the hollow, and how wide. */
export const HOLLOW = { x: -150, z: 4350, long: 2100, wide: 800, ft: -105 } as const;
export const HEIGHTS: readonly { x: number; z: number; ft: number; r: number }[] = [
  { x: -2950, z: 3650, ft: 115, r: 620 }, { x: -2000, z: 5650, ft: 100, r: 560 }, { x: 300, z: 5980, ft: 92, r: 560 }, { x: 2150, z: 5450, ft: 110, r: 580 }, { x: 2900, z: 3500, ft: 125, r: 860 },
];
const NEAR = 15_500, FAR = 23_500;

/** Slabs: a top, a steep face on one side and a long back. Small ones at the front, higher ones behind. */
interface Slab { x: number; z: number; high: number; planes: number[][]; far: number }
const SLABS: Slab[] = Array.from({ length: 150 }, (_, i) => {
  const at = (n: number) => hash(i, n, 61), t = (i + 0.5) / 150, a = Math.PI + (i * 2.39996) % Math.PI, r = 900 + 14_800 * t ** 0.62, x = r * Math.cos(a) * 1.12, z = 1400 + r * Math.sin(a);
  const high = 420 + 1550 * ss((r - 700) / 9000) * (0.45 + 0.75 * at(1)), face = (at(2) - 0.5) * 1.5 + (at(3) < 0.5 ? -0.4 : 2.5), plane = (w: number, s: number, o: number) => [Math.cos(w), Math.sin(w), s, o], half = high * (0.45 + 0.6 * at(4));
  return { x, z, high, far: high / 0.3 + half, planes: [plane(face, 1.5 + 1.2 * at(5), 0), plane(face + Math.PI, 0.36 + 0.25 * at(6), 40), plane(face + 1.45, 0.75 + 0.6 * at(7), half), plane(face - 1.5, 0.75 + 0.6 * at(8), half)] };
});

const toLine = (x: number, z: number, pts: readonly P2[]) => { let least = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); least = Math.min(least, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return least; };

/** Where the mountains begin, by how far east one is: nearly straight by the gap, and ever more ragged away from it. */
const wild = (x: number) => ss((Math.abs(x) - 700) / 2600);
const front = (x: number) => 2040 + 200 * noise(x / 1700, 3.5, 62) + 90 * noise(x / 420, 8.5, 63) - 70 * Math.exp(-((x / 300) ** 2)) + wild(x) * (1300 * noise(x / 2700, 12.5, 73) + 420 * noise(x / 900, 15.5, 74)) - 0.00006 * (x + 600) ** 2;
function mountainFt(x: number, z: number): number {
  const big = noise(x / 1500, z / 1500, 64), small = noise(x / 420, z / 420, 65), fine = noise(x / 150, z / 150, 66);
  const out = ss((Math.hypot(x, z) - 8000) / 6500); // behind the last slabs the hills begin again
  let high = (265 + 120 * big) * (1 - out) - 260 * out + 55 * small + 22 * fine;
  for (const s of SLABS) {
    const dx = x - s.x + 190 * big + 60 * small, dz = z - s.z + 190 * small + 30 * fine;
    if (dx * dx + dz * dz > s.far * s.far) continue;
    let fall = 0;
    for (const [c, k, steep, from] of s.planes) fall = Math.max(fall, steep * (dx * c + dz * k - from));
    high = Math.max(high, s.high - fall);
  }
  return high;
}
/** The dry hills, the hollow among them, and the heights with the camps. */
function hillsFt(x: number, z: number): number {
  const out = Math.hypot((x - HOLLOW.x) / HOLLOW.long, (z - HOLLOW.z) / HOLLOW.wide), calm = ss((out - 0.9) / 0.9);
  let ft = HOLLOW.ft * (1 - calm) + calm * (-18 + 95 * noise(x / 2100, z / 2100, 67) + 42 * noise(x / 760, z / 760, 68));
  // The ground before the gap is open, so that armies can look at each other across it.
  const open = 1 - ss((Math.hypot(x / 1300, (z - 2450) / 1000) + 0.16 * noise(x / 500, z / 500, 75) - 0.62) / 0.55);
  ft += (-34 - ft) * open;
  for (const h of HEIGHTS) { const d = Math.hypot(x - h.x, z - h.z), up = 1 - ss((d - h.r * 0.55) / (h.r * 1.25)); ft += (HOLLOW.ft + h.ft + 6 * noise(x / 300, z / 300, 69) - ft) * up; }
  return ft;
}

/** Feet from the floor of the bowl to the land, and whether that is bare rock. */
export function bowlFt(x: number, z: number): { ft: number; rock: boolean } {
  const r = Math.hypot(x, z);
  if (r < FLOOR) return { ft: 0, rock: false };
  const end = r < 900 ? farEnd(x, z) : 0, from = FLOOR + 34 * end, lip = LIP - 210 * end, way = toLine(x, z, GORGE);
  const t = (r - from) / (lip - from), wall = t < 1 ? LIP_FT * Math.max(0, t) ** (1.12 - 0.1 * end) + 5 * noise(x / 90, z / 90, 70) * ss(t * 3) * (1 - end) : LIP_FT + (r - lip) * 0.62 + 40 * noise(x / 210, z / 210, 71) * ss((r - lip) / 160);
  // Past the front the mountains come down, sharply by the gap and at their own pace elsewhere, so that high slabs reach out farthest.
  const hills = hillsFt(x, z), past = Math.max(0, z - front(x) + 130), rocks = mountainFt(x, z) - past * (0.55 + 1.5 * (1 - wild(x))), rise = ss((rocks - hills) / 60);
  if (rise <= 0) return { ft: hills, rock: false };
  const land = Math.max(hills, rocks), cut = way < HALF ? 0 : (way - HALF) * STEEP * (0.82 + 0.5 * noise(x / 120, z / 120, 72) + 0.25);
  // The floor of the gorge runs down a little to the gap, and out into the open.
  const bed = -34 * ss((z - 900) / 1000), ft = Math.min(Math.max(land, bed), r < 1600 ? wall : Infinity, bed + cut);
  return { ft, rock: ft > bed + 7 && rise > 0.12 };
}

export const alcairDal: Form = {
  reach: FAR,
  finer: [{ x: 0, z: 2200, r: 5600, depth: 13 }, { x: 0, z: 950, r: 1500, depth: 15 }],
  shape(x, z, _state, baseFt, out) {
    const own = 1 - ss((Math.hypot(x, z) - NEAR) / (FAR - NEAR));
    if (own <= 0) return;
    const { ft, rock } = bowlFt(x, z);
    out.ft += (baseFt + ft - out.ft) * own;
    if (own > 0.5) out.biome = rock ? Biome.Rock : Biome.Desert;
  },
};
