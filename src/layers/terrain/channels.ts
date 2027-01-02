// The valleys of rivers and lakes in the ground as it is drawn. Grown ground knows nothing of water: its hills and
// gullies would leave a river up on a ridge. Here the channel goes down to the recorded height of the water, which
// falls all the way to the sea, and the land beside it goes above that.
//
// Pure functions of position, so neighbouring tiles agree. prepare.ts applies them after growing, in the worker.
import { Biome, TILE_SAMPLES, type World, type XY } from '../../contracts';
import { milesOutside, type Pad } from '../../core/pad';
import { TILE_STRIDE, tileSize, type TileId } from '../../core/tiles';
import { Course } from '../water/course';

/** The shallowest tiles that are shaped. Those above hold the valleys that the bake cut. */
const FROM_DEPTH = 5;
/** Numbers a segment: both ends (x, y), half the width there, the water's height there. */
export const SEGMENT = 8;
/** What shapes a tile: stretches of river and shore, and the lakes. */
export interface Water { segments: Float64Array; lakes: { ring: XY[]; levelFt: number }[] }
const REACH = 8, FULL = 4;        // miles from the channel over which land is shaped, and shaped in full
const BANK_FT = 4, RISE = 10;     // the land beside water stands this much above it, and more for each mile away
const TIDE_FT = 25, NEAR_SEA = 3;  // how deep a river is in its mouth, where the sea shows through it, and feet above the sea from which it deepens
const TRACE_FT = 12;              // about how much of the shape of low land is left
const STEEP = 250, STEEPER = 400; // the most it climbs, in feet for each mile and for its square
/** Vertices of the drawn grid a tile side. quality.ts has the same grid for every device. */
const VERTICES = 48;
/** Miles of ground at the water's level on each side, so that no triangle with a corner on land crosses the water. */
const spareOf = (z: number) => Math.min(0.8, (1.5 * tileSize(z)) / VERTICES);

const CELL = 16;
const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Every stretch of river and lake shore, to be looked up by tile. */
export class Channels {
  /** Points along the water, four numbers each: x, y, half the width, the water's height. A segment runs from one to the
   *  next, and goes by the number of its first. The finer set comes first. */
  private readonly points: [Float64Array, Float64Array];
  private readonly cells = [new Map<string, number[]>(), new Map<string, number[]>()];
  private readonly lakes: { ring: XY[]; levelFt: number; box: [number, number, number, number] }[] = [];
  private readonly lap: number;
  private readonly columns: number;

