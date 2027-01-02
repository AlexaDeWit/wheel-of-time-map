// The streets and houses of Tar Valon. Its landmark model brings the island, the Tower and the tall buildings, and
// white-tower/plan.ts says where the avenues, the Grove and the Tower grounds lie. This file fills what is between
// them. shining-walls.ts puts the wall, the bridges and the harbors round it, and tower-grounds.ts the Tower, its grounds and the Grove inside.
// From the books: a city of white stone and slender towers, laid out by Ogier, with broad avenues and crowded
// side streets, busy with trade from the harbours. That the lanes follow the shore, and every house here, is ours.
import { BRIDGES, east, GROUNDS, HARBOURS, inGrounds, inGrove, inHarbour, NORTH, onStreet, SHELLS, SOUTH, SQUARES, SQUARE_FT, STREETS, TOWERS, west } from '../../landmarks/white-tower/plan';
import { Way } from '../../core/ways';
import { type Kit } from './kits';
import type { Market } from './grown';
import { hallOf, house, type Builder, type P2, type Street } from './plan';
import { addressed } from './addresses';
import { clear as cut, seatOnStreets, type Plot } from './plots';
import { Plotted, type Box } from './plotted';
import { shareOut } from './squares';
import { shiningWalls } from './shining-walls';
import { BAND, green, towerGrounds } from './tower-grounds';

const MILE = 6000;
/** Feet: how deep a terrace is with its yards, a lane's width, the strip along the wall, half an avenue. */
const DEEP = 96, LANE = 26, QUAY = 300, AVENUE = 62;
/** Feet between the lanes that cross the others. */
const CROSS = 1100;
/** How many markets there are. */
const MARKETS = 11;

/** Is this inside the walls and outside the Grove and the Tower grounds? */
export function built(x: number, z: number): boolean {
  const X = x / MILE, Z = z / MILE, off = QUAY / MILE;
  return Z > NORTH + 0.06 && Z < SOUTH - 0.05 && X < east(Z) - off && X > west(Z) + off && !inGrounds(X, Z, (BAND + 72) / MILE) && !inGrove(X, Z, 1.035) && !inHarbour(X, Z, off);
}
/** The landmark's own buildings, as boxes in feet. */
const GREAT = [...TOWERS.map((t) => ({ x: t.x * MILE, z: t.z * MILE, turn: 0, w: t.w * 2.5, d: t.w * 2.5 })), ...SHELLS.map((s) => ({ x: s.x * MILE, z: s.z * MILE, turn: 0, w: 400, d: 400 }))];
const clear = (x: number, z: number, more: number) => built(x, z) && GREAT.every((g) => Math.hypot(g.x - x, g.z - z) > g.w / 2 + more) && SQUARES.every((s) => Math.max(Math.abs(s.x * MILE - x), Math.abs(s.z * MILE - z)) > SQUARE_FT + more) && !onStreet(x / MILE, z / MILE, (AVENUE + more) / MILE);

