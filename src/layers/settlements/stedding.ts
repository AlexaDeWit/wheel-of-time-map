// A stedding, lived in or left: where each Great Tree, mound and path goes. The Ogier kit (src/kits/ogier) says what each of them
// looks like, and research/stedding.json which of this is told. No stedding but Tsofu is described, so every plan here is
// our own. All are laid out by the same rules, each from a seed of its own, and no two are alike.
import { common } from '../../kits/common';
import { Raise, type Placed } from '../../kits/format';
import ogier from '../../kits/ogier';
import { STEPS, gate, stump } from '../../kits/ogier/alone';
import { greatTree, hall, house, tree } from '../../kits/ogier/build';
import { PLACES, bed } from '../../kits/ogier/own/places';
import { boulder, bramble, fragment, pool } from '../../kits/ogier/left';
import { GRASS, GRAY, LANE, STONE, SUNG, TROD } from '../../kits/ogier/stuffs';
import { ruin } from '../../kits/ruin';
import { STUMP_R } from '../../kits/ogier/trees';
import { Biome } from '../../contracts';
import type { Mat } from './kits';
import { THICK, Use, type P2 } from './basics';
import type { Builder, Street } from './plan';
import { seeded } from './random';
import type { Stedding } from './size';

/** Of the abandoned one on Toman Head, hidden in dense shrubs (TGH 40). In feet from it, as their places on the map lie. */
export const TOMAN_GATE: P2 = [2400, 1800];

/** What the plan hands on besides its parts. `clear` are circles, in feet, where the wood's own trees keep out. */
export interface Laid { stand: P2; streets: Street[]; clear: { x: number; z: number; r: number }[]; homes: number }

/** Ground that the Blight has taken. */
const DEAD: Mat = `road|${Biome.Blight}`;
const TAU = Math.PI * 2;
/** Things by where they are, to ask quickly what is near. */
class Near<T extends { x: number; z: number }> {
  private readonly cells = new Map<number, T[]>();
  constructor(private readonly size: number) {}
  private key(i: number, j: number) { return (i + 4096) * 8192 + j + 4096; }
  add(t: T) { const k = this.key(Math.floor(t.x / this.size), Math.floor(t.z / this.size)), c = this.cells.get(k); if (c) c.push(t); else this.cells.set(k, [t]); }
  /** All within `size` of a point, and some further off. */
  *at(x: number, z: number): Generator<T> { const i = Math.floor(x / this.size), j = Math.floor(z / this.size); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) yield* this.cells.get(this.key(i + a, j + b)) ?? []; }
}
/** Of the places that the Ogier range has, those that somebody lives in. */
const HOUSES: ReadonlySet<string> = new Set(['sung', 'stone', 'pair', 'table']);
interface Taken { x: number; z: number; r: number }
interface Node { x: number; z: number; /** The way on, as a heading whose 0 is east and quarter turn south. */ dir: number }

/** Something made with the kit, in a frame of its own. */
const made = (seed: number, make: (r: Raise) => void): Placed[] => { const r = Raise.from(ogier.id, ogier.parts, common, seed); make(r); return r.parts; };
/** What one sees of a house from across the wood is its mound. All else on it comes in nearer by. */
const dressed = (parts: Placed[]) => parts.map((p) => (/:earth-/.test(p.shape) ? { ...p, seen: p.w } : /:wild-/.test(p.shape) || p.seen !== 0 ? p : { ...p, seen: Math.sqrt(p.w * p.h) }));