  constructor(world: World) {
    const all: [number[], number[]] = [[], []];
    this.lap = world.meta.xMax - world.meta.xMin;
    this.columns = Math.ceil(this.lap / CELL);
    for (const l of world.lines) if (l.type === 'river' && l.points.length > 1) {
      const c = new Course(l, this.lap, { elevFt: () => 0 });
      for (const { from, to } of c.pieces()) {
        const n = Math.max(1, Math.ceil((to - from) / 0.25));
        const at = Array.from({ length: n + 1 }, (_, i) => c.place(from + ((to - from) * i) / n));
        for (let i = 0; i < n; i++) this.add(all[0], 0, at[i], at[i + 1]);
        this.add(all[1], 1, at[0], at[n]);
      }
    }
    for (const r of world.regions) if (r.type === 'lake') r.rings.forEach((ring, k) => {
      const own = r.levelsFt?.[k];
      if (own === undefined) return;
      const level = ring.map(([x, y]): XY => [x - Math.round((x - ring[0][0]) / this.lap) * this.lap, y]), xs = level.map((p) => p[0]), ys = level.map((p) => p[1]);
      this.lakes.push({ ring: level, levelFt: own, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
      const at = ([x, y]: XY) => ({ x, y, halfWidth: 0, own });
      ring.forEach((p, i) => { for (const set of [0, 1]) this.add(all[set], set, at(p), at(ring[(i + 1) % ring.length])); });
    });
    this.points = [new Float64Array(all[0]), new Float64Array(all[1])];
  }

  private add(all: number[], set: number, a: { x: number; y: number; halfWidth: number; own: number }, b: typeof a) {
    const bx = b.x - Math.round((b.x - a.x) / this.lap) * this.lap, n = all.length, follows = n && all[n - 4] === a.x && all[n - 3] === a.y && all[n - 2] === a.halfWidth && all[n - 1] === a.own;
    if (!follows) all.push(a.x, a.y, a.halfWidth, a.own);
    const k = all.length / 4 - 1;
    all.push(b.x, b.y, b.halfWidth, b.own);
    for (let i = Math.floor(Math.min(a.x, bx) / CELL); i <= Math.floor(Math.max(a.x, bx) / CELL); i++) {
      for (let j = Math.floor(Math.min(a.y, b.y) / CELL); j <= Math.floor(Math.max(a.y, b.y) / CELL); j++) {
        const key = this.key(i, j), list = this.cells[set].get(key);
        if (list) list.push(k); else this.cells[set].set(key, [k]);
      }
    }
  }

  private key(i: number, j: number) { return `${((i % this.columns) + this.columns) % this.columns}/${j}`; }

  /** The water that shapes a tile, its border included. Undefined where there are none. */
  near({ z, tx, ty }: TileId): Water | undefined {
    if (z < FROM_DEPTH) return undefined;
    const set = z < SPARSE_DEPTH ? 1 : 0, all = this.points[set], s = tileSize(z), more = REACH + spareOf(z) + 1 + s / 64, found = new Set<number>();
    const x0 = tx * s - more, x1 = (tx + 1) * s + more, y0 = ty * s - more, y1 = (ty + 1) * s + more, mid = (x0 + x1) / 2;
    // One cell more each way: the last column of a lap is narrower than the rest.
    for (let i = Math.floor(x0 / CELL) - 1; i <= Math.floor(x1 / CELL) + 1; i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
      for (const k of this.cells[set].get(this.key(i, j)) ?? []) found.add(k);
    }
    const out: number[] = [];
    for (const k of [...found].sort((a, b) => a - b)) {
      const [ax, ay, aWide, aFt, bx, by, bWide, bFt] = all.subarray(k * 4, k * 4 + 8), shift = Math.round((mid - ax) / this.lap) * this.lap;
      const g = [ax + shift, ay, bx - Math.round((bx - ax) / this.lap) * this.lap + shift, by, aWide, bWide, aFt, bFt];
      const wide = Math.max(g[4], g[5]);
      if (Math.max(g[0], g[2]) + wide < x0 || Math.min(g[0], g[2]) - wide > x1 || Math.max(g[1], g[3]) + wide < y0 || Math.min(g[1], g[3]) - wide > y1) continue;
      out.push(...g);
    }
    const lakes = this.lakes.flatMap(({ ring, levelFt, box: [west, south, east, north] }) => {
      const shift = Math.round((mid - (west + east) / 2) / this.lap) * this.lap;
      return west + shift < x1 && east + shift > x0 && south < y1 && north > y0 ? [{ ring: ring.map(([x, y]): XY => [x + shift, y]), levelFt }] : [];
    });
    return out.length || lakes.length ? { segments: new Float64Array(out), lakes } : undefined;
  }
}

const N = TILE_STRIDE, CELLS = TILE_SAMPLES - 1;
const BLOCK = 8;
/** From this depth on, the shape of the land is worked out at every 4th sample, and only the channel at each one. */
const SPARSE_DEPTH = 10, SPARSE = 4, LATTICE = CELLS / SPARSE + 3;
const GONE = 5000; // feet by which land out of reach may pass its limits

/** Both limits fade into the ground's own shape towards the end of their reach: the bank sinks, the side steepens. */
function slackFt(off: number): number {
  const gone = off <= FULL ? 0 : (off - FULL) / (REACH - FULL);
  return gone < 1 ? Math.min(GONE, (300 * gone) / (1 - gone)) : GONE;
}

/** What water asks of the land at a point: the edge of the nearest channel is `off` miles away, land lies above `bank`
 *  and below `high`. */
const ask = { off: 0, bank: 0, high: 0 };
function listen(x: number, y: number, segments: Float64Array, near: ArrayLike<number>, count: number, spare: number) {
  let least = REACH, high = GONE * 10, sum = 0, total = 0;
  for (let i = 0; i < count; i++) {
    const k = near[i], ax = segments[k], ay = segments[k + 1], dx = segments[k + 2] - ax, dy = segments[k + 3] - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), ex = x - ax - t * dx, ey = y - ay - t * dy;
    const off = Math.sqrt(ex * ex + ey * ey) - spare - segments[k + 4] - (segments[k + 5] - segments[k + 4]) * t;
    if (off >= REACH) continue;
    if (off < least) least = off;
    const water = segments[k + 6] + (segments[k + 7] - segments[k + 6]) * t;
    // The water beside a point is that of the nearest stretch, and turns gradually into the next one's.
    const weight = 1 / (Math.max(0, off) + 0.2) ** 4;
    sum += water * weight; total += weight;
    const wide = segments[k + 4] + (segments[k + 5] - segments[k + 4]) * t, under = -off - spare; // miles in from the true bank
    const deep = water < NEAR_SEA && under > 0 ? TIDE_FT * (1 - water / NEAR_SEA) * Math.min(1, under / (0.2 * wide)) : 0;
    // Level ground beside the channel stays above the sea, which would stand over the banks there, and the more so the coarser the tile.
    const side = off <= 0 ? (under > 0 || segments[k + 4] === 0 ? water - 1 - deep : Math.max(water - 1, 1)) : water + BANK_FT + 1 + STEEP * off + STEEPER * off * off + slackFt(off);
    if (side < high) high = side;
  }
  ask.off = least; ask.bank = total ? sum / total + BANK_FT + RISE * Math.max(0, least) - slackFt(least) : -GONE * 10; ask.high = high;
}

const offs = new Float32Array(LATTICE * LATTICE), banks = new Float32Array(LATTICE * LATTICE), highs = new Float32Array(LATTICE * LATTICE);

/** What lakeFloors() says of a sample outside every lake. */
export const DRY = GONE * 10;
/** The bed of every sample inside a lake, a little under its water, and DRY elsewhere. */
export function lakeFloors(lakes: Water['lakes'], west: number, north: number, step: number): Float32Array | null {
  if (!lakes.length) return null;
  const floor = new Float32Array(N * N).fill(DRY), cuts: number[] = [];
  for (const { ring, levelFt } of lakes) for (let r = 0; r < N; r++) {
    const y = north - (r - 1) * step;
    cuts.length = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[j];
      if (ay > y !== by > y) cuts.push(((bx - ax) * (y - ay)) / (by - ay) + ax);
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const last = Math.min(N - 1, Math.floor((cuts[i + 1] - west) / step + 1));
      for (let c = Math.max(0, Math.ceil((cuts[i] - west) / step + 1)); c <= last; c++) floor[r * N + c] = Math.min(floor[r * N + c], levelFt - 1);
    }
  }
  return floor;
}

