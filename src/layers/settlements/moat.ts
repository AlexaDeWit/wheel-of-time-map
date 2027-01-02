// A moat in front of a town's wall. The land is not drawn where it lies (PIT in core/ways.ts), and here are its bed and sides.
// The gates from the kits bring their own stretch of it, with the bridge. Pure, like plan.ts.
import { Use, type P2 } from './basics';
import { GROUND, WATER, type Mat } from './kits';
import type { Builder } from './plan';

/** Feet outward from the middle of the wall to both sides of the moat, its depth, and that of the water in it. */
export interface Moat { near: number; far: number; deep: number; water?: number; /** Where a road runs round outside it, from gate to gate. */ road: number }
/** A straight stretch of land dug away: the ends of its middle line, and half its width. */
export interface Pit { a: P2; b: P2; half: number; /** Its ends are round otherwise. */ square?: boolean; /** Not dug: only the paving is gone, down to the earth. */ bare?: boolean }
/** How thick its sides are, how far the land stands back over them, and how high the kerb outside is. */
const SIDE = 4, OVER = 1.5, KERB = 3.2;
/** The longest piece, as each leans with the ground under its middle. */
const LONG = 130;

/** `line` goes round the town along the middle of its wall, clockwise as on a map. At a gate it has a point at both ends of the gate's own stretch: `gate` tells which stretches those are. */
export function digMoat(b: Builder, line: readonly P2[], { near, far, deep, water, road }: Moat, mat: Mat, shade: number, gate: (x: number, z: number) => boolean) {
  const n = line.length, ways = line.map(([x, z], i) => { const [u, v] = line[(i + 1) % n]; return Math.atan2(v - z, u - x); });
  /** The corner at a point, this far outside the wall. */
  const corner = (i: number, out: number): P2 => {
    const p = ways[(i + n - 1) % n], q = ways[i], half = (((q - p + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / 2, way = p + half, far = out / Math.max(0.5, Math.cos(half));
    return [line[i][0] + far * Math.sin(way), line[i][1] - far * Math.cos(way)];
  };
  b.lane([...line.map((_, i) => corner(i, road)), corner(0, road)], 20);
  const mid = (near + far) / 2, half = (far - near) / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, way = ways[i], [px, pz] = corner(i, mid), [qx, qz] = corner(j, mid);
    const wet = (x: number, z: number) => b.set.blocked(x, z);
    /** The stretch in short pieces this far out. Where a river runs along the wall it takes the place of the moat, which opens into it. */
    const pieces = (out: number, each: (from: P2, to: P2) => void, longest = LONG) => {
      const p = corner(i, out), q = corner(j, out), cuts = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / longest)), at = (k: number): P2 => [p[0] + ((q[0] - p[0]) * k) / cuts, p[1] + ((q[1] - p[1]) * k) / cuts];
      for (let k = 0; k < cuts; k++) if (![k, k + 0.5, k + 1].every((t) => wet(...at(t)))) each(at(k), at(k + 1));
    };
    pieces(mid, (a, c) => b.pits.push({ a, b: c, half: half + OVER }), 400);
    for (const [[x, z], k] of [[[px, pz], i], [[qx, qz], j]] as const) { // round ends leave out the tip of a sharp corner
      const bend = Math.abs(((ways[k] - ways[(k + n - 1) % n] + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (bend > 0.4 && !wet(x, z)) b.pits.push({ a: [x - half * Math.cos(way), z - half * Math.sin(way)], b: [x + half * Math.cos(way), z + half * Math.sin(way)], half: half + OVER, square: true });
    }
    const [mx, mz] = [(line[i][0] + line[j][0]) / 2, (line[i][1] + line[j][1]) / 2];
    const own = gate(mx, mz), low = own ? 0.3 : 0; // the gate's own bed, water and stones lie just over these, which fill the joints
    const strip = (out: number, thick: number, high: number, up: number, mat: Mat, shade: number) => {
      pieces(out, ([ax, az], [cx, cz]) => b.add('rampart', mat, Use.Wall, (ax + cx) / 2, (az + cz) / 2, way, Math.hypot(cx - ax, cz - az), high, thick, up, shade));
    };
    strip(mid, half * 2 + 2, 1, -deep - 1 - low, GROUND, 0.72);
    if (water) strip(mid, half * 2 + 2, water, -deep - low, WATER, 0.75);
    strip(near - SIDE / 2 - low * 2, SIDE, deep + 0.4 - low * 3, -deep, mat, shade * 0.92);
    strip(far + SIDE / 2 + low * 2, SIDE, own ? deep - 0.5 : deep + KERB, -deep, mat, shade * 0.92);
    pieces(mid, ([ax, az], [cx, cz]) => b.ground.take((ax + cx) / 2, (az + cz) / 2, Math.hypot(cx - ax, cz - az) + 10, half * 2 + 20, way));
  }
}