export function* living(b: Builder, { radius: R, homes, waygate }: Stedding, seed: number): Generator<void, Laid> {
  const rng = seeded(seed), between = (a: number, c: number) => a + (c - a) * rng(), blocked = (x: number, z: number) => b.set.blocked(x, z);
  const taken = new Near<Taken>(300), clear: Laid['clear'] = [], streets: Street[] = [];
  const take = (x: number, z: number, r: number, open = r) => { taken.add({ x, z, r }); clear.push({ x, z, r: open }); };
  const free = (x: number, z: number, r: number) => { for (const t of taken.at(x, z)) if (Math.hypot(t.x - x, t.z - z) < t.r + r) return false; return !blocked(x, z); };

  // No edge of a town is round: this one reaches further out on some sides, by a share of R.
  const lobes = [rng() * TAU, rng() * TAU, rng() * TAU], edge = (a: number) => R * (1 + 0.13 * Math.sin(2 * a + lobes[0]) + 0.1 * Math.sin(3 * a + lobes[1]) + 0.06 * Math.sin(5 * a + lobes[2])), within = (x: number, z: number) => Math.hypot(x, z) < edge(Math.atan2(z, x));
  // The stump, in its open space. The hall looks at it from the foot of a Great Tree.
  const round = rng() * TAU, facing = rng() * TAU;
  b.build(made(seed + 1, stump), 0, 0, round);
  for (let k = 0; k < 6; k++) b.add('strip', LANE, Use.Ground, 0, 0, round + (k * Math.PI) / 6, 376, 0.5, 101, THICK, TROD);
  take(0, 0, 215, 205);
  const ahead = (far: number): P2 => [-Math.sin(facing) * far, Math.cos(facing) * far], [hx, hz] = ahead(440), [gx, gz] = ahead(662);
  b.build(made(seed + 2, hall), hx, hz, facing + Math.PI);
  take(hx, hz, 150, 165);

  const great: { x: number; z: number; big: number }[] = [], spaced = new Near<{ x: number; z: number; big: number }>(1020);
  const grow = (x: number, z: number, big: number) => { const t = { x, z, big }; great.push(t); spaced.add(t); take(x, z, 66 * big, 88 * big); };
  grow(gx, gz, 1.08);
  // Far apart everywhere, and further towards the edge. They go on into the wood, where nobody lives.
  for (let i = 0; i < 5000; i++) {
    if (i % 500 === 499) yield;
    const a = rng() * TAU, r = R * 1.45 * Math.sqrt(rng()), x = r * Math.cos(a), z = r * Math.sin(a), room = 450 + 560 * Math.min(1, r / R) ** 1.5;
    if (r < 380 || !free(x, z, 90)) continue;
    let near = false;
    for (const t of spaced.at(x, z)) if (Math.hypot(t.x - x, t.z - z) < room) { near = true; break; }
    if (!near) grow(x, z, between(0.88, 1.12));
  }
  const kinds = Array.from({ length: 7 }, (_, k) => { const big = 0.88 + 0.04 * k, all = made(seed + 10 + k, (r) => greatTree(r, 0, 0, big)), root = (p: Placed) => p.shape === 'ogier:wild-great-root'; return { top: all.filter((p) => !root(p)), roots: all.filter(root) }; });
  const roots: [P2, P2][] = [];
  for (const [i, t] of great.entries()) {
    if (i % 40 === 39) yield;
    const k = kinds[Math.min(6, Math.round((t.big - 0.88) / 0.04))], turn = rng() * TAU, c = Math.cos(turn), s = Math.sin(turn);
    b.build(k.top, t.x, t.z, turn);
    for (const p of k.roots) { // each lies on the ground under itself
      const x = t.x + p.x * c - p.z * s, z = t.z + p.x * s + p.z * c, way = p.turn + turn, at = (v: number): P2 => [x - Math.sin(way) * v * p.d, z + Math.cos(way) * v * p.d];
      b.build([{ ...p, x: 0, z: 0, turn: 0, up: p.up - 0.5, seen: 50 }], x, z, way);
      roots.push([at(-0.5), at(0.28)]);
    }
  }

  // Paths wind out from the stump's steps, and fork until no part of the town is far from one.
  const nodes = new Near<Node>(420), legs = new Near<{ x: number; z: number; a: P2; c: P2 }>(160), STEP = 42;
  const wander = (from: Node, to: P2 | null, most: number) => {
    const pts: P2[] = [[from.x, from.z]];
    let { x, z, dir } = from;
    const lean = between(-0.5, 0.5);
    for (let n = 0; n < most; n++) {
      const aim = to ? Math.atan2(to[1] - z, to[0] - x) : from.dir + lean * Math.sin(n * 0.11);
      let best = dir, score = -Infinity;
      for (let t = -0.6; t <= 0.6; t += 0.12) { // round the trunks, and not too straight
        const u = x + Math.cos(dir + t) * STEP, v = z + Math.sin(dir + t) * STEP;
        let room = 60;
        for (const o of taken.at(u, v)) if (o.r > 50) room = Math.min(room, Math.hypot(o.x - u, o.z - v) - o.r);
        const off = Math.abs(((dir + t - aim + Math.PI * 5) % TAU) - Math.PI), s = Math.min(room, 24) / 8 - off * 1.3 - Math.abs(t) * 0.8 + rng() * 0.8 - (blocked(u, v) ? 50 : 0) - (room < 0 ? 20 : 0);
        if (s > score) { score = s; best = dir + t; }
      }
      dir = best;
      const u = x + Math.cos(dir) * STEP, v = z + Math.sin(dir) * STEP;
      if (blocked(u, v)) break;
      let met = false; // where it comes up to another path, it ends on it
      if (n > 4) for (const o of nodes.at(u, v)) if (Math.hypot(o.x - u, o.z - v) < 30) { pts.push([o.x, o.z]); met = true; break; }
      if (met) break;
      pts.push([u, v]); x = u; z = v;
      if (to && Math.hypot(to[0] - x, to[1] - z) < STEP) break;
      if (!within(x, z) && !(to && !within(...to))) break;
    }
    if (pts.length < 3) return null;
    for (let i = 1; i < pts.length; i++) {
      const [a, c] = [pts[i - 1], pts[i]];
      nodes.add({ x: c[0], z: c[1], dir: Math.atan2(c[1] - a[1], c[0] - a[0]) });
      legs.add({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, a, c });
    }
    streets.push({ pts, width: 10, canal: false });
    return pts;
  };
  const mains = STEPS.map((s) => { const a = s + round, dir = a + Math.PI / 2, r = STUMP_R + 14; return wander({ x: -Math.sin(a) * r, z: Math.cos(a) * r, dir }, null, Math.ceil((R * 1.1) / STEP)); });
  for (let i = 0; i < 9000; i++) {
    if (i % 300 === 299) yield;
    const a = rng() * TAU, r = edge(a) * Math.sqrt(rng()), x = r * Math.cos(a), z = r * Math.sin(a), apart = 235 + 150 * (r / R) ** 2;
    if (!free(x, z, 20)) continue;
    let near: Node | undefined, far = Infinity;
    for (const o of nodes.at(x, z)) { const d = Math.hypot(o.x - x, o.z - z); if (d < far) { far = d; near = o; } }
    if (!near || far < apart) continue;
    wander({ ...near, dir: Math.atan2(z - near.z, x - near.x) }, [x, z], 16);
  }
  yield;
  // To the hall's door, and out of the stedding to its Waygate.
  const first = ahead(STUMP_R + 30), door = ahead(440 - 140);
  streets.push({ pts: [first, door], width: 14, canal: false }); legs.add({ x: (first[0] + door[0]) / 2, z: (first[1] + door[1]) / 2, a: first, c: door });
  const out = rng() * TAU, way: P2 = waygate ?? [Math.cos(out) * (R * 1.5 + 300), Math.sin(out) * (R * 1.5 + 300)];
  if (!blocked(...way)) {
    let end: P2 = [0, 0];
    for (const m of mains) if (m && Math.hypot(m.at(-1)![0] - way[0], m.at(-1)![1] - way[1]) < Math.hypot(end[0] - way[0], end[1] - way[1])) end = m.at(-1)!;
    const turn = Math.atan2(-(end[0] - way[0]), end[1] - way[1]), to: P2 = [way[0] - Math.sin(turn) * 40, way[1] + Math.cos(turn) * 40];
    wander({ x: end[0], z: end[1], dir: Math.atan2(way[1] - end[1], way[0] - end[0]) }, to, 400);
    b.build(made(seed + 3, gate), way[0], way[1], turn);
    take(way[0], way[1], 40, 52);
  }

  // Mounds, each looking at the path that passes it. Fewer towards the edge, until there are no more.
  const designs = Array.from({ length: 24 }, (_, k) => {
    const wide = 0.82 + 0.3 * ((k * 7) % 24) / 23;
    return { wide, parts: dressed(made(seed + 40 + k, (r) => {
      house(r, { wide, high: r.between(0.9, 1.1), windows: r.pick([[-2.5, -1.4, -0.62, 0.62, 1.5], [-1.5, -0.62, 0.62, 1.4, 2.5], [-2.2, -0.62, 0.62, 2.3], [-1.3, 0.62, 1.3]]), chimneys: r.pick([[[-0.24, -0.3]], [[0.3, -0.2]], [[-0.3, 0], [0.28, -0.35]]]) });
      if (r.rng() < 0.6) r.put('bench-sung', SUNG, r.pick([-1, 1]) * 20 * wide, 0, 48 * wide, { shade: 1.2, turn: r.between(-0.3, 0.3) });
      if (r.rng() < 0.35) { r.put('bucket', SUNG, 15 * wide, 0, 50 * wide); r.from(13 * wide, 0, 45.5 * wide, 0.2).put('tools', SUNG, 0, 0, 0, { shade: 1.1 }); }
      if (r.rng() < 0.4) bed(r.from(r.pick([-1, 1]) * 35 * wide, 0, 42 * wide, r.between(-0.4, 0.4)));
    })) };
  });
  let many = 0;
  /** The nearest point of a path. */
  const path = (x: number, z: number) => {
    let far = Infinity, at: P2 = [0, 0];
    for (const { a: p, c: q } of legs.at(x, z)) {
      const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), u = p[0] + dx * t, v = p[1] + dz * t, d = Math.hypot(u - x, v - z);
      if (d < far) { far = d; at = [u, v]; }
    }
    return { far, at };
  };
  // What a town has besides plain houses takes its ground first, for it needs more of it. The largest come before the rest.
  for (const [k, { id, r: room, door, per, sure, make }] of PLACES.entries()) {
    yield;
    const want = Math.max(sure ? 1 : 0, Math.round(homes / per)), kinds = Array.from({ length: Math.min(3, want) }, (_, n) => dressed(made(seed + 100 + 10 * k + n, make)));
    for (let i = 0, n = 0; i < want * 200 && n < want; i++) {
      if (i % 2000 === 1999) yield;
      const a = rng() * TAU, r = edge(a) * Math.sqrt(rng()) * 0.94, x = r * Math.cos(a), z = r * Math.sin(a);
      if (!free(x, z, room)) continue;
      const { far, at } = path(x, z);
      if (far < room + 8 || far > 140) continue;
      const turn = Math.atan2(-(at[0] - x), at[1] - z);
      b.build(kinds[n % kinds.length], x, z, turn);
      lane([[x - Math.sin(turn) * door, z + Math.cos(turn) * door], at], 8);
      for (let d = room; d < far; d += 18) clear.push({ x: x - Math.sin(turn) * d, z: z + Math.cos(turn) * d, r: 15 });
      take(x, z, room, room + 6);
      n++; if (HOUSES.has(id)) many++;
    }
  }
  for (let i = 0; i < homes * 60 && many < homes; i++) {
    if (i % 2000 === 1999) yield;
    const a = rng() * TAU, r = edge(a) * Math.sqrt(rng()) ** 1.25, x = r * Math.cos(a), z = r * Math.sin(a), design = designs[Math.floor(rng() * designs.length)], w = design.wide;
    if (!free(x, z, 53 * w)) continue;
    const { far, at } = path(x, z);
    if (far < 52 * w + 8 || far > 140) continue;
    const turn = Math.atan2(-(at[0] - x), at[1] - z);
    b.build(design.parts, x, z, turn);
    if (far > 60 * w + 8) lane([[x - Math.sin(turn) * 46 * w, z + Math.cos(turn) * 46 * w], at], 7);
    for (let d = 70 * w; d < far; d += 18) clear.push({ x: x - Math.sin(turn) * d, z: z + Math.cos(turn) * d, r: 14 }); // no tree in the way to the door
    take(x, z, 50 * w, 62 * w);
    many++;
  }
  yield;
  /** Trodden earth from point to point, in lengths that lap. */
  function lane(pts: readonly P2[], width: number) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az);
      b.add('strip', LANE, Use.Ground, (ax + bx) / 2, (az + bz) / 2, Math.atan2(bz - az, bx - ax), l + width * 0.5, 0.5, width * between(0.9, 1.1), THICK, TROD * between(0.97, 1.03));
    }
  }
  const held = new Near<{ x: number; z: number; r: readonly [P2, P2] }>(160);
  for (const r of roots) held.add({ x: (r[0][0] + r[1][0]) / 2, z: (r[0][1] + r[1][1]) / 2, r });
  let n = 0;
  for (const s of streets) {
    if (++n % 50 === 0) yield;
    lane(s.pts, s.width);
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1], c = s.pts[i], dx = c[0] - a[0], dz = c[1] - a[1];
      clear.push({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, r: 26 });
      for (const { r: [p, q] } of held.at(a[0], a[1])) { // earth goes over a root wherever a path meets one
        const ex = q[0] - p[0], ez = q[1] - p[1], d = dx * ez - dz * ex, t = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / d, u = ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / d;
        if (Math.abs(d) > 1 && t >= 0 && t < 1 && u > 0 && u < 1) b.build(made(seed, (m) => m.put('ramp', LANE, 0, 0, 0, { size: [14, 6.4 - 3 * u, 38], seen: 6, shade: TROD })), a[0] + dx * t, a[1] + dz * t, Math.atan2(-dx, dz));
      }
    }
  }
  return { stand: ahead(-(STUMP_R + 45)), streets, clear, homes: many };
}

