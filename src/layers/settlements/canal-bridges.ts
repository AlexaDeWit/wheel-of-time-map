// The low stone bridges of Illian, where a street meets a canal.
//
// Told: canals criss-cross the city, and low arches of stone carry the streets over them (TDR 42, ACoS 41). The Bridge of Flowers leads over a canal
// with foul water into the quarter by the port (TGH 9, TDR 42).
// Ours: which streets have one. Lanes that end at a canal are led over it, and canals on into each other. The bridge nearest the port is the one with the name.
import illianer from '../../kits/illianer';
import { common } from '../../kits/common';
import { deck, REACH } from '../../kits/illianer/parts';
import { Raise, type Placed } from '../../kits/format';
import { Way } from '../../core/ways';
import { walk, type P2 } from './basics';
import type { Builder } from './plan';

interface Line { pts: P2[]; width: number }
interface Laid extends Line { canal: boolean }
export interface CanalBridge { x: number; z: number; /** The way the street goes over. */ turn: number; /** Feet of street, and of water. */ width: number; water: number }

/** Feet from one bridge to the next at least, and of a cell in which ways are looked up. */
const APART = 110, CELL = 200;
/** Feet that a canal goes on to reach the next one, or as far again beyond a street. Feet from a canal within which a lane comes to it, how far apart
 *  two such lanes may lie on either bank to be joined, how far a lane goes on beyond the water to the next street, and the bank at the foot of a bridge. */
const ON = 260, SHORT = 42, ASKEW = 90, BEYOND = 420, BANK = 26;

interface Side { a: P2; u: number; v: number; long: number; /** Feet of it before this stretch. */ before: number; of: Line; canal: boolean; line: number }
interface Hit { t: number; side: Side; at: P2 }
/** Streets and canals, to be found by where they are. */
class Net {
  private readonly cells = new Map<number, Side[]>();
  constructor(ways: readonly (Line & { canal?: boolean })[]) { ways.forEach((w, n) => this.add(w, n)); }
  private key(x: number, z: number) { return Math.floor(x / CELL) * 65536 + Math.floor(z / CELL); }
  add(of: Line & { canal?: boolean }, line: number, from = 1) {
    let before = 0;
    for (let i = from; i < of.pts.length; i++) {
      const a = of.pts[i - 1], b = of.pts[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), side: Side = { a, u: (b[0] - a[0]) / (long || 1), v: (b[1] - a[1]) / (long || 1), long, before, of, canal: !!of.canal, line }, seen = new Set<number>();
      for (let s = 0; s <= long + 50; s += 50) { const t = Math.min(s, long), k = this.key(a[0] + side.u * t, a[1] + side.v * t); if (!seen.has(k)) { seen.add(k); const c = this.cells.get(k); if (c) c.push(side); else this.cells.set(k, [side]); } }
      before += long;
    }
  }
  near(x: number, z: number): Side[] { const out: Side[] = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) out.push(...(this.cells.get(this.key(x + i * CELL, z + j * CELL)) ?? [])); return out; }
  /** The nearest one: how far along that stretch of it, how far to its left, and how far off. */
  nearest(x: number, z: number, which: (s: Side) => boolean) {
    let best: { s: number; off: number; d: number; side: Side } | undefined;
    for (const side of this.near(x, z)) if (which(side)) { const p = x - side.a[0], q = z - side.a[1], s = Math.min(side.long, Math.max(0, p * side.u + q * side.v)), d = Math.hypot(p - side.u * s, q - side.v * s); if (!best || d < best.d) best = { s, off: q * side.u - p * side.v, d, side }; }
    return best;
  }
  /** What a straight line meets, nearest first. */
  hits([x, z]: P2, [u, v]: P2, far: number, which: (s: Side) => boolean): Hit[] {
    const out: Hit[] = [], seen = new Set<Side>();
    for (let d = 0; d <= far + CELL / 2; d += CELL) for (const side of this.near(x + u * d, z + v * d)) {
      if (seen.has(side) || !which(side)) continue;
      seen.add(side);
      const det = u * side.v - v * side.u; if (Math.abs(det) < 0.7) continue; // it runs beside, or too much aslant
      const dx = side.a[0] - x, dz = side.a[1] - z, t = (dx * side.v - dz * side.u) / det, s = (dx * v - dz * u) / det;
      if (t >= 0 && t <= far && s >= 0 && s <= side.long) out.push({ t, side, at: [x + u * t, z + v * t] });
    }
    return out.sort((a, b) => a.t - b.t);
  }
}
const unit = (a: P2, b: P2): P2 => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
const step = ([x, z]: P2, [u, v]: P2, d: number): P2 => [x + u * d, z + v * d];

