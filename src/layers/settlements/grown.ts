// Towns that nobody planned. Pure, like plan.ts: feet from the town's middle, x east and z south.
//
// The order is that of real ones, as town historians read it from old plans. Roads meet, and where they meet people trade. So the
// market comes first, as a widening of the road: a long street, a funnel, a triangle, or ground to one side of it. Next
// come plots along the roads, narrow in front and deep behind. Then lanes cut the land behind into ever smaller blocks, and each
// lane ends at an older one. So there are few crossings, no circles, and every block has a shape of its own.
//
// What we read: Victoria County History on markets in Salisbury (Wiltshire, volume 6, 1962) and on market towns; and G. Stell and R. Tait,
// "Framework and form" (Urban History 43, 2016): plots come in a few widths, get split and joined, and keep their
// bounds for centuries, and houses creep forward unevenly into the street.
import type { Way } from '../../core/ways';
import type { P2 } from './basics';
import type { Arm, Builder, Street } from './plan';
import type { Goods } from './squares';

const TAU = Math.PI * 2;

/** Ground with a street along each of its sides: `wide[i]` for the side from `ring[i]` to the next corner. 0 is the edge of a market, and -1 the edge of town. */
export interface Block { ring: P2[]; wide: number[] }
/** Open ground where people trade, or a village's green. `turn` is the way its stalls run. */
export interface Market { ring: P2[]; turn: number; /** The first one, where the roads meet. */ chief: boolean;
  /** What its ground is, if it isn't that of the town round it. */ way?: Way; stone?: number; /** What alone is sold there, if it is one of several. */ sells?: Goods; /** Whoever rules here had its rows ruled as well. */ exact?: boolean }
/** Ground for some houses side by side. The front looks at the street, which is so wide. */
export interface Frontage { x: number; z: number; turn: number; w: number; d: number; street: number }
export interface Grown { streets: Street[]; blocks: Block[]; markets: Market[] }

