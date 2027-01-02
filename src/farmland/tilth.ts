// How much of the ground is worked, at any place. Each settlement has the fields its people need to eat, by their
// number (`need` in world/farming.json). Between the settlements the land is worked as far as it is lived in
// (settlements/lived.ts): farm touches farm round the great cities, and on the frontier each farm is a clearing of its own.
//
// Plain sums on plain data, as they run in the terrain's workers as well as on the page.
import farming from '../../world/farming.json';
import cities from '../../world/cities.json';
import { Biome, FEET_PER_MILE, type Line, type Place, type Region, type World, type XY } from '../contracts';
import { FIELD, middleAt, PARCEL, unbend } from './plots';
import { bareFt, livedIn, type Lived } from '../layers/settlements/lived';
import { LONE } from '../layers/settlements/lone-places';
import { TOWERS } from '../layers/settlements/signal-places';
import { radiusFt } from '../layers/settlements/size';

const ACRES_PER_SQUARE_MILE = FEET_PER_MILE ** 2 / 43_560;
/** Who farms in a way of their own, or not at all. */
const OTHERS = new Set(['aiel', 'ogier', 'shadow', 'tuathaan', 'travelers']);
/** How many people a place feeds. */
export function peopleOf(p: Pick<Place, 'id' | 'type' | 'importance' | 'status' | 'culture'>): number {
  if (p.status !== 'inhabited' || OTHERS.has(p.culture)) return 0;
  const told = (cities as Record<string, { people?: number }>)[p.id]?.people;
  if (told) return told;
  if (p.type === 'city') return 120_000 * (radiusFt(p as Place) / 6700) ** 2;
  return (farming.people as unknown as Record<string, number[]>)[p.type]?.[p.importance - 1] ?? 0;
}
/** Square miles of worked ground that so many people need. */
export const needOf = (people: number): number => (people * farming.need.acresPerHead) / ACRES_PER_SQUARE_MILE;

const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
/** Nearly all of the ground is worked beside a town, and less and less from half of `reach` on, out to one and a half times that. */
const SOLID = 0.5, GONE = 1.5, BEST = 0.94;
const falls = (d: number) => BEST * (1 - ease((d - SOLID) / (GONE - SOLID)));
/** Square miles worked round a place whose reach is one mile. */
const WITHIN = (() => { let sum = 0; for (let i = 0; i < 600; i++) { const d = ((i + 0.5) / 600) * GONE; sum += 2 * Math.PI * d * falls(d) * (GONE / 600); } return sum; })();
/** Within so many miles lie a place's own fields. `r`: to the edge of its houses. */
export const reachOf = (people: number, r: number): number => Math.sqrt((needOf(people) + Math.PI * r * r * BEST) / WITHIN);

interface Ring { x: number; y: number; r: number }
/** A place with fields, or one that keeps its surroundings bare (reach 0). `clear`: where there are houses and no fields. */
interface Patch extends Ring { reach: number; clear: Ring[] }
/** What of the world this needs. Small enough to send to a worker. */
export interface Farmed { /** The map's western edge, and the way round the world from there. */ west: number; lap: number; patches: Patch[]; lived: Pick<World, 'places' | 'lines' | 'regions'> }
export function farmedOf({ places, lines, regions, meta }: World): Farmed {
  const lap = meta.xMax - meta.xMin;
  return {
    west: meta.xMin, lap,
    patches: [...TOWERS.map(({ pos: [x, y] }): Patch => ({ x, y, r: 0.034, reach: 0, clear: [{ x: 0, y: 0, r: 0.034 }] })), ...places.flatMap((p) => {
      const people = peopleOf(p), bare = bareFt(p.id) / FEET_PER_MILE;
      if (!people && !bare) return [];
      const r = radiusFt(p) / FEET_PER_MILE, [px, py] = meta.relief?.cities?.[p.id] ?? p.pos, [ex, sz] = LONE[p.id]?.from ?? [0, 0], x = px + ex / FEET_PER_MILE, y = py - sz / FEET_PER_MILE;
      const open = (cities as Record<string, { open?: boolean }>)[p.id]?.open; // the fields of an open city begin inside its walls
      const clear = (farming.keepClear as unknown as Record<string, { circles: number[][] }>)[p.id]?.circles.map(([east, south, far]) => ({ x: east / FEET_PER_MILE, y: -south / FEET_PER_MILE, r: far / FEET_PER_MILE }));
      const patch: Patch = { x, y, r: r + bare, reach: people ? reachOf(people, r + bare) : 0, clear: clear ?? (open ? [] : [{ x: 0, y: 0, r: r + bare }]) };
      return [-lap, 0, lap].map((by) => ({ ...patch, x: x + by })).filter((q) => q.x > meta.xMin - 100 && q.x < meta.xMax + 100);
    })],
    lived: {
      places: places.map(({ id, type, pos, status }) => ({ id, type, pos, status }) as Place),
      lines: lines.filter((l) => l.type === 'road').map(({ id, type, points }) => ({ id, type, points }) as Line),
      regions: regions.map(({ id, type, rings }) => ({ id, type, rings }) as Region),
    },
  };
}

