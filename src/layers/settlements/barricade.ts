// Wagons and carts drawn across the gaps between the outer houses of a village, as Watch Hill and Deven Ride have them while
// Trollocs hunt the Two Rivers (The Shadow Rising 53). Which gap has what is ours.
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { lay } from '../../kits/travelers/build';
import { CANVAS, OAK } from '../../kits/travelers/stuffs';
import two from '../../kits/two-rivers';
import war from '../../kits/war';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import { off, type Builder } from './plan';

const WAYS = 64, TAU = Math.PI * 2;
/** From one outer house to the next all the way round `mid`, `most` feet out at the farthest, and across every road. Its ground is
 *  kept at every date, and its chances are its own, so that nothing else differs with it. `when` is a subject of story/changes.ts. */
export function barricade(b: Builder, mid: P2, most: number, when: string): void {
  const far = Array.from({ length: WAYS }, () => 0);
  for (const h of b.homes) { const x = h.x - mid[0], z = h.z - mid[1], r = Math.hypot(x, z), k = Math.round(((Math.atan2(z, x) + TAU) % TAU) / TAU * WAYS) % WAYS; if (r < most) for (const e of [-1, 0, 1]) far[(k + e + WAYS) % WAYS] = Math.max(far[(k + e + WAYS) % WAYS], r); }
  const line = far.map((_, k): P2 => { const near = [-2, -1, 0, 1, 2].map((e) => far[(k + e + WAYS) % WAYS]).filter(Boolean), r = near.length ? near.reduce((s, v) => s + v, 0) / near.length : most * 0.85, a = (k / WAYS) * TAU; return [mid[0] + r * Math.cos(a), mid[1] + r * Math.sin(a)]; });
  const carts = Raise.from(two.id, two.parts, common, 17), wagons = Raise.from(war.id, war.parts, common, 19), { rng } = carts, between = (p: number, q: number) => p + (q - p) * rng();
  const onLane = (x: number, z: number) => b.lanes.some(({ pts, width }) => pts.some((p, i) => i > 0 && off(x, z, pts[i - 1], p) < width / 2 + 4));
  let left = 0;
  for (let i = 0; i < WAYS; i++) {
    const [ax, az] = line[i], [bx, bz] = line[(i + 1) % WAYS], long = Math.hypot(bx - ax, bz - az), turn = Math.atan2(bz - az, bx - ax);
    for (; left < long; left += between(19, 25)) {
      const t = left / long, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (b.set.blocked(x, z) || !b.ground.free(x, z, 17, 9, turn) && !onLane(x, z) || b.homes.some((h) => Math.hypot(h.x - x, h.z - z) < h.w / 2 + 11)) continue;
      b.ground.take(x, z, 22, 12, turn);
      const lie = turn + between(-0.18, 0.18) + (rng() < 0.5 ? Math.PI : 0);
      if (rng() < 0.55) carts.apart(x, z, lie).put('cart', 'wood', 0, 0, 0, { seen: 0, shade: between(0.85, 1.1) });
      else { const at = wagons.apart(x, z, lie); lay(at, 'wagon', OAK, 0, 0, 0, { seen: 0 }); if (rng() < 0.5) lay(at, 'wagon-tilt', CANVAS, 0, 0, 0, { seen: 0, shade: between(0.9, 1.05) }); }
    }
    left -= long;
  }
  if (stateOf(when, b.set.now) !== 'as-drawn') return;
  b.build(carts.parts, 0, 0, 0); b.build(wagons.parts, 0, 0, 0);
}