// ---------- Shapes ----------
const len = ([ax, az]: P2, [bx, bz]: P2) => Math.hypot(bx - ax, bz - az);
export const inRing = (ring: readonly P2[], x: number, z: number): boolean => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const ax = ring[i][0], az = ring[i][1], bx = ring[j][0], bz = ring[j][1]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is; }
  return is;
};
export const toLine = ([ax, az]: P2, [bx, bz]: P2, x: number, z: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
/** Feet from a point to the line round some ground. */
export const toRing = (ring: readonly P2[], x: number, z: number): number => {
  let least = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) least = Math.min(least, toLine(ring[j], ring[i], x, z));
  return least;
};
/** Twice as much as it holds, and below 0 if it goes round the other way. */
const area2 = (ring: readonly P2[]) => ring.reduce((n, [ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]; return n + ax * bz - bx * az; }, 0);
export const areaOf = (ring: readonly P2[]) => Math.abs(area2(ring)) / 2;
/** The narrowest box round it: how the long side lies, its middle, and both sides. */
export function boxOf(ring: readonly P2[]): { turn: number; x: number; z: number; long: number; wide: number } {
  let best = { turn: 0, x: 0, z: 0, long: Infinity, wide: Infinity };
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI, c = Math.cos(a), s = Math.sin(a);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of ring) { const u = x * c + z * s, v = z * c - x * s; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    if (u1 - u0 >= v1 - v0 && (u1 - u0) * (v1 - v0) < best.long * best.wide) { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; best = { turn: a, x: u * c - v * s, z: u * s + v * c, long: u1 - u0, wide: v1 - v0 }; }
  }
  return best;
}
/** The side of a ring nearest to a point. */
function sideAt(ring: readonly P2[], [x, z]: P2): number {
  let best = 0, least = Infinity;
  for (let i = 0; i < ring.length; i++) { const far = toLine(ring[i], ring[(i + 1) % ring.length], x, z); if (far < least) { least = far; best = i; } }
  return best;
}
/** Cuts ground in two along a path from one point of its edge to another. `wide` is for each length of the path. */
function cut({ ring, wide }: Block, path: P2[], lay: number[]): [Block, Block] {
  const a = sideAt(ring, path[0]), b = sideAt(ring, path[path.length - 1]), n = ring.length;
  /** The edge onwards from the end of the path at `from` to the other at `to`. */
  const round = (from: number, to: number, start: P2, stop: P2): Block => {
    const out: P2[] = [start], w: number[] = [wide[from]];
    const same = from === to, [ax, az] = ring[from], far = (p: P2) => Math.hypot(p[0] - ax, p[1] - az);
    if (!same || far(start) > far(stop)) for (let i = (from + 1) % n; ; i = (i + 1) % n) { out.push(ring[i]); w.push(wide[i]); if (i === to) break; }
    return { ring: out, wide: w }; // and then to `stop`, where the path goes on
  };
  const one = round(a, b, path[0], path[path.length - 1]), two = round(b, a, path[path.length - 1], path[0]), back = [...path].reverse(), laid = [...lay].reverse();
  const join = (half: Block, way: P2[], w: number[]): Block => tidy({ ring: [...half.ring, ...way.slice(0, -1)], wide: [...half.wide, ...w] });
  return [join(one, back, laid), join(two, path, lay)];
}
/** Without corners that lie on each other. */
function tidy({ ring, wide }: Block): Block {
  const keep = ring.map((p, i) => len(p, ring[(i + 1) % ring.length]) > 0.5);
  return { ring: ring.filter((_, i) => keep[i]), wide: wide.filter((_, i) => keep[i]) };
}
/** Where the line from p to q first crosses the edge. */
function crossing(ring: readonly P2[], [px, pz]: P2, [qx, qz]: P2): P2 | undefined {
  let first = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[i + 1 < ring.length ? i + 1 : 0], ax = a[0], az = a[1], dx = qx - px, dz = qz - pz, ex = b[0] - ax, ez = b[1] - az, det = dx * ez - dz * ex;
    if (Math.abs(det) < 1e-9) continue;
    const t = ((ax - px) * ez - (az - pz) * ex) / det, u = ((ax - px) * dz - (az - pz) * dx) / det;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) first = Math.min(first, t);
  }
  return first === Infinity ? undefined : [px + (qx - px) * first, pz + (qz - pz) * first];
}
const even = (pts: P2[], step: number): P2[] => {
  const out: P2[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) { const n = Math.max(1, Math.round(len(pts[i - 1], pts[i]) / step)); for (let k = 1; k <= n; k++) out.push([pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / n, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / n]); }
  return out;
};

// ---------- The roads and the market ----------
export interface Roads {
  /** From the middle outwards, each to the edge of town or a little over it. */
  ways: P2[][]; at: P2; market: Market;
  /** The edge of the market on each side of the road through it, which goes in and out in the first two of `ways`. */
  sides: [P2[], P2[]];
}
/** Lays the roads to the gates, `main` feet wide, and the market where they meet. `heart` is how much room is wanted there, as a radius. `round`: something
 *  stands in the middle, and the market lies all round it, in a true circle if that is `exact`. `meet` is where they meet, if that isn't in the middle: a big square then, about as broad as it is long. */
