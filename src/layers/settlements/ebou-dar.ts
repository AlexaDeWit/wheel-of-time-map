// The streets, squares and canals of Ebou Dar, on the west bank. rahad.ts has the other. Pure, like plan.ts.
//
// Told: it is a city of squares, canals and bridges. In each square stands a fountain, or a statue larger than life. The canals are broad
// and narrow, and crowded with barges, and some bridges are too narrow for two to pass while others carry shops (LoC 47, ACoS 14). Coming
// in by the Moldine Gate, Mat crosses such a bridge. At its end a street runs along the canal and two more part ahead of him, and the left
// one brings him to the Chelsaine Palace (ACoS 14), which is not far from the Three Towers Gate (ACoS 17). A bridge lies just below the Mol Hara (ACoS 39).
// Ours: where every canal and street runs. Each island has a square of its own with water or a statue in it, after Venice, where in
// Sansovino's day every parish square had its well (https://link.springer.com/article/10.1007/s12685-021-00288-2). The streets belong to
// their islands, so few of them go on straight over a canal.
import { Way } from '../../core/ways';
import { DEEP, WET } from '../../kits/altaran/bridges';
import { figure, figureWide } from '../../kits/altaran/figures';
import { parts as forms } from '../../kits/altaran/parts';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import { houseOf, standing, type Dress } from './dress';
import { PAVING, PLASTER, WATER } from './kits';
import { Use, walk, type P2 } from './basics';
import { beside, runsOf, Waters, SIDE, type Bridge, type Canal } from './canals';
import { boxOf, type Market } from './grown';
import { homeOf, type Builder, type Street } from './plan';
import { nearer } from './quilt';
import { groundFor, shareOut } from './squares';

/** Before the whole plan is turned, in hundreds of feet from the Mol Hara: x towards the river, and z down along it. */
const MAIN: { half: number; pts: P2[]; /** Does its first or last point lie on the harbour? */ out?: readonly ('first' | 'last')[] }[] = [
  // Round the island of the Mol Hara, with two mouths on the harbour.
  { half: 42, pts: [[104, -38], [80, -34], [48, -28], [24, -20], [12.5, -9], [11, 6], [19, 22], [46, 34], [74, 40], [97, 46]], out: ['first', 'last'] },
  { half: 36, pts: [[24, -20], [4, -24], [-16, -20], [-25, -4], [-20, 14], [0, 21], [19, 22]] },
  // Past the south of the city, and round by the west and north.
  { half: 42, pts: [[90, 62], [60, 56], [30, 50], [0, 52], [-30, 56], [-62, 54], [-88, 47], [-99, 30], [-102, 5], [-99, -20], [-90, -45], [-60, -56], [-25, -54], [10, -58], [45, -56], [80, -60], [108, -64]], out: ['first', 'last'] },
  // Between the two.
  { half: 32, pts: [[-16, -20], [-45, -27], [-75, -25], [-99, -20]] }, { half: 32, pts: [[24, -20], [31, -39], [45, -56]] }, { half: 32, pts: [[19, 22], [27, 36], [30, 50]] },
];
/** The Mol Hara, its palace and the houses round it, with a lane behind them: from and to along x, and along z, in feet. */
const CHIEF = [-366, 692, -394, 394] as const;
/** The square itself, which lies round 0, 0. */
const MOL_HARA = { w: 420, d: 560 } as const;
/** Where the bridge of shops crosses, on the street in from the Moldine Gate. */
const SHOPS: P2 = [-4100, 5500];
/** Feet: about how far apart the squares lie, half a lesser canal, a street along the water, and one within an island. */
const ISLAND = 1300, LESSER = [15, 21] as const, QUAY = 20, LANE = 15, EDGE = 26;
/** The share of the island's edges that are water. */
const SHARE = 0.5;
const TAU = Math.PI * 2, len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]), mix = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Corners cut twice over, which leaves a smooth bend. The ends stay. */
const smooth = (pts: P2[], times = 2): P2[] => { for (; times > 0; times--) pts = pts.flatMap((p, i): P2[] => { const q = pts[i + 1]; return !q ? [p] : i === 0 ? [p, mix(p, q, 0.75)] : i === pts.length - 2 ? [mix(p, q, 0.25)] : [mix(p, q, 0.25), mix(p, q, 0.75)]; }); return pts; };
const cross = (a: P2, b: P2, c: P2, d: P2): number | undefined => {
  const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], det = ux * vz - uz * vx;
  if (Math.abs(det) < 1e-9) return undefined;
  const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / det, s = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / det;
  return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? t : undefined;
};