/** One that the Ogier left. The mounds have sunk to humps under old oaks, round a clear pool. Where the Blight has come, nothing green is left. */
export function* left(b: Builder, seed: number, { radius: R, blighted = false, waygate }: { radius: number; blighted?: boolean; waygate?: P2 }): Generator<void, Laid> {
  const rng = seeded(seed), taken = new Near<Taken>(330), clear: Laid['clear'] = [];
  const free = (x: number, z: number, r: number) => { for (const t of taken.at(x, z)) if (Math.hypot(t.x - x, t.z - z) < t.r + r) return false; return !b.set.blocked(x, z); };
  const take = (x: number, z: number, r: number, open = r) => { taken.add({ x, z, r }); if (open) clear.push({ x, z, r: open }); };
  const bare = (parts: Placed[]) => !blighted ? parts : parts.filter((p) => !/:wild-|:creeper$|:roots$|:grass-|:flowers-/.test(p.shape) && !/^(crown|trunk)$/.test(p.shape)).map((p): Placed => (p.mat === GRASS ? { ...p, mat: DEAD } : p));
  if (!blighted) b.build(made(seed, pool), 0, 0, rng() * TAU);
  take(0, 0, 26, 40);
  const turn = rng() * TAU, far = R * 0.34, hill = bare(ruin(ogier, made(seed + 1, hall), 'buried', seed));
  b.build(dressed(hill), -Math.sin(turn) * far, Math.cos(turn) * far, turn + Math.PI);
  take(-Math.sin(turn) * far, Math.cos(turn) * far, 130);
  const humps = Array.from({ length: 6 }, (_, k) => dressed(bare(ruin(ogier, made(seed + 10 + k, (r) => house(r, { wide: 0.85 + 0.05 * k, windows: [-1.4, -0.62, 0.62, 1.5] })), 'buried', seed + k))));
  const scatter = (want: number, out: number, room: number, put: (x: number, z: number) => void) => { for (let i = 0, n = 0; i < want * 25 && n < want; i++) { const a = rng() * TAU, r = out * Math.sqrt(rng()), x = r * Math.cos(a), z = r * Math.sin(a); if (free(x, z, room)) { put(x, z); n++; } } };
  scatter(Math.round((R / 200) ** 2), R * 0.9, 56, (x, z) => { b.build(humps[Math.floor(rng() * humps.length)], x, z, rng() * TAU); take(x, z, 50, 55); });
  yield;
  if (!blighted) {
    const oaks = Array.from({ length: 6 }, (_, k) => made(seed + 30 + k, (r) => tree(r, 0, 0, 90 + 3 * k, 'oak')));
    scatter(Math.round((R / 120) ** 2), R * 1.15, 24, (x, z) => { b.build(oaks[Math.floor(rng() * oaks.length)], x, z, rng() * TAU); take(x, z, 22, 40); });
  }
  const way = rng() * TAU, [x, z] = waygate ?? [Math.cos(way) * R * 1.5, Math.sin(way) * R * 1.5];
  if (!b.set.blocked(x, z)) { // the coping is told of Tsofu's alone. Toman Head's stands among shrubs that hide it
    const face = rng() * TAU;
    b.build(made(seed + 2, (r) => { r.put('waygate', STONE, 0, 0, 0, { seen: 0, shade: GRAY * 1.1 }); }), x, z, face);
    take(x, z, 14, 40);
    if (waygate) for (let i = 0; i < 26; i++) { const a = (i / 13) * TAU, r = (i < 13 ? 15 : 23) + 3 * rng(); b.build(made(seed + 60 + i, (m) => bramble(m, 2.7)), x + r * Math.cos(a), z + r * Math.sin(a), rng() * TAU); }
  }
  return { stand: [34, 0], streets: [], clear, homes: 0 };
}