export function roadsOf(b: Builder, R: number, edge: (a: number) => number, gates: readonly number[], armAt: (g: number) => P2[] | undefined, arms: readonly Arm[], heart: number, round: boolean, main: number, meet?: readonly [number, number], exact = false): Roads {
  const { rng } = b, near = meet ? [meet[0], meet[1]] as P2 : arms.length && !round && Math.hypot(...arms[0].pts[0]) < R * 0.35 ? arms[0].pts[0] : [0, 0] as P2, at: P2 = [near[0], near[1]];
  const outer = (g: number): P2 => [R * edge(g) * 1.02 * Math.cos(g), R * edge(g) * 1.02 * Math.sin(g)];
  const all = gates.map((g): P2[] => {
    let arm = armAt(g);
    const sway = b.between(-0.13, 0.13), wave = b.between(-0.03, 0.03), wind = rng() * TAU, to = outer(g), dx = to[0] - at[0], dz = to[1] - at[1];
    if (arm && meet) { let k = 0; arm.forEach((p, i) => { if (len(p, at) < heart * 1.5) k = i + 1; }); arm = k < arm.length ? arm.slice(k) : [to]; } // from where it leaves the square
    if (arm) { const end = arm.findIndex(([x, z]) => Math.hypot(x, z) > R * edge(Math.atan2(z, x)) * 1.02), own = end < 0 ? arm : arm.slice(0, end + 1); return even(len(own[0], at) > 2 ? [at, ...own] : own, 60); }
    return Array.from({ length: 13 }, (_, i): P2 => { const t = i / 12, off = sway * Math.sin(t * Math.PI) + wave * Math.sin(t * 9 + wind) * Math.sin(t * Math.PI); return [at[0] + dx * t - dz * off, at[1] + dz * t + dx * off]; });
  });
  // The two that lie most nearly in one line go through.
  const bearing = (w: P2[]) => { const p = w[w.length - 1]; return Math.atan2(p[1] - at[1], p[0] - at[0]); };
  let pair: [number, number] = [0, 1], best = Infinity;
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const bend = Math.PI - Math.abs(((bearing(all[i]) - bearing(all[j]) + Math.PI * 3) % TAU) - Math.PI); if (bend < best) { best = bend; pair = [i, j]; } }
  const ways = [all[pair[0]], all[pair[1]], ...all.filter((_, i) => !pair.includes(i))];

  const road = main / 2 + 2, dice = meet ? 1 : rng(), sides: [P2[], P2[]] = [[], []], skew = b.between(-0.4, 0.4);
  if (round) {
    // All the way round what stands in the middle. Each half runs from where one road comes in to where the other does.
    const [p, q] = [ways[0], ways[1]].map((w) => { const hit = even(w, 12).find((v) => len(v, at) > heart)!; return Math.atan2(hit[1] - at[1], hit[0] - at[0]); }), turn = (((q - p) % TAU) + TAU) % TAU, bump = rng() * TAU;
    for (const [k, sweep] of [[0, turn], [1, turn - TAU]] as const) for (let i = 0; i <= 14; i++) { const a = p + (sweep * i) / 14, r = heart * (i % 14 && !exact ? 1 + 0.07 * Math.sin(3 * a + bump) : 1); sides[k].push([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]); }
  } else {
    // How far it reaches to either side of the road, from one end (0) to the other (1).
    const room = Math.PI * heart * heart * 0.8, far = Math.sqrt(room) * (dice < 0.4 ? b.between(0.95, 1.2) : dice < 0.7 ? b.between(0.75, 0.95) : b.between(0.6, 0.7)), wide = room / (2 * far), lean = meet ? 0.5 : b.pick([0.5, 0.78, 0.22, 0.9, 0.1]), flat = (t: number) => Math.min(1, Math.min(t, 1 - t) / 0.09);
    const shape = dice < 0.4 ? (t: number) => Math.sin(Math.PI * t ** (1 + skew)) ** 0.7 * 1.2 : dice < 0.7 ? (t: number) => (skew > 0 ? t : 1 - t) ** 0.8 * 1.7 * Math.min(1, (skew > 0 ? 1 - t : t) / 0.07) : flat, p = rng() * TAU;
    const line = [...[...even(ways[0], 12)].reverse(), ...even(ways[1], 12).slice(1)], mid = even(ways[0], 12).length - 1, n = Math.max(3, Math.round(far / 12));
    for (let k = Math.max(1, mid - n); k <= Math.min(line.length - 2, mid + n); k++) {
      const [ax, az] = line[Math.max(0, k - 4)], [bx, bz] = line[Math.min(line.length - 1, k + 4)], l = Math.hypot(bx - ax, bz - az) || 1, t = (k - mid + n) / (2 * n), full = Math.max(0, wide * shape(t)), wave = 1 + 0.1 * Math.sin(t * 7 + p);
      sides[0].push([line[k][0] + ((bz - az) / l) * Math.max(road, full * lean * wave), line[k][1] - ((bx - ax) / l) * Math.max(road, full * lean * wave)]);
      sides[1].push([line[k][0] - ((bz - az) / l) * Math.max(road, full * (1 - lean) / wave), line[k][1] + ((bx - ax) / l) * Math.max(road, full * (1 - lean) / wave)]);
    }
  }
  // Where the road through a broad square bends, its edge would double back.
  if (meet) for (const side of sides) for (let i = 1; i < side.length - 1;) { const [p, q, r] = [side[i - 1], side[i], side[i + 1]], on = (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]); if (on < len(p, q) * len(q, r) * 0.5) { side.splice(i, 1); i = Math.max(1, i - 1); } else i++; }
  const ring = [...sides[0], ...[...sides[1]].reverse()];
  return { ways, at, sides, market: { ring, turn: boxOf(ring).turn, chief: true } };
}

