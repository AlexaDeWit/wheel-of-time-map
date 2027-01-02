// Finds where the boats of the coasts lie at their nets: npm run roads -- --lanes. See docs/WORLD.md, "Fishing grounds".
import { FEET_PER_MILE, type World, type XY } from '../../src/contracts';
import { boatsOf, peopleOf } from '../../src/layers/traffic/busy';
import { chance } from '../../src/layers/traffic/rounds';
import { livedIn } from '../../src/layers/settlements/lived';
import { busy } from '../../world/trade.json';

/** Miles from a town to the shore that its boats work from, at the most. */
const TOWN = 16;
/** Miles from the shore that boats go, for so few that nobody crowds anybody, and for each boat more. */
const REACH = { least: 0.8, more: 0.015 };
/** Feet of water they want under them, and miles on every side where it has to be so. */
const DEEP = 6, ROOM = 0.06;
/** Miles between two boats: more than both of them drift. */
const APART = 420 / FEET_PER_MILE;
/** Miles from a ship's lane to the nearest boat. */
const LANE = 1;
/** Miles that the ground is looked at inland of the shore, to tell whether anybody lives there. */
const INLAND = 3;

/** One place on a shore and the boats off it. The first two numbers are the shore, the rest pairs of hundredths of a mile from there. */
export type Shoal = number[];

/** `ft` is the height of the land, or the sea's bed below 0. */
export function shoals(world: World, ft: (p: XY) => number): Shoal[] {
  const { xMin, xMax } = world.meta, lap = xMax - xMin, lived = livedIn(world), { market: { people }, shore: { miles, settled } } = busy, out: Shoal[] = [];
  const coast = world.lines.filter((l) => l.type === 'coast' && !l.id.startsWith('coast-wild-')).flatMap((l) => l.points.map(([x, y]): XY => [x, y]));
  const lanes = (world.lanes ?? []).flatMap((l) => l.points.slice(1).flatMap(([x, y], i) => { const [a, b] = l.points[i], n = Math.ceil(Math.hypot(x - a, y - b) / LANE); return Array.from({ length: n }, (_, k): XY => [a + ((x - a) * k) / n, b + ((y - b) * k) / n]); }));
  /** Keeps points apart: is any within `far` of this one? */
  const near = (far: number) => {
    const cells = new Map<string, XY[]>();
    return {
      any: ([x, y]: XY) => { const i = Math.floor(x / far), j = Math.floor(y / far); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (cells.get(`${i + a},${j + b}`)?.some((p) => Math.hypot(p[0] - x, p[1] - y) < far)) return true; return false; },
      add: (p: XY) => { const k = `${Math.floor(p[0] / far)},${Math.floor(p[1] / far)}`, c = cells.get(k); if (c) c.push(p); else cells.set(k, [p]); },
    };
  };
  const ways = near(LANE), boats = near(APART), villages = near(miles);
  for (const p of lanes) ways.add(p);
  const launch = (at: XY, many: number, seed: number) => {
    const spot: Shoal = [Math.round(at[0] * 100) / 100, Math.round(at[1] * 100) / 100], reach = REACH.least + REACH.more * many;
    for (let i = 0, n = 0; n < many && i < many * 12; i++) {
      // As many near the shore as farther out.
      const far = reach * chance(i, seed), a = 2 * Math.PI * chance(i, seed + 0.37), dx = Math.round(far * Math.cos(a) * 100), dy = Math.round(far * Math.sin(a) * 100), p: XY = [spot[0] + dx / 100, spot[1] + dy / 100];
      if (boats.any(p) || ways.any(p) || ![[0, 0], [ROOM, 0], [-ROOM, 0], [0, ROOM], [0, -ROOM]].every(([x, y]) => ft([p[0] + x, p[1] + y]) < -DEEP)) continue;
      boats.add(p); spot.push(dx, dy); n++;
    }
    if (spot.length > 2) out.push(spot);
  };
  let seed = 0;
  for (const p of world.places) {
    const many = Math.round(boatsOf(peopleOf(p)));
    if (!many) continue;
    let best: XY | undefined, least = TOWN;
    for (const q of coast) { const far = Math.hypot(q[0] - p.pos[0], q[1] - p.pos[1]); if (far < least) { least = far; best = q; } }
    if (best) { villages.add(best); launch(best, many, (seed += 0.137) % 1); }
  }
  for (const q of coast) {
    if (villages.any(q)) continue;
    villages.add(q);
    let level = 0;
    for (let k = 0; k < 6; k++) level = Math.max(level, lived.level([q[0] + INLAND * Math.cos((k * Math.PI) / 3), q[1] + INLAND * Math.sin((k * Math.PI) / 3)]));
    if (level >= settled) launch(q, Math.round(boatsOf(people)), (seed += 0.137) % 1);
  }
  return out.map((s) => [s[0] - Math.floor((s[0] - xMin) / lap) * lap, ...s.slice(1)]);
}