/** A square with its street round it. */
export interface Campo { at: P2; turn: number; w: number; d: number }
interface Isle { ring: P2[]; seed: P2; turn: number; square?: Campo }
export interface City { /** How far the whole plan is turned. */ by: number; waters: Waters; isles: Isle[]; /** The edges of islands that are streets. */ edges: P2[][]; spin(p: P2): P2; squares: Campo[] }

/** The quay: the water's edge along the city, and the ground that is left between it and the first houses. */
export interface Quay { /** The middle of the street behind the docks. */ street: P2[]; /** Is this between the ends of the walls? */ walled(x: number, z: number): boolean; /** May a house stand here? */ behind(x: number, z: number): boolean; /** Is this in the harbour? */ afloat(x: number, z: number): boolean; /** The water's edge itself. */ edge: P2[] }
/** Feet from the water's edge to the middle of the street along it, how wide that is, and how far the first houses stand back. */
const WHARF = 96, WHARF_STREET = 64, BACK = 134;
/** Walks out from a line through the middle until it meets the water. `facing` is the way to the harbour and `half` how far the city reaches to either side. */
export function quayOf({ set: { blocked } }: Builder, facing: number, half: number, most: number, walled: Quay['walled']): Quay {
  const c = Math.cos(facing), s = Math.sin(facing), STEP = 120, n = Math.floor(half / STEP), at = (u: number, v: number): P2 => [v * c - u * s, v * s + u * c];
  const raw = Array.from({ length: n * 2 + 1 }, (_, i) => { for (let v = most * 0.45; v < most; v += 20) if (blocked(...at((i - n) * STEP, v))) return v; return NaN; });
  // The land is only known in coarse steps, and a quay is built straight.
  const edge = raw.map((_, i) => { const near = raw.slice(Math.max(0, i - 7), i + 8).filter((v) => !Number.isNaN(v)).sort((p, q) => p - q); return near.length ? near.slice(near.length >> 2, Math.ceil(near.length * 0.75)).reduce((p, v, _k, { length }) => p + v / length, 0) : NaN; });
  const shore = (u: number) => { const t = Math.min(n * 2 - 1e-6, Math.max(0, u / STEP + n)), i = Math.floor(t); return edge[i] + (edge[i + 1] - edge[i]) * (t - i); };
  return {
    walled, edge: edge.flatMap((v, i): P2[] => (Number.isNaN(v) ? [] : [at((i - n) * STEP, v)])), street: edge.flatMap((v, i): P2[] => (Number.isNaN(v) ? [] : [at((i - n) * STEP, v - WHARF)])),
    behind: (x, z) => !(x * c + z * s > shore(z * c - x * s) - BACK), afloat: (x, z) => x * c + z * s > shore(z * c - x * s) + 25,
  };
}