const dice = (i: number, j: number, k: number) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 23, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

/** Somebody's ground in open country: where the houses stand, how far those and the fields reach, in miles, and which way the
 *  field lies that a farm stands in: radians north of east. */
export interface Stead { x: number; y: number; built: number; r: number; turn: number; kind: 'village' | 'hamlet' | 'farm' }
/** Miles across a cell of open country, which holds one stead at most. */
export const STEAD = 0.5;
/** How many there are to a square of four miles, by how settled the land is: nobody, rare, scattered, regular, dense. */
const PER = { village: [0, 0.06, 0.3, 0.7, 1.3], hamlet: [0, 0.1, 0.6, 1.4, 3.5], farm: [0, 2.2, 9, 20, 64] } as const;
const SQUARE = (4 / STEAD) ** 2;
const MILES = { village: reachOf(300, 0.07), hamlet: reachOf(60, 0.03), farm: 0.2 } as const;
/** How much is worked in all where the single steads don't show, as seen from afar: what those below come to on average,
 *  by how settled the land is. */
const SHARES = [[0, 0], [0.7, 0.01], [1.5, 0.06], [2.2, 0.13], [3, 0.2], [3.3, 0.37], [3.6, 0.58], [4, 0.82]] as const;
function share(level: number): number {
  const k = Math.max(1, SHARES.findIndex(([l]) => l >= level)), [a, n] = SHARES[k - 1], [b, m] = SHARES[k];
  return n + ((m - n) * (level - a)) / (b - a);
}

const TAU = Math.PI * 2;
/** Points closer together than so many miles show single steads. */
const FINE = 0.15;
const LATTICE = 4; // miles between the points at which lived.ts is asked
/** Most places a cache holds before it starts again. */
const MOST = 60_000;

export class Tilth {
  private readonly levels = new Map<string, number>();
  private readonly steads = new Map<string, Stead | null>();
  private roads: Map<string, [number, number, number, number][]> | null = null;
  constructor(private readonly world: Farmed, private readonly lived: Pick<Lived, 'level'> = livedIn(world.lived)) {}
  /** How settled the land is, smoothly. */
  level(x: number, y: number, step: number = LATTICE): number {
    const u = x / step, v = y / step, i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j;
    const at = (a: number, b: number) => {
      const key = `${step}/${a}/${b}`;
      let n = this.levels.get(key);
      if (n === undefined) { if (this.levels.size > MOST) this.levels.clear(); this.levels.set(key, (n = this.lived.level(this.round([a * step, b * step])))); }
      return n;
    };
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  }
  private round([x, y]: XY): XY { const { west, lap } = this.world; return [x - Math.floor((x - west) / lap) * lap, y]; }

