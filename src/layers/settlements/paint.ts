// What a town makes of the ground: streets, squares, trodden earth and village grass. None of it is a part that stands on the
// land. It goes to core/ways.ts as plain shapes, and the ground's own shader draws it. Pure, like plan.ts.
import type { XY } from '../../contracts';
import { codeOf, PIT, rounded, thinned, Way } from '../../core/ways';
import { Use, type P2 } from './basics';
import { EARTH, GRASS, GROUND, LANE, PAVING, WOODLAND, WORN, type Mat } from './kits';
import type { Quarter } from '../../kits/format';
import { boxOf } from './grown';
import type { Part, Town } from './plan';

/** A way through a town, or the strip of green along one. */
export interface Lane { pts: P2[]; width: number; way: Way; /** Lies over every road. */ over?: boolean; /** How light its stones are. */ stone?: number; /** The quarter whose paving it has. */ quarter?: Quarter }

/** Patches of bare earth lie over the grass, and have no corners. */
const LIES: ReadonlyMap<Mat, { way: Way; patch?: true }> = new Map([
  [GRASS, { way: Way.Grass }], [WOODLAND, { way: Way.Grass }], [GROUND, { way: Way.Trodden }], [PAVING, { way: Way.Paved }],
  [LANE, { way: Way.Dirt, patch: true }], [WORN, { way: Way.Trodden, patch: true }], [EARTH, { way: Way.Trodden, patch: true }],
]);
/** Is this part the ground itself, rather than something on it? */
export const isGround = (p: Part) => p.use === Use.Ground && (p.shape === 'floor' || p.shape === 'strip') && LIES.has(p.mat);
/** Feet by which pieces of one floor reach over each other, so that no soft edge shows between them. */
const LAP = 7;

/** The smooth line of a way through a town, in as many pieces as water and the edge of its ground leave. */
export function runs(town: Pick<Town, 'blocked' | 'floored'>, pts: readonly P2[]): XY[][] {
  const out: XY[][] = [];
  let run: XY[] = [];
  const end = () => { if (run.length > 1) out.push(run); run = []; };
  for (const p of rounded(pts)) if (town.blocked(p[0], p[1]) || town.floored?.(p[0], p[1]) === false) end(); else run.push(p);
  end();
  return out;
}
/** Six numbers a shape: see SHAPE in core/ways.ts. */
export function* paintSteps(town: Pick<Town, 'radius' | 'urban' | 'stone' | 'parts' | 'streets' | 'lanes' | 'markets' | 'blocked' | 'floored' | 'pits'>): Generator<void, Float32Array<ArrayBuffer>> {
  const out: number[] = [], rows = new Map<string, Part[]>();
  let n = 0;
  for (const p of town.parts) {
    if (++n % 4000 === 0) yield;
    if (!isGround(p)) continue;
    const { way, patch } = LIES.get(p.mat)!;
    if (patch) { // as long as it was, with round ends
      const long = Math.max(p.w, p.d), half = Math.min(p.w, p.d) / 2, turn = p.w >= p.d ? p.turn : p.turn + Math.PI / 2, run = long / 2 - half;
      out.push(p.x - run * Math.cos(turn), p.z - run * Math.sin(turn), p.x + run * Math.cos(turn), p.z + run * Math.sin(turn), half, codeOf(way, { over: town.urban })); // over a city's paving, but under a village's roads
    } else if (p.turn) {
      const run = p.w / 2 + LAP;
      out.push(p.x - run * Math.cos(p.turn), p.z - run * Math.sin(p.turn), p.x + run * Math.cos(p.turn), p.z + run * Math.sin(p.turn), p.d / 2 + LAP, codeOf(way, { square: true, stone: town.stone }));
    } else { const key = `${way} ${p.z.toFixed(1)} ${p.d.toFixed(1)}`, row = rows.get(key); if (row) row.push(p); else rows.set(key, [p]); }
  }
  for (const { a, b, half, square, bare } of town.pits ?? []) out.push(...a, ...b, half, bare ? codeOf(Way.Dirt, { over: true }) : PIT + (square ? 8 : 0));
  // Tiles in a row are one shape.
  for (const [key, row] of rows) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 0; i < row.length;) {
      const { z, d } = row[i], from = row[i].x - row[i].w / 2;
      let to = row[i].x + row[i].w / 2;
      for (i++; i < row.length && row[i].x - row[i].w / 2 < to + 2; i++) to = Math.max(to, row[i].x + row[i].w / 2);
      out.push(from - LAP, z, to + LAP, z, d / 2 + LAP, codeOf(Number(key.split(' ')[0]), { square: true, stone: town.stone }));
    }
  }
  // A great city has tens of thousands of stretches, so its streets bend in fewer and longer ones.
  const lay = ({ pts, width, way, over, stone }: Lane) => {
    for (const run of runs(town, pts)) thinned(run, width, codeOf(way, { over, stone }), out, town.radius > 3000 ? width * 0.1 : undefined);
  };
  for (const m of town.markets ?? []) if (m.way !== undefined) for (const [pts, width] of covers(m.ring)) lay({ pts, width, way: m.way, stone: m.stone });
  for (const s of town.streets) { if (++n % 20 === 0) yield; if (!s.canal) lay({ ...s, way: s.way ?? Way.Dirt }); }
  for (const l of town.lanes) { if (++n % 20 === 0) yield; lay(l); }
  return new Float32Array(out);
}
/** Lines that cover some ground of any shape: one along its edge, which has the corners, and others side by side within. */
function covers(ring: readonly P2[]): [pts: P2[], width: number][] {
  const { turn, x, z, wide } = boxOf(ring), c = Math.cos(turn), s = Math.sin(turn), width = Math.max(26, wide / 14), out: [P2[], number][] = [], n = ring.length;
  const local = ring.map(([px, pz]): P2 => [(px - x) * c + (pz - z) * s, (pz - z) * c - (px - x) * s]), world = ([u, v]: P2): P2 => [x + u * c - v * s, z + u * s + v * c];
  // The edge, moved in by half a line.
  const way = Math.sign(local.reduce((a, [px, pz], i) => a + px * local[(i + 1) % n][1] - local[(i + 1) % n][0] * pz, 0)), inner = (width / 2 - 2) * way;
  const rim = local.map(([px, pz], i): P2 => {
    const [ax, az] = local[(i + n - 1) % n], [bx, bz] = local[(i + 1) % n], l = Math.hypot(px - ax, pz - az) || 1, m = Math.hypot(bx - px, bz - pz) || 1, nx = -(pz - az) / l - (bz - pz) / m, nz = (px - ax) / l + (bx - px) / m, k = Math.max(0.5, (nx * nx + nz * nz) / 2); // farther in at a sharp corner
    return [px + (nx / k) * inner, pz + (nz / k) * inner];
  });
  out.push([[...rim, rim[0]].map(world), width]);
  for (let v = -wide / 2 + width; v < wide / 2 - width / 2; v += width * 0.9) {
    const hits = local.flatMap(([au, av], i) => { const [bu, bv] = local[(i + 1) % n]; return av > v !== bv > v ? [au + ((bu - au) * (v - av)) / (bv - av)] : []; }).sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > width * 1.6) out.push([([[hits[i] + width * 0.7, v], [(hits[i] + hits[i + 1]) / 2, v], [hits[i + 1] - width * 0.7, v]] as P2[]).map(world), width]);
  }
  return out;
}