/** Joins canals up into one water, and lanes over it: streets as they are laid out end at the canals, and canals at the streets. `ok` says where there is
 *  room. Changes the ends of what it is given, and adds nothing. */
export function* knit(ways: readonly Laid[], ok: (x: number, z: number) => boolean): Generator<void, void> {
  const net = new Net(ways), open = (a: P2, d: P2, far: number) => { for (let t = 0; t <= far; t += 20) if (!ok(...step(a, d, t))) return false; return true; };
  const grow = (w: Laid, line: number, end: 0 | 1, more: P2[]) => { if (end) { const n = w.pts.length; w.pts.push(...more); net.add(w, line, n); } else { w.pts.unshift(...more.reverse()); net.add({ ...w, pts: w.pts.slice(0, more.length + 1) }, line); } };
  let n = 0;
  for (const [line, w] of ways.entries()) if (w.canal && w.pts.length > 1) for (const end of [0, 1] as const) {
    if (++n % 20 === 0) yield;
    const at = end ? w.pts.at(-1)! : w.pts[0], to = unit(end ? w.pts.at(-2)! : w.pts[1], at);
    const all = net.hits(at, to, ON * 2, (s) => s.line !== line), water = all.find((h) => h.side.canal), street = all.find((h) => !h.side.canal && h.t > 1);
    // Straight on into the next one, under one street at most.
    if (water && water.t > 1 && water.t <= (street && street.t < water.t ? ON * 2 : ON) && all.filter((h) => !h.side.canal && h.t < water.t).length < 2 && open(at, to, water.t)) grow(w, line, end, [water.at]);
  }
  interface End { line: number; end: 0 | 1; foot: P2; /** Away from the lane, straight over the water. */ to: P2; side: Side }
  /** The lane as it now is, from its other end to where it is still on dry land: its end may lie in the middle of the water. */
  const dry = ({ line, end, foot, to, side }: End): P2[] => {
    const cut = end ? [...ways[line].pts] : [...ways[line].pts].reverse(), room = side.of.width / 2 + BANK;
    while (cut.length && (foot[0] - cut.at(-1)![0]) * to[0] + (foot[1] - cut.at(-1)![1]) * to[1] < room) cut.pop();
    return cut;
  };
  const ends: End[] = [];
  for (const [line, w] of ways.entries()) if (!w.canal && w.pts.length > 1) for (const end of [0, 1] as const) {
    if (++n % 20 === 0) yield;
    const at = end ? w.pts.at(-1)! : w.pts[0], from = end ? w.pts.at(-2)! : w.pts[1], c = net.nearest(...at, (s) => s.canal);
    if (!c || c.d > c.side.of.width / 2 + SHORT) continue;
    const near = step(c.side.a, [c.side.u, c.side.v], c.s), all = ways[c.side.line].pts;
    if ([all[0], all.at(-1)!].some((p) => Math.hypot(p[0] - near[0], p[1] - near[1]) < 1)) continue; // it comes to the end of one
    // Which bank it comes from: its last stretch tells, or if that hardly leaves the water, the whole of it.
    const { side } = c, off = ([x, z]: P2) => (z - side.a[1]) * side.u - (x - side.a[0]) * side.v, far = Math.abs(off(from)) > side.of.width / 2 ? off(from) : off(w.pts[end ? 0 : w.pts.length - 1]);
    const e: End = { line, end, foot: near, to: far > 0 ? [side.v, -side.u] : [-side.v, side.u], side };
    if (dry(e).length) ends.push(e);
  }
  const used = new Set<End>(), bridges: P2[] = [], over = (e: End, more: P2[]) => {
    const w = ways[e.line], cut = dry(e); used.add(e);
    if (!cut.length) return;
    w.pts.splice(0, Infinity, ...(e.end ? [...cut, ...more] : [...cut, ...more].reverse())); net.add(w, e.line);
  }, fits = (e: End, at: P2) => !bridges.some((b) => Math.hypot(b[0] - at[0], b[1] - at[1]) < APART + 20) && ok(...at) && ok(...step(at, e.to, e.side.of.width / 2 + BANK));
  // Two that end across from each other, or nearly, meet at the foot of one bridge.
  for (const e of ends) if (!used.has(e)) {
    let best: End | undefined, least = ASKEW;
    for (const o of ends) if (o !== e && !used.has(o) && o.side.line === e.side.line && o.line !== e.line && o.to[0] * e.to[0] + o.to[1] * e.to[1] < -0.8) { const d = Math.hypot(o.foot[0] - e.foot[0], o.foot[1] - e.foot[1]); if (d < least) { least = d; best = o; } }
    if (!best) continue;
    const mid: P2 = [(e.foot[0] + best.foot[0]) / 2, (e.foot[1] + best.foot[1]) / 2], room = e.side.of.width / 2 + BANK;
    if (!fits(e, mid)) continue;
    bridges.push(mid); over(e, [step(mid, e.to, -room), step(mid, e.to, room)]); over(best, [step(mid, e.to, room)]);
  }
  yield;
  // One that has nothing across from it goes on to the next street, if there is room for it between the others.
  for (const e of ends) if (!used.has(e) && ways[e.line].width >= 14) {
    if (++n % 20 === 0) yield;
    const room = e.side.of.width / 2 + BANK, from = step(e.foot, e.to, room), [hit] = net.hits(from, e.to, BEYOND, () => true);
    if (!hit || hit.side.canal || hit.t < 40 || !fits(e, e.foot) || !open(from, e.to, hit.t)) continue;
    const beside = [0.3, 0.6].every((k) => { const near = net.nearest(...step(from, e.to, hit.t * k), (s) => s.line !== hit.side.line && s.line !== e.line && s.line !== e.side.line); return !near || near.d > 62; });
    if (beside) { bridges.push(e.foot); over(e, [step(e.foot, e.to, -room), from, hit.at]); }
  }
  // The rest stop at the water's edge.
  for (const e of ends) if (!used.has(e)) over(e, [step(e.foot, e.to, -e.side.of.width / 2 - ways[e.line].width / 2)]);
}