  /** The nearest point of a road within `most` miles. */
  private road(x: number, y: number, most: number): XY | null {
    if (!this.roads) {
      this.roads = new Map();
      for (const l of this.world.lived.lines) for (let k = 1; k < l.points.length; k++) {
        const [ax, ay] = l.points[k - 1], [bx, by] = l.points[k];
        if (Math.abs(bx - ax) > this.world.lap / 2) continue;
        const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2)), seen = new Set<string>();
        for (let c = 0; c <= n; c++) seen.add(`${Math.floor((ax + ((bx - ax) * c) / n) / 4)}/${Math.floor((ay + ((by - ay) * c) / n) / 4)}`);
        for (const key of seen) { const list = this.roads.get(key); if (list) list.push([ax, ay, bx, by]); else this.roads.set(key, [[ax, ay, bx, by]]); }
      }
    }
    let best: XY | null = null, least = most;
    for (const [ax, ay, bx, by] of this.roads.get(`${Math.floor(x / 4)}/${Math.floor(y / 4)}`) ?? []) {
      const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + t * dx, py = ay + t * dy, d = Math.hypot(px - x, py - y);
      if (d < least) { least = d; best = [px, py]; }
    }
    return best;
  }
  private stead(i: number, j: number): Stead | null {
    const key = `${i}/${j}`, known = this.steads.get(key);
    if (known !== undefined) return known;
    if (this.steads.size > MOST) this.steads.clear();
    let x = (i + 0.15 + 0.7 * dice(i, j, 1)) * STEAD, y = (j + 0.15 + 0.7 * dice(i, j, 2)) * STEAD, left = dice(i, j, 3) * SQUARE, out: Stead | null = null;
    const level = this.level(x, y), l = Math.min(3, Math.floor(level));
    if (level > 0) for (const kind of ['village', 'hamlet', 'farm'] as const) {
      const n = PER[kind][l] + (PER[kind][l + 1] - PER[kind][l]) * (level - l);
      left -= n;
      if (left >= 0) continue;
      const road = kind !== 'farm' && dice(i, j, 4) < 0.75 ? this.road(x, y, 0.45) : null; // villages lie on the road where one comes by
      if (road) { const a = dice(i, j, 5) * Math.PI * 2; x = road[0] + 0.035 * Math.cos(a); y = road[1] + 0.035 * Math.sin(a); }
      const big = dice(i, j, 6), mid = { u: 0, v: 0 }; // the larger it is, the more it has under the plough
      middleAt(x, y, mid);
      const [fx, fy] = unbend(mid.u, mid.v), [ex, ey] = unbend(mid.u + 0.01, mid.v);
      if (kind === 'farm') { x = fx; y = fy; } // in the middle of a field that is left to grass
      out = { x, y, kind, built: (kind === 'village' ? 330 + 230 * big : kind === 'hamlet' ? 170 + 60 * big : 60) / FEET_PER_MILE, r: MILES[kind] * (0.85 + 0.3 * big), turn: Math.atan2(ey - fy, ex - fx) };
      break;
    }
    this.steads.set(key, out);
    return out;
  }
  /** Everyone who lives in a stretch of open country. Places of the books are not among them. */
  steadsIn(x0: number, y0: number, x1: number, y1: number): Stead[] {
    const out: Stead[] = [];
    for (let i = Math.floor(x0 / STEAD) - 1; i <= Math.floor(x1 / STEAD) + 1; i++) for (let j = Math.floor(y0 / STEAD) - 1; j <= Math.floor(y1 / STEAD) + 1; j++) { const s = this.stead(i, j); if (s && s.x >= x0 && s.x < x1 && s.y >= y0 && s.y < y1) out.push(s); }
    return out;
  }
  /** 0 to 1: how much of the ground is worked, for `n` by `n` points `step` miles apart, row by row from the north-west one. */
  raster(west: number, north: number, step: number, n: number, bare: readonly Ring[] = []): Float32Array {
    if (step >= FINE) return this.spread(west, north, step, n, bare);
    // Close by, each field has one answer: what holds at its middle. So none is worked up to some line across it, and
    // no farm shows as a round spot. A little farther off the same goes for each parcel.
    const near = step < 0.02, cuts = near ? FIELD : PARCEL, more = Math.ceil((near ? 0.3 : 0.85) / step), wide = n + more * 2, all = this.spread(west - more * step, north + more * step, step, wide, bare), out = new Float32Array(n * n), mid = { u: NaN, v: NaN };
    if (all.every((v) => v === 0)) return out;
    // And none at all that somebody's houses stand in.
    const yards = new Set<string>();
    if (near) for (const s of this.steadsIn(west - 0.4, north - (n - 1) * step - 0.4, west + (n - 1) * step + 0.4, north + 0.4)) {
      for (let r = 0; r <= s.built; r += 0.012) for (let a = 0; a < TAU; a += Math.min(TAU, 0.012 / Math.max(r, 1e-6))) { middleAt(s.x + r * Math.cos(a), s.y + r * Math.sin(a), mid); yards.add(`${mid.u}/${mid.v}`); }
    }
    let u = NaN, v = NaN, value = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      middleAt(west + c * step, north - r * step, mid, cuts);
      if (mid.u !== u || mid.v !== v) { ({ u, v } = mid); const [x, y] = unbend(u, v); value = yards.has(`${u}/${v}`) ? 0 : all[(r0(north - y) + more) * wide + r0(x - west) + more] ?? 0; }
      out[r * n + c] = value;
    }
    return out;
    function r0(miles: number) { return Math.min(n + more - 1, Math.max(-more, Math.round(miles / step))); }
  }
  private spread(west: number, north: number, step: number, n: number, bare: readonly Ring[]): Float32Array {
    const out = new Float32Array(n * n), fine = step < FINE, lattice = Math.max(LATTICE, step * 16), side = (n - 1) * step;
    for (let r = 0; r < n; r++) for (let c = 0; c < n;) { // along each stretch between two points of the lattice
      const y = north - r * step, x = west + c * step, to = (Math.floor(x / lattice) + 1) * lattice, a = this.level(x, y, lattice), b = this.level(to, y, lattice);
      for (; c < n && west + c * step < to; c++) { const level = a + ((b - a) * (west + c * step - x)) / (to - x); out[r * n + c] = fine ? 0.9 * ease((level - 3) / 1.3) : share(level); }
    }
    /** Calls back for each point of the square within `far` of a place. */
    const round = (x: number, y: number, far: number, put: (i: number, d: number) => void) => {
      const c0 = Math.max(0, Math.ceil((x - far - west) / step)), c1 = Math.min(n - 1, Math.floor((x + far - west) / step));
      const r0 = Math.max(0, Math.ceil((north - y - far) / step)), r1 = Math.min(n - 1, Math.floor((north - y + far) / step));
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const d = Math.hypot(west + c * step - x, north - r * step - y); if (d < far) put(r * n + c, d); }
    };
    if (fine) for (const s of this.steadsIn(west - 2, north - side - 2, west + side + 2, north + 2)) round(s.x, s.y, s.r * GONE, (i, d) => { out[i] = Math.max(out[i], falls(d / s.r)); });
    const near = this.world.patches.filter((p) => { const far = Math.max(p.reach * GONE, p.r * 1.2) + 0.1; return p.x > west - far && p.x < west + side + far && p.y < north + far && p.y > north - side - far; });
    // Seen coarsely, a village's few fields cover only a part of the ground between two points.
    for (const p of near) round(p.x, p.y, p.reach * GONE, (i, d) => { out[i] = Math.max(out[i], falls(d / p.reach) * Math.min(1, (1.4 * p.reach) / step)); });
    for (const p of near) for (const c of p.clear) if (fine || c.r > step * 2) { const hem = Math.max(0.012, c.r * 0.08); round(p.x + c.x, p.y + c.y, c.r + hem, (i, d) => { out[i] *= ease((d - c.r) / hem); }); }
    if (fine) for (const c of bare) round(c.x, c.y, c.r + 0.02, (i, d) => { out[i] *= ease((d - c.r) / 0.02); });
    if (step < 0.02) for (const s of this.steadsIn(west - 1, north - side - 1, west + side + 1, north + 1)) round(s.x, s.y, s.built, (i) => { out[i] = 0; });
    return out;
  }
}

/** Where nobody can plough: 0. Steep slopes are left to grass and trees. */
const BARREN = new Set<Biome>([Biome.Ocean, Biome.Shallows, Biome.Lake, Biome.Beach, Biome.Swamp, Biome.Rock, Biome.Snow, Biome.Desert, Biome.Blight, Biome.BlastedLands, Biome.Drowned, Biome.Ice]);
export const canPlough = (b: Biome): boolean => !BARREN.has(b);
export const levelEnough = (slope: number): number => 1 - ease((slope - 0.14) / 0.16);
