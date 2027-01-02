// Gives the named buildings of a town (addresses.ts) their ground: the large ones before the streets, which then go round
// them, and the others a plot with its front on a street, before any house. Pure, like plan.ts.
import { walk, type P2 } from './basics';
import { inRing, over, toRing } from './grown';
import { somewhere, type Addressed } from './addresses';
import { standing } from './dress';
import type { Builder, Street } from './plan';

/** Ground that is taken, in feet. */
export interface Plot { id: string; x: number; z: number; w: number; d: number; turn: number; /** What it covers, if that isn't all of the rectangle. */ rings?: readonly (readonly P2[])[] }
/** Is a point on it, or within `more` feet? */
export const onPlot = (p: Plot, x: number, z: number, more = 0): boolean => {
  const c = Math.cos(p.turn), s = Math.sin(p.turn);
  return Math.abs((x - p.x) * c + (z - p.z) * s) < p.w / 2 + more && Math.abs((z - p.z) * c - (x - p.x) * s) < p.d / 2 + more && (!p.rings || p.rings.some((r) => inRing(r, x, z) || (more > 0 && toRing(r, x, z) < more)));
};
export interface Around {
  R: number;
  /** In feet from the middle, and its direction. */
  water?: P2;
  /** The edge of its chief market. */
  market?: readonly P2[];
  /** May a building stand there? */
  ok(x: number, z: number): boolean;
}

/** Outline parts smaller than this, in feet, grow in as soon as they are large enough to see. */
const SMALL = 60, STEP = 24;

function wish(a: Addressed, nth: number, { R, water }: Around, plots: readonly Plot[]): P2 {
  const beside = plots.find((p) => p.id === a.by);
  if (beside) return [beside.x, beside.z];
  if (a.by && a.by !== 'market' && water) return water;
  const [u, v] = a.at ?? somewhere(a.id, nth);
  return [u * R, v * R];
}
/** No corner, side or middle in the water. */
export const dry = (b: Builder, { x, z, w, d, turn }: Omit<Plot, 'id'>) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [-0.5, 0, 0.5].every((u) => [-0.5, 0, 0.5].every((v) => !b.set.blocked(x + u * w * c - v * d * s, z + u * w * s + v * d * c)));
};

/** Stands a large building. Its small parts grow in later than its outline. */
export function raise(b: Builder, id: string, { x, z, turn }: Plot) {
  const from = b.parts.length;
  b.build(standing(id, b.set.now), x, z, turn);
  for (const p of b.parts.slice(from)) { const big = Math.max(p.w, p.h, p.d); if (big < SMALL) p.seen = big; }
}

/** Large buildings: as near to where they belong as there is dry ground that nothing else has. */
export function* seatLarge(b: Builder, all: readonly Addressed[], round: Around, square: boolean, plots: Plot[]): Generator<void, void> {
  for (const [i, a] of all.entries()) {
    if (!a.seat) continue;
    const [x0, z0] = wish(a, i, round, plots), w = a.w + 16, d = a.d + 16;
    search: for (let r = 0; r < round.R * 0.7; r += Math.max(60, Math.min(w, d) / 5)) for (let k = 0, n = Math.max(1, Math.round(r / 45)); k < Math.min(n, 48); k++) {
      const q = (k / Math.min(n, 48)) * Math.PI * 2, x = x0 + r * Math.cos(q), z = z0 + r * Math.sin(q);
      let turn = a.turn ?? Math.atan2(x, -z); // its front, which is z, towards the middle
      if (square && a.turn === undefined) turn = Math.round(turn / (Math.PI / 2)) * (Math.PI / 2);
      const plot = { id: a.id, x, z, w, d, turn };
      if (!dry(b, plot) || !b.ground.free(x, z, w, d, turn)) continue;
      const c = Math.cos(turn), s = Math.sin(turn), rings = a.covers?.map((r) => r.map(([u, v]): P2 => [x + u * c - v * s, z + u * s + v * c]));
      plots.push({ ...plot, ...(rings && { rings }) });
      if (rings) for (const r of rings) for (const p of over(r, 12)) b.ground.take(...p, 14, 14, 0); else b.ground.take(x, z, w, d, turn);
      raise(b, a.id, plot);
      break search;
    }
    yield;
  }
}

/** The others: on the nearest street where they fit. Wide streets, canals and other buildings stay as they are. Lanes that
 *  would run through the plot end at it. */