/** Where bridges go: wherever a street goes right over a canal. */
export function canalBridges(canals: readonly Line[], ways: readonly Line[]): CanalBridge[] {
  // Canals stop a little short of the street that they come up to, so they are looked for a little further on.
  const more = 30, longer = canals.map(({ pts, width }) => ({ pts: [step(pts[0], unit(pts[1], pts[0]), more), ...pts, step(pts.at(-1)!, unit(pts.at(-2)!, pts.at(-1)!), more)], width, canal: true }));
  const net = new Net(longer), whole = longer.map(({ pts }) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)), out: CanalBridge[] = [];
  for (const { pts, width } of ways) {
    const along = [0]; for (let i = 1; i < pts.length; i++) along.push(along[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let i = 1; i < pts.length; i++) for (const { t, side, at: [x, z] } of net.hits(pts[i - 1], unit(pts[i - 1], pts[i]), along[i] - along[i - 1], () => true)) {
      const water = side.of.width, here = along[i - 1] + t, least = water / 2 + 20, turn = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
      if (here < least || along.at(-1)! - here < least || out.some((o) => Math.hypot(o.x - x, o.z - z) < APART)) continue;
      // One that only comes up to a street ends there, at its edge, unless the next canal goes on from it.
      const down = side.before + Math.hypot(x - side.a[0], z - side.a[1]), ends = width / 2 + 24 + more;
      const on = (way: number) => { const o = net.nearest(x + way * side.u * (ends + 10), z + way * side.v * (ends + 10), (o) => o.line !== side.line); return !!o && o.d < 50; };
      if ((down < ends && !on(-1)) || (whole[side.line] - down < ends && !on(1))) continue;
      const clear = [-1, 1].every((s) => { const other = net.nearest(x + s * (water / 2 + 30) * Math.cos(turn), z + s * (water / 2 + 30) * Math.sin(turn), (o) => o.line !== side.line); return !other || other.d > other.side.of.width / 2 + 8; });
      if (clear) out.push({ x, z, turn, width, water });
    }
  }
  return out;
}

