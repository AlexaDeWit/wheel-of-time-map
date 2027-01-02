// The side streets of a great city that grew without a plan: quarters that each have their own direction and their own closeness,
// like pieces of a quilt. And the streets of a hill town, which wind up round its top. Pure, like plan.ts. Feet from the
// town's middle, x east and z south.
import { Way } from '../../core/ways';
import { Use, type P2 } from './basics';
import { boxOf, over, type Market } from './grown';
import type { Builder, Street } from './plan';
import { seeded, type Rng } from './random';
import { goRound, groundFor } from './squares';

const TAU = Math.PI * 2;
/** About how wide a quarter is. */
const CITY = 2500;

/** Ground without houses: all within `r` feet of a line from `a` to `b`. */
export interface Park { a: P2; b: P2; r: number }
export const inPark = ({ a: [ax, az], b: [bx, bz], r }: Park, x: number, z: number, more = 0) => {
  const room = r + more + 1;
  if (x < Math.min(ax, bx) - room || x > Math.max(ax, bx) + room || z < Math.min(az, bz) - room || z > Math.max(az, bz) + room) return false; // as most are
  const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz) < r + more;
};

/** The part of a polygon on the near side of the line halfway between its own seed and another. */
export function nearer(shape: P2[], [ax, az]: P2, [bx, bz]: P2, side: number, sides: number[]): [P2[], number[]] {
  const nx = bx - ax, nz = bz - az, most = (bx * bx + bz * bz - ax * ax - az * az) / 2, out: P2[] = [], from: number[] = [];
  const over = ([x, z]: P2) => x * nx + z * nz - most;
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length], u = over(p), v = over(q);
    if (u <= 0) { out.push(p); from.push(sides[i]); }
    if (u <= 0 !== v <= 0) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); from.push(u <= 0 ? side : sides[i]); }
  });
  return [out, from];
}

export interface Quilted { streets: Street[]; parks: Park[]; markets: Market[] }
/** What to quilt with, if it isn't the New City of Caemlyn: how wide a quarter is, feet between two of its streets and to the back of
 *  its plots, how wide those round it, those in it and its lanes are, how far all of them sway, and whether there are squares and parks. */
export interface Cloth { quarter: number; space: readonly [number, number]; deep: number; widths: readonly [number, number, number]; way: Way; rng: Rng; sway: number; squares: boolean }
/** Or, for a city whose own plan says where the land is, so that `within` is asked and the map is not: how a quarter is turned, feet between
 *  two of its streets, how much of each is garden, and where a market may go. */
