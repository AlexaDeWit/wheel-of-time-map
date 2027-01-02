// The skyline: pointed domes capped with gold, slender towers banded in stone lace, golden spires and weathervanes.
import type { Forms } from '../format';
import { lace, thin, type P } from '../altaran/curves';
import { grand as ebou, shard } from '../altaran/grand';
import { turned } from '../domes';
import type { Model, V } from '../model';

const TAU = Math.PI * 2, KEEP = 1.3;
/** Upright at the foot, then straight up into a point, and nowhere wider than its wall: as the carved stone domes of old Cairo are. */
const DOME: P[] = [[19.2, 0], [20, 0.5], [20, 2], [19.3, 6.4], [18.2, 10.8], [16.8, 15.2], [15, 19.6], [12.9, 24], [10.6, 28.2], [8.2, 32], [5.7, 35.6], [3.3, 38.8], [1.5, 41], [0.7, 42]];
export const HIGH = 42; const CAP = 8;
const FEW = 12, RIBS = 24, coarse = [0, 3, 5, 8, 10, 13];
/** Round ribs side by side, from the moulding at its foot to the point. */
const ribbed = (k: number, i: number) => (k < 3 ? 1 : i % 2 ? 1.02 : 0.9);
/** A slender tower: foot, shaft, a little gallery, and a pointed head. */
const TOWER: P[] = [[6.4, 0], [6.4, 3], [5.5, 4.4], [4.7, 66], [5.7, 68], [5.7, 69.2], [4.3, 69.2], [4.1, 80], [4.9, 81.2], [4.9, 82], [4.5, 82], [4.8, 84], [4.5, 86.4], [3.3, 89], [1.8, 91.4], [0.8, 94], [0, 97]];
/** How wide its shaft is at a height, of a tower 97 high and 12.8 wide. */
export const shaftAt = (y: number) => 5.5 - ((y - 4.4) / 61.6) * 0.8;