/** The kit's span is a hundred feet long over sixty of water, and may be drawn out a little. */
const LONG = 100, MORE = 1.15, WIDE = 24.6, EDGE = 1.8;
const made = (long: number, wide: number, foul: boolean): Placed[] => {
  const r = Raise.from(illianer.id, illianer.parts, common, 5), stone = foul ? 'stone' : 'whitestone', spans = Math.ceil(wide / (WIDE * 1.5)), each = wide / spans;
  for (let i = 0; i < spans; i++) r.put('span', stone, 0, 0, (i + 0.5) * each - wide / 2, { size: [long, undefined, each], seen: 44, shade: foul ? 0.58 : 0.97 });
  for (const s of [-1, 1]) r.put('parapet', stone, 0, 0, s * (wide / 2 - EDGE / 2), { size: [long, undefined, EDGE], seen: 44, shade: foul ? 0.6 : 1 });
  return r.parts;
};
/** Stands them, and takes their ground. The canals are among the lanes already. `port` is where the harbour lies. */
export function* bridgeOver(b: Builder, streets: readonly Line[], port: P2 | undefined, free: (x: number, z: number) => boolean): Generator<void, void> {
  const canals = b.lanes.filter((l) => l.way === Way.Water), ways = [...streets, ...b.lanes.filter((l) => l.way === Way.Dirt || l.way === Way.Paved)];
  const all = canalBridges(canals, ways).filter(({ x, z, turn, water }) => [-1, -0.5, 0, 0.5, 1].every((k) => free(x + k * (water / 2 + 20) * Math.cos(turn), z + k * (water / 2 + 20) * Math.sin(turn))));
  yield;
  const far = ({ x, z }: CanalBridge) => (port ? Math.hypot(x - port[0], z - port[1]) : Infinity), flowers = port && all.reduce<CanalBridge | undefined>((n, o) => (!n || far(o) < far(n) ? o : n), undefined);
  for (const o of all) {
    yield;
    const c = Math.cos(o.turn), s = Math.sin(o.turn), long = Math.min(LONG * MORE, Math.max(LONG / MORE, o.water / 0.6)), wide = Math.max(WIDE / 1.8 + 0.1, (o === flowers ? Math.max(WIDE, o.width * 0.9) : o.width * 0.9)), on = (k: number): P2 => [o.x + k * c, o.z + k * s];
    b.build(made(long, wide, o === flowers), o.x, o.z, o.turn);
    // The water goes on under it.
    b.lane([[o.x - s * (wide / 2 + 14), o.z + c * (wide / 2 + 14)], [o.x + s * (wide / 2 + 14), o.z - c * (wide / 2 + 14)]], o.water, Way.Water, true);
    for (const [x, z, turn] of walk([on(-long / 2 - 14), on(long / 2 + 14)], () => 16)) b.ground.take(x, z, 16, wide + 6, turn);
  }
}

/** Part of a bridge: its middle, the way it goes, its length and its width. */
interface Spanned { x: number; z: number; turn: number; w: number; d: number }
/** The kit's own span, by which whoever walks here knows a bridge. */
export const SPAN = 'illianer:span';
/** The bridge at a point, if there is one: its middle, and the feet of its roadway above the ground there. From `spans` of Walk. */
export function decksOf(spans: ArrayLike<number>): (x: number, z: number) => { x: number; z: number; up: number } | null {
  const cells = new Map<string, number[]>(), key = (i: number, j: number) => `${i},${j}`;
  for (let o = 0; o < spans.length; o += 5) { const r = spans[o + 3] / 2 + spans[o + 4]; for (let i = Math.floor((spans[o] - r) / CELL); i <= Math.floor((spans[o] + r) / CELL); i++) for (let j = Math.floor((spans[o + 1] - r) / CELL); j <= Math.floor((spans[o + 1] + r) / CELL); j++) (cells.get(key(i, j)) ?? cells.set(key(i, j), []).get(key(i, j))!).push(o); }
  return (x, z) => {
    for (const o of cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const [bx, bz, turn, long, wide] = [spans[o], spans[o + 1], spans[o + 2], spans[o + 3], spans[o + 4]], c = Math.cos(turn), s = Math.sin(turn), u = (x - bx) * c + (z - bz) * s, v = (z - bz) * c - (x - bx) * s;
      if (Math.abs(u) < long / 2 && Math.abs(v) < wide / 2) return { x: bx, z: bz, up: deck((u / long) * 2 * REACH) };
    }
    return null;
  };
}

/** A street in the pieces that the bridges on it leave, which have a roadway of their own. */
export function offBridges(pts: P2[], spans: readonly Spanned[]): P2[][] {
  const gaps: [number, number][] = [];
  let long = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = unit(a, b);
    for (const { x, z, turn, w } of spans) { const p = x - a[0], q = z - a[1], s = p * u + q * v; if (s >= 0 && s <= d && Math.abs(p * v - q * u) < 12 && Math.abs(Math.cos(turn) * u + Math.sin(turn) * v) > 0.8) gaps.push([long + s - w * 0.38, long + s + w * 0.38]); }
    long += d;
  }
  if (!gaps.length) return [pts];
  const out: P2[][] = [], cut = (from: number, to: number) => {
    if (to - from < 8) return;
    const run: P2[] = []; let s = 0;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), w = unit(a, b); if (s + d > from && s < to) { if (!run.length) run.push(step(a, w, Math.max(0, from - s))); run.push(to < s + d ? step(a, w, to - s) : b); } s += d; }
    if (run.length > 1) out.push(run);
  };
  let from = 0;
  for (const [a, b] of gaps.sort((p, q) => p[0] - q[0])) { cut(from, a); from = Math.max(from, b); }
  cut(from, long);
  return out;
}