/** Shapes the heights of a tile. Every bank is raised before any channel is cut, so the order of segments is nothing. */
export function carve({ z, tx, ty }: TileId, { segments, lakes }: Water, biome: Uint8Array, from: Float32Array, pads: Pad[]): Float32Array {
  const out = from.slice(), size = tileSize(z), step = size / CELLS, spare = spareOf(z), west = tx * size, north = (ty + 1) * size;
  const near = new Int32Array(segments.length / SEGMENT), sparse = z >= SPARSE_DEPTH, close = sparse ? 2 * SPARSE * step + 0.1 : REACH;
  if (sparse) {
    near.forEach((_, i) => { near[i] = i * SEGMENT; });
    for (let r = 0; r < LATTICE; r++) for (let c = 0; c < LATTICE; c++) {
      listen(west + (c - 1) * SPARSE * step, north - (r - 1) * SPARSE * step, segments, near, near.length, spare);
      const k = r * LATTICE + c;
      offs[k] = ask.off; banks[k] = ask.bank; highs[k] = ask.high;
    }
  }
  const floor = lakeFloors(lakes, west, north, step);
  for (let r0 = 0; r0 < N; r0 += BLOCK) for (let c0 = 0; c0 < N; c0 += BLOCK) {
    const r1 = Math.min(N, r0 + BLOCK), c1 = Math.min(N, c0 + BLOCK);
    const mx = west + ((c0 + c1 - 1) / 2 - 1) * step, my = north - ((r0 + r1 - 1) / 2 - 1) * step, far = (BLOCK / 2) * step * Math.SQRT2 + spare + close;
    let count = 0;
    for (let k = 0; k < segments.length; k += SEGMENT) {
      const ax = segments[k], ay = segments[k + 1], dx = segments[k + 2] - ax, dy = segments[k + 3] - ay;
      const t = Math.min(1, Math.max(0, ((mx - ax) * dx + (my - ay) * dy) / (dx * dx + dy * dy || 1))), ex = mx - ax - t * dx, ey = my - ay - t * dy;
      const reach = far + Math.max(segments[k + 4], segments[k + 5]);
      if (ex * ex + ey * ey < reach * reach) near[count++] = k;
    }
    if (!count && !sparse && !floor) continue;
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
      const n = r * N + c, b = biome[n];
      if (b === Biome.Ocean || b === Biome.Shallows) continue;
      if (floor && floor[n] < DRY) { out[n] = floor[n]; continue; }
      const x = west + (c - 1) * step, y = north - (r - 1) * step;
      let bank: number, high: number, off: number;
      if (sparse) {
        const u = (c - 1) / SPARSE + 1, v = (r - 1) / SPARSE + 1, i = Math.floor(u), k = Math.floor(v) * LATTICE + i, fu = u - i, fv = v - Math.floor(v);
        const read = (a: Float32Array) => (a[k] * (1 - fu) + a[k + 1] * fu) * (1 - fv) + (a[k + LATTICE] * (1 - fu) + a[k + LATTICE + 1] * fu) * fv;
        bank = read(banks); off = read(offs);
        if (count && off < close - SPARSE * step) { listen(x, y, segments, near, count, spare); high = ask.high; } else high = read(highs);
      } else {
        listen(x, y, segments, near, count, spare);
        ({ off, bank, high } = ask);
      }
      let h = from[n];
      // Low land keeps a trace of its shape on top of the bank, so that it is no flat shelf. Less so by the water.
      const trace = 0.5 + TRACE_FT * Math.min(1, Math.max(0, off));
      if (bank + 6 * trace <= h && high >= h) continue;
      // A landmark lays its own water and banks, on ground that must stay where it is.
      // Where the lake's outline is known, samples of it beyond the shore are coarse leftovers: that is land.
      let lift = b === Biome.Lake && !floor ? 0 : 1, inside = false;
      for (const p of pads) {
        const miles = milesOutside(p.ring, x, y);
        inside ||= !miles;
        lift *= ease((miles - p.bank[1]) / 0.6);
      }
      if (inside) continue;
      const under = (bank - h) / trace;
      h += trace * (under > 30 ? under : Math.log1p(Math.exp(under))) * lift;
      out[n] = Math.min(h, high);
    }
  }
  return out;
}