export function* seatOnStreets(b: Builder, all: readonly Addressed[], round: Around, streets: readonly Street[], plots: Plot[]): Generator<void, void> {
  const rest = all.filter((a) => !a.seat);
  if (!rest.length) return;
  const fronts: { x: number; z: number; turn: number; wide: number }[] = [], { market } = round;
  for (const [i, s] of streets.entries()) {
    if (i % 60 === 0) yield;
    if (!s.canal) for (const [x, z, turn] of walk(s.pts, () => 40)) if (round.ok(x, z)) fronts.push({ x, z, turn, wide: s.width });
  }
  // On the market they stand a little back from its edge, where no stall comes.
  const edges = market ? [...walk([...market, market[0]], () => 15)].flatMap(([x, z, turn]) => [0, 16, 32].map((wide) => ({ x, z, turn, wide }))) : [];
  for (const [i, a] of rest.entries()) {
    yield;
    const [x0, z0] = wish(a, i, round, plots), far = (f: P2) => Math.hypot(f[0] - x0, f[1] - z0);
    for (let least = 0, most = 700; least < round.R * 2; least = most, most *= 2.5) {
      const near = (a.by === 'market' && market ? edges : fronts).filter((f) => { const r = far([f.x, f.z]); return r >= least && r < most; }).sort((p, q) => far([p.x, p.z]) - far([q.x, q.z]));
      const plot = near.flatMap((f) => [-1, 1].map((side): Plot => {
        const off = side * (f.wide / 2 + a.d / 2 + 4);
        return { id: a.id, x: f.x - off * Math.sin(f.turn), z: f.z + off * Math.cos(f.turn), w: a.w + 6, d: a.d, turn: side < 0 ? f.turn : f.turn + Math.PI };
      })).find((p) => !(a.by === 'market' && market && inRing(market, p.x, p.z)) && round.ok(p.x, p.z) && dry(b, p) && b.ground.free(p.x, p.z, p.w, p.d, p.turn));
      if (!plot) continue;
      plots.push(plot);
      b.ground.take(plot.x, plot.z, plot.w, plot.d, plot.turn);
      b.build(standing(a.id, b.set.now), plot.x, plot.z, plot.turn);
      break;
    }
  }
}

/** The runs of a street that are outside every plot. */
export function* clear<S extends Street>(streets: readonly S[], plots: readonly Plot[]): Generator<void, S[]> {
  if (!plots.length) return [...streets];
  const out: S[] = [], sides = plots.map((p) => ({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn), far: Math.hypot(p.w, p.d) / 2 }));
  for (const [i, st] of streets.entries()) {
    if (i % 60 === 0) yield;
    const [xs, zs] = [0, 1].map((k) => st.pts.map((p) => p[k])), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), room = st.width + 1 + Math.hypot(x1 - x0, z1 - z0) / 2;
    const near = sides.filter((p) => p.x > x0 - p.far - room && p.x < x1 + p.far + room && p.z > z0 - p.far - room && p.z < z1 + p.far + room && st.pts.some((b, k) => k > 0 && Math.hypot((b[0] + st.pts[k - 1][0]) / 2 - p.x, (b[1] + st.pts[k - 1][1]) / 2 - p.z) < p.far + st.width + Math.hypot(b[0] - st.pts[k - 1][0], b[1] - st.pts[k - 1][1]) / 2));
    const inside = ([x, z]: P2) => near.some((p) => Math.abs((x - p.x) * p.c + (z - p.z) * p.s) < p.w / 2 && Math.abs((z - p.z) * p.c - (x - p.x) * p.s) < p.d / 2 && (!p.rings || onPlot(p, x, z)));
    if (!near.length) { out.push(st); continue; }
    let run: P2[] = [];
    const end = () => { if (run.length > 1) out.push({ ...st, pts: run }); run = []; };
    for (let k = 1; k < st.pts.length; k++) {
      const [ax, az] = st.pts[k - 1], [bx, bz] = st.pts[k], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP));
      for (let j = k === 1 ? 0 : 1; j <= n; j++) {
        const p: P2 = [ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n];
        if (inside(p)) end(); else if (!run.length || j === n || inside([ax + ((bx - ax) * (j + 1)) / n, az + ((bz - az) * (j + 1)) / n])) run.push(p);
      }
    }
    end();
  }
  return out;
}
