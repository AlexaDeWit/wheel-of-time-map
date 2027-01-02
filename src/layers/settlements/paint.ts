// What a town makes of the ground: streets, squares, trodden earth and village grass. None of it is a part that stands on the
// land. It goes to core/ways.ts as plain shapes, and the ground's own shader draws it. Pure, like plan.ts.
import type { XY } from '../../contracts';
import { asField, BEDDED, codeOf, greenOf, isBedded, PIT, plotsOf, Rim, rounded, SHAPE, SWEPT, thinned, Way } from '../../core/ways';
import { Use, YARD, type P2 } from './basics';
import { EARTH, GRASS, GROUND, LANE, PAVING, WOODLAND, WORN, type Mat } from './kits';
import type { Quarter } from '../../kits/format';
import { boxOf } from './grown';
import type { Part, Town } from './plan';

/** A way through a town, or the strip of green along one. */
export interface Lane { pts: P2[]; width: number; way: Way; /** Lies over every road. */ over?: boolean; /** Trodden ground where nothing grows: no yard or bed reaches over it. */ worn?: boolean; /** Burned over: nothing but ashes. */ ash?: boolean; /** Too few use it for anyone to be seen there. */ lonely?: boolean; /** The floor of a court or a square, which ends where its line does. */ square?: boolean; /** Its stones, as paving() in core/ways.ts tells them. */ stone?: number; /** The quarter whose paving it has. */ quarter?: Quarter }

