// Tar Valon's wall, its six bridges with their gates, both harbors, and the granaries behind them, out of the city's own
// kit (src/kits/tar-valon). Where they lie is in landmarks/white-tower/plan.ts. The landmark draws them simply from far off.
// From the books: a wall of white stone with towers all along it, higher than the bridges, which the harbors' rings grow out
// of. That the granaries stand behind the harbors, and that there are any, is a guess: see src/kits/tar-valon/granary.ts.
import { HARBOURS, QUAY_FT, SPANS, WALL, wallRuns } from '../../landmarks/white-tower/plan';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import kit from '../../kits/tar-valon';
import { bridgeGate, bridgeSpan, riverTower } from '../../kits/tar-valon/bridge';
import { baysFor } from '../../kits/tar-valon/bridge-parts';
import { granaryHall } from '../../kits/tar-valon/granary';
import { harbor } from '../../kits/tar-valon/harbors';
import { THICK } from '../../kits/tar-valon/harbor-parts';
import { SILVER, WHITE } from '../../kits/tar-valon/mats';
import type { Builder } from './plan';

const MILE = 6000, HIGH = WALL.high + QUAY_FT;
/** Feet: a piece of the wall, and from one of its towers to the next. Readers' atlases count 64 of them. */
const PIECE = 142, TOWERS = 1900;
/** How big an outline looks, in feet, when it comes in. The bridges' lace comes to some 200,000 triangles, and from thirty
 *  miles off it is less than a pixel high. There the landmark's own shapes stand for all of this. */
const BRIDGE = 400, REST = 250;
/** Turns z, the way a thing looks, to a direction. */
const facing = (x: number, z: number) => Math.atan2(-x, z);

export function* shiningWalls(b: Builder): Generator<void, void> {
  const all = Raise.from(kit.id, kit.parts, common, 64);
  /** Everything stands at the height of the streets, which are level, whatever lies under it. */
  const stand = (most: number) => {
    b.build(all.parts.splice(0).map((p) => (p.seen ? p : { ...p, seen: Math.max(41, Math.min(most, 4 * Math.sqrt(p.w * p.h), 4 * Math.sqrt(p.d * p.h))) })), 0, 0, 0);
  };
  for (const { foot: [x, z], dir: [dx, dz], long } of SPANS) {
    const X = x * MILE, Z = z * MILE, bays = baysFor(long);
    bridgeSpan(all.from(X + (dx * long) / 2, 0, Z + (dz * long) / 2, Math.atan2(dz, dx)), bays);
    stand(BRIDGE);
    yield;
    bridgeGate(all.from(X, 0, Z, facing(dx, dz)), WALL.gate, QUAY_FT);
    stand(BRIDGE);
    yield;
  }
  for (const run of wallRuns()) {
    const far = [0];
    for (let i = 1; i < run.length; i++) far.push(far[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]) * MILE);
    const long = far.at(-1)!, n = Math.max(1, Math.round(long / PIECE)), every = Math.round(n / Math.max(1, Math.round(long / TOWERS)));
    const at = (d: number) => { const i = Math.max(1, far.findIndex((f) => f >= d - 1e-6)), t = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return [0, 1].map((k) => (run[i - 1][k] + (run[i][k] - run[i - 1][k]) * t) * MILE); };
    const turnAt = (i: number) => { const [ax, az] = at((i * long) / n), [bx, bz] = at(((i + 1) * long) / n); return Math.atan2(bz - az, bx - ax); };
    /** How much longer a piece must be at its end `i`, to close the wedge where the wall bends. */
    const over = (i: number) => (i > 0 && i < n ? 1 + (THICK / 2) * Math.abs(Math.tan(Math.sin(turnAt(i) - turnAt(i - 1)) / 2)) : 1);
    for (let i = 0; i < n; i++) {
      const [ax, az] = at((i * long) / n), [bx, bz] = at(((i + 1) * long) / n), w = Math.hypot(bx - ax, bz - az), o0 = over(i), o1 = over(i + 1);
      const q = all.from((ax + bx) / 2, 0, (az + bz) / 2, turnAt(i)); // z looks into the city
      q.put('ring-wall', WHITE, (o1 - o0) / 2, -QUAY_FT, 0, { size: [w + o0 + o1, HIGH, undefined], seen: 0 });
      for (const [turn, out] of [[Math.PI, -1], [0, 1]]) q.from(0, 0, 0, turn).put('veins', SILVER, out * q.between(-24, 24), q.between(6, 78), THICK / 2 + 1.1, { size: [76 * q.between(0.9, 1.3), 56, undefined], seen: 2 });
      if (i && i % every === 0 && n - i > every / 2) riverTower(all, ax, az, 0.6, 1 + QUAY_FT / 206, -QUAY_FT);
    }
    stand(REST);
    yield;
  }
  for (const h of HARBOURS) {
    const R = h.r * MILE, mid = all.from(h.x * MILE, 0, h.z * MILE);
    harbor(mid.from(0, -QUAY_FT, 0, h.out < 0 ? Math.PI : 0), { r: R - THICK / 2, chain: 'down', ways: 5, ships: 0, top: HIGH });
    stand(REST);
    yield;
    // Between the ways in, across the street that runs along the wall.
    for (const s of [-1, 1]) for (const k of [0, 1, 2]) {
      const a = s * (0.17 + k * 0.072), x = Math.sin(a), z = -h.out * Math.cos(a), far = R + THICK / 2 + 110;
      granaryHall(mid.from(far * x, 0, far * z, facing(-x, -z)));
    }
    stand(REST);
    yield;
  }
}