/** Where its canals, islands and squares lie. `within` says what the walls hold, and `avenues` run over them. */
export function planCity(b: Builder, by: number, avenues: readonly P2[][], within: (x: number, z: number) => boolean, quay?: Quay): City {
  const c = Math.cos(by), s = Math.sin(by), spin = ([x, z]: P2): P2 => [x * c - z * s, x * s + z * c], { rng } = b, inside = (p: P2) => within(...spin(p));
  const canals: Canal[] = MAIN.map(({ half, pts, out }) => {
    const line = smooth(pts.map(([x, z]): P2 => [x * 100, z * 100]), 3);
    // On into the harbour, wherever that begins.
    for (const end of out ?? []) {
      if (end === 'first') line.reverse();
      const p = line[line.length - 2], q = line[line.length - 1], way = Math.atan2(q[1] - p[1], q[0] - p[0]), at = (d: number): P2 => [q[0] + d * Math.cos(way), q[1] + d * Math.sin(way)];
      const wet = (p: P2) => (quay ? quay.afloat(...spin(p)) : b.set.blocked(...spin(p)));
      while (line.length > 3 && wet(line[line.length - 2])) line.pop();
      for (let d = 0; d < 4000; d += 20) if (wet(at(d))) { line.push(at(d)); break; }
      if (end === 'first') line.reverse();
    }
    return { half, pts: line };
  });
  // One that branches off another begins on that one's middle line, which smoothing has moved a little.
  canals.forEach((k, n) => { for (const end of [0, k.pts.length - 1]) if (!MAIN[n].out?.length || (n && !MAIN[n].out?.includes(end ? 'last' : 'first'))) {
    let best = k.pts[end], least = 1500;
    canals.forEach((o, m) => { if (m < n || MAIN[m].out) o !== k && o.pts.forEach((q, i) => { if (!i) return; const p = o.pts[i - 1], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((k.pts[end][0] - p[0]) * dx + (k.pts[end][1] - p[1]) * dz) / (dx * dx + dz * dz || 1))), at = mix(p, q, t), far = len(at, k.pts[end]); if (far < least) { least = far; best = at; } }); });
    k.pts[end] = best;
  } });
  const great = new Waters(canals), roads = new Waters(avenues.map((pts) => ({ pts: pts.map(([x, z]): P2 => [x * c + z * s, z * c - x * s]), half: 30 })));
  /** A great street goes straight over a canal, and none runs along it. */
  const clear = ({ pts }: Edge) => roads.off(...pts[0]) > 45 && roads.off(...pts[pts.length - 1]) > 45 && pts.every((p, i) => !i || [0, 0.25, 0.5, 0.75].every((t) => { const r = roads.near(...mix(pts[i - 1], p, t)); return r.off > 40 || Math.abs(Math.sin(r.way - Math.atan2(p[1] - pts[i - 1][1], p[0] - pts[i - 1][0]))) > 0.78; }));

  // The islands: all ground that is nearer to one square than to any other.
  const bends = Array.from({ length: 4 }, () => rng() * TAU), bent = ([x, z]: P2): P2 => [x + 46 * Math.sin(z / 560 + bends[0]) + 20 * Math.sin(z / 230 + bends[1]), z + 46 * Math.sin(x / 620 + bends[2]) + 20 * Math.sin(x / 250 + bends[3])];
  const seeds: P2[] = [[(CHIEF[0] + CHIEF[1]) / 2, 0]], N = 11;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const p: P2 = [(i + 0.5 * (j & 1) + b.between(-0.3, 0.3)) * ISLAND, (j * 0.88 + b.between(-0.3, 0.3)) * ISLAND];
    // A square keeps off the great canals, which would cut it off from half of its island.
    for (let k = 0; k < 6; k++) { const { off, way } = great.near(...p); if (off > 125) break; const side = Math.sign((p[0] * 1) || 1), q: P2 = [p[0] - side * 90 * Math.sin(way), p[1] + side * 90 * Math.cos(way)]; p[0] = q[0]; p[1] = q[1]; }
    if (Math.hypot(p[0] - seeds[0][0], p[1]) > 1150 && seeds.every((o) => len(o, p) > ISLAND * 0.6)) seeds.push(p);
  }
  interface Edge { a: number; b: number; pts: P2[]; long: number }
  const corners: P2[] = [], edges = new Map<string, Edge>(), isles: Isle[] = [];
  const corner = (p: P2) => { const k = corners.findIndex((q) => len(p, q) < 2); return k < 0 ? corners.push(p) - 1 : k; };
  seeds.forEach((seed, n) => {
    if (!inside(seed)) return;
    let ring: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): P2 => [seed[0] + u * 2 * ISLAND, seed[1] + v * 2 * ISLAND]), sides = [-1, -1, -1, -1];
    seeds.forEach((other, k) => { if (k !== n && len(seed, other) < 4 * ISLAND) [ring, sides] = nearer(ring, seed, other, k, sides); });
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], u = corner(p), v = corner(q);
      if (u === v) return;
      const key = u < v ? `${u}/${v}` : `${v}/${u}`, old = edges.get(key);
      if (old) return;
      const steps = Math.max(1, Math.round(len(p, q) / 120)), pts = Array.from({ length: steps + 1 }, (_, i) => bent(mix(p, q, i / steps)));
      edges.set(key, { a: u, b: v, pts, long: len(p, q) });
    });
    isles.push({ ring: ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], steps = Math.max(1, Math.round(len(p, q) / 120)); return Array.from({ length: steps }, (_, k) => bent(mix(p, q, k / steps))); }), seed: bent(seed), turn: rng() * Math.PI });
  });

  // Which of their edges are water. Each lesser canal leaves another and runs on till it meets one, for no bargeman goes up a canal with no way out.
  // One may cross a great canal squarely, as two that come to it from either side, but not lie alongside.
  const off = corners.map((p) => great.off(...bent(p))), links: Edge[][] = corners.map(() => []), sea = new Set<number>(), wet = new Set<Edge>(), cut = new Map<Edge, Edge>();
  const fit = (e: Edge): Edge[] => {
    if (e.long < 230 || !clear(e) || !e.pts.every(inside) || e.pts.some(([x, z]) => x > CHIEF[0] - 60 && x < CHIEF[1] + 60 && z > CHIEF[2] - 60 && z < CHIEF[3] + 60)) return [];
    for (let i = 1; i < e.pts.length; i++) for (const { pts } of canals) for (let k = 1; k < pts.length; k++) {
      const [p, q, v, w] = [e.pts[i - 1], e.pts[i], pts[k - 1], pts[k]], t = cross(p, q, v, w);
      if (t === undefined) continue;
      if (Math.abs(Math.sin(Math.atan2(w[1] - v[1], w[0] - v[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]))) < 0.7) return [];
      const hit = mix(p, q, t), mouth = () => { const n = corners.push(hit) - 1; links.push([]); sea.add(n); return n; };
      const halves = [{ node: e.a, pts: [...e.pts.slice(0, i), hit] }, { node: e.b, pts: [hit, ...e.pts.slice(i)] }].filter((h) => off[h.node] > 130);
      return halves.map((h): Edge => { const one = { a: h.node, b: mouth(), pts: h.node === e.a ? h.pts : [...h.pts].reverse(), long: h.pts.slice(1).reduce((n, o, m) => n + len(o, h.pts[m]), 0) }; cut.set(one, e); return one; });
    }
    return e.pts.every((p) => great.off(...p) > 150) ? [e] : [];
  };
  const all = [...edges.values()], might = all.flatMap(fit), cost = new Map(might.map((e) => [e, e.long * b.between(0.5, 1.6)]));
  for (const e of might) { links[e.a].push(e); links[e.b].push(e); }
  /** The cheapest way from a corner to the water, past none of `shut`. */
  const way = (from: number, shut: ReadonlySet<number>, not: ReadonlySet<Edge>): { path: Edge[]; nodes: number[] } | undefined => {
    const far = new Map([[from, 0]]), via = new Map<number, [Edge, number]>(), done = new Set<number>();
    for (;;) {
      let u = -1, least = Infinity;
      for (const [k, d] of far) if (!done.has(k) && d < least) { u = k; least = d; }
      if (u < 0) return undefined;
      done.add(u);
      if (sea.has(u)) { const path: Edge[] = [], nodes = [u]; for (let k = u; k !== from;) { const [e, p] = via.get(k)!; path.push(e); nodes.push(k = p); } return { path, nodes }; }
      for (const e of links[u]) { const v = e.a === u ? e.b : e.a, d = least + cost.get(e)!; if (!not.has(e) && !shut.has(v) && d < (far.get(v) ?? Infinity)) { far.set(v, d); via.set(v, [e, u]); } }
    }
  };
  const may = might.reduce((n, e) => n + e.long, 0), dryness = (k: number) => (sea.has(k) || links[k].length < 2 ? -1 : Math.min(great.off(...bent(corners[k])), ...[...sea].map((o) => len(corners[o], corners[k]))));
  for (let tries = 0, got = 0; tries < 300 && got < may * SHARE; tries++) {
    // Where the nearest water is farthest off, of a few.
    const from = Array.from({ length: 5 }, () => Math.floor(rng() * off.length)).reduce((p, q) => (dryness(q) > dryness(p) ? q : p));
    if (dryness(from) < 0) continue;
    const one = way(from, new Set(), new Set()), other = one && way(from, new Set(one.nodes.filter((k) => k !== from)), new Set(one.path));
    if (!one || !other) continue;
    for (const { path, nodes } of [one, other]) { for (const e of path) { wet.add(e); got += e.long; } for (const k of nodes) sea.add(k); }
  }
  // Their lines, from one meeting of canals to the next.
  const at = new Map<number, Edge[]>(), left = new Set(wet), lesser: P2[][] = [];
  for (const e of wet) for (const k of [e.a, e.b]) at.set(k, [...at.get(k) ?? [], e]);
  const run = (e: Edge, from: number): P2[] => {
    const pts = e.a === from ? [...e.pts] : [...e.pts].reverse(), to = e.a === from ? e.b : e.a, on = at.get(to)!.filter((o) => left.delete(e) || left.has(o)).filter((o) => o !== e);
    return at.get(to)!.length === 2 && on.length === 1 ? [...pts.slice(0, -1), ...run(on[0], to)] : pts;
  };
  for (const [k, list] of at) if (list.length !== 2) for (const e of list) if (left.has(e)) lesser.push(run(e, k));
  for (const e of [...left]) if (left.has(e)) lesser.push(run(e, e.a));
  for (const pts of lesser) canals.push({ half: b.between(...LESSER), pts: smooth(pts, 1) });
  const waters = new Waters(canals);

  // And in the heart of each island its square.
  const squares: Campo[] = [];
  for (const i of isles) {
    if (len(i.seed, seeds[0]) < 200) continue;
    for (let big = 1; big > 0.55; big -= 0.15) {
      const w = b.between(120, 190) * big, d = b.between(84, 130) * big, q: Campo = { at: i.seed, turn: i.turn, w, d };
      if (waters.off(...i.seed) < Math.hypot(w, d) / 2 + 45 || !inside(i.seed)) continue;
      squares.push(i.square = q);
      break;
    }
  }
  const turned = (p: readonly P2[]) => p.map(spin), round = (q: Campo): Campo => { q.at = spin(q.at); q.turn += by; return q; };
  squares.forEach(round);
  for (const i of isles) { i.ring = turned(i.ring); i.seed = spin(i.seed); i.turn += by; }
  return { by, waters: new Waters(canals.map((k) => ({ half: k.half, pts: turned(k.pts) }))), isles, edges: all.filter((e) => !wet.has(e) && ![...cut].some(([h, o]) => o === e && wet.has(h))).map((e) => turned(e.pts)), spin, squares };
}
/** Takes the ground of the canals with the streets along them, and of the squares. */
export function claimCity(b: Builder, { squares, waters }: City) {
  for (const { at, turn, w, d } of squares) b.ground.take(...at, w + 50, d + 50, turn);
  for (const { pts, half } of waters.canals) for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]]; b.ground.take((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, len(p, q) + half, 2 * (half + SIDE + QUAY), Math.atan2(q[1] - p[1], q[0] - p[0])); }
}

