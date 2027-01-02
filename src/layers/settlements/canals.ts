// Canals through a town, dug as deep as they are: the land is not drawn where they lie (PIT in core/ways.ts), and here are their
// water, their stone sides and the bridges. Streets may cross them anywhere, and get a bridge there. Pure, like plan.ts.
import { DEEP, WET } from '../../kits/altaran/bridges';
import { Use, type P2 } from './basics';
import { WATER, type Mat } from './kits';
import type { Builder, Street } from './plan';

export interface Canal { pts: P2[]; /** Half the width of its water. */ half: number }
/** How thick the stone sides are, in feet. */
export const SIDE = 4;
export { DEEP, WET };
/** Feet by which the land stands back over the sides. */
const OVER = 1.5;
/** The longest piece of a side, of water and of a hole. Each leans with the ground under its middle, and a town with canals is level. */
const LONG = 260;
const CELL = 256;

interface Piece { a: P2; b: P2; half: number; canal: number }
/** Finds the canals near a point. */
export class Waters {
  private readonly pieces: Piece[] = [];
  private readonly cells = new Map<number, number[]>();
  constructor(readonly canals: readonly Canal[]) {
    canals.forEach(({ pts, half }, canal) => pts.forEach((b, i) => {
      if (!i) return;
      const a = pts[i - 1], n = this.pieces.push({ a, b, half, canal }) - 1, r = half + CELL / 2;
      for (let u = Math.floor((Math.min(a[0], b[0]) - r) / CELL); u <= (Math.max(a[0], b[0]) + r) / CELL; u++) for (let v = Math.floor((Math.min(a[1], b[1]) - r) / CELL); v <= (Math.max(a[1], b[1]) + r) / CELL; v++) {
        const k = u * 65536 + v, c = this.cells.get(k);
        if (c) c.push(n); else this.cells.set(k, [n]);
      }
    }));
  }
  /** Feet to the nearest water's edge, below 0 in a canal, and the way that one runs. Infinity past 128 feet. `but` leaves out one piece. */
  near(x: number, z: number, but?: { a: P2; b: P2 }): { off: number; way: number; half: number; canal: number } {
    let off = Infinity, best: Piece | undefined;
    for (const n of this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)) ?? []) {
      const p = this.pieces[n];
      if (but && p.a === but.a && p.b === but.b) continue;
      const dx = p.b[0] - p.a[0], dz = p.b[1] - p.a[1], t = Math.min(1, Math.max(0, ((x - p.a[0]) * dx + (z - p.a[1]) * dz) / (dx * dx + dz * dz || 1))), far = Math.hypot(x - p.a[0] - t * dx, z - p.a[1] - t * dz) - p.half;
      if (far < off) { off = far; best = p; }
    }
    return { off: off < CELL / 2 ? off : Infinity, way: best ? Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]) : 0, half: best?.half ?? 0, canal: best?.canal ?? -1 };
  }
  off(x: number, z: number) { return this.near(x, z).off; }
}

