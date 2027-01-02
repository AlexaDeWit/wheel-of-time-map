// A city too large to fill: Caemlyn, where hundreds of thousands live inside one wall and all of them go on foot. So they crowd where the
// walking is short, round the Inner City, along the boulevards and by the gates, wall to wall and four storeys up. What lies farther from
// those keeps its room: market gardens, orchards, pasture and a few estates, with lanes between them. Cologne's wall of 1180 took in
// gardens and vineyards on nearly a third of its ground five centuries later. Pure, like plan.ts. Feet from the town's middle, x east and z south.
//
// From the books: streets that run every which way in the New City (TDR 45), narrow ones packed with people and broad ones just as full
// (LoC 10), and an Inner City whose streets curve with the hills and wind in on the Palace (EotW 39). Where each runs, and where the open land lies, is ours.
import { Way } from '../../core/ways';
import { Use, type P2 } from './basics';
import { hedge } from './cottages';
import { boxOf, inRing, toLine } from './grown';
import type { Builder, Street } from './plan';
import type { Open, Ward } from './quilt';

const TAU = Math.PI * 2, clamp = (v: number) => Math.min(1, Math.max(0, v));

/** A street by points some 300 ft apart, which is as closely as anyone here needs to know where it runs. */
const thin = (pts: readonly P2[]): P2[] => { const out: P2[] = [pts[0]]; pts.forEach((p, i) => { if (i === pts.length - 1 || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > 300) out.push(p); }); return out; };
/** Feet over which the crowd thins out: from the wall of the Inner City, from a boulevard, from a gate, and from an inn that the books put somewhere. */
const ROUND = 3500, BESIDE = 1150, BY_GATE = 2700, BY_INN = 1250;
export interface Draws { /** Feet to the wall of the inner city. */ inner(x: number, z: number): number; great: readonly (readonly P2[])[]; gates: readonly P2[]; inns: readonly P2[] }
/** How close people live: 1 where they live closest, 0 in the fields. */
export const closeness = ({ inner, great, gates, inns }: Draws) => {
  const known = new Map<number, number>(), CELL = 250, roads = great.map(thin);
  return (x: number, z: number): number => { // every house asks, and neighbours get one answer
    const i = Math.round(x / CELL), j = Math.round(z / CELL), k = i * 4096 + j;
    let c = known.get(k);
    if (c === undefined) known.set(k, (c = at(i * CELL, j * CELL)));
    return c;
  };
  function at(x: number, z: number): number {
    const near = (pts: readonly P2[]) => Math.min(Infinity, ...pts.map(([u, v]) => Math.hypot(u - x, v - z)));
    const by = Math.min(...roads.map((pts) => Math.min(...pts.slice(1).map((p, i) => toLine(pts[i], p, x, z)))));
    // The edge of the crowd is as ragged as any that nobody planned.
    const ragged = 0.12 * Math.sin(x / 1900 + 1.7 * Math.sin(z / 3100)) + 0.1 * Math.sin(z / 1500 + 2.1 * Math.sin(x / 2700) + 1);
    return clamp(Math.max(1.08 - inner(x, z) / ROUND, 1.02 - by / BESIDE, 1.05 - near(gates) / BY_GATE, 1 - near(inns) / BY_INN) + ragged);
  }
};
/** What a quarter is like where people live that close. */
export function wardOf(close: number): Ward {
  if (close > 0.36) { const space = 246 - 46 * close; return { space, deep: (space - 20) / 2 - 4, lanes: [250, 520], widths: [30, 20, 14], bare: Math.max(0, 0.16 - 0.24 * close) }; }
  if (close > 0.05) return { space: 340, deep: 150, lanes: [420, 900], widths: [26, 18, 14], bare: 0.72 - 1.1 * close };
  return { space: 1, deep: 120, lanes: [1, 1], widths: [18, 18, 14], bare: 0.95, open: true, way: Way.Dirt };
}

