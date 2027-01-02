// The ridge of Natrin's Barrow. Feet from the middle of the palace, x east and z south.
//
// From the book: a small mountain lake in a hollow with three corners, pines down to its shore, the palace on a ridge of its
// own high over the water, a gentler ridge across the lake with a view of both (TGS 37), and one more ridge behind (ToM
// prologue). Every measure, and which way is north, is made up.
import { Biome } from '../../contracts';
import { noise } from '../noise';
import type { Form } from '.';

const ss = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const NEAR = 7600, FAR = 11_500;
/** The lake: its middle, how far its three sides are from there, and its level under the palace. */
const LAKE = { x: -150, z: 3150, half: 860 };
export const LAKE_FT = -680;
/** Towards the middle of each side. One of them lies along the palace's ridge. */
const SIDES = [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6].map((a) => [Math.cos(a), Math.sin(a)] as const);
/** Feet outside the shore, and less than 0 on the water. The corners are a little round. */
function ashore(x: number, z: number): number {
  const u = x - LAKE.x, v = z - LAKE.z, far = SIDES.map(([c, s]) => c * u + s * v - LAKE.half), k = 130, most = Math.max(...far);
  return most + k * Math.log(far.reduce((n, d) => n + Math.exp((d - most) / k), 0)) + 60 * noise(x / 700, z / 700, 61) + 22 * noise(x / 210, z / 210, 62);
}
/** A ridge from one end to the other: its height along the top, half its width there, and how steep its sides are. */
function ridge(x: number, z: number, [ax, az, bx, bz]: readonly number[], high: number, half: number, steep: number): number {
  const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return high - steep * Math.max(0, Math.hypot(ax + dx * t - x, az + dz * t - z) - half);
}
const heightFt = (x: number, z: number): { ft: number; rock: boolean } => {
  const off = ashore(x, z), rough = 46 * noise(x / 1500, z / 1500, 63) + 16 * noise(x / 420, z / 420, 64), spot = Math.max(Math.abs(x) / 1.25, Math.abs(z - 20)), even = ss((spot - 190) / 260);
  const floor = LAKE_FT + (off < 0 ? Math.max(-90, off * 0.24) : 330 * (1 - Math.exp(-off / 1500)));
  const own = ridge(x, z, [-1900, -260, 1700, 120], 0, 190, 0.5), behind = ridge(x, z, [-4200, -3000, 3300, -2500], 260, 350, 0.3), across = ridge(x, z, [-2600, 6500, 2900, 6300], -230, 500, 0.24);
  const top = Math.max(own, behind, across), ft = Math.max(top, floor) + (off > 0 ? rough * even * ss(off / 500) : 0);
  return { ft: ft * even, rock: top === own && own > -18 - 70 * noise(x / 190, z / 190, 65) + Math.abs(x) / 16 };
};
const shore = () => Array.from({ length: 120 }, (_, i): [number, number] => {
  const a = (i / 120) * 2 * Math.PI, at = (r: number): [number, number] => [LAKE.x + r * Math.cos(a), LAKE.z + r * Math.sin(a)];
  let r = 0;
  while (r < 3000 && ashore(...at(r)) < 0) r += 15;
  return at(r + 25);
});

export const natrinsBarrow: Form = {
  reach: FAR,
  lake: { ring: shore, levelFt: LAKE_FT, bedFt: LAKE_FT - 90, full: () => true },
  // A few farms, and none of them in sight of the palace.
  bare: () => [[0, 1500, 8200]],
  shape(x, z, _state, baseFt, out) {
    const r = Math.hypot(x, z - 1500);
    if (r >= FAR - 1500) return;
    const own = 1 - ss((r - NEAR) / (FAR - 1500 - NEAR)), { ft, rock } = heightFt(x, z);
    out.ft += (baseFt + ft - out.ft) * own;
    // The wood thins out past the ridges, and its edge is ragged.
    const edge = (r - NEAR + 1900) / 3900 + 0.55 * noise(x / 1300, z / 1300, 67) + 0.3 * noise(x / 380, z / 380, 68);
    if (edge > 0.62) return;
    out.biome = ashore(x, z) < 0 ? Biome.Lake : rock ? Biome.Rock : Biome.Conifer;
    out.trees = rock || ashore(x, z) < 40 ? 0 : (0.75 + 0.16 * noise(x / 900, z / 900, 66)) * (1 - ss(edge / 0.62) * 0.6);
  },
};
