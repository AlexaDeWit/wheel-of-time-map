// What becomes of Emond's Field after the first books. Feet from the Wagon Bridge, as in emonds-field.ts, which lays it all out.
//
// The Shadow Rising 42 to 56: rows of stakes round the village with six catapults behind them, wagons across the roads, and the
// Westwood cut back to 500 paces. The Fires of Heaven 49: more houses, others still in frame, a stone with names on the Green and a
// great house going up outside. Winter's Heart 26: a town, a third of it stone, with tiles, paved streets and a wall that isn't
// finished. Towers of Midnight 18: the wall stands. Where every street and the wall run is a guess.
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import { standing } from './dress';
import { towerAt, Use, type Builder, type P2 } from './plan';
import { streamAt } from './stream';

export type Stage = 'village' | 'staked' | 'growing' | 'town' | 'walled';
export const stageOf = (now?: When): Stage => { const is = stateOf('emonds-field-town', now); return is === 'as-drawn' ? 'village' : is as Stage; };

/** A ring with soft corners. */
interface Ring { x: number; rx: number; rz: number }
export const RINGS = { stakes: { x: -330, rx: 1250, rz: 985 }, wall: { x: -480, rx: 1370, rz: 1190 } } as const;
/** Is a point inside a ring, and `by` feet from it or more? */
export const within = ({ x: cx, rx, rz }: Ring, x: number, z: number, by = 0) => (Math.abs(x - cx) / (rx - by)) ** 3 + (Math.abs(z) / (rz - by)) ** 3 < 1;
/** Feet from its middle to the ring in a direction. */
const reach = ({ rx, rz }: Ring, a: number) => (Math.abs(Math.cos(a) / rx) ** 3 + Math.abs(Math.sin(a) / rz) ** 3) ** (-1 / 3);
/** Feet along a road until it leaves a ring. */
export function outTo(at: (r: number) => P2, ring: Ring): number { let r = 200; while (r < 2400 && within(ring, ...at(r))) r += 10; return r; }

type Along = (a: number, r: number, off?: number) => P2;

export function standingStakes(b: Builder, roads: readonly number[], along: Along) {
  const ring = RINGS.stakes, { now } = b.set, hedge = standing('emonds-field-stakes', now), block = standing('emonds-field-road-block', now), engine = standing('emonds-field-catapult', now);
  const gaps = roads.map((a) => { const r = outTo((q) => along(a, q), ring), [x, z] = along(a, r), [px, pz] = along(a, r - 40); return { a, r, x, z, out: Math.atan2(z - pz, x - px) }; });
  const at = (a: number): P2 => { const r = reach(ring, a); return [ring.x + r * Math.cos(a), r * Math.sin(a)]; };
  for (let a = 0; a < Math.PI * 2;) {
    const from = at(a);
    let to = a;
    while (Math.hypot(at(to)[0] - from[0], at(to)[1] - from[1]) < 47) to += 0.002;
    const [qx, qz] = at(to), x = (from[0] + qx) / 2, z = (from[1] + qz) / 2, turn = Math.atan2(from[1] - qz, from[0] - qx);
    a = to;
    if (gaps.some((g) => Math.hypot(g.x - x, g.z - z) < 42) || (x > 0 && Math.abs(z - streamAt(x).z) < streamAt(x).wide / 2 + 24) || b.set.blocked(x, z)) continue;
    b.build(hedge, x, z, turn);
    b.ground.take(x, z, 50, 20, turn);
  }
  for (const { a, r, x, z, out } of gaps) {
    b.build(block, x, z, out + Math.PI / 2);
    for (const side of [-1, 1]) { const [ex, ez] = along(a, r - 62, side * 44); b.build(engine, ex, ez, out - Math.PI / 2); b.ground.take(ex, ez, 36, 36, out); }
  }
}

/** The town's wall, a gate wherever a road leaves it. Until it is done, its eastern side has only its lowest courses. */
export function grownWall(b: Builder, roads: readonly number[], along: Along, done: boolean) {
  const ring = RINGS.wall, HIGH = 32, THICK = 14, TOWER = 26, HALF = 38, works = standing('emonds-field-wall-works', b.set.now);
  const at = (a: number): P2 => { const r = reach(ring, a); return [ring.x + r * Math.cos(a), r * Math.sin(a)]; };
  const wet = (x: number, z: number, room: number) => b.set.blocked(x, z) || (x > 0 && Math.abs(z - streamAt(x).z) < streamAt(x).wide / 2 + room);
  const tower = (x: number, z: number, turn: number, high: number) => { if (!wet(x, z, TOWER / 2)) towerAt(b, 'square', 'stone', undefined, Use.Wall, x, z, turn, TOWER, high); b.ground.take(x, z, 40, 40, turn); };
  /** The next point along the ring, `far` feet on from an angle. */
  const on = (a: number, far: number, way: 1 | -1) => { const [x, z] = at(a); let q = a; while (Math.hypot(at(q)[0] - x, at(q)[1] - z) < far) q += 0.001 * way; return q; };
  const gates = roads.map((a) => { const [x, z] = along(a, outTo((r) => along(a, r), ring)); return Math.atan2(z, x - ring.x); }).sort((p, q) => p - q);
  for (const [i, g] of gates.entries()) {
    const from = on(g, HALF, 1), to = on(gates[i + 1] ?? gates[0] + Math.PI * 2, HALF, -1), before = at(on(g, HALF, -1)), after = at(from), turn = Math.atan2(after[1] - before[1], after[0] - before[0]);
    for (const [x, z] of [before, after]) tower(x, z, turn, HIGH * 1.5);
    const n = Math.round(((to - from) * (ring.rx + ring.rz)) / 2 / 190);
    for (let k = 0; k < n; k++) {
      const p = from + ((to - from) * k) / n, q = from + ((to - from) * (k + 1)) / n, [px, pz] = at(p), [qx, qz] = at(q), mid = (p + q) / 2, way = Math.atan2(qz - pz, qx - px), long = Math.hypot(qx - px, qz - pz);
      const rising = !done && Math.cos(mid - 0.1) > Math.cos(0.75), cuts = Math.round(long / 64);
      for (let c = 0; c < cuts; c++) { // in short lengths, so that only the stream's own bed stays open
        const t = (c + 0.5) / cuts, x = px + (qx - px) * t, z = pz + (qz - pz) * t;
        b.ground.take(x, z, long / cuts, THICK + 16, way);
        if (wet(x, z, 34)) continue;
        if (rising) b.build(works, x, z, way + Math.PI); else b.add('curtain', 'stone', Use.Wall, x, z, way + Math.PI, long / cuts, HIGH, THICK, 0, 1);
      }
      if (k && !rising && k % 2 === 0) tower(px, pz, way, HIGH * 1.35);
    }
  }
}