/** Feet out from the foot of the hill to where the closest part of the Inner City ends, and to where its great gardens begin. */
const CROWN = 3000, MIDDLING = 4900, /** and how far from a street that people use they build out there. */ ALONG = 620;
/** How crowded the Inner City is, by feet from the foot of its hill: it is closest right under the Palace. */
export const crown = (out: number) => clamp(1 - (out - CROWN) / (MIDDLING + 900 - CROWN));
/** The streets of the Inner City. They go round the hill of the Palace by its foot, and follow the lie of the land out to the wall, in lengths that never quite
 *  meet; others wind up between them, all the same way round; and lanes cut through from one to the next. Out by the wall the houses keep to those and to the
 *  `great` ones, and leave the rest to gardens and grass. `foot` and `rim` are feet from the middle at an angle. */
export function* wound(b: Builder, foot: (a: number) => number, rim: (a: number) => number, great: readonly (readonly P2[])[], within: (x: number, z: number) => boolean): Generator<void, Street[]> {
  const streets: Street[] = [], ARMS = 9, p = [b.rng() * TAU, b.rng() * TAU, b.rng() * TAU], span = rim(0) - foot(0);
  const at = (s: number, a: number): P2 => { const u = clamp(s / span), f = foot(a), r = f + u * (rim(a) - f) + 330 * u * (1 - u) * 4 * (Math.sin(3 * a + p[0]) + 0.5 * Math.sin(5 * a + p[2])); return [r * Math.cos(a), r * Math.sin(a)]; };
  const cut = (pts: readonly P2[], width: number, like: Partial<Street>, least = 2) => {
    let run: P2[] = [];
    const end = () => { if (run.length > least) streets.push({ pts: run, width, canal: false, way: Way.Paved, ...like }); run = []; };
    for (const q of pts) if (within(...q) && !b.set.blocked(...q)) run.push(q); else end();
    end();
  };
  const used = great.map(thin), busy = ([x, z]: P2) => used.some((pts) => pts.some((p, i) => i > 0 && toLine(pts[i - 1], p, x, z) < ALONG + 160 * Math.sin(x / 700 + z / 900)));
  const like = (s: number, space: number, far = false): Partial<Street> => { const c = crown(s); return { deep: Math.min(150, (space - 20) / 2 - 4), bare: far ? 0.96 : 0.4 * (1 - c), ...(far && { gap: 8, short: true }) }; };
  for (let k = 0; k < ARMS; k++) {
    yield;
    const pts: P2[] = [];
    for (let s = span, a = ((k + b.between(-0.2, 0.2)) / ARMS) * TAU; s > 30;) { pts.push(at(s, a)); const r = Math.hypot(...at(s, a)), step = 90; a += (step * 0.8) / r; s -= step * 0.6; }
    cut(pts, 30, { deep: 100, bare: 0.1 });
    used.push(thin(pts));
  }
  let last = 0;
  for (let s = 196; s < span; last = s, s += s < CROWN ? b.between(206, 232) : s < MIDDLING ? b.between(250, 330) : b.between(400, 560)) {
    yield;
    const r = Math.hypot(...at(s, 0)), n = Math.round((r * TAU) / 80), space = s < CROWN ? 216 : s < MIDDLING ? 290 : 480, own = like(s, space), quiet = like(s, space, true), from = p[1] + s;
    for (let i = 0; i < n;) { // in lengths that are a little nearer to the hill or farther from it than the next
      const long = Math.max(4, Math.round(b.between(0.07, 0.26) * n)), shy = b.between(-9, 9);
      const pts = Array.from({ length: Math.min(long, n - i) + 1 }, (_, k) => at(s + shy, from + ((i + k) / n) * TAU)), width = b.rng() < 0.2 ? 24 : 18;
      if (s < MIDDLING) cut(pts, width, own);
      else for (let k = 0, j; k < pts.length - 1; k = j) { const full = busy(pts[k]); for (j = k + 1; j < pts.length - 1 && busy(pts[j]) === full; j++); cut(pts.slice(k, j + 1), width, full ? own : quiet, 1); }
      i += long;
    }
    for (let a = b.rng(); a < TAU; a += (s < MIDDLING ? b.between(250, 500) : b.between(460, 980)) / r) cut([at(last, a), at((last + s) / 2, a + 8 / r), at(s, a)], 14, s < MIDDLING || busy(at(s, a)) ? own : quiet, 1);
  }
  return streets;
}