const len = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const on = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The stretches of a line from a to b where something holds, to half a foot. Looked for every `step` feet. */
export function stretches(a: P2, b: P2, holds: (x: number, z: number) => boolean, step = 6): [P2, P2][] {
  const n = Math.max(1, Math.ceil(len(a, b) / step)), out: [P2, P2][] = [], is = (t: number) => holds(...on(a, b, t));
  const edge = (from: number, to: number, at: boolean) => { for (let i = 0; i < 5; i++) { const m = (from + to) / 2; if (is(m) === at) from = m; else to = m; } return (from + to) / 2; };
  let was = is(0), from = 0;
  for (let i = 1; i <= n; i++) {
    const now = is(i / n);
    if (now === was) continue;
    const e = edge((i - 1) / n, i / n, was);
    if (was) out.push([on(a, b, from), on(a, b, e)]); else from = e;
    was = now;
  }
  if (was) out.push([on(a, b, from), b]);
  return out;
}
/** The same along a line with corners: what of it lies where something holds, each as a line of its own. */
export function runsOf(pts: readonly P2[], holds: (x: number, z: number) => boolean, step = 6): P2[][] {
  const out: P2[][] = [];
  let run: P2[] = [];
  for (let i = 1; i < pts.length; i++) {
    for (const [a, b] of stretches(pts[i - 1], pts[i], holds, step)) {
      if (run.length && len(run[run.length - 1], a) < 1e-6) run.push(b); else { if (run.length > 1) out.push(run); run = [a, b]; }
    }
  }
  if (run.length > 1) out.push(run);
  return out;
}
/** The line `off` feet to the right of another as one walks it, its corners kept. */
export function beside(pts: readonly P2[], off: number): P2[] {
  return pts.map(([x, z], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 1)], p = i ? Math.atan2(b[1] - a[1], b[0] - a[0]) : Math.atan2(c[1] - b[1], c[0] - b[0]), q = i < pts.length - 1 ? Math.atan2(c[1] - b[1], c[0] - b[0]) : p;
    const bend = (((q - p + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / 2, far = off / Math.max(0.5, Math.cos(bend)), way = p + bend;
    return [x - far * Math.sin(way), z + far * Math.cos(way)];
  });
}

/** Digs them. Where a canal reaches a river or the sea, it opens into that. */
export function* digCanals(b: Builder, waters: Waters, mat: Mat, shade: number): Generator<void, void> {
  const wet = (x: number, z: number) => b.set.blocked(x, z);
  for (const { pts, half } of waters.canals) {
    yield;
    const turns = pts.map((_, i) => (i && i < pts.length - 1 ? Math.abs(((Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) - Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) : 0));
    for (let i = 1; i < pts.length; i++) {
      const own = { a: pts[i - 1], b: pts[i] }, way = Math.atan2(own.b[1] - own.a[1], own.b[0] - own.a[0]), c = Math.cos(way), s = Math.sin(way), long = len(own.a, own.b);
      for (const [p, q] of stretches(own.a, own.b, (x, z) => !wet(x, z), 20)) {
        const cuts = Math.ceil(len(p, q) / LONG);
        for (let k = 0; k < cuts; k++) {
          const from = on(p, q, k / cuts), to = on(p, q, (k + 1) / cuts), [x, z] = on(from, to, 0.5);
          b.pits.push({ a: from, b: to, half: half + OVER });
          b.add('rampart', WATER, Use.Wall, x, z, way, len(from, to) + 2, WET, half * 2 + 2, -DEEP, 0.75);
          b.ground.take(x, z, len(from, to) + half, half * 2 + SIDE * 2, way);
        }
      }
      // Both sides, a little longer at each end than the water, so that they meet round a bend. They stop where another canal comes in.
      const more = (bend: number) => Math.min(half, (half + SIDE) * Math.tan(Math.min(1.2, bend) / 2)) + 1, dry = (x: number, z: number) => waters.near(x, z, own).off > -0.5 && !wet(x, z);
      for (const side of [-1, 1]) {
        const at = (u: number): P2 => [own.a[0] + u * c - side * (half + SIDE / 2) * s, own.a[1] + u * s + side * (half + SIDE / 2) * c];
        for (const [p, q] of stretches(at(-more(turns[i - 1])), at(long + more(turns[i])), dry, 8)) {
          const all = len(p, q), cuts = Math.ceil(all / LONG);
          if (all < 1) continue;
          for (let k = 0; k < cuts; k++) { const [x, z] = on(p, q, (k + 0.5) / cuts); b.add('rampart', mat, Use.Wall, x, z, way, all / cuts, DEEP + 0.4, SIDE, -DEEP, shade * (0.96 + 0.08 * b.rng())); }
        }
      }
    }
    // One that ends in the town ends at a wall.
    for (const [end, to] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) {
      if (wet(...end) || waters.near(...end, { a: pts[0] === end ? end : to, b: pts[0] === end ? to : end }).off < half) continue;
      const way = Math.atan2(to[1] - end[1], to[0] - end[0]), r = SIDE / 2 + half;
      b.add('rampart', mat, Use.Wall, end[0] - r * Math.cos(way), end[1] - r * Math.sin(way), way + Math.PI / 2, half * 2 + SIDE * 2, DEEP + 0.4, SIDE, -DEEP, shade);
      b.add('rampart', WATER, Use.Wall, end[0] - (half / 2) * Math.cos(way), end[1] - (half / 2) * Math.sin(way), way, half + 2, WET, half * 2 + 2, -DEEP, 0.75);
      for (const side of [-1, 1]) b.add('rampart', mat, Use.Wall, end[0] - (half / 2) * Math.cos(way) - side * (half + SIDE / 2) * Math.sin(way), end[1] - (half / 2) * Math.sin(way) + side * (half + SIDE / 2) * Math.cos(way), way, half + 2, DEEP + 0.4, SIDE, -DEEP, shade);
    }
  }
}

/** A bridge: the middle of its deck, the way that runs, its length from street to street, and its width. `over` is the width of the water. */
export interface Bridge { x: number; z: number; turn: number; long: number; wide: number; over: number }
/** Cuts streets where they would run along in the water, and says where the others need a bridge. Those that cross at a sharp slant end at the quay. */
export function bridged(streets: readonly Street[], waters: Waters): { streets: Street[]; bridges: Bridge[] } {
  const bridges: Bridge[] = [], out: Street[] = [];
  const room = new Map<number, Bridge[]>(), key = (x: number, z: number) => Math.round(x / 200) * 65536 + Math.round(z / 200);
  const clash = (b: Bridge) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of room.get(key(b.x + i * 200, b.z + j * 200)) ?? []) if (Math.hypot(o.x - b.x, o.z - b.z) < (o.wide + b.wide) / 2 + 8) return true; return false; };
  // The widest first, so that a lane never takes the place of a main street's bridge.
  for (const st of [...streets].sort((p, q) => q.width - p.width)) {
    const in_ = (x: number, z: number) => waters.off(x, z) < 0, wet = runsOf(st.pts, in_), dry = runsOf(st.pts, (x, z) => !in_(x, z)), ends = [st.pts[0], st.pts[st.pts.length - 1]];
    let runs: P2[][] = [], over = false; // is the last crossing a bridge?
    for (let first = in_(...ends[0]), d = 0, w = 0; d < dry.length || w < wet.length; first = !first) {
      if (!first) { const run = dry[d++]; if (!run) continue; if (over) runs[runs.length - 1].push(...run); else runs.push(run); over = false; continue; }
      const run = wet[w++];
      if (!run || !runs.length || d >= dry.length) continue; // it begins or ends in the water
      const p = run[0], q = run[run.length - 1], mid = on(p, q, 0.5), { way, half } = waters.near(...mid), turn = Math.atan2(q[1] - p[1], q[0] - p[0]), long = len(p, q), slant = Math.abs(Math.sin(turn - way));
      const bridge: Bridge = { x: mid[0], z: mid[1], turn, long: (half * 2) / Math.max(0.3, slant) + (st.width * Math.sqrt(1 - slant ** 2)) / Math.max(0.3, slant) + 2 * SIDE + 4, wide: st.width, over: half * 2 };
      over = slant > 0.72 && long > half * 1.2 && long < half * 3 && !clash(bridge);
      if (!over) continue;
      bridges.push(bridge);
      const k = key(...mid), c = room.get(k);
      if (c) c.push(bridge); else room.set(k, [bridge]);
      runs[runs.length - 1].push(mid);
    }
    runs = runs.filter((r) => r.length > 1 && r.slice(1).reduce((n, p, i) => n + len(r[i], p), 0) > 12);
    if (runs.length === 1 && runs[0].length === st.pts.length) out.push(st); else for (const pts of runs) if (waters.off(...on(pts[0], pts[1], 0.5)) > 0) out.push({ ...st, pts });
  }
  return { streets: out, bridges };
}