// ---------- Blocks ----------
export interface Fabric {
  /** Width of the roads from the gates. */
  main: number;
  /** How deep a plot is at a point, which sets how far lanes lie apart. */
  deep(x: number, z: number): number;
  /** How far the town reaches in a direction, and if a lane runs inside its wall there. */
  rim(a: number): number; walled: boolean;
  /** Share of its streets that are canals. */
  canals?: number;
  /** How many squares it has besides the chief one. */
  squares: number;
  /** How long a block is for its depth, if not as in other towns. */
  long?: number;
  /** What a book tells of its great streets. */
  great?: Great;
}
/** Great streets as somebody told of them, in place of the roads as they come in, and the squares that they run through. */
export interface Great {
  streets: readonly Street[];
  /** Where the street comes into each square and leaves it, and how wide the square is across it. */
  squares: readonly { ends: readonly [P2, P2]; wide: number }[];
}
/** Cuts all the ground of a town into blocks. */
export function* grown(b: Builder, { ways, at, sides, market }: Roads, { main, deep, rim, walled, canals = 0, squares, great, long = 2.9 }: Fabric): Generator<void, Grown> {
  const { rng } = b, n = Math.max(48, Math.min(220, Math.round(rim(0) / 60))), streets: Street[] = [], edge: P2[] = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [rim(a) * Math.cos(a), rim(a) * Math.sin(a)]; });
  const whole: Block = { ring: edge, wide: edge.map(() => (walled ? 14 : -1)) };
  const inOnly = (w: P2[]) => { // from the middle to the edge of town, and not beyond
    const pts = even(w, 40), out: P2[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const hit = crossing(edge, pts[i - 1], pts[i]); if (hit) { out.push(hit); return out; } out.push(pts[i]); }
    return out;
  };
  streets.push(...(great?.streets ?? ways.map((w): Street => ({ pts: w, width: main, canal: false }))));
  let blocks: Block[] = [whole];
  // The road through the town, with the market as its widest part.
  const [one, two] = [inOnly(ways[0]), inOnly(ways[1])], through = sides.map((side) => { // from one end of it to the other, by this side of the market
    const clear = (w: P2[], end: P2) => { let k = w.length - 2; while (k >= 0 && !inRing(market.ring, ...w[k]) && len(w[k], end) >= 20) k--; return [end, ...w.slice(k + 1)]; }, first = clear(one, side[0]), last = clear(two, side[side.length - 1]);
    const path = [...[...first].reverse(), ...side.slice(1, -1), ...last];
    return { path, lay: path.slice(1).map((_, i) => (i >= first.length - 1 && i < first.length + side.length - 2 ? 0 : main)) };
  });
  const middle = (side: P2[]) => side[side.length >> 1];
  blocks = through.flatMap(({ path, lay }, k) => { const halves = cut(whole, path, lay), other = middle(sides[1 - k]); return [halves.find((h) => !inRing(h.ring, ...other)) ?? halves[0]]; });
  // The others come in until they meet a road or the market.
  for (const w of ways.slice(2)) {
    const pts = inOnly(w).reverse(), k = blocks.findIndex((c) => inRing(c.ring, ...(pts[1] ?? pts[0])));
    if (k < 0 || toRing(blocks[k].ring.filter((_, i) => blocks[k].wide[i] === main), ...pts[0]) < 90) continue;
    const path: P2[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) { const hit = i > 1 ? crossing(blocks[k].ring, pts[i - 1], pts[i]) : undefined; path.push(hit ?? pts[i]); if (hit) break; }
    if (path.length < 4 || toRing(blocks[k].ring, ...path[path.length - 1]) > 2) continue;
    blocks.splice(k, 1, ...cut(blocks[k], path, path.slice(1).map(() => main)));
  }

  const markets = [market];
  // A square that a great street runs through is cut from the blocks on both its sides.
  for (const { ends: [p, q], wide } of great?.squares ?? []) {
    const long = len(p, q), nx = (-(q[1] - p[1]) / long) * (wide / 2), nz = ((q[0] - p[0]) / long) * (wide / 2), out = ([x, z]: P2, s: number): P2 => [x + nx * s, z + nz * s];
    for (const s of [-1, 1]) {
      const inner: P2 = [(p[0] + q[0]) / 2 + (nx * s) / 2, (p[1] + q[1]) / 2 + (nz * s) / 2], k = blocks.findIndex((c) => inRing(c.ring, ...inner));
      if (k < 0) continue;
      const path: P2[] = even([p, out(p, s), out(q, s), q], 60), halves = cut(blocks[k], path, path.slice(1).map(() => 0));
      blocks.splice(k, 1, halves.find((h) => !inRing(h.ring, ...inner)) ?? halves[0]);
    }
    markets.push({ ring: [out(p, 1), out(q, 1), out(q, -1), out(p, -1)], turn: Math.atan2(q[1] - p[1], q[0] - p[0]), chief: false });
  }

  const done: Block[] = [];
  let steps = 0;
  while (blocks.length) {
    if (++steps % 12 === 0) yield;
    const block = blocks.pop()!, { ring } = block, box = boxOf(ring), D = deep(box.x, box.z), along = box.long / (D * long), across = box.wide / (D * 2.1);
    if (Math.max(along, across) < 1.45 || areaOf(ring) < D * D * 5.5) { done.push(block); continue; }
    const halves = lane(b, block, box, along >= across, D, canals, long) ?? lane(b, block, box, along < across, D, canals, long);
    if (!halves) { done.push(block); continue; }
    streets.push(halves.street); blocks.push(...halves.two);
  }
  yield;
  // Smaller squares, on corners by the great streets: a block that stayed open.
  const boxes = new Map<Block, ReturnType<typeof boxOf>>();
  if (squares) for (const [i, c] of done.entries()) { if (i % 40 === 0) yield; boxes.set(c, boxOf(c.ring)); }
  for (let k = 0; k < squares; k++) {
    yield;
    const a = rng() * TAU, r = rim(a) * b.between(0.35, 0.85), x = r * Math.cos(a), z = r * Math.sin(a);
    const fit = done.map((c, i) => { const q = boxes.get(c)!, far = Math.hypot(q.x - x, q.z - z); return { c, i, q, far: far * (c.wide.includes(main) ? 1 : 2) }; }).filter(({ q, c }) => Math.hypot(q.x - at[0], q.z - at[1]) > 700 && q.wide > 90 && areaOf(c.ring) / (q.long * q.wide) > 0.6 && !c.wide.includes(-1) && !markets.some((m) => Math.hypot(m.ring[0][0] - q.x, m.ring[0][1] - q.z) < 900)).sort((p, q) => p.far - q.far)[0];
    if (!fit) break;
    let own = fit.c;
    done.splice(fit.i, 1);
    while (areaOf(own.ring) > 52_000) { // only a part of a great block
      const q = boxOf(own.ring), halves = lane(b, own, q, true, 40, 0);
      if (!halves) break;
      streets.push(halves.street);
      halves.two.sort((p, s) => +s.wide.includes(main) - +p.wide.includes(main) || areaOf(p.ring) - areaOf(s.ring));
      own = halves.two[0]; done.push(halves.two[1]); boxes.set(halves.two[1], boxOf(halves.two[1].ring));
    }
    const q = boxOf(own.ring);
    markets.push({ ring: inset(own), turn: q.turn, chief: false });
  }
  // From the middle outwards, so that a town too big for its houses is bare at its edge and nowhere else.
  const out = new Map(done.map((c) => [c, Math.hypot(c.ring[0][0], c.ring[0][1])]));
  done.sort((p, q) => out.get(p)! - out.get(q)!);
  return { streets, blocks: done, markets };
}
/** The ground between the streets round a block. */
function inset({ ring, wide }: Block): P2[] {
  const [x, z] = ring.reduce(([a, c], p): P2 => [a + p[0] / ring.length, c + p[1] / ring.length], [0, 0] as P2);
  return ring.map(([px, pz], i): P2 => { const far = Math.hypot(px - x, pz - z), by = Math.max(0, wide[i], wide[(i + ring.length - 1) % ring.length]) / 2 - 2; return [px + ((x - px) / far) * by, pz + ((z - pz) / far) * by]; });
}
/** A lane through a block, across its length or along it: bent a little, and clear of its other sides. */
function lane(b: Builder, block: Block, box: ReturnType<typeof boxOf>, across: boolean, D: number, canals: number, far = 2.9): { street: Street; two: [Block, Block] } | undefined {
  const { ring } = block, axis = box.turn + (across ? 0 : Math.PI / 2), size = across ? box.long : box.wide, unit = across ? D * far : D * 2.1;
  for (let tries = 0; tries < 9; tries++) {
    const t = (size < unit * 2.6 ? b.between(-0.09, 0.09) : b.between(-0.2, 0.2)) * (1 + tries * 0.12), way = axis + Math.PI / 2 + b.between(-0.14, 0.14), px = box.x + t * size * Math.cos(axis), pz = box.z + t * size * Math.sin(axis), c = Math.cos(way), s = Math.sin(way), hits: number[] = [];
    for (let i = 0; i < ring.length; i++) { const u = (ring[i][0] - px) * s - (ring[i][1] - pz) * c, [nx, nz] = ring[(i + 1) % ring.length], v = (nx - px) * s - (nz - pz) * c; if (u > 0 !== v > 0) { const k = u / (u - v); hits.push((ring[i][0] + (nx - ring[i][0]) * k - px) * c + (ring[i][1] + (nz - ring[i][1]) * k - pz) * s); } }
    hits.sort((p, q) => p - q);
    let from = 0, to = 0;
    for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1] - hits[i] > to - from) [from, to] = [hits[i], hits[i + 1]];
    const long = to - from;
    if (long < D * 0.8) continue;
    const bow = Math.min(70, long * 0.085) * b.between(-1, 1), wave = Math.min(26, long * 0.03) * b.between(-1, 1), n = Math.max(3, Math.round(long / 45)), path: P2[] = [];
    for (let i = 0; i <= n; i++) { const k = i / n, d = from + long * k, off = bow * Math.sin(Math.PI * k) + wave * Math.sin(TAU * k) * (long > 600 ? Math.cos(long * k / 260) : 1); path.push([px + d * c - off * s, pz + d * s + off * c]); }
    const room = Math.min(D * 0.75, long * 0.3);
    if (!path.every((p, i) => i === 0 || i === n || (inRing(ring, ...p) && (Math.min(i, n - i) * long / n < room * (1.3 + tries * 0.2) || toRing(ring, ...p) > room)))) continue;
    const canal = canals > 0 && long > 600 && long < 6000 && b.rng() < canals, width = canal ? 60 : long > 5000 ? 32 : long > 1300 ? 26 : long > 600 ? 20 : b.pick([12, 14, 14, 17]);
    return { street: { pts: path, width, canal }, two: cut(block, path, path.slice(1).map(() => width)) };
  }
  return undefined;
}