export function* tarValon(b: Builder, kit: Kit, R: number, plots: Plot[]): Generator<void, { streets: Street[]; floored: typeof built; solid: typeof GREAT; markets: Market[] }> {
  const streets: Street[] = [], lanes: { side: number; line(z: number): number; mid(z: number): number }[] = [], from = NORTH * MILE, to = SOUTH * MILE, step = 2 * DEEP + LANE + 8;
  for (let z = from + CROSS; z < to; z += CROSS) {
    let pts: P2[] = [];
    const end = () => { if (pts.length > 1) streets.push({ pts, width: LANE, canal: false }); pts = []; };
    for (let x = west(z / MILE) * MILE + QUAY; x < east(z / MILE) * MILE - QUAY; x += 125) if (built(x, z)) pts.push([x, z]); else end();
    end();
  }
  for (const side of [-1, 1]) for (let k = 0; ; k++) {
    // A lane at the same distance from the shore all the way, and a row of houses on either side.
    const off = QUAY + DEEP + LANE / 2 + 6 + k * step, edge = side > 0 ? east : west;
    const line = (z: number) => edge(z / MILE) * MILE - side * off, mid = (z: number) => ((east(z / MILE) + west(z / MILE)) / 2) * MILE;
    let run: P2[] = [], any = false;
    const end = () => { if (run.length > 1) streets.push({ pts: run, width: LANE, canal: false }); run = []; };
    for (let z = from; z < to; z += 130) {
      const x = line(z);
      if (side * (x - mid(z)) > step / 2 && built(x, z)) { run.push([x, z]); any = true; } else end();
    }
    end();
    if (!any) break;
    lanes.push({ side, line, mid });
  }
  // The buildings that the books name take their ground on the lanes before any terrace, clear of walls, avenues and gardens.
  const free = b.on({ ...b.set, blocked: (x, z) => !clear(x, z, 10) });
  yield* seatOnStreets(free, addressed({ id: 'tar-valon' }), { R, ok: (x, z) => clear(x, z, 60) }, streets, plots);
  // Each market takes the place of the two rows of houses between one lane and the next, from a crossing onwards.
  const sites: { at: P2; turn: number; w: number; d: number; ring: P2[] }[] = [], fair: Market[] = [];
  for (const { side, line, mid: middle } of lanes) for (let z = from + CROSS; z < to - CROSS; z += CROSS) {
    // Square to the lanes, and so further from the crossing where they slant.
    const long = b.between(230, 330), slant = (line(z + long) - line(z)) / long, s = 1 / Math.hypot(1, slant), wide = step * s - LANE - 10, mid = z + LANE / 2 + 5 + (long * s + wide * Math.abs(slant) * s) / 2;
    const at: P2 = [line(mid) - (side * step) / 2, mid], ring = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]): P2 => [at[0] + (u * long * slant * s - v * wide * s) / 2, mid + (u * long * s + v * wide * slant * s) / 2]);
    // The lanes from either shore end where they meet, in the middle of the island.
    if (wide > 130 && ring.every(([x, v]) => clear(x, v, 40) && side * (x - middle(v)) > step) && clear(...at, 60) && plots.every((p) => Math.hypot(p.x - at[0], p.z - at[1]) > long / 2 + 120 + Math.hypot(p.w, p.d) / 2)) sites.push({ at, turn: Math.atan2(s, slant * s), w: long, d: wide, ring });
  }
  // As far from one another as they can well be.
  const chosen: typeof sites = [];
  while (sites.length && chosen.length < MARKETS) {
    const far = ({ at }: (typeof sites)[0]) => Math.min(...chosen.map((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1])), 2.2 * MILE), best = sites.reduce((a, s) => (far(s) > far(a) ? s : a));
    if (far(best) < 3000) break;
    chosen.push(best); fair.push({ ring: best.ring, turn: best.turn, chief: false, exact: true });
  }
  const markets = shareOut(fair, [BRIDGES[1], BRIDGES[4]].map(({ gate: [x, z] }): P2 => [x * MILE, z * MILE]), [GROUNDS.x * MILE, GROUNDS.z * MILE], [HARBOURS[1].x * MILE, HARBOURS[1].z * MILE]);
  for (const { ring, turn, sells } of markets) if (kit.dress && sells === 'cloth') hallOf(b, kit.dress, (ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2, turn);
  const taken = [...plots, ...chosen.map(({ at, turn, w, d }) => ({ x: at[0], z: at[1], turn, w, d }))].map((p) => ({ ...p, c: Math.cos(p.turn), s: Math.sin(p.turn) }));
  const near = (x: number, z: number, w: number) => taken.some((p) => Math.hypot(x - p.x, z - p.z) < (w + DEEP + Math.hypot(p.w, p.d)) / 2 + 3);
  const open = (x: number, z: number) => taken.every((p) => Math.abs((x - p.x) * p.c + (z - p.z) * p.s) > p.w / 2 + 3 || Math.abs((z - p.z) * p.c - (x - p.x) * p.s) > p.d / 2 + 3);
  const stands = new Plotted<Box>();
  for (const { side, line, mid } of lanes) {
    for (const row of [-1, 1]) {
      yield;
      for (let z = from + 60; z < to;) {
        // Ends at the crossing lane if that is near, and the next one starts right behind it.
        const w = b.between(150, 260), cross = from + Math.ceil((z - from) / CROSS) * CROSS, slant = (line(z + 160) - line(z + 40)) / 120, s = 1 / Math.hypot(1, slant), deep = Math.min(DEEP, (step * s - LANE - 8) / 2), stop = cross - LANE / 2 - 4;
        const left = (stop - z) / s, last = left < w + 90, wide = last ? left : w, at = z + (wide * s) / 2;
        z = last ? cross + LANE / 2 + 4 : z + w * s + b.between(0, 12);
        if (wide < 40) continue;
        // Lanes that run slantwise lie closer together, and the plots between them are less deep.
        const along: P2 = [slant * s, s], x = line(at) + row * (LANE / 2 + deep / 2 + 3) * s, y = at - row * (LANE / 2 + deep / 2 + 3) * slant * s;
        if (side * (x - mid(y)) < DEEP * 0.52) continue;
        for (const [part, u] of fits(x, y, along, wide, near(x, y, wide) ? open : undefined)) {
          const hx = x + along[0] * u, hz = y + along[1] * u, middle = Math.hypot(hx, hz - GROUNDS.z * MILE) / MILE, tall = Math.max(2, Math.min(4, Math.round(4.4 - middle * 0.7 + b.between(-0.9, 0.7))));
          // The front looks at the lane. Where lanes bend or meet, a row stops short of the one that was there first.
          const turn = Math.atan2(along[1], along[0]) + (row > 0 ? 0 : Math.PI), plot = [1, 0.85, 0.7, 0.5].map((k): Box => ({ x: hx, z: hz, turn, w: part * k, d: deep })).find((p) => p.w >= 40 && !stands.under(p).size);
          if (!plot) continue;
          stands.add(plot);
          house(b, kit, kit, hx, hz, turn, plot.w, deep, tall);
        }
      }
    }
  }
  // Some avenues of the plan end inside the Tower grounds. Here each stops under the paving that goes round them.
  for (const [ax, az, bx, bz] of STREETS) {
    const pts = Array.from({ length: 65 }, (_, i): P2 => [(ax + ((bx - ax) * i) / 64) * MILE, (az + ((bz - az) * i) / 64) * MILE]).filter(([x, z]) => !inGrounds(x / MILE, z / MILE, BAND / 2 / MILE) && !inGrove(x / MILE, z / MILE));
    if (pts.length > 1) b.lane([pts[0], pts[pts.length - 1]], AVENUE * 2.6, Way.Trodden, false, true);
  }
  yield* shiningWalls(b);
  yield* towerGrounds(b);
  return { streets: yield* cut(streets, plots), floored: (x, z) => built(x, z) || green(x, z), solid: GREAT, markets };
}

