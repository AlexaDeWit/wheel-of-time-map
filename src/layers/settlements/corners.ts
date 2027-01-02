// Which rows end at a street, so that the last house has a front on it too: see kits/yards/corner.ts. Worked out once the
// whole town stands. Pure, like plan.ts.
import type { P2 } from './basics';
import type { Town } from './plan';

interface Piece { a: P2; b: P2; half: number }
const CELL = 120;
/** One more than this, in feet, between the side of a house and the edge of a street, and it's a yard. */
const BESIDE = 20;
/** Peoples whose houses look out of the front only. In Far Madding the alleys run between walls without windows (WH 22, 33). */
const BARE_SIDES: ReadonlySet<string> = new Set(['far-madding']);

/** Marks the houses of a town whose side stands along a street or a market. */
export function* corners(town: Pick<Town, 'homes' | 'streets' | 'markets'>): Generator<void, void> {
  const cells = new Map<string, Piece[]>(), key = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  const put = (piece: Piece) => {
    const { a, b, half } = piece, r = half + BESIDE;
    for (let x = Math.floor((Math.min(a[0], b[0]) - r) / CELL); x <= Math.floor((Math.max(a[0], b[0]) + r) / CELL); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - r) / CELL); z <= Math.floor((Math.max(a[1], b[1]) + r) / CELL); z++) { const k = `${x},${z}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(piece); }
  };
  for (const [n, { pts, width, canal }] of town.streets.entries()) {
    if (n % 60 === 0) yield;
    if (!canal) for (let i = 1; i < pts.length; i++) put({ a: pts[i - 1], b: pts[i], half: width / 2 });
  }
  for (const { ring } of town.markets ?? []) { yield; for (const [i, a] of ring.entries()) put({ a, b: ring[(i + 1) % ring.length], half: 0 }); }
  /** Is there a street or the edge of a market before this point of a side, and does it run along it? */
  const along = (x: number, z: number, c: number, s: number) => (cells.get(key(x, z)) ?? []).some(({ a, b, half }) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), off = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    return off < half + BESIDE && Math.abs(dx * c + dz * s) < 0.6 * Math.sqrt(l2);
  });
  for (const [n, h] of town.homes.entries()) {
    if (n % 200 === 0) yield;
    if (!h.dress || h.was || h.hall || BARE_SIDES.has(h.dress.kit)) continue;
    // `c, s` runs along the row, from its left end to its right. The houses stand at the front of the plot.
    const c = Math.cos(h.turn), s = Math.sin(h.turn), v = (h.d - h.deep) / 2, x = h.x - v * s, z = h.z + v * c;
    const ends = ([-1, 1] as const).map((side) => { const px = x + side * (h.w / 2) * c, pz = z + side * (h.w / 2) * s; return along(px, pz, c, s); });
    if (ends[0] || ends[1]) h.corner = ((ends[0] ? 1 : 0) + (ends[1] ? 2 : 0)) as 1 | 2 | 3;
  }
}