/** Low Caemlyn, the other city that leans on the outside of the wall: a warren of unpaved streets, deepest by the roads and thin between them.
 *  `past` is feet beyond the wall, and `roads` the ways that come in. */
export const warren = (past: number, x: number, z: number, roads: readonly number[]): boolean => {
  const by = Math.min(Infinity, ...roads.filter((g) => x * Math.cos(g) + z * Math.sin(g) > 0).map((g) => Math.abs(z * Math.cos(g) - x * Math.sin(g))));
  return past > 90 && past < 190 + 2200 * Math.exp(-((by / 2300) ** 2)) + 230 * Math.sin(x / 1100 + 2 * Math.sin(z / 1700)) * Math.sin(z / 900);
};

/** Feet of a field along its hedge, and across. */
const LONG = [420, 720] as const, WIDE = [280, 460] as const;
/** What the open quarters are used for. Nobody in a walking city lives far from cabbages, and milk won't keep on the road. */
const USES_OF = ['garden', 'garden', 'garden', 'pasture', 'pasture', 'orchard', 'hay', 'park'] as const;
/** Lays out the land in them: mostly one use to a quarter, in hedged pieces. Beds grow by themselves wherever the ground is left as it is. */
export function* openLand(b: Builder, all: readonly Open[], ok: (x: number, z: number) => boolean): Generator<void, void> {
  for (const { shape, turn } of all) {
    yield;
    const q = boxOf(shape), c = Math.cos(turn), s = Math.sin(turn), reach = Math.hypot(q.long, q.wide) / 2, put = (u: number, v: number): P2 => [q.x + u * c - v * s, q.z + u * s + v * c], mostly = b.pick(USES_OF);
    for (let v = -reach; v < reach;) {
      const wide = b.between(...WIDE);
      for (let u = -reach - b.between(0, LONG[0]); u < reach;) {
        let long = b.between(...LONG), mu = u + long / 2, [x, z] = put(mu, v + wide / 2);
        const mv = v + wide / 2, fits = () => [[0, 0], [-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [0, 0.5], [0, -0.5]].every(([i, j]) => { const p = put(mu + i * (long + 8), mv + j * (wide + 8)); return inRing(shape, ...p) && ok(...p) && !b.set.blocked(...p); }) && b.ground.free(x, z, long - 8, wide - 8, turn);
        u += long;
        if (!fits()) { // half of it, at the end that has room
          long /= 2; mu -= long / 2; [x, z] = put(mu, mv);
          if (!fits()) { mu += long; [x, z] = put(mu, mv); if (!fits()) continue; }
        }
        b.ground.take(x, z, long - 30, wide - 30, turn);
        const use = b.rng() < 0.7 ? mostly : b.pick(USES_OF), at = (i: number, j: number) => put(mu + i * long, mv + j * wide);
        if (use !== 'garden') b.lane([at(-0.485, 0), at(0.485, 0)], wide - 14, Way.Plots);
        if (use !== 'park') { hedge(b, at(-0.49, -0.49), at(0.49, -0.49), 'leaf'); if (b.rng() < 0.6) hedge(b, at(-0.49, -0.47), at(-0.49, 0.47), 'leaf'); }
        if (use === 'orchard') { const nu = Math.floor(long / 96), nv = Math.floor(wide / 96); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) if (b.rng() < 0.9) b.tree(Use.Field, ...at((i + 0.5 + b.between(-0.06, 0.06)) / nu - 0.5, (j + 0.5 + b.between(-0.06, 0.06)) / nv - 0.5), b.between(28, 40), 'fruit'); }
        else for (let n = use === 'park' ? 7 : b.rng() < 0.6 ? 1 : 0; n > 0; n--) b.tree(Use.Field, ...at(b.between(-0.44, 0.44), use === 'park' ? b.between(-0.44, 0.44) : b.pick([-0.45, 0.45])), b.between(30, 50));
      }
      v += wide;
    }
  }
}