/** All its streets but the great ones, which `avenues` has. None of them has its bridges yet. */
export function* cityStreets(b: Builder, { by, spin, waters, isles, edges }: City, avenues: readonly { pts: P2[]; width: number }[], within: (x: number, z: number) => boolean, quay?: Quay): Generator<void, Street[]> {
  const out: Street[] = [], street = (pts: P2[], width: number, more: Partial<Street> = {}) => { if (pts.length > 1) out.push({ pts, width, canal: false, way: Way.Paved, ...more }); };
  const great = new Waters(avenues.map((v) => ({ pts: v.pts, half: v.width / 2 })));
  // The lane round the houses of the Mol Hara, and nothing else within it but the great streets.
  const [x0, x1, z0, z1] = CHIEF, cos = Math.cos(by), sin = Math.sin(by), chief = (x: number, z: number) => { const u = x * cos + z * sin, v = z * cos - x * sin; return u > x0 && u < x1 && v > z0 && v < z1; };
  for (const [from, to] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] as [P2, P2][]) street(Array.from({ length: 7 }, (_, i) => spin(mix(from, to, i / 6))), 20, { deep: 84 });
  // Behind the docks. It ends at the walls, and the canals run out under it.
  // The coarse map of what is water has teeth here that the shore hasn't, so nothing is asked of it.
  if (quay) for (const run of runsOf(quay.street, quay.walled, 40)) street(run, WHARF_STREET, { deep: 84 });
  // Along both sides of every canal. Such a street goes on over the mouth of another canal by a bridge.
  for (const { pts, half } of waters.canals) {
    yield;
    const wide = half > 25 ? QUAY + 6 : QUAY, off = half + SIDE + wide / 2 + 1;
    for (const side of [-1, 1]) for (const run of runsOf(beside(pts, side * off), (x, z) => within(x, z) && !b.set.blocked(x, z), 30)) street(run, wide, { deep: 74 });
  }
  for (const pts of edges) { yield; for (const run of runsOf(pts, (x, z) => within(x, z) && !b.set.blocked(x, z) && waters.off(x, z) > SIDE + QUAY / 2 && !chief(x, z) && great.off(x, z) > 30, 20)) street(run, EDGE, { deep: 84 }); }
  for (const { ring, seed, turn, square } of isles) {
    yield;
    const c = Math.cos(turn), s = Math.sin(turn), u = ring.map(([x, z]) => (x - seed[0]) * c + (z - seed[1]) * s), v = ring.map(([x, z]) => (z - seed[1]) * c - (x - seed[0]) * s), at = (p: number, q: number): P2 => [seed[0] + p * c - q * s, seed[1] + p * s + q * c];
    const dry = (x: number, z: number) => within(x, z) && !b.set.blocked(x, z) && !chief(x, z) && waters.off(x, z) > SIDE + QUAY / 2;
    /** Streets end at the island's edge, where another runs, or at the water. */
    const lay = (from: P2, to: P2, width: number) => { const n = Math.max(2, Math.round(len(from, to) / 90)), lean = b.between(-9, 9), pts = Array.from({ length: n + 1 }, (_, i): P2 => { const [x, z] = mix(from, to, i / n), w = lean * Math.sin((i / n) * Math.PI * 2); return [x - w * s, z + w * c]; }); for (const run of runsOf(pts, dry, 20)) street(run, width, { deep: 98 }); };
    const cuts = (list: readonly number[], other: readonly number[], v: number) => list.flatMap((_, k) => { const m = (k + 1) % list.length; return other[k] < v !== other[m] < v ? [list[k] + ((list[m] - list[k]) * (v - other[k])) / (other[m] - other[k])] : []; }).sort((p, q) => p - q);
    const lo = Math.min(...v), hi = Math.max(...v), step = b.between(222, 246), half = square ? square.d / 2 + 15 : 0;
    // The middle two lie along the square, and the others follow outwards.
    const rows: number[] = square ? [-half, half] : [b.between(-40, 40)];
    for (let q = rows[rows.length - 1] + step; q < hi - 60; q += step * b.between(0.94, 1.08)) rows.push(q);
    for (let q = rows[0] - step; q > lo + 60; q -= step * b.between(0.94, 1.08)) rows.unshift(q);
    for (const [k, q] of rows.entries()) {
      const found = cuts(u, v, q);
      for (let i = 0; i + 1 < found.length; i += 2) lay(at(found[i], q), at(found[i + 1], q), LANE);
      const next = rows[k + 1];
      if (next === undefined || found.length < 2) continue;
      if (square && q === -half) { for (const e of [-1, 1]) lay(at(e * (square.w / 2 + 11), q), at(e * (square.w / 2 + 11), next), LANE + 4); continue; }
      for (let p = found[0] + b.between(120, 420); p < found[found.length - 1] - 90; p += b.between(420, 820)) lay(at(p, q), at(p, next), LANE - 2);
    }
  }
  // Besides the bridges of the great streets and of those along the water, some lead from one island to the next. The narrowest will not let two people by.
  for (const { pts, half } of waters.canals) {
    yield;
    let next = b.between(180, 420);
    for (const [x, z, turn] of walk(pts, () => 20)) {
      if ((next -= 20) > 0) continue;
      const wide = half > 25 ? b.between(14, 22) : b.between(7, 15), far = half + SIDE + QUAY + 70, at = (d: number): P2 => [x - d * Math.sin(turn), z + d * Math.cos(turn)], ends = [at(-far), at(far)];
      // Not where another canal comes in, nor right beside a great street's own bridge.
      if (great.off(x, z) < 110 || [-far, -half - 12, half + 12, far].some((d) => { const [u, v] = at(d); return waters.off(u, v) < 8 || !within(u, v) || b.set.blocked(u, v); })) continue;
      street(ends, wide, { bare: 1 });
      next = b.between(430, 800);
    }
  }
  return out;
}