/** The one with Hawkwing's statue: low hills with no trees on them, a pool, and the giant's pieces among brambles. */
export function* fallen(b: Builder, seed: number, R: number): Generator<void, Laid> {
  const rng = seeded(seed), taken = new Near<Taken>(330), dry = (x: number, z: number) => !b.set.blocked(x, z);
  const put = (x: number, z: number, turn: number, r: number, make: (r: Raise) => void, k: number) => { if (!dry(x, z)) return; b.build(made(seed + k, make), x, z, turn); taken.add({ x, z, r }); };
  put(0, 0, rng() * TAU, 24, pool, 0);
  put(-62, -58, -0.75, 24, (r) => fragment(r, 'wild-giant-eye', undefined, 5), 1); // it looks at the pool
  put(430, -310, 0.5, 30, (r) => fragment(r, 'wild-giant-hand', undefined, 5), 2);
  for (let i = 0, n = 0; i < 900 && n < 46; i++) {
    const a = rng() * TAU, r = R * rng() ** 0.7, x = r * Math.cos(a), z = r * Math.sin(a);
    let room = true; for (const t of taken.at(x, z)) if (Math.hypot(t.x - x, t.z - z) < t.r + 48) { room = false; break; }
    if (room) { put(x, z, rng() * TAU, 20, boulder, 10 + i); n++; }
  }
  yield;
  for (let i = 0, n = 0; i < 1200 && n < 260; i++) {
    const a = rng() * TAU, r = R * 1.15 * Math.sqrt(rng()), x = r * Math.cos(a), z = r * Math.sin(a);
    let room = true; for (const t of taken.at(x, z)) if (Math.hypot(t.x - x, t.z - z) < t.r + 4) { room = false; break; }
    if (room && dry(x, z)) { b.build(made(seed + 2000 + (i % 40), bramble), x, z, rng() * TAU); n++; }
  }
  return { stand: [24, 18], streets: [], clear: [{ x: 0, z: 0, r: R * 1.4 }], homes: 0 };
}