// ---------- Plots ----------
/** Ground that is taken, to the foot. */
export class Taken {
  private readonly cells = new Map<number, number[][]>();
  private each(p: number[], visit: (key: number) => boolean | void) { const r = Math.hypot(p[4], p[5]); for (let i = Math.floor((p[0] - r) / 100); i <= Math.floor((p[0] + r) / 100); i++) for (let j = Math.floor((p[1] - r) / 100); j <= Math.floor((p[1] + r) / 100); j++) if (visit(i * 65536 + j)) return true; return false; }
  /** The middle, the cosine and sine of its turn, half its width and half its depth. */
  static box({ x, z, turn, w, d }: Omit<Frontage, 'street'>): number[] { return [x, z, Math.cos(turn), Math.sin(turn), w / 2, d / 2]; }
  free(p: number[]) { return !this.each(p, (key) => this.cells.get(key)?.some((q) => meet(p, q))); }
  take(p: number[]) { this.each(p, (key) => { const c = this.cells.get(key); if (c) c.push(p); else this.cells.set(key, [p]); }); }
}
/** Do two upright boxes share more than half a foot of ground? */
function meet(p: number[], q: number[]): boolean {
  const dx = q[0] - p[0], dz = q[1] - p[1];
  for (const [a, o] of [[p, q], [q, p]]) for (const [x, z, half] of [[a[2], a[3], a[4]], [-a[3], a[2], a[5]]]) if (Math.abs(dx * x + dz * z) > half + Math.abs(o[2] * x + o[3] * z) * o[4] + Math.abs(-o[3] * x + o[2] * z) * o[5] - 0.5) return false;
  return true;
}
export interface Dealt {
  /** How wide the next row of houses is, and the gap after it. */
  width(x: number, z: number, street: number): number; gap(x: number, z: number, street: number): number;
  /** Feet that a front stands back from the edge of its street. */
  back(x: number, z: number, street: number): number;
  deep(x: number, z: number): number;
  /** Builds there, if nothing is in the way. */
  stand(at: Frontage): boolean;
}
/** Deals out the ground of the blocks to houses. Those on the widest street choose first, and plots that back on each other meet halfway. No two share any ground. */
export function* deal(blocks: readonly Block[], { width, gap, back, deep, stand }: Dealt): Generator<void, void> {
  const taken = new Taken();
  for (const [n, { ring, wide }] of blocks.entries()) {
    if (n % 3 === 0) yield;
    const sign = Math.sign(area2(ring)), count = ring.length, way = (i: number) => { const a = ring[(i + count) % count], c = ring[(i + 1 + count) % count]; return Math.atan2(c[1] - a[1], c[0] - a[0]); };
    /** For each side: where it starts, how it runs, and the square of the room its street takes. */
    const edges = new Float64Array(count * 6);
    ring.forEach(([ax, az], i) => { const [bx, bz] = ring[(i + 1) % count], dx = bx - ax, dz = bz - az; edges.set([ax, az, dx, dz, dx * dx + dz * dz || 1, wide[i] <= 0 ? 0 : (wide[i] / 2 + 0.5) ** 2], i * 6); });
    /** Is every corner inside the block, and out of the streets round it? Two that meet at a sharp angle leave less room than it seems. */
    const within = (p: number[]) => {
      for (let k = 0; k < 4; k++) {
        const u = k % 3 ? p[4] : -p[4], v = k > 1 ? p[5] : -p[5], px = p[0] + u * p[2] - v * p[3], pz = p[1] + u * p[3] + v * p[2];
        let is = false;
        for (let e = 0; e < edges.length; e += 6) {
          const x = px - edges[e], z = pz - edges[e + 1], dx = edges[e + 2], dz = edges[e + 3];
          if (z < 0 !== z < dz && x < (dx * z) / dz) is = !is;
          if (!edges[e + 5]) continue;
          const t = Math.min(1, Math.max(0, (x * dx + z * dz) / edges[e + 4])), ox = x - t * dx, oz = z - t * dz;
          if (ox * ox + oz * oz < edges[e + 5]) return false;
        }
        if (!is) return false;
      }
      return true;
    };
    // Sides that go on into each other are one front.
    const starts = ring.map((_, i) => i).filter((i) => wide[i] !== wide[(i + count - 1) % count] || Math.cos(way(i) - way(i - 1)) < 0.8), runs = (starts.length ? starts : [0]).map((i, k, all) => { const next = all[(k + 1) % all.length], many = ((next - i + count - 1) % count) + 1; return { pts: Array.from({ length: many + 1 }, (_, j) => ring[(i + j) % count]), street: wide[i], before: wide[(i + count - 1) % count], after: wide[next] }; });
    for (const { pts, street, before, after } of runs.sort((p, q) => (q.street || 99) - (p.street || 99))) {
      if (street < 0) continue;
      const lens = pts.slice(1).map((p, i) => len(pts[i], p)), whole = lens.reduce((a, c) => a + c, 0), point = (s: number): P2 => { let i = 0; for (; i < lens.length - 1 && s > lens[i]; i++) s -= lens[i]; const k = s / lens[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
      const end = whole - Math.max(0, after) / 2 - 3;
      for (let s = Math.max(0, before) / 2 + 3; s < end - 16;) {
        const here = point(s), w = Math.min(width(...here, street), end - s);
        if (w < 18) break;
        const on = point(s + w), turn = Math.atan2(on[1] - here[1], on[0] - here[0]), nx = -Math.sin(turn) * sign, nz = Math.cos(turn) * sign, mx = (here[0] + on[0]) / 2, mz = (here[1] + on[1]) / 2;
        // The curve of the street may bulge into the chord between the ends of this front.
        const [cx, cz] = point(s + w / 2), bulge = Math.max(0, (cx - mx) * nx + (cz - mz) * nz), front = street / 2 + bulge + back(mx, mz, street);
        const far = Math.min(...[-0.45, 0, 0.45].map((u) => { const a: P2 = [mx + u * w * Math.cos(turn) + nx * (front + 1), mz + u * w * Math.sin(turn) + nz * (front + 1)], hit = crossing(ring, a, [a[0] + nx * 2000, a[1] + nz * 2000]); return hit ? len(a, hit) : 2000; }));
        const most = Math.min(deep(mx, mz), far > 110 ? far / 2 - 7 : far - 20);
        let stood = false;
        for (const share of [1, 0.75, 0.55, 0.38]) {
          const d = Math.max(24, most * share);
          if (most < 20) break;
          const at: Frontage = { x: mx + nx * (front + d / 2), z: mz + nz * (front + d / 2), turn: Math.atan2(nx, -nz), w, d, street }, own = Taken.box(at);
          if (!taken.free(own) || !within(own)) continue;
          if (stand(at)) { taken.take(own); stood = true; }
          break;
        }
        s += stood ? w + gap(mx, mz, street) : 14;
      }
    }
  }
}
/** Points all over some ground, a few feet apart. */
export function* over(ring: readonly P2[], step: number): Generator<P2> {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) if (inRing(ring, x, z)) yield [x, z];
}