/** Patches of bare earth lie over the grass, and have no corners. */
export const LIES: ReadonlyMap<Mat, { way: Way; patch?: true }> = new Map([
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
/** Feet along a piece of town that says from afar how green it is, and between the spots where beds are looked for. */
const PIECE = 512, LOOK = 64;
/** The yards behind the houses, and how green each piece of town is with them and its beds. */
function* gardens({ homes, parts, lanes, beds, free, blocked, floored }: Pick<Town, 'homes' | 'parts' | 'lanes' | 'beds' | 'free' | 'blocked' | 'floored'>, out: number[]): Generator<void, void> {
  const green = new Map<number, number>(), add = (x: number, z: number, area: number) => { const k = Math.floor(z / PIECE) * 4096 + Math.floor(x / PIECE); green.set(k, (green.get(k) ?? 0) + area / PIECE ** 2); };
  let n = 0;
  for (const h of homes) {
    if (++n % 1000 === 0) yield;
    const deep = h.d - h.deep, c = Math.cos(h.turn), s = Math.sin(h.turn), back = -h.deep / 2, x = h.x - back * s, z = h.z + back * c, run = h.w / 2;
    if (deep < YARD) continue;
    out.push(x - run * c, z - run * s, x + run * c, z + run * s, deep / 2, plotsOf(h.was?.ash ? 0 : h.count, h.yard));
    if (!h.was?.ash) for (const u of [-run / 2, run / 2]) add(x + u * c, z + u * s, (h.w * deep) / 2);
  }
  // Meadows within the walls are large yards of nothing but grass.
  for (const { pts: [[ax, az], [bx, bz]], width, way } of lanes) if (way === Way.Plots) {
    out.push(ax, az, bx, bz, width / 2, plotsOf(1, 0));
    const long = Math.hypot(bx - ax, bz - az), nu = Math.ceil(long / 170), nv = Math.ceil(width / 170);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const t = (i + 0.5) / nu, v = ((j + 0.5) / nv - 0.5) * width; add(ax + (bx - ax) * t - ((bz - az) / long) * v, az + (bz - az) * t + ((bx - ax) / long) * v, (long * width) / nu / nv); }
  }
  if (beds) for (const p of parts) if (p.shape === 'floor' && LIES.get(p.mat)?.way === Way.Trodden) {
    yield;
    for (let x = Math.ceil((p.x - p.w / 2) / LOOK) * LOOK; x < p.x + p.w / 2; x += LOOK) for (let z = Math.ceil((p.z - p.d / 2) / LOOK) * LOOK; z < p.z + p.d / 2; z += LOOK) if (free(x, z, 34, 34, 0)) add(x, z, LOOK * LOOK);
  }
  // Pieces in a row that are about as green are one shape.
  const level = (k: number) => Math.round(Math.min(1, green.get(k) ?? 0) * 8), dry = (x: number, z: number) => !blocked(x, z) && floored?.(x, z) !== false;
  for (const k of [...green.keys()].sort((a, b) => a - b)) {
    const of = level(k), j = Math.round(k / 4096), i = k - j * 4096, z = (j + 0.5) * PIECE, clear = (i: number) => [0.1, 0.5, 0.9].every((u) => [0.1, 0.5, 0.9].every((v) => dry((i + u) * PIECE, (j + v) * PIECE)));
    if (!of || !clear(i) || (level(k - 1) === of && clear(i - 1))) continue;
    let to = i + 1;
    while (level(k + to - i) === of && clear(to)) to++;
    out.push(i * PIECE - LAP, z, to * PIECE + LAP, z, PIECE / 2 + LAP, greenOf(of / 8));
  }
}
/** Would there be beds here, going by these shapes? 1 if so, -1 on a lawn, and 0 where neither is. */
function bedded(all: readonly number[]): (x: number, z: number) => number {
  const beds: number[] = [], lawns: number[] = [];
  for (let i = 0; i < all.length; i += SHAPE) if (isBedded(all[i + 5])) beds.push(i); else if (all[i + 5] < 16) lawns.push(i);
  const on = (list: number[], x: number, z: number) => list.some((i) => {
    const dx = all[i + 2] - all[i], dz = all[i + 3] - all[i + 1], t = ((x - all[i]) * dx + (z - all[i + 1]) * dz) / (dx * dx + dz * dz || 1);
    return t >= 0 && t <= 1 && Math.hypot(x - all[i] - t * dx, z - all[i + 1] - t * dz) <= all[i + 4];
  });
  return (x, z) => (on(beds, x, z) ? 1 : on(lawns, x, z) ? -1 : 0);
}
/** Clears the beds from under a thing and 12 ft round it. A lawn that it stands on stays. */
function swept({ x, z, w, d, turn }: { x: number; z: number; w: number; d: number; turn: number }, grows: (x: number, z: number) => number, out: number[]) {
  const c = Math.cos(turn), s = Math.sin(turn), run = w / 2 + 12, half = d / 2 + 12, n = Math.ceil(run / 32), at = (u: number, v = 0): P2 => [x + u * c - v * s, z + u * s + v * c];
  for (let i = 0, from = -1; i <= n; i++) {
    const on = i < n ? [-1, 0, 1].map((v) => grows(...at((((i + 0.5) / n) * 2 - 1) * run, v * half))) : [0], bare = Math.max(...on) > 0 && Math.min(...on) >= 0;
    if (bare && from < 0) from = i;
    if (!bare && from >= 0) { out.push(...at(((from / n) * 2 - 1) * run), ...at(((i / n) * 2 - 1) * run), half, codeOf(Way.Trodden, { square: true }) + SWEPT); from = -1; }
  }
}
/** Six numbers a shape: see SHAPE in core/ways.ts. */
export function* paintSteps(town: Pick<Town, 'radius' | 'homes' | 'beds' | 'free' | 'named' | 'urban' | 'stone' | 'parts' | 'streets' | 'lanes' | 'markets' | 'blocked' | 'floored' | 'pits'>): Generator<void, Float32Array<ArrayBuffer>> {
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
      out.push(p.x - run * Math.cos(p.turn), p.z - run * Math.sin(p.turn), p.x + run * Math.cos(p.turn), p.z + run * Math.sin(p.turn), p.d / 2 + LAP, codeOf(way, { square: true, stone: asField(town.stone ?? 0, Math.min(p.w, p.d)) }));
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
      out.push(from - LAP, z, to + LAP, z, d / 2 + LAP, codeOf(Number(key.split(' ')[0]), { square: true, stone: asField(town.stone ?? 0, Math.min(to - from, d)) }) + (town.beds && Number(key.split(' ')[0]) === Way.Trodden ? BEDDED : 0));
    }
  }
  // A great city has tens of thousands of stretches, so its streets bend in fewer and longer ones.
  const lay = ({ pts, width, way, over, stone, worn, ash, square }: Lane) => {
    const code = ash ? plotsOf(0, 0) - 8 : codeOf(way, { over, square, stone: square && (stone ?? 0) % 4 !== Rim.Field ? asField(stone ?? 0, width) : stone }) + (town.beds && way === Way.Trodden && !over && !worn ? BEDDED : 0);
    for (const run of runs(town, pts)) thinned(run, width, code, out, town.radius > 3000 ? width * 0.1 : undefined);
  };
  const markets = (late: boolean) => { for (const m of town.markets ?? []) if (m.way !== undefined && late === (m.way === Way.Trodden && m.sells !== undefined)) for (const [pts, width] of covers(m.ring)) lay({ pts, width, way: m.way, stone: asField(m.stone ?? 0, boxOf(m.ring).wide), worn: true }); };
  markets(false);
  for (const s of town.streets) { if (++n % 20 === 0) yield; if (!s.canal) lay({ ...s, way: s.way ?? Way.Dirt }); }
  for (const l of town.lanes) if (!l.worn && l.way !== Way.Plots) { if (++n % 20 === 0) yield; lay(l); }
  yield* gardens(town, out); // after the trodden ground, which lies as high
  markets(true); // these lie in quarters with trodden ground of their own, where cabbages grow
  for (const l of town.lanes) if (l.worn) lay(l);
  // Nothing grows round a named building, or along the foot of a wall.
  if (town.beds) { const grows = bedded(out); for (const p of [...(town.named ?? []).filter((n) => !n.rings), ...town.parts.filter((p) => p.shape === 'curtain')]) if (p.d < 60) swept(p, grows, out); else for (const v of [-1, 1]) swept({ ...p, x: p.x - v * (p.d / 4 + 6) * Math.sin(p.turn), z: p.z + v * (p.d / 4 + 6) * Math.cos(p.turn), d: p.d / 2 - 12 }, grows, out); }
  return new Float32Array(out);
}
/** Lines that cover some ground of any shape: one along its edge, which has the corners, and others side by side within. */
export function covers(ring: readonly P2[]): [pts: P2[], width: number][] {
  const { turn, x, z, wide } = boxOf(ring), c = Math.cos(turn), s = Math.sin(turn), width = Math.max(26, wide / 14), out: [P2[], number][] = [], n = ring.length;
  const local = ring.map(([px, pz]): P2 => [(px - x) * c + (pz - z) * s, (pz - z) * c - (px - x) * s]), world = ([u, v]: P2): P2 => [x + u * c - v * s, z + u * s + v * c];
  // The edge, moved in by half a line.
  const way = Math.sign(local.reduce((a, [px, pz], i) => a + px * local[(i + 1) % n][1] - local[(i + 1) % n][0] * pz, 0)), inner = (width / 2 - 2) * way;
  const rim = local.map(([px, pz], i): P2 => {
    const [ax, az] = local[(i + n - 1) % n], [bx, bz] = local[(i + 1) % n], l = Math.hypot(px - ax, pz - az) || 1, m = Math.hypot(bx - px, bz - pz) || 1, nx = -(pz - az) / l - (bz - pz) / m, nz = (px - ax) / l + (bx - px) / m, k = Math.max(0.5, (nx * nx + nz * nz) / 2); // farther in at a sharp corner
    return [px + (nx / k) * inner, pz + (nz / k) * inner];
  });
  // Lines are drawn round at their corners. With a point just before and after each, they are so by a few feet only.
  const close = rim.flatMap((p, i) => { const q = rim[(i + 1) % n], k = Math.min(0.4, 9 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)), at = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return [p, at(k), at(1 - k)]; });
  out.push([[...close.slice(1), close[0], close[1]].map(world), width]);
  for (let v = -wide / 2 + width; v < wide / 2 - width / 2; v += width * 0.8) {
    const hits = local.flatMap(([au, av], i) => { const [bu, bv] = local[(i + 1) % n]; return av > v !== bv > v ? [au + ((bu - au) * (v - av)) / (bv - av)] : []; }).sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > width * 1.2) out.push([([[hits[i] + width * 0.52, v], [(hits[i] + hits[i + 1]) / 2, v], [hits[i + 1] - width * 0.52, v]] as P2[]).map(world), width]);
  }
  return out;
}