export interface Quarters { turn(at: P2, random: number): number; space: number; bare: number; market(ring: readonly P2[]): boolean }
/** Streets for all the ground that `within` allows, out to `reach`. `loose` is 0 where the city is most crowded and 1 where it is least. */
export function* quilt(b: Builder, reach: number, within: (x: number, z: number) => boolean, loose: (x: number, z: number) => number, how?: Cloth | Quarters): Generator<void, Quilted> {
  const cloth = how && 'quarter' in how ? how : undefined, own = how && 'turn' in how ? how : undefined;
  const rng = cloth?.rng ?? b.rng, between = (p: number, q: number) => p + (q - p) * rng(), QUARTER = cloth?.quarter ?? CITY, scale = QUARTER / CITY, [round, inside, lane] = cloth?.widths ?? [34, 20, 16], sway = cloth?.sway ?? 1, n = Math.ceil(reach / QUARTER) + 1, seeds = new Map<string, P2>(), streets: Street[] = [], parks: Park[] = [], markets: Market[] = [], p = Array.from({ length: 4 }, () => rng() * TAU);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) seeds.set(`${i}/${j}`, [(i + 0.5 * (j & 1) + between(-0.36, 0.36)) * QUARTER, (j + between(-0.36, 0.36)) * QUARTER]);
  const lanes = cloth ? 0.4 : 1;
  /** Nothing runs quite straight, and neighbours bend alike. */
  const bent = ([x, z]: P2): P2 => [x + sway * (150 * Math.sin(z / 1700 / sway + p[0]) + 60 * Math.sin((x + z) / 900 / sway + p[1])), z + sway * (150 * Math.sin(x / 1900 / sway + p[2]) + 60 * Math.sin((x - z) / 1000 / sway + p[3]))];
  const lay = (a: P2, c: P2, width: number, deep: number, bare: number) => {
    const steps = Math.max(2, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / (cloth ? 60 : 110)));
    let run: P2[] = [];
    const end = () => { if (run.length > 1) streets.push({ pts: run, width, canal: false, way: cloth?.way ?? Way.Paved, deep, bare }); run = []; };
    const on = (t: number) => bent([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]);
    /** The last point of a street, between a step that is inside and the next, which isn't. */
    const edge = (inside: number, out: number): P2 => { for (let k = 0; k < 6; k++) { const t = (inside + out) / 2; if (within(...on(t))) inside = t; else out = t; } return on(inside); };
    for (let i = 0, was = false; i <= steps; i++) {
      const q = on(i / steps), is = within(...q) && (!!own || !b.set.blocked(...q));
      // A street that only came near an avenue would end behind the houses there.
      if (own && i && is !== was) run.push(is ? edge(i / steps, (i - 1) / steps) : edge((i - 1) / steps, i / steps));
      if (is) run.push(q); else end();
      was = is;
    }
    end();
  };
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const seed = seeds.get(`${i}/${j}`)!, turn = own ? own.turn(bent(seed), rng()) : rng() * Math.PI, dice = rng(), far = between(0.25, 0.75);
    if (!within(...bent(seed)) && ![0, 1, 2, 3, 4, 5].some((k) => within(...bent([seed[0] + 1100 * scale * Math.cos(k), seed[1] + 1100 * scale * Math.sin(k)])))) continue;
    yield;
    let shape: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): P2 => [seed[0] + u * 2 * QUARTER, seed[1] + v * 2 * QUARTER]), sides = [-1, -1, -1, -1];
    for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const other = (u || v) && seeds.get(`${i + u}/${j + v}`); if (other) [shape, sides] = nearer(shape, seed, other, (i + u + n) * 1000 + j + v + n, sides); }
    const roomy = Math.min(1, Math.max(0, loose(...bent(seed)))), space = own?.space ?? (cloth ? between(...cloth.space) : 280 + 420 * roomy), deep = cloth?.deep ?? Math.min(190, (space - 20) / 2 - 8), bare = own?.bare ?? 0.14 + 0.66 * roomy;
    shape.forEach((a, k) => { if (sides[k] > (i + n) * 1000 + j + n || sides[k] < 0) lay(a, shape[(k + 1) % shape.length], round, deep, bare * 0.7); });
    const mid = bent(seed);
    if (cloth && !cloth.squares) { /* houses, right through */ } else if (dice < 0.07 && roomy > 0.25 && within(...mid)) { // a park takes the heart of some quarters
      const long = between(200, 420);
      const wide = between(300, 430), along: P2 = [long * Math.cos(turn), long * Math.sin(turn)];
      if (b.ground.free(...mid, 2 * (long + wide), 2 * wide, turn)) parks.push({ a: [mid[0] - along[0], mid[1] - along[1]], b: [mid[0] + along[0], mid[1] + along[1]], r: wide });
    } else if (dice < 0.22 && within(...mid) && b.ground.free(...mid, 380, 280, turn)) { // and a market others
      const dice = seeded((i + n) * 1009 + j + n), ring = groundFor(dice, mid, turn, 260 + 140 * dice(), 170 + 100 * dice());
      if (!own || own.market(ring)) {
        markets.push({ ring, turn: boxOf(ring).turn, chief: false });
        for (const [x, z] of over(ring, 14)) b.ground.take(x, z, 20, 20, 0);
      }
    }
    const c = Math.cos(turn), s = Math.sin(turn), along = shape.map(([x, z]) => x * c + z * s), across = shape.map(([x, z]) => z * c - x * s), lo = Math.min(...across), hi = Math.max(...across);
    let last: [from: number, to: number, at: number] | undefined;
    for (let v = lo + space * far; v < hi; v += space) {
      const cuts = shape.flatMap((_, k) => { const m = (k + 1) % shape.length, d = across[m] - across[k]; return across[k] < v !== across[m] < v ? [along[k] + ((along[m] - along[k]) * (v - across[k])) / d] : []; }).sort((x, y) => x - y);
      if (cuts.length < 2) continue;
      const at = (u: number, w: number): P2 => [u * c - w * s, u * s + w * c], [from, to] = cuts;
      lay(at(from, v), at(to, v), inside, deep, bare);
      // Lanes through to the next street, never in line with each other.
      if (last) for (let u = Math.max(from, last[0]) + between(150, 600) * lanes; u < Math.min(to, last[1]) - 120 * lanes; u += (between(450, 900) + 500 * roomy) * lanes) lay(at(u, last[2]), at(u, v), lane, deep, Math.min(0.9, bare * 1.35));
      last = [from, to, v];
    }
  }
  return { streets: goRound(streets, markets), parks, markets };
}