/** What is sold on some of its squares, and the paving of all the others. */
export function squaresOf(b: Builder, { squares }: City, gates: readonly P2[], water?: P2): Market[] {
  const chosen: Campo[] = [], rest = [...squares].filter((q) => q.w * q.d > 12_000 && Math.hypot(...q.at) > 1500);
  // As far from one another as they can well be.
  for (let n = 0; n < 11 && rest.length; n++) { const far = (q: Campo) => Math.min(...chosen.map((o) => len(o.at, q.at)), water ? 5000 - Math.min(4000, len(water, q.at)) * (n ? 0 : 1) : 5000), best = rest.reduce((p, q) => (far(q) > far(p) ? q : p)); chosen.push(best); rest.splice(rest.indexOf(best), 1); }
  const markets = shareOut(chosen.map(({ at, turn, w, d }) => { const ring = groundFor(b.rng, at, turn, w, d); return { ring, turn: boxOf(ring).turn, chief: false }; }), gates, [0, 0], water);
  const plain = squares.filter((q) => !chosen.includes(q));
  for (const { at, turn, w, d } of plain) b.add('strip', PAVING, Use.Ground, ...at, turn, w + 6, 1, d + 6, 0, 1);
  return markets;
}

/** The houses on the other three sides of the Mol Hara, wall to wall: grand ones, with inns and shops between (LoC 47). */
function molHara(b: Builder, { by, spin }: City, dress: Dress) {
  const { w, d } = MOL_HARA, DEPTH = 92, W = w / 2, D = d / 2;
  /** Along a line from p to q, with the square on the left of whoever walks it. Its ends are corners or streets. */
  const row = (p: P2, q: P2) => {
    const way = Math.atan2(q[1] - p[1], q[0] - p[0]), long = len(p, q), put = (at: number, wide: number, id: string) => {
      const u = at + wide / 2, o = DEPTH / 2 + 3, [x, z] = spin([p[0] + u * Math.cos(way) - o * Math.sin(way), p[1] + u * Math.sin(way) + o * Math.cos(way)]), turn = way + by + Math.PI, great = id !== 'ebou-dar-shop' && id !== 'ebou-dar-house';
      b.ground.take(x, z, wide * 0.94, DEPTH * 0.92, turn);
      homeOf(b, dress, houseOf(dress, id), x, z, turn, wide - 0.6, DEPTH, great ? 5 : 4, 1);
    };
    const small = (at: number, wide: number) => put(at, wide, b.rng() < 0.6 ? 'ebou-dar-shop' : 'ebou-dar-house'), grand = (at: number, wide: number) => put(at, wide, wide >= 72 && b.rng() < 0.55 ? 'ebou-dar-pillared-house' : 'ebou-dar-walked-house');
    for (let at = 0; long - at > 22;) {
      const rest = long - at;
      if (rest <= 38) { small(at, rest); break; }
      if (rest < 62) { small(at, rest / 2); small(at + rest / 2, rest / 2); break; }
      if (rest <= 96) { grand(at, rest); break; }
      const wide = rest < 134 ? rest - 36 : b.between(66, 96);
      grand(at, wide); at += wide;
      if (rest < 134 || b.rng() < 0.6) { const shop = Math.min(36, long - at); small(at, shop); at += shop; }
    }
  };
  // Its streets come in at the corners but for the one from the Dal Eira Gate. The Wandering Woman stands in the middle of the west side.
  row([-68, -D], [-W - 92, -D]); row([138, -D], [6, -D]);
  row([-W, -210], [-W, -84]); row([-W, 84], [-W, D + 20]);
  row([-106, D], [134, D]);
  b.build(standing('mol-hara', b.set.now), 0, 0, 0); // she points south, whichever way the square lies
}