/** The pieces of a terrace that stand clear of avenues, walls and gardens: how wide, and how far from its middle. */
function fits(x: number, z: number, [ax, az]: P2, w: number, open?: (x: number, z: number) => boolean): [number, number][] {
  const ok = (u: number) => clear(x + ax * u, z + az * u, DEEP * 0.55);
  if (open) { // near a named building: what is left of it beside that, over its whole depth
    const beside = (u: number) => ok(u) && [-0.5, -0.25, 0, 0.25, 0.5].every((v) => open(x + ax * u - az * v * DEEP, z + az * u + ax * v * DEEP));
    const n = Math.ceil(w / 8), at = (i: number) => (i / n - 0.5) * w, runs: [number, number][] = [];
    for (let i = 0, from = -1; i <= n + 1; i++) {
      if (i <= n && beside(at(i))) { if (from < 0) from = i; continue; }
      if (from >= 0 && at(i - 1) - at(from) >= 40) runs.push([at(i - 1) - at(from), (at(i - 1) + at(from)) / 2]);
      from = -1;
    }
    return runs;
  }
  if (ok(0) && ok(-w / 2) && ok(w / 2)) return [[w, 0]];
  if (w < 120) return [];
  return [-1, 1].flatMap((h): [number, number][] => (ok(h * 6) && ok((h * w) / 2) ? [[w / 2 - 6, h * (w / 4 + 3)]] : []));
}