/** Streets that wind from a wall up to the top, all the same way round, with others that follow the hill between them. `out` and
 *  `top` are how far from the middle they begin and end, along x, and `squash` is how much less far along z. */
export function* spiral(b: Builder, out: number, top: number, squash: number, within: (x: number, z: number) => boolean): Generator<void, Street[]> {
  const streets: Street[] = [], ARMS = 9, p = [b.rng() * TAU, b.rng() * TAU];
  /** The hill is not quite round, and less so farther down. */
  const at = (r: number, a: number): P2 => { const k = Math.min(1, (r - top) / (out - top)), q = r * (1 + 0.07 * k * (1 - k) * 4 * Math.sin(3 * a + p[0])); return [q * Math.cos(a), q * Math.sin(a) * (1 + (squash - 1) * k)]; };
  const cut = (pts: P2[], width: number, deep: number, gap: number) => {
    let run: P2[] = [];
    const end = () => { if (run.length > 2) { streets.push({ pts: run, width, canal: false, way: Way.Paved, deep, gap }); if (width >= 30) b.lane(run, width + 130, Way.Trodden); } run = []; };
    for (const q of pts) if (within(...q) && !b.set.blocked(...q)) run.push(q); else end();
    end();
  };
  for (let k = 0; k < ARMS; k++) {
    yield;
    const from = (k + b.between(-0.2, 0.2)) / ARMS * TAU, pts: P2[] = [];
    for (let r = out, a = from; r > top; ) { pts.push(at(r, a)); const step = 110; a += (step * 0.86) / r; r -= step * 0.51; }
    cut(pts, 30, 140, 8);
  }
  for (let r = top + 120; r < out; r += b.between(430, 620)) {
    yield;
    const n = Math.round((r * TAU) / 110), ring = Array.from({ length: n + 1 }, (_, i) => at(r, (i / n) * TAU + p[1]));
    for (let i = 0; i < n;) { const run = Math.round(b.between(0.08, 0.24) * n); cut(ring.slice(i, i + run + 1), 20, 140, 8); i += run + Math.round(b.between(0, 0.08) * n); }
  }
  return streets;
}

/** The runs of these streets that are in no park. */
export const outside = (streets: readonly Street[], parks: readonly Park[]) => streets.flatMap((s) => {
  const runs: P2[][] = [[]];
  for (const p of s.pts) if (!parks.some((k) => inPark(k, ...p, s.width / 2))) runs[runs.length - 1].push(p); else if (runs[runs.length - 1].length) runs.push([]);
  return runs.filter((pts) => pts.length > 1).map((pts) => ({ ...s, pts }));
});
/** Grass on both sides of a path, and trees. */
export function* plant(b: Builder, parks: readonly Park[], sight: (x: number, z: number) => number): Generator<void, void> {
  for (const { a, b: z, r } of parks) {
    yield;
    const turn = Math.atan2(z[1] - a[1], z[0] - a[0]), far = Math.hypot(z[0] - a[0], z[1] - a[1]) / 2 + r, nx = -Math.sin(turn), nz = Math.cos(turn), mid: P2 = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
    for (const side of [-1, 1]) { const o = side * (r / 2 + 5); b.lane([[a[0] + o * nx, a[1] + o * nz], [z[0] + o * nx, z[1] + o * nz]], r - 10, Way.Grass, true); }
    for (let i = 0; i < (r * far) / 2600; i++) {
      const u = b.between(-far, far), v = b.between(-r, r), x = mid[0] + u * Math.cos(turn) + v * nx, y = mid[1] + u * Math.sin(turn) + v * nz;
      if (Math.abs(v) > 24 && inPark({ a, b: z, r }, x, y, -40) && !b.set.blocked(x, y) && sight(x, y) > 60) b.tree(Use.Field, x, y, b.between(28, 50));
    }
  }
}