/** A stone quay runs along the whole side of the city that lies on the water (ACoS 39, WH 28): its edge, and paving from there to the street.
 *  Canals come out through it. How high it stands is ours. */
export function quayside(b: Builder, { edge, walled }: Quay, { waters }: City) {
  const [dx, dz] = edge.length > 1 ? [edge[edge.length - 1][0] - edge[0][0], edge[edge.length - 1][1] - edge[0][1]] : [1, 0], far = Math.hypot(dx, dz) || 1, out: P2 = [dz / far, -dx / far], held = (x: number, z: number) => walled(x, z) && waters.off(x, z) > SIDE + 8;
  for (const run of runsOf(edge, held, 40)) {
    const inland = Math.sign(run[0][0] * out[0] + run[0][1] * out[1]) || 1, paved = run.map(([x, z]): P2 => [x - out[0] * inland * 34, z - out[1] * inland * 34]);
    b.lane(paved, 66, Way.Paved);
    for (let i = 1; i < run.length; i++) {
      const p = run[i - 1], q = run[i], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, turn = Math.atan2(q[1] - p[1], q[0] - p[0]), long = len(p, q);
      b.add('rampart', 'stone', Use.Wall, x, z, turn, long + 3, 15, 7, -12, b.between(0.9, 1));
      // The shore has dents that the quay is built out over, so its paving is a floor of its own there. No tree grows on it, nor right before it.
      b.add('strip', PAVING, Use.Ground, x - out[0] * inland * 34, z - out[1] * inland * 34, turn, long + 8, 1, 68, 0, 1);
      b.ground.take(x - out[0] * inland * 10, z - out[1] * inland * 10, long, 116, turn);
    }
  }
}
/** Where people dance in the streets: beside the fountain or the figure in some of the squares. */
export const dancesIn = (squares: readonly Campo[]): P2[] => squares.flatMap(({ at, turn, w, d }, n): P2[] => {
  const room = figureWide(n) / 2 + 20, [long, way] = d > w ? [d, turn + Math.PI / 2] : [w, turn];
  return n % 3 === 1 || long / 2 < room + 14 ? [] : [-1, 1].slice(n % 2).map((e): P2 => [at[0] + e * room * Math.cos(way), at[1] + e * room * Math.sin(way)]);
});

