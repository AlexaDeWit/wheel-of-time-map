// Where everything of the Stone of Tear stands, as plain numbers. Feet, in the model's own axes: -x looks at the river, +x away from it.
import { mix, random } from '../numbers';

/** Half of the fortress's width, at its foot. */
export const HALF = 2_900;
/** The quay at its foot by the river, and the wall out in the water that shelters its docks. */
export const QUAY = { x: [-3_500, -2_884], z: [-2_350, 2_350], y: 12 } as const, WATER_WALL = { x: -4_150, z: 2_500, gates: [-900, 900], gap: 130, high: 44 } as const;
/** The terrace before the great door, high over the city, and the recipe of what stands behind it: src/kits/stone-of-tear/citadel.ts. */
const TOP = 750;
export const CITADEL = { x: -240, y: TOP, z: 0, turn: -Math.PI / 2 }, TERRACE = { x: [-32, 180], z: [-165, 165], y: TOP } as const, DOOR = { x: CITADEL.x + 208, z: 0 };
/** The small gate on the quay: src/kits/stone-of-tear/river-gate.ts. */
export const RIVER_GATE = { x: -2_858, y: QUAY.y, z: 300, turn: Math.PI / 2 };
/** The highest tower, with Tear's banner. */
export const SPIRE = { x: -245, z: 300, r: 88, high: 1_050, pole: 1_240 };
/** Where the city's gray wall, which ends short of the plaza, runs on and leans against the Stone: from its face to the last of the town's own. */
export const CITY_WALL = { from: [800, 2_850], to: [1_606, 4_112], high: 55, thick: 18 } as const;
/** The gates towards the city. */
export const LAND_GATE = { x: 2_905, z: -240 };