export const grand: Forms = {
  /** A white dome, and the gold over its upper part. Both turn plain together: see docs/KITS.md. */
  dome: { size: [40, HIGH, 40], stretch: 2.8, keep: KEEP, fine: (m) => void turned(m.at(1), [...DOME, [0, HIGH]], { sides: RIBS * 2, swell: ribbed, tone: (k) => 0.98 + 0.03 * Math.sin(k * 1.7) }), plain: (m) => m.at(0.99).lathe(thin(DOME, coarse), FEW) },
  'dome-cap': {
    size: [40, HIGH, 40], stretch: 2.8, keep: KEEP,
    fine: (m) => { // its lower edge is cut in points, one down each rib
      const top = DOME.slice(CAP), n = RIBS * 2, at = (k: number, i: number, o = 0.3): V => { const a = (i / n) * TAU, r = (top[k][0] + o) * ribbed(9, i % n); return [r * Math.cos(a), top[k][1], -r * Math.sin(a)]; }, low = (i: number): V => { const [r, y] = DOME[CAP - 1], a = (i / n) * TAU, q = (r + 0.3) * ribbed(9, i % n); return [q * Math.cos(a), y + 0.6, -q * Math.sin(a)]; };
      for (let i = 1; i < n; i += 2) m.at(1.03).tri(at(0, i - 1), low(i), at(0, i)).tri(at(0, i), low(i), at(0, (i + 1) % n));
      turned(m.at(1), [...top.map(([r, y]): P => [r + 0.3, y]), [0, HIGH]], { sides: n, swell: (_, i) => ribbed(9, i), tone: (k) => 1 + 0.04 * (k % 2) });
    },
    plain: (m) => m.at(1).lathe([[11.2, 28.2], [6, 35.6], [1.2, HIGH]], FEW),
  },
  'dome-broken': shard([...DOME.slice(0, 12), [2.4, 39], [1.6, 40.2], [1, 41.2], [0.7, 42]], 40),
  /** The round wall under a dome, pierced all round with small stars of light. */
  drum: ebou['cupola-drum'],
  /** A golden spike on a ball. */
  spike: { size: [2.4, 14, 2.4], stretch: [2, 2, 2], fine: (m) => m.at(1).lathe([[0.9, -1.2], [0.7, 0.4], [1.2, 1.4], [1, 2.4], [0.4, 3.1], [0.7, 3.9], [0.35, 4.7], [0.2, 9], [0, 14]], 10, [0.9, 0.95, 1.1, 0.9, 1.1, 0.9, 1]), plain: (m) => m.at(1).lathe([[0.9, -1.2], [1.1, 2], [0.35, 4.5], [0, 14]], 5) },
  /** A weathervane: a gull with its wings up, over a ring. */
  vane: {
    size: [6, 10, 1], stretch: 1.8,
    fine: (m) => { m.at(0.9).lathe([[0.3, -1.2], [0.2, 7], [0, 7.2]], 6).lathe([[0.2, 2], [0.7, 2.5], [0.2, 3]], 8).beam([-2, 4.4, 0], [2, 4.4, 0], 0.16); bird(m, 0.14); },
    plain: (m) => { m.at(0.9).lathe([[1.2, -1.2], [0.3, 0.6], [0, 7.2]], 5); bird(m, 0); },
  },
  tower: {
    size: [12.8, 97, 12.8], stretch: [2, 2, 2], keep: 0.9,
    fine: (m) => {
      m.at(1).lathe(TOWER, 20, TOWER.slice(1).map((_, k) => 0.98 + 0.05 * (k % 2)));
      for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u: number, y: number, r: number): V => [r * c + u * s, y, r * s - u * c]; for (const d of [-0.72, 0.72]) m.at(0.24).quad(at(d - 0.6, 70.4, 4.32), at(d + 0.6, 70.4, 4.32), at(d + 0.6, 77, 4.2), at(d - 0.6, 77, 4.2)).tri(at(d - 0.6, 77, 4.2), at(d + 0.6, 77, 4.2), at(d, 78.8, 4.18)); }
      for (const y of [14, 34, 54]) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + y, c = Math.cos(a), s = Math.sin(a), r = shaftAt(y) + 0.06, at = (u: number, v: number): V => [r * c + u * s, v, r * s - u * c]; m.at(0.26).quad(at(-0.45, y), at(0.45, y), at(0.45, y + 3.2), at(-0.45, y + 3.2)).tri(at(-0.45, y + 3.2), at(0.45, y + 3.2), at(0, y + 4.2)); }
    },
    plain: (m) => m.at(0.99).lathe(thin(TOWER, [0, 2, 3, 5, 7, 11, 16]), 7, [1, 0.99, 1, 0.66, 1, 1]),
  },
  'tower-broken': { ...ebou['spire-broken'], stretch: [2, 2.2, 2] },
  /** A band of lace round such a tower, in two rows between mouldings. It is 11.2 wide, for a shaft of 10.4. */
  lacing: {
    size: [11.4, 6, 11.4], stretch: [2, 1.6, 2], keep: 0.8,
    fine: (m) => { m.at(0.5).lathe([[5.3, 0.4], [5.3, 5.6]], 20).at(1.06).lathe([[5.1, 0], [5.7, 0], [5.7, 0.5], [5.2, 0.5]], 20).lathe([[5.2, 5.5], [5.7, 5.5], [5.7, 6], [5.1, 6]], 20); const n = 17; lace(m.at(1.04), (u, v, o) => { const a = -u / 5.52; return [(5.5 + o) * Math.cos(a), v, (5.5 + o) * Math.sin(a)]; }, [0, TAU * 5.52], [0.5, 5.5], (TAU * 5.52) / n, undefined, 0.3); },
    plain: (m) => m.at(0.84).lathe([[5.2, 0], [5.7, 0.3], [5.7, 5.7], [5.2, 6]], 7),
  },
  /** A balcony that runs round a tower. */
  ring: ebou.ring,
};
function bird(m: Model, lift: number) {
  const shape: P[][] = [[[-2.6, 7.6], [-1, 7.2], [0.9, 7.1], [2.1, 7.7], [2.9, 7.6], [2, 8.2], [0.8, 8], [-1, 8]], [[-0.6, 7.9], [0.8, 7.9], [0.2, 9], [-1.9, 10]]];
  for (const s of [1, -1]) for (const p of shape) { const q = (i: number): V => [p[i][0], p[i][1], s * (0.06 + lift)]; for (let i = 1; i < p.length - 1; i++) { m.at(1); if (s > 0) m.tri(q(0), q(i), q(i + 1)); else m.tri(q(0), q(i + 1), q(i)); } }
}