/** What the streets have: bridges, the figure or fountain in each square, and barges by the quays. */
export function* adorn(b: Builder, city: City, bridges: readonly Bridge[], dress: Dress): Generator<void, void> {
  const { waters, squares, spin } = city, raise = () => Raise.from('altaran', forms, common, b.rng()), pale = [PLASTER, PLASTER, 'whitestone', 'stone'] as const;
  molHara(b, city, dress);
  const shops = spin(SHOPS), chief = bridges.filter((o) => o.over > 70 && len([o.x, o.z], shops) < 700).sort((p, q) => q.wide - p.wide || len([p.x, p.z], shops) - len([q.x, q.z], shops))[0];
  for (const [i, o] of bridges.entries()) {
    if (i % 40 === 0) yield;
    if (o === chief) { b.build(standing('ebou-dar-shop-bridge', b.set.now).filter((p) => p.mat !== WATER), o.x, o.z, o.turn - Math.PI / 2); continue; } // the canal brings its own water
    const r = raise(), mat = b.pick(pale), great = o.over > 50, wide = o.wide + 2.6, long = o.long;
    r.put(great ? 'canal-bridge-three' : 'canal-bridge', mat, 0, 0.15 - DEEP, 0, { size: [long, DEEP, wide], seen: 0, shade: b.between(0.92, 1.02) });
    for (const s of [-1, 1]) {
      r.put('canal-rail', mat, 0, 0.1, s * (wide / 2 - 0.65), { size: [long - 2, 3.3, 1.25], seen: 8 });
      if (wide > 20) for (const e of [-1, 1]) r.put('canal-post', mat, e * (long / 2 - 0.2), 0, s * (wide / 2 - 0.65), { seen: 3 });
    }
    b.build(r.parts, o.x, o.z, o.turn);
  }
  for (const [n, { at, turn, w, d }] of squares.entries()) {
    if (n % 20 === 0) yield;
    if (Math.min(w, d) < figureWide(n) + 34) continue;
    b.build(figure(n, b.rng()), ...at, turn + Math.PI / 2 * Math.floor(b.rng() * 4));
  }
  // Barges lie along the quays, and some are on their way. None is under a bridge.
  const near = new Map<number, Bridge[]>(), key = (x: number, z: number) => Math.round(x / 200) * 65536 + Math.round(z / 200), open = (x: number, z: number, room: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of near.get(key(x + i * 200, z + j * 200)) ?? []) if (Math.hypot(o.x - x, o.z - z) < room + o.wide / 2) return false; return true; };
  for (const o of bridges) { const k = key(o.x, o.z), c = near.get(k); if (c) c.push(o); else near.set(k, [o]); }
  for (const { pts, half } of waters.canals) {
    yield;
    const great = half > 25;
    let next = b.between(30, 200);
    for (const [x, z, turn] of walk(pts, () => 20)) {
      if ((next -= 20) > 0) continue;
      const long = great ? b.between(34, 48) : b.between(30, 38), beam = great ? b.between(8, 10) : b.between(6.5, 8), side = b.rng() < 0.5 ? -1 : 1, moored = b.rng() < 0.62, off = side * (moored ? half - beam / 2 - 1.2 : half * b.between(0.1, 0.35)), at: P2 = [x - off * Math.sin(turn), z + off * Math.cos(turn)], c = Math.cos(turn), s = Math.sin(turn);
      // Moored, it has the wall beside it over its whole length.
      const fits = open(...at, long / 2 + 8) && [-1, 1].every((e) => { const u = at[0] + e * (long / 2 + 3) * c, v = at[1] + e * (long / 2 + 3) * s, o = waters.near(u, v); return o.half === half && o.off < -beam / 2 - (moored ? 0.2 : 2) && (!moored || o.off > -beam / 2 - 5) && !b.set.blocked(u, v); });
      if (!fits) { next = 40; continue; }
      const r = raise();
      r.put('barge', 'wood', 0, WET - DEEP - 0.25, 0, { size: [long, undefined, beam], seen: 20, shade: b.between(0.8, 1.35) });
      if (moored) for (const e of [-1, 1]) r.put('mooring-pole', 'wood', e * (long / 2 + 1.5), -DEEP, -side * (beam / 2 - 0.5), { seen: 4, shade: b.between(0.9, 1.3) });
      b.build(r.parts, ...at, turn + (moored ? 0 : b.between(-0.05, 0.05)));
      next = great ? b.between(90, 330) : b.between(150, 620);
    }
  }
  // Steps down to the water, by the bridges.
  for (const [i, o] of bridges.entries()) {
    if (i % 60 === 0) yield;
    if (b.rng() > 0.4) continue;
    const { way, half } = waters.near(o.x, o.z), e = b.rng() < 0.5 ? -1 : 1, side = b.rng() < 0.5 ? -1 : 1, along = e * (o.wide / 2 + 15 + Math.abs(Math.cos(o.turn - way)) * half), off = side * (half - 2.5), at = (u: number, v: number): P2 => [o.x + u * Math.cos(way) - v * Math.sin(way), o.z + u * Math.sin(way) + v * Math.cos(way)], [x, z] = at(along, off);
    if ([-11, 11].some((u) => { const n = waters.near(...at(along + u, off)); return n.half !== half || Math.abs(n.off + 2.5) > 0.6 || b.set.blocked(...at(along + u, off)); }) || !open(x, z, 13)) continue;
    b.build(raise().put('canal-steps', 'stone', 0, -DEEP, 0, { seen: 9 }).parts, x, z, way + (side > 0 ? Math.PI : 0)); // the water lies at its front
  }
}