/** A block that leans in: its top is `top` times as wide as its foot. */
export interface Mass { x: number; z: number; y: number; w: number; h: number; d: number; top: number; turn: number }
/** The great steps of the rock. The topmost carries the terrace. */
export const TIERS: readonly Mass[] = [
  { x: 0, y: -300, z: 0, w: 1.96 * HALF, h: 630, d: 1.96 * HALF, top: 0.975, turn: 0 },
  { x: -100, y: 0, z: 0, w: 4_300, h: 400, d: 4_400, top: 0.95, turn: 0 },
  { x: 80, y: 0, z: 60, w: 2_900, h: 540, d: 3_000, top: 0.9, turn: 0 },
  { x: -137, y: 0, z: 30, w: 880, h: TOP - 0.6, d: 1_130, top: 0.74, turn: 0 },
];
/** How wide a block still is at a height over its foot, as a share. */
const wideAt = (m: Mass, y: number) => 1 + ((m.top - 1) * (y - m.y)) / m.h;
/** Whether a point is inside a block. */
export function inside(m: Mass, x: number, y: number, z: number): boolean {
  if (y < m.y || y > m.y + m.h) return false;
  const c = Math.cos(m.turn), s = Math.sin(m.turn), dx = x - m.x, dz = z - m.z, k = wideAt(m, y) / 2;
  return Math.abs(dx * c - dz * s) < m.w * k && Math.abs(dx * s + dz * c) < m.d * k;
}
/** How high a block may be there, so that the king's windows still look down on the river, the terrace on the city, and the guest rooms to the north. */
export function roomFor(x: number, z: number, reach: number): number {
  const river = CITADEL.x - 200 - x, city = x - TERRACE.x[1], north = -424 - z;
  if (river > -reach && Math.abs(z + 223) < 260 + 0.4 * river + reach) return TOP - 20 - 0.17 * Math.max(0, river);
  if (city > -reach && Math.abs(z) < 190 + 0.5 * city + reach) return TOP - 14 - 0.17 * Math.max(0, city);
  if (north > -reach && Math.abs(x + 96) < 90 + 0.5 * north + reach) return TOP - 120 - 0.17 * Math.max(0, north);
  // The citadel itself, and the tower beside it.
  return x + reach > -480 && x - reach < 200 && z + reach > -340 && z - reach < 420 ? TOP - 12 : Infinity;
}
/** How high the great steps are at a point. */
const stepAt = (x: number, z: number) => Math.max(0, ...TIERS.map((t) => (inside(t, x, t.y + t.h - 1, z) ? t.y + t.h : 0)));
/** The blocks between, as if halls, keeps and bastions had run into one another. */
export function masses(count: number): Mass[] {
  const rnd = random(77), out: Mass[] = [];
  for (let i = 0; i < count; i++) {
    const a = rnd() * 2 * Math.PI, far = Math.sqrt(rnd()), sq = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), r = (far * 0.985 * HALF) / sq;
    const x = r * Math.cos(a), z = r * Math.sin(a), w = mix(130, 460, rnd() * rnd()), d = w * mix(0.6, 1.5, rnd()), high = Math.max(290, stepAt(x, z)) + mix(-20, 60 + 190 * (1 - far), rnd() ** 1.4) + 50 * (1 - far);
    const h = Math.min(high, roomFor(x, z, Math.max(w, d) * 0.6)), turn = Math.round(rnd() * 3) * 0.1 - 0.15, top = mix(0.8, 0.95, rnd());
    if (!clear(x, z, Math.max(w, d) * 0.72)) out.push({ x, z, y: 0, w, h, d, top, turn });
  }
  return out;
}
/** What has to stay free at its foot: the quay, and the way in and out of its gates. */
const clear = (x: number, z: number, reach: number) => x - reach < QUAY.x[1] + 6 || (x + reach > HALF - 40 && Math.abs(z - LAND_GATE.z) < 170 + reach);
/** Bastions along its foot, so that none of its four faces is one plain wall. */
export function bastions(): Mass[] {
  const rnd = random(5_113), out: Mass[] = [];
  for (const side of [0, 1, 2, 3]) for (let u = -HALF + 420; u < HALF - 380; u += mix(300, 520, rnd())) {
    const w = mix(90, 250, rnd()), deep = mix(120, 210, rnd()), h = mix(300, 455, rnd()), top = mix(0.86, 0.95, rnd()), turn = 0, r = HALF - deep * 0.5 + mix(20, 105, rnd()), v = u + 40 * rnd();
    if (side === 0 ? Math.abs(v - RIVER_GATE.z) < w / 2 + 50 : side === 1 && Math.abs(v - LAND_GATE.z) < w / 2 + 190) continue;
    if (side === 2 && Math.abs(v - CITY_WALL.from[0]) < w / 2 + 60) continue;
    // On the river side they end at the quay.
    if (side === 0) out.push({ x: QUAY.x[1] + 4 + deep / 2, z: v, y: 0, w: deep, h, d: w, top, turn });
    else if (side === 1) out.push({ x: r, z: v, y: 0, w: deep, h, d: w, top, turn });
    else out.push({ x: v, z: side === 2 ? r : -r, y: 0, w, h, d: deep, top, turn });
  }
  return out;
}
/** Round towers: where, their foot, their top, how wide. The four corners first. */
export const TOWERS = [
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x: x * HALF * 0.94, z: z * HALF * 0.94, h: 470, r: 318, top: 262 }))),
  ...([[-560, -860, 860], [330, -760, 845], [640, 640, 850], [-640, 760, 815], [-1_520, 620, 690], [1_240, -820, 720], [-1_700, -1_300, 640], [1_450, 1_250, 700], [2_050, 300, 560], [-300, 1_900, 610], [200, -2_050, 590]] as const)
    .map(([x, z, h]) => ({ x, z, h, r: 112, top: 92 })),
];
export const inTower = (t: { x: number; z: number; h: number; r: number; top: number }, x: number, y: number, z: number) => y < t.h && Math.hypot(x - t.x, z - t.z) < mix(t.r, t.top, Math.max(0, y) / t.h);
